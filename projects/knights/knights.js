/*!
 * knights.js - engine for "Knights", a Queens-style logic puzzle.
 *
 * The board is an n x n grid partitioned into k orthogonally connected
 * regions. Place exactly one knight in every region so that no two knights
 * conflict. Which pairs conflict is set by the rule flags:
 *
 *   knight : the two cells are a chess knight's move apart
 *   bishop : the two cells lie on a common diagonal, at any distance
 *   touch  : the two cells are orthogonally or diagonally adjacent
 *   rowcol : the two cells share a row or a column
 *
 * The engine is DOM-free and runs in the browser or in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Knights = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Seeded RNG (xmur3 + sfc32). The same seed gives the same puzzle on
   * every machine, which is what makes a seeded board reproducible.
   *
   * This was mulberry32, whose whole state is one 32-bit counter stepping
   * round a single loop of 2^32 values: every seed was only a starting point
   * on that one loop. A board takes a few hundred thousand draws to find, so
   * two seeds that started within that distance read the same numbers, fell
   * into step, and built the same board -- pool/packing/0/82 and
   * pool/packing/2/41 finished on the identical state. Only about fifteen
   * thousand knights boards could come out at all, a few hundred of them
   * with any look-ahead, and New puzzle and the daily table kept repeating.
   * sfc32 carries 128 bits of state, so seeds no longer share a road.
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
    // The first few outputs still carry the pattern of the seed; stir first.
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
   * Rule presets
   * ------------------------------------------------------------------ */
  var PRESETS = {
    // The variant this game is built around: many knights, no row/column
    // rule. The touch flag is not decoration. A knight always changes
    // square colour, so every same-colour set of cells is conflict-free,
    // and "one dark cell per region" would solve any layout at sight.
    // Diagonal adjacency is the same-colour relation that closes the hole.
    packing: { knight: true, touch: true,  rowcol: false },
    // The faithful LinkedIn-Queens transliteration: k = n, one knight per
    // row, column and region. Here the row/column rule is what defeats the
    // colour shortcut, so touch is optional.
    classic: { knight: true, touch: false, rowcol: true  },
    // The Queens no-touch rule kept on top of classic. Very tight.
    strict:  { knight: true, touch: true,  rowcol: true  },
    // Bishops. Under the 45-degree change of coordinates u = r+c, v = r-c a
    // bishop conflict is exactly a rook conflict, so this is the row/column
    // structure of Queens rewritten on a diamond-shaped board. That makes it
    // long-range and global in the same way, rather than local like knights.
    // The colour trap does not arise here: a bishop never changes square
    // colour, so same-colour cells attack each other rather than being
    // automatically safe. The touch rule is what couples the two colours,
    // which would otherwise be two disjoint puzzles sharing a grid.
    bishops: { bishop: true, touch: true,  rowcol: false }
  };

  // Difficulty cut points on the deduction score, as score-per-region so
  // they carry across board sizes. These are the measured tertiles of each
  // preset's score distribution (tools/calibrate.js), not taste. The two
  // presets need separate numbers because their distributions barely
  // overlap: packing runs 50-100, classic runs 20-700.
  // 'brutal' is the top-tail cut rather than a tertile: roughly the top 1-2%
  // of packing, the top few per cent of the rowcol presets. These are still
  // guess-free, they just need long contradiction chains.
  var BANDS = {
    packing: { medium: 4.2,  hard: 5.1,  brutal: 7.5 },
    classic: { medium: 8.0,  hard: 21.7, brutal: 45.0 },
    strict:  { medium: 28.3, hard: 42.2, brutal: 55.0 },
    bishops: { medium: 21.6, hard: 33.5, brutal: 56.2 }
  };

  // Divisors of n*n giving the target region count, low and high. Bishops
  // pack far more sparsely than knights because a diagonal ray reaches the
  // whole board, so the two presets cannot share a window.
  // How many distinct rows and columns the answer has to touch. Under the
  // knights rule a dense packing is pushed onto a comb -- every other row,
  // every other column -- because at that density almost nothing else fits,
  // and the result is an answer a player can half-guess without solving.
  // Lowering the count only moves the average; measured on nine by nine the
  // spread at a FIXED count is wide, so the fix is to refuse the regular ones
  // rather than to use fewer pieces. About a fifth of packings clear this,
  // and the test is on the seeds, before any of the expensive work.
  //
  // Random-walking the packings of a given size was tried first and made it
  // worse: the walk drifts towards the comb, because that is where most
  // packings of that size are.
  function spreadOK(seeds, n) {
    if (n < 6) return true;
    var rows = {}, cols = {}, i;
    for (i = 0; i < seeds.length; i++) {
      rows[(seeds[i] / n) | 0] = 1;
      cols[seeds[i] % n] = 1;
    }
    var want = Math.min(n - 2, seeds.length);
    return Object.keys(rows).length >= want && Object.keys(cols).length >= want;
  }

  // n*n divided by these gives the region count window. Knights sits lower
  // than it did: at the old window the answers were dense enough to be read
  // off the board without solving anything. Bishops is untouched -- its
  // ceiling of 2n-1 regions already forces them to be few and large.
  var REGION_WINDOW = { packing: [6.4, 4.6], bishops: [8.1, 6.2] };

  // Default look-ahead ceilings, per preset. Knights barely needs any, so
  // it is left uncapped; bishops is capped to keep it deductive.
  var PROBE_CEILING = { bishops: 8 };
  // The deepest chain of forced moves a hint may ask a player to follow.
  // Per game, because a chain step means different things in each. A knights
  // step is local -- a region with one square left, and everything that forced
  // it within two squares of the answer -- so a longer argument still fits in
  // one glance. A bishops step runs along diagonals that cross the whole
  // board, and five of those is not something to ask of anyone.
  var MAX_CHAIN = { packing: 3, bishops: 3, classic: 3, strict: 3 };
  var MAX_CHAIN_DEFAULT = 3;

  // No floor. A floor of two was tried and was a mistake: it removed every
  // board that comes apart without supposing anything, which is half of what
  // makes the game playable, and it made the in-page generator twenty times
  // slower because it threw away 96% of what it built.
  //
  // What was actually wrong with knights was not the absence of a floor but
  // the SHAPE: 92% of its boards needed no look-ahead at all, against 51% for
  // bishops, which is the mix that reads as a good one. So the depth is
  // chosen per day instead, below.
  var MIN_CHAIN = {};

  // How often each depth should come up, cumulative.
  //
  // Not a copy of the bishops mix, though bishops was the starting point. A
  // depth of zero means different things in the two games: bishops still has
  // real work to do at zero, because its shallow rules reach across the whole
  // board, while a knights board at zero falls over almost by itself.
  //
  // The first version of this mix put half the days at depth one and a sixth
  // at zero, and played easy -- most days never asked for a supposition at
  // all. This one moves the middle up a step: depth two is now the most common
  // day, depth three comes up about one day in four, and zero and one are
  // still a third of the calendar between them. What it deliberately does not
  // do is empty the shallow end: a floor of two was tried once and removed
  // every board that comes apart without supposing anything, and the result
  // read as a wall rather than as a harder puzzle.
  //
  // The last two entries are deliberate rarities beyond the cap: about one day
  // in a hundred each at four and at five, so a deep day every month or two.
  // They are asked for by date, so they only ever arrive as the puzzle of the
  // day; New puzzle is held to the cap and never builds one.
  //
  // Note that the draws are fixed by date rather than sampled afresh, so these
  // thresholds do not behave like probabilities: the highest draw across the
  // four hundred days of the table is 0.9924, and a cut above that would mean
  // the depth never appears at all rather than appearing rarely.
  //
  // Depth is the length of the shortest collapse a hint can show -- only the
  // forced moves the empty region actually rests on. Until September 2026 it
  // counted every forced move settle() happened to make, which ran about a
  // step long: most "depth three" knights days were really one or two. The
  // shipped table was then rebuilt so each unplayed day has the depth its date
  // drew, measured the true way. Those draws were made with the generator's
  // earlier RNG (mulberry32), so a table rebuilt from scratch now would put
  // the same mix on different dates.
  //
  // Bishops got a mix of its own in September 2026. Until then it had none:
  // days were built to a label and New puzzle took the first board under the
  // cap, so about half of both needed no supposition at all. A bishops board
  // at zero is still real work -- the diagonals reach across the whole board
  // -- so zero keeps the largest single share, but under two fifths of the
  // days. Four is the rare deep day, drawn twice in the table's year.
  var DEPTH_MIX = {
    packing: [[0, 0.05], [1, 0.35], [2, 0.70], [3, 0.98], [4, 0.99], [5, 1]],
    bishops: [[0, 0.30], [1, 0.50], [2, 0.75], [3, 0.995], [4, 1]]
  };

  // The depth a date asks for. Knights draws from the stream daily() has
  // always used; bishops from one of its own, so a deep day in one game says
  // nothing about the other.
  function dayDepth(key, preset) {
    var rng = makeRNG('knights-daily:' + key + (preset === 'packing' ? '' : '/' + preset));
    rng();                              // the difficulty label is drawn first
    return pickDepth(preset, rng);
  }

  function pickDepth(preset, rng) {
    var mix = DEPTH_MIX[preset];
    if (!mix) return null;
    var u = rng();
    for (var i = 0; i < mix.length; i++) if (u <= mix[i][1]) return mix[i][0];
    return mix[mix.length - 1][0];
  }

  function chainCap(preset) {
    var c = MAX_CHAIN[preset];
    return c === undefined ? MAX_CHAIN_DEFAULT : c;
  }

  function chainFloor(preset) {
    return MIN_CHAIN[preset] || 0;
  }

  // Bishops needs a longer search than the others: only a minority of its
  // layouts come in under the look-ahead ceiling, so the generator has to
  // sample more of them before it finds one.
  var TIME_BUDGET = { bishops: 4000 };

  var KNIGHT_D = [[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
  var KING_D   = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  var DIAG_D   = [[1,1],[1,-1],[-1,1],[-1,-1]];

  /* ------------------------------------------------------------------ *
   * Board: precomputed conflict sets, held as bitsets over the n*n cells.
   * ------------------------------------------------------------------ */
  function popcount(x) {
    x = x - ((x >>> 1) & 0x55555555);
    x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
    x = (x + (x >>> 4)) & 0x0f0f0f0f;
    return (Math.imul(x, 0x01010101) >>> 24);
  }

  function makeBoard(n, rules) {
    var V = n * n, W = (V + 31) >> 5, i, j;

    function bs() { return new Int32Array(W); }
    function bsSet(b, i) { b[i >> 5] |= (1 << (i & 31)); }
    function bsHas(b, i) { return (b[i >> 5] >>> (i & 31)) & 1; }
    function bsCount(b) { var s = 0; for (var w = 0; w < W; w++) s += popcount(b[w]); return s; }
    function bsEmpty(b) { for (var w = 0; w < W; w++) if (b[w]) return false; return true; }
    function bsAndNot(dst, src) { for (var w = 0; w < W; w++) dst[w] &= ~src[w]; }
    function bsAnd(dst, src) { for (var w = 0; w < W; w++) dst[w] &= src[w]; }
    function bsOr(dst, src) { for (var w = 0; w < W; w++) dst[w] |= src[w]; }
    function bsList(b) {
      var out = [];
      for (var w = 0; w < W; w++) {
        var x = b[w];
        while (x) { var t = x & -x; out.push((w << 5) + popcount(t - 1)); x ^= t; }
      }
      return out;
    }
    function bsFirst(b) {
      for (var w = 0; w < W; w++) if (b[w]) { var x = b[w]; return (w << 5) + popcount((x & -x) - 1); }
      return -1;
    }

    // conflict[i] = cells that may not hold a knight if i does (i excluded).
    // block[i]    = conflict[i] together with i itself.
    var conflict = new Array(V), block = new Array(V), deltas = [];
    if (rules.knight) deltas = deltas.concat(KNIGHT_D);
    if (rules.touch)  deltas = deltas.concat(KING_D);

    for (i = 0; i < V; i++) {
      var r = (i / n) | 0, c = i % n, b = bs();
      for (j = 0; j < deltas.length; j++) {
        var rr = r + deltas[j][0], cc = c + deltas[j][1];
        if (rr >= 0 && rr < n && cc >= 0 && cc < n) bsSet(b, rr * n + cc);
      }
      if (rules.bishop) {                 // full diagonal rays, both ways
        for (j = 0; j < DIAG_D.length; j++) {
          var dr = DIAG_D[j][0], dc = DIAG_D[j][1];
          var xr = r + dr, xc = c + dc;
          while (xr >= 0 && xr < n && xc >= 0 && xc < n) {
            bsSet(b, xr * n + xc); xr += dr; xc += dc;
          }
        }
      }
      if (rules.rowcol) {
        for (j = 0; j < n; j++) {
          if (j !== c) bsSet(b, r * n + j);
          if (j !== r) bsSet(b, j * n + c);
        }
      }
      conflict[i] = b;
      var bl = Int32Array.from(b); bsSet(bl, i); block[i] = bl;
    }

    function neighbours(i) {            // orthogonal, for region connectivity
      var r = (i / n) | 0, c = i % n, out = [];
      if (r > 0) out.push(i - n);
      if (r < n - 1) out.push(i + n);
      if (c > 0) out.push(i - 1);
      if (c < n - 1) out.push(i + 1);
      return out;
    }

    return {
      n: n, V: V, W: W, rules: rules, conflict: conflict, block: block,
      bs: bs, set: bsSet, has: bsHas, count: bsCount, empty: bsEmpty,
      andNot: bsAndNot, and: bsAnd, or: bsOr,
      list: bsList, first: bsFirst, neighbours: neighbours,
      inConflict: function (a, b) { return !!bsHas(conflict[a], b); }
    };
  }

  /* ------------------------------------------------------------------ *
   * Exact solver. It branches on regions only: when rowcol is on, the
   * row and column constraints are already carried by the conflict
   * relation, and with k = n regions no two of which share a row, all n
   * rows end up used automatically.
   *
   * Returns up to `cap` solutions, each an array of k cell indices keyed
   * by region, plus an overflow flag if the node budget was exhausted.
   * ------------------------------------------------------------------ */
  function solve(B, regions, cap, nodeCap) {
    cap = cap || 2;
    nodeCap = nodeCap || 400000;
    var k = regions.length, solutions = [], nodes = 0, overflow = false;
    var dom = regions.map(function (cells) {
      var b = B.bs();
      for (var i = 0; i < cells.length; i++) B.set(b, cells[i]);
      return b;
    });
    var done = new Uint8Array(k), choice = new Int32Array(k).fill(-1);

    function rec(depth) {
      if (solutions.length >= cap || overflow) return;
      if (++nodes > nodeCap) { overflow = true; return; }
      if (depth === k) { solutions.push(Array.from(choice)); return; }

      var best = -1, bestN = Infinity, g, cnt;
      for (g = 0; g < k; g++) {
        if (done[g]) continue;
        cnt = B.count(dom[g]);
        if (cnt < bestN) { bestN = cnt; best = g; if (cnt === 0) break; }
      }
      if (bestN === 0) return;

      g = best; done[g] = 1;
      var cells = B.list(dom[g]);
      for (var ci = 0; ci < cells.length; ci++) {
        var x = cells[ci], snap = [], h;
        for (h = 0; h < k; h++) if (!done[h]) { snap.push(h, dom[h]); dom[h] = Int32Array.from(dom[h]); }
        for (h = 0; h < k; h++) if (!done[h]) B.andNot(dom[h], B.block[x]);
        choice[g] = x;
        rec(depth + 1);
        for (var s = 0; s < snap.length; s += 2) dom[snap[s]] = snap[s + 1];
        choice[g] = -1;
        if (solutions.length >= cap || overflow) break;
      }
      done[g] = 0;
    }
    rec(0);
    return { solutions: solutions, count: solutions.length, overflow: overflow, nodes: nodes };
  }

  /* ------------------------------------------------------------------ *
   * Human-style logic solver. Used to certify that a puzzle can be
   * finished by deduction alone, never by guessing, and to rate it.
   *
   * Groups = the k regions, plus every row and column when rowcol is on,
   * since each of those must also hold exactly one knight.
   *
   *   R1 SINGLE   a group has one candidate left, so place a knight there.
   *   R2 SQUEEZE  a cell that conflicts with every remaining candidate of
   *               some group can never hold a knight, so eliminate it.
   *               With rowcol this subsumes the Queens deduction "this
   *               region is stuck inside row 3, so clear the rest of row 3".
   *   R3 HALL     if j regions are confined between them to j rows, those
   *               rows are spoken for, so clear whatever else is in them.
   *               Also runs regions/columns and both dual directions. This
   *               is the counting argument a human makes out loud, and
   *               without it the rowcol presets need guesswork almost
   *               every time.
   *   R4 PROBE    assume a cell holds a knight; if R1-R3 then reach a
   *               contradiction, eliminate it. This is the hard tier.
   * ------------------------------------------------------------------ */
  function logicSolve(B, regions, opts) {
    opts = opts || {};
    var allowProbe = opts.probe !== false;
    var useSqueeze = opts.squeeze !== false;
    var useHall = opts.hall !== false;
    var hallMax = opts.hallMax || 3;
    var probeCap = opts.probeCap || 120;

    var groups = regions.map(function (c) { return c.slice(); }), r, c;
    var regionIdx = [], rowIdx = [], colIdx = [], diagDown = [], diagUp = [];
    for (r = 0; r < regions.length; r++) regionIdx.push(r);
    if (B.rules.rowcol) {
      for (r = 0; r < B.n; r++) {
        var row = [], col = [];
        for (c = 0; c < B.n; c++) { row.push(r * B.n + c); col.push(c * B.n + r); }
        rowIdx.push(groups.length); groups.push(row);
        colIdx.push(groups.length); groups.push(col);
      }
    }
    // Diagonals are the bishops equivalent of rows and columns: under
    // u = r+c, v = r-c a bishop conflict is exactly a rook conflict, so the
    // diagonals are the lines the pieces are distributed across. They differ
    // from rows in one way that matters, though: a row in Queens holds
    // *exactly* one piece, whereas a diagonal holds *at most* one. Rules that
    // assume a group is definitely occupied must skip them, so they are
    // flagged rather than being treated as ordinary groups.
    var atMostOne = null;
    if (B.rules.bishop) {
      var byDown = {}, byUp = {}, cell;
      for (cell = 0; cell < B.V; cell++) {
        var cr = (cell / B.n) | 0, cc = cell % B.n;
        (byDown[cr - cc] = byDown[cr - cc] || []).push(cell);
        (byUp[cr + cc] = byUp[cr + cc] || []).push(cell);
      }
      // The two diagonal directions are separate families, exactly as rows and
      // columns are. Merged into one family the rule could never fire: every
      // cell lies on one of each, so a single region always touches at least
      // two members and the count never matches.
      // Every diagonal, including the single-cell ones in the corners. They
      // constrain nothing by themselves, which is why they were once skipped,
      // but the counting rule needs the family to COVER the board: it argues
      // that j regions penned inside j lines fill those lines exactly, and
      // that only follows if every cell those regions can use lies on some
      // line of the family. Drop the corners and a region reaching one is
      // counted as penned when it is not, and the rule crosses off a square
      // that legitimately holds a piece.
      [[byDown, diagDown], [byUp, diagUp]].forEach(function (pair) {
        Object.keys(pair[0]).forEach(function (key) {
          pair[1].push(groups.length); groups.push(pair[0][key]);
        });
      });
    }
    var G = groups.length;
    atMostOne = new Uint8Array(G);
    diagDown.concat(diagUp).forEach(function (g) { atMostOne[g] = 1; });
    var gset = groups.map(function (cells) {
      var b = B.bs();
      for (var i = 0; i < cells.length; i++) B.set(b, cells[i]);
      return b;
    });

    function maskOf(x) { var m = B.bs(); B.set(m, x); return m; }
    function domOf(st, g) { var d = Int32Array.from(gset[g]); B.and(d, st.possible); return d; }

    function newState() {
      var possible = B.bs();
      for (var i = 0; i < B.V; i++) B.set(possible, i);
      return { possible: possible, solved: new Uint8Array(G), placed: [] };
    }
    function cloneState(st) {
      return {
        possible: Int32Array.from(st.possible),
        solved: Uint8Array.from(st.solved),
        placed: st.placed.slice()
      };
    }
    function place(st, x) {
      st.placed.push(x);
      B.andNot(st.possible, B.block[x]);
      for (var g = 0; g < G; g++) if (!st.solved[g] && B.has(gset[g], x)) st.solved[g] = 1;
    }

    // R3. Take j groups from family A. If the cells they can still use all
    // lie inside j groups of family B, those j B-groups have their knights
    // accounted for, so every other cell in them is dead. Families are
    // partitions of the board (regions, rows, columns), and two knights can
    // never share a group, which is what makes the count exact.
    function hallBetween(st, famA, famB, stats) {
      var live = famA.filter(function (g) { return !st.solved[g]; });
      var doms = {}, i, j, m;
      live.forEach(function (g) { doms[g] = domOf(st, g); });

      function tryCombo(combo) {
        var U = B.bs(), q;
        for (q = 0; q < combo.length; q++) B.or(U, doms[combo[q]]);
        var touched = [];
        for (q = 0; q < famB.length; q++) {
          var t = Int32Array.from(gset[famB[q]]);
          B.and(t, U);
          if (!B.empty(t)) touched.push(famB[q]);
        }
        if (touched.length !== combo.length) return false;
        var kill = B.bs();
        for (q = 0; q < touched.length; q++) B.or(kill, gset[touched[q]]);
        B.andNot(kill, U);
        B.and(kill, st.possible);
        if (B.empty(kill)) return false;
        B.andNot(st.possible, kill);
        if (stats) stats.hall++;
        return true;
      }

      for (m = 1; m <= Math.min(hallMax, live.length); m++) {
        if (m === 1) {
          for (i = 0; i < live.length; i++) if (tryCombo([live[i]])) return true;
        } else if (m === 2) {
          for (i = 0; i < live.length; i++)
            for (j = i + 1; j < live.length; j++)
              if (tryCombo([live[i], live[j]])) return true;
        } else if (m === 3) {
          for (i = 0; i < live.length; i++)
            for (j = i + 1; j < live.length; j++)
              for (var q2 = j + 1; q2 < live.length; q2++)
                if (tryCombo([live[i], live[j], live[q2]])) return true;
        }
      }
      return false;
    }

    // Fixpoint of R1 to R3. Returns false on contradiction.
    function propagate(st, stats) {
      for (;;) {
        var progress = false, g, d, cnt;

        for (g = 0; g < G; g++) {
          if (st.solved[g] || atMostOne[g]) continue;
          d = domOf(st, g); cnt = B.count(d);
          if (cnt === 0) return false;
          if (cnt === 1) { place(st, B.first(d)); if (stats) stats.single++; progress = true; }
        }
        if (progress) continue;

        if (useSqueeze) {
          for (g = 0; g < G; g++) {
            if (st.solved[g] || atMostOne[g]) continue;
            d = domOf(st, g);
            var cells = B.list(d);
            if (!cells.length) return false;
            var dominated = Int32Array.from(B.conflict[cells[0]]);
            for (var i = 1; i < cells.length; i++) B.and(dominated, B.conflict[cells[i]]);
            B.and(dominated, st.possible);
            if (!B.empty(dominated)) {
              B.andNot(st.possible, dominated);
              if (stats) stats.squeeze++;
              progress = true;
            }
          }
          if (progress) continue;
        }

        if (useHall && rowIdx.length) {
          if (hallBetween(st, regionIdx, rowIdx, stats) ||
              hallBetween(st, regionIdx, colIdx, stats) ||
              hallBetween(st, rowIdx, regionIdx, stats) ||
              hallBetween(st, colIdx, regionIdx, stats)) continue;
        }
        // Only the regions-into-diagonals direction is sound here. j regions
        // need j pieces, no two can share a diagonal, so if their candidates
        // touch only j diagonals then each of those is filled and the rest of
        // them is dead. The reverse direction would assume a diagonal must be
        // occupied, which is not true.
        if (useHall && diagDown.length) {
          if (hallBetween(st, regionIdx, diagDown, stats) ||
              hallBetween(st, regionIdx, diagUp, stats)) continue;
        }
        return true;
      }
    }

    var stats = { single: 0, squeeze: 0, hall: 0, probe: 0 };
    var st = newState();

    function fail() {
      return {
        solved: false, stats: stats, placed: st.placed,
        remaining: regions.length - st.placed.length, difficulty: null, score: Infinity
      };
    }

    if (!propagate(st, stats)) return fail();

    while (st.placed.length < regions.length) {
      if (!allowProbe || stats.probe >= probeCap) return fail();
      var cands = B.list(st.possible), hit = false;
      for (var i = 0; i < cands.length; i++) {
        var trial = cloneState(st);
        place(trial, cands[i]);
        if (!propagate(trial, null)) {
          B.andNot(st.possible, maskOf(cands[i]));
          stats.probe++;
          hit = true;
          break;
        }
      }
      if (!hit) return fail();
      if (!propagate(st, stats)) return fail();
    }

    // Probing is folded into the score rather than forcing a 'hard' label
    // outright: in the rowcol presets a single probe is routine, and one
    // moment of look-ahead in an otherwise gentle puzzle is not a hard one.
    var score = stats.single + 4 * stats.squeeze + 9 * stats.hall + 30 * stats.probe;
    var band = BANDS[opts.band] || BANDS.packing;
    var per = score / Math.max(1, regions.length);
    var difficulty = per >= band.brutal ? 'brutal'
                   : per >= band.hard ? 'hard'
                   : per >= band.medium ? 'medium' : 'easy';
    return { solved: true, stats: stats, placed: st.placed, score: score, difficulty: difficulty };
  }

  /* ------------------------------------------------------------------ *
   * Generator
   * ------------------------------------------------------------------ */

  // A random maximal set of mutually non-conflicting cells. Maximality
  // matters: a non-maximal packing leaves a hole in which some region's
  // knight can wander, which multiplies solutions.
  // With no target this fills a shuffled order until nothing more fits, which
  // is where the answers got their regularity: a knight rules out its eight
  // neighbours and the eight knight squares, so at high density almost nothing
  // but the comb -- every other row, every other column -- still fits, and a
  // maximal packing is pushed onto it whatever the shuffle was. Measured on
  // nine by nine, seventeen pieces put 77% of themselves on even rows and 94%
  // of their nearest neighbours at one of two offsets.
  //
  // Stopping at a target size keeps the free early picks and drops the forced
  // late ones. It is also the only way a smaller board is reachable at all:
  // filtering maximal packings by size finds a thirteen about once in ninety
  // seconds, because maximal packings are rarely that small.
  function randomPacking(B, rng, target) {
    var order = [], i;
    for (i = 0; i < B.V; i++) order.push(i);
    rng.shuffle(order);
    var used = B.bs(), out = [];
    for (i = 0; i < order.length; i++) {
      if (target && out.length >= target) break;
      var x = order[i];
      if (!B.has(used, x)) { out.push(x); B.or(used, B.block[x]); }
    }
    return out;
  }

  // A random conflict-free placement with exactly one knight per row and
  // per column, used when rowcol is on.
  function randomPermutation(B, rng) {
    var n = B.n, cols = [], chosen = [];
    for (var i = 0; i < n; i++) cols.push(i);
    function rec(r) {
      if (r === n) return true;
      var options = rng.shuffle(cols.slice());
      for (var i = 0; i < options.length; i++) {
        var col = options[i], cell = r * n + col, ok = true;
        for (var j = 0; j < chosen.length; j++) {
          if (B.inConflict(cell, chosen[j])) { ok = false; break; }
        }
        if (!ok) continue;
        chosen.push(cell); cols.splice(cols.indexOf(col), 1);
        if (rec(r + 1)) return true;
        chosen.pop(); cols.push(col);
      }
      return false;
    }
    return rec(0) ? chosen : null;
  }

  // Grow the k regions outward from the k solution cells by randomised
  // multi-source flood fill. Every region therefore ends up orthogonally
  // connected and holding exactly one solution cell, so the intended
  // placement is guaranteed to be *a* solution. Uniqueness is a separate
  // problem, handled below.
  function growRegions(B, seeds, rng, opts) {
    opts = opts || {};
    var alpha = opts.alpha === undefined ? 0.85 : opts.alpha;   // larger evens out sizes
    var snake = opts.snake === undefined ? 0.55 : opts.snake;   // tendril bias
    var k = seeds.length, V = B.V, i, j;
    var regionOf = new Int32Array(V).fill(-1);
    var size = new Int32Array(k), weight = new Float64Array(k), last = new Int32Array(k);
    var frontier = [];

    // Size guard rails. Left to the weighting alone, a lucky region runs
    // away with a third of the board while a boxed-in seed stays a single
    // cell, and both extremes look like mistakes to a player.
    var target = V / k;
    var floorSize = Math.max(2, Math.round(target * (opts.minShare === undefined ? 0.5 : opts.minShare)));
    var capSize = Math.max(floorSize + 1, Math.round(target * (opts.maxShare === undefined ? 1.7 : opts.maxShare)));

    for (i = 0; i < k; i++) {
      regionOf[seeds[i]] = i; size[i] = 1; last[i] = seeds[i];
      weight[i] = 0.55 + rng() * 0.9;
      frontier.push(B.neighbours(seeds[i]).slice());
    }

    var remaining = V - k;
    while (remaining > 0) {
      var total = 0, w = new Float64Array(k), starving = false;
      for (i = 0; i < k; i++) {
        frontier[i] = frontier[i].filter(function (x) { return regionOf[x] < 0; });
        if (frontier[i].length && size[i] < floorSize) starving = true;
      }
      for (i = 0; i < k; i++) {
        if (!frontier[i].length) { w[i] = 0; continue; }
        // Regions under the floor get served first; regions at the cap keep
        // only a sliver of weight so they can still absorb a cell that
        // nothing else can reach.
        if (starving) w[i] = size[i] < floorSize ? weight[i] / Math.pow(size[i], alpha) : 0;
        else if (size[i] >= capSize) w[i] = 0.001;
        else w[i] = weight[i] / Math.pow(size[i], alpha);
        total += w[i];
      }
      if (total <= 0) break;
      var t = rng() * total, ri = 0;
      for (; ri < k - 1; ri++) { t -= w[ri]; if (t <= 0) break; }
      if (w[ri] <= 0) {                       // roulette landed on a zero slot
        for (ri = 0; ri < k && w[ri] <= 0; ri++) { /* first region with weight */ }
        if (ri >= k) break;
      }

      var cell = -1;
      if (rng() < snake) {
        var near = B.neighbours(last[ri]).filter(function (x) { return regionOf[x] < 0; });
        if (near.length) cell = near[rng.int(near.length)];
      }
      if (cell < 0) cell = frontier[ri][rng.int(frontier[ri].length)];

      regionOf[cell] = ri; size[ri]++; last[ri] = cell; remaining--;
      var nb = B.neighbours(cell);
      for (j = 0; j < nb.length; j++) if (regionOf[nb[j]] < 0) frontier[ri].push(nb[j]);
    }
    // Safety net: hand any straggler to an adjacent region.
    for (i = 0; i < V; i++) {
      if (regionOf[i] >= 0) continue;
      var nbs = B.neighbours(i);
      for (j = 0; j < nbs.length; j++) if (regionOf[nbs[j]] >= 0) { regionOf[i] = regionOf[nbs[j]]; break; }
    }

    rebalance(B, regionOf, seeds, floorSize, capSize, rng);
    return regionOf;
  }

  // The flood fill paints itself into corners: a seed can be boxed in on the
  // first few steps and stay a single cell, and whichever region happens to
  // border the last unfilled pocket has to swallow all of it. Both extremes
  // read as mistakes on screen, so trade cells across region boundaries
  // afterwards until the sizes are inside the intended band. Seed cells never
  // move and connectivity is rechecked on every trade, so the intended
  // solution survives untouched.
  function rebalance(B, regionOf, seeds, floorSize, capSize, rng, rounds) {
    var k = seeds.length, V = regionOf.length, i;
    rounds = rounds === undefined ? 6 * k : rounds;
    var isSeed = {};
    for (i = 0; i < k; i++) isSeed[seeds[i]] = 1;

    function sizes() {
      var s = new Int32Array(k);
      for (var q = 0; q < V; q++) s[regionOf[q]]++;
      return s;
    }

    // Move cell x out of its region and into `to`, if both stay legal.
    function tryMove(x, to) {
      var from = regionOf[x];
      if (from === to || isSeed[x]) return false;
      regionOf[x] = to;
      if (stillConnected(B, regionOf, from, seeds[from])) return true;
      regionOf[x] = from;
      return false;
    }

    for (var round = 0; round < rounds; round++) {
      var s = sizes(), small = -1, big = -1, q;
      for (q = 0; q < k; q++) {
        if (s[q] < floorSize && (small < 0 || s[q] < s[small])) small = q;
        if (s[q] > capSize && (big < 0 || s[q] > s[big])) big = q;
      }
      if (small < 0 && big < 0) break;

      var moved = false, cells = [];
      if (small >= 0) {
        // Pull a cell in from any large-enough neighbour.
        for (q = 0; q < V; q++) if (regionOf[q] === small) cells.push(q);
        rng.shuffle(cells);
        outer:
        for (i = 0; i < cells.length && !moved; i++) {
          var nb = rng.shuffle(B.neighbours(cells[i]));
          for (var j = 0; j < nb.length; j++) {
            var donor = regionOf[nb[j]];
            if (donor === small || s[donor] <= floorSize) continue;
            if (tryMove(nb[j], small)) { moved = true; break outer; }
          }
        }
      }
      if (!moved && big >= 0) {
        // Push a boundary cell out to any not-yet-full neighbour.
        for (q = 0; q < V; q++) if (regionOf[q] === big) cells.push(q);
        rng.shuffle(cells);
        outer2:
        for (i = 0; i < cells.length && !moved; i++) {
          var nb2 = rng.shuffle(B.neighbours(cells[i]));
          for (var j2 = 0; j2 < nb2.length; j2++) {
            var host = regionOf[nb2[j2]];
            if (host === big || s[host] >= capSize) continue;
            if (tryMove(cells[i], host)) { moved = true; break outer2; }
          }
        }
      }
      if (!moved) break;
    }
    return regionOf;
  }

  function regionsFrom(regionOf, k) {
    var out = [], i;
    for (i = 0; i < k; i++) out.push([]);
    for (i = 0; i < regionOf.length; i++) out[regionOf[i]].push(i);
    return out;
  }

  function stillConnected(B, regionOf, region, seed) {
    var seen = {}, stack = [seed], count = 0, total = 0, i;
    for (i = 0; i < regionOf.length; i++) if (regionOf[i] === region) total++;
    while (stack.length) {
      var x = stack.pop();
      if (seen[x]) continue;
      seen[x] = 1; count++;
      var nb = B.neighbours(x);
      for (i = 0; i < nb.length; i++) if (regionOf[nb[i]] === region && !seen[nb[i]]) stack.push(nb[i]);
    }
    return count === total;
  }

  // Uniqueness repair. An unwanted second solution is killed by moving one
  // of *its* cells into a neighbouring region, which is far cheaper than
  // throwing the whole layout away and starting over. Seed cells are never
  // moved, so the intended solution always survives.
  function repair(B, regionOf, seeds, alt, rng) {
    var seedSet = {}, i, j;
    for (i = 0; i < seeds.length; i++) seedSet[seeds[i]] = 1;
    var cands = alt.filter(function (x) { return !seedSet[x]; });
    rng.shuffle(cands);
    for (i = 0; i < cands.length; i++) {
      var x = cands[i], R = regionOf[x], sizeR = 0;
      for (j = 0; j < regionOf.length; j++) if (regionOf[j] === R) sizeR++;
      if (sizeR <= 1) continue;
      var others = [];
      B.neighbours(x).forEach(function (y) {
        if (regionOf[y] !== R && others.indexOf(regionOf[y]) < 0) others.push(regionOf[y]);
      });
      rng.shuffle(others);
      for (j = 0; j < others.length; j++) {
        regionOf[x] = others[j];
        if (stillConnected(B, regionOf, R, seeds[R])) return true;
        regionOf[x] = R;
      }
    }
    return false;
  }

  function generate(options) {
    var opt = Object.assign({
      n: 9,
      preset: 'packing',
      rules: null,
      seed: null,
      difficulty: null,      // 'easy' | 'medium' | 'hard', or null for any
      maxProbes: null,       // reject puzzles needing more look-ahead than this
      allowGuessing: false,  // if true, skip the logic-solvability check
      minRegions: null,
      maxRegions: null,
      minMinority: null,     // knights required on the minority cell colour
      attempts: 6000,
      timeBudgetMs: 2500,
      repairs: 30
    }, options || {});

    var rules = opt.rules || PRESETS[opt.preset] || PRESETS.packing;
    var n = opt.n;
    var B = makeBoard(n, rules);
    var seedStr = (opt.seed === null || opt.seed === undefined)
      ? Math.floor(Math.random() * 0xFFFFFFFF).toString(36)
      : String(opt.seed);
    var rng = makeRNG(seedStr);

    // Default region-count window. Random maximal packings on 9x9 average
    // about 15; the theoretical maximum of 25 is a single forced lattice,
    // so the window deliberately stays well below it.
    var lo = opt.minRegions, hi = opt.maxRegions;
    if (rules.rowcol) {
      lo = hi = n;
    } else {
      var win = REGION_WINDOW[opt.preset] || REGION_WINDOW.packing;
      if (lo === null || lo === undefined) lo = Math.max(4, Math.round(n * n / win[0]));
      if (hi === null || hi === undefined) hi = Math.max(lo + 1, Math.round(n * n / win[1]));
    }
    var minMinority = opt.minMinority;
    if (minMinority === null || minMinority === undefined) minMinority = Math.max(2, Math.round(lo * 0.28));

    // A difficulty request is a preference, not a precondition. Rather than
    // hand back nothing when the budget runs out, keep the best sound puzzle
    // seen and return that, with its true difficulty attached so the interface
    // can say what the player actually got. "Best" means the least look-ahead:
    // for bishops most layouts miss the ceiling, and the gentlest near-miss is
    // a far better thing to hand a player than the first one that happened to
    // come up.
    var fallback = null, fallbackProbes = Infinity;
    var budget = opt.timeBudgetMs;
    if (options && options.timeBudgetMs === undefined) {
      if (opt.difficulty === 'brutal') budget = 9000;
      else if (TIME_BUDGET[opt.preset]) budget = TIME_BUDGET[opt.preset];
    }
    var deadline = Date.now() + budget;

    for (var attempt = 0; attempt < opt.attempts; attempt++) {
      if ((attempt & 15) === 0 && Date.now() > deadline) break;
      // Draw the size first and pack to it. This used to pack to maximality
      // and throw the result away when the count missed the window, which
      // both wasted most attempts and left only the densest -- most regular
      // -- packings to choose from.
      var want_k = rules.rowcol ? 0 : lo + rng.int(hi - lo + 1);
      var seeds = rules.rowcol
        ? randomPermutation(B, rng)
        : randomPacking(B, rng, want_k);
      if (!seeds) continue;
      var k = seeds.length;
      if (k < lo || k > hi) continue;

      // Reject a solution sitting entirely on one square colour. Such a
      // solution can be found while ignoring the knight rule altogether,
      // which makes for a puzzle with no puzzle in it.
      var dark = 0, i;
      for (i = 0; i < k; i++) {
        var s = seeds[i];
        if (((((s / n) | 0) + (s % n)) % 2) === 0) dark++;
      }
      if (Math.min(dark, k - dark) < minMinority) continue;

      // Cheap, and it comes before the region growing and the uniqueness
      // repair, which are what the generator actually spends its time on.
      if (opt.requireSpread !== false && !spreadOK(seeds, n)) continue;

      rng.shuffle(seeds);
      var regionOf = growRegions(B, seeds, rng, opt);
      var regions = regionsFrom(regionOf, k);

      var res = solve(B, regions, 2), unique = false;
      for (var t = 0; t <= opt.repairs; t++) {
        if (res.overflow || res.count === 0) break;
        if (res.count === 1) { unique = true; break; }
        var alt = null;
        for (i = 0; i < res.solutions.length; i++) {
          var sol = res.solutions[i];
          for (var g = 0; g < k; g++) if (sol[g] !== seeds[g]) { alt = sol; break; }
          if (alt) break;
        }
        if (!alt || t === opt.repairs) break;
        if (!repair(B, regionOf, seeds, alt, rng)) break;
        regions = regionsFrom(regionOf, k);
        res = solve(B, regions, 2);
      }
      if (!unique) continue;

      // Final size gate. The uniqueness repair moves cells too, so the band
      // is rechecked after it rather than only after the initial fill.
      var target = (n * n) / k;
      var lowGate = Math.max(2, Math.round(target * 0.42));
      var highGate = Math.max(lowGate + 1, Math.round(target * 1.85));
      var bad = false;
      for (i = 0; i < k; i++) {
        if (regions[i].length < lowGate || regions[i].length > highGate) { bad = true; break; }
      }
      if (bad) continue;

      // Throw out puzzles that unravel from naked singles alone. They are
      // technically valid and completely inert to play: you never make a
      // decision, you just follow the cascade.
      if (opt.rejectTrivial !== false) {
        var trivial = logicSolve(B, regions, { probe: false, squeeze: false, hall: false });
        if (trivial.solved) continue;
      }

      // A cap on look-ahead. Bishops needs one: its diagonals reach the whole
      // board, so without a cap almost every layout demands long contradiction
      // chains, which reads as guesswork however sound it is.
      //
      // Checking the cap afterwards means every rejected layout is first
      // solved the whole way, and the layouts being rejected are exactly the
      // ones that take forty rounds of look-ahead to finish, so almost all the
      // work goes into puzzles that get thrown away: for bishops, two thirds
      // of the generator's time. A caller that has no use for a board past the
      // cap says stopAtCeiling, and the solver gives up there instead. It is
      // not the default because the gentlest board over the cap is the
      // fallback, and finding which one that is means solving them all.
      var probeCeiling = opt.maxProbes;
      if (probeCeiling === null || probeCeiling === undefined) probeCeiling = PROBE_CEILING[opt.preset];
      var logicOpts = { probe: true, band: opt.preset };
      if (opt.stopAtCeiling && probeCeiling !== undefined) logicOpts.probeCap = probeCeiling + 1;
      var logic = logicSolve(B, regions, logicOpts);
      if (!opt.allowGuessing && !logic.solved) continue;

      var puzzle = {
        n: n, k: k, rules: rules, preset: opt.preset, seed: seedStr,
        regionOf: Array.from(regionOf),
        solution: res.solutions[0],
        difficulty: logic.solved ? logic.difficulty : 'needs-guessing',
        score: logic.score,
        stats: logic.stats,
        attempts: attempt + 1,
        requested: opt.difficulty || null
      };
      var probes = logic.solved ? logic.stats.probe : Infinity;
      var tooDeep = probeCeiling !== undefined && probes > probeCeiling;
      var wrongBand = opt.difficulty && puzzle.difficulty !== opt.difficulty;
      if (tooDeep || wrongBand) {
        if (probes < fallbackProbes) { fallback = puzzle; fallbackProbes = probes; }
        continue;
      }
      return puzzle;
    }
    // Nothing at all cleared the earlier gates inside the budget. Rather than
    // hand back nothing, run once more with the look-ahead ceiling lifted, so
    // the caller always gets a valid puzzle even if it is a hard one.
    if (!fallback && !opt.relaxed) {
      return generate(Object.assign({}, opt, {
        relaxed: true, maxProbes: 1e9, difficulty: null,
        timeBudgetMs: Math.max(3000, budget), seed: seedStr
      }));
    }
    return fallback;
  }

  /* ------------------------------------------------------------------ *
   * Play-time helpers
   * ------------------------------------------------------------------ */

  // Every conflict in the current placement, so the interface can show why
  // a position is wrong and not merely that it is.
  function check(puzzle, knights, board) {
    var B = board || makeBoard(puzzle.n, puzzle.rules);
    var cells = knights.slice().sort(function (a, b) { return a - b; });
    var pairs = [], bad = {}, i, j;
    for (i = 0; i < cells.length; i++) {
      for (j = i + 1; j < cells.length; j++) {
        if (B.inConflict(cells[i], cells[j])) {
          pairs.push([cells[i], cells[j]]);
          bad[cells[i]] = 1; bad[cells[j]] = 1;
        }
      }
    }
    var perRegion = {};
    for (i = 0; i < cells.length; i++) {
      var reg = puzzle.regionOf[cells[i]];
      (perRegion[reg] = perRegion[reg] || []).push(cells[i]);
    }
    var doubled = [];
    Object.keys(perRegion).forEach(function (reg) {
      if (perRegion[reg].length > 1) {
        doubled.push(Number(reg));
        perRegion[reg].forEach(function (cc) { bad[cc] = 1; });
      }
    });
    var empty = [];
    for (i = 0; i < puzzle.k; i++) if (!perRegion[i]) empty.push(i);

    return {
      conflicts: pairs,
      badCells: Object.keys(bad).map(Number),
      doubledRegions: doubled,
      emptyRegions: empty,
      complete: cells.length === puzzle.k && pairs.length === 0 &&
                doubled.length === 0 && empty.length === 0
    };
  }

  // The lines of the board under the active rules: sets of cells that are
  // pairwise conflicting, so at most one piece can sit on any of them. Rows
  // and columns when rowcol is on, both diagonal directions when bishop is.
  // The knights preset has none, which is exactly why its deductions are all
  // local.
  // The lines of the board, grouped into families. Within a family the lines
  // are disjoint and every line is a clique, so a set of j regions penned
  // inside j lines of one family fills all j of them. Families must stay
  // separate: rows and columns cross, and so do the two diagonal directions,
  // so a region always meets one line of each and merging them would make the
  // count never match.
  function lineFamilies(B, n) {
    var fams = [], i, j, b;
    if (B.rules.rowcol) {
      var rows = [], cols = [];
      for (i = 0; i < n; i++) {
        b = B.bs(); for (j = 0; j < n; j++) B.set(b, i * n + j); rows.push(b);
        b = B.bs(); for (j = 0; j < n; j++) B.set(b, j * n + i); cols.push(b);
      }
      fams.push(rows); fams.push(cols);
    }
    if (B.rules.bishop) {
      var down = {}, up = {};
      for (i = 0; i < n * n; i++) {
        var r = (i / n) | 0, c = i % n;
        (down[r - c] = down[r - c] || []).push(i);
        (up[r + c] = up[r + c] || []).push(i);
      }
      [down, up].forEach(function (m) {
        var fam = [];
        // Every diagonal, corners included: the counting rule needs the family
        // to cover the board, not merely to hold the interesting lines.
        Object.keys(m).forEach(function (key) {
          b = B.bs();
          for (j = 0; j < m[key].length; j++) B.set(b, m[key][j]);
          fam.push(b);
        });
        if (fam.length) fams.push(fam);
      });
    }
    return fams;
  }

  // Region cell sets, precomputed once so the deduction loops stay cheap.
  function regionSets(B, puzzle) {
    var out = [], i;
    for (i = 0; i < puzzle.k; i++) out.push(B.bs());
    for (i = 0; i < B.V; i++) B.set(out[puzzle.regionOf[i]], i);
    return out;
  }

  // The counting rule as a single step: if j regions are penned between them
  // inside j lines of one family, those j lines each take one of those pieces,
  // so everything else on them is dead. Returns true if it removed anything.
  function countingStep(B, puzzle, st, rsets, fams, report) {
    var open = [], g, f, a, b, c;
    for (g = 0; g < puzzle.k; g++) if (!st.filled[g]) open.push(g);

    function domOf(g2) { var d = Int32Array.from(rsets[g2]); B.and(d, st.possible); return d; }

    function attempt(fam, combo) {
      var U = B.bs(), q;
      for (q = 0; q < combo.length; q++) B.or(U, domOf(combo[q]));
      var touched = [];
      for (q = 0; q < fam.length; q++) {
        var meet = Int32Array.from(fam[q]);
        B.and(meet, U);
        if (!B.empty(meet)) touched.push(fam[q]);
      }
      if (touched.length !== combo.length) return false;
      var kill = B.bs();
      for (q = 0; q < touched.length; q++) B.or(kill, touched[q]);
      B.andNot(kill, U);
      B.and(kill, st.possible);
      if (B.empty(kill)) return false;
      if (report) { report.cells = B.list(kill); report.combo = combo.slice(); }
      B.andNot(st.possible, kill);
      return true;
    }

    // Inside a supposition (no report wanted) the order is the one this has
    // always used: settle() runs to the same fixed point whatever the order,
    // but the second pass of the contradiction search ranks suppositions by
    // how many forced moves settle() logged on the way, which does depend on
    // it, and changing it moved some boards onto different hint paths.
    if (!report) {
      for (f = 0; f < fams.length; f++) {
        for (a = 0; a < open.length; a++) if (attempt(fams[f], [open[a]])) return true;
        for (a = 0; a < open.length; a++) {
          for (b = a + 1; b < open.length; b++) {
            if (attempt(fams[f], [open[a], open[b]])) return true;
            for (c = b + 1; c < open.length; c++) {
              if (attempt(fams[f], [open[a], open[b], open[c]])) return true;
            }
          }
        }
      }
      return false;
    }

    // For a hint: smallest sets first, across both families. This used to go
    // depth first within one family -- the pair (a, b), then every triple
    // (a, b, c), then the next pair -- so a triple could be found before the
    // pair that did all the work, and the hint named a region it did not need:
    // typically one already confined to a single line, which rules out
    // nothing on its own. Searching by size means every region named is
    // needed, since any smaller set that worked would have been found first.
    for (f = 0; f < fams.length; f++) {
      for (a = 0; a < open.length; a++) if (attempt(fams[f], [open[a]])) return true;
    }
    for (f = 0; f < fams.length; f++) {
      for (a = 0; a < open.length; a++) {
        for (b = a + 1; b < open.length; b++) {
          if (attempt(fams[f], [open[a], open[b]])) return true;
        }
      }
    }
    for (f = 0; f < fams.length; f++) {
      for (a = 0; a < open.length; a++) {
        for (b = a + 1; b < open.length; b++) {
          for (c = b + 1; c < open.length; c++) {
            if (attempt(fams[f], [open[a], open[b], open[c]])) return true;
          }
        }
      }
    }
    return false;
  }

  // Drive the three direct rules to exhaustion. Returns the index of a region
  // left with nowhere to go if the position is contradictory, or -1 if it
  // survives. This is what a depth-two hint tests a hypothesis against.
  function settle(B, puzzle, st, rsets, fams, log, singlesOnly) {
    for (;;) {
      var progress = false, g, d, cnt, q;
      for (g = 0; g < puzzle.k; g++) {
        if (st.filled[g]) continue;
        d = Int32Array.from(rsets[g]); B.and(d, st.possible);
        cnt = B.count(d);
        if (cnt === 0) return g;
        if (cnt === 1) {
          var x = B.first(d);
          if (log) log.push(x);
          B.andNot(st.possible, B.block[x]);
          st.filled[g] = 1;
          progress = true;
        }
      }
      if (progress) continue;

      if (!singlesOnly) {
        for (g = 0; g < puzzle.k; g++) {
          if (st.filled[g]) continue;
          d = Int32Array.from(rsets[g]); B.and(d, st.possible);
          var cells = B.list(d);
          if (!cells.length) return g;
          var dominated = Int32Array.from(B.conflict[cells[0]]);
          for (q = 1; q < cells.length; q++) B.and(dominated, B.conflict[cells[q]]);
          B.and(dominated, st.possible);
          if (!B.empty(dominated)) { B.andNot(st.possible, dominated); progress = true; }
        }
        if (progress) continue;
      }

      if (singlesOnly) return -1;
      if (countingStep(B, puzzle, st, rsets, fams, null)) continue;
      return -1;
    }
  }

  // A supposition's collapse, cut down to the moves it actually rests on.
  //
  // settle() places every forced piece it comes across, region by region, until
  // some region runs dry -- so its log holds moves in regions that have nothing
  // to do with the one that empties. Narrated, those read as steps in the
  // argument when they are not; counted, they made every board look deeper
  // than it is. This walks back from the empty region instead: each of its
  // squares was killed by some piece, each forced piece was forced because the
  // rest of its region was killed, and only pieces reached that way are kept.
  //
  // A killed square is credited to the earliest piece that covers it, the
  // supposition first. Earlier pieces need less behind them, and crediting a
  // square to anything before the piece that actually killed it keeps the
  // order sound: every kept move is still forced by the kept moves before it.
  function pruneCollapse(B, puzzle, rsets, before, x, chain, dead) {
    var pieces = [x].concat(chain), need = {}, work = [], i;
    function credit(cells, upto) {
      for (var a = 0; a < cells.length; a++) {
        for (var p = 0; p < upto; p++) {
          if (B.has(B.block[pieces[p]], cells[a])) {
            if (!need[p]) { need[p] = 1; work.push(p); }
            break;
          }
        }
      }
    }
    function open(g, except) {
      var d = Int32Array.from(rsets[g]); B.and(d, before);
      return B.list(d).filter(function (c) { return c !== except; });
    }
    need[0] = 1;
    credit(open(dead, -1), pieces.length);
    while (work.length) {
      var j = work.pop();
      if (j > 0) credit(open(puzzle.regionOf[pieces[j]], pieces[j]), j);
    }
    var kept = [];
    for (i = 1; i < pieces.length; i++) if (need[i]) kept.push(pieces[i]);
    return { pieces: kept, dead: dead };
  }

  // How many positions the shortest-collapse search may hold at one depth
  // before it settles for the pruned chain instead.
  var COLLAPSE_STATES = 4000;

  // The fewest forced moves that take a supposition to an empty region, by a
  // breadth-first search over which forced pieces have been placed. A forced
  // piece stays forced whatever else is placed, so the order within a set does
  // not matter and sets are searched rather than sequences. Returns null if
  // nothing collapses within `limit` moves, and undefined if the search grew
  // past `maxStates` and gave up -- the caller has the pruned chain to fall
  // back on either way.
  function shortestCollapse(B, puzzle, rsets, start, limit, maxStates) {
    var level = [{ possible: start.possible, filled: start.filled, pieces: [] }];
    var seen = {}, k = puzzle.k;
    for (var depth = 0; depth <= limit; depth++) {
      // The whole level is checked for a collapse before any of it is
      // expanded. Expanding as it went, the search could fill its state
      // budget with the next level and give up before reaching a collapse
      // sitting later in this one.
      var singlesOf = [];
      for (var s = 0; s < level.length; s++) {
        var st = level[s], singles = [];
        for (var g = 0; g < k; g++) {
          if (st.filled[g]) continue;
          var d = Int32Array.from(rsets[g]); B.and(d, st.possible);
          var cnt = B.count(d);
          if (cnt === 0) return { pieces: st.pieces, dead: g };
          if (cnt === 1) singles.push(B.first(d));
        }
        singlesOf.push(singles);
      }
      if (depth === limit) break;
      var next = [];
      for (s = 0; s < level.length; s++) {
        st = level[s]; singles = singlesOf[s];
        for (var q = 0; q < singles.length; q++) {
          var y = singles[q];
          var pieces = st.pieces.concat([y]);
          var key = pieces.slice().sort(function (a, b) { return a - b; }).join();
          if (seen[key]) continue;
          seen[key] = 1;
          var np = Int32Array.from(st.possible);
          B.andNot(np, B.block[y]);
          var nf = Uint8Array.from(st.filled);
          nf[puzzle.regionOf[y]] = 1;
          next.push({ possible: np, filled: nf, pieces: pieces });
          if (next.length > maxStates) return undefined;
        }
      }
      level = next;
      if (!level.length) return null;
    }
    return null;
  }

  // The next thing a player could work out from where they are now.
  //
  // Both the pieces and the player crosses are taken as premises. That is only
  // sound because hint() checks for a wrongly crossed square first: by the time
  // this runs, every cross on the board is known to be correct, so reasoning
  // from them cannot go wrong. It also matters for progress, since most
  // deductions only become visible once the earlier ones are recorded.
  // opts.chainLimit, when given, is the longest argument the caller has any
  // use for. The shortest-collapse search never looks past it, so a position
  // whose shortest argument is longer comes back with some argument longer
  // than the limit rather than the exact one -- which is all a caller that
  // will reject it needs to know. Anything within the limit is still exact.
  function nextDeduction(puzzle, placed, board, crossed, opts) {
    var chainLimit = opts && opts.chainLimit !== undefined ? opts.chainLimit : Infinity;
    var B = board || makeBoard(puzzle.n, puzzle.rules);
    var rsets = regionSets(B, puzzle);
    var fams = lineFamilies(B, puzzle.n);
    var i, g, q;

    var possible = B.bs();
    for (i = 0; i < B.V; i++) B.set(possible, i);
    for (i = 0; i < placed.length; i++) B.andNot(possible, B.block[placed[i]]);
    var scratch = B.bs();
    if (crossed) {
      for (i = 0; i < crossed.length; i++) B.set(scratch, crossed[i]);
      B.andNot(possible, scratch);
    }
    var filled = new Uint8Array(puzzle.k);
    for (i = 0; i < placed.length; i++) filled[puzzle.regionOf[placed[i]]] = 1;
    // A region holds one piece, so once it has one the rest of it is out. That
    // has to be taken off `possible` and not merely skipped when building
    // domains: otherwise a squeeze can be justified against a square that is
    // already dead for a different reason, and the hint points at a square the
    // board has visibly crossed off, with no region to be found behind it.
    for (i = 0; i < B.V; i++) {
      if (filled[puzzle.regionOf[i]]) {
        var one = B.bs(); B.set(one, i); B.andNot(possible, one);
      }
    }

    var doms = [], starved = -1;
    for (g = 0; g < puzzle.k; g++) {
      if (filled[g]) { doms.push(null); continue; }
      var d = Int32Array.from(rsets[g]); B.and(d, possible);
      doms.push(d);
      if (B.empty(d) && starved < 0) starved = g;
    }
    if (starved >= 0) return { type: 'stuck', region: starved, cells: [] };

    // 3. a region with only one square left
    for (g = 0; g < puzzle.k; g++) {
      if (doms[g] && B.count(doms[g]) === 1) {
        return { type: 'forced', region: g, square: B.first(doms[g]), cells: B.list(doms[g]) };
      }
    }

    // 4a. the squeeze
    for (g = 0; g < puzzle.k; g++) {
      if (!doms[g]) continue;
      var list = B.list(doms[g]);
      var dominated = Int32Array.from(B.conflict[list[0]]);
      for (q = 1; q < list.length; q++) B.and(dominated, B.conflict[list[q]]);
      B.and(dominated, possible);
      if (!B.empty(dominated)) {
        return {
          type: 'eliminate', cells: B.list(dominated), region: g,
          reason: 'squeeze', because: list
        };
      }
    }

    // 4b. the counting rule
    var counting = { possible: Int32Array.from(possible), filled: Uint8Array.from(filled) };
    var report = {};
    if (countingStep(B, puzzle, counting, rsets, fams, report)) {
      var why = [];
      report.combo.forEach(function (rg) {
        var d2 = Int32Array.from(rsets[rg]); B.and(d2, possible);
        why = why.concat(B.list(d2));
      });
      return {
        type: 'eliminate', cells: report.cells, reason: 'count',
        count: report.combo.length, regions: report.combo, because: why
      };
    }

    // 4c. depth two: assume a piece there and watch the position collapse.
    //
    // Two passes. The first propagates with forced singles alone, so the chain
    // it reports is the entire derivation and a player can walk it move by
    // move. Only if that finds nothing does the second pass allow squeezing
    // and counting inside the hypothesis as well; that reaches further, but
    // the moves it could list would be a fragment of the reasoning rather than
    // the whole of it, so it says so instead of pretending otherwise.
    var cands = B.list(possible), pass;
    for (pass = 0; pass < 2; pass++) {
      var singlesOnly = pass === 0;
      var found = probeOnce(singlesOnly);
      if (found) return found;
    }
    return { type: 'deep', cells: [] };

    // The first contradiction found is not the one to hand over. Every step of
    // the chain is a move the player has to see before the point lands, and a
    // chain of eleven is not a hint, it is a proof. So the candidates are all
    // tried and the shortest argument wins. The length compared is the true
    // one -- only the moves the collapse rests on, and the fewest of those --
    // because this same length is what a board's depth is measured by. It
    // used to be every forced move settle() happened to make on the way, which
    // both padded the hint and overstated how far ahead a board asks you to
    // see. One move is the least any supposition can need (none would have
    // been caught by the squeeze), so finding one ends the search.
    //
    // Nothing is declared with var down here. This code sits after the
    // return above, and a var is hoisted without its value: the EASY_CHAIN
    // that once stood here was undefined on every call, so the early stop it
    // was meant to give never happened. The limit lives with the search.
    function probeOnce(singlesOnly) {
      var best = null;
      for (var i2 = 0; i2 < cands.length; i2++) {
        var x = cands[i2];
        var trial = { possible: Int32Array.from(possible), filled: Uint8Array.from(filled) };
        B.andNot(trial.possible, B.block[x]);
        trial.filled[puzzle.regionOf[x]] = 1;
        var start = singlesOnly
          ? { possible: Int32Array.from(trial.possible), filled: Uint8Array.from(trial.filled) }
          : null;
        // Any contradiction here is necessarily indirect: had a piece at x
        // emptied a region outright, the squeeze above would have caught it.
        // So the chain in between is not a detail, it is the argument.
        var chain = [];
        var dead = settle(B, puzzle, trial, rsets, fams, chain, singlesOnly);
        if (dead < 0) continue;
        var steps = { pieces: [], dead: dead };
        if (singlesOnly) {
          steps = pruneCollapse(B, puzzle, rsets, possible, x, chain, dead);
          var bound = best ? Math.min(steps.pieces.length, best.len) : steps.pieces.length;
          var reach = Math.min(bound - 1, chainLimit);
          if (reach >= 0) {
            var shorter = shortestCollapse(B, puzzle, rsets, start, reach, COLLAPSE_STATES);
            if (shorter) steps = shorter;
          }
        }
        // The second pass lists no moves -- its collapse leans on squeezes the
        // chain cannot show -- so it keeps comparing what settle() made.
        var len = singlesOnly ? steps.pieces.length : chain.length;
        if (!best || len < best.len) {
          var dd = Int32Array.from(rsets[steps.dead]); B.and(dd, possible);
          best = {
            len: len,
            hint: {
              type: 'eliminate', cells: [x], reason: 'contradiction',
              region: steps.dead, because: B.list(dd),
              forced: singlesOnly ? steps.pieces.slice() : [], complete: singlesOnly
            }
          };
          // The second pass has always searched every candidate, since the
          // early stop never worked; it still does, so its hints are the ones
          // they have always been.
          if (singlesOnly && best.len <= 1) break;
        }
      }
      return best ? best.hint : null;
    }
  }

  // Follow the hint ladder mechanically from an empty board, obeying every
  // step, and report whether it reaches the finish. This is the operational
  // form of "no guessing needed": if the ladder can talk a player all the way
  // through, nobody can get stuck.
  // opts.maxChain stops the walk at the first hint that needs more forced
  // moves than that. A board that deep is going to be rejected, and walking
  // the rest of it was where the slowest bishops boards spent two to six
  // seconds -- after which they were thrown away.
  function hintSolvable(puzzle, board, opts) {
    var B = board || makeBoard(puzzle.n, puzzle.rules);
    var placed = [], crossed = [], steps = 0, maxChain = 0;
    var limit = opts && opts.maxChain !== undefined ? opts.maxChain : undefined;
    var ask = limit === undefined ? undefined : { chainLimit: limit };
    var guard = 12 * puzzle.n * puzzle.n;
    while (placed.length < puzzle.k && steps < guard) {
      var h = hint(puzzle, placed, B, crossed, ask);
      steps++;
      if (h.type === 'forced') {
        placed.push(h.square);
      } else if (h.type === 'eliminate') {
        if (limit !== undefined && h.forced && h.forced.length > limit) {
          return { ok: false, why: 'too deep', steps: steps, placed: placed.length,
                   maxChain: h.forced.length };
        }
        // How far ahead the hardest step asks the player to see. A board whose
        // easiest available argument runs to eleven forced moves is solvable
        // without guessing and still no fun to be handed.
        if (h.forced && h.forced.length > maxChain) maxChain = h.forced.length;
        var fresh = 0;
        for (var i = 0; i < h.cells.length; i++) {
          if (crossed.indexOf(h.cells[i]) < 0) { crossed.push(h.cells[i]); fresh++; }
        }
        if (!fresh) return { ok: false, why: 'repeated itself', steps: steps, placed: placed.length };
      } else {
        return { ok: false, why: h.type, steps: steps, placed: placed.length };
      }
    }
    if (placed.length !== puzzle.k) return { ok: false, why: 'ran long', steps: steps, placed: placed.length };
    var got = placed.slice().sort(function (a, b) { return a - b; }).join();
    var want = puzzle.solution.slice().sort(function (a, b) { return a - b; }).join();
    if (got !== want) return { ok: false, why: 'wrong board', steps: steps, placed: placed.length };
    return { ok: true, steps: steps, crossed: crossed.length, maxChain: maxChain };
  }

  // YYYY-MM-DD for a date, which is the natural key for a daily puzzle.
  function dayKey(date) {
    var d = date || new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  // The puzzle of the day. Everything is derived from the key string, so the
  // same key gives the same board on every machine and nothing has to be
  // stored. The difficulty is drawn from the key too, rather than fixed, so
  // the run of days has some shape to it.
  //
  // Whatever comes out is walked with hintSolvable before it is handed back:
  // the promise a daily makes is that nobody gets stuck, and that promise is
  // checked rather than inferred from how the puzzle was built.
  var DAILY_MIX = ['easy', 'easy', 'medium', 'medium', 'medium', 'hard', 'hard', 'brutal'];

  function daily(key, options) {
    var opt = options || {};
    var mix = opt.difficulties || DAILY_MIX;
    var rng = makeRNG('knights-daily:' + key);
    var want = mix[rng.int(mix.length)];
    // Both games ask for a minority of what the generator builds, so the search
    // has to be allowed to look a good deal harder than it once did. Bishops
    // wants boards shallow enough to explain; knights wants boards deep enough
    // to be worth playing, and only about one in twenty-seven clears its floor.
    // The ceiling is generous because the average is what costs time, not the
    // worst case: a typical key is answered in a few dozen attempts.
    var preset = opt.preset || 'packing';
    var depthWant = opt.depth === undefined ? dayDepth(key, preset) : opt.depth;
    // The budget follows the request, because the depths are not equally
    // common: nine boards in ten need no look-ahead, while a five-step board
    // is one in sixteen hundred.
    var tries = opt.attempts ||
      (depthWant >= 5 ? 24000 : depthWant === 4 ? 6000 :
       depthWant >= 2 ? 1200 : 300);

    for (var attempt = 0; attempt < tries; attempt++) {
      // A fresh salt per attempt, so a key whose first board fails the walk
      // still lands on a different one rather than looping on the same seed.
      var seed = attempt === 0 ? key : key + '/' + attempt;
      // Where a chain floor applies, that IS the difficulty control, and
      // asking for a label as well only makes each attempt expensive: the
      // label is checked inside generate, so a board that would have cleared
      // the floor gets thrown away for wearing the wrong name and the whole
      // search budget is spent on the name. Measured on knights, asking for
      // both costs 46 seconds a board against 6 for the floor alone -- and
      // the labels were shown not to track difficulty anyway, which is why
      // they no longer appear anywhere a player can see.
      var p = generate({
        n: opt.n || 9,
        preset: preset,
        // Where a depth is wanted, the depth is the control. This used to
        // test for a chain floor, which stopped meaning "a depth is wanted"
        // once the floor was removed, and every day asked for a label too.
        difficulty: depthWant !== null ? null : want,
        seed: seed,
        timeBudgetMs: opt.timeBudgetMs,
        // A board inside the cap is only found quickly with the look-ahead
        // ceiling enforced as it is solved; a deep day needs it off.
        stopAtCeiling: depthWant !== null && depthWant <= chainCap(preset)
      });
      if (!p) continue;
      var walk = hintSolvable(p, makeBoard(p.n, p.rules));
      if (!walk.ok) continue;
      // Solvable by hints is not enough on its own: the hints have to be
      // followable. A cap on the deepest chain any of them needs is what keeps
      // a board from being technically fair and practically opaque.
      // The day's own depth may reach past the cap -- that is what the rare
      // deep days are -- so the cap yields to an explicit request.
      var cap = opt.maxChain === undefined ? chainCap(preset) : opt.maxChain;
      if (depthWant !== null && depthWant > cap) cap = depthWant;
      if (cap !== null && walk.maxChain > cap) continue;
      var floor = opt.minChain === undefined ? chainFloor(preset) : opt.minChain;
      if (walk.maxChain < floor) continue;
      // Settle for whatever is in band rather than return nothing, but only
      // once the budget is spent.
      if (depthWant !== null && walk.maxChain !== depthWant &&
          attempt < tries - 1) continue;
      p.dailyKey = key;
      p.wanted = want;
      p.hintSteps = walk.steps;
      return p;
    }
    return null;
  }


  /* ------------------------------------------------------------------ *
   * Sharing a board
   *
   * An id is the board itself, not a seed. A seed would be a quarter the
   * length, but it only reproduces a puzzle by re-running the generator, and
   * the generator changes -- three times in one day, while this was being
   * written. A link that stops working when the generator improves is not a
   * link. The regions are written down instead, so an id keeps meaning the
   * same board for as long as the rules stay the same.
   *
   * What is written down is the region BOUNDARIES, not the region numbers:
   * one bit per cell for "same region as the cell to my right" and one for
   * "same region as the cell below me". The regions are the connected
   * components of that, which is what makes the numbering irrelevant -- two
   * boards that differ only in which region is called 0 give the same id.
   *
   * For nine by nine that is 72 + 72 bits, plus a byte of version and size:
   * nineteen bytes, twenty-six characters of base64url.
   *
   * The solution is deliberately absent. Solving a board takes a couple of
   * milliseconds, the generator does it thousands of times per puzzle, and
   * carrying it would double the length of every link.
   * ------------------------------------------------------------------ */

  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  function bytesToB64(bytes) {
    var out = '', i;
    for (i = 0; i < bytes.length; i += 3) {
      var a = bytes[i], b = bytes[i + 1], c = bytes[i + 2];
      var n = (a << 16) | ((b === undefined ? 0 : b) << 8) | (c === undefined ? 0 : c);
      out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
      if (b !== undefined) out += B64[(n >> 6) & 63];
      if (c !== undefined) out += B64[n & 63];
    }
    return out;
  }

  function b64ToBytes(str) {
    var out = [], i, bits = 0, acc = 0;
    for (i = 0; i < str.length; i++) {
      var v = B64.indexOf(str.charAt(i));
      if (v < 0) return null;                       // not our alphabet
      acc = (acc << 6) | v; bits += 6;
      if (bits >= 8) { bits -= 8; out.push((acc >> bits) & 255); }
    }
    return out;
  }

  var ID_VERSION = 1;

  function boardId(puzzle) {
    var n = puzzle.n, reg = puzzle.regionOf;
    var bits = [], r, c;
    for (r = 0; r < n; r++) {
      for (c = 0; c + 1 < n; c++) bits.push(reg[r * n + c] === reg[r * n + c + 1] ? 1 : 0);
    }
    for (r = 0; r + 1 < n; r++) {
      for (c = 0; c < n; c++) bits.push(reg[r * n + c] === reg[(r + 1) * n + c] ? 1 : 0);
    }
    var bytes = [(ID_VERSION << 4) | (n & 15)];
    for (var i = 0; i < bits.length; i += 8) {
      var byte = 0;
      for (var j = 0; j < 8; j++) byte = (byte << 1) | (bits[i + j] || 0);
      bytes.push(byte);
    }
    return bytesToB64(bytes);
  }

  // Returns { n, k, regionOf } or throws with a reason a person can read.
  function fromBoardId(id) {
    if (typeof id !== 'string' || !id.length) throw new Error('empty id');
    var bytes = b64ToBytes(id);
    if (!bytes || !bytes.length) throw new Error('that is not a puzzle id');
    var head = bytes[0];
    if ((head >> 4) !== ID_VERSION) throw new Error('unknown id version');
    var n = head & 15;
    if (n < 4 || n > 12) throw new Error('bad board size in id');

    var need = 2 * n * (n - 1);
    var want = 1 + Math.ceil(need / 8);
    if (bytes.length < want) throw new Error('id is too short');

    var bits = [], i, j;
    for (i = 1; i < bytes.length; i++) {
      for (j = 7; j >= 0; j--) bits.push((bytes[i] >> j) & 1);
    }

    // union-find over the cells, joining the pairs the bits say are joined
    var parent = [];
    for (i = 0; i < n * n; i++) parent.push(i);
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    function join(a, b) { a = find(a); b = find(b); if (a !== b) parent[a] = b; }

    var at = 0, r, c;
    for (r = 0; r < n; r++) {
      for (c = 0; c + 1 < n; c++) { if (bits[at++]) join(r * n + c, r * n + c + 1); }
    }
    for (r = 0; r + 1 < n; r++) {
      for (c = 0; c < n; c++) { if (bits[at++]) join(r * n + c, (r + 1) * n + c); }
    }

    // number the regions by where they first appear, so the id round-trips
    var label = {}, regionOf = new Int32Array(n * n), k = 0;
    for (i = 0; i < n * n; i++) {
      var root = find(i);
      if (label[root] === undefined) label[root] = k++;
      regionOf[i] = label[root];
    }
    if (k < 2) throw new Error('that id is one region, not a puzzle');
    return { n: n, k: k, regionOf: regionOf };
  }

  // A board from an id, with its answer worked out and checked. The count is
  // free -- the solve has to happen anyway to know where the pieces go -- so
  // an id with no answer, or more than one, is caught here rather than
  // becoming a puzzle whose hints contradict the player.
  function puzzleFromId(id, preset) {
    var got = fromBoardId(id);
    var rules = PRESETS[preset] || PRESETS.packing;
    var B = makeBoard(got.n, rules);
    var regions = regionsFrom(got.regionOf, got.k);
    var res = solve(B, regions, 2);
    if (res.overflow) throw new Error('that board is too tangled to solve');
    if (res.count === 0) throw new Error('that board has no solution');
    if (res.count > 1) throw new Error('that board has more than one solution');
    return {
      n: got.n, k: got.k, rules: rules, preset: preset,
      regionOf: got.regionOf, solution: res.solutions[0],
      difficulty: null, requested: null, dailyKey: null, fromId: id
    };
  }

  // Rebuild a puzzle from a row of the shipped answer table.
  //
  // Generating the puzzle of the day on the client costs about 150ms for
  // knights and over two seconds for bishops, which is a frozen tab rather
  // than a wait. The boards are already computed and shipped for the
  // leaderboard to check against, so the client reads the same table instead
  // of racing the generator to the same answer. That it cannot drift from the
  // server's copy is the larger point: the two can no longer disagree about
  // what today's board is.
  function fromRow(row) {
    if (!row) return null;
    var rules = PRESETS[row.preset] || PRESETS.packing;
    return {
      n: row.n, k: row.k, rules: rules, preset: row.preset,
      regionOf: row.regionOf.slice(), solution: row.solution.slice(),
      difficulty: row.difficulty, requested: null,
      dailyKey: row.date, hintSteps: row.hintSteps, fromTable: true
    };
  }

  // The hint ladder, in the order a player wants to hear it.
  //   1. a piece in the wrong place, since everything after it is wasted work
  //   2. a square crossed off that actually holds a piece
  //   3. a region with only one square left
  //   4. a square that can be crossed off, with the reason
  // The first two name one square per hint, however many there are. Listing
  // them all would make one press a full check of the board, which is guessing
  // and checking with extra steps.
  function hint(puzzle, placed, board, crossed, opts) {
    var wrong = placed.filter(function (c) { return puzzle.solution.indexOf(c) < 0; });
    if (wrong.length) return { type: 'remove', cells: [wrong[0]] };

    var badCross = (crossed || []).filter(function (c) { return puzzle.solution.indexOf(c) >= 0; });
    if (badCross.length) return { type: 'uncross', cells: [badCross[0]] };

    if (placed.length === puzzle.k) return { type: 'done', cells: [] };
    return nextDeduction(puzzle, placed, board, crossed, opts);
  }

  return {
    PRESETS: PRESETS,
    makeRNG: makeRNG,
    makeBoard: makeBoard,
    solve: solve,
    logicSolve: logicSolve,
    generate: generate,
    check: check,
    hint: hint,
    hintSolvable: hintSolvable,
    daily: daily,
    fromRow: fromRow,
    boardId: boardId,
    fromBoardId: fromBoardId,
    puzzleFromId: puzzleFromId,
    chainCap: chainCap,
    chainFloor: chainFloor,
    pickDepth: pickDepth,
    dayDepth: dayDepth,
    dayKey: dayKey,
    nextDeduction: nextDeduction,
    randomPacking: randomPacking,
    randomPermutation: randomPermutation,
    growRegions: growRegions,
    regionsFrom: regionsFrom
  };
}));
