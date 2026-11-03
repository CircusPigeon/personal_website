// Small graphs with layouts, their Laplacians, and an SVG drawing that can be recoloured.

import { symEigen } from "../num.js?v=4d2ba9affb8a";

const NS = "http://www.w3.org/2000/svg";

function make(name, n, edges, pos) {
  const adj = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
  return { name, n, edges, adj, pos, deg: adj.map((a) => a.length), m: edges.length };
}
const circle = (n, r = 0.42, phase = -Math.PI / 2) => Array.from({ length: n }, (_, i) => [0.5 + r * Math.cos(phase + (2 * Math.PI * i) / n), 0.5 + r * Math.sin(phase + (2 * Math.PI * i) / n)]);

export const GRAPHS = {
  path(n = 12) {
    const e = [];
    for (let i = 0; i + 1 < n; i++) e.push([i, i + 1]);
    return make(`path P${n}`, n, e, Array.from({ length: n }, (_, i) => [0.05 + (0.9 * i) / (n - 1), 0.5]));
  },
  cycle(n = 12) {
    const e = [];
    for (let i = 0; i < n; i++) e.push([i, (i + 1) % n]);
    return make(`cycle C${n}`, n, e, circle(n));
  },
  complete(n = 8) {
    const e = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) e.push([i, j]);
    return make(`complete K${n}`, n, e, circle(n));
  },
  star(n = 9) {
    const e = [];
    for (let i = 1; i < n; i++) e.push([0, i]);
    return make(`star with ${n - 1} leaves`, n, e, [[0.5, 0.5], ...circle(n - 1)]);
  },
  grid(r = 5, c = 7) {
    const e = [], pos = [];
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) {
      const v = i * c + j;
      pos.push([0.08 + (0.84 * j) / (c - 1), 0.1 + (0.8 * i) / (r - 1)]);
      if (j + 1 < c) e.push([v, v + 1]);
      if (i + 1 < r) e.push([v, v + c]);
    }
    return make(`${r}×${c} grid`, r * c, e, pos);
  },
  hypercube(d = 4) {
    const n = 1 << d, e = [];
    for (let v = 0; v < n; v++) for (let b = 0; b < d; b++) if (!(v & (1 << b))) e.push([v, v | (1 << b)]);
    // project with one direction per coordinate
    const dirs = Array.from({ length: d }, (_, b) => [Math.cos((Math.PI * b) / d + 0.3), Math.sin((Math.PI * b) / d + 0.3)]);
    let pos = Array.from({ length: n }, (_, v) => {
      let x = 0, y = 0;
      for (let b = 0; b < d; b++) if (v & (1 << b)) { x += dirs[b][0]; y += dirs[b][1]; }
      return [x, y];
    });
    pos = normalize(pos);
    return make(`hypercube Q${d}`, n, e, pos);
  },
  barbell(k = 6) {
    const e = [];
    for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) { e.push([i, j]); e.push([k + i, k + j]); }
    e.push([0, k]);
    const left = circle(k, 0.2, 0).map(([x, y]) => [x - 0.27, y]);
    const right = circle(k, 0.2, Math.PI).map(([x, y]) => [x + 0.27, y]);
    return make(`two K${k} joined by an edge`, 2 * k, e, [...left, ...right]);
  },
  lollipop(k = 7, l = 7) {
    const e = [];
    for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) e.push([i, j]);
    for (let i = 0; i < l; i++) e.push([i === 0 ? 0 : k + i - 1, k + i]);
    const head = circle(k, 0.17, 0).map(([x, y]) => [x - 0.28, y]);
    const stick = Array.from({ length: l }, (_, i) => [0.39 + (0.56 * (i + 1)) / l, 0.5]);
    return make(`lollipop: K${k} + path of ${l}`, k + l, e, [...head, ...stick]);
  },
  petersen() {
    const e = [];
    for (let i = 0; i < 5; i++) { e.push([i, (i + 1) % 5]); e.push([i, i + 5]); e.push([5 + i, 5 + ((i + 2) % 5)]); }
    return make("Petersen graph", 10, e, [...circle(5, 0.42), ...circle(5, 0.2)]);
  },
  clusters(k = 8, bridges = 2, seed = 3) {
    let s = seed;
    const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    const e = [];
    for (let c = 0; c < 2; c++) for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) if (rnd() < 0.55) e.push([c * k + i, c * k + j]);
    for (let b = 0; b < bridges; b++) e.push([Math.floor(rnd() * k), k + Math.floor(rnd() * k)]);
    const left = circle(k, 0.19, 0).map(([x, y]) => [x - 0.24, y]);
    const right = circle(k, 0.19, Math.PI).map(([x, y]) => [x + 0.24, y]);
    return make(`two random clusters, ${bridges} bridge${bridges > 1 ? "s" : ""}`, 2 * k, e, [...left, ...right]);
  },
  tree(depth = 4) {
    const n = (1 << (depth + 1)) - 1, e = [], pos = [];
    for (let v = 0; v < n; v++) {
      const d = Math.floor(Math.log2(v + 1)), idx = v + 1 - (1 << d);
      pos.push([(idx + 0.5) / (1 << d), 0.08 + (0.84 * d) / depth]);
      if (v > 0) e.push([Math.floor((v - 1) / 2), v]);
    }
    return make(`binary tree of depth ${depth}`, n, e, pos);
  },
};

function normalize(pos) {
  const xs = pos.map((p) => p[0]), ys = pos.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const s = 0.86 / Math.max(x1 - x0, y1 - y0, 1e-9);
  return pos.map(([x, y]) => [0.5 + (x - (x0 + x1) / 2) * s, 0.5 + (y - (y0 + y1) / 2) * s]);
}

export function laplacian(G, normalized = false) {
  const L = Array.from({ length: G.n }, () => new Array(G.n).fill(0));
  for (const [u, v] of G.edges) {
    const w = normalized ? 1 / Math.sqrt(G.deg[u] * G.deg[v]) : 1;
    L[u][v] -= w; L[v][u] -= w;
  }
  for (let i = 0; i < G.n; i++) L[i][i] = normalized ? (G.deg[i] ? 1 : 0) : G.deg[i];
  return L;
}

export function spectrum(G, normalized = false) {
  return symEigen(laplacian(G, normalized));
}

// conductance of the best sweep cut along vector x (sorted), using volumes
export function sweep(G, x) {
  const order = x.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const inS = new Uint8Array(G.n);
  const vol = G.deg.reduce((a, b) => a + b, 0);
  let cut = 0, volS = 0, best = Infinity, bestK = 1;
  for (let k = 0; k < G.n - 1; k++) {
    const v = order[k];
    inS[v] = 1;
    volS += G.deg[v];
    for (const w of G.adj[v]) cut += inS[w] ? -1 : 1;
    const phi = cut / Math.min(volS, vol - volS);
    if (phi < best) { best = phi; bestK = k + 1; }
  }
  const S = new Set(order.slice(0, bestK));
  return { phi: best, S };
}

// Draw G into host; returns { svg, color(fn), mark(i), setWalker(i) }.
export function drawGraph(host, G, opts = {}) {
  const W = opts.width || 520, H = opts.height || 300;
  const pad = 18;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("class", "pic");
  svg.style.maxHeight = `${H}px`;
  const P = (i) => [pad + G.pos[i][0] * (W - 2 * pad), pad + G.pos[i][1] * (H - 2 * pad)];
  const r = opts.r || Math.max(4, Math.min(9, 150 / Math.sqrt(G.n * 6)));
  let html = "";
  G.edges.forEach(([u, v], k) => {
    const [x1, y1] = P(u), [x2, y2] = P(v);
    html += `<line class="edge" data-e="${k}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  });
  for (let i = 0; i < G.n; i++) {
    const [x, y] = P(i);
    html += `<circle class="node" data-v="${i}" cx="${x}" cy="${y}" r="${r}"/>`;
    if (opts.labels) html += `<text x="${x}" y="${y + 4}" text-anchor="middle" style="font-size:${r * 1.1}px;pointer-events:none">${opts.labels(i)}</text>`;
  }
  html += `<circle class="walker" r="${r + 3}" cx="-50" cy="-50"/>`;
  svg.innerHTML = html;
  host.appendChild(svg);
  const nodes = [...svg.querySelectorAll("circle.node")];
  const walker = svg.querySelector("circle.walker");
  return {
    svg,
    color(fn) { nodes.forEach((c, i) => { const col = fn(i); c.style.fill = col || ""; }); },
    setWalker(i) { if (i == null) { walker.setAttribute("cx", -50); return; } const [x, y] = P(i); walker.setAttribute("cx", x); walker.setAttribute("cy", y); },
    edgeStyle(fn) { svg.querySelectorAll("line.edge").forEach((l, k) => { const s = fn(G.edges[k], k); l.classList.toggle("hot", !!s); }); },
  };
}

// Diverging colour for a value in [-1, 1]: negative red, positive blue, zero grey.
export function diverging(t) {
  const a = Math.max(-1, Math.min(1, t));
  const pct = Math.round(Math.abs(a) * 100);
  return `color-mix(in srgb, ${a < 0 ? "var(--neg)" : "var(--pos)"} ${pct}%, var(--chart-axis))`;
}
