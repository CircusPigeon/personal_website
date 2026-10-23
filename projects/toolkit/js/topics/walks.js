import { harmonic, choose, rng as makeRng } from "../num.js?v=6062a1f3a54a";
import { fmtTex as N, fmt } from "../format.js?v=6062a1f3a54a";
import { chart } from "../plot.js?v=6062a1f3a54a";
import { curves, pairedBars } from "../viz/pics.js?v=6062a1f3a54a";
import { controls, stats, div, animate } from "../widgets.js?v=6062a1f3a54a";
import { GRAPHS, drawGraph } from "../viz/graphs.js?v=6062a1f3a54a";

const T = String.raw;

const CHESS = {
  knight: { moves: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], slide: false },
  king: { moves: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], slide: false },
  rook: { moves: [[1, 0], [-1, 0], [0, 1], [0, -1]], slide: true },
  queen: { moves: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], slide: true },
};
function chessDeg(piece, r, c) {
  const { moves, slide } = CHESS[piece];
  let d = 0;
  for (const [a, b] of moves) {
    let x = r + a, y = c + b;
    while (x >= 0 && x < 8 && y >= 0 && y < 8) { d++; if (!slide) break; x += a; y += b; }
  }
  return d;
}
function chessReturn(piece) {
  let tot = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) tot += chessDeg(piece, r, c);
  return tot / chessDeg(piece, 0, 0);
}

export default {
  id: "walks",
  name: "Random walks on graphs",
  short: "Random walks",
  area: "graph",
  blurb: "Stationary distributions from degrees, hitting and cover times, and the electrical-network trick.",
  seeAlso: ["spectral", "martingales", "bins"],
  learn: {
    intro: T`A simple random walk on a graph moves from the current vertex to a uniformly random neighbour. On a connected graph it settles into a **stationary distribution** that depends only on degrees: $\pi(v) = \frac{d(v)}{2m}$. Many questions then have one-line answers. The expected time to return to $v$ is $1/\pi(v) = 2m/d(v)$. The long-run fraction of time spent crossing each edge (in each direction) is the same, $\frac1{2m}$.

    Hitting and cover times take more work, and the slickest tool is an analogy with **electrical networks**: put a $1\,\Omega$ resistor on each edge; then the commute time between $u$ and $v$ (go from $u$ to $v$ and back) is exactly $2m\cdot R_{\text{eff}}(u,v)$. Effective resistance is easy to compute on trees, paths, and symmetric graphs.`,
    facts: [
      { name: "Stationary distribution", tex: T`$$\pi(v) = \frac{d(v)}{2m}$$`, when: T`Unique on a connected graph. Convergence to it needs non-bipartiteness (or a lazy walk); time averages converge regardless.` },
      { name: "Return time", tex: T`$$\E_v[\text{time to return to } v] = \frac{1}{\pi(v)} = \frac{2m}{d(v)}$$`, when: "Kac's formula, for any irreducible Markov chain." },
      { name: "Commute time", tex: T`$$\E_u[T_v] + \E_v[T_u] = 2m\, R_{\text{eff}}(u, v)$$`, when: T`For adjacent $u, v$: $R_{\text{eff}} \le 1$, so the commute time is at most $2m$. In a tree, $R_{\text{eff}}$ is the path length.` },
      { name: "Cover time", tex: T`$$C(G) \le 2m(n-1), \qquad C(K_n) \approx n\ln n, \qquad C(C_n) = \tfrac{n(n-1)}{2}, \qquad C(\text{lollipop}) = \Theta(n^3)$$`, when: T`The general bound walks a spanning tree: each tree edge costs a commute time of at most $2m$.` },
      { name: "Hitting on a path", tex: T`$$\E_0[T_n] = n^2 \text{ on the path } 0, 1, \dots, n$$`, when: T`Diffusive: distance $d$ takes about $d^2$ steps.` },
    ],
    sections: [
      {
        title: "Why π(v) is proportional to degree",
        body: T`Check that $\pi(v) = d(v)/2m$ is preserved by one step: the probability of being at $v$ next is $\sum_{u \sim v}\pi(u)\cdot\frac{1}{d(u)} = \sum_{u\sim v}\frac{1}{2m} = \frac{d(v)}{2m}$. Equivalently, the stationary flow across every directed edge is $\pi(u)/d(u) = \frac{1}{2m}$: the walk is reversible, and uniform on edges.

        So a random walk is a way to sample edges uniformly (and vertices proportionally to degree) using only local moves, which is the basis of MCMC and of crawling large graphs.`,
      },
      {
        title: "The electrical network picture",
        body: T`Fix $u, v$. The probability $h(x)$ that a walk from $x$ hits $u$ before $v$ is harmonic: it equals the average of its neighbours, with $h(u) = 1$, $h(v) = 0$. Voltages in a resistor network with $u$ held at $1$ volt and $v$ grounded satisfy the same equations, so they are the same function. Pushing this further gives commute time $= 2m R_{\text{eff}}$, Rayleigh monotonicity (adding edges can only lower resistance), and Pólya's theorem that walks on $\Z^2$ return but on $\Z^3$ escape.`,
      },
    ],
    playground: {
      title: "Watch a walk settle down",
      caption: T`The walker (orange) moves to a random neighbour each step; vertex shading shows how often each vertex has been visited. The bar chart compares visit frequencies with $\pi(v) = d(v)/2m$. Try the star (the centre gets half the time), and the lollipop (covering the stick end takes forever).`,
      mount(el) {
        const r = makeRng();
        const options = [["cycle", "Cycle"], ["path", "Path"], ["star", "Star"], ["grid", "Grid"], ["complete", "Complete"], ["lollipop", "Lollipop"], ["barbell", "Barbell"], ["hypercube", "Hypercube"], ["tree", "Binary tree"], ["petersen", "Petersen"]];
        let key = "star", G, view, visits, pos, steps, covered, coverAt, returns, lastReturn, start, running = false, speed = 20;
        controls(el, [
          { id: "g", type: "select", label: "graph", options, value: key },
          { id: "speed", type: "range", label: "steps / frame", min: 1, max: 500, log: true, int: true, value: speed },
          { id: "run", type: "button", label: "Run", primary: true, onClick: () => toggle() },
          { id: "reset", type: "button", label: "Reset", onClick: () => { reset(); paint(); } },
        ], (v, id) => { if (id === "g") { key = v.g; build(); } else speed = v.speed; });
        const box = div(el, "");
        const ch = chart(el, { height: 180, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "steps", label: "Steps" }, { id: "cover", label: "Cover time (this run)" }, { id: "ret", label: "Mean return time to start", sub: true }]);
        let stop = null;
        function toggle() {
          running = !running;
          el.querySelector(".controls .btn.primary").textContent = running ? "Pause" : "Run";
          if (running) stop = animate(el, () => { for (let i = 0; i < speed; i++) step(); paint(); return running; });
          else if (stop) stop();
        }
        function build() {
          G = GRAPHS[key]();
          box.innerHTML = "";
          view = drawGraph(box, G, { height: 260 });
          reset();
          paint();
        }
        function reset() {
          visits = new Array(G.n).fill(0);
          start = 0; pos = 0; steps = 0; covered = new Set([0]); coverAt = null; returns = 0; lastReturn = 0;
          visits[0] = 1;
        }
        function step() {
          const nb = G.adj[pos];
          pos = nb[Math.floor(r() * nb.length)];
          steps++;
          visits[pos]++;
          if (!covered.has(pos)) { covered.add(pos); if (covered.size === G.n) coverAt = steps; }
          if (pos === start) { returns++; lastReturn = steps; }
        }
        function paint() {
          const tot = visits.reduce((a, b) => a + b, 0);
          const mx = Math.max(...visits);
          view.color((i) => `color-mix(in srgb, var(--s1) ${Math.round((visits[i] / mx) * 85)}%, var(--card))`);
          view.setWalker(pos);
          const twoM = 2 * G.m;
          ch.update({
            x: { min: -0.6, max: G.n - 0.4, label: "vertex", name: "vertex", int: true, ticks: G.n > 20 ? [0, Math.floor(G.n / 2), G.n - 1] : undefined },
            y: { min: 0, max: Math.max(...G.deg) / twoM * 1.5, label: "fraction of time" },
            series: [
              { label: "visit frequency", color: "var(--s1)", type: "bars", step: 1, data: visits.map((v, i) => [i, v / tot]) },
              { label: "π(v) = d(v)/2m", color: "var(--s2)", type: "dots", data: G.deg.map((d, i) => [i, d / twoM]) },
            ],
          });
          st.update({
            steps: fmt(steps),
            cover: coverAt == null ? `${covered.size}/${G.n} visited` : fmt(coverAt),
            ret: { value: returns ? fmt(lastReturn / returns, 4) : "–", sub: `2m/d(start) = ${fmt(twoM / G.deg[start], 4)}` },
          });
        }
        build();
      },
    },
    thumbs: [
      T`"How long until it comes back?" is always $2m/d(v)$. No calculation of the walk needed.`,
      T`Hitting times are about resistance: long thin paths are expensive, dense well-connected parts are cheap.`,
      T`Regular graphs have uniform stationary distribution, so return time equals the number of vertices.`,
      T`Lower bound on cover time: some vertex is visited last; upper bound: $2m(n-1)$ via a spanning tree.`,
    ],
    uses: [
      T`<b>Undirected connectivity in log space:</b> a random walk of length $O(n^3)$ covers a connected component (Aleliunas et al.), derandomized by Reingold.`,
      T`<b>Randomized 2-SAT:</b> flipping a variable of an unsatisfied clause is a walk on a path toward a satisfying assignment: $O(n^2)$ steps.`,
      T`<b>MCMC and sampling:</b> random walks sample vertices proportionally to degree; Metropolis–Hastings reweights to any target.`,
      T`<b>PageRank</b> is the stationary distribution of a walk with random restarts.`,
    ],
  },

  problems: [
    {
      id: "knight",
      title: "A knight's random tour",
      level: 2,
      prompt: () => T`A knight starts in a corner of an $8\times 8$ chessboard and moves to a uniformly random legal square each turn. What is the expected number of moves until it first returns to that corner?`,
      answer: { type: "number", tol: 0.001, value: () => chessReturn("knight") },
      hints: [T`Return time is $2m/d(v)$. The corner has degree $2$.`, T`Count edges: every knight move lives in a $2\times 3$ or $3\times 2$ box, and each box contains exactly $2$ moves. How many such boxes are there?`],
      solution: () => T`There are $7\cdot 6 + 6\cdot 7 = 84$ boxes of size $2\times3$ or $3\times2$, each containing $2$ knight moves, so $m = 168$ and $\sum_v d(v) = 336$. The corner has degree $2$, so the expected return time is $336/2 = 168$.

      No need to understand the walk's path at all: the stationary distribution does all the work.`,
      check: (p, r) => {
        let tot = 0;
        const trials = 3000;
        for (let t = 0; t < trials; t++) {
          let x = 0, y = 0, c = 0;
          do {
            const opts = CHESS.knight.moves.map(([a, b]) => [x + a, y + b]).filter(([u, v]) => u >= 0 && u < 8 && v >= 0 && v < 8);
            [x, y] = opts[Math.floor(r() * opts.length)];
            c++;
          } while (x !== 0 || y !== 0);
          tot += c;
        }
        return { value: tot / trials, tol: 0.06 };
      },
      visual: (el) => {
        const s = 34, svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", `0 0 ${8 * s} ${8 * s}`);
        svg.setAttribute("class", "pic");
        svg.style.maxWidth = "300px";
        let h = "";
        for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
          const d = chessDeg("knight", r, c);
          h += `<rect x="${c * s}" y="${r * s}" width="${s - 2}" height="${s - 2}" rx="4" fill="color-mix(in srgb, var(--s1) ${Math.round((d / 8) * 80)}%, var(--card))"/><text x="${c * s + s / 2 - 1}" y="${r * s + s / 2 + 4}" text-anchor="middle" class="ink">${d}</text>`;
        }
        svg.innerHTML = h;
        el.appendChild(svg);
        const cap = document.createElement("p");
        cap.className = "chart-note";
        cap.textContent = "Number of knight moves from each square. They sum to 336 = 2m; the corner has 2, so the walk spends 2/336 of its time there.";
        el.appendChild(cap);
      },
      takeaway: T`Expected return time $= 2m/d(v)$.`,
      followups: [
        {
          id: "king",
          title: "A king instead",
          teaser: "Same question for a king.",
          level: 1,
          prompt: () => T`Now a king starts in the corner and moves to a uniformly random adjacent square (including diagonals). Expected moves to return?`,
          answer: { type: "number", tol: 0.001, value: () => chessReturn("king") },
          hints: [T`Count edges: horizontal, vertical, and the two diagonal directions.`],
          solution: () => T`Edges: $56$ horizontal, $56$ vertical, $49 + 49$ diagonal, so $m = 210$ and $2m = 420$. The corner has degree $3$: return time $420/3 = 140$.`,
          takeaway: "Count edges, divide by the degree.",
        },
        {
          id: "rook",
          title: "A rook",
          teaser: "And a rook? There's a shortcut.",
          level: 1,
          prompt: () => T`A rook starts in the corner and moves to a uniformly random square in its row or column. Expected moves to return?`,
          answer: { type: "number", tol: 0.001, value: () => 64 },
          hints: [T`Every square has the same number of rook moves.`],
          solution: () => T`Every square has degree $14$, so the graph is regular, the stationary distribution is uniform, and the return time to any square is the number of squares: $64$. (A queen, whose degree varies from $21$ to $27$, gives $1456/21 \approx 69.3$ from a corner.)`,
          takeaway: "On a regular graph, the expected return time is n.",
        },
      ],
    },

    {
      id: "path",
      title: "Walking to the end of a path",
      level: 1,
      gen: (r) => ({ n: r.pick([10, 20, 100]) }),
      prompt: (p) => T`A random walk on the path $0, 1, \dots, ${p.n}$ starts at $0$ (from $0$ it always steps to $1$). What is the expected number of steps to reach $${p.n}$?`,
      answer: { type: "number", tol: 0.001, value: (p) => p.n * p.n, traps: [{ value: (p) => p.n, say: "Random walks don't move ballistically: they wander." }] },
      hints: [T`Let $h_k$ be the expected time to get from $k$ to $k+1$. From $k$, half the time you step forward; otherwise you first have to get back to $k$.`, T`$h_0 = 1$ and $h_k = 1 + \tfrac12(h_{k-1} + h_k)$, so $h_k = h_{k-1} + 2$.`],
      solution: (p) => T`$h_k = 2k + 1$, and $\sum_{k=0}^{${p.n - 1}} (2k+1) = ${p.n}^2 = ${p.n * p.n}$. Electrically: the commute time between the ends is $2mR_{\text{eff}} = 2\cdot ${p.n}\cdot ${p.n}$, and reflecting the path swaps the two legs, so each takes half of it. Distance $n$ costs $n^2$ steps: the diffusive scaling.`,
      check: (p, r) => {
        let tot = 0;
        for (let t = 0; t < 2000; t++) { let x = 0, c = 0; while (x < p.n) { x = x === 0 ? 1 : x + (r() < 0.5 ? 1 : -1); c++; } tot += c; }
        return { value: tot / 2000, tol: 0.06 };
      },
      takeaway: T`Hitting the far end of a path takes $n^2$ steps.`,
      followups: [
        {
          id: "lollipop",
          title: "The worst graph to walk on",
          teaser: "Which graph has the worst hitting times of all?",
          level: 2,
          prompt: () => T`Over all connected graphs on $n$ vertices, the maximum expected hitting time $\max_{u,v}\E_u[T_v]$ is $\Theta(n^3)$. Which graph achieves it?`,
          answer: { type: "choice", options: () => ["the path", "the star", T`a clique on $\sim 2n/3$ vertices with a path of $\sim n/3$ attached (a lollipop)`, "the complete graph"], correct: () => 2, why: [T`The path has $\Theta(n^2)$ hitting times.`, T`The star's hitting times are $O(n)$.`, null, T`The complete graph's hitting times are $n - 1$.`] },
          solution: () => T`Take $u$ in the clique and $v$ at the far end of the stick. The commute time is $2mR_{\text{eff}}(u,v) = \Theta(n^2)\cdot\Theta(n) = \Theta(n^3)$: the clique supplies $\Theta(n^2)$ edges and the stick $\Theta(n)$ resistance. Intuitively, from the junction the walk steps onto the stick with probability only $\Theta(1/n)$, usually falls back, and spends $\Theta(n)$ steps in the clique before trying again. The trip from the end of the stick back into the clique takes only $\Theta(n^2)$, so almost all of the commute is the outbound leg: hitting times can be very asymmetric.`,
          takeaway: "Hitting times can be Θ(n³): many edges (2m) times a long resistance.",
        },
      ],
    },

    {
      id: "last-vertex",
      title: "The last vertex on the cycle",
      level: 3,
      gen: (r) => ({ n: r.pick([6, 10, 20]) }),
      prompt: (p) => T`A random walk starts at vertex $0$ of the cycle $C_{${p.n}}$ and runs until every vertex has been visited. What is the probability that vertex $1$, a neighbour of the start, is the last vertex visited?`,
      answer: { type: "number", tol: 0.002, value: (p) => 1 / (p.n - 1), traps: [{ value: () => 0, say: "It's adjacent, but the walk might go the other way round first." }] },
      hints: [T`For vertex $k$ to be last, the walk must reach one of $k$'s neighbours, then go all the way around to the other neighbour before stepping on $k$.`, T`Gambler's ruin: from one neighbour of $k$, reaching the other neighbour (distance $n - 2$ the long way) before $k$ (distance $1$) has probability $\frac{1}{n-1}$.`],
      solution: (p) => T`Fix $k \ne 0$. At the first moment the walk reaches a neighbour of $k$ (either side), $k$ hasn't been visited. Now $k$ is last iff the walk reaches $k$'s other neighbour before $k$, which is gambler's ruin on a path of length $n - 1$ starting at distance $1$: probability $\frac{1}{n-1}$. This doesn't depend on $k$: every vertex is equally likely to be the last, including the start's immediate neighbours: $\frac1{${p.n - 1}}$.`,
      check: (p, r) => {
        let hit = 0;
        const trials = 8000;
        for (let t = 0; t < trials; t++) {
          const seen = new Uint8Array(p.n);
          seen[0] = 1;
          let x = 0, cnt = 1, last = 0;
          while (cnt < p.n) { x = (x + (r() < 0.5 ? 1 : p.n - 1)) % p.n; if (!seen[x]) { seen[x] = 1; cnt++; last = x; } }
          if (last === 1) hit++;
        }
        return { value: hit / trials, abs: 0.02 };
      },
      visual: (el, p) => {
        const r = makeRng(9), counts = new Array(p.n).fill(0), M = 4000;
        for (let t = 0; t < M; t++) {
          const seen = new Uint8Array(p.n);
          seen[0] = 1;
          let x = 0, cnt = 1, last = 0;
          while (cnt < p.n) { x = (x + (r() < 0.5 ? 1 : p.n - 1)) % p.n; if (!seen[x]) { seen[x] = 1; cnt++; last = x; } }
          counts[last]++;
        }
        chart(el, {
          height: 200,
          x: { min: 0.4, max: p.n - 0.4, int: true, label: "last new vertex (the walk starts at 0)", name: "vertex" },
          y: { min: 0, max: (Math.max(...counts) / M) * 1.3, label: "fraction of 4,000 walks" },
          series: [{ label: "simulated", color: "var(--s1)", type: "bars", step: 1, data: counts.map((c, i) => [i, c / M]).slice(1) }],
          marks: [{ type: "hline", y: 1 / (p.n - 1), label: "1/(n − 1)", color: "var(--s2)" }],
        });
      },
      takeaway: "On a cycle, the last vertex covered is uniform over the other n − 1 vertices.",
      followups: [
        {
          id: "cover-cycle",
          title: "Cover time of the cycle",
          teaser: "How long does covering take?",
          level: 2,
          prompt: (p) => T`What is the expected number of steps to visit every vertex of $C_{${p.n}}$?`,
          answer: { type: "number", tol: 0.002, value: (p) => (p.n * (p.n - 1)) / 2 },
          hints: [T`When $j$ vertices have been visited they form an arc; the walk sits at one end. Reaching a new vertex is gambler's ruin on an interval of length $j + 1$ starting $1$ from the end.`],
          solution: (p) => T`Going from $j$ to $j+1$ visited vertices takes $1\cdot j = j$ expected steps (gambler's ruin duration $k(N-k)$ with $k = 1$, $N = j + 1$). Summing $j = 1, \dots, n-1$: $\frac{n(n-1)}{2} = ${(p.n * (p.n - 1)) / 2}$.`,
          takeaway: T`Cover time of $C_n$: $n(n-1)/2$.`,
        },
        {
          id: "cover-complete",
          title: "Cover time of the complete graph",
          teaser: "And the complete graph?",
          level: 1,
          prompt: (p) => T`What is the expected cover time of the complete graph $K_{${p.n}}$ (each step goes to a uniformly random <i>other</i> vertex), starting from a vertex?`,
          answer: { type: "number", approx: true, tol: 0.002, value: (p) => (p.n - 1) * harmonic(p.n - 1) },
          hints: [T`It's a coupon collector over the $n - 1$ other vertices, except a step can't stay put.`],
          solution: (p) => T`With $j$ of the other $n-1$ vertices still unvisited, each step hits a new one with probability $\frac{j}{n-1}$. So the cover time is $(n-1)H_{n-1} = ${N((p.n - 1) * harmonic(p.n - 1), 4)}$: coupon collecting. The complete graph covers in $\Theta(n\log n)$, the cycle in $\Theta(n^2)$, the lollipop in $\Theta(n^3)$.`,
          takeaway: "Cover times range from n log n (complete) to n³ (lollipop).",
        },
      ],
    },

    {
      id: "tree-edge",
      title: "Back to a leaf",
      level: 2,
      gen: (r) => ({ n: r.pick([10, 50, 1000]) }),
      prompt: (p) => T`A tree has $${N(p.n)}$ vertices. A walk starts at the neighbour $u$ of a leaf $v$. What is the expected number of steps until it first reaches $v$? (The answer doesn't depend on the shape of the tree.)`,
      answer: { type: "number", tol: 0.001, value: (p) => 2 * (p.n - 1) - 1 },
      hints: [T`Commute time $\E_u[T_v] + \E_v[T_u] = 2m R_{\text{eff}}(u,v)$. In a tree, $R_{\text{eff}}$ between adjacent vertices is $1$.`, T`From the leaf $v$, how long does it take to reach $u$?`],
      solution: (p) => T`$m = ${p.n - 1}$ and $R_{\text{eff}}(u,v) = 1$, so the commute time is $2m = ${2 * (p.n - 1)}$. From the leaf, $\E_v[T_u] = 1$ (its only neighbour is $u$). So $\E_u[T_v] = 2m - 1 = ${2 * (p.n - 1) - 1}$. From $u$ the walk can wander anywhere in the tree, and everything balances out to exactly $2m - 1$.`,
      check: (p, r) => {
        if (p.n > 60) return { value: 2 * (p.n - 1) - 1, abs: 1e-9 };
        // random tree by attaching each vertex to a random earlier one; make vertex n-1 a leaf
        const adj = Array.from({ length: p.n }, () => []);
        for (let i = 1; i < p.n; i++) { const j = Math.floor(r() * i); adj[i].push(j); adj[j].push(i); }
        let leaf = -1;
        for (let i = 0; i < p.n; i++) if (adj[i].length === 1) { leaf = i; break; }
        const u = adj[leaf][0];
        let tot = 0;
        // hitting times into a leaf are heavy-tailed, so use plenty of trials
        for (let t = 0; t < 15000; t++) { let x = u, c = 0; while (x !== leaf) { x = adj[x][Math.floor(r() * adj[x].length)]; c++; } tot += c; }
        return { value: tot / 15000, tol: 0.08 };
      },
      takeaway: T`Across a tree edge into a leaf: exactly $2m - 1$, regardless of shape.`,
      followups: [
        {
          id: "complete-hit",
          title: "In a complete graph",
          teaser: "Compare with the complete graph.",
          level: 1,
          prompt: (p) => T`In the complete graph $K_{${N(p.n)}}$, what is the expected hitting time from $u$ to a specific other vertex $v$?`,
          answer: { type: "number", tol: 0.001, value: (p) => p.n - 1 },
          solution: (p) => T`Each step goes to $v$ with probability $\frac{1}{n-1}$, so the time is geometric with mean $n - 1 = ${N(p.n - 1)}$. Electrically: $R_{\text{eff}}(u,v) = 2/n$ and $2m = n(n-1)$, giving commute time $2(n-1)$, split evenly by symmetry. Many parallel paths mean low resistance.`,
          takeaway: "More parallel routes, lower resistance, shorter commute.",
        },
      ],
    },

    {
      id: "ehrenfest",
      title: "The Ehrenfest urn",
      level: 2,
      gen: (r) => ({ N0: r.pick([10, 20, 30]) }),
      prompt: (p) => T`$${p.N0}$ balls are split between two urns. Each step, a uniformly random ball switches urns. Starting with all balls in urn A, what is the expected number of steps until they are all in urn A again?`,
      answer: { type: "number", tol: 0.001, value: (p) => 2 ** p.N0 },
      hints: [T`The state "which urn each ball is in" does a random walk on the hypercube $\{0,1\}^{N}$.`, T`The hypercube is regular. Use the return-time formula.`],
      solution: (p) => T`Tracking each ball's urn, the process is a random walk on the hypercube $Q_{${p.N0}}$, which is regular, so the stationary distribution is uniform on $2^{${p.N0}}$ states and the expected return time to any state is $2^{${p.N0}} = ${N(2 ** p.N0)}$.

      This was the Ehrenfests' answer to how irreversible processes (gas spreading out) can coexist with recurrent dynamics: the system does return, after a time exponential in the number of particles.`,
      check: (p, r) => {
        const n = 10;
        let tot = 0;
        for (let t = 0; t < 1500; t++) { let a = n, c = 0; do { a += r() < a / n ? -1 : 1; c++; } while (a !== n); tot += c; }
        return { value: (tot / 1500) * 2 ** (p.N0 - 10), tol: 0.08 };
      },
      takeaway: T`Return time to a state $= 1/\pi(\text{state})$; for a regular chain, the number of states.`,
      followups: [
        {
          id: "ehrenfest-half",
          title: "Back to an even split",
          teaser: "How long to return to an even split?",
          level: 2,
          prompt: (p) => T`Now consider only the number of balls in urn A. Starting from an even split ($${p.N0 / 2}$ and $${p.N0 / 2}$), what is the expected time to return to an even split? Use the approximation $\binom{N}{N/2} \approx 2^N/\sqrt{\pi N/2}$.`,
          answer: { type: "number", approx: true, tol: 0.03, value: (p) => 2 ** p.N0 / choose(p.N0, p.N0 / 2) },
          hints: [T`The count in urn A is a Markov chain whose stationary distribution is $\Bin(N, \tfrac12)$.`],
          solution: (p) => T`The stationary probability of an even split is $\binom{N}{N/2}2^{-N} \approx \sqrt{2/(\pi N)}$, so the expected return time is about $\sqrt{\pi N/2} \approx ${N(Math.sqrt((Math.PI * p.N0) / 2), 3)}$ (exactly $2^{${p.N0}}/\binom{${p.N0}}{${p.N0 / 2}} = ${N(2 ** p.N0 / choose(p.N0, p.N0 / 2), 4)}$). Equilibrium states come back quickly; the all-in-one-urn state essentially never does. That's the second law of thermodynamics as a statement about stationary probabilities.`,
          takeaway: "Return times measure how typical a state is.",
        },
      ],
    },
  ],
};
