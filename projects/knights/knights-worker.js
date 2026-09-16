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
// So knights holds out for the exact depth for a little while, then takes any
// board with look-ahead, and past the budget takes the best it has.
var PATIENCE_MS = 2500;
var BUDGET_MS = 8000;
// Once someone is waiting, a board with look-ahead is still worth this much
// longer; after that, anything.
var HURRY_MS = 1500;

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
  var want = Knights.pickDepth(preset, Math.random);   // null for bishops
  if (want !== null && want > cap) want = cap;          // the rare deep days are the daily's
  return {
    id: msg.id, preset: preset, n: msg.n || 9,
    want: want, cap: cap, floor: Knights.chainFloor(preset),
    best: null, miss: Infinity, started: 0, hurriedAt: 0, tries: 0
  };
}

function next() {
  if (job || !queue.length) return;
  job = queue.shift();
  job.started = Date.now();
  setTimeout(step, 0);
}

// One board per turn of the event loop, so a hurry that arrives mid-search is
// read before the next board rather than after the whole budget.
function step() {
  var j = job;
  j.tries++;
  var found = null;
  try { found = buildOne(j); } catch (err) { found = null; }
  if (found && found.miss < j.miss) { j.best = found.p; j.miss = found.miss; }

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

// How far off a board is: 0 is what was aimed at, 1 has look-ahead but not
// the depth asked for, 2 has none when some was wanted.
function ready(j) {
  if (!j.best) return false;
  if (j.miss === 0) return true;
  var now = Date.now();
  if (j.hurriedAt) return j.miss <= 1 || now - j.hurriedAt > HURRY_MS;
  var age = now - j.started;
  return (j.miss <= 1 && age > PATIENCE_MS) || age > BUDGET_MS;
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
  var walk = Knights.hintSolvable(p, Knights.makeBoard(p.n, p.rules));
  if (!walk || !walk.ok) return null;
  if (walk.maxChain > j.cap || walk.maxChain < j.floor) return null;

  // Bishops takes the first board that clears all that: they are slow enough
  // to find that holding out for a particular one costs more than it gives.
  if (j.want === null) return { p: p, miss: 0 };
  var miss = walk.maxChain === j.want ? 0 : walk.maxChain > 0 ? 1 : 2;
  return { p: p, miss: miss };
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
