// Small SVG charts: lines, steps, bars and dots on linear or log axes, with a
// legend above and a hover crosshair. Redraws itself when its box resizes.
//
//   const c = chart(host, {
//     x: { min, max, log, label, int, fmt },  y: { min, max, log, label, fmt },
//     series: [{ label, color, type: "line"|"step"|"bars"|"dots"|"area", data: [[x, y], ...], dash, width, group, groups }],
//     marks:  [{ type: "vline"|"hline"|"band"|"label", ... }],
//     height, hover: true | false, legend: true | false, note
//   });
//   c.update({ series: [...] });

import { fmt } from "./format.js?v=312ace1f50c3";

const NS = "http://www.w3.org/2000/svg";
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sup = (n) => String(n).split("").map((c) => SUP[c] ?? c).join("");

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}

function niceStep(span, target) {
  const raw = span / Math.max(1, target);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const r = raw / mag;
  return (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
}

function linTicks(min, max, target, int) {
  let step = niceStep(max - min, target);
  if (int) step = Math.max(1, Math.round(step));
  const out = [];
  const start = Math.ceil(min / step - 1e-9) * step;
  for (let v = start; v <= max + step * 1e-9; v += step) out.push(+v.toPrecision(12));
  return out;
}

function logTicks(min, max, target) {
  const lo = Math.ceil(Math.log10(min) - 1e-9), hi = Math.floor(Math.log10(max) + 1e-9);
  const decades = hi - lo + 1;
  const every = Math.max(1, Math.ceil(decades / target));
  const out = [];
  for (let d = lo; d <= hi; d++) if ((d - lo) % every === 0) out.push(Math.pow(10, d));
  return out;
}

function logLabel(v) {
  const d = Math.round(Math.log10(v));
  if (d >= -2 && d <= 3) return fmt(v);
  return "10" + sup(d);
}

export function chart(host, spec) {
  const root = document.createElement("div");
  root.className = "chart";
  host.appendChild(root);
  const legend = document.createElement("div");
  legend.className = "chart-legend";
  const box = document.createElement("div");
  box.className = "chart-box";
  const tip = document.createElement("div");
  tip.className = "chart-tip";
  tip.hidden = true;
  root.append(legend, box);
  box.appendChild(tip);
  let cur = spec;
  let lastW = 0;

  function draw() {
    const s = cur;
    const W = Math.max(260, Math.round(box.clientWidth || 600));
    lastW = W;
    const H = s.height || 240;
    const narrow = W < 480;
    const m = { l: s.y?.width ?? (narrow ? 42 : 52), r: 14, t: s.y?.label ? 22 : 10, b: s.x?.label ? 42 : 26 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const X = s.x || {}, Y = s.y || {};
    const xlog = !!X.log, ylog = !!Y.log;
    const fx = (v) => (xlog ? Math.log10(v) : v);
    const fy = (v) => (ylog ? Math.log10(v) : v);
    const x0 = fx(X.min), x1 = fx(X.max), y0 = fy(Y.min), y1 = fy(Y.max);
    const sx = (v) => m.l + ((fx(v) - x0) / (x1 - x0 || 1)) * pw;
    const sy = (v) => m.t + ph - ((fy(v) - y0) / (y1 - y0 || 1)) * ph;
    const okY = (v) => Number.isFinite(v) && (!ylog || v > 0);
    const inY = (v) => okY(v) && fy(v) >= y0 - 1e-9 && fy(v) <= y1 + 1e-9;
    const clampY = (py) => Math.max(m.t - 2, Math.min(m.t + ph + 2, py));
    // Lines keep going past the plot edge and the clip path cuts them, so a curve that
    // leaves the axes is seen leaving rather than sliding along the edge. On a log axis
    // a value of 0 is off the bottom.
    const offY = (v) => (ylog && Number.isFinite(v) && v <= 0 ? m.t + ph + H : Math.max(m.t - H, Math.min(m.t + ph + H, sy(v))));

    box.querySelectorAll("svg").forEach((n) => n.remove());
    const svg = el("svg", { width: W, height: H, viewBox: `0 0 ${W} ${H}`, class: "chart-svg", role: "img", "aria-label": s.aria || "" });
    box.insertBefore(svg, tip);
    const clipId = "c" + Math.random().toString(36).slice(2, 9);
    const defs = el("defs", {}, svg);
    const cp = el("clipPath", { id: clipId }, defs);
    el("rect", { x: m.l, y: m.t - 3, width: pw, height: ph + 6 }, cp);

    // grid and axes
    const yt = Y.ticks || (ylog ? logTicks(Y.min, Y.max, narrow ? 4 : 6) : linTicks(Y.min, Y.max, narrow ? 4 : 5, Y.int));
    const xt = X.ticks || (xlog ? logTicks(X.min, X.max, narrow ? 4 : 7) : linTicks(X.min, X.max, narrow ? 4 : 7, X.int));
    const g = el("g", { class: "axes" }, svg);
    for (const v of yt) {
      const py = sy(v);
      if (py < m.t - 0.5 || py > m.t + ph + 0.5) continue;
      el("line", { x1: m.l, x2: m.l + pw, y1: py, y2: py, class: "grid" }, g);
      const t = el("text", { x: m.l - 7, y: py + 4, class: "tick", "text-anchor": "end" }, g);
      t.textContent = Y.fmt ? Y.fmt(v) : ylog ? logLabel(v) : fmt(v);
    }
    el("line", { x1: m.l, x2: m.l + pw, y1: m.t + ph, y2: m.t + ph, class: "baseline" }, g);
    for (const v of xt) {
      const px = sx(v);
      if (px < m.l - 0.5 || px > m.l + pw + 0.5) continue;
      el("line", { x1: px, x2: px, y1: m.t + ph, y2: m.t + ph + 4, class: "baseline" }, g);
      const t = el("text", { x: px, y: m.t + ph + 17, class: "tick", "text-anchor": "middle" }, g);
      t.textContent = X.fmt ? X.fmt(v) : xlog ? logLabel(v) : fmt(v);
    }
    if (X.label) {
      const t = el("text", { x: m.l + pw / 2, y: H - 6, class: "axis-label", "text-anchor": "middle" }, g);
      t.textContent = X.label;
    }
    if (Y.label) {
      const t = el("text", { x: m.l - (narrow ? 38 : 48), y: 12, class: "axis-label" }, g);
      t.textContent = Y.label;
    }

    // bands under the data
    const marks = s.marks || [];
    const plot = el("g", { "clip-path": `url(#${clipId})` }, svg);
    for (const mk of marks) {
      if (mk.type === "band") {
        const a = sx(Math.max(mk.x0, X.min)), b = sx(Math.min(mk.x1, X.max));
        el("rect", { x: Math.min(a, b), y: m.t, width: Math.abs(b - a), height: ph, fill: mk.color || "var(--ink)", opacity: mk.opacity ?? 0.07 }, plot);
      }
      if (mk.type === "hband") {
        const a = sy(mk.y0), b = sy(mk.y1);
        el("rect", { x: m.l, y: Math.min(a, b), width: pw, height: Math.abs(b - a), fill: mk.color || "var(--ink)", opacity: mk.opacity ?? 0.07 }, plot);
      }
    }

    // series
    const series = (s.series || []).filter((se) => se && se.data);
    const xsAll = new Set();
    for (const se of series) {
      const color = se.color || "var(--s1)";
      const pts = se.data.filter((d) => Number.isFinite(d[0]));
      for (const d of pts) xsAll.add(d[0]);
      if (se.type === "bars") {
        // bar width from the data spacing, capped at 24px; grouped bars sit side by side
        let gap = Infinity;
        if (se.step) gap = Math.abs(sx(X.min + se.step) - sx(X.min));
        else for (let i = 1; i < pts.length; i++) gap = Math.min(gap, Math.abs(sx(pts[i][0]) - sx(pts[i - 1][0])));
        if (!Number.isFinite(gap)) gap = pw / 4;
        const groups = se.groups || 1, gi = se.group || 0;
        const slot = gap * 0.84;
        const bw = Math.max(1, Math.min(24, slot / groups - (groups > 1 ? 2 : 0), slot - 2));
        const base = sy(ylog ? Y.min : Math.max(Y.min, 0));
        for (const [x, y] of pts) {
          if (!okY(y)) continue;
          const cx = sx(x) + (gi - (groups - 1) / 2) * (bw + 2);
          const top = clampY(sy(y));
          const h = base - top;
          if (Math.abs(h) < 0.5) continue;
          const r = Math.min(3, bw / 2, Math.abs(h));
          const left = cx - bw / 2, right = cx + bw / 2;
          const d = h > 0
            ? `M${left},${base}V${top + r}Q${left},${top} ${left + r},${top}H${right - r}Q${right},${top} ${right},${top + r}V${base}Z`
            : `M${left},${base}V${top - r}Q${left},${top} ${left + r},${top}H${right - r}Q${right},${top} ${right},${top - r}V${base}Z`;
          el("path", { d, fill: color, opacity: se.opacity ?? 1, class: "bar" }, plot);
        }
        continue;
      }
      if (se.type === "dots") {
        for (const [x, y] of pts) {
          if (!okY(y)) continue;
          el("circle", { cx: sx(x), cy: sy(y), r: se.r || 4, fill: color, stroke: "var(--card)", "stroke-width": 2, opacity: se.opacity ?? 1 }, plot);
        }
        continue;
      }
      // line, step, area
      let d = "", pen = false, prev = null;
      for (const [x, y] of pts) {
        if (!Number.isFinite(y)) { pen = false; prev = null; continue; }
        const px = sx(x), py = offY(y);
        if (!pen) { d += `M${px.toFixed(2)},${py.toFixed(2)}`; pen = true; }
        else if (se.type === "step") d += `H${px.toFixed(2)}V${py.toFixed(2)}`;
        else d += `L${px.toFixed(2)},${py.toFixed(2)}`;
        prev = [px, py];
      }
      if (se.type === "area" && pts.length) {
        const valid = pts.filter((p) => Number.isFinite(p[1]));
        if (valid.length) {
          const base = sy(ylog ? Y.min : Math.max(Y.min, 0));
          const fill = d + `L${sx(valid[valid.length - 1][0])},${base}L${sx(valid[0][0])},${base}Z`;
          el("path", { d: fill, fill: color, opacity: se.fillOpacity ?? 0.12, stroke: "none" }, plot);
        }
      }
      el("path", {
        d, fill: "none", stroke: color, "stroke-width": se.width || 2, "stroke-linejoin": "round", "stroke-linecap": "round",
        "stroke-dasharray": se.dash || null, opacity: se.opacity ?? 1,
      }, plot);
      if (se.end && prev) el("circle", { cx: prev[0], cy: prev[1], r: 4, fill: color, stroke: "var(--card)", "stroke-width": 2 }, plot);
    }

    // reference lines and labels on top
    for (const mk of marks) {
      if (mk.type === "vline" && mk.x >= X.min && mk.x <= X.max) {
        const px = sx(mk.x);
        el("line", { x1: px, x2: px, y1: m.t, y2: m.t + ph, stroke: mk.color || "var(--ink-3)", "stroke-width": mk.width || 1.5, "stroke-dasharray": mk.dash || null }, svg);
        if (mk.label) {
          const right = px > m.l + pw * 0.7;
          const t = el("text", { x: px + (right ? -5 : 5), y: m.t + 11 + (mk.dy || 0), class: "mark-label", "text-anchor": right ? "end" : "start" }, svg);
          t.textContent = mk.label;
        }
      }
      if (mk.type === "hline" && okY(mk.y) && fy(mk.y) >= y0 && fy(mk.y) <= y1) {
        const py = sy(mk.y);
        el("line", { x1: m.l, x2: m.l + pw, y1: py, y2: py, stroke: mk.color || "var(--ink-3)", "stroke-width": mk.width || 1.5, "stroke-dasharray": mk.dash || null }, svg);
        if (mk.label) {
          const t = el("text", { x: m.l + pw - 4, y: py - 5, class: "mark-label", "text-anchor": "end" }, svg);
          t.textContent = mk.label;
        }
      }
      if (mk.type === "label") {
        const t = el("text", { x: sx(mk.x) + (mk.dx || 0), y: sy(mk.y) + (mk.dy || 0), class: "mark-label", "text-anchor": mk.anchor || "start" }, svg);
        t.textContent = mk.text;
      }
      if (mk.type === "point" && okY(mk.y)) {
        el("circle", { cx: sx(mk.x), cy: sy(mk.y), r: mk.r || 5, fill: mk.color || "var(--ink)", stroke: "var(--card)", "stroke-width": 2 }, svg);
      }
    }

    // legend
    const named = series.filter((se) => se.label && !se.nolegend);
    if (s.legend !== false && named.length >= 2) {
      legend.innerHTML = named.map((se) => {
        const key = se.type === "bars" ? `<i class="sw sq" style="background:${se.color}"></i>`
          : se.type === "dots" ? `<i class="sw dot" style="background:${se.color}"></i>`
            : `<i class="sw ln${se.dash ? " dash" : ""}" style="--c:${se.color}"></i>`;
        return `<span>${key}${se.label}</span>`;
      }).join("");
      legend.hidden = false;
    } else {
      legend.hidden = true;
      legend.innerHTML = "";
    }

    // hover crosshair
    if (s.hover === false || !series.length) return;
    const xs = [...xsAll].sort((a, b) => a - b);
    const hover = el("g", { class: "hover", visibility: "hidden" }, svg);
    const vline = el("line", { y1: m.t, y2: m.t + ph, class: "crosshair" }, hover);
    const dots = series.map((se) => el("circle", { r: 4.5, fill: se.color || "var(--s1)", stroke: "var(--card)", "stroke-width": 2 }, hover));
    const hit = el("rect", { x: m.l, y: m.t, width: pw, height: ph, fill: "transparent", class: "hit" }, svg);
    const nearest = (arr, v) => {
      let lo = 0, hi = arr.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (arr[mid] < v) lo = mid; else hi = mid;
      }
      return Math.abs(arr[lo] - v) <= Math.abs(arr[hi] - v) ? arr[lo] : arr[hi];
    };
    const invx = (px) => {
      const f = x0 + ((px - m.l) / pw) * (x1 - x0);
      return xlog ? Math.pow(10, f) : f;
    };
    const move = (ev) => {
      const r = svg.getBoundingClientRect();
      const px = ev.clientX - r.left;
      if (!xs.length) return;
      const xv = nearest(xs, invx(px));
      const cx = sx(xv);
      vline.setAttribute("x1", cx);
      vline.setAttribute("x2", cx);
      const rows = [];
      series.forEach((se, i) => {
        const pt = se.data.find((d) => d[0] === xv);
        if (!pt || !Number.isFinite(pt[1]) || se.nohover) { dots[i].setAttribute("visibility", "hidden"); return; }
        // off-axis values still get a row in the tooltip, just no dot
        dots[i].setAttribute("visibility", se.type === "bars" || !inY(pt[1]) ? "hidden" : "visible");
        dots[i].setAttribute("cx", cx);
        if (inY(pt[1])) dots[i].setAttribute("cy", sy(pt[1]));
        const v = se.fmt ? se.fmt(pt[1]) : Y.tipFmt ? Y.tipFmt(pt[1]) : fmt(pt[1], 3);
        rows.push(`<div><i class="sw ${se.type === "bars" ? "sq" : "dot"}" style="background:${se.color || "var(--s1)"}"></i>${se.label || ""}<b>${v}</b></div>`);
      });
      if (!rows.length) { hover.setAttribute("visibility", "hidden"); tip.hidden = true; return; }
      hover.setAttribute("visibility", "visible");
      const head = X.tipFmt ? X.tipFmt(xv) : `${X.name || X.label || "x"} = ${fmt(xv, 4)}`;
      tip.innerHTML = `<div class="tip-head">${head}</div>${rows.join("")}`;
      tip.hidden = false;
      const tw = tip.offsetWidth;
      const left = cx + 14 + tw > W ? cx - 14 - tw : cx + 14;
      tip.style.left = `${Math.max(0, left)}px`;
      tip.style.top = `${m.t + 4}px`;
    };
    hit.addEventListener("pointermove", move);
    hit.addEventListener("pointerdown", move);
    hit.addEventListener("pointerleave", () => { hover.setAttribute("visibility", "hidden"); tip.hidden = true; });
  }

  const ro = new ResizeObserver(() => {
    if (Math.abs((box.clientWidth || 0) - lastW) > 1) draw();
  });
  ro.observe(box);
  draw();
  if (spec.note) {
    const n = document.createElement("p");
    n.className = "chart-note";
    n.innerHTML = spec.note;
    root.appendChild(n);
  }
  return {
    root,
    update(next) { cur = { ...cur, ...next }; draw(); },
  };
}
