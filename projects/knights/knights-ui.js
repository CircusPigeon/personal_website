/*!
 * knights-ui.js - the playable interface. Depends on knights.js.
 *
 *   KnightsUI.mount(document.getElementById('knights'), { n: 9 });
 *
 * Everything is built into the container element passed in, so the same page
 * can host more than one board.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./knights.js'));
  else root.KnightsUI = factory(root.Knights);
}(typeof self !== 'undefined' ? self : this, function (Knights) {
  'use strict';

  var EMPTY = 0, MARK = 1, KNIGHT = 2, AUTO = 3;

  // The pieces are painted with currentColor rather than a class. A <use>
  // clones the symbol into a shadow tree that document selectors cannot
  // reach, so a `.kn-piece { fill: ... }` rule silently does nothing and the
  // knights come out default black. Inherited properties do cross that
  // boundary, which makes `color` the one reliable handle.
  var KNIGHT_SVG =
    '<symbol id="kn-knight-sym" viewBox="0 0 100 100">' +
      '<path fill="currentColor" d="' +
        'M30 87 C30 73 33 64 41 56 C46 51 45 46 40 45 L23 51 ' +
        'C15 53 12 43 20 38 L38 27 C44 23 49 18 52 10 L56 3 L66 17 ' +
        'C77 29 82 46 79 63 C78 73 75 80 73 87 Z' +
      '"/>' +
      '<path fill="currentColor" d="M23 86 H81 V96 H23 Z"/>' +
      '<circle cx="37" cy="39" r="2.8" fill="var(--kn-panel)"/>' +
    '</symbol>' +
    '<symbol id="kn-bishop-sym" viewBox="0 0 100 100">' +
      '<path fill="currentColor" d="' +
        'M50 3 C57 9 57 17 50 22 C65 33 73 48 73 62 C73 74 63 83 50 83 ' +
        'C37 83 27 74 27 62 C27 48 35 33 50 22 Z' +
      '"/>' +
      '<path fill="var(--kn-panel)" d="M57 34 L64 41 L45 60 L38 53 Z"/>' +
      '<path fill="currentColor" d="M31 85 H69 V91 H31 Z"/>' +
      '<path fill="currentColor" d="M22 93 H78 V99 H22 Z"/>' +
    '</symbol>';

  // A few short tones, synthesised rather than loaded, so the whole game stays
  // a single file with no assets. The context is created lazily on the first
  // real interaction, which is also what browser autoplay rules require.
  function makeSound() {
    var ctx = null, on = true;
    function audio() {
      if (!on) return null;
      try {
        if (!ctx) {
          var Ctor = window.AudioContext || window.webkitAudioContext;
          if (!Ctor) return null;
          ctx = new Ctor();
        }
        if (ctx.state === 'suspended' && ctx.resume) ctx.resume();
        return ctx;
      } catch (e) { return null; }
    }
    // one note: frequency, length, waveform, peak volume, start offset, and an
    // optional glide to a second frequency
    function note(freq, dur, type, peak, at, glide) {
      var c = audio();
      if (!c) return;
      var t0 = c.currentTime + (at || 0);
      var osc = c.createOscillator(), gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (glide) osc.frequency.exponentialRampToValueAtTime(glide, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    }

    // The finish has more to it than the other sounds: a rising rush of
    // noise, pings thrown left and right, and a chord that rings on. They
    // ring in a small room, a convolver fed a decaying burst of noise made
    // once, and a compressor keeps the pile-up from clipping. The level is
    // set so the whole thing sits where the old four-note finish did.
    var bus = null;
    function finishBus(c) {
      if (bus) return bus;
      var comp = c.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 4;
      comp.connect(c.destination);
      var dry = c.createGain(); dry.gain.value = 0.7; dry.connect(comp);
      var room = c.createConvolver();
      var len = Math.floor(c.sampleRate * 2.2), buf = c.createBuffer(2, len, c.sampleRate);
      for (var ch = 0; ch < 2; ch++) {
        var d = buf.getChannelData(ch);
        for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      }
      room.buffer = buf;
      var wet = c.createGain(); wet.gain.value = 0.25;
      room.connect(wet); wet.connect(comp);
      bus = { dry: dry, room: room };
      return bus;
    }
    // panned, then into the room by "wet" and straight out by the rest
    function send(c, node, pan, wet) {
      var b = finishBus(c), n = node;
      if (pan && c.createStereoPanner) {
        var p = c.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p;
      }
      n.connect(b.dry);
      var w = c.createGain(); w.gain.value = wet; n.connect(w); w.connect(b.room);
    }
    function ping(c, t0, freq, dur, peak, attack, pan, wet) {
      var osc = c.createOscillator(), gain = c.createGain();
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain); send(c, gain, pan, wet);
      osc.start(t0); osc.stop(t0 + dur + 0.05);
    }
    // noise through a band that sweeps from one frequency to another
    function rush(c, t0, dur, peak, attack, from, to, wet) {
      var len = Math.ceil(c.sampleRate * (dur + 0.05));
      var buf = c.createBuffer(1, len, c.sampleRate), x = buf.getChannelData(0);
      for (var i = 0; i < len; i++) x[i] = Math.random() * 2 - 1;
      var src = c.createBufferSource(), band = c.createBiquadFilter(), gain = c.createGain();
      src.buffer = buf;
      band.type = 'bandpass'; band.Q.value = 0.9;
      band.frequency.setValueAtTime(from, t0);
      band.frequency.exponentialRampToValueAtTime(to, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(band); band.connect(gain); send(c, gain, 0, wet);
      src.start(t0); src.stop(t0 + dur + 0.05);
    }
    return {
      enabled: function (v) { on = v; },
      place: function () { note(196, 0.13, 'triangle', 0.16); note(587, 0.09, 'sine', 0.05); },
      lift:  function () { note(300, 0.10, 'sine', 0.09, 0, 180); },
      cross: function () { note(1180, 0.035, 'sine', 0.035); },
      wrong: function () { note(150, 0.16, 'sawtooth', 0.05); note(142, 0.18, 'sawtooth', 0.05, 0.07); },
      hintTone: function () { note(784, 0.10, 'sine', 0.07); note(1046, 0.14, 'sine', 0.07, 0.09); },
      win:   function () {
        var c = audio();
        if (!c) return;
        var t = c.currentTime + 0.03;
        rush(c, t, 0.42, 0.08, 0.26, 450, 7500, 0.5);
        [1568, 2093, 1760, 2637, 2349, 3136, 2093, 2637].forEach(function (f, i) {
          ping(c, t + 0.3 + i * 0.055, f, 0.5, 0.045, 0.002, i % 2 ? 0.6 : -0.6, 0.8);
        });
        [1047, 1319, 1568].forEach(function (f) {
          ping(c, t + 0.56, f, 1.4, 0.035, 0.05, 0, 0.7);
        });
      }
    };
  }

  function el(tag, cls, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }

  function fmtTime(ms) {
    var s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  // 2026-08-30 is how the leaderboard is keyed, not how a date is read.
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
                'August', 'September', 'October', 'November', 'December'];

  function prettyDay(key) {
    var p = String(key).split('-');
    if (p.length !== 3) return String(key);
    return Number(p[2]) + ' ' + MONTHS[Number(p[1]) - 1] + ' ' + p[0];
  }

  // The key for the puzzle of the day: New York, not UTC. Keyed on UTC the
  // board turned over at eight in the evening in summer and seven in winter,
  // so the puzzle people called "today" changed while they were at dinner.
  // The zone is named rather than written as an offset, which is what keeps
  // midnight at midnight across the change from EST to EDT.
  //
  // The worker decides the day the same way, and the two have to agree
  // exactly: they key one leaderboard between them, and a disagreement is a
  // refused score. Keep this and todayKey() in worker/src/index.js identical.
  var DAY_ZONE = 'America/New_York';

  var dayFmt = null;
  try {
    dayFmt = new Intl.DateTimeFormat('en-US', {
      timeZone: DAY_ZONE, year: 'numeric', month: '2-digit', day: '2-digit'
    });
  } catch (e) { dayFmt = null; }

  // Only reached where the runtime carries no zone data. It is the United
  // States rule written out -- forward on the second Sunday in March, back on
  // the first in November -- rather than a retreat to UTC, so a browser
  // without Intl still agrees with the server instead of drifting four hours
  // away from it and having its times refused.
  function easternOffset(d) {
    var y = d.getUTCFullYear();
    var mar = new Date(Date.UTC(y, 2, 8));
    var nov = new Date(Date.UTC(y, 10, 1));
    var starts = Date.UTC(y, 2, 8 + (7 - mar.getUTCDay()) % 7, 7);
    var ends = Date.UTC(y, 10, 1 + (7 - nov.getUTCDay()) % 7, 6);
    return (d.getTime() >= starts && d.getTime() < ends) ? 4 : 5;
  }

  function dayKey(date) {
    var d = date || new Date();
    if (dayFmt) {
      var y, m, day;
      dayFmt.formatToParts(d).forEach(function (part) {
        if (part.type === 'year') y = part.value;
        else if (part.type === 'month') m = part.value;
        else if (part.type === 'day') day = part.value;
      });
      if (y && m && day) return y + '-' + m + '-' + day;
    }
    var local = new Date(d.getTime() - easternOffset(d) * 3600000);
    return local.getUTCFullYear() + '-' +
      String(local.getUTCMonth() + 1).padStart(2, '0') + '-' +
      String(local.getUTCDate()).padStart(2, '0');
  }

  // Solve records live in localStorage so the site's front page can show
  // today's state without a round trip. Every read is guarded: a private
  // window, or a browser set to block site data, throws on access rather
  // than returning empty.
  var STORE = 'knights.v1';

  function readStore() {
    try {
      return migrate(JSON.parse(localStorage.getItem(STORE) || '{}') || {});
    } catch (e) { return {}; }
  }

  // Solves recorded before the two games kept separate boards sat at the top
  // level, and when records moved under modes[game] those were left behind:
  // the board still knew you had solved it, and the page no longer asked.
  // Knights was the only game then, so that is where they belong.
  function migrate(st) {
    if (!st || !st.days) return st || {};
    st.modes = st.modes || {};
    var m = st.modes.packing = st.modes.packing || { days: {}, streak: 0 };
    Object.keys(st.days).forEach(function (k) {
      if (!m.days[k]) m.days[k] = st.days[k];
    });
    if (st.streak && !m.streak) { m.streak = st.streak; m.streakDay = st.streakDay; }
    delete st.days; delete st.streak; delete st.streakDay;
    writeStore(st);
    return st;
  }

  function writeStore(o) {
    try { localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) { /* no store */ }
  }

  // Calendar arithmetic on the label, deliberately not on an instant: the key
  // is a date written down, and running it back through the zone would land a
  // day early for every hour New York is behind UTC.
  function yesterdayOf(key) {
    var p = key.split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    d.setUTCDate(d.getUTCDate() - 1);
    return d.getUTCFullYear() + '-' +
      String(d.getUTCMonth() + 1).padStart(2, '0') + '-' +
      String(d.getUTCDate()).padStart(2, '0');
  }

  // A day's time is written once. This used to keep the best of them, which
  // quietly meant a daily could be replayed until it improved -- and only
  // here, since the server takes one time a day and refuses the rest. The
  // first finish is the time.
  //
  // A streak counts consecutive days solved, so it advances only when the day
  // before this one was also solved, and resets otherwise.
  function recordSolve(mode, key, ms) {
    var st = readStore();
    st.modes = st.modes || {};
    var m = st.modes[mode] = st.modes[mode] || { days: {}, streak: 0 };
    if (m.days[key]) return m;
    m.days[key] = { ms: ms, at: Date.now() };
    m.streak = m.days[yesterdayOf(key)] ? (m.streak || 0) + 1 : 1;
    m.streakDay = key;
    writeStore(st);
    return m;
  }

  // Whether a time has already gone up for this game today. The worker is
  // what actually enforces one attempt a day; this only stops the page from
  // asking for a name it knows will be refused.
  function markPosted(mode, key) {
    var st = readStore();
    st.modes = st.modes || {};
    var m = st.modes[mode] = st.modes[mode] || { days: {}, streak: 0 };
    m.posted = m.posted || {};
    m.posted[key] = true;
    writeStore(st);
  }

  function hasPosted(mode, key) {
    var m = (readStore().modes || {})[mode];
    return !!(m && m.posted && m.posted[key]);
  }

  // What the front page reads: today's record for one game.
  function todayRecord(mode, key) {
    var m = (readStore().modes || {})[mode];
    return m && m.days ? m.days[key || dayKey()] : null;
  }

  // Colour the regions so that no two touching regions share a shade. Greedy
  // over the region adjacency graph, preferring the least-used colour, which
  // keeps repeats far apart on the board.
  function colourRegions(puzzle, paletteSize) {
    var n = puzzle.n, k = puzzle.k, adj = [], i, j;
    for (i = 0; i < k; i++) adj.push({});
    // Corners count. Two regions meeting only at a point were allowed the same
    // shade, and where that happened the boundary between them vanished and the
    // pair read as one region. Four offsets rather than two -- right, down and
    // both diagonals -- which between them cover every touching pair once.
    var OFFS = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (i = 0; i < n * n; i++) {
      var r = (i / n) | 0, c = i % n, a = puzzle.regionOf[i];
      for (j = 0; j < OFFS.length; j++) {
        var rr = r + OFFS[j][0], cc = c + OFFS[j][1];
        if (rr < 0 || rr >= n || cc < 0 || cc >= n) continue;
        var b = puzzle.regionOf[rr * n + cc];
        if (a !== b) { adj[a][b] = 1; adj[b][a] = 1; }
      }
    }
    var order = [];
    for (i = 0; i < k; i++) order.push(i);
    order.sort(function (x, y) { return Object.keys(adj[y]).length - Object.keys(adj[x]).length; });

    var colour = new Array(k).fill(-1), used = new Array(paletteSize).fill(0);
    order.forEach(function (g) {
      var taken = {};
      Object.keys(adj[g]).forEach(function (h) { if (colour[h] >= 0) taken[colour[h]] = 1; });
      var best = -1;
      for (j = 0; j < paletteSize; j++) if (!taken[j] && (best < 0 || used[j] < used[best])) best = j;
      if (best < 0) best = 0;
      colour[g] = best; used[best]++;
    });
    return colour;
  }

  function mount(container, options) {
    var opts = Object.assign({
      n: 9, preset: 'packing', difficulty: null, seed: null,
      palette: 12, readQueryString: true,
      // Base URL of the leaderboard worker. Without one the daily still works
      // and still records locally; only the shared board disappears.
      leaderboard: null, daily: false,
      // URL of the shipped answer table. With one, the puzzle of the day is a
      // lookup; without one it is generated here, which costs a couple of
      // seconds for bishops and freezes the tab while it runs.
      dailies: null,
      // URL of the generator worker. With one, New puzzle serves a board built
      // in the background; without one it builds the board on the page.
      generator: null
    }, options || {});

    container.classList.add('kn');
    container.innerHTML = '';
    var svgDefs = el('div', null, container);
    svgDefs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    svgDefs.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg">' + KNIGHT_SVG + '</svg>';

    /* ---------------------------------------------------------- chrome */
    var head = el('div', 'kn-head', container);
    var MODES = [
      { id: 'packing', label: 'Knights' },
      { id: 'bishops', label: 'Bishops' }
    ];
    var mode = opts.preset === 'bishops' ? 'bishops' : 'packing';

    var tabs = el('div', 'kn-tabs', head);
    tabs.setAttribute('role', 'tablist');
    var tabEls = MODES.map(function (m) {
      var b = el('button', 'kn-tab', tabs);
      b.type = 'button';
      b.textContent = m.label;
      b.setAttribute('role', 'tab');
      b.addEventListener('click', function () { setMode(m.id); });
      return b;
    });

    function paintTabs() {
      tabEls.forEach(function (b, i) {
        var on = MODES[i].id === mode;
        b.classList.toggle('kn-tabon', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        // Only the selected tab is in the tab order; the arrow keys move
        // between them, which is how a tab strip is expected to behave.
        b.tabIndex = on ? 0 : -1;
      });
    }

    // Switching game keeps you where you were: on the daily of the other game
    // if you were on a daily, on a fresh board of it otherwise.
    function setMode(id, force) {
      if (id === mode && !force) return;
      // Anything open belongs to the board being left behind, so it goes with
      // it. Without this the leaderboard or the finished card from one game
      // stayed up over the other game's board.
      closeOverlays();
      mode = id;
      paintTabs();
      // The two games have addresses of their own, so switching tab moves to
      // the other one. Replaced rather than pushed: a tab is not a page you
      // want to walk back through, and a shared board's address stops meaning
      // anything the moment a different board is on the screen.
      // window.history, spelled out: this module has a "history" of its own --
      // the undo stack -- and it shadows the browser's. An array is an object,
      // so the guard passed and replaceState was quietly undefined, which is
      // exactly the sort of bug that looks like a caching problem for an hour.
      if (opts.trackPath !== false && typeof window !== 'undefined' &&
          window.history && window.history.replaceState) {
        var path = mode === 'bishops' ? '/bishops' : '/knights';
        if (window.location.pathname !== path) {
          try {
            window.history.replaceState(null, '', path + window.location.search);
          } catch (e) { /* a file:// page cannot, and does not need to */ }
        }
      }
      if (isDaily) newGame(null, dailyKey || dayKey());
      else newGame();
    }

    tabs.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      var at = MODES.map(function (m) { return m.id; }).indexOf(mode);
      var next = MODES[(at + (e.key === 'ArrowRight' ? 1 : MODES.length - 1)) % MODES.length];
      setMode(next.id);
      tabEls[MODES.indexOf(next)].focus();
    });

    var lbBtn = null;
    if (opts.leaderboard) {
      lbBtn = el('button', 'kn-lbbig', head);
      lbBtn.type = 'button';
      lbBtn.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
        '<path d="M6 4h12v3a6 6 0 0 1-12 0z" fill="none" stroke="currentColor" ' +
        'stroke-width="1.7" stroke-linejoin="round"/>' +
        '<path d="M6 5H4a3 3 0 0 0 3 3M18 5h2a3 3 0 0 1-3 3" fill="none" ' +
        'stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>' +
        '<path d="M12 13v4m-3 3h6" fill="none" stroke="currentColor" ' +
        'stroke-width="1.7" stroke-linecap="round"/></svg><span>Leaderboard</span>';
    }
    // On its own line rather than beside the tabs: sitting inline it landed
    // next to the tab that is NOT selected, so a knights board read as
    // "Bishops - 18 knights".
    var subLine = el('p', 'kn-subline', container);
    var sub = el('span', 'kn-sub', subLine);
    var ruleLine = el('p', 'kn-ruleline', container);

    var controls = el('div', 'kn-controls', container);
    var bar = el('div', 'kn-bar', controls);
    var bar2 = el('div', 'kn-bar', controls);

    var dailyBtn = el('button', 'kn-choice', bar);
    // "Today" on a phone, "Today's puzzle" everywhere else. It is the
    // widest control on the row and the row is the tight one; beside a
    // button reading "New puzzle" the short form loses nothing.
    dailyBtn.appendChild(document.createTextNode('Today'));
    el('span', 'kn-widelabel', dailyBtn).textContent = '’s puzzle';
    var newBtn = el('button', 'kn-choice', bar);
    newBtn.textContent = 'New puzzle';

    function paintChoice() {
      dailyBtn.classList.toggle('kn-on', isDaily);
      newBtn.classList.toggle('kn-on', !isDaily);
    }

    // Up on the first row, hard right, pushed there by a margin rather than
    // by a spacer element. A spacer is a flex item, and a flex item costs a
    // gap even at zero width: with five controls on this row that one gap
    // was the 2.5 pixels that sent Sound onto a line of its own.
    var autoLab = el('label', 'kn-pushright', bar);
    var autoBox = el('input', null, autoLab);
    autoBox.type = 'checkbox'; autoBox.checked = true;
    autoLab.appendChild(document.createTextNode('Auto X'));
    autoLab.insertBefore(autoBox, autoLab.firstChild);

    var soundLab = el('label', null, bar);
    var soundBox = el('input', null, soundLab);
    soundBox.type = 'checkbox'; soundBox.checked = true;
    soundLab.appendChild(document.createTextNode('Sound'));
    soundLab.insertBefore(soundBox, soundLab.firstChild);

    // Hard right, past the two checkboxes. Beside the board choices it read
    // as a third choice -- Today and New puzzle are a segmented pair and it
    // joined them -- and a gap wide enough to say otherwise was a gap. Out
    // here nothing suggests it belongs to anything, which is right for the
    // one control that throws the board away.
    var clearBtn = el('button', 'kn-reset', bar);
    clearBtn.textContent = 'Reset';

    // Diagonals are the thing worth marking in bishops and nothing else needs
    // it, so the control only appears in that mode.
    var hiBtn = el('button', null, bar2);
    // A touch screen has no right button, so clearing needs a control of its
    // own rather than only the gesture.
    var hiClearBtn = el('button', null, bar2);
    // Just "Clear": it sits beside Highlight and only appears with it, so the
    // pairing carries the meaning, and the longer label pushed the clock onto
    // a second row in bishops.
    hiClearBtn.textContent = 'Clear';
    hiClearBtn.title = 'Clear the highlighted diagonals';
    hiBtn.textContent = 'Highlight';
    hiBtn.title = 'Click a square to ring one diagonal through it, again for the other, again for none.';


    // Somewhere to try a line without committing to it. The board takes the
    // pieces, crosses off after them as usual, and says nothing about whether
    // the line works -- finding the contradiction is the puzzle, and a mode
    // that announced it would do the deduction for you.
    //
    // A plain toggle, and it sits with Highlight and Clear because it belongs
    // to them: all three are ways of thinking on the board rather than acts
    // on it. Pressing it again puts the board back. There is no button for
    // keeping a guess -- solving the puzzle inside one keeps it, and that is
    // the only time keeping it means anything.
    var guessBtn = el('button', null, bar2);
    guessBtn.textContent = 'Guess';
    guessBtn.title = 'Try a line without committing to it';

    var undoBtn = el('button', null, bar2); undoBtn.textContent = 'Undo';
    var hintBtn = el('button', null, bar2); hintBtn.textContent = 'Hint';

    el('span', 'kn-spacer', bar2);
    var clock = el('span', 'kn-clock', bar2); clock.textContent = '0:00';

    var wrap = el('div', 'kn-boardwrap', container);
    var board = el('div', 'kn-board', wrap);
    // Clicking off the card dismisses it, so nobody has to hunt for a button
    // just to go back and look at the board they finished. The click has to
    // both begin and end on the backdrop: cells are placed on pointerdown, so
    // the press that completes a puzzle is still held when the card appears,
    // and the release lands on the backdrop behind it. That release used to
    // close the card in the same instant it opened -- every time the last
    // piece fell outside the card's own footprint, which is why it looked
    // intermittent.
    function dismissOnBackdrop(box, close) {
      var armed = false;
      box.addEventListener('pointerdown', function (e) { armed = e.target === box; });
      box.addEventListener('click', function (e) {
        if (armed && e.target === box) close();
        armed = false;
      });
    }

    var winBox = el('div', 'kn-win', wrap);
    dismissOnBackdrop(winBox, function () { winBox.classList.remove('kn-show'); });
    var winCard = el('div', 'kn-wincard', winBox);

    // The daily board arrives covered. Until now the clock started on the
    // first move, which meant the board could be read, worked out, and then
    // "started" -- so a posted time need not have included the thinking. The
    // cover also makes the start deliberate rather than accidental.
    var gateBox = el('div', 'kn-win kn-gate', wrap);
    var gateCard = el('div', 'kn-wincard kn-gatecard', gateBox);

    var lbBox = el('div', 'kn-win', wrap);
    dismissOnBackdrop(lbBox, function () { closeBoard(); });
    var lbCard = el('div', 'kn-wincard kn-lbcard', lbBox);

    var status = el('p', 'kn-status', container);


    /* ----------------------------------------------------------- state */
    var sfx = makeSound();
    var puzzle = null, engineBoard = null, cellState = null, cellEls = [];
    var history = [], startedAt = 0, elapsed = 0, ticking = null, solved = false;
    var warned = false;      // so the clash tone fires once, not on every repaint
    // A guess is the board as it stood when the guess began. Everything since
    // is provisional, and either replaces it or is dropped for it.
    var guessing = false, guessSnap = null;
    // The time this board was solved in, for the link; and the time somebody
    // else solved it in, if this board arrived as a challenge.
    var shareMs = 0, challengeMs = 0;
    // Highlights live as a set of diagonals, not of cells, so that removing one
    // cannot punch holes in another that happens to cross it.
    var highlighting = false, marked = {}, cycle4 = {};
    var hintTimer = null;
    var isDaily = false, dailyKey = null, submitted = false, gated = false;
    var dailyTable = null, dailyPending = null;

    /* ------------------------------------------------------- fresh boards */
    // Boards built in the background while the current one is being played, so
    // New puzzle usually has one ready. They are kept in localStorage too, so
    // the boards built on one visit are ready at the start of the next.
    //
    // There is no fallback to the shipped table any more. It was reached far
    // more often than meant -- the knights worker took minutes a board -- and
    // it drew at random from four hundred days, so boards came round again
    // within a couple of dozen puzzles, and some of them were days still to
    // come. A short wait for a fresh board is the better trade.
    var SPARES = 2;
    var SPARE_STORE = 'knights.spares.v1';
    // A bishops board costs ten seconds and more of one core to find, a knights
    // board a few. Boards are independent of each other, so bishops gets
    // several workers, and a player who skips through them waits a third as
    // long. Two cores are left to the page and everything else on the machine.
    var cores = (typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 2;
    var POOL = { packing: 1, bishops: Math.max(1, Math.min(3, cores - 2)) };
    var pools = { packing: [], bishops: [] }, poolBroken = { packing: false, bishops: false };
    var genSeq = 0;
    // A New puzzle click with nothing ready: which game, and what to do with
    // the board when it lands. Anything that starts another board clears it.
    var waiting = null;

    var memSpares = { packing: [], bishops: [] };
    var spareStoreOK = (function () {
      try {
        localStorage.setItem(SPARE_STORE + '.probe', '1');
        localStorage.removeItem(SPARE_STORE + '.probe');
        return true;
      } catch (e) { return false; }
    })();

    // Read fresh each time rather than cached: another tab may have taken a
    // board, and a board taken twice is the repeat this is all here to stop.
    function readSpares(which) {
      if (!spareStoreOK) return memSpares[which].slice();
      try {
        var all = JSON.parse(localStorage.getItem(SPARE_STORE) || '{}') || {};
        return Array.isArray(all[which]) ? all[which] : [];
      } catch (e) { return []; }
    }

    function writeSpares(which, list) {
      if (!spareStoreOK) { memSpares[which] = list.slice(); return; }
      try {
        var all = JSON.parse(localStorage.getItem(SPARE_STORE) || '{}') || {};
        all[which] = list;
        localStorage.setItem(SPARE_STORE, JSON.stringify(all));
      } catch (e) { memSpares[which] = list.slice(); }
    }

    // Anything read back from storage is checked for shape before it is
    // trusted with a board.
    function spareOK(row, which) {
      return !!row && row.preset === which && row.n === opts.n &&
        Array.isArray(row.regionOf) && row.regionOf.length === row.n * row.n &&
        Array.isArray(row.solution) && row.solution.length === row.k;
    }

    // A worker with nothing to do for this game, started if there is room for
    // another, or null.
    function idleWorker(which) {
      var list = pools[which], i;
      for (i = 0; i < list.length; i++) if (!list[i].busy) return list[i];
      if (list.length >= POOL[which] || poolBroken[which]) return null;
      if (!opts.generator || typeof Worker !== 'function') return null;
      var slot = { worker: null, busy: false };
      try { slot.worker = new Worker(opts.generator); } catch (e) {
        poolBroken[which] = true;
        return null;
      }
      slot.worker.onmessage = function (e) {
        var d = e.data || {};
        slot.busy = false;
        if (d.row) {
          if (waiting && waiting.mode === which) {
            var done = waiting.done;
            waiting = null;
            done(d.row);
          } else {
            var kept = readSpares(which);
            kept.push(d.row);
            writeSpares(which, kept.slice(-(SPARES + 1)));
          }
        }
        fillSpares(which);
      };
      slot.worker.onerror = function () {
        try { slot.worker.terminate(); } catch (err) { /* already gone */ }
        var at = pools[which].indexOf(slot);
        if (at >= 0) pools[which].splice(at, 1);
        // A worker that fails once will fail again; do not keep starting them.
        poolBroken[which] = true;
        var still = pools[which].some(function (x) { return x.busy; });
        if (waiting && waiting.mode === which && !still) {
          var done = waiting.done;
          waiting = null;
          done(null);   // whoever was waiting builds on this thread instead
        }
      };
      list.push(slot);
      return slot;
    }

    // Keep the game's ready boards topped up, plus one more on the go while
    // someone is waiting.
    function fillSpares(which) {
      var busy = pools[which].filter(function (x) { return x.busy; }).length;
      var want = SPARES - readSpares(which).length +
                 (waiting && waiting.mode === which ? 1 : 0);
      while (busy < want) {
        var slot = idleWorker(which);
        if (!slot) break;
        slot.busy = true;
        busy++;
        slot.worker.postMessage({ type: 'build', id: ++genSeq, preset: which, n: opts.n });
      }
    }

    // A board for New puzzle, handed to done: one already built if there is
    // one, otherwise the first of the ones being built, hurried along.
    // done(null) means no worker could be had and the board is made here.
    function takeSpare(which, done) {
      var kept = readSpares(which);
      while (kept.length) {
        var row = kept.shift();
        writeSpares(which, kept);
        if (spareOK(row, which)) {
          done(row);
          fillSpares(which);
          return;
        }
      }
      waiting = { mode: which, done: done };
      fillSpares(which);
      var busy = pools[which].filter(function (x) { return x.busy; });
      if (!busy.length) {
        waiting = null;
        done(null);
        return;
      }
      busy.forEach(function (x) { x.worker.postMessage({ type: 'hurry' }); });
    }

    // Fetched once and kept. A failure is not fatal: the generator still
    // produces the identical board, only slowly, so the game degrades to what
    // it did before rather than breaking.
    function loadDailies() {
      if (dailyPending) return dailyPending;
      if (!opts.dailies || typeof fetch !== 'function') {
        dailyPending = Promise.resolve(null);
        return dailyPending;
      }
      dailyPending = fetch(opts.dailies)
        .then(function (r) { return r.json(); })
        .then(function (rows) {
          dailyTable = {};
          rows.forEach(function (row) { dailyTable[row.date + ':' + row.preset] = row; });
          return dailyTable;
        })
        .catch(function () { return null; });
      return dailyPending;
    }

    // A string, or a list of pieces where a piece may be [text, kind]. The
    // kinds are the same names the board marks use, so a word and the squares
    // it is about are the same colour and the sentence can be read off the
    // board rather than matched to it by position.
    function setStatus(msg, isErr) {
      status.textContent = '';
      status.classList.toggle('kn-err', !!isErr);
      if (!msg) return;
      if (typeof msg === 'string') { status.textContent = msg; return; }
      msg.forEach(function (part) {
        if (typeof part === 'string') {
          status.appendChild(document.createTextNode(part));
        } else {
          var sp = el('span', 'kn-word kn-word-' + part[1], status);
          sp.textContent = part[0];
        }
      });
    }

    // The plain text of a stage, for measuring how long to leave it up.
    function stageLength(text) {
      if (typeof text === 'string') return text.length;
      return text.reduce(function (a, p) {
        return a + (typeof p === 'string' ? p.length : p[0].length);
      }, 0);
    }

    // How long a hint's stage stays up before the next one, or before the
    // board takes its move: long enough to read the line and find the
    // squares it is about.
    function stageMs(text) {
      return stageLength(text) > 60 ? 3000 : 2400;
    }

    // The last stage does not need a reading hold of its own: it stays on the
    // screen while the hint waits for its move, so the board only has to stay
    // shut long enough that a press already on its way does not land on it.
    var LAST_STAGE_MS = 600;

    // The interval only writes elapsed every 250ms, so stopping has to take a
    // final reading. Without it the time banked is whatever the last tick
    // happened to say -- up to a quarter second early, and exactly 0:00 for a
    // solve that lands before the first tick.
    function stopClock() {
      if (!ticking) return;
      clearInterval(ticking); ticking = null;
      if (startedAt) elapsed = Date.now() - startedAt;
    }
    function startClock() {
      if (ticking || solved) return;
      startedAt = Date.now() - elapsed;
      ticking = setInterval(function () {
        elapsed = Date.now() - startedAt;
        clock.textContent = fmtTime(elapsed);
      }, 250);
    }

    /* ------------------------------------------------------- rendering */
    function buildBoard() {
      var n = puzzle.n;
      board.innerHTML = '';
      // Rows must be sized explicitly too. Left to auto, a grid row takes its
      // height from its content, so a cell holding a knight measured taller
      // than an empty one and the whole board twitched as pieces went down.
      board.style.gridTemplateColumns = 'repeat(' + n + ', 1fr)';
      board.style.gridTemplateRows = 'repeat(' + n + ', 1fr)';
      cellEls = [];
      var colours = colourRegions(puzzle, opts.palette);

      for (var i = 0; i < n * n; i++) {
        var r = (i / n) | 0, c = i % n, g = puzzle.regionOf[i];
        var cell = el('button', 'kn-cell', board);
        cell.type = 'button';
        cell.dataset.i = String(i);
        cell.style.background = 'var(--kn-r' + (colours[g] % opts.palette) + ')';

        // Region outlines: both cells along a boundary draw their own half, so
        // the line is symmetric and lands on the grid gap between them. The
        // colour is opaque, so overlapping corners stay one flat tone rather
        // than the dark pinpricks that translucent insets leave behind.
        var sh = [];
        if (r === 0 || puzzle.regionOf[i - n] !== g) sh.push('inset 0 2px 0 var(--kn-edge)');
        if (r === n - 1 || puzzle.regionOf[i + n] !== g) sh.push('inset 0 -2px 0 var(--kn-edge)');
        if (c === 0 || puzzle.regionOf[i - 1] !== g) sh.push('inset 2px 0 0 var(--kn-edge)');
        if (c === n - 1 || puzzle.regionOf[i + 1] !== g) sh.push('inset -2px 0 0 var(--kn-edge)');
        if (sh.length) cell.style.boxShadow = sh.join(',');

        cellEls.push(cell);
      }
      paintAll();
    }

    function pieceSym() {
      return puzzle && puzzle.rules.bishop ? 'kn-bishop-sym' : 'kn-knight-sym';
    }

    function cellLabel(i) {
      var n = puzzle.n, r = (i / n) | 0, c = i % n;
      var what = cellState[i] === KNIGHT ? (puzzle.rules.bishop ? 'bishop' : 'knight')
               : cellState[i] === MARK ? 'ruled out'
               : cellState[i] === AUTO ? 'ruled out automatically' : 'empty';
      return 'row ' + (r + 1) + ', column ' + (c + 1) +
             ', region ' + (puzzle.regionOf[i] + 1) + ', ' + what;
    }

    function paintCell(i, badSet) {
      var cell = cellEls[i], v = cellState[i];
      cell.innerHTML = v === KNIGHT
        ? '<svg viewBox="0 0 100 100" aria-hidden="true"><use href="#' + pieceSym() + '"/></svg>'
        : (v === MARK || v === AUTO)
          ? '<svg class="kn-mark' + (v === AUTO ? ' kn-auto' : '') +
            '" viewBox="0 0 24 24" aria-hidden="true">' +
            '<line x1="4" y1="4" x2="20" y2="20"/><line x1="20" y1="4" x2="4" y2="20"/></svg>'
          : '';
      cell.classList.toggle('kn-bad', !!(badSet && badSet[i]));
      cell.setAttribute('aria-label', cellLabel(i));
    }

    function paintAll() {
      var knights = [], i;
      for (i = 0; i < cellState.length; i++) if (cellState[i] === KNIGHT) knights.push(i);

      // Auto crosses are recomputed from scratch on every repaint rather than
      // tracked incrementally. That is what makes removing a piece clean up
      // after itself: the coverage set is rebuilt from whatever pieces are
      // actually on the board, so a cross that nothing covers any more simply
      // is not regenerated. Crosses you placed yourself are a different state
      // and are never touched here.
      if (autoBox.checked) {
        var covered = engineBoard.bs(), filled = {};
        knights.forEach(function (x) {
          engineBoard.or(covered, engineBoard.conflict[x]);
          filled[puzzle.regionOf[x]] = 1;
        });
        // A region holds exactly one piece, so once it has one the rest of it
        // is out too. That is a separate reason from attacking and it needs
        // saying separately: with the touch rule a knight already covers all
        // eight of its neighbours, so a compact region gets crossed off by
        // accident and the omission never shows. A bishop covers diagonals and
        // neighbours only, so the far end of its own region stayed blank.
        for (i = 0; i < cellState.length; i++) {
          if (filled[puzzle.regionOf[i]] && cellState[i] !== KNIGHT) engineBoard.set(covered, i);
        }
        for (i = 0; i < cellState.length; i++) {
          if (cellState[i] === AUTO && !engineBoard.has(covered, i)) cellState[i] = EMPTY;
          else if (cellState[i] === EMPTY && engineBoard.has(covered, i)) cellState[i] = AUTO;
        }
      } else {
        for (i = 0; i < cellState.length; i++) if (cellState[i] === AUTO) cellState[i] = EMPTY;
      }

      // A cell is lit when either diagonal through it is marked.
      for (i = 0; i < cellState.length; i++) {
        var hr = (i / puzzle.n) | 0, hc = i % puzzle.n;
        var lit = !!(marked['d' + (hr - hc)] || marked['u' + (hr + hc)]);
        cellEls[i].classList.toggle('kn-hi', lit);
      }

      var report = Knights.check(puzzle, knights, engineBoard);
      var badSet = {};
      report.badCells.forEach(function (c) { badSet[c] = 1; });
      for (i = 0; i < cellState.length; i++) paintCell(i, badSet);

      // What this guess put down, as against what was already there. Only the
      // deliberate marks: the automatic crosses come and go on their own and
      // tagging those would light up most of the board.
      for (i = 0; i < cellState.length; i++) {
        cellEls[i].classList.toggle('kn-guessed',
          guessing && !!guessSnap &&
          (cellState[i] === KNIGHT || cellState[i] === MARK) &&
          cellState[i] !== guessSnap.cells[i]);
      }

      if (report.conflicts.length || report.doubledRegions.length) {
        if (!warned) { sfx.wrong(); warned = true; }
      } else warned = false;

      // Done what it asked? Then it has nothing left to say.
      if (hintWaiting && hintWaiting.cells.every(function (c) {
        return hintWaiting.want === EMPTY
          ? (cellState[c] !== MARK && cellState[c] !== KNIGHT)
          : cellState[c] === hintWaiting.want;
      })) {
        endHint();
      }

      if (report.complete && !solved) win();
      undoBtn.disabled = history.length === 0;
    }

    function win() {
      // Solving it counts however you got there. The guess stops being a
      // guess -- there is nothing left to discard it back to.
      closeGuess(true);
      solved = true;
      stopClock();
      sfx.win();
      winCard.innerHTML = '';
      winBtnEls = null;

      // A daily already finished keeps the time it was finished in. Replaying
      // the board is fine -- there is no reason to bar it -- but the time that
      // counts was set on the first run, here and on the server both, so that
      // is the one reported. Showing the replay's instead would read as an
      // improvement that is not going to be recorded anywhere.
      var standing = isDaily ? todayRecord(mode, dailyKey) : null;

      var h = el('h2', null, winCard);
      h.textContent = standing ? 'Solved again' : 'Solved';
      // The count and the rule were both already true and both already on the
      // screen. The time is the only thing that is news.
      var shown = standing ? standing.ms : elapsed;
      el('p', 'kn-wintime', winCard).textContent = fmtTime(shown);
      // What a link from this card will carry: the time on the card, not the
      // time of the run, so the two never disagree.
      shareMs = shown;
      if (standing) {
        el('p', 'kn-namenote kn-replaynote', winCard).textContent =
          'Replays don’t count.';
      }
      // This board came with a time on it. Say how it went.
      // This board came with a time on it, and the card says how it went in
      // words. Your own time is already the headline above; what this line
      // adds is the verdict and the number that was to be beaten.
      if (challengeMs > 0) {
        var beat = fmtTime(challengeMs);
        el('p', 'kn-namenote kn-beat', winCard).textContent =
          shown < challengeMs ? 'You beat ' + beat
            : shown > challengeMs ? 'You were slower than ' + beat
            : 'You tied ' + beat;
      }

      if (isDaily) {
        var m = recordSolve(mode, dailyKey, elapsed);
        if (!standing && m.streak > 0) {
          el('p', 'kn-streak', winCard).textContent = 'Streak: ' + m.streak;
        }
      }
      // The name is asked for here rather than behind a button: the moment
      // someone finishes is the one moment they care what their time was. It
      // is asked once: a second solve of the same day shows the board instead,
      // because the time is already in and cannot be replaced.
      if (isDaily && opts.leaderboard && hasPosted(mode, dailyKey)) {
        showAlreadyPosted(standing ? standing.ms : elapsed);
      } else if (isDaily && opts.leaderboard && !submitted) {
        askName(standing ? standing.ms : elapsed);
        // New puzzle and Close sit under the name box rather than appearing
        // only once it is dealt with. Not posting is now simply closing the
        // card: there is no separate control for declining, which used to sit
        // directly beneath Post and catch people who had just pressed it.
        winButtons('none');
      } else {
        winButtons();
      }
      // Last on the card. Posting a time and starting the next board are what
      // someone came here to do; sending the puzzle on is an afterthought, and
      // sits where afterthoughts go.
      shareRow(winCard);
      winBox.classList.add('kn-show');
      // Now that it is on the screen, and not before.
      focusNameField(winCard.querySelector('.kn-nameinput'));
      setStatus('');
    }

    // The board itself says it: the player's own row is marked in the list,
    // and there is no name field to fill in. A line explaining the rule on top
    // of that was telling someone something they can already see.
    function showAlreadyPosted(postMs) {
      var box = el('div', 'kn-postedbox', winCard);
      var forMode = mode, forDay = dailyKey;
      // The buttons go on once it is known whether this card is showing a
      // board or asking for a name, so they stay at the bottom of either.
      fetch(lbUrl('/board?mode=' + forMode + '&date=' + encodeURIComponent(forDay)))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var rows = (d && d.rows) || [];
          var me = readStore().name || '';
          // The flag saying a time is already up is this page's own note, and
          // a note can be wrong. The board is the record: if it does not have
          // the player on it, nothing was ever posted, and refusing to ask is
          // how a time goes missing with no way to send it. Ask instead --
          // the worker still decides, and answers 409 if it really is in.
          var mine = me && rows.some(function (r) {
            return String(r.name).toLowerCase() === me.toLowerCase();
          });
          if (!mine) {
            box.remove();
            askName(postMs);
            winButtons('none');
            keepShareLast();
            return;
          }
          rankRows(box, rows, me);
          winButtons();
          keepShareLast();
        })
        .catch(function () {
          // No answer from the leaderboard is not evidence either way, so the
          // card behaves as it always did and simply offers the next board.
          winButtons();
          keepShareLast();
        });
    }

    // The link carries the board rather than the seed that made it, so it goes
    // on meaning the same puzzle however the generator changes afterwards. It
    // lives on the finish card rather than the menu: this is the moment there
    // is something worth sending, and the menu had no room left on a phone.
    function shareUrl() {
      // A slash, not an underscore: an id is base64url and contains
      // underscores of its own, so an underscore separator put the character
      // in two jobs at once and the id could not be read off the link by eye.
      var url = location.origin + '/' +
        (mode === 'bishops' ? 'bishops/' : 'knights/') + Knights.boardId(puzzle);
      // A time to beat, if there is one to send. Whole seconds: it is what the
      // clock shows, and it keeps the link short enough to read. Sharing an
      // unsolved board sends the board alone, which is the honest thing -- you
      // have nothing to challenge anyone with yet.
      // Floored, not rounded, because that is how fmtTime turns milliseconds
      // into a clock: rounding sent 0:03 as four seconds, so the card said one
      // number and the person who opened the link was shown another. Tested
      // after flooring too, so a solve under a second sends the board alone
      // rather than a challenge to beat nothing.
      var sec = Math.floor(shareMs / 1000);
      if (solved && sec > 0) url += '?t=' + sec;
      return url;
    }

    // Anything the card grows later -- the leaderboard, the buttons -- is
    // appended after this, which used to leave the share button stranded in
    // the middle of the card. Whatever is added last calls keepShareLast().
    var shareBtn = null;
    function keepShareLast() {
      if (shareBtn && shareBtn.parentNode) shareBtn.parentNode.appendChild(shareBtn);
    }

    function shareRow(parent) {
      if (!puzzle) return;
      var b = el('button', 'kn-sharebtn', parent);
      shareBtn = b;
      b.textContent = 'Copy a link to this puzzle';
      b.addEventListener('click', function () {
        var url = shareUrl();
        function done(msg) {
          b.textContent = msg;
          setTimeout(function () { b.textContent = 'Copy a link to this puzzle'; }, 1800);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(function () { done('Link copied'); },
                                                  function () { showIt(); });
        } else { showIt(); }
        // No clipboard -- an insecure origin, or an older browser. Putting the
        // link on the card beats failing quietly: it can still be copied by
        // hand, and selecting it is one gesture.
        function showIt() {
          b.remove();
          var f = el('input', 'kn-sharefield', parent);
          f.readOnly = true; f.value = url; f.select();
        }
      });
    }

    var winBtnEls = null;
    function winButtons(focusIt) {
      // Called more than once now: the buttons go on with the card, and
      // anything added afterwards -- a leaderboard, a note -- calls this again
      // to put them back at the bottom. Creating a second pair would leave two
      // "New puzzle" buttons on one card.
      if (winBtnEls && winBtnEls[0].parentNode === winCard) {
        winBtnEls.forEach(function (b) { winCard.appendChild(b); });
        return;
      }
      var again = el('button', 'kn-primary', winCard); again.textContent = 'New puzzle';
      again.addEventListener('click', function () {
        winBox.classList.remove('kn-show'); newGame();
      });
      var close = el('button', null, winCard); close.textContent = 'Close';
      close.style.marginLeft = '.4rem';
      close.addEventListener('click', function () {
        winBox.classList.remove('kn-show');
        showPostPrompt();
      });
      winBtnEls = [again, close];
      // 'none' while the name box has the focus: the field is what someone is
      // about to type in, and a button stealing it would be worse than the
      // button being unfocused.
      if (focusIt !== 'none') (focusIt === false ? close : again).focus();
    }

    // The form for posting a time. Its usual home is the finish card, but a
    // daily solved earlier can have its time posted from the leaderboard card
    // too, and "where" says where the form goes, which game and day the time
    // belongs to, where the answer comes from, and what to do once it is in.
    function askName(postMs, where) {
      where = where || {};
      var host = where.host || winCard;
      // Which game and day this is for is settled when the form is made, not
      // when the reply lands: "mode" is the tab that is open, and a tab
      // switched while a request was in the air used to mark the OTHER game
      // as posted, so it never asked for a name again.
      var forMode = where.forMode || mode, forDay = where.forDay || dailyKey;
      // The finish card is showing the board it is about, so its answer is the
      // board on screen. Anywhere else the screen may hold another puzzle
      // entirely, so the caller says where the answer comes from.
      var shown = puzzle ? Array.prototype.slice.call(puzzle.solution) : null;
      var answer = where.answer || function () { return shown; };
      var form = el('div', 'kn-namebox', host);
      el('label', 'kn-namelab', form).textContent = where.label || 'Post your time as';
      var row = el('div', 'kn-namerow', form);
      var input = el('input', 'kn-nameinput', row);
      input.type = 'text';
      input.maxLength = 32;   // matches NAME_MAX in the worker
      input.placeholder = 'name';
      input.value = readStore().name || '';
      var go = el('button', 'kn-primary', row); go.textContent = 'Post';
      var note = el('p', 'kn-namenote', form);

      // rank: where the time landed, 0 when the worker did not say, or null
      // when nothing new went in and there is nothing to announce.
      function finish(rank, rows) {
        form.remove();
        if (where.done) { where.done(rank, rows); return; }
        submitted = true;
        if (rank !== null) postedLine(winCard, rank);
        if (rows) rankRows(winCard, rows, readStore().name);
        winButtons();
        keepShareLast();
      }

      go.addEventListener('click', function () {
        var name = input.value.trim();
        if (!name) { note.textContent = 'A name is needed to post a time.'; input.focus(); return; }
        var st = readStore(); st.name = name; writeStore(st);
        go.disabled = true; note.textContent = 'Posting\u2026';
        var solution = answer();
        if (!solution) {
          go.disabled = false;
          note.textContent = 'Today’s board could not be found to check against.';
          return;
        }
        fetch(lbUrl('/score'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            date: forDay, mode: forMode, ms: postMs, name: name,
            solution: solution
          })
        })
          .then(function (r) { return r.json(); })
          .then(function (d) {
            // The worker keeps one time per name per day, so a refusal here
            // means the name is spoken for. Whether it was spoken for by this
            // player is not something a leaderboard nobody signs in to can
            // know -- but the time can tell: a day's time is written once and
            // posted unchanged, so a row under this name carrying exactly
            // this time is this player returning, and a row carrying any
            // other time is somebody else who liked the same name. They want
            // opposite things -- one wants the board, the other wants another
            // go at the box -- and answering both with the board was how a
            // taken name looked like a day already finished.
            if (d && d.posted) {
              var board = (d && d.rows) || [];
              var taken = null;
              for (var i = 0; i < board.length; i++) {
                if (String(board[i].name).toLowerCase() === name.toLowerCase()) {
                  taken = board[i];
                  break;
                }
              }
              if (taken && taken.ms === postMs) {
                markPosted(forMode, forDay);
                finish(null, board);
                return;
              }
              go.disabled = false;
              note.textContent = taken
                ? 'That name already has ' + fmtTime(taken.ms) + ' today. Try another.'
                : 'That name is taken today. Try another.';
              input.focus();
              input.select();
              return;
            }
            if (d && d.error) { go.disabled = false; note.textContent = d.error; return; }
            markPosted(forMode, forDay);
            finish(d && d.rank ? d.rank : 0, (d && d.rows) || []);
          })
          .catch(function () {
            go.disabled = false;
            note.textContent = 'Could not reach the leaderboard. Your time is saved here.';
          });
      });

      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); go.click(); }
      });
      // Does nothing on the usual path: the card is still display:none here,
      // and focus() inside a hidden subtree is silently dropped -- which is
      // why this had never once worked. win() focuses it again once the card
      // is shown. It does work on the other path in, where the card is
      // already up and this form is replacing a stale leaderboard.
      focusNameField(input);
    }

    function focusNameField(input) {
      // Not on a phone. The field is worth having the cursor in on a desktop,
      // where it saves a click; on a phone it summons the keyboard over the
      // card someone has just this second been shown.
      if (!input || window.innerWidth <= 560) return;
      input.focus();
      input.select();
    }

    // Its own line with room around it. It was a caption in the note style,
    // pressed against the top of the list, and read as part of the list.
    function postedLine(host, rank) {
      var line = el('div', 'kn-posted', host);
      line.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M5 12.5l4.2 4.2L19 7"/></svg>';
      el('span', null, line).textContent = 'Posted';
      if (rank) {
        el('span', 'kn-postedsep', line).textContent = '\u00b7';
        el('span', 'kn-postedrank', line).textContent = ordinal(rank);
        el('span', null, line).textContent = 'today';
      }
    }

    function ordinal(k) {
      var t = k % 100;
      if (t >= 11 && t <= 13) return k + 'th';
      return k + ({ 1: 'st', 2: 'nd', 3: 'rd' }[k % 10] || 'th');
    }

    function showGate() {
      gated = true;
      board.classList.add('kn-veiled');
      // The board is already blurred, so any overlay opened on top of it must
      // not blur its backdrop as well; two blurs stack into a smear.
      wrap.classList.add('kn-noblur');
      gateCard.innerHTML = '';
      el('p', 'kn-gateday', gateCard).textContent = prettyDay(dailyKey);
      el('h2', null, gateCard).textContent =
        mode === 'bishops' ? 'Bishops' : 'Knights';
      // The piece count is on the board a second later and was never the thing
      // anyone opened this card to find out. Whether today is already done is.
      var done = todayRecord(mode, dailyKey);
      el('p', done ? 'kn-gatedone' : null, gateCard).textContent =
        done ? 'You solved it in ' + fmtTime(done.ms) + '.' : 'Not solved yet.';
      var go = el('button', 'kn-primary', gateCard);
      go.textContent = done ? 'Play again' : 'Start';
      go.addEventListener('click', openGate);
      gateBox.classList.add('kn-show');
      go.focus();
    }

    function openGate() {
      gated = false;
      board.classList.remove('kn-veiled');
      wrap.classList.remove('kn-noblur');
      gateBox.classList.remove('kn-show');
      // The clock runs from here, not from the first move: the time posted
      // should be the time the board was visible.
      elapsed = 0;
      clock.textContent = '0:00';
      startClock();
      // Being solved again: a time waiting to be posted is not what this
      // board is about any more.
      hidePostPrompt();
    }

    // Every overlay in one place, so nothing is left showing by accident.
    function closeOverlays() {
      winBox.classList.remove('kn-show');
      lbBox.classList.remove('kn-show');
      gateBox.classList.remove('kn-show');
    }

    function hideGate() {
      gated = false;
      board.classList.remove('kn-veiled');
      wrap.classList.remove('kn-noblur');
      gateBox.classList.remove('kn-show');
    }

    /* ----------------------------------------------------- leaderboard */
    function lbUrl(path) {
      return String(opts.leaderboard).replace(/\/+$/, '') + path;
    }

    function rankRows(host, rows, mine) {
      if (!rows.length) {
        el('p', 'kn-lbempty', host).textContent = 'No times posted yet today.';
        return;
      }
      var ol = el('ol', 'kn-lbrows', host);
      rows.forEach(function (r, i) {
        var li = el('li', null, ol);
        if (mine && String(r.name).toLowerCase() === String(mine).toLowerCase()) {
          li.className = 'kn-lbmine';
        }
        // Names come from other players, so they are set as text and never
        // as markup.
        el('span', 'kn-lbrank', li).textContent = String(i + 1);
        el('span', 'kn-lbname', li).textContent = String(r.name);
        el('span', 'kn-lbtime', li).textContent = fmtTime(r.ms);
      });

      // On a long board your own row is the one you opened this to find, and
      // hunting for it through two hundred names is not much of a reward.
      var own = ol.querySelector('.kn-lbmine');
      if (own && ol.scrollHeight > ol.clientHeight) {
        ol.scrollTop = Math.max(0, own.offsetTop - ol.clientHeight / 2 + own.offsetHeight / 2);
      }
    }

    // A daily solved here whose time is not on the board -- most often because
    // the finish card was closed before a name was typed. Solving it again used
    // to be the only way back to the name box. The leaderboard is where a time
    // goes, so the box is offered here, above the list -- but only while that
    // daily is the board on screen and at rest, the same rule the reminder
    // under the board follows. The board is the record of what is posted, as
    // elsewhere: a name already on it means there is nothing to offer.
    function offerPost(body, rows, key) {
      if (!atRestOnDaily() || key !== dailyKey) return;
      var forMode = mode;
      var rec = todayRecord(forMode, key);
      if (!rec) return;
      var me = readStore().name || '';
      if (me && rows.some(function (r) {
        return String(r.name).toLowerCase() === me.toLowerCase();
      })) return;
      askName(rec.ms, {
        host: el('div', 'kn-lbpost', body),
        forMode: forMode,
        forDay: key,
        label: 'Post your ' + fmtTime(rec.ms) + ' as',
        answer: function () { return dailySolution(key, forMode); },
        done: function (rank, posted) {
          body.innerHTML = '';
          if (rank !== null) postedLine(body, rank);
          rankRows(body, posted || [], readStore().name);
          setStatus('');
        }
      });
    }

    // The answer to a day's board, for posting its time after the finish card
    // has gone. From the shipped table, which is what the worker checks
    // against; failing that the board on screen, which is that daily; and
    // rebuilt from the date as a last resort, for a day past the table's end.
    function dailySolution(key, forMode) {
      var row = dailyTable && dailyTable[key + ':' + forMode];
      if (row) return row.solution.slice();
      if (isDaily && dailyKey === key && mode === forMode && puzzle) {
        return Array.prototype.slice.call(puzzle.solution);
      }
      var p = Knights.daily(key, { preset: forMode });
      return p ? Array.prototype.slice.call(p.solution) : null;
    }

    // Whether today's puzzle is the board on screen and at rest: solved, or
    // behind its start card. That is the only time a time waiting to be posted
    // is offered. On another board it would be about a puzzle the player is
    // not looking at, and on this one being solved again it is noise.
    function atRestOnDaily() {
      return isDaily && !!dailyKey && (solved || gated);
    }

    // Whether a card is up over the board: the finish card, the leaderboard, or
    // the start card.
    function panelUp() {
      return winBox.classList.contains('kn-show') || lbBox.classList.contains('kn-show') ||
             gateBox.classList.contains('kn-show');
    }

    // The reminder under the board that a daily's time is not posted yet, with
    // a way straight to where it can be. It comes up only when a card has just
    // been put away -- the finish card or the leaderboard closed without
    // posting -- and the board is what is in front of the player. Never behind
    // a card: a card that can take the time is already the place to post it,
    // and one that cannot is not the moment to mention it.
    function showPostPrompt() {
      var holding = !!status.querySelector('.kn-postlater');
      var rec = (lbBtn && atRestOnDaily() && !panelUp()) ? todayRecord(mode, dailyKey) : null;
      if (!rec || hasPosted(mode, dailyKey)) { hidePostPrompt(); return; }
      // Only into an empty line. Anything else there -- a hint, a note about
      // how this board came to be on screen -- is about the board in front of
      // the player and outranks a reminder.
      if (!holding && status.textContent !== '') return;
      setStatus('Your ' + fmtTime(rec.ms) + ' isn’t posted yet.');
      var b = el('button', 'kn-postlater', status);
      b.textContent = 'Post it';
      b.addEventListener('click', openBoard);
    }

    // Take the reminder down, and only the reminder: whatever else is on the
    // status line belongs to someone else.
    function hidePostPrompt() {
      if (status.querySelector('.kn-postlater')) setStatus('');
    }

    function closeBoard() {
      lbBox.classList.remove('kn-show');
      if (gated) gateBox.classList.add('kn-show');   // back to where you were
      showPostPrompt();   // closed without posting: the reminder, if it applies
    }

    function openBoard() {
      var key = dailyKey || dayKey();
      lbCard.innerHTML = '';
      el('h2', null, lbCard).textContent =
        (mode === 'bishops' ? 'Bishops' : 'Knights') + ' \u2014 today\u2019s times';
      el('p', 'kn-lbdate', lbCard).textContent = prettyDay(key);
      var body = el('div', 'kn-lbbody', lbCard);
      el('p', 'kn-lbempty', body).textContent = 'Loading\u2026';
      var close = el('button', null, lbCard);
      close.textContent = 'Close';
      close.addEventListener('click', closeBoard);
      // Only one card at a time. The gate stays raised underneath -- the board
      // is still veiled and still unplayable -- but its card steps aside so the
      // two are not stacked on each other.
      gateBox.classList.remove('kn-show');
      lbBox.classList.add('kn-show');
      hidePostPrompt();
      close.focus();

      fetch(lbUrl('/board?mode=' + mode + '&date=' + encodeURIComponent(key)))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var rows = (d && d.rows) || [];
          body.innerHTML = '';
          offerPost(body, rows, key);
          rankRows(body, rows, readStore().name);
        })
        .catch(function () {
          body.innerHTML = '';
          el('p', 'kn-lbempty', body).textContent =
            'The leaderboard is not reachable right now.';
        });
    }

    /* ----------------------------------------------------- interaction */
    function setCell(i, v, record) {
      if (solved || cellState[i] === v) return;
      if (record !== false) history.push({ i: i, from: cellState[i] });
      var was = cellState[i];
      cellState[i] = v;
      if (v === KNIGHT) sfx.place();
      else if (was === KNIGHT) sfx.lift();
      else if (v === MARK) sfx.cross();
      startClock();
    }

    function hintWantsClear() {
      return !!hintWaiting && hintWaiting.want === EMPTY;
    }

    function cycle(i) {
      // A hint waiting for its move keeps its marks while the move is made.
      // Otherwise the squares it is pointing at vanish under the first click,
      // which is the click it asked for.
      if (!hintWaiting) clearHintMarks();
      var v = cellState[i];
      var next = (v === KNIGHT) ? EMPTY : (v === MARK) ? KNIGHT : MARK;
      // An auto-mark behaves like an empty cell: clicking it starts the cycle.
      if (v === AUTO) next = MARK;
      // A hint that wants this square cleared gets it cleared. Walking on round
      // the cycle would turn a wrong cross into a piece, with the hint still up
      // asking for the square to be cleared.
      if (hintWantsClear()) next = EMPTY;
      setCell(i, next);
      paintAll();
    }

    var dragging = false, dragValue = null;

    board.addEventListener('pointerdown', function (e) {
      // While the argument is still being made the board is held, and a press
      // does nothing. It used to jump to the conclusion, which made a hint as
      // quick as two clicks. Once the hint has had its time, the board opens
      // for the move it asked for.
      if (hinting && !hintWaiting) {
        e.preventDefault();
        return;
      }
      var t = e.target.closest('.kn-cell');
      if (!t || solved || gated) return;
      e.preventDefault();
      var i = Number(t.dataset.i);

      // A hint waiting for its move is the only thing the board is for until
      // the move is made. The squares it named answer; the rest, which are the
      // ones it dimmed, do nothing. A stray press used to cross off a square
      // the argument was not about, and the hint stayed up asking for
      // something else, which reads as the board ignoring you.
      if (hintWaiting && hintWaiting.cells.indexOf(i) < 0) return;

      if (highlighting) {
        var hr = (i / puzzle.n) | 0, hc = i % puzzle.n;
        if (e.button === 2) { marked = {}; cycle4 = {}; }   // right-click clears
        else {
          // Clicking one square walks it round three states: one diagonal,
          // then the other, then neither. Both at once was a fourth state that
          // lit up most of the quadrant and was never what anyone wanted.
          // Down runs north-west to south-east, where row minus column is
          // constant; up runs south-west to north-east.
          var kd = 'd' + (hr - hc), ku = 'u' + (hr + hc);
          var step = (cycle4[i] || 0) % 3;
          cycle4[i] = step + 1;
          delete marked[kd]; delete marked[ku];
          if (step === 0) { marked[kd] = 1; }
          else if (step === 1) { marked[ku] = 1; }
        }
        paintAll();
        return;
      }

      if (e.button === 2) {                       // right-click toggles a knight
        setCell(i, cellState[i] === KNIGHT || hintWantsClear() ? EMPTY : KNIGHT);
        paintAll();
        return;
      }
      cycle(i);
      // A drag after the first click paints the same mark across cells, which
      // is how you rule out a whole row without twenty separate clicks.
      dragging = true;
      dragValue = cellState[i] === MARK ? MARK : null;
    });

    // Drag painting is driven off pointermove and elementFromPoint rather
    // than pointerover. A touch pointer stays captured by the element it
    // started on, so pointerover never fires for the cells a finger slides
    // across and the whole gesture would be dead on a phone.
    board.addEventListener('pointermove', function (e) {
      // Dragging paints across squares, which is the one gesture that could
      // still reach past a waiting hint from a square it does answer.
      if (!dragging || dragValue === null || solved || hintWaiting) return;
      var t = document.elementFromPoint(e.clientX, e.clientY);
      t = t && t.closest ? t.closest('.kn-cell') : null;
      if (!t || !board.contains(t)) return;
      var i = Number(t.dataset.i);
      if (cellState[i] === EMPTY || cellState[i] === AUTO) { setCell(i, dragValue); paintAll(); }
    });

    window.addEventListener('pointerup', function () { dragging = false; dragValue = null; });
    board.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    board.addEventListener('keydown', function (e) {
      var t = e.target.closest('.kn-cell');
      if (!t) return;
      var i = Number(t.dataset.i), n = puzzle.n, r = (i / n) | 0, c = i % n, to = null;
      if (e.key === 'ArrowUp' && r > 0) to = i - n;
      else if (e.key === 'ArrowDown' && r < n - 1) to = i + n;
      else if (e.key === 'ArrowLeft' && c > 0) to = i - 1;
      else if (e.key === 'ArrowRight' && c < n - 1) to = i + 1;
      else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        // The same rule the pointer follows: a hint holds the board while it
        // plays, and a waiting one takes only its own squares. Arrows still
        // move, so the squares can be read either way.
        if (hinting && !hintWaiting) return;
        if (hintWaiting && hintWaiting.cells.indexOf(i) < 0) return;
        cycle(i);
        cellEls[i].focus();
        return;
      }
      if (to !== null) { e.preventDefault(); cellEls[to].focus(); }
    });

    // Escape is the other way out, for anyone whose hands are on the keyboard.
    container.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && hinting && hintDone) { e.preventDefault(); endHint(); }
    });

    // While a hint is up, the controls that act on the board do nothing at all:
    // no click, no hover, no closing the hint on the way past. The hint is
    // answered by its own move or by "Got it", and left by New puzzle, Today's
    // puzzle or the other tab, which all start a different board. A stray click
    // used to undo, reset, open a guess or flip a setting mid-argument.
    //
    // inert takes them out of reach for pointer and keyboard alike and changes
    // nothing about how they look. The guards in the handlers below are for a
    // browser too old to know the attribute.
    var heldControls = [clearBtn, guessBtn, undoBtn, hiBtn, hiClearBtn,
                        autoLab, soundLab, lbBtn];
    function holdControls(on) {
      heldControls.forEach(function (c) {
        if (!c) return;
        if (on) c.setAttribute('inert', ''); else c.removeAttribute('inert');
      });
      container.classList.toggle('kn-hintheld', on);
    }
    // A checkbox flips before its change event fires, so refusing it has to
    // happen on the click.
    [autoBox, soundBox].forEach(function (box) {
      box.addEventListener('click', function (e) { if (hinting) e.preventDefault(); });
    });

    undoBtn.addEventListener('click', function () {
      if (hinting) return;
      var last = history.pop();
      if (!last) return;
      cellState[last.i] = last.from;
      solved = false;
      paintAll();
    });

    clearBtn.addEventListener('click', function () {
      if (hinting) return;
      marked = {}; cycle4 = {};
      for (var i = 0; i < cellState.length; i++) cellState[i] = EMPTY;
      history = []; solved = false;
      winBox.classList.remove('kn-show');
      paintAll();
      hidePostPrompt();   // back in play, so solving it again
    });

    // Wipe whatever the last hint drew before drawing the next one. Letting two
    // sets of marks sit on the board at once reads as one confused hint rather
    // than two clear ones.
    function clearHintMarks() {
      if (hintTimer) { clearTimeout(hintTimer); hintTimer = null; }
      container.classList.remove('kn-asking');
      for (var q = 0; q < cellEls.length; q++) {
        cellEls[q].classList.remove('kn-hintcell', 'kn-hintwhy', 'kn-hintstep',
                                    'kn-hinttry', 'kn-hintplace', 'kn-dim', 'kn-ask');
      }
    }

    // ---- a hint is an argument, so it is told in order ---------------------
    // Everything used to arrive at once: the supposition, the moves it forces
    // and the region it empties all lit up together, described in one long
    // sentence that named two kinds of outline. The deduction is unchanged --
    // the same squares, the same reason, the same conclusion -- but it now
    // arrives a step at a time, one short line each, so the argument can be
    // followed rather than decoded.
    var hintStages = null, hintAt = 0, hinting = false;
    // True once every stage has been shown. Only then can the hint be closed
    // with "Got it" or Escape.
    var hintDone = false;
    // What the hint is asking for, so it can tell when the asking is done:
    // { cells: [...], want: MARK | KNIGHT }.
    var hintAsk = null, hintWaiting = null;
    // Your diagonals, set aside for the duration of a hint. They are notes
    // you made and the hint is a different argument drawn in the same place,
    // so they come off while it talks and go back when it is done -- losing
    // them for asking a question would make the question expensive.
    var stashedMarks = null, stashedCycle = null, stashedHi = false;

    var stillMotion = typeof matchMedia === 'function' &&
      matchMedia('(prefers-reduced-motion: reduce)').matches;

    function mark(cells, klass) {
      return { cells: cells || [], klass: klass };
    }

    // The stages, in the order the reasoning runs.
    //
    // Each mark has a meaning and a colour to match it, and the words that
    // name a mark are tinted the same: red for a square being ruled out,
    // green for one a piece is going on, amber for the square the argument
    // supposes, blue for what that supposition forces, violet for the region
    // that runs out. The sentence can then be read off the board instead of
    // matched to it by position.
    function hintStagesFor(h, piece, lines) {
      // Each line is kept short enough to sit on one line of a phone, or two
      // even ones at most. They used to run to seventy and eighty characters,
      // which on a phone was three lines with a word left over on the last,
      // and was more reading than the squares on the board needed.
      var many = (h.cells || []).length > 1;
      var these = many ? 'these squares' : 'this square';
      var them = many ? 'them' : 'it';

      if (h.type === 'done') {
        return [{ text: 'Every ' + piece + ' is in, and all are right.' }];
      }
      if (h.type === 'remove') {
        return [{ text: ['This ' + piece + ' is wrong. ', ['Take it off', 'bad'], '.'],
                  bad: true, marks: [mark(h.cells, 'kn-hintcell')] }];
      }
      if (h.type === 'uncross') {
        return [{ text: ['A ' + piece + ' belongs here. ', ['Clear the cross', 'bad'], '.'],
                  bad: true, marks: [mark(h.cells, 'kn-hintcell')] }];
      }
      if (h.type === 'stuck') {
        return [{ text: 'A region has no squares left, so something is wrong.',
                  bad: true }];
      }
      if (h.type === 'forced') {
        return [{ text: ['Last square in its region, so ',
                         ['a ' + piece + ' goes here', 'place'], '.'],
                  marks: [mark(h.cells, 'kn-hintplace')] }];
      }
      if (h.type !== 'eliminate') {
        return [{ text: 'Nothing follows from the board as it is.' }];
      }

      if (h.reason === 'squeeze') {
        return [
          { text: ['One region is down to ', ['these squares', 'why'], '.'],
            marks: [mark(h.because, 'kn-hintwhy')] },
          { text: ['Each of them attacks ', [these, 'try'], '.'],
            marks: [mark(h.cells, 'kn-hinttry')] },
          { text: ['A ' + piece + ' there empties that region. ',
                   ['Cross ' + them + ' off', 'bad'], '.'],
            marks: [mark(h.cells, 'kn-hintcell')] }
        ];
      }

      if (h.reason === 'count') {
        return [
          { text: [['These ' + h.count + ' regions', 'why'], ' fit in just ' +
                   h.count + ' ' + lines + '.'],
            marks: [mark(h.because, 'kn-hintwhy')] },
          { text: 'So those ' + lines + ' are all theirs.' },
          { text: ['Nothing else fits there. ', ['Cross ' + these + ' off', 'bad'], '.'],
            marks: [mark(h.cells, 'kn-hintcell')] }
        ];
      }

      // reason === 'contradiction': suppose, follow, collapse, conclude.
      //
      // The chain is walked a move at a time, but only for the first few. The
      // shipped boards are chosen so no hint runs deeper than three, and a
      // player who has crossed off their own squares can still reach a
      // position where the shortest argument is much longer than that. Eleven
      // moves narrated one by one is not an explanation, it is a wait, so the
      // tail arrives together. Every square is still marked either way.
      var chain = h.forced || [];
      var WALK = 3;
      var out = [{ text: [['Suppose', 'try'], ' a ' + piece + ' goes here.'],
                   marks: [mark(h.cells, 'kn-hinttry')] }];
      chain.slice(0, WALK).forEach(function (c, i) {
        out.push({
          text: i === 0
            ? ['That ', ['forces a ' + piece + ' here', 'step'], '.']
            : ['Which ', ['forces another', 'step'], ' here.'],
          marks: [mark([c], 'kn-hintstep')]
        });
      });
      if (chain.length > WALK) {
        out.push({
          text: ['And so on: ', ['all of these', 'step'], ' are forced.'],
          marks: [mark(chain.slice(WALK), 'kn-hintstep')]
        });
      }
      out.push({
        text: h.complete
          ? ['Now ', ['this region', 'why'], ' has nothing left.']
          : ['Follow it through and ', ['this region', 'why'], ' runs out.'],
        marks: [mark(h.because, 'kn-hintwhy')]
      });
      out.push({ text: ['So no ' + piece + ' goes there. ',
                        ['Cross ' + them + ' off', 'bad'], '.'],
                 marks: [mark(h.cells, 'kn-hintcell')] });
      return out;
    }

    var MARK_CLASSES = ['kn-hinttry', 'kn-hintstep', 'kn-hintwhy',
                        'kn-hintcell', 'kn-hintplace'];

    function paintStage(stage) {
      (stage.marks || []).forEach(function (m) {
        m.cells.forEach(function (c) {
          MARK_CLASSES.forEach(function (k) { cellEls[c].classList.remove(k); });
          cellEls[c].classList.add(m.klass);
        });
      });
      dimRest();
    }

    // Everything the hint is not talking about steps back while it talks. A
    // ring is only as visible as what surrounds it, and the surroundings here
    // are a dozen saturated regions all competing with the argument. Done a
    // cell at a time, like every other mark on the board, rather than with a
    // selector that has to out-specify whatever the cell already carries.
    function dimRest() {
      for (var i = 0; i < cellEls.length; i++) {
        cellEls[i].classList.toggle('kn-dim', !isLit(cellEls[i]));
      }
    }

    function isLit(cell) {
      for (var k = 0; k < MARK_CLASSES.length; k++) {
        if (cell.classList.contains(MARK_CLASSES[k])) return true;
      }
      return false;
    }

    function playStage() {
      if (hintTimer) { clearTimeout(hintTimer); hintTimer = null; }
      var stage = hintStages && hintStages[hintAt++];
      if (!stage) return;
      setStatus(stage.text, !!stage.bad);
      paintStage(stage);
      // Every stage but the last is given its time, and none of it can be
      // skipped: "Got it" stays disabled until the argument has been made. A
      // hint that could be pressed through was a way to solve the daily
      // without thinking at about the speed of clicking, and a time posted
      // that way stood on the same leaderboard as one worked out. The last
      // stage stays up while the hint waits, so it only gets a short hold.
      var last = hintAt >= hintStages.length;
      hintTimer = setTimeout(last ? waitForMove : playStage,
                             stage.hold || (last ? LAST_STAGE_MS : stageMs(stage.text)));
    }

    // Once the last stage has had its time, the board opens again and the hint
    // waits: it is asking for a move, and it should still be on the screen
    // while that move is made rather than needing to be remembered. The hint
    // stays up until it is answered or dismissed, so a slow reader is never
    // raced by a timer.
    function waitForMove() {
      hintTimer = null;
      hintDone = true;
      hintBtn.disabled = false;
      hintBtn.title = '';
      hintWaiting = hintAsk;
      container.classList.remove('kn-hinting');
      // The squares that answer a press, marked so they are the only ones
      // that look like they do. The rest of what the hint lit is the reason,
      // not the move.
      if (hintWaiting) {
        container.classList.add('kn-asking');
        hintWaiting.cells.forEach(function (c) { cellEls[c].classList.add('kn-ask'); });
      }
    }

    function endHint() {
      if (!hinting) return;
      hinting = false;
      holdControls(false);
      hintDone = false;
      hintBtn.disabled = false;
      hintBtn.title = '';
      hintAsk = null;
      hintWaiting = null;
      hintStages = null;
      clearHintMarks();
      setStatus('');
      hintBtn.textContent = 'Hint';
      hintBtn.classList.remove('kn-on');
      container.classList.remove('kn-hinting');
      container.classList.remove('kn-hintup');
      // Whatever you had ringed before you asked, back where it was. This runs
      // for both ways out: pressing "Got it", and making the move the hint was
      // waiting for.
      if (stashedMarks) {
        marked = stashedMarks; cycle4 = stashedCycle;
        stashedMarks = null; stashedCycle = null;
        setHighlighting(stashedHi);
        paintAll();
      }
      // The hint had the status line; hand it back to a time still waiting to
      // be posted, if there is one. Before this, asking for a hint on a solved
      // daily wiped the reminder for good.
      showPostPrompt();
    }

    /* ------------------------------------------------------ guessing */
    // Entering takes a copy of the board. Leaving either keeps what has been
    // done since or puts the copy back. Nothing in between is announced: the
    // crosses appear as they always do, and whether they have emptied a
    // region is for the player to notice -- that noticing is the deduction.
    function startGuess() {
      if (guessing || solved || gated || !puzzle) return;
      if (hinting) return;   // held while a hint is up, like Undo
      endHint();
      guessSnap = { cells: cellState.slice(), history: history.slice() };
      guessing = true;
      container.classList.add('kn-guessing');
      guessBtn.classList.add('kn-on');
      guessBtn.title = 'Put the board back as it was';
      // A hint reasons about the real board and this one is hypothetical, so
      // it is unavailable for the duration. Not only because the advice would
      // be premised on a guess: the ladder's deepest rule finds contradictions
      // for a living, and letting it run here would hand over the very thing
      // the mode exists to make you find.
      hintBtn.disabled = true;
      hintBtn.title = 'Not while a guess is open';
      setStatus('Press Guess again to go back.');
      paintAll();
    }

    // Everything except the repaint, so it can be called from inside one.
    function closeGuess(keep) {
      if (!guessing) return;
      if (!keep && guessSnap) {
        cellState = guessSnap.cells;
        history = guessSnap.history;
      }
      guessing = false; guessSnap = null;
      container.classList.remove('kn-guessing');
      guessBtn.classList.remove('kn-on');
      guessBtn.title = 'Try a line without committing to it';
      hintBtn.disabled = false;
      hintBtn.title = '';
      for (var i = 0; i < cellEls.length; i++) cellEls[i].classList.remove('kn-guessed');
    }

    function endGuess(keep) {
      if (!guessing) return;
      closeGuess(keep);
      setStatus('');
      paintAll();
    }

    // Off the way it went on, and the board goes back with it.
    guessBtn.addEventListener('click', function () {
      if (guessing) endGuess(false); else startGuess();
    });

    hintBtn.addEventListener('click', function () {
      if (gated) return;
      if (hinting) { if (hintDone) endHint(); return; }
      // Your rings come off before the hint draws its own -- two sets of marks
      // on one board read as a single confused argument, and leaving
      // highlight mode on meant the first square you pressed afterwards drew
      // another diagonal instead of taking the advice you just asked for.
      // Set aside, not thrown away: endHint puts them back.
      stashedMarks = marked; stashedCycle = cycle4; stashedHi = highlighting;
      marked = {}; cycle4 = {};
      setHighlighting(false);
      paintAll();
      clearHintMarks();
      var pieces = [], crossed = [], i;
      for (i = 0; i < cellState.length; i++) {
        if (cellState[i] === KNIGHT) pieces.push(i);
        else if (cellState[i] === MARK) crossed.push(i);
      }
      var h = Knights.hint(puzzle, pieces, engineBoard, crossed);
      var piece = puzzle.rules.bishop ? 'bishop' : 'knight';
      var lines = puzzle.rules.bishop ? 'diagonals' : 'lines';

      hintStages = hintStagesFor(h, piece, lines);
      // Anyone who has asked not to be shown motion gets the whole argument at
      // once instead of a sequence they cannot slow down. It is held for as
      // long as the sequence would have taken, so it is no quicker a way
      // through. The lines are joined as pieces, not as strings: joining
      // them as strings printed each coloured word with its colour's name
      // stuck to it ("These squares,why are all...").
      if (stillMotion && hintStages.length > 1) {
        var all = hintStages;
        hintStages = [{
          text: all.reduce(function (acc, st, i) {
            return acc.concat(i ? [' '] : [], typeof st.text === 'string' ? [st.text] : st.text);
          }, []),
          bad: all.some(function (st) { return st.bad; }),
          marks: all.reduce(function (acc, st) {
            return acc.concat(st.marks || []);
          }, []),
          hold: all.slice(0, -1).reduce(function (ms, st) { return ms + stageMs(st.text); },
                                        LAST_STAGE_MS)
        }];
      }

      // What the hint wants done, so it knows when it has been done. A
      // crossing-off is finished when every square it named carries a cross;
      // a forced piece when the piece is there.
      hintAsk = null;
      if (h.cells && h.cells.length) {
        if (h.type === 'eliminate') hintAsk = { cells: h.cells.slice(), want: MARK };
        else if (h.type === 'forced') hintAsk = { cells: h.cells.slice(), want: KNIGHT };
        else if (h.type === 'remove' || h.type === 'uncross') {
          hintAsk = { cells: h.cells.slice(), want: EMPTY };
        }
      }
      hintWaiting = null;

      hinting = true;
      hintAt = 0;
      hintBtn.textContent = 'Got it';
      hintBtn.classList.add('kn-on');
      hintDone = false;
      hintBtn.disabled = true;           // until the last stage is up
      hintBtn.title = 'Available once the hint has finished';
      container.classList.add('kn-hinting');
      container.classList.add('kn-hintup');
      holdControls(true);
      sfx.hintTone();
      playStage();
    });

    hiClearBtn.addEventListener('click', function () {
      if (hinting) return;
      marked = {}; cycle4 = {};
      paintAll();
    });

    function setHighlighting(on) {
      highlighting = on;
      hiBtn.classList.toggle('kn-on', on);
      hiBtn.title = on
        ? 'Click a square to ring one diagonal through it, again for the other, again for none.'
        : 'Ring the diagonals through a square';
    }

    hiBtn.addEventListener('click', function () {
      if (hinting) return;
      setHighlighting(!highlighting);
    });

    autoBox.addEventListener('change', paintAll);
    soundBox.addEventListener('change', function () { sfx.enabled(soundBox.checked); });

    newBtn.addEventListener('click', function () { newGame(); });
    dailyBtn.addEventListener('click', function () { newGame(null, dayKey()); });

    if (lbBtn) lbBtn.addEventListener('click', function () {
      if (hinting) return;
      openBoard();
    });

    /* -------------------------------------------------------- new game */
    // The rules are a single quiet line rather than a panel: there are only
    // ever three of them, they change with the mode, and a player should not
    // have to open anything to find out what game they are playing.
    function describeRules() {
      var r = puzzle.rules, piece = r.bishop ? 'bishop' : 'knight';
      var parts = ['one ' + piece + ' per region'];
      if (r.knight) parts.push('none a knight&rsquo;s move apart');
      if (r.bishop) parts.push('none sharing a diagonal');
      if (r.touch) parts.push('none touching');
      if (r.rowcol) parts.push('one per row and column');
      ruleLine.innerHTML = parts.join(' &middot; ');
    }

    function newGame(forcedSeed, dayKey) {
      // A board still on its way for an earlier click is not wanted now. It
      // is kept for the next New puzzle rather than thrown away.
      waiting = null;
      container.classList.remove('kn-building');
      // A hint belongs to the board it was about. Left running across a new
      // one it would hold a board it no longer describes, with the button
      // still offering to dismiss something that is not on the screen.
      endHint();
      // Nothing is announced here. A clash is already shown on the board and
      // heard; the board's own state says what is left; and a wait short
      // enough not to be noticed does not need narrating. The line exists for
      // hints, which are the one thing with no other way to reach the player.
      setStatus('');
      stopClock();
      // Yield once so the status paints before the generator takes the
      // thread. This has to be a timeout, not requestAnimationFrame: a page
      // loaded in a background tab gets no animation frames at all, and the
      // board would sit unbuilt until the tab was focused.
      // Every path reads the table now, and it is fetched once and kept, so
      // waiting on it costs nothing after the first board.
      loadDailies().then(function () { setTimeout(build, 16); });

      function build() {
        var n = opts.n;
        var preset = mode;
        var label = null;

        var t0 = Date.now();
        var p;
        if (dayKey) {
          // The puzzle of the day comes from the shipped table, which is the
          // same file the leaderboard checks answers against, so the board a
          // player sees and the board the server scores cannot differ. Only if
          // the table is missing or the date falls outside it does this fall
          // back to rebuilding the board from the date.
          var row = dailyTable && dailyTable[dayKey + ':' + mode];
          p = row ? Knights.fromRow(row) : Knights.daily(dayKey, { preset: mode });
          isDaily = !!p; dailyKey = p ? dayKey : null; submitted = false;

        } else {
          isDaily = false; dailyKey = null; submitted = false;
          // A named seed has to be honoured, so it is built here.
          if (forcedSeed) {
            p = Knights.generate({ n: n, preset: preset, seed: forcedSeed });
          } else {
            // A board from the background if one is ready. If not, the board
            // on screen is set aside while the ones being built are hurried:
            // a second or two for knights, and for bishops about a second when
            // its workers are already under way, ten or so from a standing
            // start.
            var answered = false;
            takeSpare(preset, function (row) {
              answered = true;
              container.classList.remove('kn-building');
              if (row) {
                var q = Knights.fromRow(row);
                q.dailyKey = null;
                setStatus('');
                startFrom(q, label);
                return;
              }
              // No worker to be had: build it here, and freeze for it.
              var made = Knights.generate({ n: n, preset: preset });
              if (!made) {
                setStatus('Could not build a puzzle with those settings. Try again.', true);
                return;
              }
              setStatus('');
              startFrom(made, label);
            });
            if (!answered) {
              // Cards come down so nothing on them can be pressed meanwhile --
              // the start card's Start would begin a daily about to be
              // replaced. A daily's blur stays: faded is not hidden.
              closeOverlays();
              container.classList.add('kn-building');
              setStatus('Building a new board…');
            }
            return;
          }
        }
        if (!p) {
          setStatus(dayKey ? 'Could not build today\u2019s puzzle. Try again.'
                           : 'Could not build a puzzle with those settings. Try again.', true);
          return;
        }
        startFrom(p, label);
      }
    }

    // A line to show once the board is up. newGame clears the status on its
    // way in -- rightly, since a message about the last board should not
    // outlive it -- so a message about why THIS board is here has to wait for
    // the build rather than be written before it and wiped.
    var pendingNote = null;

    // Everything that puts a built board on the screen. Pulled out of newGame
    // so a board arriving from a shared link takes exactly the same path as
    // one the generator just made -- there is no second way to start a game.
    function startFrom(p, label) {
      puzzle = p;
      engineBoard = Knights.makeBoard(p.n, p.rules);
      cellState = new Uint8Array(p.n * p.n);
      history = []; solved = false; elapsed = 0;
      shareMs = 0; challengeMs = 0;
      closeGuess(true);   // nothing to put back: the board is being replaced
      marked = {}; cycle4 = {};
      stashedMarks = null; stashedCycle = null; stashedHi = false;
      setHighlighting(false);
      hiBtn.style.display = p.rules.bishop ? '' : 'none';
      hiClearBtn.style.display = p.rules.bishop ? '' : 'none';
      clock.textContent = '0:00';
      winBox.classList.remove('kn-show');

      // No difficulty label. It measures how much look-ahead the solver
      // needed, which is not the same as how hard a board feels, and an
      // unreliable number on the board only invites it to be trusted.
      sub.textContent = (label ? label + ' · ' : (isDaily ? 'Daily · ' : '')) +
        p.k + ' ' + (p.rules.bishop ? 'bishops' : 'knights');
      sub.title = '';
      if (isDaily) {
        var done = todayRecord(mode, dailyKey);
        if (done) sub.title = 'You solved this one in ' + fmtTime(done.ms) + '.';
      }
      if (isDaily) showGate(); else hideGate();
      paintChoice();
      buildBoard();
      describeRules();
      if (pendingNote) {
        setStatus(pendingNote.text, pendingNote.bad);
        pendingNote = null;
      }
      hidePostPrompt();
    }

    // A board rebuilt from a shared link. Casual by construction: no start
    // gate, no daily record, nothing posted -- the leaderboard is keyed by
    // date and a board someone sent you has no date.
    function fromLink(id, wantMode, beatMs) {
      var p;
      try {
        p = Knights.puzzleFromId(id, wantMode === 'bishops' ? 'bishops' : 'packing');
      } catch (e) {
        pendingNote = { text: e.message +
          '. Here is today’s puzzle instead.', bad: true };
        return false;
      }
      endHint();
      closeOverlays();
      if (wantMode !== mode) { mode = wantMode; paintTabs(); }
      isDaily = false; dailyKey = null; submitted = false;
      startFrom(p, 'Shared');
      // After startFrom, which clears it along with the rest of the board.
      if (beatMs > 0) {
        challengeMs = beatMs;
        setStatus('The time to beat: ' + fmtTime(beatMs));
      }
      return true;
    }

    /* ---------------------------------------------------------- launch */
    var initialSeed = opts.seed;
    if (opts.readQueryString && typeof window !== 'undefined') {
      var q = new URLSearchParams(window.location.search);
      if (q.get('seed')) initialSeed = q.get('seed');
      if (q.get('mode') === 'bishops' || q.get('mode') === 'packing') mode = q.get('mode');
    }
    paintTabs();
    // The background generator starts here rather than on a tab switch. It
    // used to sit inside setMode, which is only ever reached from a tab click,
    // so nobody who stayed on the game they opened ever got a board built for
    // them -- New puzzle quietly fell back to the shipped table instead.
    fillSpares('packing');
    fillSpares('bishops');
    // A shared board is addressed by path -- /knights_<id> -- which on a
    // static host arrives here through the 404 page. The pattern is strict so
    // that a genuine mistyped path still reads as one.
    var linked = null;
    if (opts.routeFromPath && typeof window !== 'undefined') {
      var seg = /^\/(knights|bishops)\/([A-Za-z0-9_-]{8,})\/?$/.exec(
        window.location.pathname);
      if (seg) {
        // ?t= is a time to beat, in whole seconds, put there by the share
        // button of whoever solved it. Anything that is not a believable
        // number of seconds is ignored rather than argued with: the board is
        // the point of the link and it should still open.
        var t = parseInt(new URLSearchParams(window.location.search).get('t'), 10);
        var beat = (isFinite(t) && t > 0 && t < 24 * 3600) ? t * 1000 : 0;
        linked = { id: seg[2], mode: seg[1] === 'bishops' ? 'bishops' : 'packing',
                   beat: beat };
      }
    }
    if (linked) {
      paintTabs();
      if (!fromLink(linked.id, linked.mode, linked.beat)) newGame(null, dayKey());
    } else if (opts.notFound) {
      pendingNote = { text: 'There is no page at that address. ' +
                            'Here is today’s puzzle instead.', bad: true };
      newGame(null, dayKey());
    } else if (opts.daily || (opts.readQueryString && typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('daily') !== null)) {
      newGame(null, dayKey());
    } else {
      newGame(initialSeed);
    }

    return {
      newGame: newGame,
      get puzzle() { return puzzle; }
    };
  }

  return {
    mount: mount, dayKey: dayKey,
    todayRecord: todayRecord,
    // The site's front page reads these to show today's state without
    // loading the game.
    readStore: readStore
  };
}));
