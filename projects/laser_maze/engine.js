// Core model for the 3D laser puzzle -- a direct port of the desktop game's
// engine3d.py.  Imports no renderer.
//
// A beam enters a box of cells, travels in straight lines, and reflects off
// diagonal mirrors.  You choose how each mirror is angled; the goal is to make
// the beam leave through the exit.
//
// A 45 degree mirror plane inside a cube has a normal of the form (+-1,+-1,0),
// (+-1,0,+-1) or (0,+-1,+-1); opposite normals describe the same plane, which
// leaves **six** orientations.  Each one swaps two axes and leaves the third
// alone, so a mirror deflects beams arriving along four directions and lets the
// other two pass straight through.
//
// Reflection in a plane is an involution, so the dynamics are reversible: the
// beam can never enter a cycle and always leaves the box within 6 * volume
// steps.
//
// The solver from the desktop version is deliberately absent.  Levels ship
// pre-verified by verify3d.py, so the browser only ever needs to trace a beam.

// --- cells as keys -----------------------------------------------------------
// JavaScript objects cannot key on an array, so every cell is stored under
// "x,y,z" and turned back into numbers on the way out.

export const key = (cell) => cell[0] + "," + cell[1] + "," + cell[2];
export const unkey = (s) => s.split(",").map(Number);

// --- directions --------------------------------------------------------------

export const DIRS = {
  "+x": [1, 0, 0],
  "-x": [-1, 0, 0],
  "+y": [0, 1, 0],
  "-y": [0, -1, 0],
  "+z": [0, 0, 1],
  "-z": [0, 0, -1],
};
export const DIR_NAMES = Object.keys(DIRS);
const VEC_TO_DIR = {};
for (const [name, vec] of Object.entries(DIRS)) VEC_TO_DIR[key(vec)] = name;

// --- mirror orientations -----------------------------------------------------

// Named by the plane's normal.  n . n == 2 for every one of these, which is why
// the reflection below has no division in it.
export const NORMALS = {
  "xy+": [1, 1, 0],
  "xy-": [1, -1, 0],
  "xz+": [1, 0, 1],
  "xz-": [1, 0, -1],
  "yz+": [0, 1, 1],
  "yz-": [0, 1, -1],
};
export const ORIENTATIONS = Object.keys(NORMALS);

// d - 2 (d.n)/(n.n) n, which for our normals is just d - (d.n) n.
function reflect(vec, normal) {
  const dot = vec[0] * normal[0] + vec[1] * normal[1] + vec[2] * normal[2];
  return [vec[0] - dot * normal[0], vec[1] - dot * normal[1], vec[2] - dot * normal[2]];
}

// REFLECT[orientation][incoming direction] -> outgoing direction.
export const REFLECT = {};
for (const [name, normal] of Object.entries(NORMALS)) {
  REFLECT[name] = {};
  for (const d of DIR_NAMES) REFLECT[name][d] = VEC_TO_DIR[key(reflect(DIRS[d], normal))];
}

// What a mirror at this angle does, in terms a player can act on.  "xy+" says
// nothing; "+x <-> -y, z passes" says which way the beam turns and which
// direction goes straight through.
export function describe(orientation) {
  const normal = NORMALS[orientation];
  const free = "xyz"[normal.indexOf(0)];
  const pair = [0, 1, 2].filter((i) => normal[i] !== 0);
  const first = pair[0], second = pair[1];
  // normal (1,1,0) sends +x to -y; normal (1,-1,0) sends +x to +y
  const sign = normal[first] * normal[second] > 0 ? "-" : "+";
  return "+" + "xyz"[first] + " <-> " + sign + "xyz"[second] + ", " + free + " passes";
}

// --- cell contents -----------------------------------------------------------

export const EMPTY = ".";
export const MIRROR = "M";
export const BLOCK = "#";

// An orb is a cell the beam must pass through before it leaves.  It is inert --
// the physics never sees it -- so it is kept alongside `cells`, not inside it,
// and only the win condition consults it.
export const ORB = "O";

// --- level -------------------------------------------------------------------

export class Level {
  // `cells` holds only the non-empty ones, keyed by "x,y,z".  `start` is
  // [cell, direction] with the cell just *outside* the box that the beam comes
  // from; `exit` is the outside cell the beam must leave by.
  constructor(name, size, cells, start, exitCell, orbs, orbOrder) {
    this.name = name;
    this.size = size;
    this.cells = cells;
    this.start = start;
    this.exit = exitCell;
    this.orbs = orbs || [];          // [[x,y,z], ...], may be empty
    this.orbKeys = new Set(this.orbs.map(key));
    // The orbs in the order the intended solution collects them, which is what
    // the hint numbers.  There is no solver in this build, so a level either
    // arrives with this recorded by the editor or has no hint to give.
    this.orbOrder = orbOrder || [];
    this.orbNumbers = new Map(this.orbOrder.map((c, i) => [key(c), i + 1]));
  }

  // Whether the hint has something to show: every orb numbered, exactly once.
  get hasHint() {
    return this.orbs.length > 0 && this.orbNumbers.size === this.orbs.length;
  }

  inside(cell) {
    return cell[0] >= 0 && cell[0] < this.size[0]
        && cell[1] >= 0 && cell[1] < this.size[1]
        && cell[2] >= 0 && cell[2] < this.size[2];
  }

  get volume() { return this.size[0] * this.size[1] * this.size[2]; }

  allCells() {
    const out = [];
    for (let x = 0; x < this.size[0]; x++)
      for (let y = 0; y < this.size[1]; y++)
        for (let z = 0; z < this.size[2]; z++) out.push([x, y, z]);
    return out;
  }

  // The first in-box cell and the direction the beam is travelling.
  startState() {
    const pos = this.start[0], direction = this.start[1];
    const step = DIRS[direction];
    return [[pos[0] + step[0], pos[1] + step[1], pos[2] + step[2]], direction];
  }

  content(cell) { return this.cells[key(cell)] || EMPTY; }

  cellsOfType(what) {
    return Object.entries(this.cells)
      .filter((entry) => entry[1] === what)
      .map((entry) => unkey(entry[0]))
      .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  }

  get mirrors() { return this.cellsOfType(MIRROR); }
  get blocks() { return this.cellsOfType(BLOCK); }

  defaultOrientation() {
    const out = {};
    for (const cell of this.mirrors) out[key(cell)] = ORIENTATIONS[0];
    return out;
  }
}

// --- simulation --------------------------------------------------------------

// Run the beam to completion under a full orientation assignment.  Returns
// { outcome: "exit" | "block" | "overflow", states: [[cell, dir], ...], end }.
export function trace(level, orient) {
  const state = level.startState();
  let cell = state[0], direction = state[1];
  const states = [];
  const cap = 6 * level.volume + 8;

  for (;;) {
    if (!level.inside(cell)) return { outcome: "exit", states, end: cell };
    const content = level.content(cell);
    if (content === BLOCK) return { outcome: "block", states, end: cell };
    if (states.length >= cap) return { outcome: "overflow", states, end: null };

    states.push([cell, direction]);
    if (content === MIRROR) direction = REFLECT[orient[key(cell)]][direction];
    const step = DIRS[direction];
    cell = [cell[0] + step[0], cell[1] + step[1], cell[2] + step[2]];
  }
}

// Which orbs a beam picks up, and which it leaves behind.
export function collected(level, result) {
  const seen = new Set(result.states.map((s) => key(s[0])));
  return level.orbs.filter((o) => seen.has(key(o)));
}

export function missing(level, result) {
  const seen = new Set(result.states.map((s) => key(s[0])));
  return level.orbs.filter((o) => !seen.has(key(o)));
}

export function isSolved(level, orient) {
  const result = trace(level, orient);
  if (result.outcome !== "exit" || key(result.end) !== key(level.exit))
    return false;
  return missing(level, result).length === 0;
}

// { result, points } -- points run through cell centres, for rendering.
export function beamPoints(level, orient) {
  const result = trace(level, orient);
  const points = [level.start[0].slice()];
  for (const st of result.states) points.push(st[0].slice());

  if (result.end !== null) {
    let end = result.end.slice();
    if (result.outcome === "block" && points.length > 1) {
      const last = points[points.length - 1];
      end = end.map((v, i) => (v + last[i]) / 2);
    }
    points.push(end);
  }
  return { result, points };
}

// --- starting angles ---------------------------------------------------------

// A small deterministic PRNG, so a level looks the same every time you open it.
// (The desktop seeds Python's Mersenne Twister off the level name; the streams
// differ, but all that matters is that it is stable and not all-parallel.)
function hashString(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A scrambled starting angle for every mirror.  Never returns an assignment
// that already solves the level -- on a one-mirror level a uniform random start
// would hand you the answer one time in six.
export function startingOrientation(level, seed) {
  const rng = mulberry32(seed === undefined ? hashString(level.name) : seed >>> 0);
  const mirrors = level.mirrors;
  let guess = level.defaultOrientation();
  for (let attempt = 0; attempt < 64; attempt++) {
    guess = {};
    for (const cell of mirrors) {
      guess[key(cell)] = ORIENTATIONS[Math.floor(rng() * ORIENTATIONS.length)];
    }
    if (!isSolved(level, guess)) return guess;
  }
  return guess;
}

// --- json --------------------------------------------------------------------

export class LevelError extends Error {}

// Reads the exact same file format the desktop game and editor write, so a
// level built in editor.py can be dropped into levels/ unchanged.
export function levelFromJSON(data, fallbackName) {
  const name = fallbackName === undefined ? "untitled" : fallbackName;
  let size, start, exitCell;
  try {
    size = data.size.map((v) => parseInt(v, 10));
    start = [data.start.pos.map((v) => parseInt(v, 10)), String(data.start.dir)];
    exitCell = data.exit.map((v) => parseInt(v, 10));
  } catch (e) {
    throw new LevelError(name + ": bad level data (" + e.message + ")");
  }
  if (size.length !== 3 || size.some((v) => !Number.isFinite(v) || v < 1)) {
    throw new LevelError(name + ": bad size " + JSON.stringify(data.size));
  }
  if (!(start[1] in DIRS)) {
    throw new LevelError(name + ": bad start direction " + start[1]);
  }

  const cells = {};
  for (const entry of data.mirrors || []) cells[key(entry.map(Number))] = MIRROR;
  for (const entry of data.blocks || []) cells[key(entry.map(Number))] = BLOCK;

  const orbs = (data.orbs || []).map((entry) => entry.map(Number));
  const orbKeys = new Set(orbs.map(key));
  const orbOrder = (data.orb_order || []).map((entry) => entry.map(Number));
  // A hint that numbers a cell twice, or one that is not an orb, would put a
  // number somewhere misleading.  Drop the whole thing rather than draw it:
  // `hasHint` then reads false and the button greys out, which is honest.
  const named = new Set(orbOrder.map(key));
  const sound = orbOrder.every((c) => orbKeys.has(key(c)))
             && named.size === orbOrder.length;
  return new Level(String(data.name || name), size, cells, start, exitCell,
                   orbs, sound ? orbOrder : []);
}
