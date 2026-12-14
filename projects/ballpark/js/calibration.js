// Calibrate mode: give a 50%, 80% or 90% range, and see over time whether
// your 90% ranges really catch the answer 90% of the time.
//
// Range mode's points are not a proper scoring rule: the coverage that
// maximises them depends on how unsure you are (about 49% to 95%), so a
// Range hit rate says nothing about calibration. Here each range is scored
// by the interval score, which an honest player maximises by quoting their
// true quantiles. Pure module (no DOM), tested in test/calibration.test.mjs.
import { T, weight, leniency, inRange } from "./scale.js?v=ae8e746f2df6";

export const LEVELS = [0.5, 0.8, 0.9];
// Levels are assigned, not chosen, so the hard 90% level cannot be avoided.
export const ROTATION = [0.9, 0.5, 0.8, 0.9, 0.8];
const KEY = "calib.v1";
const MAX_RECORDS = 2000;

// Gneiting-Raftery interval score for a central (1 - alpha) interval, measured in
// the game's own transformed space (decades for most units), scaled by the
// answer's leniency so big numbers are judged like the rest of the game.
// Lower is better; it is minimised in expectation by quoting your true
// alpha/2 and 1 - alpha/2 quantiles, so it rewards honesty, not bravado.
export function intervalScore(lo, hi, a, code, conf) {
  const alpha = 1 - conf;
  const w = weight(code);
  const tl = w * T(lo, code), th = w * T(hi, code), ta = w * T(a, code);
  const below = Math.max(0, tl - ta), above = Math.max(0, ta - th);
  return ((th - tl) + (2 / alpha) * (below + above)) / leniency(a, code);
}

// Affine in the interval score, so it stays (almost) proper; the floor only
// bites on wild misses.
export function calibPoints(is) {
  return Math.round(Math.max(-150, Math.min(100, 100 - 30 * is)));
}

export function wilson(hits, n, z = 1.96) {
  if (!n) return [0, 1];
  const p = hits / n, d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}

export function summarize(records) {
  const rows = LEVELS.map((level) => {
    const rs = records.filter((r) => r.c === level);
    const hits = rs.filter((r) => r.hit).length;
    const n = rs.length;
    const [lo, hi] = wilson(hits, n);
    const meanWidth = n ? rs.reduce((s, r) => s + r.w, 0) / n : 0;
    return { level, n, hits, rate: n ? hits / n : null, lo, hi, meanWidth };
  });
  const n = records.length;
  // Positive = overconfident (you hit less often than you claimed).
  const overconfidence = n ? records.reduce((s, r) => s + (r.c - (r.hit ? 1 : 0)), 0) / n : 0;
  const meanIS = n ? records.reduce((s, r) => s + r.is, 0) / n : 0;
  return { rows, n, overconfidence, meanIS };
}

export function makeRecord(q, lo, hi, conf) {
  const hit = inRange(lo, hi, q.a, q.u);
  const w = weight(q.u) * (T(hi, q.u) - T(lo, q.u));
  const is = intervalScore(lo, hi, q.a, q.u, conf);
  return { t: Date.now(), id: q.id, c: conf, hit, w: +w.toFixed(4), is: +is.toFixed(4), cat: q.c };
}

export class CalibrationLog {
  constructor(store) {
    this.store = store;
    const saved = store.get(KEY, []);
    this.records = Array.isArray(saved) ? saved : [];
  }
  add(rec) {
    this.records.push(rec);
    if (this.records.length > MAX_RECORDS) this.records = this.records.slice(-MAX_RECORDS);
    this.store.set(KEY, this.records);
  }
  clear() { this.records = []; this.store.set(KEY, []); }
  summary() { return summarize(this.records); }
  csv() { return toCSV(this.records); }
}

export function toCSV(records) {
  const head = "time,question_id,category,stated,hit,width_decades,interval_score";
  const cell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  return [head, ...records.map((r) => [new Date(r.t).toISOString(), r.id, r.cat, r.c, r.hit ? 1 : 0, r.w, r.is].map(cell).join(","))].join("\n") + "\n";
}

// Hit rate per category, most-played first.
export function byCategory(records) {
  const m = new Map();
  for (const r of records) {
    const e = m.get(r.cat) || { cat: r.cat, n: 0, hits: 0, stated: 0 };
    e.n++; e.hits += r.hit ? 1 : 0; e.stated += r.c;
    m.set(r.cat, e);
  }
  return [...m.values()].map((e) => ({ ...e, rate: e.hits / e.n, stated: e.stated / e.n })).sort((a, b) => b.n - a.n);
}

// Inverse of the standard normal CDF (Acklam's approximation, |error| < 1.2e-9).
export function probit(p) {
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const lowP = 0.02425;
  if (p < lowP) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - lowP) return -probit(1 - p);
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// How much wider (on the log scale the slider uses) your ranges at this level
// should be to hit as often as stated, assuming a normal shape: the ratio of
// the target z to the z your hit rate implies. Above 1: widen; below 1: narrow.
export function widenFactor(level, rate) {
  const zt = probit((1 + level) / 2), zo = probit((1 + Math.min(Math.max(rate, 0), 0.999)) / 2);
  return zo > 0 ? zt / zo : Infinity;
}

// One sentence of advice from a summary, or null if there is too little data.
// Only a gap the Wilson interval is sure of counts.
export function advice(summary, minN = 8) {
  let worst = null;
  for (const r of summary.rows) {
    if (r.n < minN) continue;
    const off = r.hi < r.level ? r.level - r.rate : r.lo > r.level ? r.level - r.rate : 0;
    if (off && (!worst || Math.abs(off) > Math.abs(worst.off))) worst = { ...r, off };
  }
  const pct = (x) => Math.round(x * 100) + "%";
  if (worst) {
    const f = widenFactor(worst.level, worst.rate);
    const verb = worst.off > 0 ? "widen" : "narrow";
    const factor = worst.off > 0 ? (Number.isFinite(f) ? f.toFixed(1) + "×" : "a lot") : (1 / f).toFixed(1) + "×";
    return `Your ${pct(worst.level)} ranges caught ${pct(worst.rate)} (${worst.n} ranges): ${verb} them about ${factor} on the slider's scale.`;
  }
  const n = summary.rows.reduce((s, r) => s + r.n, 0);
  if (summary.rows.some((r) => r.n >= minN)) return "Your hit rates are within chance of what you stated. Keep going to tighten the estimate.";
  return n ? `Play a few more rounds for a reliable read (${n} ranges so far).` : null;
}

// Reliability diagram: stated confidence (x) vs observed hit rate (y), with
// Wilson 95% bars and the y = x line. Returns an SVG string.
export function chartSVG(summary, size = 240) {
  const pad = 32, S = size - 2 * pad;
  const X = (p) => pad + p * S, Y = (p) => pad + (1 - p) * S;
  let s = `<svg viewBox="0 0 ${size} ${size}" class="calib-chart" role="img" aria-label="Calibration chart">`;
  s += `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(1)}" y2="${Y(1)}" class="calib-ideal"/>`;
  for (const t of [0, 0.5, 1]) {
    s += `<text x="${X(t)}" y="${size - 8}" text-anchor="middle">${t * 100}%</text>`;
    s += `<text x="${pad - 6}" y="${Y(t) + 4}" text-anchor="end">${t * 100}%</text>`;
  }
  for (const r of summary.rows) {
    if (!r.n) continue;
    s += `<line x1="${X(r.level)}" y1="${Y(r.lo)}" x2="${X(r.level)}" y2="${Y(r.hi)}" class="calib-bar"/>`;
    s += `<circle cx="${X(r.level)}" cy="${Y(r.rate)}" r="${3 + Math.min(6, Math.sqrt(r.n))}" class="calib-dot"><title>${Math.round(r.level * 100)}%: ${r.hits} of ${r.n} hit</title></circle>`;
  }
  return s + "</svg>";
}
