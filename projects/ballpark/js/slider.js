// A one- or two-thumb slider on a transformed (usually log) scale.
//
// The window [lo, hi] is in T-space (see scale.js).  Values handed in and out
// are canonical (metres, years, ...).  The slider can zoom around the
// current selection, grows to fit typed values, and on reveal it widens to
// show the true answer and drops a pin on it.

import { T, Tinv, tickCandidates, snap, clampWindow, kind } from "./scale.js?v=ae8e746f2df6";
import { shortValue, formatValue } from "./format.js?v=ae8e746f2df6";

const el = (tag, cls, parent) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (parent) parent.appendChild(e);
  return e;
};

// What a thumb reports: the exact value the player typed, or, once the thumb
// has been dragged, its position snapped to a round number for the window.
export const thumbValue = (exact, x, code, width) => exact ?? snap(Tinv(x, code), code, width);

export class Slider {
  constructor(root, opts) {
    this.code = opts.code;
    this.range = !!opts.range;
    this.win = { ...opts.window };
    // The widest the slider zooms out to: the unit's standard range, grown
    // only if the player types a value beyond it.
    this.full = { lo: this.win.lo, hi: this.win.hi };
    this.onInput = opts.onInput || (() => {});
    this.onTick = opts.onTick || (() => {});
    this.locked = false;
    this.pin = null;
    this.exact = this.range ? [null, null] : [null]; // typed values, shown and scored as typed

    this.root = el("div", "slider" + (this.range ? " is-range" : ""), root);
    const bar = el("div", "sl-bar", this.root);
    this.wrap = el("div", "sl-wrap", bar);
    this.track = el("div", "sl-track", this.wrap);
    this.band = el("div", "sl-band", this.wrap);
    this.errbar = el("div", "sl-err", this.wrap);
    this.ticks = el("div", "sl-ticks", this.wrap);
    this.pinEl = el("div", "sl-pin", this.wrap);
    this.pinLabel = el("div", "sl-pin-label", this.pinEl);
    this.thumbs = (this.range ? [0, 1] : [0]).map((i) => {
      const t = el("div", "sl-thumb", this.wrap);
      t.tabIndex = 0;
      t.setAttribute("role", "slider");
      t.setAttribute("aria-label", this.range ? (i ? "High end of your range" : "Low end of your range") : "Your guess");
      el("div", "sl-bubble", t);
      t.addEventListener("keydown", (e) => this.key(e, i));
      return t;
    });
    const zoom = el("div", "sl-zoom", bar);
    this.zoomOut = el("button", "sl-zbtn", zoom);
    this.zoomOut.type = "button";
    this.zoomOut.innerHTML = "&minus;";
    this.zoomOut.title = "Zoom out";
    this.zoomOut.setAttribute("aria-label", "Zoom the slider out");
    this.zoomIn = el("button", "sl-zbtn", zoom);
    this.zoomIn.type = "button";
    this.zoomIn.textContent = "+";
    this.zoomIn.title = "Zoom in";
    this.zoomIn.setAttribute("aria-label", "Zoom the slider in");
    this.zoomIn.addEventListener("click", () => this.zoom(0.5));
    this.zoomOut.addEventListener("click", () => this.zoom(2));

    // Start with the thumb(s) around the middle of the window.
    const w = this.win.hi - this.win.lo;
    this.x = this.range
      ? [this.win.lo + 0.38 * w, this.win.lo + 0.62 * w]
      : [this.win.lo + 0.5 * w];
    this.x = this.x.map((x) => T(snap(Tinv(x, this.code), this.code, w), this.code));

    this.wrap.addEventListener("pointerdown", (e) => this.down(e));
    this.wrap.addEventListener("wheel", (e) => {
      if (this.locked) return;
      e.preventDefault();
      this.zoom(e.deltaY > 0 ? 1.25 : 0.8, this.posToX(e.clientX));
    }, { passive: false });
    this.resizeObs = new ResizeObserver(() => this.render());
    this.resizeObs.observe(this.wrap);
    this.render();
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    cancelAnimationFrame(this.edgeRaf);
    this.resizeObs.disconnect();
    this.root.remove();
  }

  get values() {
    return this.x.map((x, i) => thumbValue(this.exact[i], x, this.code, this.win.hi - this.win.lo));
  }

  // Set a thumb from a typed (canonical) value, growing the window if needed.
  setValue(i, v, animate = true) {
    const x = T(v, this.code);
    this.x[i] = x;
    this.exact[i] = v;
    if (this.range && this.x[0] > this.x[1]) { this.x.reverse(); this.exact.reverse(); }
    const pad = 0.08 * (this.win.hi - this.win.lo);
    if (x < this.win.lo + pad / 2 || x > this.win.hi - pad / 2) {
      const lo = Math.min(this.win.lo, x - pad), hi = Math.max(this.win.hi, x + pad);
      const target = clampWindow({ ...this.win, lo, hi }, this.code);
      this.full = { lo: Math.min(this.full.lo, target.lo), hi: Math.max(this.full.hi, target.hi) };
      this.animateTo(target, animate);
    } else {
      this.render();
    }
  }

  posToX(clientX) {
    const r = this.wrap.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    return this.win.lo + f * (this.win.hi - this.win.lo);
  }

  xToPct(x) {
    return ((x - this.win.lo) / (this.win.hi - this.win.lo)) * 100;
  }

  down(e) {
    if (this.locked || e.button > 0) return;
    if (e.target.closest(".sl-zoom")) return;
    e.preventDefault();
    const x = this.posToX(e.clientX);
    let i = 0;
    if (this.range) {
      const onThumb = this.thumbs.findIndex((t) => t === e.target || t.contains(e.target));
      i = onThumb >= 0 ? onThumb : Math.abs(x - this.x[0]) <= Math.abs(x - this.x[1]) ? 0 : 1;
    }
    this.drag = i;
    this.pointerX = e.clientX;
    this.thumbs[i].focus({ preventScroll: true });
    this.root.classList.add("dragging");
    this.moveTo(i, x);
    this.edgeScroll();
    const move = (ev) => {
      this.pointerX = ev.clientX;
      this.moveTo(this.drag, this.posToX(ev.clientX));
      this.edgeScroll();
    };
    const up = () => {
      cancelAnimationFrame(this.edgeRaf);
      this.edgeRaf = null;
      this.root.classList.remove("dragging");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      this.drag = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  }

  // While a thumb is held in the outer few percent of a zoomed-in track, the
  // view scrolls that way (faster the closer to the end), so values just off
  // screen can be reached without zooming out.
  edgeScroll() {
    if (this.edgeRaf) return;
    const step = () => {
      this.edgeRaf = null;
      if (this.drag == null || this.locked) return;
      const r = this.wrap.getBoundingClientRect();
      const f = (this.pointerX - r.left) / r.width;
      const w = this.win.hi - this.win.lo;
      const speed = (depth) => w * 0.006 * (1 + Math.min(3, depth * 60));
      let shift = 0;
      if (f > 0.96 && this.win.hi < this.full.hi) shift = Math.min(speed(f - 0.96), this.full.hi - this.win.hi);
      else if (f < 0.04 && this.win.lo > this.full.lo) shift = -Math.min(speed(0.04 - f), this.win.lo - this.full.lo);
      if (!shift) return;
      this.win = { ...this.win, lo: this.win.lo + shift, hi: this.win.hi + shift };
      this.moveTo(this.drag, this.posToX(this.pointerX));
      this.edgeRaf = requestAnimationFrame(step);
    };
    this.edgeRaf = requestAnimationFrame(step);
  }

  moveTo(i, x) {
    this.exact[i] = null; // dragging returns to snapped values
    const w = this.win.hi - this.win.lo;
    x = Math.min(this.win.hi, Math.max(this.win.lo, x));
    const v = snap(Tinv(x, this.code), this.code, w);
    const nx = T(v, this.code);
    if (this.range) {
      const other = this.x[1 - i];
      if ((i === 0 && nx > other) || (i === 1 && nx < other)) {
        // Thumbs pass each other: swap roles so dragging stays smooth.
        this.x[i] = other;
        this.x[1 - i] = nx;
        this.exact[i] = this.exact[1 - i];
        this.exact[1 - i] = null;
        this.drag = 1 - i;
        this.thumbs[1 - i].focus({ preventScroll: true });
        this.emit(1 - i);
        return;
      }
    }
    const notch = Math.floor(((nx - this.win.lo) / w) * 60);
    const old = Math.floor(((this.x[i] - this.win.lo) / w) * 60);
    this.x[i] = nx;
    if (notch !== old) this.onTick((nx - this.win.lo) / w);
    this.emit(i);
  }

  emit(i) {
    this.render();
    this.onInput(this.values, i);
  }

  key(e, i) {
    if (this.locked) return;
    const w = this.win.hi - this.win.lo;
    const k = kind(this.code);
    let dx = 0;
    const small = k === "year" ? null : w / 200;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") dx = e.shiftKey ? w / 20 : small;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") dx = e.shiftKey ? -w / 20 : small && -small;
    else if (e.key === "PageUp") dx = w / 10;
    else if (e.key === "PageDown") dx = -w / 10;
    else return;
    e.preventDefault();
    if (dx === null || (k === "year" && !e.shiftKey)) {
      // Years move one at a time with the arrows.
      const v = Math.round(Tinv(this.x[i], this.code)) + (e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : -1);
      this.moveTo(i, T(v, this.code));
      this.onTick(this.xToPct(this.x[i]) / 100);
      return;
    }
    this.moveTo(i, this.x[i] + dx);
    this.onTick(this.xToPct(this.x[i]) / 100);
  }

  // How far in a zoom may go: a single thumb down to a sliver of the scale;
  // a range only until both of its ends fill most of the track.
  minWidth() {
    if (!this.range) return 0.02;
    return Math.max(0.02, (Math.max(...this.x) - Math.min(...this.x)) / 0.8);
  }

  // The +/- buttons scale the view about its centre, so both ends move by the
  // same amount; if zooming in would push a thumb off the track, the view
  // centres on the guess instead (after which zooming is even about it).
  // The wheel zooms about the cursor.
  zoom(factor, around) {
    if (this.locked) return;
    const w = this.win.hi - this.win.lo;
    const fullW = this.full.hi - this.full.lo;
    const nw = Math.min(fullW, Math.max(this.minWidth(), w * factor));
    if (Math.abs(nw - w) < w * 0.02) return;
    const a = Math.min(...this.x), b = Math.max(...this.x);
    const c = around ?? (this.win.lo + this.win.hi) / 2;
    let lo = c - ((c - this.win.lo) / w) * nw, hi = lo + nw;
    const m = nw * (around === undefined && !this.range ? 0.1 : 0.05);
    if (a < lo + m || b > hi - m) {
      if (around === undefined) {
        lo = (a + b) / 2 - nw / 2;
        hi = lo + nw;
      } else if (nw > b - a + 2 * m) {
        if (a < lo + m) { lo = a - m; hi = lo + nw; }
        if (b > hi - m) { hi = b + m; lo = hi - nw; }
      }
    }
    // Stay inside the full scale (an end already there stays put).
    if (lo < this.full.lo) { lo = this.full.lo; hi = lo + nw; }
    if (hi > this.full.hi) { hi = this.full.hi; lo = hi - nw; }
    this.animateTo({ lo, hi }, true);
  }

  updateZoomButtons() {
    const w = this.win.hi - this.win.lo;
    const canIn = !this.locked && w > this.minWidth() * 1.02;
    const canOut = !this.locked && w < (this.full.hi - this.full.lo) * 0.98;
    this.zoomIn.disabled = !canIn;
    this.zoomOut.disabled = !canOut;
    this.zoomIn.title = canIn || !this.range || this.locked ? "Zoom in" : "Bring the ends closer to zoom in further";
  }

  animateTo(target, animate = true) {
    cancelAnimationFrame(this.raf);
    const from = { ...this.win };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!animate || reduce) {
      this.win = { ...this.win, ...target };
      this.render();
      return Promise.resolve();
    }
    const t0 = performance.now(), dur = 520;
    return new Promise((resolve) => {
      const step = (now) => {
        const t = Math.min(1, (now - t0) / dur);
        const ease = 1 - Math.pow(1 - t, 3);
        this.win = { ...this.win, lo: from.lo + (target.lo - from.lo) * ease, hi: from.hi + (target.hi - from.hi) * ease };
        this.render();
        if (t < 1) this.raf = requestAnimationFrame(step);
        else resolve();
      };
      this.raf = requestAnimationFrame(step);
    });
  }

  lock() {
    this.locked = true;
    this.root.classList.add("locked");
    this.thumbs.forEach((t) => t.setAttribute("tabindex", "-1"));
  }

  // Widen the window to include the answer, then drop a pin on it.
  async reveal(answer, cls) {
    this.lock();
    const xa = T(answer, this.code);
    const xs = [...this.x, xa];
    const a = Math.min(...xs), b = Math.max(...xs);
    const span = Math.max(b - a, 0.02);
    let lo = this.win.lo, hi = this.win.hi;
    if (a < lo + 0.06 * (hi - lo) || b > hi - 0.06 * (hi - lo)) {
      lo = Math.min(lo, a - 0.12 * span - 0.02);
      hi = Math.max(hi, b + 0.12 * span + 0.02);
    }
    await this.animateTo(clampWindow({ ...this.win, lo, hi }, this.code), true);
    this.pin = { x: xa, label: formatValue(answer, this.code) };
    this.root.classList.add("revealed", cls);
    this.render();
  }

  render() {
    const w = this.wrap.clientWidth || 600;
    const raw = this.x.map((x) => this.xToPct(x));
    const pct = raw.map((p) => Math.min(100, Math.max(0, p)));
    this.thumbs.forEach((t, i) => {
      t.style.left = pct[i] + "%";
      t.classList.toggle("off", raw[i] < -0.5 || raw[i] > 100.5);
      const v = this.values[i];
      t.firstChild.textContent = shortValue(v, this.code);
      t.setAttribute("aria-valuetext", formatValue(v, this.code));
      t.setAttribute("aria-valuenow", String(v));
    });
    if (this.range) {
      this.band.style.left = pct[0] + "%";
      this.band.style.width = Math.max(0, pct[1] - pct[0]) + "%";
    } else {
      this.band.style.left = "0%";
      this.band.style.width = pct[0] + "%";
    }
    if (this.pin) {
      const p = this.xToPct(this.pin.x);
      this.pinEl.style.left = p + "%";
      this.pinLabel.textContent = this.pin.label;
      this.pinEl.classList.add("show");
      // Keep the pin's label inside the card near the ends.
      this.pinLabel.style.transform = `translateX(${p < 12 ? -10 : p > 88 ? -90 : -50}%)`;
      if (!this.range) {
        const a = Math.min(p, pct[0]), b = Math.max(p, pct[0]);
        this.errbar.style.left = a + "%";
        this.errbar.style.width = b - a + "%";
      }
    }
    this.renderTicks(w);
    this.updateZoomButtons();
  }

  renderTicks(widthPx) {
    const { lo, hi } = this.win;
    const raw = tickCandidates(lo, hi, this.code);
    const cands = raw.map((c) => ({ ...c, p: this.xToPct(T(c.v, this.code)) }))
      .filter((c) => c.p >= -0.5 && c.p <= 100.5);
    cands.sort((a, b) => a.pri - b.pri || a.p - b.p);
    // Each label needs room for its own text ("3000 BC" is wider than "10k"),
    // and labels at the ends are aligned to the edge rather than centered.
    cands.forEach((c) => {
      c.text = shortValue(c.v, this.code);
      const w = c.text.length * 6.6, x = (c.p / 100) * widthPx;
      c.x0 = c.p < 4 ? x : c.p > 96 ? x - w : x - w / 2;
      c.x1 = c.x0 + w;
    });
    const clear = (a, b) => a.x1 + 12 <= b.x0 || b.x1 + 12 <= a.x0;
    // Most important ticks first (1, 1k, 1M ... or whole centuries); within
    // each level, keep adding the one farthest from the labels so far, so the
    // labels spread evenly along the track.
    const maxLabels = Math.max(3, Math.floor(widthPx / 70));
    const labels = [];
    const levels = [...new Set(cands.map((c) => c.pri))].sort((a, b) => a - b);
    for (const pri of levels) {
      const pool = cands.filter((c) => c.pri === pri);
      while (labels.length < maxLabels) {
        let best = null, bestD = -1;
        for (const c of pool) {
          if (labels.includes(c) || !labels.every((l) => clear(l, c))) continue;
          const d = labels.length ? Math.min(...labels.map((l) => Math.abs(l.p - c.p))) : 1e9 - c.p;
          if (d > bestD) { best = c; bestD = d; }
        }
        if (!best) break;
        labels.push(best);
      }
      // Evenly stepped decades (or round steps, when zoomed far in) read best
      // alone once there are enough of them.
      if ((raw.evenDecades || raw.linear) && labels.length >= 4) break;
    }
    const minorGap = (9 / widthPx) * 100;
    const minors = [];
    for (const c of cands) {
      if (labels.includes(c)) continue;
      if (minors.every((l) => Math.abs(l.p - c.p) >= minorGap) && labels.every((l) => Math.abs(l.p - c.p) >= minorGap)) minors.push(c);
    }
    let html = "";
    for (const m of minors) html += `<span class="tk minor" style="left:${m.p}%"></span>`;
    for (const l of labels) {
      const edge = l.p < 4 ? " edge-l" : l.p > 96 ? " edge-r" : "";
      html += `<span class="tk" style="left:${l.p}%"></span><span class="tl${edge}" style="left:${l.p}%">${l.text}</span>`;
    }
    this.ticks.innerHTML = html;
  }
}
