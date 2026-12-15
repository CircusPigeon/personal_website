/* Market Maker: game engine (no DOM).
 *
 * A hidden number is built from a few hidden pieces (dice, cards or coins).
 * You quote a bid and an ask for four rounds; after rounds 1, 2 and 3 some
 * pieces are turned over for everyone. Each round three traders arrive from
 * a hidden pool. You don't see who they are until the round is over. At the
 * end everything settles at the true value.
 *
 * Runs in the browser (window.MM) and in Node (require), the same way
 * knights.js does, so the tests exercise exactly the code the page runs.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MM = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Seeded RNG (xmur3 + sfc32), as in knights.js.
   * ------------------------------------------------------------------ */
  function xmur3(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    };
  }

  function makeRNG(seed) {
    var h = xmur3(String(seed));
    var a = h(), b = h(), c = h(), d = h();
    function rng() {
      var t = (((a + b) | 0) + d) | 0;
      d = (d + 1) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = (c << 21) | (c >>> 11);
      c = (c + t) | 0;
      return (t >>> 0) / 4294967296;
    }
    for (var i = 0; i < 15; i++) rng();
    rng.int = function (n) { return Math.floor(rng() * n); };
    rng.pick = function (arr) { return arr[rng.int(arr.length)]; };
    rng.shuffle = function (arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = rng.int(i + 1), t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    };
    return rng;
  }

  /* ------------------------------------------------------------------ *
   * Exact distributions. Each returns integer counts: counts[s - lo] is the
   * number of equally likely ways the hidden pieces can make the value s.
   * ------------------------------------------------------------------ */
  function sum(arr) { var s = 0; for (var i = 0; i < arr.length; i++) s += arr[i]; return s; }

  function convolve(a, b) {
    var out = new Array(a.length + b.length - 1).fill(0);
    for (var i = 0; i < a.length; i++) {
      if (!a[i]) continue;
      for (var j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
    }
    return out;
  }

  function choose(n, k) {
    if (k < 0 || k > n) return 0;
    var r = 1;
    for (var i = 1; i <= k; i++) r = r * (n - k + i) / i;
    return Math.round(r);
  }

  // Sum of `hidden` fair dice, shifted by the known sum.
  function diceCounts(knownVals, hidden) {
    var counts = [1];
    for (var k = 0; k < hidden; k++) counts = convolve(counts, [0, 1, 1, 1, 1, 1, 1]);
    return { lo: sum(knownVals), counts: counts };
  }

  // Number of heads among `hidden` fair coins, shifted by known heads.
  function coinCounts(knownVals, hidden) {
    var counts = [];
    for (var k = 0; k <= hidden; k++) counts.push(choose(hidden, k));
    return { lo: sum(knownVals), counts: counts };
  }

  // Sum of ranks of `hidden` cards drawn without replacement from a 52-card
  // deck (ranks 1..13, four of each) with the known cards taken out.
  function cardCounts(knownVals, hidden) {
    var mult = [];
    for (var r = 0; r <= 13; r++) mult.push(r ? 4 : 0);
    knownVals.forEach(function (v) { mult[v]--; });
    var maxS = 13 * hidden;
    // dp[j][s]: ways to choose j cards with rank sum s
    var dp = [];
    for (var j = 0; j <= hidden; j++) dp.push(new Array(maxS + 1).fill(0));
    dp[0][0] = 1;
    for (r = 1; r <= 13; r++) {
      var m = mult[r];
      if (!m) continue;
      var next = dp.map(function (row) { return row.slice(); });
      for (j = 0; j <= hidden; j++) {
        for (var s = 0; s <= maxS; s++) {
          var w = dp[j][s];
          if (!w) continue;
          for (var t = 1; t <= m && j + t <= hidden && s + r * t <= maxS; t++) {
            next[j + t][s + r * t] += w * choose(m, t);
          }
        }
      }
      dp = next;
    }
    return { lo: sum(knownVals), counts: dp[hidden] };
  }

  // Highest of the dice: the known highest K (0 if none) and `hidden` more
  // fair dice. Ways for the maximum to be v: 0 if K > v, v^h if K = v, and
  // v^h - (v-1)^h if K < v.
  function maxCounts(knownVals, hidden) {
    var K = knownVals.length ? Math.max.apply(null, knownVals) : 0, counts = [];
    for (var v = 1; v <= 6; v++) {
      counts.push(K > v ? 0 : K === v ? Math.pow(v, hidden) : Math.pow(v, hidden) - Math.pow(v - 1, hidden));
    }
    return { lo: 1, counts: counts };
  }

  function distMean(d) {
    var num = 0, den = 0;
    for (var i = 0; i < d.counts.length; i++) { num += (d.lo + i) * d.counts[i]; den += d.counts[i]; }
    return num / den;
  }

  /* ------------------------------------------------------------------ *
   * Modes. Every mode has four rounds and three reveals. The value is the
   * sum of the pieces unless the mode says otherwise (value).
   *   pieces   how many hidden pieces
   *   reveal   how many pieces turn over after rounds 1, 2, 3
   *   unit     a typical "one point of edge" in this market, which scales
   *            the traders' thresholds
   *   tick     price step
   *   mean     closed-form conditional mean (cross-checked in the tests)
   * ------------------------------------------------------------------ */
  var MODES = {
    dice: {
      id: 'dice', name: 'Dice', pieces: 4, reveal: [1, 1, 1],
      question: 'the sum of four dice', lo: 4, hi: 24, unit: 1, tick: 0.5,
      deal: function (rng) { return [1 + rng.int(6), 1 + rng.int(6), 1 + rng.int(6), 1 + rng.int(6)]; },
      counts: diceCounts,
      mean: function (known, hidden) { return sum(known) + 3.5 * hidden; },
      label: function (v) { return String(v); },
      look: 'dice',
      describe: function (p, S) { return 'It was ' + p.join(' + ') + ' = ' + S + '.'; }
    },
    high: {
      id: 'high', name: 'High die', pieces: 4, reveal: [1, 1, 1],
      question: 'the highest of four dice', lo: 1, hi: 6, unit: 0.5, tick: 0.25,
      deal: function (rng) { var d = []; for (var i = 0; i < 4; i++) d.push(1 + rng.int(6)); return d; },
      counts: maxCounts,
      value: function (p) { return Math.max.apply(null, p); },
      // E[max] = sum over v of P(max >= v) = sum of 1 - [K < v] ((v-1)/6)^h
      mean: function (known, hidden) {
        var K = known.length ? Math.max.apply(null, known) : 0, e = 0;
        for (var v = 1; v <= 6; v++) e += K >= v ? 1 : 1 - Math.pow((v - 1) / 6, hidden);
        return e;
      },
      label: function (v) { return String(v); },
      look: 'dice',
      describe: function (p, S) { return 'The dice were ' + p.join(', ') + ', so the highest was ' + S + '.'; }
    },
    cards: {
      id: 'cards', name: 'Cards', pieces: 4, reveal: [1, 1, 1],
      question: 'the sum of four cards (A=1, J=11, Q=12, K=13)', lo: 4, hi: 52, unit: 3, tick: 1,
      deal: function (rng) {
        var deck = [];
        for (var r = 1; r <= 13; r++) for (var s = 0; s < 4; s++) deck.push(r);
        rng.shuffle(deck);
        return deck.slice(0, 4);
      },
      counts: cardCounts,
      mean: function (known, hidden) {
        var left = 52 - known.length;
        return sum(known) + hidden * (364 - sum(known)) / left;
      },
      label: function (v) { return ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' })[v] || String(v); },
      look: 'cards',
      describe: function (p, S) { return 'It was ' + p.map(this.label).join(' + ') + ' = ' + S + '.'; }
    },
    coins: {
      id: 'coins', name: 'Coins', pieces: 12, reveal: [3, 3, 3],
      question: 'the number of heads in twelve coin flips', lo: 0, hi: 12, unit: 0.5, tick: 0.5,
      deal: function (rng) { var c = []; for (var i = 0; i < 12; i++) c.push(rng() < 0.5 ? 1 : 0); return c; },
      counts: coinCounts,
      mean: function (known, hidden) { return sum(known) + 0.5 * hidden; },
      label: function (v) { return v ? 'H' : 'T'; },
      look: 'coins',
      describe: function (p, S) { return 'It was ' + S + ' heads.'; }
    }
  };

  // risk: the risk charge's rate (see riskCharge below).
  var CONFIG = { rounds: 4, positionLimit: 10, arrivals: 3, risk: 0.02 };

  /* ------------------------------------------------------------------ *
   * Game state. Plain data, so a game can be logged and replayed.
   * ------------------------------------------------------------------ */
  function newGame(seed, modeId) {
    seed = seed == null ? String(Date.now()) : String(seed);
    var mode = MODES[modeId || 'dice'];
    if (!mode) throw new Error('Unknown mode: ' + modeId);
    var rng = makeRNG(mode.id + ':' + seed);
    var pieces = mode.deal(rng);
    // Pieces turn over left to right. They were dealt at random, so this
    // order is as random as any other and easy to follow.
    var order = pieces.map(function (_, i) { return i; });
    // revealAfter[r-1] = indices turned over after round r
    var revealAfter = [], at = 0;
    mode.reveal.forEach(function (n) { revealAfter.push(order.slice(at, at + n)); at += n; });
    return {
      seed: seed, mode: mode.id,
      pieces: pieces, revealAfter: revealAfter,
      round: 1, done: false,
      position: 0, cash: 0,
      quotes: [], fills: [], rounds: [], riskTotal: 0,
      _rng: rng
    };
  }

  function modeOf(game) { return MODES[game.mode]; }

  // Indices everyone can see while quoting round r.
  function publicIdx(game, r) {
    var out = [];
    for (var k = 0; k < r - 1 && k < game.revealAfter.length; k++) out = out.concat(game.revealAfter[k]);
    return out;
  }

  function hiddenIdx(game, r) {
    var pub = publicIdx(game, r), out = [];
    for (var i = 0; i < game.pieces.length; i++) if (pub.indexOf(i) < 0) out.push(i);
    return out;
  }

  // Exact conditional mean of the value given that the pieces in idx are known.
  function meanGiven(game, idx) {
    var m = modeOf(game);
    var vals = idx.map(function (i) { return game.pieces[i]; });
    return distMean(m.counts(vals, game.pieces.length - idx.length));
  }

  function distributionGiven(game, idx) {
    var m = modeOf(game);
    var vals = idx.map(function (i) { return game.pieces[i]; });
    return m.counts(vals, game.pieces.length - idx.length);
  }

  function publicMean(game, r) { return meanGiven(game, publicIdx(game, r)); }

  function trueValue(game) { var m = modeOf(game); return m.value ? m.value(game.pieces) : sum(game.pieces); }

  function snap(x, tick) { return Math.round(x / tick) * tick; }

  // A sensible opening quote for the round: fair value plus or minus one unit.
  function suggestQuote(game) {
    var m = modeOf(game), f = publicMean(game, game.round);
    var bid = snap(f - m.unit, m.tick), ask = snap(f + m.unit, m.tick);
    if (ask - bid < m.tick) ask = bid + m.tick;
    return { bid: bid, ask: ask };
  }

  function validateQuote(game, bid, ask) {
    var m = modeOf(game);
    if (typeof bid !== 'number' || typeof ask !== 'number' || !isFinite(bid) || !isFinite(ask))
      return 'Enter a number for both sides.';
    if (Math.abs(bid / m.tick - Math.round(bid / m.tick)) > 1e-9 ||
        Math.abs(ask / m.tick - Math.round(ask / m.tick)) > 1e-9)
      return 'Prices move in steps of ' + m.tick + '.';
    if (bid >= ask) return 'Your buy price has to be below your sell price.';
    var pad = 4 * m.unit;
    if (bid < m.lo - pad || ask > m.hi + pad)
      return 'Keep your prices between ' + (m.lo - pad) + ' and ' + (m.hi + pad) + '.';
    return null;
  }

  /* ------------------------------------------------------------------ *
   * Traders. The player is never told this list. Each kind decides from
   * what it knows and returns { side, qty, why } (side +1 = it buys from
   * you at your ask, -1 = it sells to you at your bid, 0 = passes).
   * ------------------------------------------------------------------ */
  function fx(x) { return String(Math.round(x * 100) / 100); }

  function edgeTrade(ev, bid, ask, edge, unit) {
    var up = ev - ask, down = bid - ev;
    if (up > edge) return { side: 1, qty: up > 4 * unit ? 3 : up > 2 * unit ? 2 : 1 };
    if (down > edge) return { side: -1, qty: down > 4 * unit ? 3 : down > 2 * unit ? 2 : 1 };
    return null;
  }

  // Density of U1 + U2 + U3 for independent uniforms on [0, 1].
  function irwinHall3(x) {
    if (x <= 0 || x >= 3) return 0;
    if (x < 1) return x * x / 2;
    if (x < 2) return (-2 * x * x + 6 * x - 3) / 2;
    return (3 - x) * (3 - x) / 2;
  }

  // What the tipster's rumor is worth: the exact expected value given the
  // open pieces and a reading est = value + (U1 + U2 + U3 - 1.5) * 4 * unit.
  function rumorMean(game, pub, est, unit, fair) {
    var d = distributionGiven(game, pub), num = 0, den = 0;
    for (var i = 0; i < d.counts.length; i++) {
      if (!d.counts[i]) continue;
      var w = d.counts[i] * irwinHall3((est - (d.lo + i)) / (4 * unit) + 1.5);
      num += w * (d.lo + i); den += w;
    }
    return den > 0 ? num / den : fair;
  }

  var TRADERS = [
    {
      id: 'insider', informed: true, name: 'Insider', weight: 2, from: 1,
      what: 'Has seen one hidden piece and trades when your price is wrong given it.',
      act: function (ctx) {
        if (!ctx.hidden.length) return { side: 0, why: 'Had nothing you didn\'t already know, so passed.' };
        var peek = ctx.rng.pick(ctx.hidden);
        var ev = meanGiven(ctx.game, ctx.pub.concat([peek]));
        var t = edgeTrade(ev, ctx.bid, ctx.ask, 0.5 * ctx.unit, ctx.unit);
        var saw = 'Had seen a hidden ' + ctx.mode.label(ctx.game.pieces[peek]) + ', so valued it at ' + fx(ev);
        if (!t) return { side: 0, ev: ev, why: saw + ', inside your market. Passed.' };
        return { side: t.side, qty: t.qty, ev: ev, why: saw + (t.side > 0 ? ', above your ask.' : ', below your bid.') };
      }
    },
    {
      id: 'sharp', informed: true, name: 'Sharp', weight: 1, from: 1,
      what: 'Has seen every hidden piece but one. Rare and dangerous.',
      act: function (ctx) {
        if (ctx.hidden.length < 2) return { side: 0, why: 'Knew no more than you, so passed.' };
        var miss = ctx.rng.pick(ctx.hidden);
        var known = ctx.pub.concat(ctx.hidden.filter(function (i) { return i !== miss; }));
        var ev = meanGiven(ctx.game, known);
        var t = edgeTrade(ev, ctx.bid, ctx.ask, 0.5 * ctx.unit, ctx.unit);
        var saw = 'Had seen all but one hidden piece and valued it at ' + fx(ev);
        if (!t) return { side: 0, ev: ev, why: saw + ', inside your market. Passed.' };
        return { side: t.side, qty: t.qty, ev: ev, why: saw + (t.side > 0 ? ', above your ask.' : ', below your bid.') };
      }
    },
    {
      id: 'tipster', informed: true, name: 'Tipster', weight: 1.5, from: 1,
      what: 'Has a rough, noisy read on the answer.',
      act: function (ctx) {
        var noise = (ctx.rng() + ctx.rng() + ctx.rng() - 1.5) * 4 * ctx.unit; // sd 2 units
        var est = trueValue(ctx.game) + noise;
        var ev = rumorMean(ctx.game, ctx.pub, est, ctx.unit, ctx.fair);
        var t = edgeTrade(est, ctx.bid, ctx.ask, 1.5 * ctx.unit, ctx.unit);
        var saw = 'Heard a rumor that put it near ' + fx(est);
        if (!t) return { side: 0, ev: ev, why: saw + ', close enough to your market. Passed.' };
        return { side: t.side, qty: Math.min(t.qty, 2), ev: ev, why: saw + (t.side > 0 ? ', above your ask.' : ', below your bid.') };
      }
    },
    {
      id: 'value', name: 'Value trader', weight: 2, from: 1,
      what: 'Knows only what you know, but picks off quotes that are off fair value.',
      act: function (ctx) {
        var t = edgeTrade(ctx.fair, ctx.bid, ctx.ask, ctx.unit, ctx.unit);
        var saw = 'Worked out fair value from the open pieces: ' + fx(ctx.fair);
        if (!t) return { side: 0, why: saw + '. Your market covered it, so passed.' };
        return { side: t.side, qty: Math.min(t.qty, 2), why: saw + (t.side > 0 ? '. Your ask was cheap.' : '. Your bid was rich.') };
      }
    },
    {
      id: 'hedger', name: 'Hedger', weight: 3, from: 1,
      what: 'Needs to trade one way to offset a position elsewhere; only cares that the price is fair-ish.',
      act: function (ctx) {
        var side = ctx.rng() < 0.5 ? 1 : -1, qty = 1 + ctx.rng.int(2);
        var cost = side > 0 ? ctx.ask - ctx.fair : ctx.fair - ctx.bid;
        var need = 'Needed to ' + (side > 0 ? 'buy ' : 'sell ') + qty + ' to hedge another position';
        if (cost > 2 * ctx.unit) return { side: 0, why: need + ', but your ' + (side > 0 ? 'ask' : 'bid') + ' was too far from fair. Passed.' };
        return { side: side, qty: qty, why: need + ' and your price was close enough to fair.' };
      }
    },
    {
      id: 'whale', name: 'Big hedger', weight: 1, from: 1,
      what: 'Has a large hedge to do, but only in a tight market.',
      act: function (ctx) {
        var side = ctx.rng() < 0.5 ? 1 : -1, qty = 3 + ctx.rng.int(2);
        var cost = side > 0 ? ctx.ask - ctx.fair : ctx.fair - ctx.bid;
        var need = 'Had ' + qty + ' to ' + (side > 0 ? 'buy' : 'sell');
        if (cost > ctx.unit) return { side: 0, why: need + ' and only trades tight markets. Yours was too wide. Passed.' };
        return { side: side, qty: qty, why: need + ' and your market was tight enough to do it all with you.' };
      }
    },
    {
      id: 'momentum', name: 'Momentum trader', weight: 1.5, from: 2,
      what: 'Chases the last reveal: buys after good news, sells after bad.',
      act: function (ctx) {
        var d = ctx.lastMove;
        if (!d) return { side: 0, why: 'The last reveal didn\'t move fair value, so passed.' };
        var side = d > 0 ? 1 : -1;
        var cost = side > 0 ? ctx.ask - ctx.fair : ctx.fair - ctx.bid;
        var saw = 'The last reveal moved fair value ' + (d > 0 ? 'up ' : 'down ') + fx(Math.abs(d)) + ' and it chases moves';
        if (cost > 1.5 * ctx.unit) return { side: 0, why: saw + ', but your price had already moved too far. Passed.' };
        return { side: side, qty: 1, why: saw + ', so it ' + (side > 0 ? 'bought.' : 'sold.') };
      }
    },
    {
      id: 'contrarian', name: 'Contrarian', weight: 1, from: 2,
      what: 'Bets that big moves overshoot and trades against the last reveal.',
      act: function (ctx) {
        var d = ctx.lastMove;
        if (!d) return { side: 0, why: 'Nothing to fade this round, so passed.' };
        var side = d > 0 ? -1 : 1;
        var cost = side > 0 ? ctx.ask - ctx.fair : ctx.fair - ctx.bid;
        var saw = 'Thought the last reveal (' + (d > 0 ? 'up ' : 'down ') + fx(Math.abs(d)) + ') was an overreaction';
        if (cost > 1.5 * ctx.unit) return { side: 0, why: saw + ', but your price was too far from fair. Passed.' };
        return { side: side, qty: 1, why: saw + ', so it ' + (side > 0 ? 'bought.' : 'sold.') };
      }
    },
    {
      id: 'stale', name: 'Slow trader', weight: 1.5, from: 2,
      what: 'Missed the last reveal and still prices off the old fair value.',
      act: function (ctx) {
        var old = ctx.fair - ctx.lastMove;
        var saw = 'Hadn\'t caught up with the last reveal and still valued it at ' + fx(old);
        if (!ctx.lastMove) return { side: 0, why: saw + ', which is right this time. Your market covered it, so passed.' };
        var t = edgeTrade(old, ctx.bid, ctx.ask, 0.5 * ctx.unit, ctx.unit);
        if (!t) return { side: 0, why: saw + ', inside your market. Passed.' };
        return { side: t.side, qty: Math.min(t.qty, 2), why: saw + (t.side > 0 ? ', above your ask.' : ', below your bid.') };
      }
    },
    {
      id: 'closer', name: 'Closer', weight: 2, from: 4,
      what: 'Has to close a position before the end and trades size at any reasonable price.',
      act: function (ctx) {
        var side = ctx.rng() < 0.5 ? 1 : -1, qty = 2 + ctx.rng.int(2);
        var cost = side > 0 ? ctx.ask - ctx.fair : ctx.fair - ctx.bid;
        var need = 'Had to ' + (side > 0 ? 'buy ' : 'sell ') + qty + ' to close out before the end';
        if (cost > 1.5 * ctx.unit) return { side: 0, why: need + ', but your ' + (side > 0 ? 'ask' : 'bid') + ' was too far from fair. Passed.' };
        return { side: side, qty: qty, why: need + ' and your price was fair enough.' };
      }
    }
  ];

  function traderById(id) {
    for (var i = 0; i < TRADERS.length; i++) if (TRADERS[i].id === id) return TRADERS[i];
    return null;
  }

  function drawTrader(rng, r) {
    var pool = TRADERS.filter(function (t) { return r >= t.from; });
    var total = pool.reduce(function (a, t) { return a + t.weight; }, 0);
    var u = rng() * total;
    for (var i = 0; i < pool.length; i++) { u -= pool[i].weight; if (u < 0) return pool[i]; }
    return pool[pool.length - 1];
  }

  /* One round: you post bid/ask, three traders arrive and each may hit your
   * bid or lift your ask. Fills are cut at the position limit. Returns the
   * round record: { round, bid, ask, fair, trades: [...], reveal }.
   *
   * A trade records q from your side: q > 0 means you bought q at your bid,
   * q < 0 means you sold at your ask. */
  function submitQuote(game, bid, ask) {
    if (game.done) throw new Error('Game is over.');
    var err = validateQuote(game, bid, ask);
    if (err) throw new Error(err);
    var mode = modeOf(game), r = game.round, rng = game._rng;
    var pub = publicIdx(game, r), hidden = hiddenIdx(game, r);
    var fair = publicMean(game, r);
    var lastMove = r > 1 ? fair - publicMean(game, r - 1) : 0;
    var mid = (bid + ask) / 2;
    var rec = { round: r, bid: bid, ask: ask, mid: mid, fair: fair, trades: [] };
    game.quotes.push({ bid: bid, ask: ask });

    for (var a = 0; a < CONFIG.arrivals; a++) {
      var tr = drawTrader(rng, r);
      var d = tr.act({ game: game, mode: mode, rng: rng, unit: mode.unit, bid: bid, ask: ask,
        fair: fair, pub: pub, hidden: hidden, lastMove: lastMove });
      var entry = { trader: tr.id, name: tr.name, knows: tr.informed ? 'more' : tr.id === 'stale' ? 'less' : 'same', why: d.why, q: 0, price: null };
      if (d.side) {
        var want = -d.side * d.qty; // the trader buying means you sell
        var lim = CONFIG.positionLimit;
        var q = want > 0 ? Math.min(want, lim - game.position) : Math.max(want, -lim - game.position);
        entry.wanted = want;
        if (q === 0) {
          entry.why += ' You were at your position limit, so nothing traded.';
        } else {
          if (q !== want) entry.why += ' Cut to ' + Math.abs(q) + ' by your position limit.';
          entry.q = q;
          entry.price = q > 0 ? bid : ask;
          game.position += q;
          game.cash -= q * entry.price;
          // infoEV: what the trader's information said the value was (fair
          // value for traders who know only what you know).
          game.fills.push({ round: r, trader: tr.id, q: q, price: entry.price, fair: fair, mid: mid,
            infoEV: d.ev != null ? d.ev : fair });
        }
      }
      rec.trades.push(entry);
    }

    // Risk charge for the position you carry into the next reveal.
    rec.position = game.position;
    rec.risk = riskCharge(game, r, game.position);
    game.riskTotal = (game.riskTotal || 0) + rec.risk;

    if (r < CONFIG.rounds) {
      var idx = game.revealAfter[r - 1];
      rec.reveal = { idx: idx, values: idx.map(function (i) { return game.pieces[i]; }),
        fairBefore: fair, fairAfter: publicMean(game, r + 1) };
      game.round = r + 1;
    } else {
      game.done = true;
      rec.settle = { value: trueValue(game), pnl: pnl(game), score: score(game) };
    }
    game.rounds.push(rec);
    return rec;
  }

  /* Risk charge. A real market maker can't hold unlimited inventory through
   * news, so the score charges for it. Holding q lots into a reveal that
   * turns over k of the h hidden pieces costs
   *
   *   risk * q^2 * Var(value | open pieces) * k / h / unit
   *
   * Var * k / h is the expected squared move in fair value over that reveal
   * (exact for sums of independent pieces, close for the others), so the
   * charge grows with the square of the position and with how much is still
   * unknown. The last round's reveal turns over everything left. */
  function variance(d) {
    var m = distMean(d), num = 0, den = 0;
    for (var i = 0; i < d.counts.length; i++) {
      var x = d.lo + i - m; num += d.counts[i] * x * x; den += d.counts[i];
    }
    return num / den;
  }
  function riskCharge(game, r, q) {
    if (!q) return 0;
    var hidden = hiddenIdx(game, r).length;
    if (!hidden) return 0;
    var k = r < CONFIG.rounds ? game.revealAfter[r - 1].length : hidden;
    var v = variance(distributionGiven(game, publicIdx(game, r)));
    return CONFIG.risk * q * q * v * k / hidden / modeOf(game).unit;
  }

  // Score: profit at settlement minus the risk charges.
  function score(game) { return pnl(game) - (game.riskTotal || 0); }

  function pnl(game, mark) {
    if (mark == null) mark = trueValue(game);
    return game.cash + game.position * mark;
  }

  /* Profit breakdown. For a fill of q lots at price p, with public fair
   * value f when you traded, true value S, and e what your counterparty's
   * information said the value was (e = f for traders who know only what
   * you know):
   *
   *   q (S - p) = q (f - p) + q (e - f) + q (S - e)
   *               edge        informed    luck
   *
   * "Edge" is what the trade was worth on what everyone could see; it is
   * positive when you buy below fair or sell above it. "Informed" is what
   * the counterparty knew that you didn't: the expected cost of being
   * picked off, negative on average. "Luck" is how the
   * hidden pieces fell beyond what anyone in the trade knew; it averages
   * zero (up to a small bias from fills cut by the position limit). adverse = informed + luck is the old q (S - f). The skill score,
   * edge + informed, has the same expected value as the profit but none of
   * the luck. Everything adds up to the settled profit exactly. */
  function breakdown(game) {
    var S = trueValue(game);
    var out = { edge: 0, adverse: 0, informed: 0, luck: 0, skill: 0, total: 0, lots: 0, byTrader: {} };
    game.fills.forEach(function (f) {
      var info = f.infoEV != null ? f.infoEV : f.fair;
      var e = f.q * (f.fair - f.price), ad = f.q * (S - f.fair);
      var inf = f.q * (info - f.fair), lk = f.q * (S - info);
      out.edge += e; out.adverse += ad; out.lots += Math.abs(f.q);
      out.informed += inf; out.luck += lk;
      var b = out.byTrader[f.trader] ||
        (out.byTrader[f.trader] = { lots: 0, edge: 0, adverse: 0, informed: 0, luck: 0, total: 0 });
      b.lots += Math.abs(f.q); b.edge += e; b.adverse += ad; b.informed += inf; b.luck += lk; b.total += e + ad;
    });
    out.total = out.edge + out.adverse;
    out.risk = game.riskTotal || 0;
    out.score = out.total - out.risk;
    out.skill = out.edge + out.informed - out.risk;
    return out;
  }

  // One short, specific tip from how the game went.
  function tip(game) {
    var b = breakdown(game), mode = modeOf(game);
    var widths = game.quotes.map(function (q) { return q.ask - q.bid; });
    var avgW = sum(widths) / widths.length;
    var miss = game.rounds.map(function (r) { return Math.abs(r.mid - r.fair); });
    var worstMiss = Math.max.apply(null, miss);
    var informed = b.informed;
    if (worstMiss > 1.5 * mode.unit) {
      var r = miss.indexOf(worstMiss) + 1;
      return 'In round ' + r + ' the middle of your market was ' + fx(worstMiss) +
        ' away from fair value. After every reveal, recenter on the new expected value first, then pick a width.';
    }
    if (b.lots === 0) return 'Nobody traded with you. Your market was too wide: tighten until hedgers want to trade, and widen only when you fear someone knows more.';
    if (informed < -3 * mode.unit) return 'Better-informed traders cost you ' + fx(-informed) + '. Early on, when most pieces are hidden, a wider market protects you; tighten as pieces turn over.';
    if (b.risk > 2 * mode.unit) return 'Holding inventory cost you ' + fx(b.risk) + ' in risk charges. When you get filled on one side, shift your whole market the other way so the next trade evens you out.';
    if (Math.abs(game.position) >= 6) return 'You finished with a big position (' + game.position + '). When you get filled on one side, shift your whole market the other way so the next trade evens you out.';
    if (avgW > 3 * mode.unit) return 'Your market averaged ' + fx(avgW) + ' wide. Hedgers skip wide markets, and they are the traders you make money from.';
    return 'Solid game. Next time try tightening by a step in the last round, when almost nothing is left hidden.';
  }

  function replay(seed, modeId, quotes) {
    var g = newGame(seed, modeId);
    quotes.forEach(function (q) { submitQuote(g, q.bid, q.ask); });
    return g;
  }

  function snapshot(game) {
    var out = {};
    Object.keys(game).forEach(function (k) { if (k !== '_rng') out[k] = game[k]; });
    return JSON.parse(JSON.stringify(out));
  }

  return {
    CONFIG: CONFIG, MODES: MODES, TRADERS: TRADERS,
    makeRNG: makeRNG, choose: choose,
    diceCounts: diceCounts, maxCounts: maxCounts, coinCounts: coinCounts, cardCounts: cardCounts, distMean: distMean,
    newGame: newGame, publicIdx: publicIdx, hiddenIdx: hiddenIdx,
    meanGiven: meanGiven, distributionGiven: distributionGiven, publicMean: publicMean,
    trueValue: trueValue, rumorMean: rumorMean, suggestQuote: suggestQuote, validateQuote: validateQuote,
    submitQuote: submitQuote, pnl: pnl, score: score, riskCharge: riskCharge, variance: variance, breakdown: breakdown, tip: tip,
    traderById: traderById, replay: replay, snapshot: snapshot
  };
}));
