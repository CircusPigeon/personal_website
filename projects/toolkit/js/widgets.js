// Controls for playgrounds: sliders, selects, segmented buttons, buttons, and stat readouts.

import { fmt } from "./format.js?v=b064fa0ac4af";

const h = (html) => {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};

// defs: [{ id, type: "range"|"select"|"seg"|"button"|"toggle", label, min, max, step, value, log, fmt, options, onClick }]
export function controls(host, defs, onChange = () => {}) {
  const wrap = h('<div class="controls"></div>');
  host.appendChild(wrap);
  const values = {};
  const setters = {};
  for (const d of defs) {
    if (d.type === "button") {
      const b = h(`<button type="button" class="btn small ${d.primary ? "primary" : "ghost"}">${d.label}</button>`);
      b.addEventListener("click", () => d.onClick && d.onClick(values));
      wrap.appendChild(b);
      setters[d.id] = (label) => { b.textContent = label; };
      continue;
    }
    if (d.type === "range") {
      const show = d.fmt || ((v) => fmt(v, 3));
      const toPos = (v) => (d.log ? (Math.log(v / d.min) / Math.log(d.max / d.min)) * 1000 : v);
      const fromPos = (p) => {
        if (!d.log) return +p;
        let v = d.min * Math.pow(d.max / d.min, p / 1000);
        if (d.int) v = Math.round(v);
        return +v.toPrecision(4);
      };
      const lab = h(`<label class="ctl"><span class="ctl-name">${d.label}</span>
        <input type="range" min="${d.log ? 0 : d.min}" max="${d.log ? 1000 : d.max}" step="${d.log ? 1 : d.step || 1}" value="${toPos(d.value)}">
        <output></output></label>`);
      const input = lab.querySelector("input"), out = lab.querySelector("output");
      values[d.id] = d.value;
      out.textContent = show(d.value);
      input.addEventListener("input", () => {
        values[d.id] = fromPos(input.value);
        out.textContent = show(values[d.id]);
        onChange(values, d.id);
      });
      setters[d.id] = (v) => { values[d.id] = v; input.value = toPos(v); out.textContent = show(v); };
      wrap.appendChild(lab);
      continue;
    }
    if (d.type === "select") {
      const lab = h(`<label class="ctl"><span class="ctl-name">${d.label}</span><select>${d.options
        .map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></label>`);
      const sel = lab.querySelector("select");
      sel.value = d.value;
      values[d.id] = d.value;
      sel.addEventListener("change", () => { values[d.id] = sel.value; onChange(values, d.id); });
      setters[d.id] = (v) => { values[d.id] = v; sel.value = v; };
      wrap.appendChild(lab);
      continue;
    }
    if (d.type === "seg") {
      const seg = h(`<div class="ctl seg-ctl" role="group" aria-label="${d.label || ""}">${d.label ? `<span class="ctl-name">${d.label}</span>` : ""}<div class="segs">${d.options
        .map(([v, t]) => `<button type="button" data-v="${v}">${t}</button>`).join("")}</div></div>`);
      const paint = () => seg.querySelectorAll("button").forEach((b) => {
        const on = b.dataset.v === String(values[d.id]);
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on);
      });
      values[d.id] = d.value;
      seg.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
        const opt = d.options.find(([v]) => String(v) === b.dataset.v);
        values[d.id] = opt[0];
        paint();
        onChange(values, d.id);
      }));
      paint();
      setters[d.id] = (v) => { values[d.id] = v; paint(); };
      wrap.appendChild(seg);
      continue;
    }
    if (d.type === "toggle") {
      const lab = h(`<label class="ctl toggle-ctl"><input type="checkbox" ${d.value ? "checked" : ""}><span class="switch"></span><span>${d.label}</span></label>`);
      const cb = lab.querySelector("input");
      values[d.id] = !!d.value;
      cb.addEventListener("change", () => { values[d.id] = cb.checked; onChange(values, d.id); });
      setters[d.id] = (v) => { values[d.id] = !!v; cb.checked = !!v; };
      wrap.appendChild(lab);
    }
  }
  return {
    el: wrap,
    values,
    set(id, v) { setters[id] && setters[id](v); },
  };
}

// items: [{ id, label }] -> update({ id: html })
export function stats(host, items) {
  const wrap = h(`<div class="stats">${items.map((it) => `<div class="stat" data-id="${it.id}"><span class="stat-label">${it.label}</span><span class="stat-value">–</span>${it.sub ? `<span class="stat-sub"></span>` : ""}</div>`).join("")}</div>`);
  host.appendChild(wrap);
  return {
    el: wrap,
    update(vals) {
      for (const [id, v] of Object.entries(vals)) {
        const cell = wrap.querySelector(`[data-id="${id}"]`);
        if (!cell) continue;
        if (v && typeof v === "object") {
          cell.querySelector(".stat-value").innerHTML = v.value;
          const sub = cell.querySelector(".stat-sub");
          if (sub) sub.innerHTML = v.sub || "";
        } else cell.querySelector(".stat-value").innerHTML = v;
      }
    },
  };
}

export function div(host, cls, html = "") {
  const d = document.createElement("div");
  if (cls) d.className = cls;
  d.innerHTML = html;
  host.appendChild(d);
  return d;
}

// Run fn every frame while the element is on the page; returns a stop function.
export function animate(elm, fn) {
  let id = 0, stopped = false;
  const loop = (t) => {
    if (stopped) return;
    if (!elm.isConnected) { stopped = true; return; }
    if (fn(t) === false) { stopped = true; return; }
    id = requestAnimationFrame(loop);
  };
  id = requestAnimationFrame(loop);
  return () => { stopped = true; cancelAnimationFrame(id); };
}
