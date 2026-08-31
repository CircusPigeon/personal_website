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

  // A few attempts: a level is a request rather than a promise, and a board
  // that will not walk cleanly is thrown away rather than sent.
  for (var attempt = 0; attempt < 400; attempt++) {
    var want = LEVELS[Math.floor(Math.random() * LEVELS.length)];
    var p;
    try {
      p = Knights.generate({
        n: n,
        preset: preset,
        difficulty: want,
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
    if (walk.maxChain > Knights.chainCap(preset)) continue;
    if (walk.maxChain < Knights.chainFloor(preset)) continue;

    // Sent in the shape of a row of the daily table, so the page can rebuild
    // it through the same path it uses for the shipped boards.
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
    return;
  }
  self.postMessage({ id: id, row: null });
};
