/* Market Maker: game engine (no DOM).
 *
 * The hidden value is the sum of three d6. You quote a bid and an ask for
 * four rounds; after rounds 1, 2 and 3 one die is turned over for everyone.
 * Three bots with different private information trade against your quote.
 * At the end everything settles at the true sum.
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
    rng.shuffle = function (arr) {
      for (var i = arr.length - 1; i > 0; i--) {
        var j = rng.int(i + 1), t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      return arr;
    };
    return rng;
  }

  /* ------------------------------------------------------------------ *
   * Exact distributions.
   *
   * sumCounts(known, hidden) gives integer counts over sums 0..18: the
   * number of ways the hidden dice can land so that the total is s, with
   * the known dice fixed. Divide by 6^hidden for probabilities. Counts are
   * built by convolving the uniform d6 kernel, so every number is exact.
   * ------------------------------------------------------------------ */
  var DIE = [0, 1, 1, 1, 1, 1, 1]; // ways for a single die to show 0..6
  var MAX_SUM = 18;

  function convolve(a, b) {
    var out = new Array(a.length + b.length - 1).fill(0);
    for (var i = 0; i < a.length; i++) {
      if (!a[i]) continue;
      for (var j = 0; j < b.length; j++) out[i + j] += a[i] * b[j];
    }
    return out;
  }

  function sumCounts(known, hidden) {
    var base = 0;
    for (var i = 0; i < known.length; i++) base += known[i];
    var counts = [1];
    for (var k = 0; k < hidden; k++) counts = convolve(counts, DIE);
    var out = new Array(MAX_SUM + 1).fill(0);
    for (var s = 0; s < counts.length; s++) if (counts[s]) out[base + s] = counts[s];
    return out;
  }

  function sumDistribution(known, hidden) {
    var counts = sumCounts(known, hidden);
    var total = Math.pow(6, hidden);
    return counts.map(function (c) { return c / total; });
  }

  // Mean of a distribution over 0..18 (exact here: counts are integers).
  function distMean(known, hidden) {
    var counts = sumCounts(known, hidden), num = 0, den = 0;
    for (var s = 0; s < counts.length; s++) { num += s * counts[s]; den += counts[s]; }
    return num / den;
  }

  // Closed form, used by bots and as a cross-check in the tests.
  function conditionalMean(known, hidden) {
    var s = 0;
    for (var i = 0; i < known.length; i++) s += known[i];
    return s + 3.5 * hidden;
  }

  /* ------------------------------------------------------------------ *
   * Rules
   * ------------------------------------------------------------------ */
  var CONFIG = {
    dice: 3,
    rounds: 4,
    positionLimit: 10,
    tick: 0.5,      // quotes move in half points
    minPrice: 3,
    maxPrice: 18
  };

  // Bots. "sees" says which dice a bot knows privately, by reveal slot:
  // slot k is the die turned over after round k+1. from = first round
  // the bot has that knowledge.
  var BOTS = [
    { id: 'informed', name: 'Informed trader', edge: 0.75, sees: [1], from: 1,
      blurb: 'Sees one die from the start (the one revealed after round 2).' },
    { id: 'noise', name: 'Noise trader', edge: null, sees: [], from: 1,
      blurb: 'Trades at random. Pure spread for you.' },
    { id: 'insider', name: 'Late insider', edge: 0.5, sees: [1, 2], from: 3,
      blurb: 'From round 3 sees two dice, so it knows the sum before you do.' }
  ];

  function botById(id) {
    for (var i = 0; i < BOTS.length; i++) if (BOTS[i].id === id) return BOTS[i];
    return null;
  }

  /* ------------------------------------------------------------------ *
   * Game state. Plain data, so a game can be logged and replayed.
   * ------------------------------------------------------------------ */
  function newGame(seed) {
    seed = seed == null ? String(Date.now()) : String(seed);
    var rng = makeRNG(seed);
    var dice = [];
    for (var i = 0; i < CONFIG.dice; i++) dice.push(1 + rng.int(6));
    // revealOrder[k] = index of the die revealed after round k+1.
    var revealOrder = rng.shuffle([0, 1, 2]);
    return {
      seed: seed,
      dice: dice,
      revealOrder: revealOrder,
      round: 1,                // the round now being quoted, 1..rounds
      done: false,
      position: 0,
      cash: 0,
      quotes: [],              // { round, bid, ask }
      fills: [],               // see executeRound
      events: [],              // everything that happened, for the log
      history: [],             // per round: { round, publicMean, bid, ask, mid }
      _rng: rng
    };
  }

  // Dice everyone can see while quoting round r.
  function publicDice(game, r) {
    var out = [];
    for (var k = 0; k < r - 1 && k < game.revealOrder.length; k++) out.push(game.dice[game.revealOrder[k]]);
    return out;
  }

  function publicMean(game, r) {
    var pub = publicDice(game, r);
    return conditionalMean(pub, CONFIG.dice - pub.length);
  }

  // Indices of dice a bot knows in round r (public plus private).
  function botKnownIdx(game, bot, r) {
    var known = {};
    for (var k = 0; k < r - 1 && k < game.revealOrder.length; k++) known[game.revealOrder[k]] = true;
    if (r >= bot.from) bot.sees.forEach(function (slot) { known[game.revealOrder[slot]] = true; });
    return Object.keys(known).map(Number);
  }

  function botEV(game, bot, r) {
    var idx = botKnownIdx(game, bot, r);
    var vals = idx.map(function (i) { return game.dice[i]; });
    return conditionalMean(vals, CONFIG.dice - vals.length);
  }

  function trueSum(game) {
    return game.dice.reduce(function (a, b) { return a + b; }, 0);
  }

  function validateQuote(bid, ask) {
    if (typeof bid !== 'number' || typeof ask !== 'number' || !isFinite(bid) || !isFinite(ask))
      return 'Enter a number for both sides.';
    var t = CONFIG.tick;
    if (Math.abs(bid / t - Math.round(bid / t)) > 1e-9 || Math.abs(ask / t - Math.round(ask / t)) > 1e-9)
      return 'Prices move in steps of ' + t + '.';
    if (bid >= ask) return 'The bid has to be below the ask.';
    if (bid < CONFIG.minPrice - 1 || ask > CONFIG.maxPrice + 1) return 'Keep quotes between 2 and 19.';
    return null;
  }

  /* One round: you post bid/ask, the bots arrive in a seeded order and each
   * may hit your bid or lift your offer. Fills are one or two lots and are
   * cut at the position limit. Returns the list of new events.
   *
   * A fill records q from your side: q > 0 means you bought q lots at the
   * bid, q < 0 means you sold at the ask. */
  function submitQuote(game, bid, ask) {
    if (game.done) throw new Error('Game is over.');
    var err = validateQuote(bid, ask);
    if (err) throw new Error(err);
    var r = game.round, rng = game._rng;
    var fair = publicMean(game, r);
    var mid = (bid + ask) / 2;
    var newEvents = [];
    game.quotes.push({ round: r, bid: bid, ask: ask });
    game.history.push({ round: r, publicMean: fair, bid: bid, ask: ask, mid: mid });
    newEvents.push({ type: 'quote', round: r, bid: bid, ask: ask });

    // Arrivals: the informed trader once, the noise trader twice, the insider
    // once from its first round. Order is shuffled by the seed.
    var arrivals = ['informed', 'noise', 'noise'];
    if (r >= botById('insider').from) arrivals.push('insider');
    rng.shuffle(arrivals);

    arrivals.forEach(function (id) {
      var bot = botById(id);
      var side = 0, qty = 0, ev = null;
      if (bot.edge == null) {
        // Noise: trades 60% of the time, either side, 1 or 2 lots.
        var u = rng(), v = rng(), w = rng();
        if (u < 0.6) { side = v < 0.5 ? 1 : -1; qty = w < 0.7 ? 1 : 2; }
      } else {
        ev = botEV(game, bot, r);
        if (ev - ask > bot.edge) { side = 1; qty = (ev - ask > 2 * bot.edge + 1) ? 2 : 1; }      // bot buys
        else if (bid - ev > bot.edge) { side = -1; qty = (bid - ev > 2 * bot.edge + 1) ? 2 : 1; } // bot sells
      }
      if (!side) { newEvents.push({ type: 'pass', round: r, bot: id }); return; }

      // From your side: the bot buying means you sell (q < 0) at the ask.
      var q = -side * qty;
      var lim = CONFIG.positionLimit;
      var allowed = q > 0 ? Math.min(q, lim - game.position) : Math.max(q, -lim - game.position);
      if (allowed === 0) {
        newEvents.push({ type: 'blocked', round: r, bot: id, wanted: q });
        return;
      }
      var price = allowed > 0 ? bid : ask;
      var fill = {
        type: 'fill', round: r, bot: id, q: allowed, price: price,
        fair: fair, mid: mid, botEV: ev, cut: allowed !== q
      };
      game.position += allowed;
      game.cash -= allowed * price;
      game.fills.push(fill);
      newEvents.push(fill);
    });

    if (r < CONFIG.rounds) {
      var slot = r - 1;
      var dieIdx = game.revealOrder[slot];
      newEvents.push({ type: 'reveal', round: r, die: dieIdx, value: game.dice[dieIdx],
        newMean: publicMean(game, r + 1) });
      game.round = r + 1;
    } else {
      game.done = true;
      newEvents.push({ type: 'settle', sum: trueSum(game), pnl: pnl(game) });
    }
    Array.prototype.push.apply(game.events, newEvents);
    return newEvents;
  }

  // Mark-to-market at a price (default: settlement at the true sum).
  function pnl(game, mark) {
    if (mark == null) mark = trueSum(game);
    return game.cash + game.position * mark;
  }

  /* Profit breakdown. For a fill of q lots at price p, with public fair
   * value f (conditional mean on revealed dice at that moment), your mid m
   * and true sum S:
   *
   *   q (S - p) = q (m - p) + q (f - m) + q (S - f)
   *               half-spread  mid error   adverse selection
   *
   * The first two together are "spread earned" against the public fair
   * value. The last is what the dice did after you traded; against the
   * noise trader it averages zero, against the informed bots it is the
   * cost of trading with someone who knows more. The parts sum exactly
   * to the settled profit, since cash and position come only from fills. */
  function breakdown(game) {
    var S = trueSum(game);
    var out = {
      halfSpread: 0, midError: 0, spread: 0, adverse: 0, total: 0,
      byBot: {}, lots: 0
    };
    BOTS.forEach(function (b) { out.byBot[b.id] = { lots: 0, spread: 0, adverse: 0, total: 0 }; });
    game.fills.forEach(function (f) {
      var hs = f.q * (f.mid - f.price);
      var me = f.q * (f.fair - f.mid);
      var ad = f.q * (S - f.fair);
      out.halfSpread += hs; out.midError += me; out.adverse += ad;
      var b = out.byBot[f.bot];
      b.lots += Math.abs(f.q); b.spread += hs + me; b.adverse += ad; b.total += hs + me + ad;
      out.lots += Math.abs(f.q);
    });
    out.spread = out.halfSpread + out.midError;
    out.total = out.spread + out.adverse;
    return out;
  }

  // Replay a game from its seed and quote list. Same seed, same quotes,
  // same game, fill for fill.
  function replay(seed, quotes) {
    var g = newGame(seed);
    quotes.forEach(function (q) { submitQuote(g, q.bid, q.ask); });
    return g;
  }

  // Strip the RNG so a game can be serialised.
  function snapshot(game) {
    var out = {};
    Object.keys(game).forEach(function (k) { if (k !== '_rng') out[k] = game[k]; });
    return JSON.parse(JSON.stringify(out));
  }

  return {
    CONFIG: CONFIG,
    BOTS: BOTS,
    makeRNG: makeRNG,
    sumCounts: sumCounts,
    sumDistribution: sumDistribution,
    distMean: distMean,
    conditionalMean: conditionalMean,
    newGame: newGame,
    publicDice: publicDice,
    publicMean: publicMean,
    botEV: botEV,
    botById: botById,
    trueSum: trueSum,
    validateQuote: validateQuote,
    submitQuote: submitQuote,
    pnl: pnl,
    breakdown: breakdown,
    replay: replay,
    snapshot: snapshot
  };
}));
