/* Market Maker: page UI. All game rules live in mm-engine.js (window.MM). */
(function () {
  'use strict';
  var MM = window.MM;
  var CFG = MM.CONFIG;
  var $ = function (id) { return document.getElementById(id); };

  var game, bid, ask, startedAt, timerId;

  /* ---------------- formatting ---------------- */
  function fmt(x) { return String(Math.round(x * 100) / 100); }
  function signed(x) {
    var v = Math.round(x * 100) / 100;
    return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
  }
  function tone(el, x) {
    el.classList.toggle('pos', x > 0.004);
    el.classList.toggle('neg', x < -0.004);
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function botName(id) { return MM.botById(id).name; }
  function clock(ms) {
    var s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  /* ---------------- seed handling ---------------- */
  function randomSeed() {
    var a = 'abcdefghjkmnpqrstuvwxyz23456789', s = '';
    var buf = new Uint32Array(6);
    (window.crypto || window.msCrypto).getRandomValues(buf);
    for (var i = 0; i < 6; i++) s += a[buf[i] % a.length];
    return s;
  }
  function seedFromURL() {
    var p = new URLSearchParams(location.search).get('seed');
    return p && /^[\w-]{1,40}$/.test(p) ? p : null;
  }
  function setURLSeed(seed) {
    var u = new URL(location.href);
    u.searchParams.set('seed', seed);
    history.replaceState(null, '', u);
  }

  /* ---------------- game flow ---------------- */
  function start(seed) {
    game = MM.newGame(seed || randomSeed());
    setURLSeed(game.seed);
    bid = 9.5; ask = 11.5;
    startedAt = Date.now();
    clearInterval(timerId);
    timerId = setInterval(function () { $('mm-clock').textContent = clock(Date.now() - startedAt); }, 250);
    $('mm-seed').textContent = game.seed;
    $('mm-log').innerHTML = '';
    $('mm-end').hidden = true;
    $('mm-table').hidden = false;
    $('mm-bots-card').hidden = false;
    $('mm-error').textContent = '';
    renderAll();
    $('mm-bid').focus();
  }

  function submit() {
    if (game.done) return;
    readInputs();
    var err = MM.validateQuote(bid, ask);
    if (err) { $('mm-error').textContent = err; return; }
    $('mm-error').textContent = '';
    var events = MM.submitQuote(game, bid, ask);
    logEvents(events);
    if (game.done) {
      clearInterval(timerId);
      renderAll();
      showEnd(Date.now() - startedAt);
    } else {
      renderAll();
    }
  }

  function readInputs() {
    var b = parseFloat($('mm-bid').value), a = parseFloat($('mm-ask').value);
    if (!isNaN(b)) bid = b;
    if (!isNaN(a)) ask = a;
  }

  function snap(x) { return Math.round(x / CFG.tick) * CFG.tick; }

  function nudge(dMid, dWidth) {
    readInputs();
    var nb = snap(bid + dMid - dWidth), na = snap(ask + dMid + dWidth);
    if (na - nb < CFG.tick) return;                 // can't cross or lock
    if (nb < CFG.minPrice - 1 || na > CFG.maxPrice + 1) return;
    bid = nb; ask = na;
    renderQuote();
  }

  /* ---------------- rendering ---------------- */
  function renderAll() {
    renderDice();
    renderStatus();
    renderQuote();
    renderChart();
  }

  function renderDice() {
    var wrap = $('mm-dice');
    wrap.innerHTML = '';
    var shown = {};
    var revealedCount = game.done ? CFG.dice : game.round - 1;
    for (var k = 0; k < revealedCount; k++) shown[game.revealOrder[k]] = true;
    for (var i = 0; i < CFG.dice; i++) {
      var d = el('div', 'mm-die' + (shown[i] ? ' up' : ''));
      d.setAttribute('role', 'img');
      if (shown[i]) {
        d.appendChild(pips(game.dice[i]));
        d.setAttribute('aria-label', 'Die showing ' + game.dice[i]);
      } else {
        d.appendChild(el('span', 'mm-q', '?'));
        d.setAttribute('aria-label', 'Hidden die');
      }
      wrap.appendChild(d);
    }
  }

  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function pips(n) {
    var g = el('div', 'mm-pips');
    for (var i = 0; i < 9; i++) g.appendChild(el('span', PIPS[n].indexOf(i) >= 0 ? 'on' : ''));
    return g;
  }

  function renderStatus() {
    $('mm-round').textContent = game.done ? 'Settled' : 'Round ' + game.round + ' of ' + CFG.rounds;
    var hint = game.done ? '' :
      game.round === 1 ? 'Nothing revealed yet.' :
      game.round === CFG.rounds ? 'All three dice are up.' :
      (game.round - 1) + (game.round === 2 ? ' die' : ' dice') + ' revealed.';
    if (!game.done && game.round >= MM.botById('insider').from && game.round < CFG.rounds)
      hint += ' The late insider is trading now.';
    $('mm-hint').textContent = hint;
    $('mm-pos').textContent = signed(game.position);
    tone($('mm-pos'), game.position);
    $('mm-cash').textContent = signed(game.cash);
    var bar = $('mm-posbar');
    var pct = Math.abs(game.position) / CFG.positionLimit * 50;
    bar.style.left = (game.position >= 0 ? 50 : 50 - pct) + '%';
    bar.style.width = pct + '%';
    bar.classList.toggle('neg', game.position < 0);
    $('mm-submit').disabled = game.done;
  }

  function renderQuote() {
    $('mm-bid').value = fmt(bid);
    $('mm-ask').value = fmt(ask);
    $('mm-mid').textContent = fmt((bid + ask) / 2);
    $('mm-width').textContent = fmt(ask - bid);
  }

  function logEvents(events) {
    var log = $('mm-log');
    events.forEach(function (e) {
      var li;
      if (e.type === 'quote') {
        li = el('li', 'q', 'Round ' + e.round + ': you quote ' + fmt(e.bid) + ' @ ' + fmt(e.ask));
      } else if (e.type === 'fill') {
        var verb = e.q > 0 ? 'sells you ' : 'buys from you ';
        li = el('li', 'f ' + (e.q > 0 ? 'buy' : 'sell'),
          botName(e.bot) + ' ' + verb + Math.abs(e.q) + (Math.abs(e.q) > 1 ? ' lots' : ' lot') +
          ' at ' + fmt(e.price) + (e.cut ? ' (cut at your limit)' : ''));
      } else if (e.type === 'pass') {
        li = el('li', 'p', botName(e.bot) + ' passes');
      } else if (e.type === 'blocked') {
        li = el('li', 'p', botName(e.bot) + ' wanted to ' + (e.wanted > 0 ? 'sell' : 'buy') +
          ', but you are at your limit');
      } else if (e.type === 'reveal') {
        li = el('li', 'r', 'A die is turned over: ' + e.value);
      } else if (e.type === 'settle') {
        li = el('li', 'r', 'Settles at ' + e.sum + '. Your profit: ' + signed(e.pnl));
      }
      if (li) log.appendChild(li);
    });
    log.scrollTop = log.scrollHeight;
  }

  /* Chart: x = round, y = price. Shows your bid/ask band and mid for each
   * round played, the public conditional mean in force while you quoted it,
   * and the true sum once the game settles. */
  function renderChart() {
    var svg = $('mm-chart');
    var W = 560, H = 240, L = 40, R = 16, T = 14, B = 30;
    var hist = game.history;
    var lo = 3, hi = 18;
    hist.forEach(function (h) { lo = Math.min(lo, h.bid); hi = Math.max(hi, h.ask); });
    var x = function (r) { return L + (r - 0.5) / CFG.rounds * (W - L - R); };
    var y = function (v) { return T + (hi - v) / (hi - lo) * (H - T - B); };
    var s = '';
    for (var v = Math.ceil(lo / 3) * 3; v <= hi; v += 3) {
      s += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/>';
      s += '<text class="tick" x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
    }
    for (var r = 1; r <= CFG.rounds; r++) {
      s += '<text class="tick" x="' + x(r) + '" y="' + (H - 8) + '" text-anchor="middle">R' + r + '</text>';
    }
    var bw = (W - L - R) / CFG.rounds * 0.34;
    hist.forEach(function (h) {
      s += '<rect class="band" x="' + (x(h.round) - bw / 2) + '" width="' + bw + '" y="' + y(h.ask) +
        '" height="' + Math.max(1, y(h.bid) - y(h.ask)) + '"><title>Round ' + h.round + ': ' +
        fmt(h.bid) + ' @ ' + fmt(h.ask) + '</title></rect>';
    });
    function path(key) {
      return hist.map(function (h, i) { return (i ? 'L' : 'M') + x(h.round) + ' ' + y(h[key]); }).join(' ');
    }
    if (hist.length) {
      s += '<path class="fair" d="' + path('publicMean') + '"/>';
      s += '<path class="mid" d="' + path('mid') + '"/>';
      hist.forEach(function (h) {
        s += '<circle class="fair-pt" cx="' + x(h.round) + '" cy="' + y(h.publicMean) + '" r="4"><title>Fair value ' + fmt(h.publicMean) + '</title></circle>';
        s += '<circle class="mid-pt" cx="' + x(h.round) + '" cy="' + y(h.mid) + '" r="4"><title>Your mid ' + fmt(h.mid) + '</title></circle>';
      });
    }
    if (game.done) {
      var S = MM.trueSum(game);
      s += '<line class="truth" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(S) + '" y2="' + y(S) + '"/>';
      s += '<text class="truth-lbl" x="' + (W - R - 4) + '" y="' + (y(S) - 6) + '" text-anchor="end">true sum ' + S + '</text>';
    }
    svg.innerHTML = s;
  }

  function showEnd(ms) {
    var b = MM.breakdown(game);
    var S = MM.trueSum(game);
    var pnl = MM.pnl(game);
    $('mm-table').hidden = true;
    $('mm-bots-card').hidden = true;
    $('mm-end').hidden = false;
    $('mm-end-sum').textContent = game.dice.join(' + ') + ' = ' + S;
    var p = $('mm-end-pnl');
    p.textContent = signed(pnl);
    tone(p, pnl);
    $('mm-end-meta').textContent = b.lots + ' lots traded in ' + clock(ms) +
      (game.position ? ', settled ' + signed(game.position) + ' lots at ' + S : ', finished flat');

    var rows = [
      ['Half-spread captured', b.halfSpread, 'What you earn by buying below and selling above your own mid.'],
      ['Mid placement', b.midError, 'Your mid against the fair value on the revealed dice when you traded.'],
      ['Spread earned', b.spread, 'The two lines above: your edge on each trade at the moment you made it.', true],
      ['Adverse selection', b.adverse, 'How the dice moved against your fills afterwards. Informed traders make this negative.', true],
      ['Total', b.total, '', true]
    ];
    var tb = $('mm-break');
    tb.innerHTML = '';
    rows.forEach(function (r) {
      var tr = el('tr', r[3] ? 'strong' : '');
      tr.appendChild(el('th', '', r[0]));
      var td = el('td', 'num', signed(r[1]));
      tone(td, r[1]);
      tr.appendChild(td);
      tr.appendChild(el('td', 'note', r[2]));
      tb.appendChild(tr);
    });

    var bt = $('mm-bybot');
    bt.innerHTML = '';
    MM.BOTS.forEach(function (bot) {
      var x = b.byBot[bot.id];
      var tr = el('tr');
      tr.appendChild(el('th', '', bot.name));
      tr.appendChild(el('td', 'num', String(x.lots)));
      [x.spread, x.adverse, x.total].forEach(function (v) {
        var td = el('td', 'num', signed(v));
        tone(td, v);
        tr.appendChild(td);
      });
      bt.appendChild(tr);
    });
    $('mm-again').focus();
  }

  /* ---------------- wiring ---------------- */
  function init() {
    var bots = $('mm-bots');
    MM.BOTS.forEach(function (b) {
      var li = el('li');
      li.appendChild(el('strong', '', b.name));
      li.appendChild(document.createTextNode(' ' + b.blurb +
        (b.edge != null ? ' Trades when it sees more than ' + b.edge + ' of value past your quote.' : '')));
      bots.appendChild(li);
    });

    $('mm-form').addEventListener('submit', function (e) { e.preventDefault(); submit(); });
    ['mm-bid', 'mm-ask'].forEach(function (id) {
      $(id).addEventListener('change', function () { readInputs(); renderQuote(); });
    });
    $('mm-up').addEventListener('click', function () { nudge(CFG.tick, 0); });
    $('mm-down').addEventListener('click', function () { nudge(-CFG.tick, 0); });
    $('mm-wider').addEventListener('click', function () { nudge(0, CFG.tick); });
    $('mm-tighter').addEventListener('click', function () { nudge(0, -CFG.tick); });
    $('mm-again').addEventListener('click', function () { start(); });
    $('mm-replay').addEventListener('click', function () { start(game.seed); });
    $('mm-new').addEventListener('click', function () { start(); });

    document.addEventListener('keydown', function (e) {
      if (!game || game.done || e.altKey || e.ctrlKey || e.metaKey) return;
      var k = e.key, handled = true;
      if (k === 'ArrowUp') nudge(CFG.tick, 0);
      else if (k === 'ArrowDown') nudge(-CFG.tick, 0);
      else if (k === 'ArrowRight') nudge(0, CFG.tick);
      else if (k === 'ArrowLeft') nudge(0, -CFG.tick);
      else handled = false;
      if (handled) e.preventDefault();
    });

    start(seedFromURL());
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}());
