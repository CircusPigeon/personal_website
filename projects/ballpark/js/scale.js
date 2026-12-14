// Scales, scoring and "nice" numbers.
//
// Every question is scored and drawn in a transformed space T(v) where equal
// distances mean equally good or bad guesses:
//   * most quantities: log10(v), so 2x too high is as bad as 2x too low;
//   * years: -log10(NOW + 10 - year), i.e. log "years ago" -- being 5 years off
//     for the iPhone matters more than for the pyramids;
//   * percentages: a softened logit, so 1% vs 5% is a big miss but 50 vs 55
//     is small;
//   * temperatures: a signed log of degrees Celsius, roughly even near zero
//     and logarithmic for extreme heat (the Sun's core is 15 million °C).
// Sliders are linear in T, so the same maths drives drawing and scoring.

import { toDisplay, fromDisplay, sig, unitInfo } from "./format.js?v=ae8e746f2df6";

// The current year: the year slider ends here and no year question can be later.
export const NOW = new Date().getFullYear();
const YEAR_REF = NOW + 10;
const MIN_YEAR = -3000;

export function kind(code) {
  if (code === "year") return "year";
  if (code === "pct") return "pct";
  if (code === "C") return "temp";
  return "log";
}

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function T(v, code) {
  switch (kind(code)) {
    case "year": return -Math.log10(YEAR_REF - Math.min(v, NOW));
    case "pct": {
      const p = clamp(v, 0.01, 99.99);
      return 0.8 * Math.log10((p + 0.5) / (100.5 - p));
    }
    case "temp": return Math.sign(v) * Math.log10(1 + Math.abs(v) / 10);
    default: return Math.log10(Math.max(v, 1e-300));
  }
}

export function Tinv(x, code) {
  switch (kind(code)) {
    case "year": return YEAR_REF - Math.pow(10, -x);
    case "pct": {
      const r = Math.pow(10, x / 0.8);
      return (100.5 * r - 0.5) / (1 + r);
    }
    case "temp": return Math.sign(x) * 10 * (Math.pow(10, Math.abs(x)) - 1);
    default: return Math.pow(10, x);
  }
}

// How many "decades of error" one unit of T is worth, per kind.
const WEIGHT = { year: 2.5, pct: 1, temp: 1.5, log: 1 };
export const weight = (code) => WEIGHT[kind(code)];

export function error(g, a, code) {
  return weight(code) * Math.abs(T(g, code) - T(a, code));
}

// Big numbers are harder to estimate, so scoring judges an error against the
// size of the number: 10x off a quintillion is a far better guess than 10x
// off ten.  An error counts divided by this leniency, which is 1 up to 10 and
// grows by 0.1 per further digit (1.2 at a thousand, 1.5 at a million, 1.8 at
// a billion, 2.7 at a quintillion).  Years and percentages have their own scales.
//
// Leniency follows the number as stored, in the question's own unit, not the
// physical size: Everest 2x off scores 76 stored as 8,849 m but 68 as 8.8 km.
// That is deliberate (the number the player sees is the one they estimate),
// but it means build_bank.py's small_answers, which moves answers below 4
// into a smaller unit, also makes those questions a little more lenient.
// It uses |log10 v|, so numbers well below 1 are treated leniently too.
export function leniency(v, code) {
  const k = kind(code);
  if (k !== "log" && k !== "temp") return 1;
  const digits = k === "temp" ? Math.log10(Math.max(1, Math.abs(v))) : Math.abs(Math.log10(v));
  return 1 + Math.max(0, digits - 1) / 10;
}

// 0-100.  For answers up to 10: within 3% is a bullseye; 25% off scores ~92,
// 2x off ~68, 3x ~52, 10x ~26, 100x ~11, 1,000x ~6.  A flat, long tail:
// getting the order of magnitude roughly right is always worth something.
// Bigger answers are scored more leniently (10x off a million ~39, off a
// billion ~46, off a quintillion ~61).
export function guessScore(g, a, code) {
  const e = error(g, a, code) / leniency(a, code);
  if (e < 0.013) return 100;
  if (e > 4) return 0;
  return Math.round(100 / (1 + Math.pow(e / 0.5, 1.5)));
}

export function inRange(lo, hi, a, code) {
  const eps = 1e-9;
  const t = T(a, code);
  return t >= T(lo, code) - eps && t <= T(hi, code) + eps;
}

// What a range is worth if it catches the answer: tighter ranges score more.
// For answers up to 10: +-12% ~90, a 2x spread ~70, a 10x spread ~35, 100x
// ~19, 1,000x ~13.  Leniency comes from the range's own middle, not the answer,
// since the points are shown while the player drags.
export function rangePoints(lo, hi, code) {
  const mid = Tinv((T(lo, code) + T(hi, code)) / 2, code);
  const w = (weight(code) * Math.abs(T(hi, code) - T(lo, code))) / leniency(mid, code);
  return Math.max(1, Math.round(100 / (1 + Math.pow(w / 0.6, 1.2))));
}

export function rangeScore(lo, hi, a, code) {
  return inRange(lo, hi, a, code) ? rangePoints(lo, hi, code) : 0;
}

const isCount = (code) => !!unitInfo(code).noun || code === "years old";

// ------------------------------------------------------------ windows

// The slider's range depends only on the question's unit, never on its
// answer: every "people" question gets the same 1-to-a-trillion slider, every
// year question the same 3000 BC-to-now timeline.  So where the slider starts
// and ends says nothing about where the answer is.  The ranges below are
// log10 bounds in the stored unit and were chosen to cover the everyday span
// of each unit; a few extreme answers (atoms in a body) lie beyond them, and
// the player reaches those by zooming out or typing -- the slider's edge is
// not a promise that the answer is on it.
const STANDARD = {
  m: [-2, 5], km: [-1, 10], cm: [-1, 4], mm: [-3, 5], um: [-2, 4],
  kg: [-2, 12], g: [-2, 5], t: [0, 10],
  km2: [-2, 9], m2: [-1, 7], kmh: [-1, 6], kms: [0, 6],
  L: [-1, 10], mL: [0, 5], perkm2: [-1, 5],
  s: [-1, 6], minutes: [0, 5], hours: [-1, 7], days: [-1, 6], weeks: [0, 4], months: [0, 4],
  years: [-1, 11], "years old": [0, Math.log10(200)],
  USD: [-2, 14],
};
const COUNTS = [0, 12]; // any plain count: 1 to a trillion

export function standardWindow(code) {
  const k = kind(code);
  if (k === "year") return { lo: T(MIN_YEAR, code), hi: T(NOW, code) };
  if (k === "pct") return { lo: T(0.3, code), hi: T(99.7, code) };
  if (k === "temp") return { lo: T(-273.15, code), hi: T(1e8, code) }; // absolute zero to 100 million °C
  const [lo, hi] = STANDARD[code] || COUNTS;
  return { lo, hi };
}

// How far the player may zoom out, and the hard limits of each scale.
export function boundsFor(code) {
  const k = kind(code);
  if (k === "year") return { min: T(MIN_YEAR, code), max: T(NOW, code), maxWidth: T(NOW, code) - T(MIN_YEAR, code) };
  if (k === "pct") return { min: T(0.3, code), max: T(99.7, code), maxWidth: T(99.7, code) - T(0.3, code) };
  if (k === "temp") return { min: T(-273.15, code), max: Infinity, maxWidth: 12 };
  const w = standardWindow(code);
  return { min: -Infinity, max: Infinity, maxWidth: w.hi - w.lo + 20 };
}

export function clampWindow(w, code) {
  const b = boundsFor(code);
  let { lo, hi } = w;
  const width = hi - lo;
  if (hi > b.max) { hi = b.max; lo = hi - width; }
  if (lo < b.min) { lo = b.min; hi = Math.min(b.max, lo + width); }
  return { ...w, lo, hi };
}

// ------------------------------------------------------------ nice values

// Round a canonical value to what a slider should show while dragging,
// given how zoomed-in the window is (width in T units).
export function snap(v, code, width = 1) {
  const k = kind(code);
  if (k === "year") return Math.round(v);
  if (k === "pct") return v < 10 || v > 90 ? Math.round(v * 10) / 10 : Math.round(v);
  const d = toDisplay(v, code);
  const digits = width > 1.8 ? 2 : width > 0.25 ? 3 : 4;
  let r = sig(d, digits);
  if (isCount(code) && r >= 1 && r < 1e6) r = Math.max(1, Math.round(r));
  if (unitInfo(code).clock) r = d < 60 ? Math.round(d * 100) / 100 : Math.round(d);
  return fromDisplay(r, code);
}

// A threshold for higher/lower: away from the answer by a random amount
// within `gap`, on a random side, and a round number.
// `gap` is how far the line may sit from the answer, in orders of magnitude
// (0.1 is 1.26x, 0.48 is 3x); the game tightens it as a streak grows.
export function threshold(a, code, rng = Math.random, gap = { min: 0.1, max: 0.48 }) {
  const k = kind(code), w = weight(code);
  for (let tries = 0; tries < 60; tries++) {
    const mag = (gap.min + rng() * (gap.max - gap.min)) / w;
    const up = rng() < 0.5;
    let v = Tinv(T(a, code) + (up ? mag : -mag), code);
    v = roundThreshold(v, a, code);
    if (k === "year" && v > NOW) continue;
    if (k === "pct" && (v <= 0 || v >= 100)) continue;
    if (k === "log" && v <= 0) continue;
    if (error(v, a, code) < gap.min * 0.7) continue; // rounding must not pull it too close
    if ((v > a) !== up) continue;
    return v;
  }
  return k === "year" ? Math.round(a) - 25 : k === "pct" ? (a > 50 ? a - 15 : a + 15) : a * 2;
}

function roundThreshold(v, a, code) {
  const k = kind(code);
  if (k === "year") {
    const gap = Math.abs(v - a);
    const step = gap > 80 ? 50 : gap > 30 ? 10 : gap > 10 ? 5 : 1;
    return Math.round(v / step) * step;
  }
  if (k === "pct") return Math.round(v);
  const d = toDisplay(v, code);
  const r = sig(d, Math.abs(d) >= 10 ? 2 : 2);
  return fromDisplay(r, code);
}

// ------------------------------------------------------------ ticks

// Candidate ticks, in canonical units, with a priority (0 = most important).
// The slider keeps as many as fit without labels colliding.
export function tickCandidates(lo, hi, code) {
  const k = kind(code);
  const vlo = Tinv(lo, code), vhi = Tinv(hi, code);
  const out = [];
  if (k === "year") {
    const steps = [1000, 500, 100, 50, 25, 10, 5, 1];
    steps.forEach((st, pri) => {
      const a = Math.ceil(vlo / st) * st, b = Math.floor(Math.min(vhi, NOW) / st) * st;
      if ((b - a) / st > 400) return;
      for (let y = a; y <= b; y += st) if (y !== 0) out.push({ v: y, pri }); // there is no year 0
    });
    return out;
  }
  if (k === "pct") {
    [[50, 0], [10, 1], [90, 1], [25, 2], [75, 2], [1, 3], [99, 3], [5, 3], [95, 3], [2, 4], [98, 4],
     [20, 4], [30, 4], [40, 4], [60, 4], [70, 4], [80, 4]].forEach(([v, pri]) => {
      if (v >= vlo && v <= vhi) out.push({ v, pri });
    });
    return out;
  }
  // Work in display units so imperial ticks are round in feet/miles.
  let dlo = toDisplay(vlo, code), dhi = toDisplay(vhi, code);
  if (dlo > dhi) [dlo, dhi] = [dhi, dlo];
  const decades = k === "log" ? hi - lo : Math.log10(Math.max(dhi, 1e-9) / Math.max(Math.abs(dlo), 1e-9));
  if (k === "log" && decades > 0.9) {
    const e0 = Math.floor(Math.log10(dlo)), e1 = Math.ceil(Math.log10(dhi));
    // Label evenly spaced powers of ten: every decade on a short slider,
    // every other one (1, 100, 10k, 1M ...) or every third (1, 1k, 1M, 1B)
    // on longer ones.  The decades in between become plain ticks.
    const D = e1 - e0;
    const step = D > 12 ? 3 : D > 8 ? 2 : 1;
    for (let e = e0; e <= e1; e++) {
      const p = Math.pow(10, e);
      const top = ((e % step) + step) % step === 0 ? 0 : 1;
      [[1, top], [5, 2], [2, 3], [3, 4], [4, 5], [6, 5], [7, 5], [8, 5], [9, 5]].forEach(([m, pri]) => {
        const d = m * p;
        if (d >= dlo && d <= dhi) out.push({ v: fromDisplay(d, code), pri });
      });
    }
    out.evenDecades = true;
    return out;
  }
  if (k === "temp" && hi - lo > 1) {
    // Wide temperature scales: round numbers either side of zero, then
    // powers of ten for the very hot end.
    [[0, 0], [100, 1], [1000, 0], [1e4, 1], [1e5, 2], [1e6, 1], [1e7, 2], [1e8, 3], [-200, 1], [-100, 2],
     [-250, 3], [50, 3], [200, 3], [500, 2], [2000, 3], [5000, 3], [-50, 4], [-400, 3], [-300, 3]]
      .forEach(([d, pri]) => { if (d >= dlo && d <= dhi) out.push({ v: fromDisplay(d, code), pri }); });
    return out;
  }
  // Narrow windows and zoomed-in temperatures: linear nice steps at several sizes.
  const span = dhi - dlo;
  const top = Math.pow(10, Math.ceil(Math.log10(span)));
  const steps = [top, top / 2, top / 5, top / 10, top / 20, top / 50, top / 100];
  steps.forEach((st, pri) => {
    const a = Math.ceil(dlo / st), b = Math.floor(dhi / st);
    if (b - a > 300) return;
    for (let i = a; i <= b; i++) out.push({ v: fromDisplay(i * st, code), pri });
  });
  out.linear = true;
  return out;
}
