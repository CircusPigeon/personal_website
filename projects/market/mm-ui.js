/* Market Maker: page UI. All game rules live in mm-engine.js (window.MM). */
(function () {
  'use strict';
  var MM = window.MM;
  var $ = function (id) { return document.getElementById(id); };

  var game, mode, bid, ask, lastRec;
  var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  /* ---------------- helpers ---------------- */
  function fmt(x) { return String(Math.round(x * 100) / 100); }
  function money(x) {
    var v = Math.round(x * 100) / 100;
    return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function lots(n) { return n + (n === 1 ? ' lot' : ' lots'); }
  function snap(x) { return Math.round(x / mode.tick) * mode.tick; }

  /* ---------------- seed and mode in the URL ---------------- */
  function randomSeed() {
    var a = 'abcdefghjkmnpqrstuvwxyz23456789', s = '', buf = new Uint32Array(6);
    window.crypto.getRandomValues(buf);
    for (var i = 0; i < 6; i++) s += a[buf[i] % a.length];
    return s;
  }
  function fromURL() {
    var p = new URLSearchParams(location.search);
    var seed = p.get('seed'), m = p.get('mode');
    return {
      seed: seed && /^[\w-]{1,40}$/.test(seed) ? seed : null,
      mode: m && MM.MODES[m] ? m : null
    };
  }
  function toURL() {
    var u = new URL(location.href);
    u.searchParams.set('mode', game.mode);
    u.searchParams.set('seed', game.seed);
    history.replaceState(null, '', u);
  }

  /* ---------------- game flow ---------------- */
  function start(modeId, seed) {
    closeConfirm();
    game = MM.newGame(seed || randomSeed(), modeId || (game && game.mode) || 'dice');
    mode = MM.MODES[game.mode];
    toURL();
    var s = MM.suggestQuote(game);
    bid = s.bid; ask = s.ask;
    $('seed').textContent = game.mode + '/' + game.seed;
    $('question').textContent = 'Make a market on ' + mode.question + '.';
    show('quote');
    renderModes(); renderStatus(); renderPieces(); renderQuote();
  }

  function show(which) {
    $('quote').hidden = which !== 'quote';
    $('result').hidden = which !== 'result';
    $('end').hidden = which !== 'end';
  }

  function submit() {
    if (game.done) return;
    readInputs();
    var err = MM.validateQuote(game, bid, ask);
    if (err) { $('error').textContent = err; return; }
    $('error').textContent = '';
    blurInputs();
    lastRec = MM.submitQuote(game, bid, ask);
    showFresh = true;
    renderResult(lastRec);
    show('result');
    renderStatus(); renderPieces();
    $('next').focus({ preventScroll: true });
  }

  function next() {
    if (game.done) { renderEnd(); show('end'); $('again').focus({ preventScroll: true }); return; }
    showFresh = false;
    show('quote');
    renderPieces();
    renderQuote();
  }

  /* ---------------- quote editing ---------------- */
  function readInputs() {
    var b = parseFloat(String($('bid').value).replace(',', '.'));
    var a = parseFloat(String($('ask').value).replace(',', '.'));
    if (!isNaN(b)) bid = b;
    if (!isNaN(a)) ask = a;
  }
  function blurInputs() {
    var a = document.activeElement;
    if (a && (a.id === 'bid' || a.id === 'ask')) a.blur();
  }
  function setQuote(nb, na) {
    nb = snap(nb); na = snap(na);
    if (na - nb < mode.tick) { $('error').textContent = 'Your buy price has to stay below your sell price.'; return false; }
    $('error').textContent = '';
    bid = nb; ask = na;
    renderQuote();
    return true;
  }
  function stepSide(side, dir) {
    readInputs();
    if (side === 'bid') setQuote(bid + dir * mode.tick, ask);
    else setQuote(bid, ask + dir * mode.tick);
  }
  function shift(dir) { readInputs(); setQuote(bid + dir * mode.tick, ask + dir * mode.tick); }
  function widen(dir) { readInputs(); setQuote(bid - dir * mode.tick, ask + dir * mode.tick); }

  /* ---------------- rendering ---------------- */
  function renderModes() {
    var nav = $('modes');
    nav.innerHTML = '';
    Object.keys(MM.MODES).forEach(function (id) {
      var b = el('button', id === game.mode ? 'on' : '', MM.MODES[id].name);
      b.type = 'button';
      b.setAttribute('aria-pressed', id === game.mode ? 'true' : 'false');
      b.addEventListener('click', function () {
        if (id === game.mode && !game.rounds.length) return;
        if (game.rounds.length && !game.done) return askSwitch(id);
        replayed = false; start(id);
      });
      nav.appendChild(b);
    });
  }

  // A game is under way: ask in the page before throwing it away.
  function askSwitch(id) {
    var box = $('confirm');
    $('confirm-text').textContent = (id === game.mode ? 'Start a new ' : 'Leave this game and start ') +
      MM.MODES[id].name + (id === game.mode ? ' game? This one will be lost.' : '? This game will be lost.');
    box.dataset.mode = id;
    box.hidden = false;
    $('confirm-yes').focus({ preventScroll: true });
  }
  function closeConfirm() { $('confirm').hidden = true; }

  function renderStatus() {
    var R = MM.CONFIG.rounds, r = game.done ? R : game.round;
    $('round-label').textContent = game.done ? 'Settled' : 'Round ' + r + ' of ' + R;
    var dots = $('dots');
    dots.innerHTML = '';
    for (var i = 1; i <= R; i++) dots.appendChild(el('i', i < r || game.done ? 'done' : i === r ? 'now' : ''));
    var p = game.position;
    var pos = $('pos');
    pos.textContent = p > 0 ? 'Long ' + p : p < 0 ? 'Short ' + (-p) : 'Flat';
    pos.className = 'pos' + (p > 0 ? ' long' : p < 0 ? ' short' : '');
    pos.title = 'Your position: you can hold at most ' + MM.CONFIG.positionLimit + ' either way';
  }

  var SUITS = ['♠', '♥', '♦', '♣'];
  var showFresh = false; // highlight just-turned pieces on the result screen only
  var NOUN = { dice: ['die', 'dice'], high: ['die', 'dice'], cards: ['card', 'cards'], coins: ['coin', 'coins'] };

  // One line under the pieces on what turns over next, and that it's luck.
  function renderRevealNote() {
    var note = $('reveal-note');
    if (game.done || $('quote').hidden) { note.textContent = ''; return; }
    var r = game.round, n = NOUN[game.mode] || ['piece', 'pieces'];
    var k = r < MM.CONFIG.rounds ? mode.reveal[r - 1] : 0;
    var next = k === 1 ? 'the leftmost hidden ' + n[0] : 'the ' + k + ' leftmost hidden ' + n[1];
    var left = game.pieces.length - MM.publicIdx(game, r).length;
    var text = r === MM.CONFIG.rounds ?
      'Last round. ' + (left === 1 ? 'The last ' + n[0] + ' turns' : 'The last ' + left + ' ' + n[1] + ' turn') + ' over when the game settles.' :
      'After this round ' + next + ' turn' + (k === 1 ? 's' : '') + ' over.';
    if (r === 1) text = { dice: 'Fair dice, rolled at random. ', high: 'Fair dice, rolled at random. ',
      cards: 'Dealt at random from one deck. ', coins: 'Fair coins, flipped at random. ' }[game.mode] + text;
    note.textContent = text;
  }
  function renderPieces() {
    var wrap = $('pieces');
    wrap.innerHTML = '';
    wrap.className = 'pieces ' + mode.look;
    var shown = {}, fresh = {};
    var pub = game.done ? game.pieces.map(function (_, i) { return i; }) : MM.publicIdx(game, game.round);
    pub.forEach(function (i) { shown[i] = true; });
    if (showFresh && lastRec && lastRec.reveal && !game.done) lastRec.reveal.idx.forEach(function (i) { fresh[i] = true; });
    var suitUse = {};
    game.pieces.forEach(function (v, i) {
      var up = !!shown[i];
      var d = el('div', 'piece' + (up ? ' up' : '') + (fresh[i] ? ' fresh' : ''));
      if (mode.look === 'dice') {
        if (up) d.appendChild(pips(v)); else d.appendChild(el('span', 'q', '?'));
        d.setAttribute('aria-label', up ? 'die showing ' + v : 'hidden die');
      } else if (mode.look === 'cards') {
        var k = suitUse[v] = (suitUse[v] || 0) + 1;
        var suit = SUITS[(v + k) % 4];
        if (up) {
          d.appendChild(el('span', 'rank', mode.label(v)));
          d.appendChild(el('span', 'suit' + (suit === '♥' || suit === '♦' ? ' red' : ''), suit));
        } else d.appendChild(el('span', 'q', '?'));
        d.setAttribute('aria-label', up ? 'card ' + mode.label(v) : 'hidden card');
      } else {
        d.textContent = up ? mode.label(v) : '';
        if (up && v) d.classList.add('heads');
        d.setAttribute('aria-label', up ? (v ? 'heads' : 'tails') : 'hidden coin');
      }
      d.setAttribute('role', 'img');
      wrap.appendChild(d);
    });
    renderRevealNote();
  }

  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function pips(n) {
    var g = el('div', 'pips');
    for (var i = 0; i < 9; i++) g.appendChild(el('span', PIPS[n].indexOf(i) >= 0 ? 'on' : ''));
    return g;
  }

  function renderQuote() {
    $('bid').value = fmt(bid);
    $('ask').value = fmt(ask);
    renderMid();
    $('go').textContent = game.round === MM.CONFIG.rounds ? 'Open the last round' : 'Open the market';
  }

  // Middle and width of the market, so recentering after a reveal is easy to see.
  function renderMid() {
    var b = parseFloat(String($('bid').value).replace(',', '.')), a = parseFloat(String($('ask').value).replace(',', '.'));
    $('mid').textContent = isNaN(b) || isNaN(a) || a <= b ? '' : 'Middle ' + fmt((a + b) / 2) + ' \u00b7 width ' + fmt(a - b);
  }

  function renderResult(rec) {
    var traded = rec.trades.filter(function (t) { return t.q; });
    $('result-title').textContent = traded.length === 0 ? 'Nobody traded with you' :
      traded.length === 1 ? 'One trade' : traded.length + ' trades';
    var passed = rec.trades.length - traded.length;
    if (traded.length && passed) $('result-title').textContent += ', ' + passed + ' passed';
    var ul = $('trades');
    ul.innerHTML = '';
    // Identical passes (same trader, same reason) show once with a count.
    var shownTrades = [];
    rec.trades.forEach(function (t) {
      var dup = !t.q && shownTrades.filter(function (u) { return !u.q && u.trader === t.trader && u.why === t.why; })[0];
      if (dup) dup.times = (dup.times || 1) + 1; else shownTrades.push(Object.assign({}, t));
    });
    shownTrades.forEach(function (t) {
      var li = el('li', t.q > 0 ? 'bought' : t.q < 0 ? 'sold' : 'passed');
      var head = el('div', 'head');
      head.appendChild(el('span', 'what', t.q > 0 ? 'You bought ' + lots(t.q) + ' at ' + fmt(t.price) :
        t.q < 0 ? 'You sold ' + lots(-t.q) + ' at ' + fmt(t.price) :
        t.wanted ? 'Blocked by your limit' : 'Passed'));
      var who = el('span', 'who', t.name + (t.times ? ' \u00d7' + t.times : ''));
      who.appendChild(el('span', 'knows knows-' + t.knows, t.knows === 'more' ? 'knows more' : t.knows === 'less' ? 'knows less' : 'knows what you know'));
      head.appendChild(who);
      li.appendChild(head);
      li.appendChild(el('p', 'why', t.why));
      ul.appendChild(li);
    });
    var after = 'Fair value was ' + fmt(rec.fair) + '; the middle of your market was ' + fmt(rec.mid) + '.';
    if (rec.reveal) {
      var vals = rec.reveal.values.map(mode.label);
      after += ' Turned over: ' + vals.join(', ') + '.';
      $('next').textContent = 'Next round';
    } else {
      $('next').textContent = 'See how you did';
    }
    $('after').textContent = after;
  }

  function renderEnd() {
    var b = MM.breakdown(game), S = MM.trueValue(game), p = MM.score(game);
    $('end-value').textContent = mode.describe(game.pieces, S);
    var pnl = $('end-pnl');
    pnl.textContent = 'You scored ' + money(p);
    pnl.className = 'end-pnl' + (p > 0.004 ? ' good' : p < -0.004 ? ' bad' : '');
    var skill = $('end-skill');
    skill.textContent = '';
    skill.appendChild(document.createTextNode('With the luck taken out: '));
    skill.appendChild(el('b', '', money(b.skill)));
    skill.title = 'Buying low, selling high, plus what traders who knew more were expected to take from you, minus the risk charge. Same average as your score, far less noise.';
    var ul = $('end-lines');
    ul.innerHTML = '';
    function line(label, v, note) {
      var li = el('li');
      li.appendChild(el('span', '', label));
      li.appendChild(el('b', v > 0.004 ? 'good' : v < -0.004 ? 'bad' : '', money(v)));
      if (note) li.title = note;
      ul.appendChild(li);
    }
    line('Buying low, selling high', b.edge, 'Each trade at your price against the fair value at the time.');
    line('Traders who knew more', b.informed, 'What your counterparties\' private information said the trades were worth to them, at your expense.');
    line('Luck of the draw', b.luck, 'How the hidden pieces fell beyond what anyone in each trade knew. Zero on average.');
    line('Risk charge', -b.risk, 'Charged each time pieces turned over while you held a position: grows with the square of the position and with how much was still hidden.');
    document.querySelector('.end-details').open = false;
    renderChart(S);
    $('tip').textContent = MM.tip(game);
    renderBest(p);
  }

  /* Round-by-round review: your market (bar) against fair value (dot) each
   * round, with the answer as a dashed line. */
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svg(tag, attrs, text) {
    var e = document.createElementNS(SVGNS, tag);
    Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function renderChart(S) {
    var wrap = $('end-chart');
    wrap.innerHTML = '';
    var W = 320, H = 150, L = 42, R = 8, T = 10, B = 26;
    var ys = [S];
    game.rounds.forEach(function (r) { ys.push(r.bid, r.ask, r.fair); });
    var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
    var pad = Math.max((hi - lo) * 0.12, mode.unit * 0.5);
    lo -= pad; hi += pad;
    var y = function (v) { return T + (hi - v) / (hi - lo) * (H - T - B); };
    var n = game.rounds.length;
    var x = function (i) { return L + (i + 0.5) * (W - L - R) / n; };
    var g = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img',
      'aria-label': 'Your market and fair value in each round, and the answer' });
    [lo + pad, (lo + hi) / 2, hi - pad].forEach(function (v) {
      g.appendChild(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'grid' }));
      g.appendChild(svg('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end', class: 'axis' }, fmt(Math.round(v * 4) / 4)));
    });
    g.appendChild(svg('line', { x1: L, x2: W - R, y1: y(S), y2: y(S), class: 'answer' }));
    game.rounds.forEach(function (r, i) {
      var top = y(r.ask), bot = y(r.bid);
      g.appendChild(svg('rect', { x: x(i) - 9, y: top, width: 18, height: Math.max(bot - top, 2), rx: 3, class: 'bar' }));
      g.appendChild(svg('circle', { cx: x(i), cy: y(r.fair), r: 4.5, class: 'fair' }));
      g.appendChild(svg('text', { x: x(i), y: H - 8, 'text-anchor': 'middle', class: 'axis' }, 'Round ' + r.round));
    });
    wrap.appendChild(g);
    wrap.appendChild(el('p', 'chart-note', 'Bar: your market. Dot: fair value. Dashed line: the answer, ' + fmt(S) + '.'));
  }

  /* Best result per mode, kept on this device. A replayed deal doesn't count,
   * since you already know the answer. */
  var replayed = false;
  function renderBest(p) {
    var out = $('end-best');
    out.textContent = '';
    var store;
    try { store = JSON.parse(localStorage.getItem('mm-best-score') || '{}') || {}; } catch (e) { return; }
    var prev = store[game.mode];
    if (replayed) {
      if (prev != null) out.textContent = 'Replays don\'t count toward your best (' + money(prev) + ' in ' + mode.name + ').';
      return;
    }
    if (prev == null || p > prev + 0.004) {
      store[game.mode] = Math.round(p * 100) / 100;
      try { localStorage.setItem('mm-best-score', JSON.stringify(store)); } catch (e) { /* full or private */ }
      out.textContent = prev == null ? '' : 'A new best in ' + mode.name + '. Your old best was ' + money(prev) + '.';
    } else {
      out.textContent = 'Your best in ' + mode.name + ' is ' + money(prev) + '.';
    }
  }

  /* ---------------- wiring ---------------- */
  function init() {
    $('quote').addEventListener('submit', function (e) { e.preventDefault(); submit(); });
    $('next').addEventListener('click', next);
    $('confirm-yes').addEventListener('click', function () { replayed = false; start($('confirm').dataset.mode); });
    $('confirm-no').addEventListener('click', closeConfirm);
    $('again').addEventListener('click', function () { replayed = false; start(game.mode); });
    $('replay').addEventListener('click', function () { replayed = true; start(game.mode, game.seed); });
    $('both-up').addEventListener('click', function () { shift(1); });
    $('both-down').addEventListener('click', function () { shift(-1); });
    Array.prototype.forEach.call(document.querySelectorAll('.step'), function (b) {
      b.addEventListener('click', function () { stepSide(b.dataset.side, +b.dataset.dir); });
    });
    ['bid', 'ask'].forEach(function (id) {
      var inp = $(id);
      inp.addEventListener('focus', function () { inp.select(); });
      inp.addEventListener('input', renderMid);
      inp.addEventListener('blur', function () { readInputs(); renderQuote(); });
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          // On a phone, Enter/Done just closes the keyboard. On a desktop it trades.
          if (touch) inp.blur(); else submit();
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          stepSide(id, e.key === 'ArrowUp' ? 1 : -1);
          inp.select();
        } else if (e.key === 'Escape') inp.blur();
      });
    });
    // Tapping anywhere outside the price boxes closes the keyboard.
    document.addEventListener('pointerdown', function (e) {
      var a = document.activeElement;
      if (a && (a.id === 'bid' || a.id === 'ask') && e.target !== a) a.blur();
    });
    document.addEventListener('keydown', function (e) {
      if (!game || e.altKey || e.ctrlKey || e.metaKey) return;
      var a = document.activeElement;
      if (a && (a.tagName === 'INPUT' || $('guide').open)) return;
      if (!$('confirm').hidden) { if (e.key === 'Escape') closeConfirm(); return; }
      if (!$('quote').hidden) {
        var k = e.key, done = true;
        if (k === 'ArrowUp') shift(1);
        else if (k === 'ArrowDown') shift(-1);
        else if (k === 'ArrowRight') widen(1);
        else if (k === 'ArrowLeft') widen(-1);
        else if (k === 'Enter' && !(a && a.tagName === 'BUTTON')) submit();
        else done = false;
        if (done) e.preventDefault();
      }
    });
    $('guide-open').addEventListener('click', function () {
      var d = $('guide');
      if (d.showModal) d.showModal(); else d.setAttribute('open', '');
      // showModal focuses the only button, "Got it" at the very bottom, which
      // scrolls the guide to its end. Start at the title instead.
      $('guide-title').focus({ preventScroll: true });
      d.scrollTop = 0;
    });
    $('guide').addEventListener('click', function (e) { if (e.target === $('guide')) $('guide').close(); });

    var u = fromURL();
    start(u.mode || 'dice', u.seed);
    // The guide stays closed until asked for: "How to play" opens it.
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
