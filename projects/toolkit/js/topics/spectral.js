import { symEigen } from "../num.js?v=6062a1f3a54a";
import { fmtTex as N, fmt } from "../format.js?v=6062a1f3a54a";
import { chart } from "../plot.js?v=6062a1f3a54a";
import { curves, pairedBars } from "../viz/pics.js?v=6062a1f3a54a";
import { controls, stats, div } from "../widgets.js?v=6062a1f3a54a";
import { GRAPHS, drawGraph, spectrum, sweep, diverging } from "../viz/graphs.js?v=6062a1f3a54a";

const T = String.raw;

// small components for the "count the components" problem
const PIECES = {
  K1: { n: 1, e: [] },
  K2: { n: 2, e: [[0, 1]] },
  K3: { n: 3, e: [[0, 1], [1, 2], [0, 2]] },
  P3: { n: 3, e: [[0, 1], [1, 2]] },
  C4: { n: 4, e: [[0, 1], [1, 2], [2, 3], [3, 0]] },
  K4: { n: 4, e: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] },
  S3: { n: 4, e: [[0, 1], [0, 2], [0, 3]] },
};
function unionSpectrum(names) {
  let n = 0;
  const edges = [];
  for (const nm of names) { for (const [u, v] of PIECES[nm].e) edges.push([n + u, n + v]); n += PIECES[nm].n; }
  const L = Array.from({ length: n }, () => new Array(n).fill(0));
  for (const [u, v] of edges) { L[u][v]--; L[v][u]--; L[u][u]++; L[v][v]++; }
  return symEigen(L).values.map((x) => (Math.abs(x) < 1e-9 ? 0 : x));
}

export default {
  id: "spectral",
  name: "Spectral graph theory",
  short: "Spectral graphs",
  area: "graph",
  blurb: "Eigenvalues of the Laplacian count components, measure bottlenecks (Cheeger), count spanning trees, and control mixing.",
  seeAlso: ["walks", "highdim", "fourier"],
  learn: {
    intro: T`The Laplacian of a graph, $L = D - A$, is the matrix of the quadratic form
    $$x^\top L x = \sum_{\{u,v\} \in E}(x_u - x_v)^2,$$
    which measures how much a labelling $x$ of the vertices varies across edges. Its eigenvalues $0 = \lambda_1 \le \lambda_2 \le \dots \le \lambda_n$ describe the graph's shape. Eigenvectors with small eigenvalues are "smooth" labellings that barely change across edges, and they can only exist if the graph has few edges between some large pieces. So $\lambda_2$ measures connectivity: it is $0$ exactly when the graph is disconnected, and small exactly when there is a sparse cut (Cheeger's inequality).

    The **normalized Laplacian** $\mathcal L = I - D^{-1/2}AD^{-1/2}$ has eigenvalues in $[0, 2]$ and is the one that governs random walks: the lazy walk's distance to stationarity decays like $(1 - \lambda_2(\mathcal L)/2)^t$.`,
    facts: [
      { name: "Variational characterization", tex: T`$$\lambda_2 = \min_{x \perp \one,\ x \ne 0}\frac{\sum_{uv\in E}(x_u - x_v)^2}{\sum_v x_v^2}$$`, when: T`Plugging in any test vector gives an upper bound on $\lambda_2$ (Courant–Fischer).` },
      { name: "Components and bipartiteness", tex: T`$$\#\{i : \lambda_i(L) = 0\} = \#\text{components}, \qquad \lambda_n(\mathcal L) = 2 \iff \text{some component is bipartite}$$` },
      { name: "Cheeger's inequality", tex: T`$$\frac{\lambda_2(\mathcal L)}{2} \le \phi(G) \le \sqrt{2\lambda_2(\mathcal L)}, \qquad \phi(G) = \min_{\operatorname{vol}(S) \le \operatorname{vol}(V)/2}\frac{|E(S, \bar S)|}{\operatorname{vol}(S)}$$`, when: "A sweep cut along the second eigenvector achieves the upper bound: that's spectral partitioning." },
      { name: "Matrix-tree theorem", tex: T`$$\#\text{spanning trees} = \frac1n\prod_{i=2}^n\lambda_i(L)$$`, when: T`Gives Cayley's $n^{n-2}$ for $K_n$ immediately.` },
      { name: "Spectra to know", tex: T`$$K_n: 0, n^{(n-1)} \quad C_n: 2 - 2\cos\tfrac{2\pi k}{n} \quad P_n: 2 - 2\cos\tfrac{\pi k}{n} \quad Q_d: 2i \text{ with mult. } \tbinom di \quad K_{a,b}: 0, a^{(b-1)}, b^{(a-1)}, a+b$$`, when: "Unnormalized Laplacian eigenvalues; superscripts are multiplicities." },
    ],
    sections: [
      {
        title: "Why small λ₂ means a bottleneck, and back",
        body: T`<b>Easy direction.</b> Given a cut $(S, \bar S)$, the vector that is $\frac{1}{|S|}$ on $S$ and $-\frac{1}{|\bar S|}$ on $\bar S$ is orthogonal to $\one$ and changes only across cut edges, so its Rayleigh quotient is small when the cut is sparse. Hence a sparse cut forces a small $\lambda_2$.

        <b>Hard direction.</b> Given an eigenvector with small $\lambda_2$, sort the vertices by their value and try every prefix as $S$ (the sweep). Cheeger's inequality says one of these cuts has conductance at most $\sqrt{2\lambda_2}$. The square root is necessary: the cycle has $\lambda_2 \approx 2\pi^2/n^2$ but conductance $2/n$.`,
      },
    ],
    playground: {
      title: "Eigenvalues and the Fiedler vector",
      caption: T`Vertices coloured by the second eigenvector of the normalized Laplacian (blue positive, red negative). Below: the full spectrum, and the best sweep cut along that vector against Cheeger's bounds. Clusters joined by a few edges give a tiny $\lambda_2$ and a clean split; the hypercube and complete graph have no bottleneck.`,
      mount(el) {
        const options = [["clusters", "Two clusters"], ["barbell", "Barbell"], ["cycle", "Cycle"], ["path", "Path"], ["grid", "Grid"], ["hypercube", "Hypercube"], ["complete", "Complete"], ["petersen", "Petersen"], ["tree", "Binary tree"], ["lollipop", "Lollipop"], ["star", "Star"]];
        let key = "clusters";
        controls(el, [{ id: "g", type: "select", label: "graph", options, value: key }], (v) => { key = v.g; draw(); });
        const box = div(el, "");
        const ch = chart(el, { height: 150, x: { min: 0, max: 2 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "l2", label: "λ₂ (normalized)" }, { id: "phi", label: "Best sweep cut φ" }, { id: "ch", label: "Cheeger: λ₂/2 ≤ φ ≤ √(2λ₂)" }, { id: "lmax", label: "λ_max" }]);
        function draw() {
          const G = GRAPHS[key]();
          const { values, vectors } = spectrum(G, true);
          // Fiedler vector of the normalized Laplacian, mapped back to x = D^{-1/2} y
          const y = vectors[1];
          const x = y.map((v, i) => v / Math.sqrt(G.deg[i] || 1));
          const mx = Math.max(...x.map(Math.abs)) || 1;
          box.innerHTML = "";
          const view = drawGraph(box, G, { height: 260 });
          view.color((i) => diverging(x[i] / mx));
          const sw = sweep(G, x);
          view.edgeStyle(([u, v]) => sw.S.has(u) !== sw.S.has(v));
          const l2 = values[1];
          ch.update({
            x: { min: -0.05, max: 2.05, label: "eigenvalues of the normalized Laplacian", name: "λ" },
            y: { min: 0, max: 1, ticks: [] },
            series: [{ label: "eigenvalue", color: "var(--s7)", type: "dots", data: values.map((v) => [Math.max(0, v), 0.5]) }],
            marks: [{ type: "vline", x: l2, label: `λ₂ = ${fmt(l2, 3)}`, color: "var(--s2)" }],
          });
          st.update({ l2: fmt(l2, 3), phi: fmt(sw.phi, 3), ch: `${fmt(l2 / 2, 3)} ≤ ${fmt(sw.phi, 3)} ≤ ${fmt(Math.sqrt(2 * l2), 3)}`, lmax: fmt(values[values.length - 1], 3) });
        }
        draw();
      },
    },
    thumbs: [
      T`To upper-bound $\lambda_2$, guess a test vector: $\pm1$ on two halves, or a linear ramp along a long path.`,
      T`To lower-bound $\lambda_2$ (show expansion), you need structure: symmetry (compute the spectrum exactly), or Cheeger with a conductance bound, or a canonical-paths argument.`,
      T`Bottleneck $\leftrightarrow$ small $\lambda_2$ $\leftrightarrow$ slow mixing. Relaxation time is $1/\lambda_2$ (up to the lazy factor $2$); mixing time is that times $O(\log n)$.`,
      T`$\lambda_2 \approx \phi^2$ (paths, cycles: one-dimensional) and $\lambda_2 \approx \phi$ (hypercubes, expanders) are both possible; Cheeger can't be improved at either end.`,
    ],
    uses: [
      T`<b>Spectral partitioning and clustering:</b> sweep cuts along eigenvectors (Shi–Malik normalized cuts, spectral clustering).`,
      T`<b>Expanders:</b> $d$-regular graphs with $\lambda_2$ bounded away from $0$; the expander mixing lemma and derandomization.`,
      T`<b>Mixing times:</b> Markov chain Monte Carlo analysis via spectral gaps.`,
      T`<b>Laplacian solvers:</b> nearly linear time solvers (Spielman–Teng) for $Lx = b$, powering fast max-flow and electrical computations.`,
    ],
  },

  problems: [
    {
      id: "components",
      title: "Reading components off a spectrum",
      level: 1,
      gen: (r) => {
        const names = [];
        const k = r.int(2, 4);
        for (let i = 0; i < k; i++) names.push(r.pick(Object.keys(PIECES)));
        return { names, ev: unionSpectrum(names) };
      },
      prompt: (p) => T`A graph's Laplacian $L = D - A$ has eigenvalues (rounded) $${p.ev.map((x) => (x === 0 ? "0" : N(x, 3))).join(",\\ ")}$. How many connected components does the graph have?`,
      answer: { type: "number", int: true, value: (p) => p.ev.filter((x) => x === 0).length },
      hints: [T`If $Lx = 0$ then $x^\top Lx = \sum_{uv\in E}(x_u - x_v)^2 = 0$. What does that force?`],
      solution: (p) => T`$x^\top Lx = 0$ forces $x$ to be constant on each component, so the null space of $L$ is spanned by the indicators of the components and the multiplicity of $0$ is the number of components: here $${p.ev.filter((x) => x === 0).length}$. (These eigenvalues came from a graph made of pieces $${p.names.map((s) => s.replace(/(\D+)(\d+)/, "$1_{$2}")).join(" \\cup ")}$, where $S_3$ is a star with three leaves.) The spectrum of a disjoint union is the union of the spectra.`,
      takeaway: "Multiplicity of eigenvalue 0 = number of components.",
      followups: [
        {
          id: "bipartite",
          title: "The other end of the spectrum",
          teaser: "What does the top of the spectrum tell you?",
          level: 2,
          prompt: () => T`The normalized Laplacian $\mathcal L = I - D^{-1/2}AD^{-1/2}$ of a connected graph has largest eigenvalue exactly $2$. What can you conclude?`,
          answer: { type: "choice", options: () => ["The graph is bipartite", "The graph is regular", "The graph is a tree", "The graph has a vertex of degree 1"], correct: () => 0, why: [null, T`Regular non-bipartite graphs (e.g. $K_3$) have $\lambda_{\max} < 2$.`, T`Every tree is bipartite, but so is $C_4$, which isn't a tree and also has $\lambda_{\max} = 2$.`, T`$C_4$ has $\lambda_{\max} = 2$ and no degree-1 vertex.`] },
          solution: () => T`$2 - \lambda$ is an eigenvalue of $I + D^{-1/2}AD^{-1/2}$, whose quadratic form in terms of $x = D^{-1/2}y$ is $\sum_{uv\in E}(x_u + x_v)^2$. This is $0$ iff $x_u = -x_v$ across every edge, i.e. a $\pm$ labelling with every edge between the two classes: a bipartition. For random walks this is the periodicity obstruction: on a bipartite graph the walk alternates sides and never converges, which is why we use lazy walks.`,
          takeaway: T`$\lambda_{\max}(\mathcal L) = 2$ iff bipartite (component).`,
        },
      ],
    },

    {
      id: "trees",
      title: "Spanning trees of the cube",
      level: 2,
      prompt: () => T`The 3-dimensional cube graph $Q_3$ has Laplacian eigenvalues $0, 2, 2, 2, 4, 4, 4, 6$. How many spanning trees does it have?`,
      answer: { type: "number", int: true, value: () => 384, traps: [{ value: () => 2 * 2 * 2 * 4 * 4 * 4 * 6, say: T`Divide by $n = 8$: the matrix-tree theorem is $\frac1n\prod_{i\ge2}\lambda_i$.` }] },
      hints: [T`Matrix-tree theorem: $\tau(G) = \frac1n\prod_{i=2}^n\lambda_i$.`],
      solution: () => T`$\frac18\cdot 2^3\cdot 4^3\cdot 6 = \frac{8\cdot 64\cdot 6}{8} = 384$. In general $Q_d$ has eigenvalue $2i$ with multiplicity $\binom di$, so $\tau(Q_d) = 2^{-d}\prod_{i=1}^d(2i)^{\binom di}$; for $Q_4$ that's $42{,}467{,}328$.`,
      takeaway: "Counting spanning trees is a determinant: multiply the nonzero eigenvalues, divide by n.",
      followups: [
        {
          id: "cayley",
          title: "Cayley's formula",
          teaser: "The complete graph, in one line.",
          level: 1,
          gen: (r) => ({ n: r.pick([4, 5, 6, 10]) }),
          prompt: (p) => T`The Laplacian of $K_{${p.n}}$ has eigenvalues $0$ and $${p.n}$ (with multiplicity $${p.n - 1}$). How many spanning trees does $K_{${p.n}}$ have?`,
          answer: { type: "number", int: true, value: (p) => Math.pow(p.n, p.n - 2) },
          solution: (p) => T`$\frac{1}{${p.n}}\cdot ${p.n}^{${p.n - 1}} = ${p.n}^{${p.n - 2}} = ${N(Math.pow(p.n, p.n - 2))}$: Cayley's formula, as a one-line corollary. (The eigenvalues: $L = nI - J$, and $J$ has eigenvalues $n$ on $\one$ and $0$ on its complement.)`,
          takeaway: T`$\tau(K_n) = n^{n-2}$.`,
        },
        {
          id: "kab",
          title: "Complete bipartite",
          teaser: "And a complete bipartite graph?",
          level: 2,
          prompt: () => T`$K_{3,5}$ has Laplacian eigenvalues $0$, $3$ (multiplicity $4$), $5$ (multiplicity $2$), and $8$. How many spanning trees?`,
          answer: { type: "number", int: true, value: () => 2025 },
          solution: () => T`$\frac18\cdot 3^4\cdot 5^2\cdot 8 = 81\cdot 25 = 2025$. In general $\tau(K_{a,b}) = a^{b-1}b^{a-1}$.`,
          takeaway: T`$\tau(K_{a,b}) = a^{b-1}b^{a-1}$.`,
        },
      ],
    },

    {
      id: "barbell",
      title: "Two cliques and a bridge",
      level: 2,
      prompt: () => T`Two copies of $K_k$ are joined by a single edge. As $k \to \infty$, how does $\lambda_2$ of the (unnormalized) Laplacian $L$ behave?`,
      answer: { type: "choice", options: () => [T`$\Theta(1/k^2)$`, T`$\Theta(1/k)$`, T`$\Theta(1)$`, T`$\Theta(k)$`], correct: () => 1, why: [T`Try the test vector $+1$ on one clique, $-1$ on the other.`, null, T`The bridge is a severe bottleneck; a test vector shows $\lambda_2 \to 0$.`, T`That's the scale of the large eigenvalues (inside each clique).`] },
      hints: [T`Upper bound: test vector $x = +1$ on one clique and $-1$ on the other. Compute $\frac{x^\top Lx}{x^\top x}$.`],
      solution: () => T`With $x = \pm 1$ on the two cliques, $x^\top Lx = (1 - (-1))^2 = 4$ (only the bridge contributes) and $x^\top x = 2k$, so $\lambda_2 \le 2/k$, and in fact $k\lambda_2 \to 2$ (numerically: $1.49, 1.69, 1.83, 1.91$ for $k = 5, 10, 20, 40$). In the playground, the barbell's second eigenvector is $\pm$ on the two cliques and the sweep cut is the bridge.`,
      visual: (el) => {
        const G = GRAPHS.barbell(6), x = spectrum(G, false).vectors[1], mx = Math.max(...x.map(Math.abs));
        const v = drawGraph(el, G, { height: 220 });
        v.color((i) => diverging(x[i] / mx));
        v.edgeStyle(([a, b]) => Math.sign(x[a]) !== Math.sign(x[b]));
        const cap = document.createElement("p");
        cap.className = "chart-note";
        cap.textContent = "The second eigenvector of L for two K₆ joined by an edge (blue positive, red negative): nearly constant on each clique, with opposite signs. Its sign pattern cuts exactly the bridge.";
        el.appendChild(cap);
      },
      takeaway: "A test vector constant on each side of a sparse cut upper-bounds λ₂.",
      followups: [
        {
          id: "barbell-normalized",
          title: "Normalized, it's smaller",
          teaser: "The normalized Laplacian sees it differently.",
          level: 3,
          prompt: () => T`For the same graph, how does $\lambda_2$ of the <b>normalized</b> Laplacian $\mathcal L$ behave?`,
          answer: { type: "choice", options: () => [T`$\Theta(1/k^2)$`, T`$\Theta(1/k)$`, T`$\Theta(1)$`, T`$\Theta(k)$`], correct: () => 0, why: [null, T`The normalized version divides by degrees, which are about $k$.`, T`There's still a bottleneck.`, T`$\mathcal L$'s eigenvalues are at most $2$.`] },
          hints: [T`For $\mathcal L$, the Rayleigh quotient in terms of $x = D^{-1/2}y$ is $\frac{\sum_{uv}(x_u - x_v)^2}{\sum_v d(v)x_v^2}$.`],
          solution: () => T`The denominator now weights by degree, $\sum_v d(v)x_v^2 \approx 2k\cdot(k-1)$, so $\lambda_2(\mathcal L) = \Theta(1/k^2)$. That matches the conductance: the bridge cut has $\phi = \frac{1}{\operatorname{vol}(S)} \approx \frac{1}{k^2}$, and Cheeger's lower bound $\lambda_2 \le 2\phi$ is tight here. For random walks this is the right scale: a walk in one clique crosses the bridge only about once per $k^2$ steps.`,
          takeaway: "Normalized λ₂ measures conductance (edges cut per unit volume), which is what random walks feel.",
        },
      ],
    },

    {
      id: "cycle-gap",
      title: "The cycle: Cheeger's square root is real",
      level: 3,
      gen: (r) => ({ n: r.pick([50, 100, 1000]) }),
      prompt: (p) => T`For the cycle $C_{${N(p.n)}}$ (2-regular, so $\mathcal L = L/2$), $\lambda_2(\mathcal L) = 1 - \cos\frac{2\pi}{n}$. Estimate it.`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => 1 - Math.cos((2 * Math.PI) / p.n) },
      hints: [T`$1 - \cos\theta \approx \theta^2/2$ for small $\theta$, and $\pi^2 \approx 9.87$.`],
      solution: (p) => T`$1 - \cos\frac{2\pi}{n} \approx \frac{2\pi^2}{n^2} = \frac{19.74}{${N(p.n * p.n)}} \approx ${N(1 - Math.cos((2 * Math.PI) / p.n), 3)}$. The cycle's conductance is $\phi = 2/n$ (cut it into two arcs: $2$ edges, volume $n$). So $\lambda_2 \approx \frac{\pi^2}{2}\phi^2$: the cycle sits at the square-root end of Cheeger's inequality, $\phi \le \sqrt{2\lambda_2}$.`,
      takeaway: T`$\lambda_2(C_n) = \Theta(1/n^2)$ while $\phi = \Theta(1/n)$: Cheeger's $\sqrt{\ }$ is needed.`,
      followups: [
        {
          id: "cube-gap",
          title: "The hypercube: the other end",
          teaser: "A graph at the other end of Cheeger's inequality.",
          level: 2,
          gen: (r) => ({ d: r.pick([5, 10, 20]) }),
          prompt: (p) => T`The hypercube $Q_{${p.d}}$ is $${p.d}$-regular with Laplacian eigenvalues $2i$, $i = 0, \dots, ${p.d}$. What is $\lambda_2(\mathcal L) = \lambda_2(L)/d$?`,
          answer: { type: "number", tol: 0.001, value: (p) => 2 / p.d },
          solution: (p) => T`$\lambda_2(\mathcal L) = 2/${p.d} = ${N(2 / p.d, 3)}$. A dimension cut (all vertices with $x_1 = 0$) has $2^{d-1}$ edges and volume $d\cdot 2^{d-1}$, so $\phi \le 1/d$, and in fact $\phi(Q_d) = 1/d$. Here $\lambda_2 = 2\phi$: the hypercube sits at the linear end of Cheeger. Both ends of $\frac{\lambda_2}{2} \le \phi \le \sqrt{2\lambda_2}$ are tight up to constants.`,
          takeaway: T`Hypercube: $\lambda_2 = 2/d$, $\phi = 1/d$.`,
        },
      ],
    },

    {
      id: "mixing",
      title: "Which walk mixes fastest?",
      level: 2,
      prompt: () => T`Each graph below has $n$ vertices. On which does the lazy random walk mix fastest (as a function of $n$)?`,
      answer: { type: "choice", options: () => ["the cycle", T`the $\sqrt n\times\sqrt n$ grid`, T`the hypercube ($n = 2^d$)`, "the path"], correct: () => 2, why: [T`$\lambda_2 = \Theta(1/n^2)$: mixing takes $\Theta(n^2)$ steps.`, T`$\lambda_2 = \Theta(1/n)$: mixing takes $\Theta(n)$ steps (the diameter squared).`, null, T`Like the cycle: $\Theta(n^2)$.`] },
      hints: [T`Relaxation time is $\approx 1/\lambda_2(\mathcal L)$ up to constants; mixing time is at most that times $O(\log n)$.`],
      solution: () => T`Spectral gaps: cycle and path $\Theta(1/n^2)$, grid $\Theta(1/n)$ (the $\sqrt n\times\sqrt n$ grid has diameter $\sqrt n$ and walks diffuse), hypercube $\Theta(1/\log n)$. So the hypercube mixes in $\Theta(d\log d) = \Theta(\log n\log\log n)$ steps, exponentially faster than the others. Low-dimensional graphs mix in about (diameter)$^2$ steps; the hypercube has small diameter and no bottlenecks.`,
      takeaway: "Mixing time ≈ (1/spectral gap)·log n; low dimension means slow mixing.",
      followups: [
        {
          id: "cycle-relax",
          title: "Relaxation time of the cycle",
          teaser: "Put a number on the cycle.",
          level: 2,
          prompt: () => T`The lazy walk on $C_{100}$ has transition matrix $\frac12(I + P)$, with second eigenvalue $\frac12(1 + \cos\frac{2\pi}{100})$. Its relaxation time is $1/(1 - \text{that})$. Estimate it.`,
          answer: { type: "number", approx: true, tol: 0.02, value: () => 1 / (0.5 * (1 - Math.cos((2 * Math.PI) / 100))) },
          hints: [T`$1 - \tfrac12(1 + \cos\theta) = \tfrac12(1 - \cos\theta) \approx \theta^2/4$.`],
          solution: () => T`The gap is $\tfrac12(1 - \cos\tfrac{2\pi}{100}) \approx \frac{\pi^2}{n^2}$, so the relaxation time is about $n^2/\pi^2 \approx ${N(1 / (0.5 * (1 - Math.cos((2 * Math.PI) / 100))), 4)}$ steps. After a few multiples of that (no $\log n$ needed for the cycle), the walk's position is nearly uniform: thousands of steps for $100$ vertices, while a hypercube with $128$ vertices has relaxation time $7$.`,
          takeaway: T`Cycle: relaxation time $\approx n^2/\pi^2$.`,
        },
      ],
    },
  ],
};
