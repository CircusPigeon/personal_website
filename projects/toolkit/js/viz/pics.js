// Shorthands for the small charts that accompany solutions.

import { chart } from "../plot.js?v=69901bbe7993";

// Plot functions of x. fns: [{ label, color, f, dash, width }]; x: { min, max, log, label, int, step }
export function curves(el, { fns, x, y, marks = [], height = 220, n = 240, legend }) {
  const xs = [];
  if (x.int) {
    for (let v = Math.ceil(x.min); v <= x.max; v += x.step || 1) xs.push(v);
  } else if (x.log) {
    const a = Math.log(x.min), b = Math.log(x.max);
    for (let i = 0; i <= n; i++) xs.push(Math.exp(a + ((b - a) * i) / n));
  } else {
    for (let i = 0; i <= n; i++) xs.push(x.min + ((x.max - x.min) * i) / n);
  }
  return chart(el, {
    height, legend,
    x: { name: x.label, ...x },
    y,
    series: fns.map((s) => ({ ...s, data: xs.map((v) => [v, s.f(v)]).filter((d) => Number.isFinite(d[1])) })),
    marks,
  });
}

// Two distributions side by side over integer k. a, b: { label, color, p(k) }
export function pairedBars(el, { a, b, kmin = 0, kmax, x = {}, y = {}, marks = [], height = 220 }) {
  const ks = [];
  for (let k = kmin; k <= kmax; k++) ks.push(k);
  const da = ks.map((k) => [k, a.p(k)]), db = b ? ks.map((k) => [k, b.p(k)]) : [];
  const top = Math.max(...da.map((d) => d[1]), ...db.map((d) => d[1]));
  return chart(el, {
    height,
    x: { min: kmin - 0.6, max: kmax + 0.6, int: true, name: x.label || "k", ...x },
    y: { min: 0, max: top * 1.15, ...y },
    series: [
      { label: a.label, color: a.color || "var(--s1)", type: "bars", step: 1, group: 0, groups: b ? 2 : 1, data: da },
      ...(b ? [{ label: b.label, color: b.color || "var(--s2)", type: "bars", step: 1, group: 1, groups: 2, data: db }] : []),
    ],
    marks,
  });
}
