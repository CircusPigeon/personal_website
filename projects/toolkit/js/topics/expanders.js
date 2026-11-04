import { rng as makeRng } from "../num.js?v=86184b1e253d";
import { fmtTex as N, fmt } from "../format.js?v=86184b1e253d";
import { chart } from "../plot.js?v=86184b1e253d";
import { controls, stats } from "../widgets.js?v=86184b1e253d";

const T = String.raw;

// Adjacency lists on 256 vertices for the playground.
function randomRegular(n, d, r) {
  for (;;) {
    const pts = [];
    for (let v = 0; v < n; v++) for (let i = 0; i < d; i++) pts.push(v);
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
    const adj = Array.from({ length: n }, () => new Set());
    let ok = true;
    for (let i = 0; i < pts.length && ok; i += 2) {
      const u = pts[i], v = pts[i + 1];
      if (u === v || adj[u].has(v)) ok = false;
      else { adj[u].add(v); adj[v].add(u); }
    }
    if (ok) return adj.map((s) => [...s]);
  }
}
const FAMILIES = [
  { id: "rand3", label: "Random 3-regular", color: "var(--s2)", make: (r) => randomRegular(256, 3, r) },
  { id: "rand4", label: "Random 4-regular", color: "var(--s3)", make: (r) => randomRegular(256, 4, r) },
  { id: "cube", label: "Hypercube Q₈", color: "var(--s4)", spec: [6, -8], make: () => Array.from({ length: 256 }, (_, v) => Array.from({ length: 8 }, (_, b) => v ^ (1 << b))) },
  { id: "torus", label: "16 × 16 torus", color: "var(--s5)", spec: [2 + 2 * Math.cos(Math.PI / 8), -4], make: () => Array.from({ length: 256 }, (_, v) => { const x = v % 16, y = v >> 4; return [((x + 1) % 16) + y * 16, ((x + 15) % 16) + y * 16, x + ((y + 1) % 16) * 16, x + ((y + 15) % 16) * 16]; }) },
  { id: "cycle", label: "Cycle C₂₅₆", color: "var(--s7)", spec: [2 * Math.cos(Math.PI / 128), -2], make: () => Array.from({ length: 256 }, (_, v) => [(v + 1) % 256, (v + 255) % 256]) },
];

// The second largest and the smallest adjacency eigenvalue of a regular graph, by power
// iteration on dI ± A away from the all-ones vector.
function extremes(adj, r) {
  const n = adj.length, d = adj[0].length;
  const top = (sign) => {
    let x = Float64Array.from({ length: n }, () => r() - 0.5), est = 0;
    for (let it = 0; it < 400; it++) {
      const m = x.reduce((a, b) => a + b, 0) / n;
      for (let i = 0; i < n; i++) x[i] -= m;
      const len = Math.sqrt(x.reduce((a, b) => a + b * b, 0));
      for (let i = 0; i < n; i++) x[i] /= len;
      const y = new Float64Array(n);
      est = 0;
      for (let i = 0; i < n; i++) { let t = 0; for (const w of adj[i]) t += x[w]; y[i] = d * x[i] + sign * t; est += x[i] * y[i]; }
      x = y;
    }
    return est;
  };
  return [top(1) - d, d - top(-1)];
}

function diameter(adj) {
  let best = 0;
  for (let s = 0; s < adj.length; s++) {
    const dist = new Array(adj.length).fill(-1);
    dist[s] = 0;
    const q = [s];
    for (let i = 0; i < q.length; i++) for (const w of adj[q[i]]) if (dist[w] < 0) { dist[w] = dist[q[i]] + 1; q.push(w); }
    best = Math.max(best, ...dist);
  }
  return best;
}

// Total variation from uniform of the lazy walk from vertex 0, for t = 0, 1, ...
function lazyTV(adj, steps, stopAt = 0) {
  const n = adj.length, d = adj[0].length;
  let p = new Float64Array(n);
  p[0] = 1;
  const out = [];
  for (let t = 0; t <= steps; t++) {
    let tv = 0;
    for (let i = 0; i < n; i++) tv += Math.abs(p[i] - 1 / n);
    out.push(tv / 2);
    if (tv / 2 < stopAt) break;
    const q = new Float64Array(n);
    for (let i = 0; i < n; i++) { q[i] += p[i] / 2; for (const w of adj[i]) q[w] += p[i] / (2 * d); }
    p = q;
  }
  return out;
}

const PETERSEN = (() => {
  const e = [];
  for (let i = 0; i < 5; i++) { e.push([i, (i + 1) % 5]); e.push([i, i + 5]); e.push([5 + i, 5 + ((i + 2) % 5)]); }
  return e;
})();

export default {
  id: "expanders",
  name: "Expanders",
  short: "Expanders",
  area: "graph",
  blurb: "Sparse graphs that act like complete ones. The mixing lemma, Ramanujan graphs, walks that save random bits, and the cut-matching game.",
  seeAlso: ["spectral", "flows", "walks"],
  learn: {
    intro: T`A $d$-regular graph is a good **expander** when every eigenvalue of its adjacency matrix except the top one, $d$, is small. Write $\lambda = \max(|\lambda_2|, |\lambda_n|)$ for the largest of the others in absolute value. An expander family has $d$ fixed and $\lambda \le (1 - \epsilon)d$ for every $n$. Random $d$-regular graphs are expanders with high probability, and explicit constructions exist too.

    The spectral definition matches a combinatorial one through Cheeger's inequality. The **edge expansion** $h(G) = \min_{|S| \le n/2}\frac{|E(S, \bar S)|}{|S|}$ satisfies $\frac{d - \lambda_2}{2} \le h(G) \le \sqrt{2d(d - \lambda_2)}$, so an expander is a sparse graph with no bottleneck. Here $\bar S$ is the complement of $S$ and $E(S, \bar S)$ the set of edges between them. For example, cutting a cycle into two arcs of $\frac n2$ vertices cuts only $2$ edges, so the cycle has $h = \frac4n$ and isn't an expander. It behaves like the complete graph in many ways. Edge counts between any two sets are close to what a random graph would give, the diameter is $O(\log n)$, random walks mix in $O(\log n)$ steps, and a walk's visits to a set concentrate almost like independent samples while using far fewer random bits.`,
    facts: [
      { name: "Expander mixing lemma", tex: T`$$\Big|e(S, T) - \frac{d\,|S|\,|T|}{n}\Big| \le \lambda\sqrt{|S|\,|T|}$$`, when: T`$e(S, T)$ counts adjacent pairs $(s, t) \in S \times T$, so an edge inside $S \cap T$ counts twice. With $S = T$ independent it gives $\alpha(G) \le \frac\lambda d n$, where $\alpha(G)$ is the size of the largest independent set.` },
      { name: "Hoffman's bound", tex: T`$$\alpha(G) \le n\cdot\frac{-\lambda_n}{d - \lambda_n}$$`, when: T`Here $\lambda_n$ is the smallest adjacency eigenvalue of the $d$-regular graph. It uses only that eigenvalue, and it's often exact on symmetric graphs.` },
      { name: "Alon–Boppana", tex: T`$$\lambda_2 \ge 2\sqrt{d - 1} - o(1) \quad \text{as } n \to \infty$$`, when: T`Graphs with $\lambda \le 2\sqrt{d - 1}$ are called Ramanujan. Bipartite ones exist for every $d$ (Marcus, Spielman and Srivastava), and random $d$-regular graphs come within any $\epsilon$ (Friedman).` },
      { name: "Walks on expanders", tex: T`$$\begin{aligned} \Big\|\Big(\frac Ad\Big)^t p - u\Big\|_2 &\le \Big(\frac\lambda d\Big)^t \\ \Pr[\text{walk stays in } B] &\le \Big(\mu + \frac\lambda d\Big)^t \end{aligned}$$`, when: T`Here $p$ is any starting distribution and $u$ is uniform. In the second bound the walk takes $t$ steps from a uniformly random vertex, and $B$ has density $\mu$. The walk costs $\log_2 n + t\log_2 d$ random bits rather than $t\log_2 n$.` },
      { name: "Cut-matching game", tex: T`$$\begin{gathered} O(\log^2 n) \text{ rounds} \\ \implies \text{the matchings form an expander} \end{gathered}$$`, when: T`This is Khandekar, Rao and Vazirani's game. Each round costs one single-commodity max flow, which gives an $O(\log^2 n)$ approximation to sparsest cut in nearly linear time. A better cut player from Orecchia, Schulman, Vazirani and Vishnoi gives $O(\log n)$.` },
    ],
    sections: [
      {
        title: "Worked example, the Petersen graph",
        body: T`The Petersen graph is $3$-regular on $10$ vertices, with adjacency eigenvalues $3$, then $1$ five times and $-2$ four times. So $\lambda = 2$.

        <ul>
          <li><b>Independent sets.</b> The mixing lemma with $S = T$ independent gives $0 \ge \frac{3|S|^2}{10} - 2|S|$, so $|S| \le 6$. Hoffman's bound with $\lambda_n = -2$ gives $10\cdot\frac25 = 4$, which is exact.</li>
          <li><b>Edge counts.</b> Between the outer $5$-cycle and the inner pentagram, the lemma predicts $\frac{3\cdot5\cdot5}{10} = 7.5$ with error at most $2\cdot5 = 10$, and the truth is $5$. On ten vertices the bound says little. It only bites when $\sqrt{|S|\,|T|}$ is well above $\frac\lambda d n$.</li>
          <li><b>Diameter.</b> Any vertex has $3$ neighbours and then $6$ more vertices at distance $2$, which covers all $10$. So the diameter is $2$, meeting the Moore bound $1 + d + d(d - 1) = 10$. No $3$-regular graph at this size expands faster.</li>
        </ul>`,
      },
      {
        title: "Why the mixing lemma holds",
        body: T`Split the indicator vectors into their averages and the rest. Write $\one_S = \frac{|S|}{n}\one + x$ and $\one_T = \frac{|T|}{n}\one + y$ with $x, y \perp \one$. Since $A\one = d\one$,
        $$e(S, T) = \one_S^\top A\,\one_T = \frac{d\,|S|\,|T|}{n} + x^\top Ay.$$
        On the space orthogonal to $\one$, $A$ has norm $\lambda$, so $|x^\top Ay| \le \lambda\|x\|\|y\|$. Also $\|x\|^2 = |S|\big(1 - \frac{|S|}{n}\big) \le |S|$, which finishes the proof, and keeping that factor gives a slightly sharper bound.

        The same split proves the walk bound. The part of a distribution orthogonal to uniform shrinks by a factor of $\frac\lambda d$ on every step, and the uniform part stays put.`,
      },
      {
        title: "Saving random bits with a walk",
        body: T`Take an algorithm with one-sided error $\frac12$ that uses $r$ random bits. Repeating it $t$ times gives error $2^{-t}$ at a cost of $rt$ bits. Instead, put a $d$-regular expander on the $2^r$ possible seeds, take a walk of $t$ steps and run the algorithm on every seed visited.

        The bad seeds have density at most $\frac12$, so the walk stays among them with probability at most $\big(\frac12 + \frac\lambda d\big)^t$, which is still exponentially small. The walk costs only $r + t\log_2 d$ bits, so each extra factor of error costs a constant number of bits rather than $r$ of them. The expander Chernoff bound of Gillman extends this from hitting a set to the full concentration of the fraction of time spent in it.`,
      },
      {
        title: "The cut-matching game",
        body: T`Khandekar, Rao and Vazirani approximate sparsest cut with single-commodity flows through a game on $n$ vertices. In each round the **cut player** picks a bisection $(S, \bar S)$, and the **matching player** answers with a perfect matching between $S$ and $\bar S$. Let $H$ be the union of all the matchings so far. The cut player wins if $H$ becomes an expander.

        In the algorithm, the matching player is a max flow in the input graph $G$. Attach a source to $S$ and a sink to $\bar S$ with capacity $1$ per vertex, and give the edges of $G$ capacity $c$. Either the flow routes a perfect matching with congestion $c$, or its min cut is a cut of $G$ with sparsity about $\frac1c$ or less, and we're done.

        If $T$ rounds all succeed, each edge of $H$ is a path in $G$ and each edge of $G$ lies on at most $cT$ of those paths. Every edge of $H$ crossing a cut has its path crossing that cut too, so $|E_H(S, \bar S)| \le cT\,|E_G(S, \bar S)|$ for every $S$. So $h(G) \ge \frac{h(H)}{cT}$. A cut player based on random walks over the matchings wins in $T = O(\log^2 n)$ rounds. That gives an $O(\log^2 n)$ approximation from $O(\log^2 n)$ max flows, with no multicommodity flow at all.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>$\lambda$ takes absolute values.</b> A bipartite graph has eigenvalue $-d$, so $\lambda = d$ and a simple walk never mixes, even when $\lambda_2$ is small. Use $\lambda_2$ for expansion and $\lambda$ for mixing, or make the walk lazy.</li>
          <li><b>Degree matters.</b> The hypercube $Q_d$ has edge expansion $1$, but $d = \log_2 n$ and $\frac{d - \lambda_2}{d} = \frac2d \to 0$. It isn't a constant-degree expander.</li>
          <li><b>The mixing lemma counts ordered pairs.</b> When $S$ and $T$ overlap, an edge inside $S \cap T$ counts twice.</li>
          <li><b>Alon–Boppana is asymptotic.</b> Small graphs can beat $2\sqrt{d - 1}$. The complete graph $K_{d+1}$ has $\lambda = 1$.</li>
          <li><b>The hitting bound needs a random start.</b> From a fixed vertex, take a few steps first to mix, or pay a factor that depends on $n$.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "How fast walks forget where they started",
      caption: T`Each curve is the total variation distance from uniform of a lazy walk from one vertex, on a graph with $256$ vertices. A random $3$-regular graph beats the torus even though the torus has the larger degree, because the torus is still a low-dimensional shape. The cycle has barely started. Pick a graph to see its spectral gap, which sets the slope of its curve on this log scale.`,
      mount(el) {
        let which = "rand3", seed = 7, data;
        const options = FAMILIES.map((f) => [f.id, f.label]);
        controls(el, [
          { id: "g", type: "select", label: "stats for", options, value: which },
          { id: "new", type: "button", label: "New random graphs", onClick: () => { seed++; build(); } },
        ], (v) => { which = v.g; show(); });
        const ch = chart(el, { height: 250, x: { min: 0, max: 300 }, y: { min: 1e-4, max: 1, log: true }, series: [] });
        const st = stats(el, [{ id: "gap", label: "λ₂ / d" }, { id: "two", label: "λ / d" }, { id: "rate", label: "Lazy rate (1 + λ₂/d) / 2" }, { id: "tv", label: "Steps to TV < 0.01" }, { id: "diam", label: "Diameter" }]);
        function build() {
          const r = makeRng(seed * 7919);
          data = FAMILIES.map((f) => {
            const adj = f.make(r), d = adj[0].length;
            const [l2, ln] = f.spec || extremes(adj, r);
            return { f, adj, d, l2, lam: Math.max(Math.abs(l2), Math.abs(ln)), curve: lazyTV(adj, 300), diam: diameter(adj) };
          });
          ch.update({
            x: { min: 0, max: 300, label: "steps of the lazy walk", name: "t" },
            y: { min: 1e-4, max: 1, log: true, label: "distance from uniform", name: "TV" },
            series: data.map((g) => ({ label: g.f.label, color: g.f.color, type: "line", data: g.curve.map((v, t) => [t, Math.max(v, 1e-9)]) })),
          });
          show();
        }
        function show() {
          const g = data.find((x) => x.f.id === which);
          if (g.tv == null) g.tv = lazyTV(g.adj, 200000, 0.01).length - 1;
          st.update({ gap: fmt(g.l2 / g.d, 3), two: fmt(g.lam / g.d, 3), rate: fmt((1 + g.l2 / g.d) / 2, 3), tv: `${g.tv}`, diam: `${g.diam}` });
        }
        build();
      },
    },
    thumbs: [
      T`To show that edges are well spread, use the mixing lemma. It turns a spectral gap into edge counts between any two sets.`,
      T`To bound an independent set, use Hoffman's bound with the smallest eigenvalue. The mixing lemma is simpler but weaker.`,
      T`When independent samples cost too many random bits, walk on an expander instead and pay $\log_2 d$ bits per step.`,
      T`To certify expansion with flows, embed a known expander with low congestion. Expansion transfers, divided by the congestion.`,
    ],
    uses: [
      T`<b>Derandomization.</b> Walks on expanders amplify success with few random bits, and Reingold decided undirected connectivity in log space by turning any graph into an expander with the zig-zag product.`,
      T`<b>Codes.</b> Expander codes (Sipser and Spielman) decode in linear time, and good low-density parity-check codes are built on expanders.`,
      T`<b>Graph algorithms.</b> Expander decompositions split any graph into expanders with few edges between them, the basis of recent almost-linear time algorithms for flow and dynamic connectivity.`,
      T`<b>Complexity.</b> Dinur's proof of the PCP theorem amplifies the gap by walking on an expander.`,
    ],
    refs: [
      { title: "Expander Graphs and Their Applications", by: "Shlomo Hoory, Nathan Linial and Avi Wigderson", year: 2006, url: "https://www.cs.huji.ac.il/~nati/PAPERS/expander_survey.pdf", note: T`The standard survey, covering the mixing lemma, Alon–Boppana, explicit constructions and uses in complexity.` },
      { title: "Pseudorandomness", by: "Salil Vadhan", year: 2012, url: "https://people.seas.harvard.edu/~salil/pseudorandomness/", note: T`Chapter 4 is about expanders as pseudorandom objects, including walks that save random bits.` },
      { title: "Graph Partitioning Using Single Commodity Flows", by: "Rohit Khandekar, Satish Rao and Umesh Vazirani", year: 2009, note: T`The paper behind the cut-matching game, in the Journal of the ACM.` },
    ],
  },

  problems: [
    {
      id: "indep",
      title: "No large independent set",
      level: 1,
      gen: (r) => r.pick([{ d: 20, lam: 9 }, { d: 50, lam: 15 }]),
      prompt: (p) => T`A $${p.d}$-regular graph on $1000$ vertices has every eigenvalue other than $${p.d}$ at most $\lambda = ${p.lam}$ in absolute value. What upper bound does the expander mixing lemma give on the size of an independent set?`,
      answer: { type: "number", value: (p) => (p.lam * 1000) / p.d },
      hints: [
        T`Apply the lemma with $S = T$ an independent set, so that $e(S, S) = 0$.`,
        T`That gives $\frac{d|S|^2}{n} \le \lambda|S|$. Divide by $|S|$.`,
      ],
      solution: (p) => T`$|S| \le \frac\lambda d n = \frac{${p.lam}}{${p.d}}\cdot1000 = ${(p.lam * 1000) / p.d}$. A random $${p.d}$-regular graph has largest independent set around $\frac{2\ln d}{d}n \approx ${Math.round((2 * Math.log(p.d) * 1000) / p.d / 10) * 10}$, so the bound is within a small factor. An independent set is the extreme case of a set with too few internal edges, and the lemma says such sets can't be large.`,
      takeaway: T`An expander has no independent set larger than $\frac\lambda dn$.`,
      followups: [
        {
          id: "hoffman",
          title: "A sharper bound from the smallest eigenvalue",
          teaser: "Hoffman's bound on a Paley graph.",
          level: 2,
          prompt: () => T`The Paley graph on $49$ vertices is $24$-regular, with other eigenvalues $3$ and $-4$. What does Hoffman's bound give for its largest independent set?`,
          answer: { type: "number", int: true, value: () => 7, traps: [{ value: () => 8, say: T`That's the mixing lemma, $\frac{4\cdot49}{24} \approx 8.2$. Hoffman's bound is sharper.` }] },
          hints: [T`Hoffman's bound is $n\cdot\frac{-\lambda_n}{d - \lambda_n}$, with $\lambda_n = -4$ the smallest eigenvalue.`],
          solution: () => T`$49\cdot\frac{4}{24 + 4} = 7$. It's exact. The vertices are $\F_{49}$ with $x \sim y$ when $x - y$ is a nonzero square. Every element of $\F_7$ is a square in $\F_{49}$, so $\F_7$ is a clique, and multiplying it by a non-square turns it into an independent set of size $7$. In general, Paley graphs have $\alpha \le \sqrt q$ this way.`,
          takeaway: "Hoffman's bound uses only the smallest eigenvalue, and on symmetric graphs it's often exact.",
        },
      ],
    },

    {
      id: "ramanujan",
      title: "How small can the second eigenvalue be?",
      level: 1,
      gen: (r) => ({ d: r.pick([3, 4, 6, 10, 17]) }),
      prompt: (p) => T`For very large $n$, about how small can the second eigenvalue $\lambda_2$ of a $${p.d}$-regular graph on $n$ vertices be?`,
      answer: { type: "number", approx: true, value: (p) => 2 * Math.sqrt(p.d - 1), traps: [{ value: (p) => 2 * Math.sqrt(p.d), say: T`Close, but the bound is $2\sqrt{d - 1}$. From a vertex of the $d$-regular tree, walking away from the root has $d - 1$ choices.` }] },
      hints: [
        T`This is the Alon–Boppana bound. It compares closed walks in the graph with closed walks in the infinite $d$-regular tree.`,
        T`The infinite $d$-regular tree has spectral radius $2\sqrt{d - 1}$.`,
      ],
      solution: (p) => T`$\lambda_2 \ge 2\sqrt{${p.d - 1}} - o(1) \approx ${N(2 * Math.sqrt(p.d - 1), 3)}$. Every $d$-regular graph looks locally like a tree, or has even more short cycles, so it has at least as many closed walks as the tree. Those walks force a large second eigenvalue. Graphs that meet the bound are Ramanujan, and a random $d$-regular graph is nearly one.`,
      takeaway: T`Alon–Boppana says $\lambda_2 \ge 2\sqrt{d - 1} - o(1)$, so Ramanujan graphs are the best possible expanders.`,
    },

    {
      id: "moore",
      title: "The smallest possible diameter",
      level: 2,
      prompt: () => T`Counting vertices by their distance from a fixed vertex, what is the smallest diameter a $3$-regular graph on $10^6$ vertices could have?`,
      answer: {
        type: "number", int: true,
        value: () => { let k = 0; while (3 * 2 ** k - 2 < 1e6) k++; return k; },
        traps: [{ value: () => 20, say: T`$\log_2 10^6 \approx 20$ forgets that the first step has $3$ choices, not $2$.` }],
      },
      hints: [
        T`From a vertex there are at most $3$ vertices at distance $1$, at most $6$ at distance $2$, and at most $3\cdot2^{k-1}$ at distance $k$.`,
        T`So at most $1 + 3(2^k - 1) = 3\cdot2^k - 2$ vertices lie within distance $k$. Find the first $k$ where that reaches $10^6$.`,
      ],
      solution: () => T`$3\cdot2^{18} - 2 = 786430$ is too small, and $3\cdot2^{19} - 2 = 1572862$ is enough, so the diameter is at least $19$. Expanders nearly reach this. A random $3$-regular graph has diameter about $\log_2 n + \log_2\log_2 n$, only a few more steps. A cycle on the same vertices has diameter $500000$. Logarithmic diameter is what constant degree allows, and expanders achieve it.`,
      takeaway: T`Constant degree forces diameter at least about $\log n$, and expanders come close to that.`,
    },

    {
      id: "mixsteps",
      title: T`From an $\ell_2$ bound to total variation`,
      level: 2,
      prompt: () => T`A walk runs on a regular graph with $n = 10^6$ vertices and $\frac\lambda d = 0.6$, from a fixed start. How many steps does the $\ell_2$ bound guarantee are enough to get within total variation distance $0.01$ of uniform?`,
      answer: {
        type: "number", int: true,
        value: () => { let t = 0; while (500 * 0.6 ** t > 0.01) t++; return t; },
        traps: [{ value: () => { let t = 0; while (0.6 ** t > 0.01) t++; return t; }, say: T`That treats the $\ell_2$ distance as if it were total variation. Converting costs a factor of $\frac{\sqrt n}{2}$.` }],
      },
      hints: [
        T`The $\ell_2$ distance after $t$ steps is at most $0.6^t$. By Cauchy–Schwarz, $\|v\|_1 \le \sqrt n\|v\|_2$, and total variation is half the $\ell_1$ distance.`,
        T`So you need $\frac{\sqrt n}{2}\cdot0.6^t = 500\cdot0.6^t \le 0.01$, that is $\big(\frac53\big)^t \ge 5\times10^4$.`,
      ],
      solution: () => T`$t \ge \frac{\ln(5\times10^4)}{\ln(5/3)} = \frac{10.82}{0.511} \approx 21.2$, so $22$ steps. The factor $\sqrt n$ looks expensive, but it costs only about $\frac12\log n$ extra steps, because the error shrinks geometrically. That's why mixing takes $O(\log n)$ steps on an expander, with the $\log n$ coming entirely from this conversion.`,
      takeaway: T`Converting $\ell_2$ to total variation costs a factor $\frac{\sqrt n}{2}$, which adds only $O(\log n)$ steps.`,
    },

    {
      id: "amplify",
      title: "Random bits for an error of one in a million",
      level: 2,
      prompt: () => T`An algorithm with one-sided error $\frac12$ uses $100$ random bits. To reach error at most $2^{-20}$, you walk on a $64$-regular expander on $\{0, 1\}^{100}$ with $\frac\lambda d = \frac14$. You take $t$ steps from a uniformly random seed and run the algorithm on every seed you visit. All of them are bad with probability at most $\big(\frac12 + \frac14\big)^t$. How many random bits does this use?`,
      answer: {
        type: "number", int: true,
        value: () => { let t = 0; while (0.75 ** t > 2 ** -20) t++; return 100 + 6 * t; },
        traps: [
          { value: () => 2000, say: T`That's $20$ independent repetitions at $100$ bits each. The point of the walk is to use far fewer.` },
          { value: () => 388, say: T`With $t = 48$, $\big(\frac34\big)^{48} \approx 2^{-19.9}$, which just misses.` },
        ],
      },
      hints: [
        T`You need $\big(\frac34\big)^t \le 2^{-20}$, so $t \ge \frac{20}{\log_2(4/3)}$, with $\log_2\frac43 \approx 0.415$.`,
        T`The start costs $100$ bits, and each step picks one of $64$ neighbours.`,
      ],
      solution: () => T`$t \ge \frac{20}{0.415} \approx 48.2$, so $t = 49$. The start costs $100$ bits and each step costs $\log_2 64 = 6$, for a total of $100 + 49\cdot6 = 394$ bits, against $2000$ for independent runs. The walk needs more runs, $50$ rather than $20$, but far less randomness. Getting $\frac\lambda d = \frac14$ requires degree at least about $64$, since $\frac{2\sqrt{63}}{64} \approx 0.248$.`,
      takeaway: T`A walk on an expander trades a few more runs for much less randomness, about $r + O(k)$ bits for error $2^{-k}$.`,
    },

    {
      id: "cutmatch",
      title: "Expansion through an embedding",
      level: 2,
      prompt: () => T`In the cut-matching game on a graph $G$, the matching player routes each round's matching in $G$ with congestion at most $4$. After $50$ rounds, the union $H$ of the matchings has edge expansion at least $\frac12$. What lower bound on the edge expansion of $G$ follows?`,
      answer: {
        type: "number",
        value: () => 1 / 400,
        traps: [{ value: () => 1 / 8, say: T`That accounts for the congestion of one round. Over $50$ rounds the paths pile up to congestion $200$.` }],
      },
      hints: [
        T`Each edge of $H$ is a path in $G$, and over all the rounds each edge of $G$ lies on at most $4\cdot50 = 200$ of these paths.`,
        T`Fix a set $S$. If an edge of $H$ crosses $(S, \bar S)$, its path in $G$ must cross it too. Compare $|E_H(S, \bar S)|$ with $|E_G(S, \bar S)|$.`,
      ],
      solution: () => T`For every $S$, $|E_H(S, \bar S)| \le 200\,|E_G(S, \bar S)|$. So $\frac{|E_G(S, \bar S)|}{|S|} \ge \frac{1}{200}\cdot\frac{|E_H(S, \bar S)|}{|S|} \ge \frac{1}{200}\cdot\frac12 = \frac1{400}$. So $h(G) \ge 0.0025$. This is the certificate behind the game. Once $H$ is an expander, a low-congestion embedding proves that $G$ has no sparse cut.`,
      takeaway: T`If $H$ embeds in $G$ with congestion $C$, then $h(G) \ge \frac{h(H)}{C}$.`,
    },

    {
      id: "petersencut",
      title: "The maximum cut of the Petersen graph",
      level: 3,
      prompt: () => T`The Petersen graph has $15$ edges and Laplacian eigenvalues $0$, then $2$ five times and $5$ four times. What is the size of its maximum cut?`,
      answer: {
        type: "number", int: true,
        value: () => 12,
        traps: [
          { value: () => 15, say: "That would make the graph bipartite, but it has 5-cycles, and every odd cycle has an edge that isn't cut." },
          { value: () => 12.5, say: "That's the eigenvalue bound. A cut has a whole number of edges." },
          { value: () => 13, say: "The eigenvalue bound rules this out." },
        ],
      },
      hints: [
        T`Label the two sides of a cut by $x \in \{\pm1\}^{10}$. An edge contributes $(x_u - x_v)^2 = 4$ when it's cut and $0$ otherwise, so the cut has $\frac14x^\top Lx$ edges.`,
        T`So the cut is at most $\frac14\lambda_{\max}(L)\|x\|^2 = \frac14\cdot5\cdot10 = 12.5$. Now try to find a cut that gets as close to this as a whole number can.`,
      ],
      solution: () => T`The eigenvalue bound gives at most $12.5$, so at most $12$. To reach it, number the outer cycle $0, \ldots, 4$ and the inner vertices $5, \ldots, 9$, with spokes from $i$ to $i + 5$ and inner edges from $5 + i$ to $5 + ((i + 2) \bmod 5)$. The set $\{2, 4, 5, 6\}$ cuts every edge except $01$, $38$ and $79$, which is $12$ edges. So the maximum cut is $12$. On a vertex-transitive graph like this one, the bound $\frac n4\lambda_{\max}(L)$ equals the value of the Goemans–Williamson semidefinite program (Delorme and Poljak), so here the SDP is off by only $\frac12$.`,
      takeaway: T`For $x \in \{\pm1\}^n$ a cut is $\frac14x^\top Lx$, so max cut is at most $\frac n4\lambda_{\max}(L)$. Rounding down and showing a matching cut can settle it exactly.`,
      check: () => { let best = 0; for (let m = 0; m < 1024; m++) { let c = 0; for (const [u, v] of PETERSEN) if (((m >> u) & 1) !== ((m >> v) & 1)) c++; best = Math.max(best, c); } return { value: best, tol: 1e-9 }; },
    },
  ],
};
