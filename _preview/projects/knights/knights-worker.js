/*
 * knights-worker.js - builds boards off the main thread.
 *
 * The page runs a few of these and keeps a couple of boards per game ready,
 * so New puzzle hands over a board that was built while the previous one was
 * being played.
 *
 * Every board is walked with the hint ladder before it is sent, so what comes
 * back is known to be finishable without a guess -- the same guarantee the
 * shipped daily table carries.
 *
 * Messages in:
 *   { type: 'build', id, preset, n }   build one board and send it back
 *   { type: 'hurry' }                  someone is waiting: settle for less
 */
/* global importScripts, Knights, self */
importScripts('knights.js');

// New puzzle is not the daily. A knights board a step off the depth it was
// aimed at is a fine thing to play; one that takes a minute to arrive is not.
// This used to be nine hundred attempts at the exact depth, and since knights
// also threw away every board labelled brutal -- nearly all of the ones with
// any look-ahead -- a request ran all nine hundred, about four minutes, and
// the page served a daily from the table instead.
//
// So each job holds out for the exact depth for a while, then takes any board
// with look-ahead, and past the budget takes the best it has. No board is
// worth more than five seconds: a usable bishops board costs about four
// seconds of a fast core on its own, and one at a particular depth several
// times that, so holding out for the exact depth is what used to run past
// twenty. The stash is what keeps the mix close to the schedule anyway.
var PATIENCE_MS = { packing: 2500, bishops: 2000 };
var BUDGET_MS = { packing: 5000, bishops: 5000 };
// Once someone is waiting, a board with look-ahead is still worth this much
// longer; after that, anything.
var HURRY_MS = 1500;

// Boards built for one job at a depth another job will want. Holding out for
// an exact depth throws most boards away, and a bishops board is too dear to
// waste: this keeps a couple at each depth, and a job that finds its depth
// already here starts and finishes at once. A board is only ever in one place
// -- the stash or a job -- so none is sent twice.
var STASH_MAX = 2;
var stash = {};

// One board's search inside generate. Kept short, because a hurry can only be
// heard between boards.
var STEP_MS = 700;

var queue = [], job = null;

self.onmessage = function (e) {
  var msg = e.data || {};
  if (msg.type === 'hurry') {
    var target = job || queue[0];
    if (target && !target.hurriedAt) target.hurriedAt = Date.now();
    return;
  }
  queue.push(makeJob(msg));
  next();
};

function makeJob(msg) {
  var preset = msg.preset === 'bishops' ? 'bishops' : 'packing';
  var cap = Knights.chainCap(preset);
  var want = Knights.pickDepth(preset, Math.random);   // from the game's DEPTH_MIX
  if (want !== null && want > cap) want = cap;          // the rare deep days are the daily's
  return {
    id: msg.id, preset: preset, n: msg.n || 9,
    want: want, cap: cap, floor: Knights.chainFloor(preset),
    best: null, bestDepth: -1, miss: Infinity, started: 0, hurriedAt: 0, tries: 0
  };
}

// How far off a board of this depth is from what the job aimed at: 0 is the
// depth asked for, 1 has look-ahead but not that depth, 2 has none when some
// was wanted.
function missOf(j, depth) {
  if (j.want === null || depth === j.want) return 0;
  return depth > 0 ? 1 : 2;
}

function keep(preset, depth, p) {
  var list = stash[preset + ':' + depth] = stash[preset + ':' + depth] || [];
  if (list.length < STASH_MAX) list.push(p);
}

// Swap in the closest stashed board if it is within maxMiss and better than
// what the job holds. What the job held goes back to the stash.
function fromStash(j, maxMiss) {
  var bestKey = null, bestMiss = Infinity, key, depth;
  for (key in stash) {
    if (!stash[key].length || key.indexOf(j.preset + ':') !== 0) continue;
    depth = Number(key.slice(j.preset.length + 1));
    if (depth > j.cap || depth < j.floor) continue;
    var m = missOf(j, depth);
    if (m <= maxMiss && m < bestMiss && m < j.miss) { bestKey = key; bestMiss = m; }
  }
  if (bestKey === null) return;
  if (j.best) keep(j.preset, j.bestDepth, j.best);
  j.best = stash[bestKey].pop();
  j.bestDepth = Number(bestKey.slice(j.preset.length + 1));
  j.miss = bestMiss;
}

function next() {
  if (job || !queue.length) return;
  job = queue.shift();
  job.started = Date.now();
  fromStash(job, 0);
  if (job.miss === 0) {
    var j = job;
    job = null;
    send(j);
    setTimeout(next, 0);
    return;
  }
  setTimeout(step, 0);
}

// One board per turn of the event loop, so a hurry that arrives mid-search is
// read before the next board rather than after the whole budget.
function step() {
  var j = job;
  j.tries++;
  var found = null;
  try { found = buildOne(j); } catch (err) { found = null; }
  if (found) {
    if (found.miss < j.miss) {
      if (j.best) keep(j.preset, j.bestDepth, j.best);
      j.best = found.p; j.bestDepth = found.depth; j.miss = found.miss;
    } else {
      keep(j.preset, found.depth, found.p);
    }
  }
  // Once the job would settle for less, a stashed board that is less may
  // already be here.
  var age = Date.now() - j.started;
  if (j.hurriedAt || age > PATIENCE_MS[j.preset]) fromStash(j, 1);
  if ((j.hurriedAt && Date.now() - j.hurriedAt > HURRY_MS) || age > BUDGET_MS[j.preset]) fromStash(j, 2);

  if (ready(j)) {
    // Cleared before sending, so a request that arrives in reply starts
    // straight away instead of queueing behind a job that is finished.
    job = null;
    send(j);
    next();
    return;
  }
  setTimeout(step, 0);
}

function ready(j) {
  if (!j.best) return false;
  if (j.miss === 0) return true;
  var now = Date.now();
  if (j.hurriedAt) return j.miss <= 1 || now - j.hurriedAt > HURRY_MS;
  var age = now - j.started;
  return (j.miss <= 1 && age > PATIENCE_MS[j.preset]) || age > BUDGET_MS[j.preset];
}

// A board that will do, with how far it is from what the job aimed at, or null.
function buildOne(j) {
  var p = Knights.generate({
    n: j.n,
    preset: j.preset,
    seed: 'fly/' + j.preset + '/' + Date.now() + '/' + j.tries + '/' + Math.random(),
    timeBudgetMs: STEP_MS,
    // Without this a search that finds nothing starts over with a three-second
    // budget, which is three seconds a hurry cannot interrupt.
    relaxed: true,
    // A bishops board past the look-ahead ceiling is no use here, and solving
    // it the whole way only to find that out was two thirds of the time.
    stopAtCeiling: true
  });
  if (!p) return null;
  // Bishops labels follow look-ahead closely enough to keep the brutal ones
  // out. Knights labels do not: nearly every knights board with any
  // look-ahead is called brutal, which is why depth is the control there.
  if (j.preset === 'bishops' && p.difficulty === 'brutal') return null;

  // Solvable by hints, and by hints a person can actually follow.
  // The walk stops at the first hint past the cap: the rest of a board that
  // deep is not worth walking, and walking it cost up to six seconds.
  var walk = Knights.hintSolvable(p, Knights.makeBoard(p.n, p.rules), { maxChain: j.cap });
  if (!walk || !walk.ok) return null;
  if (walk.maxChain > j.cap || walk.maxChain < j.floor) return null;

  return { p: p, miss: missOf(j, walk.maxChain), depth: walk.maxChain };
}

// Sent in the shape of a row of the daily table, so the page can rebuild it
// through the same path it uses for the shipped boards.
function send(j) {
  var p = j.best;
  self.postMessage({
    id: j.id,
    row: {
      date: null,
      n: p.n,
      k: p.k,
      preset: j.preset,
      difficulty: p.difficulty,
      regionOf: Array.prototype.slice.call(p.regionOf),
      solution: Array.prototype.slice.call(p.solution)
    }
  });
}
