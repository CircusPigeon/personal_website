import { fmtTex as N, fmt } from "../format.js?v=e758dfa0b900";
import { controls, stats, div } from "../widgets.js?v=e758dfa0b900";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

// Networks for the playground. Edge order matters, since it decides which shortest path is found first.
const NETS = {
  reverse: {
    pos: { s: [30, 115], a: [150, 55], c: [150, 185], b: [270, 125], d: [270, 25], t: [380, 85] },
    edges: [["s", "a", 1], ["s", "c", 1], ["a", "b", 1], ["a", "d", 1], ["c", "b", 1], ["b", "t", 1], ["d", "t", 1]],
  },
  diamond: {
    pos: { s: [40, 105], a: [205, 30], b: [205, 180], t: [370, 105] },
    edges: [["s", "a", 3], ["s", "b", 2], ["a", "b", 1], ["a", "t", 2], ["b", "t", 3]],
  },
  bigger: {
    pos: { s: [30, 105], a: [130, 30], b: [130, 105], c: [130, 180], d: [265, 30], e: [265, 105], f: [265, 180], t: [380, 105] },
    edges: [["s", "a", 4], ["s", "b", 5], ["s", "c", 3], ["a", "b", 2], ["a", "d", 3], ["b", "d", 2], ["b", "e", 2], ["c", "e", 1], ["c", "f", 2], ["e", "f", 1], ["d", "t", 5], ["e", "t", 4], ["f", "t", 3]],
  },
};

// A shortest path in the residual graph, or the set of vertices reachable from s if t isn't.
function residualPath(net, flow) {
  const prev = { s: null };
  const q = ["s"];
  while (q.length && !("t" in prev)) {
    const u = q.shift();
    net.edges.forEach(([a, b, c], k) => {
      if (a === u && flow[k] < c && !(b in prev)) { prev[b] = [k, 1, u]; q.push(b); }
      if (b === u && flow[k] > 0 && !(a in prev)) { prev[a] = [k, -1, u]; q.push(a); }
    });
  }
  if (!("t" in prev)) return { reach: new Set(Object.keys(prev)) };
  const path = [];
  for (let v = "t"; v !== "s"; v = prev[v][2]) path.unshift({ k: prev[v][0], dir: prev[v][1], from: prev[v][2], to: v });
  return { path };
}

function drawNet(host, net) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 410 215");
  svg.setAttribute("class", "pic");
  svg.style.maxWidth = "520px";
  let h = '<defs><marker id="flow-arr" markerUnits="userSpaceOnUse" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--ink-3)"/></marker></defs>';
  net.edges.forEach(([u, v], k) => {
    const [x1, y1] = net.pos[u], [x2, y2] = net.pos[v];
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    h += `<line class="edge" data-k="${k}" x1="${x1 + (dx * 16) / L}" y1="${y1 + (dy * 16) / L}" x2="${x2 - (dx * 18) / L}" y2="${y2 - (dy * 18) / L}" marker-end="url(#flow-arr)"/>`;
    const lx = (x1 + x2) / 2 + (dy / L) * 11, ly = (y1 + y2) / 2 - (dx / L) * 11 + 4;
    h += `<text class="ink" data-l="${k}" x="${lx}" y="${ly}" text-anchor="middle" style="font-weight:600"></text>`;
  });
  for (const [name, [x, y]] of Object.entries(net.pos)) {
    h += `<circle class="node" data-n="${name}" cx="${x}" cy="${y}" r="15"/><text class="ink" x="${x}" y="${y + 4}" text-anchor="middle">${name}</text>`;
  }
  svg.innerHTML = h;
  host.appendChild(svg);
  return svg;
}

// The diamond network drawn for a problem, with capacities from the parameters.
function diamondFigure(el, caps) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 360 170");
  svg.setAttribute("class", "pic");
  svg.style.maxWidth = "380px";
  const pos = { s: [40, 85], a: [180, 30], b: [180, 140], t: [320, 85] };
  const edges = [["s", "a", caps.sa], ["s", "b", caps.sb], ["a", "b", caps.ab], ["a", "t", caps.at], ["b", "t", caps.bt]];
  let h = '<defs><marker id="arr-flows" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--ink-3)"/></marker></defs>';
  for (const [u, v, c] of edges) {
    const [x1, y1] = pos[u], [x2, y2] = pos[v];
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
    h += `<line x1="${x1 + (dx * 16) / L}" y1="${y1 + (dy * 16) / L}" x2="${x2 - (dx * 18) / L}" y2="${y2 - (dy * 18) / L}" class="edge" marker-end="url(#arr-flows)"/>`;
    h += `<text x="${(x1 + x2) / 2 + (u === "a" && v === "b" ? 10 : 0)}" y="${(y1 + y2) / 2 - 6}" text-anchor="middle" class="ink" style="font-weight:700">${c}</text>`;
  }
  for (const [k, [x, y]] of Object.entries(pos)) h += `<circle cx="${x}" cy="${y}" r="15" class="node"/><text x="${x}" y="${y + 4}" text-anchor="middle" class="ink">${k}</text>`;
  svg.innerHTML = h;
  el.appendChild(svg);
}

const diamondCuts = (p) => [
  { S: "\\{s\\}", v: p.sa + p.sb },
  { S: "\\{s, a\\}", v: p.sb + p.ab + p.at },
  { S: "\\{s, b\\}", v: p.sa + p.bt },
  { S: "\\{s, a, b\\}", v: p.at + p.bt },
];

// Maximum bipartite matching on a 0/1 matrix, and the cover König's theorem builds from it.
function konig(M) {
  const n = M.length, m = M[0].length;
  const colTo = new Array(m).fill(-1), rowTo = new Array(n).fill(-1);
  const tryRow = (i, seen) => {
    for (let j = 0; j < m; j++) if (M[i][j] && !seen[j]) {
      seen[j] = true;
      if (colTo[j] < 0 || tryRow(colTo[j], seen)) { colTo[j] = i; rowTo[i] = j; return true; }
    }
    return false;
  };
  let size = 0;
  for (let i = 0; i < n; i++) if (tryRow(i, new Array(m).fill(false))) size++;
  const zr = new Array(n).fill(false), zc = new Array(m).fill(false);
  const visit = (i) => { zr[i] = true; for (let j = 0; j < m; j++) if (M[i][j] && !zc[j]) { zc[j] = true; if (colTo[j] >= 0 && !zr[colTo[j]]) visit(colTo[j]); } };
  for (let i = 0; i < n; i++) if (rowTo[i] < 0) visit(i);
  return {
    size,
    pairs: rowTo.map((j, i) => [i + 1, j + 1]).filter(([, j]) => j > 0),
    rows: zr.map((z, i) => (z ? 0 : i + 1)).filter(Boolean),
    cols: zc.map((z, j) => (z ? j + 1 : 0)).filter(Boolean),
  };
}

const list = (xs) => (xs.length === 1 ? `${xs[0]}` : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

export default {
  id: "flows",
  name: "Flows and cuts",
  short: "Flows & cuts",
  area: "graph",
  blurb: "Max-flow min-cut and what follows from it, then multicommodity flow, sparsest cut and the logarithmic gap between them.",
  seeAlso: ["lp", "expanders", "spectral"],
  learn: {
    intro: T`A **flow** from $s$ to $t$ puts an amount between $0$ and the capacity on each edge, so that what enters every other vertex equals what leaves it. A **cut** is a set $S$ containing $s$ but not $t$. Write $\bar S$ for the rest of the vertices. The capacity $c(S, \bar S)$ of the cut is the total capacity of the edges from $S$ to $\bar S$. For example, take the path $s \to a \to t$ with capacities $3$ and $2$. The cut $\{s, a\}$ has capacity $2$, and the largest flow sends $2$ units. Every unit of flow has to leave $S$ at some point, so every flow is at most every cut. The **max-flow min-cut theorem** says the largest flow equals the smallest cut, and with integer capacities some maximum flow is integral. Menger's theorem on disjoint paths, König's theorem on bipartite matching and Hall's marriage theorem are all special cases.

    With many pairs at once, things change. In **multicommodity flow** each pair $(s_i, t_i)$ has a demand $D_i$, and the goal is the largest $\lambda$ such that $\lambda D_i$ units can be sent between every pair at the same time. The analogue on the cut side is **sparsest cut**, the cut minimizing its capacity divided by the demand it separates. Flow is still at most cut, but they're no longer equal. Leighton and Rao showed the gap is at most $O(\log n)$, and expanders show that $\log n$ is sometimes needed.`,
    facts: [
      { name: "Max-flow min-cut", tex: T`$$\max_f\,|f| = \min_{S \ni s,\ t \notin S} c(S, \bar S)$$`, when: "With integer capacities there is an integral maximum flow, and augmenting paths find it." },
      { name: "Residual graph", tex: T`$$\begin{aligned} c_f(u, v) &= c(u, v) - f(u, v) \\ c_f(v, u) &= f(u, v) \end{aligned}$$`, when: T`Here $c_f$ is the residual capacity, how much more can be pushed in each direction. Push flow along any $s$–$t$ path of the residual graph, including backward edges that undo earlier flow. With shortest paths (Edmonds–Karp) there are at most $O(nm)$ augmentations.` },
      { name: "Menger and König", tex: T`$$\begin{aligned} \#\text{disjoint } s\text{–}t \text{ paths} &= \#\text{edges in a min cut} \\ \nu(G) &= \tau(G) \text{ (bipartite } G) \end{aligned}$$`, when: T`Unit capacities turn max-flow min-cut into these. Here $\nu$ is the largest matching and $\tau$ the smallest vertex cover. Hall's condition $|N(X)| \ge |X|$, where $N(X)$ is the set of neighbours of $X$, says there's no small cut.` },
      { name: "Multicommodity flow versus sparsest cut", tex: T`$$\lambda^* \le \min_S\frac{c(S, \bar S)}{D(S, \bar S)} \le O(\log n)\,\lambda^*$$`, when: T`Here $\lambda^*$ is the largest $\lambda$ for which a $\lambda$ fraction of every demand can be routed at once, and $D(S, \bar S)$ is the total demand of the pairs the cut separates. The second inequality is Leighton–Rao for uniform demands. For $k$ arbitrary pairs the factor is $O(\log k)$ (Linial, London and Rabinovich, and Aumann and Rabani).` },
      { name: "Capacity counting", tex: T`$$\lambda\sum_i D_i\,\operatorname{dist}(s_i, t_i) \le \sum_e c_e$$`, when: T`If each pair $(s_i, t_i)$ with demand $D_i$ receives $\lambda D_i$ units of flow, each unit uses at least $\operatorname{dist}(s_i, t_i)$ units of capacity. This upper bound on $\lambda$ can beat every cut.` },
    ],
    sections: [
      {
        title: "Worked example, when you have to undo flow",
        body: T`Take the network with edges $s \to a$, $s \to c$, $a \to b$, $a \to d$, $c \to b$, $b \to t$ and $d \to t$, all of capacity $1$. It's the first network in the playground below.

        <ul>
          <li>Suppose the first augmenting path is $s \to a \to b \to t$. That uses up $b \to t$, the only way out of $b$.</li>
          <li>Now $c$ can reach $b$, but $b$ looks stuck. The residual graph has a backward edge $b \to a$ of capacity $1$, because the unit on $a \to b$ could be pushed back.</li>
          <li>The path $s \to c \to b \to a \to d \to t$ sends one more unit. The two pushes on $a \to b$ cancel, so the final flow is $s \to a \to d \to t$ together with $s \to c \to b \to t$.</li>
        </ul>

        The flow has value $2$ and the cut $S = \{s\}$ has capacity $2$, so both are optimal. Without the backward edge the first choice would have got stuck at $1$. Greedy path-picking can fail, and residual graphs are the fix.`,
      },
      {
        title: "Why the maximum flow equals the minimum cut",
        body: T`Run augmenting paths until none is left, and let $S$ be the set of vertices reachable from $s$ in the residual graph, so $t \notin S$. Every edge leaving $S$ must be saturated, or its head would be reachable. Every edge entering $S$ must carry no flow, or its backward residual edge would make its tail reachable. So the net flow across the cut is exactly $c(S, \bar S)$. Every flow is at most every cut, so this flow is maximum and this cut is minimum.

        The same statement is LP duality. The dual of the max-flow LP assigns lengths $\ell_e \ge 0$ so that every $s$–$t$ path has length at least $1$, and it minimizes $\sum_e c_e\ell_e$. Its optimum is attained by a $0/1$ length function, which is the indicator of a cut. For multicommodity flow the dual is the same with one length function shared by all the pairs, and its optimum is a metric that need not be a cut. That's where the gap comes from.`,
      },
      {
        title: T`The $\log n$ gap, and where it comes from`,
        body: T`Put one unit of demand between every pair of vertices of a $3$-regular expander with unit capacities. Every set $S$ with $|S| \le \frac n2$ has at least $h|S|$ edges leaving it for a constant $h$, and it separates $|S|(n - |S|) \le n|S|$ units of demand. So every cut has sparsity at least $\frac hn$.

        On the flow side, fewer than $3\cdot2^r$ vertices lie within distance $r$ of any vertex, so most pairs are at distance about $\log_2 n$. Routing $\lambda$ units between all $\binom n2$ pairs uses about $\lambda\binom n2\log_2 n$ units of capacity, and there are only $\frac{3n}{2}$ edges. So $\lambda^* = O\big(\frac{1}{n\log n}\big)$, a factor of $\log n$ below every cut. The cuts are large and the paths are long at the same time.

        On the cycle and the hypercube the two sides agree exactly, as the problems below show. Leighton and Rao proved that $\log n$ is the worst case by rounding the dual metric to a cut with region growing. Later proofs embed the metric into $\ell_1$, where distance is the sum of the coordinate differences, with distortion $O(\log n)$ using Bourgain's theorem, and Arora, Rao and Vazirani got an $O(\sqrt{\log n})$ approximation to sparsest cut from a semidefinite program.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Only edges leaving $S$ count.</b> In a directed network, edges from $\bar S$ back into $S$ add nothing to the cut's capacity.</li>
          <li><b>Backward edges aren't optional.</b> Augmenting only along original edges can stop below the maximum.</li>
          <li><b>Bad path choices can be slow.</b> With arbitrary augmenting paths, Ford–Fulkerson can take time proportional to the capacities, and with irrational capacities it may not stop. Shortest paths fix this.</li>
          <li><b>Multicommodity flow isn't integral.</b> Even with two commodities whose cut conditions hold, an integral routing may not exist.</li>
          <li><b>Sparsest cut isn't min cut.</b> A global min cut can split off a single vertex. Dividing by the separated demand rewards balanced cuts.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Augmenting paths, one at a time",
      caption: T`Each press of Augment finds a shortest path in the residual graph, highlights it and pushes as much flow as it can. Edges are labelled flow/capacity, and in a path a dashed arrow ⇠ marks a step that undoes flow. When no path is left, the vertices still reachable from $s$ are shaded, and the edges leaving them form a minimum cut with the same value as the flow.`,
      mount(el) {
        const options = [["reverse", "Needs a reverse edge"], ["diamond", "Diamond"], ["bigger", "Eight vertices"]];
        let key = "reverse", net, flow, svg, done, count, lastPath;
        controls(el, [
          { id: "g", type: "select", label: "network", options, value: key },
          { id: "step", type: "button", label: "Augment", primary: true, onClick: () => step() },
          { id: "reset", type: "button", label: "Reset", onClick: () => reset() },
        ], (v) => { key = v.g; reset(); });
        const box = div(el, "");
        const st = stats(el, [{ id: "val", label: "Flow value" }, { id: "n", label: "Augmentations" }, { id: "path", label: "Last path" }, { id: "cut", label: "Min cut" }]);
        const value = () => net.edges.reduce((s, [u], k) => s + (u === "s" ? flow[k] : 0), 0);
        function paint(hot = new Set(), reach = null) {
          net.edges.forEach(([u, v, c], k) => {
            const line = svg.querySelector(`[data-k="${k}"]`);
            const cutEdge = reach && reach.has(u) && !reach.has(v);
            line.classList.toggle("hot", hot.has(k) || !!cutEdge);
            line.style.stroke = !hot.has(k) && !cutEdge && flow[k] > 0 ? "var(--s7)" : "";
            line.style.strokeWidth = !hot.has(k) && !cutEdge && flow[k] > 0 ? `${1.6 + (2 * flow[k]) / c}` : "";
            svg.querySelector(`[data-l="${k}"]`).textContent = `${flow[k]}/${c}`;
          });
          svg.querySelectorAll("circle.node").forEach((n) => {
            n.style.fill = reach && reach.has(n.dataset.n) ? "color-mix(in srgb, var(--accent) 28%, var(--card))" : "";
          });
          let cutText = "–";
          if (reach) {
            const cap = net.edges.reduce((s, [u, v, c]) => s + (reach.has(u) && !reach.has(v) ? c : 0), 0);
            cutText = `{${[...reach].join(", ")}}, capacity ${cap}`;
          }
          st.update({ val: `${value()}`, n: `${count}`, path: lastPath || "–", cut: cutText });
        }
        function reset() {
          net = NETS[key];
          flow = net.edges.map(() => 0);
          done = false; count = 0; lastPath = "";
          box.innerHTML = "";
          svg = drawNet(box, net);
          paint();
        }
        function step() {
          if (done) return;
          const r = residualPath(net, flow);
          if (r.reach) { done = true; lastPath = "none left"; paint(new Set(), r.reach); return; }
          const push = Math.min(...r.path.map(({ k, dir }) => (dir > 0 ? net.edges[k][2] - flow[k] : flow[k])));
          for (const { k, dir } of r.path) flow[k] += dir * push;
          count++;
          lastPath = r.path.reduce((s, { dir, to }) => `${s} ${dir > 0 ? "→" : "⇠"} ${to}`, "s");
          paint(new Set(r.path.map(({ k }) => k)));
        }
        reset();
      },
    },
    thumbs: [
      T`To prove a flow is maximum, show a cut with the same value. To prove a cut is minimum, show the flow.`,
      T`Turn matchings, disjoint paths and selection problems into networks with capacities $1$ and $\infty$, and read the answer off a min cut.`,
      T`An infinite edge from $u$ to $v$ stops a finite cut from putting $u$ on the source side and $v$ on the sink side. That's how to encode "if you take this, you must take that".`,
      T`For multicommodity flow, bound $\lambda$ from above in two ways, by a cut and by counting capacity used against distances. On a symmetric graph, shortest-path routing spread evenly over the symmetries usually gives the matching lower bound.`,
    ],
    uses: [
      T`<b>Matching and assignment.</b> Bipartite matching, scheduling and transportation problems are all max flows.`,
      T`<b>Selection and segmentation.</b> Min cuts with infinite edges solve project selection and the binary labelling problems behind graph cuts in vision.`,
      T`<b>Fast algorithms.</b> Max flow now runs in almost-linear time (Chen, Kyng, Liu, Peng, Probst Gutenberg and Sachdeva, 2022), using interior point methods and dynamic data structures.`,
      T`<b>Graph partitioning.</b> Sparsest cut, balanced separators and expander decompositions start from multicommodity flow or from the cut-matching game, which uses single-commodity flows instead.`,
    ],
    refs: [
      { title: "Algorithm Design", by: "Jon Kleinberg and Éva Tardos", year: 2005, note: T`Chapter 7 develops max flow from augmenting paths, with many applications to matching, scheduling and selection.` },
      { title: "Network Flow Algorithms", by: "David Williamson", year: 2019, url: "https://www.networkflowalgs.com/", note: T`A modern book on flow algorithms, from augmenting paths to the fastest known methods.` },
      { title: "The Design of Approximation Algorithms", by: "David Williamson and David Shmoys", year: 2011, url: "https://www.designofapproxalgs.com/", note: T`Chapters 8 and 15 treat cut problems through metrics, including sparsest cut and the logarithmic flow-cut gap.` },
    ],
  },

  problems: [
    {
      id: "mincut",
      title: "Max flow from a list of cuts",
      level: 1,
      gen: (r) => ({ sa: r.int(2, 6), sb: r.int(2, 6), ab: r.int(1, 3), at: r.int(2, 6), bt: r.int(2, 6) }),
      prompt: (p) => T`A network has edges $s \to a$ with capacity $${p.sa}$, $s \to b$ with $${p.sb}$, $a \to b$ with $${p.ab}$, $a \to t$ with $${p.at}$ and $b \to t$ with $${p.bt}$. What is the maximum flow from $s$ to $t$?`,
      figure: (el, p) => diamondFigure(el, p),
      answer: { type: "number", int: true, value: (p) => Math.min(...diamondCuts(p).map((c) => c.v)) },
      hints: [
        T`By max-flow min-cut the answer is the smallest cut. A cut is a set containing $s$ but not $t$, so there are only four here.`,
        T`Count only edges leaving $S$. For $S = \{s, b\}$ the edge $a \to b$ enters $S$, so it doesn't count.`,
      ],
      solution: (p) => T`The cuts have capacities ${diamondCuts(p).map((c) => `$${c.S}$ with $${c.v}$`).join(", ")}. The smallest is $${Math.min(...diamondCuts(p).map((c) => c.v))}$, and max-flow min-cut says a flow of that value exists. To check, you could run augmenting paths and stop when none is left.`,
      takeaway: "With few vertices, list the cuts. The smallest one is the maximum flow.",
      check: (p) => {
        const net = { edges: [["s", "a", p.sa], ["s", "b", p.sb], ["a", "b", p.ab], ["a", "t", p.at], ["b", "t", p.bt]] };
        const flow = net.edges.map(() => 0); let v = 0;
        for (;;) { const res = residualPath(net, flow); if (res.reach) break; const push = Math.min(...res.path.map(({ k, dir }) => (dir > 0 ? net.edges[k][2] - flow[k] : flow[k]))); for (const { k, dir } of res.path) flow[k] += dir * push; v += push; }
        return { value: v, tol: 1e-9 };
      },
    },

    {
      id: "menger",
      title: "Disjoint paths across the cube",
      level: 1,
      gen: (r) => ({ d: r.pick([3, 4, 6, 10]) }),
      prompt: (p) => T`What is the largest number of edge-disjoint paths from $0\cdots0$ to $1\cdots1$ in the hypercube $Q_{${p.d}}$?`,
      answer: { type: "number", int: true, value: (p) => p.d, traps: [{ value: (p) => p.d * 2 ** (p.d - 1), say: "That's the total number of edges in the cube. Each path has to leave the start vertex, which limits them much more." }] },
      hints: [
        (p) => T`The $${p.d}$ edges at $0\cdots0$ form a cut, so there can't be more than $${p.d}$ paths.`,
        T`To match it, let path $i$ flip bit $i$ first, then the remaining bits in cyclic order $i + 1, i + 2, \ldots$.`,
      ],
      solution: (p) => T`The edges at the start vertex give the upper bound $${p.d}$. For the matching construction, after $k$ steps path $i$ has flipped the cyclic interval of $k$ bits starting at $i$. These intervals are different for different $i$ when $0 < k < ${p.d}$, so the paths are at different vertices at every intermediate step. They never share an edge, and they don't even share an intermediate vertex. Menger's theorem promised this, because every cut in the cube has at least $${p.d}$ edges.`,
      takeaway: "By Menger, the number of edge-disjoint paths equals the smallest edge cut, and a vertex's degree is always a cut.",
    },

    {
      id: "badff",
      title: "An unlucky run of Ford–Fulkerson",
      level: 2,
      prompt: () => T`A network has edges $s \to a$, $s \to b$, $a \to t$ and $b \to t$, each of capacity $1000$, and an edge $a \to b$ of capacity $1$. Ford–Fulkerson may augment along any path of the residual graph. How many augmentations does the unluckiest possible run take?`,
      answer: { type: "number", int: true, value: () => 2000, traps: [{ value: () => 2, say: "That's the luckiest run, using the two outer paths directly. Think about which paths push only one unit." }, { value: () => 1000, say: T`The maximum flow is $2000$, not $1000$, and each unlucky path adds only $1$.` }] },
      hints: [
        T`The path $s \to a \to b \to t$ pushes only $1$ unit, because the middle edge has capacity $1$. What does the residual graph then offer?`,
        T`Next, $s \to b \to a \to t$ uses the middle edge backward and again pushes $1$. Then the middle edge is free again.`,
      ],
      solution: () => T`Alternating those two paths adds exactly $1$ each time, and the maximum flow is $2000$, so the run takes $2000$ augmentations. With capacity $C$ this is $2C$ steps, exponential in the $\log_2 C$ bits it takes to write $C$. So Ford–Fulkerson with arbitrary paths isn't a polynomial-time algorithm, even though it's correct.`,
      takeaway: "Ford–Fulkerson with arbitrary paths can take time proportional to the capacities, which is exponential in their bit length.",
      check: () => {
        const net = { edges: [["s", "a", 1000], ["s", "b", 1000], ["a", "t", 1000], ["b", "t", 1000], ["a", "b", 1]] };
        const f = net.edges.map(() => 0); let steps = 0;
        const push = (arcs) => { const m = Math.min(...arcs.map(([k, d]) => (d > 0 ? net.edges[k][2] - f[k] : f[k]))); if (m <= 0) return false; for (const [k, d] of arcs) f[k] += d * m; steps++; return true; };
        for (;;) { if (!push([[0, 1], [4, 1], [3, 1]])) break; if (!push([[1, 1], [4, -1], [2, 1]])) break; }
        return { value: steps, tol: 1e-9 };
      },
      followups: [
        {
          id: "ek",
          title: "With shortest paths instead",
          teaser: "Edmonds–Karp on the same network.",
          level: 1,
          prompt: () => T`On the same network, how many augmentations does Edmonds–Karp take, which always augments along a path with the fewest edges?`,
          answer: { type: "number", int: true, value: () => 2 },
          hints: [T`The shortest $s$–$t$ paths have two edges, and they avoid the middle edge.`],
          solution: () => T`The paths $s \to a \to t$ and $s \to b \to t$ each push $1000$, and then no residual path is left, so it takes $2$ augmentations. In general, shortest paths make the distance from $s$ to each vertex nondecreasing, which limits the number of augmentations to $O(nm)$ whatever the capacities are.`,
          takeaway: "Shortest augmenting paths give a bound of $O(nm)$ augmentations that doesn't depend on the capacities.",
        },
      ],
    },

    {
      id: "konig",
      title: "Covering a matrix with lines",
      level: 2,
      gen: (r) => {
        for (;;) {
          const M = Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => (r.int(0, 99) < 32 ? 1 : 0)));
          const k = konig(M);
          if (k.size >= 3 && k.size <= 4 && M.flat().reduce((a, b) => a + b, 0) >= 7) return { M };
        }
      },
      prompt: (p) => T`What is the smallest number of lines, rows or columns, that together cover all the $1$s of this matrix?
      $$\begin{pmatrix} ${p.M.map((row) => row.join(" & ")).join(" \\\\ ")} \end{pmatrix}$$`,
      answer: { type: "number", int: true, value: (p) => konig(p.M).size },
      hints: [
        T`By König's theorem, the answer equals the largest number of $1$s with no two in the same row or column.`,
        T`Find a set of independent $1$s and a set of lines covering all the $1$s, of the same size. Then each one proves the other is optimal.`,
      ],
      solution: (p) => {
        const k = konig(p.M);
        const lines = [k.rows.length ? `row${k.rows.length > 1 ? "s" : ""} $${list(k.rows)}$` : "", k.cols.length ? `column${k.cols.length > 1 ? "s" : ""} $${list(k.cols)}$` : ""].filter(Boolean).join(" and ");
        return T`The $1$s at ${k.pairs.map(([i, j]) => `$(${i}, ${j})$`).join(", ")} (row, column) lie in different rows and columns, so at least $${k.size}$ lines are needed. And ${lines} cover every $1$, so $${k.size}$ lines are enough. This is König's theorem, $\nu = \tau$ for the bipartite graph between rows and columns. It's max-flow min-cut on the network with a source joined to the rows, the sink joined to the columns, and unit capacities.`;
      },
      takeaway: "A matching and a vertex cover of the same size certify each other in a bipartite graph.",
      check: (p) => {
        let best = 99;
        for (let mask = 0; mask < 1 << 10; mask++) {
          let ok = true;
          for (let i = 0; i < 5 && ok; i++) for (let j = 0; j < 5; j++) if (p.M[i][j] && !((mask >> i) & 1) && !((mask >> (5 + j)) & 1)) { ok = false; break; }
          if (ok) { let c = 0; for (let b = 0; b < 10; b++) c += (mask >> b) & 1; best = Math.min(best, c); }
        }
        return { value: best, tol: 1e-9 };
      },
    },

    {
      id: "closure",
      title: "Projects and the tools they need",
      level: 2,
      prompt: () => T`Project $P_1$ earns $8$ and needs tools $T_1$ and $T_2$. Project $P_2$ earns $6$ and needs $T_2$. Project $P_3$ earns $4$ and needs $T_3$. The tools cost $5$, $4$ and $6$ respectively, and a tool you buy can be used by any project. What is the largest net profit?`,
      answer: { type: "number", value: () => 5, traps: [{ value: () => 3, say: T`That's running all three projects. $P_3$ earns $4$ and its tool costs $6$, so dropping it helps.` }, { value: () => 2, say: T`That's $P_2$ alone. Adding $P_1$ earns $8$ and only needs $T_1$ on top, because $T_2$ is already paid for.` }, { value: () => 14, say: "That's the revenue from the first two projects, before buying their tools." }] },
      hints: [
        T`Build a network with an edge from a source to each project, capacity its profit, an edge from each tool to a sink, capacity its cost, and an infinite edge from each project to each tool it needs.`,
        T`A finite cut puts each chosen project on the source side, along with all its tools. Its capacity is the profit you give up plus the tool costs you pay.`,
      ],
      solution: () => T`The total possible profit is $18$. A finite cut has capacity (profit of unchosen projects) + (cost of chosen tools) $= 18 - $ (net profit), so maximizing the net is minimizing the cut. The minimum cut chooses $P_1$ and $P_2$ with $T_1$ and $T_2$, with capacity $4 + 5 + 4 = 13$, so the net is $18 - 13 = 5$. Directly, that's $14 - 9$. The method scales to thousands of projects, where enumerating subsets is hopeless, and it solves the general maximum weight closure problem.`,
      takeaway: "Selection with prerequisites is a min cut. Infinite edges encode the prerequisites.",
      check: () => {
        const prof = [8, 6, 4], needs = [[0, 1], [1], [2]], cost = [5, 4, 6]; let best = 0;
        for (let m = 0; m < 8; m++) { const tools = new Set(); let v = 0; for (let i = 0; i < 3; i++) if ((m >> i) & 1) { v += prof[i]; needs[i].forEach((t) => tools.add(t)); } for (const t of tools) v -= cost[t]; best = Math.max(best, v); }
        return { value: best, tol: 1e-9 };
      },
    },

    {
      id: "cyclemcf",
      title: "All pairs around a cycle",
      level: 2,
      gen: (r) => ({ n: r.pick([10, 20, 100]) }),
      prompt: (p) => T`The cycle $C_{${p.n}}$ has capacity $1$ on each undirected edge. Every unordered pair of vertices wants to exchange $\lambda$ units of flow, all at the same time, routed either way around. What is the largest possible $\lambda$?`,
      answer: {
        type: "number",
        value: (p) => 8 / (p.n * p.n),
        traps: [{ value: (p) => 4 / (p.n * p.n), say: "A cut of a cycle has two edges, so its capacity is 2, not 1." }],
      },
      hints: [
        (p) => T`For an upper bound, cut two opposite edges. That splits the cycle into arcs of $${p.n / 2}$ vertices, and every pair across the arcs has to cross the $2$ cut edges.`,
        T`For a lower bound, route each pair along a shorter arc, splitting antipodal pairs evenly. By symmetry every edge carries the same load, the total distance over all pairs divided by $n$.`,
      ],
      solution: (p) => T`The cut gives $\lambda\cdot\big(\frac n2\big)^2 \le 2$, so $\lambda \le \frac{8}{n^2}$. For the routing, each vertex has total distance $\frac{n^2}{4}$ to the others, so the total over unordered pairs is $\frac{n^3}{8}$. Spread evenly over $n$ edges, that's a load of $\frac{n^2}{8}$ per edge when $\lambda = 1$, so $\lambda = \frac{8}{n^2}$ fits. Both bounds agree, so $\lambda^* = ${N(8 / (p.n * p.n), 3)}$. For uniform demands on a cycle, flow equals cut exactly.`,
      takeaway: "Compare the cut bound with the capacity-counting bound. When they match, you've found the exact answer.",
      check: (p) => {
        const n = p.n, load = new Array(n).fill(0);
        for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) {
          const d = v - u, cw = d < n - d ? 1 : d === n - d ? 0.5 : 0, ccw = 1 - cw;
          for (let k = u; k < v; k++) load[k] += cw;
          for (let k = v; k < u + n; k++) load[k % n] += ccw;
        }
        return { value: 1 / Math.max(...load), tol: 1e-6 };
      },
      followups: [
        {
          id: "cubemcf",
          title: "All pairs on the hypercube",
          teaser: "The same question where degrees grow.",
          level: 2,
          gen: (r) => ({ d: r.pick([4, 6, 10]) }),
          prompt: (p) => T`The hypercube $Q_{${p.d}}$ has capacity $1$ on each undirected edge. Every unordered pair of vertices wants to exchange $\lambda$ units of flow at the same time. What is the largest possible $\lambda$?`,
          answer: { type: "number", value: (p) => 2 / 2 ** p.d },
          hints: [
            T`For an upper bound, cut along one coordinate. That's $\frac n2$ edges separating $\big(\frac n2\big)^2$ pairs, with $n = 2^d$.`,
            T`For a lower bound, the average Hamming distance between two vertices is $\frac d2$, and the cube has $\frac{nd}{2}$ edges. Average a shortest-path routing over all symmetries, so that every edge carries the same load.`,
          ],
          solution: (p) => T`The cut gives $\lambda \le \frac{n/2}{(n/2)^2} = \frac2n$. The total distance over unordered pairs is $\binom n2$ times about $\frac d2$, or exactly $\frac{n^2d}{4}$ when you count each vertex's total of $\frac{nd}{2}$. Dividing by $\frac{nd}{2}$ edges gives a load of $\frac n2$ per edge, so $\lambda = \frac2n$ fits, and $\lambda^* = ${N(2 / 2 ** p.d, 3)}$. Again there's no gap. The logarithmic gap needs constant degree, where distances are about $\log n$ and the cuts are still large.`,
          takeaway: T`The hypercube has no flow-cut gap for uniform demands. Constant-degree expanders are where the $\log n$ appears.`,
        },
      ],
    },

    {
      id: "gomoryhu",
      title: "How many different min cuts?",
      level: 3,
      prompt: () => T`An undirected graph has $100$ vertices and positive edge weights. For each of the $\binom{100}{2} = 4950$ pairs $u, v$, let $\lambda(u, v)$ be the weight of a minimum $u$–$v$ cut. At most how many distinct values can $\lambda$ take?`,
      answer: {
        type: "number", int: true,
        value: () => 99,
        traps: [{ value: () => 4950, say: "The pairs are far from independent. Look at how the min cuts of three vertices relate." }, { value: () => 100, say: "It's close, but a tree on 100 vertices doesn't have 100 edges." }],
      },
      hints: [
        T`Take three vertices $u, v, w$. A cut separating $u$ from $w$ has to separate $v$ from one of them, so $\lambda(u, w) \ge \min\big(\lambda(u, v), \lambda(v, w)\big)$.`,
        T`Take a maximum spanning tree of the complete graph with weights $\lambda$. Show that every $\lambda(u, v)$ equals the smallest weight on the tree path from $u$ to $v$.`,
      ],
      solution: () => T`Applying the three-vertex inequality along a tree path gives $\lambda(u, v) \ge$ the smallest weight on that path. In a maximum spanning tree, a non-tree pair has weight at most every edge on its tree path, which gives the reverse inequality. So every value of $\lambda$ is the weight of one of the $99$ tree edges. A path with edge weights $1, 2, \ldots, 99$ attains all $99$ values. This is the shadow of the Gomory–Hu theorem, which says one tree also records the cuts themselves and can be built with $n - 1$ max-flow computations rather than $\binom n2$.`,
      takeaway: T`Pairwise min cuts satisfy $\lambda(u, w) \ge \min(\lambda(u, v), \lambda(v, w))$, so a single tree with $n - 1$ edges encodes all of them.`,
      check: () => { const w = Array.from({ length: 99 }, (_, i) => i + 1), vals = new Set(); for (let i = 0; i < 100; i++) { let m = Infinity; for (let j = i + 1; j < 100; j++) { m = Math.min(m, w[j - 1]); vals.add(m); } } return { value: vals.size, tol: 1e-9 }; },
    },

    {
      id: "dilworth",
      title: "Chains of divisors",
      level: 3,
      prompt: () => T`A chain is a set of numbers in which, for every two of them, one divides the other. What is the smallest number of chains that together contain every number in $\{1, 2, \ldots, 30\}$?`,
      answer: {
        type: "number", int: true,
        value: () => 15,
        traps: [
          { value: () => 10, say: "Chains through the ten primes don't reach everything. For instance 15 and 21 need chains too, and no number above 15 can share a chain with another number above 15." },
          { value: () => 5, say: T`That's the length of the longest chain, $1, 2, 4, 8, 16$. By Mirsky's theorem, the dual of Dilworth's, it's the number of antichains needed.` },
        ],
      },
      hints: [
        T`Find a large set in which no number divides another. Each chain can contain at most one of its members, which gives a lower bound.`,
        T`For the upper bound, write each number as $2^km$ with $m$ odd, and group the numbers by $m$.`,
      ],
      solution: () => T`The numbers $16, 17, \ldots, 30$ are $15$ numbers with no divisibility among them, since $2x > 30$ for each. So at least $15$ chains are needed. On the other side, for each of the $15$ odd numbers $m \le 29$, the set $\{m, 2m, 4m, \ldots\}$ is a chain, and every number lies in exactly one of these. So $15$ is the answer. Dilworth's theorem says the smallest chain cover always equals the largest antichain, and it follows from König's theorem on a bipartite graph with two copies of the elements, so it's max-flow min-cut once more.`,
      takeaway: "The smallest chain cover equals the largest antichain (Dilworth), and showing one of each proves both optimal.",
      check: () => {
        const n = 30, to = new Array(n + 1).fill(0);
        const tryV = (u, seen) => { for (let v = 2 * u; v <= n; v += u) if (!seen[v]) { seen[v] = true; if (!to[v] || tryV(to[v], seen)) { to[v] = u; return true; } } return false; };
        let m = 0;
        for (let u = 1; u <= n; u++) if (tryV(u, new Array(n + 1).fill(false))) m++;
        return { value: n - m, tol: 1e-9 };
      },
    },
  ],
};
