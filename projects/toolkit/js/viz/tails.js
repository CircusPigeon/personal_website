// Upper tail of Bin(n, p) against the bounds people use for it, on a log scale.
// Plotted as log10 values on a linear axis so tails like 10^-200 don't underflow.

import { chart } from "../plot.js?v=d6b4539e646e";
import { controls, stats } from "../widgets.js?v=d6b4539e646e";
import { binomLogPmf, klBern, normalTail } from "../num.js?v=d6b4539e646e";
import { fmt } from "../format.js?v=d6b4539e646e";

const L10 = Math.LN10;
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
export const pow10 = (e) => (e === 0 ? "1" : e === -1 ? "0.1" : e === -2 ? "0.01" : "10" + String(e).split("").map((c) => SUP[c]).join(""));
export const fromLog10 = (v) => fmt(Math.pow(10, v), 3);

export const BOUND_STYLE = {
  exact: { label: "Exact", color: "var(--s1)" },
  hoeff: { label: "Hoeffding", color: "var(--s2)" },
  kl: { label: "Chernoff (KL)", color: "var(--s3)" },
  markov: { label: "Markov", color: "var(--s7)" },
  cheb: { label: "Chebyshev", color: "var(--s5)" },
  clt: { label: "Normal approx.", color: "var(--ink-3)", dash: "5 4" },
};

// log10 of each estimate of Pr[Bin(n,p) >= k], for k from ceil(mean) up.
export function tailRows(n, p, floor = -40) {
  const mu = n * p, sd = Math.sqrt(n * p * (1 - p));
  const lp = [];
  for (let k = 0; k <= n; k++) lp.push(binomLogPmf(n, p, k));
  const tail = new Array(n + 2).fill(-Infinity);
  for (let k = n; k >= 0; k--) {
    const a = tail[k + 1], b = lp[k];
    const m = Math.max(a, b);
    tail[k] = m === -Infinity ? -Infinity : m + Math.log(Math.exp(a - m) + Math.exp(b - m));
  }
  const rows = [];
  for (let k = Math.max(1, Math.ceil(mu)); k <= n; k++) {
    const exact = tail[k] / L10;
    const t = k - mu;
    const z = (k - 0.5 - mu) / sd;
    const cl = normalTail(z);
    rows.push({
      k,
      exact,
      markov: Math.min(0, Math.log10(mu / k)),
      cheb: t > 0 ? Math.min(0, Math.log10((sd * sd) / (t * t))) : 0,
      hoeff: (-2 * t * t) / n / L10,
      kl: (-n * klBern(Math.min(1, k / n), p)) / L10,
      clt: cl > 0 ? Math.log10(cl) : -Infinity,
    });
    if (exact < floor && rows.length > 3) break;
  }
  return rows;
}

// opts: { n, p, k, show: [keys], controls: bool, height }
export function tailPlot(host, opts = {}) {
  let n = opts.n ?? 100, p = opts.p ?? 0.5, k = opts.k ?? null;
  const show = opts.show || ["exact", "clt", "markov", "cheb", "hoeff", "kl"];
  let ui = null, st = null;
  if (opts.controls) {
    ui = controls(host, [
      { id: "n", type: "range", label: "n", min: 10, max: 5000, log: true, int: true, value: n, fmt: (v) => fmt(v) },
      { id: "p", type: "range", label: "p", min: 0.01, max: 0.9, step: 0.01, value: p, fmt: (v) => v.toFixed(2) },
      { id: "k", type: "range", label: "threshold k", min: 0, max: 1, step: 0.001, value: 0.5, fmt: () => (k == null ? "–" : fmt(k)) },
    ], (v, id) => {
      n = v.n; p = v.p;
      if (id !== "k") k = null;
      redraw(id === "k" ? v.k : null);
    });
  }
  const c = chart(host, { height: opts.height || 300, x: { min: 0, max: 1 }, y: { min: -10, max: 0 }, series: [] });
  if (opts.controls) st = stats(host, show.filter((s) => s !== "markov").map((s) => ({ id: s, label: BOUND_STYLE[s].label })));

  function redraw(kFrac) {
    const rows = tailRows(n, p);
    const kmin = rows[0].k, kmax = rows[rows.length - 1].k;
    if (kFrac != null) k = Math.round(kmin + kFrac * (kmax - kmin));
    if (k == null) k = Math.round(n * p + 2.5 * Math.sqrt(n * p * (1 - p)));
    k = Math.min(kmax, Math.max(kmin, k));
    const stride = Math.max(1, Math.floor(rows.length / 300));
    const thin = rows.filter((r, i) => i % stride === 0 || r.k === k || i === rows.length - 1);
    const lowest = Math.min(...thin.map((r) => r.exact).filter(Number.isFinite));
    const ymin = Math.min(-2, Math.floor(lowest / 5) * 5 - (lowest < -5 ? 0 : 1));
    const span = -ymin;
    const step = span <= 6 ? 1 : span <= 15 ? 3 : span <= 30 ? 5 : 10;
    const ticks = [];
    for (let v = 0; v >= ymin; v -= step) ticks.push(v);
    c.update({
      x: { min: kmin, max: kmax, label: "threshold k", name: "k", int: true },
      y: { min: ymin, max: 0.15, label: "Pr[X ≥ k]", ticks, fmt: (v) => pow10(Math.round(v)), tipFmt: fromLog10 },
      series: show.map((s) => ({
        label: BOUND_STYLE[s].label, color: BOUND_STYLE[s].color, dash: BOUND_STYLE[s].dash,
        width: s === "exact" ? 2.5 : 2,
        data: thin.map((r) => [r.k, Number.isFinite(r[s]) ? r[s] : ymin - 1]),
      })),
      marks: k != null ? [{ type: "vline", x: k, label: `k = ${fmt(k)}`, color: "var(--ink-2)", width: 1 }] : [],
    });
    if (ui) ui.set("k", (k - kmin) / Math.max(1, kmax - kmin));
    if (st) {
      const row = rows.find((r) => r.k === k);
      if (row) {
        const vals = {};
        for (const s of show) if (s !== "markov") vals[s] = fromLog10(row[s]);
        st.update(vals);
      }
    }
  }
  redraw(null);
  return { set(nn, pp, kk) { n = nn; p = pp; k = kk; if (ui) { ui.set("n", nn); ui.set("p", pp); } redraw(null); } };
}
