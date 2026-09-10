/*
 * knights-worker.js - builds boards off the main thread.
 *
 * Generating a board is cheap for knights (about 90ms) and expensive for
 * bishops (about a second, because the generator searches to a time budget
 * looking for one that plays well). A second of arithmetic on the main thread
 * is a frozen tab, which is exactly what it felt like. Here it is a second of
 * a background thread nobody is watching.
 *
 * The page keeps one spare board per game and asks for the next as soon as it
 * takes one, so pressing New puzzle hands over a board that was built while
 * the previous one was being played.
 *
 * Every board is walked with the hint ladder before it is sent, so what comes
 * back is known to be finishable without a guess -- the same guarantee the
 * shipped daily table carries.
 */
/* global importScripts, Knights, self */
importScripts('knights.js');

// Brutal boards are not offered: they are slow to find and, for bishops, ask
// for more look-ahead than this game wants.
var LEVELS = ['easy', 'medium', 'hard'];

// The deepest chain of forced moves a hint may ask a player to follow. The
// number lives in the engine, per game, so a board built here and a board
// built for the shipped table are held to the same standard.

self.onmessage = function (e) {
  var msg = e.data || {};
  var preset = msg.preset === 'bishops' ? 'bishops' : 'packing';
  var n = msg.n || 9;
  var id = msg.id;

  // Sent in the shape of a row of the daily table, so the page can rebuild it
  // through the same path it uses for the shipped boards.
  function send(p) {
    self.postMessage({
      id: id,
      row: {
        date: null,
        n: p.n,
        k: p.k,
        preset: preset,
        difficulty: p.difficulty,
        regionOf: Array.prototype.slice.call(p.regionOf),
        solution: Array.prototype.slice.call(p.solution)
      }
    });
  }

  // The board is aimed at a depth drawn from the same distribution the daily
  // bank uses. Without this the generator returns the first thing it builds,
  // and nine in ten of those need no look-ahead at all -- so every board made
  // here would be one of the trivial ones, while the shipped bank was
  // carefully mixed. A target costs about ten seconds of a background thread,
  // which is less than anyone spends on the puzzle it replaces.
  var want = Knights.pickDepth(preset, Math.random);
  var cap = Knights.chainCap(preset);
  var floor = Knights.chainFloor(preset);
  if (want !== null && want > cap) want = cap;   // the rare deep days are the daily's

  var fallback = null;

  for (var attempt = 0; attempt < 900; attempt++) {
    // Its own name. This used to be "var want" as well, and var is scoped to
    // the function, not the loop -- so the first pass through here overwrote
    // the depth target drawn above with a label like 'medium'. The check
    // further down then compared a number to a string, never matched, and
    // every request ran all nine hundred attempts before handing back the
    // first board it had seen, which nine times in ten needs no look-ahead at
    // all. New puzzle has been ignoring the depth mix entirely.
    var level = LEVELS[Math.floor(Math.random() * LEVELS.length)];
    var p;
    try {
      p = Knights.generate({
        n: n,
        preset: preset,
        // No label when there is a depth to aim at: the depth IS the
        // difficulty control then, the same rule daily() follows. generate
        // only returns early for a board in the requested band and otherwise
        // holds out until its deadline, so asking for a label on top of a
        // depth made most attempts cost the full seven hundred milliseconds.
        // Bishops has no depth mix and keeps its labels.
        difficulty: want === null ? level : null,
        seed: 'fly/' + preset + '/' + Date.now() + '/' + attempt + '/' + Math.random(),
        timeBudgetMs: msg.budgetMs || (preset === 'bishops' ? 900 : 700)
      });
    } catch (err) { p = null; }
    if (!p || p.difficulty === 'brutal') continue;

    // Solvable by hints, and by hints a person can actually follow: a board
    // whose easiest available argument runs to six forced moves is fair and
    // still not worth handing over.
    var walk = null;
    try {
      walk = Knights.hintSolvable(p, Knights.makeBoard(p.n, p.rules));
    } catch (err2) { walk = null; }
    if (!walk || !walk.ok) continue;
    if (walk.maxChain > cap || walk.maxChain < floor) continue;
    // Anything in band will do if the target proves elusive, so a New puzzle
    // click is never left waiting on a board that will not turn up.
    if (want !== null && walk.maxChain !== want) {
      // The nearest miss, not the first one. The first board in band is
      // nearly always one that needs no look-ahead at all, so a request for
      // a three that ran out of attempts came back as a zero -- the easiest
      // board there is, handed out exactly when a hard one was asked for.
      // Keeping whichever depth came closest turns a missed three into a two.
      if (!fallback || Math.abs(walk.maxChain - want) <
                       Math.abs(fallback.walk.maxChain - want)) {
        fallback = { p: p, walk: walk };
      }
      continue;
    }

    send(p);
    return;
  }
  // Nothing hit the target. Send the best thing seen rather than nothing.
  if (fallback) { send(fallback.p); return; }
  self.postMessage({ id: id, row: null });
};
