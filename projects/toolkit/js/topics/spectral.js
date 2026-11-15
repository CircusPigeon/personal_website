import { symEigen } from "../num.js?v=4e31681f51bf";
import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { curves, pairedBars } from "../viz/pics.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";
import { GRAPHS, drawGraph, spectrum, sweep, diverging } from "../viz/graphs.js?v=4e31681f51bf";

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
    intro: T`Let $A$ be the adjacency matrix of a graph and $D$ the diagonal matrix of its degrees. The **Laplacian** $L = D - A$ is the matrix of the quadratic form
    $$x^\top L x = \sum_{\{u,v\} \in E}(x_u - x_v)^2,$$
    which measures how much a labelling $x$ of the vertices varies across edges. For a single edge, $L = \begin{pmatrix} 1 & -1 \\ -1 & 1 \end{pmatrix}$ and $x^\top Lx = (x_1 - x_2)^2$. Its eigenvalues $0 = \lambda_1 \le \lambda_2 \le \dots \le \lambda_n$ describe the graph's shape. Eigenvectors with small eigenvalues are "smooth" labellings that barely change across edges, and they can only exist if the graph has few edges between some large pieces. So $\lambda_2$ measures connectivity. It is $0$ exactly when the graph is disconnected, and small exactly when there is a sparse cut (Cheeger's inequality).

    The **normalized Laplacian** $\mathcal L = I - D^{-1/2}AD^{-1/2}$ has eigenvalues in $[0, 2]$ and is the one that governs random walks. On a $d$-regular graph it's just $\frac Ld$. The lazy walk's distance to stationarity decays like $(1 - \lambda_2(\mathcal L)/2)^t$.`,
    facts: [
      { name: "Variational characterization", tex: T`$$\lambda_2 = \min_{x \perp \one,\ x \ne 0}\frac{\sum_{uv\in E}(x_u - x_v)^2}{\sum_v x_v^2}$$`, when: T`Here $\one$ is the all-ones vector. Plugging in any test vector gives an upper bound on $\lambda_2$ (Courant–Fischer).` },
      { name: "Components and bipartiteness", tex: T`$$\#\{i : \lambda_i(L) = 0\} = \#\text{components}, \qquad \lambda_n(\mathcal L) = 2 \iff \text{some component is bipartite}$$` },
      { name: "Cheeger's inequality", tex: T`$$\frac{\lambda_2(\mathcal L)}{2} \le \phi(G) \le \sqrt{2\lambda_2(\mathcal L)}, \qquad \phi(G) = \min_{\operatorname{vol}(S) \le \operatorname{vol}(V)/2}\frac{|E(S, \bar S)|}{\operatorname{vol}(S)}$$`, when: T`Here $\phi(G)$ is the conductance, $\bar S$ is the complement of $S$, $E(S, \bar S)$ is the set of edges between them, and $\operatorname{vol}(S)$ is the sum of the degrees in $S$. A sweep cut along the second eigenvector achieves the upper bound. That is spectral partitioning.` },
      { name: "Matrix-tree theorem", tex: T`$$\#\text{spanning trees} = \frac1n\prod_{i=2}^n\lambda_i(L)$$`, when: T`It gives Cayley's $n^{n-2}$ for $K_n$ immediately.` },
      { name: "Spectra to know", tex: T`$$K_n\colon 0, n^{(n-1)} \quad C_n\colon 2 - 2\cos\tfrac{2\pi k}{n} \quad P_n\colon 2 - 2\cos\tfrac{\pi k}{n} \quad Q_d\colon 2i \text{ with mult. } \tbinom di \quad K_{a,b}\colon 0, a^{(b-1)}, b^{(a-1)}, a+b$$`, when: "These are unnormalized Laplacian eigenvalues, and the superscripts are multiplicities. $K_n$ is the complete graph, $C_n$ the cycle, $P_n$ the path, $Q_d$ the $d$-dimensional hypercube and $K_{a,b}$ the complete bipartite graph." },
    ],
    sections: [
      {
        title: "Worked example, a test vector on the path",
        body: T`Take the path $P_n$ with vertices $0, \dots, n-1$. To upper-bound $\lambda_2$, try the linear ramp $x_i = i - \frac{n-1}{2}$, which sums to zero, so $x \perp \one$.

        <ul>
          <li>Each of the $n - 1$ edges changes $x$ by exactly $1$, so $x^\top Lx = n - 1$.</li>
          <li>$x^\top x = \sum_i\big(i - \tfrac{n-1}{2}\big)^2 = \frac{n(n^2-1)}{12}$.</li>
          <li>So $\lambda_2 \le \frac{12(n-1)}{n(n^2-1)} = \frac{12}{n(n+1)} \approx \frac{12}{n^2}$.</li>
        </ul>

        The exact value is $2 - 2\cos\frac{\pi}{n} \approx \frac{\pi^2}{n^2} \approx \frac{9.87}{n^2}$, so the ramp was within about $20\%$. The true eigenvector is a half-period of a cosine, a smoothed ramp. Its sweep cut is the middle edge, and the conductance there is about $\frac{1}{n}$, so the path, like the cycle, sits at the square-root end of Cheeger's inequality.`,
      },
      {
        title: T`Reading the quadratic form`,
        body: T`Think of a vector $x$ as a labelling of the vertices, one number for each. The quadratic form $x^\top Lx = \sum_{uv\in E}(x_u - x_v)^2$ adds up how much the labels disagree across edges, so a small value means neighbours have similar labels.

        An eigenvalue is this disagreement at its best. By the variational formula, $\lambda_2$ is the smallest disagreement per unit of $\|x\|^2$ over all labellings orthogonal to the constant vector. The constant labelling has no disagreement at all, which is $\lambda_1 = 0$. Ruling it out forces some labels above average and some below, so $\lambda_2$ asks how gently the labels can change from one group to the other.

        If the graph has a bottleneck, give one side $+1$ and the other $-1$. Only the few crossing edges contribute, so $\lambda_2$ is small. If it has no bottleneck, any split has many crossing edges, and $\lambda_2$ is large. That's Cheeger's inequality in words. The eigenvector for $\lambda_2$ is the labelling that achieves this, so it points straight at a good cut, and sorting its entries is how spectral clustering works.`,
      },
      {
        title: T`Why small $\lambda_2$ means a bottleneck, and back`,
        body: T`<b>The easy direction.</b> Given a cut $(S, \bar S)$, the vector that is $\frac{1}{|S|}$ on $S$ and $-\frac{1}{|\bar S|}$ on $\bar S$ is orthogonal to $\one$ and changes only across cut edges, so its Rayleigh quotient is small when the cut is sparse. Hence a sparse cut forces a small $\lambda_2$.

        <b>The hard direction.</b> Given an eigenvector with small $\lambda_2$, sort the vertices by their value and try every prefix as $S$ (the sweep). Cheeger's inequality says one of these cuts has conductance at most $\sqrt{2\lambda_2}$. The square root is necessary. The cycle has $\lambda_2 \approx 2\pi^2/n^2$ but conductance $2/n$.`,
      },
      {
        title: "Getting spectra from symmetry",
        body: T`On a graph with enough symmetry, you can write the eigenvectors down. A **Cayley graph** of a group has the group elements as vertices, with $g$ joined to $g + s$ for each generator $s$ in a fixed set. For example, the cycle $C_n$ is the Cayley graph of the integers mod $n$, written $\Z_n$, with generators $\pm1$. For the cycle, with $\omega = e^{2\pi i/n}$ the vectors $x_j = \omega^{jk}$ are eigenvectors, because $(Lx)_j = 2x_j - x_{j-1} - x_{j+1} = (2 - \omega^k - \omega^{-k})x_j$. That gives the eigenvalues $2 - 2\cos\frac{2\pi k}{n}$.

        The hypercube $Q_d$ is the Cayley graph of the bit strings $\F_2^d$ under bitwise XOR, with one generator per bit. The parities $\chi_S(x) = (-1)^{\sum_{i \in S}x_i}$ are eigenvectors, because flipping bit $i$ negates $\chi_S$ exactly when $i \in S$. So $(L\chi_S)(x) = \sum_{i\in S}2\chi_S(x)$, and the eigenvalue is $2|S|$.

        In general, every Cayley graph of an abelian group has the group's characters as eigenvectors, with eigenvalues given by sums of a character over the generators. This turns expansion into a question about character sums, which is the link between small-bias sets and expanders.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Which Laplacian?</b> $L$ and $\mathcal L$ agree up to a factor $d$ on $d$-regular graphs and can differ a lot otherwise. Cheeger's inequality and random walks use $\mathcal L$.</li>
          <li><b>The matrix-tree theorem divides by $n$.</b> Leave out the zero eigenvalue, multiply the rest, then divide.</li>
          <li><b>Test vectors give upper bounds only.</b> Showing a graph is a good expander needs a lower bound on $\lambda_2$, which takes real structure.</li>
          <li><b>Zero versus small.</b> $\lambda_2 = 0$ exactly when the graph is disconnected. Small but positive means connected through a bottleneck.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Eigenvalues and the Fiedler vector",
      caption: T`Vertices are coloured by the second eigenvector of the normalized Laplacian (blue positive, red negative). Below are the full spectrum and the best sweep cut along that vector, against Cheeger's bounds. Clusters joined by a few edges give a tiny $\lambda_2$ and a clean split, while the hypercube and the complete graph have no bottleneck.`,
      mount(el) {
        const options = [["clusters", "Two clusters"], ["barbell", "Barbell"], ["cycle", "Cycle"], ["path", "Path"], ["grid", "Grid"], ["hypercube", "Hypercube"], ["complete", "Complete"], ["petersen", "Petersen"], ["tree", "Binary tree"], ["lollipop", "Lollipop"], ["star", "Star"]];
        let key = "clusters";
        controls(el, [{ id: "g", type: "select", label: "graph", options, value: key }], (v) => { key = v.g; draw(); });
        const box = div(el, "");
        const ch = chart(el, { height: 150, x: { min: 0, max: 2 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "l2", label: "λ₂ (normalized)" }, { id: "phi", label: "Best sweep cut φ" }, { id: "ch", label: "Cheeger, λ₂/2 ≤ φ ≤ √(2λ₂)" }, { id: "lmax", label: "λ_max" }]);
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
      T`To upper-bound $\lambda_2$, guess a test vector, such as $\pm1$ on two halves or a linear ramp along a long path.`,
      T`To lower-bound $\lambda_2$ (to show expansion), you need structure. Use symmetry to compute the spectrum exactly, or Cheeger with a conductance bound, or a canonical-paths argument.`,
      T`A bottleneck means a small $\lambda_2$ means slow mixing. The relaxation time is $1/\lambda_2$ (up to the lazy factor $2$), and the mixing time is that times $O(\log n)$.`,
      T`Both $\lambda_2 \approx \phi^2$ (paths and cycles, which are one-dimensional) and $\lambda_2 \approx \phi$ (hypercubes and expanders) happen, so Cheeger can't be improved at either end.`,
    ],
    uses: [
      T`<b>Spectral partitioning and clustering.</b> Sweep cuts along eigenvectors, as in Shi–Malik normalized cuts and spectral clustering.`,
      T`<b>Expanders.</b> $d$-regular graphs with $\lambda_2$ bounded away from $0$, the expander mixing lemma, and derandomization.`,
      T`<b>Mixing times.</b> Markov chain Monte Carlo is analysed through spectral gaps.`,
      T`<b>Laplacian solvers.</b> Nearly linear time solvers for $Lx = b$ (Spielman and Teng) power fast max-flow and electrical computations.`,
    ],
    refs: [
      { title: "Spectral and Algebraic Graph Theory", by: "Daniel Spielman", year: 2019, url: "http://cs-www.cs.yale.edu/homes/spielman/sagt/", note: T`A textbook built from Spielman's course, with the Laplacian, Cheeger's inequality, spectra of symmetric graphs and the matrix-tree theorem.` },
      { title: "Spectral Graph Theory", by: "Fan Chung", year: 1997, url: "https://mathweb.ucsd.edu/~fan/research/revised.html", note: T`The standard reference for the normalized Laplacian, with Cheeger's inequality in chapter 2.` },
      { title: "Lecture Notes on Graph Partitioning, Expanders and Spectral Methods", by: "Luca Trevisan", year: 2016, url: "https://lucatrevisan.github.io/books/expanders-2016.pdf", note: T`Lecture notes that prove Cheeger's inequality in full and use it for graph partitioning.` },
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
      prompt: (p) => T`A graph's Laplacian $L = D - A$ has eigenvalues (rounded) ${p.ev.map((x) => `$${x === 0 ? "0" : N(x, 3)}$`).join(", ")}. How many connected components does the graph have?`,
      answer: { type: "number", int: true, value: (p) => p.ev.filter((x) => x === 0).length },
      hints: [
        T`If $Lx = 0$ then $x^\top Lx = \sum_{uv\in E}(x_u - x_v)^2 = 0$. What does that force on each component?`,
        T`So the null space of $L$ is spanned by the indicator vectors of the components. Count the zero eigenvalues.`,
      ],
      solution: (p) => T`$x^\top Lx = 0$ forces $x$ to be constant on each component, so the null space of $L$ is spanned by the indicators of the components and the multiplicity of $0$ is the number of components, here $${p.ev.filter((x) => x === 0).length}$. These eigenvalues came from a graph made of the pieces $${p.names.map((s) => s.replace(/(\D+)(\d+)/, "$1_{$2}")).join(" \\cup ")}$, where $S_3$ is a star with three leaves. The spectrum of a disjoint union is the union of the spectra.`,
      takeaway: "The multiplicity of eigenvalue 0 is the number of components.",
      followups: [
        {
          id: "bipartite",
          title: "The other end of the spectrum",
          teaser: "What does the top of the spectrum tell you?",
          level: 2,
          prompt: () => T`The normalized Laplacian $\mathcal L = I - D^{-1/2}AD^{-1/2}$ of a connected graph has largest eigenvalue exactly $2$. What can you conclude?`,
          answer: { type: "choice", options: () => ["The graph is bipartite", "The graph is regular", "The graph is a tree", "The graph has a vertex of degree 1"], correct: () => 0, why: [null, T`Regular non-bipartite graphs, such as $K_3$, have $\lambda_{\max} < 2$.`, T`Every tree is bipartite, but so is $C_4$, which isn't a tree and also has $\lambda_{\max} = 2$.`, T`$C_4$ has $\lambda_{\max} = 2$ and no degree-1 vertex.`] },
          hints: [
            T`$\lambda_{\max}(\mathcal L) = 2$ means the walk matrix has eigenvalue $-1$. What kind of labelling would a walk matrix flip in sign?`,
            T`Try a labelling that is $+1$ on one set and $-1$ on the other, so that it changes sign across every edge.`,
          ],
          solution: () => T`$2 - \lambda$ is an eigenvalue of $I + D^{-1/2}AD^{-1/2}$, whose quadratic form in terms of $x = D^{-1/2}y$ is $\sum_{uv\in E}(x_u + x_v)^2$. This is $0$ exactly when $x_u = -x_v$ across every edge, which is a $\pm$ labelling with every edge between the two classes, a bipartition. For random walks this is the periodicity obstruction. On a bipartite graph the walk alternates sides and never converges, which is why we use lazy walks.`,
          takeaway: T`$\lambda_{\max}(\mathcal L) = 2$ exactly when some component is bipartite.`,
        },
      ],
    },

    {
      id: "cycle-gap",
      title: "The cycle, where Cheeger's square root is real",
      level: 2,
      gen: (r) => ({ n: r.pick([50, 100, 1000]) }),
      prompt: (p) => T`The cycle $C_{${N(p.n)}}$ is $2$-regular, so its normalized Laplacian is $\mathcal L = I - \tfrac12A$. What is $\lambda_2(\mathcal L)$, its second-smallest eigenvalue?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => 1 - Math.cos((2 * Math.PI) / p.n), traps: [{ value: (p) => 2 / p.n, say: T`That's the conductance $\phi$. On the cycle, $\lambda_2$ is about its square.` }] },
      hints: [
        T`Try the vectors $x_j = e^{2\pi i kj/n}$. Then $(Ax)_j = x_{j-1} + x_{j+1}$.`,
        T`So $A$ has eigenvalues $2\cos\frac{2\pi k}{n}$, and $\mathcal L$ has $1 - \cos\frac{2\pi k}{n}$. The smallest nonzero one is at $k = 1$.`,
        T`For small $\theta$, $1 - \cos\theta \approx \theta^2/2$, so $\lambda_2 \approx 2\pi^2/n^2$ with $\pi^2 \approx 9.87$.`,
      ],
      solution: (p) => T`The waves $x_j = e^{2\pi i kj/n}$ are eigenvectors, since $x_{j-1} + x_{j+1} = 2\cos\frac{2\pi k}{n}\,x_j$. So $\lambda_2(\mathcal L) = 1 - \cos\frac{2\pi}{n} \approx \frac{2\pi^2}{n^2} = \frac{19.74}{${N(p.n * p.n)}} \approx ${N(1 - Math.cos((2 * Math.PI) / p.n), 3)}$. The cycle's conductance is $\phi = 2/n$, from cutting it into two arcs with $2$ edges and volume $n$. So $\lambda_2 \approx \frac{\pi^2}{2}\phi^2$, and the cycle sits at the square-root end of Cheeger's inequality, $\phi \le \sqrt{2\lambda_2}$.`,
      takeaway: T`$\lambda_2(C_n) = \Theta(1/n^2)$ while $\phi = \Theta(1/n)$, so Cheeger's square root is needed.`,
      followups: [
        {
          id: "cube-gap",
          title: "The hypercube, at the other end",
          teaser: "A graph at the other end of Cheeger's inequality.",
          level: 1,
          gen: (r) => ({ d: r.pick([5, 10, 20]) }),
          prompt: (p) => T`The hypercube $Q_{${p.d}}$ has vertex set $\{0,1\}^{${p.d}}$, with an edge between strings that differ in one bit, so it is $${p.d}$-regular and $\mathcal L = I - \tfrac1{${p.d}}A$. What is $\lambda_2(\mathcal L)$?`,
          answer: { type: "number", tol: 0.001, value: (p) => 2 / p.d, traps: [{ value: (p) => 1 / p.d, say: "That's the conductance. Here the spectral gap is twice it." }] },
          hints: [
            T`Try the characters $\chi_S(x) = (-1)^{\sum_{i\in S}x_i}$ as eigenvectors.`,
            T`Flipping bit $i$ multiplies $\chi_S$ by $-1$ if $i \in S$ and leaves it alone otherwise. So $A\chi_S = (d - 2|S|)\,\chi_S$.`,
            T`Then $\mathcal L$ has eigenvalue $\frac{2|S|}{d}$. The smallest nonzero one has $|S| = 1$.`,
          ],
          solution: (p) => T`$A\chi_S = (d - 2|S|)\chi_S$, so $\mathcal L$ has eigenvalues $2|S|/d$, and $\lambda_2(\mathcal L) = 2/${p.d} = ${N(2 / p.d, 3)}$. A dimension cut (all vertices with $x_1 = 0$) has $2^{d-1}$ edges and volume $d\cdot 2^{d-1}$, so $\phi \le 1/d$, and in fact $\phi(Q_d) = 1/d$. Here $\lambda_2 = 2\phi$, so the hypercube sits at the linear end of Cheeger. Both ends of $\frac{\lambda_2}{2} \le \phi \le \sqrt{2\lambda_2}$ are tight up to constants.`,
          takeaway: T`The hypercube has $\lambda_2 = 2/d$ and $\phi = 1/d$.`,
        },
      ],
    },

    {
      id: "trees",
      title: "Spanning trees of the cube",
      level: 2,
      prompt: () => T`The 3-dimensional cube graph $Q_3$ has Laplacian eigenvalues $0, 2, 2, 2, 4, 4, 4, 6$. How many spanning trees does it have?`,
      answer: { type: "number", int: true, value: () => 384, traps: [{ value: () => 2 * 2 * 2 * 4 * 4 * 4 * 6, say: T`Divide by $n = 8$. The matrix-tree theorem is $\frac1n\prod_{i\ge2}\lambda_i$.` }] },
      hints: [
        T`The matrix-tree theorem says $\tau(G) = \frac1n\prod_{i=2}^n\lambda_i$.`,
        T`Leave out the zero eigenvalue, multiply the other seven, and divide by $n = 8$.`,
      ],
      solution: () => T`$\frac18\cdot 2^3\cdot 4^3\cdot 6 = \frac{8\cdot 64\cdot 6}{8} = 384$. In general $Q_d$ has eigenvalue $2i$ with multiplicity $\binom di$, so $\tau(Q_d) = 2^{-d}\prod_{i=1}^d(2i)^{\binom di}$, which for $Q_4$ is $42{,}467{,}328$.`,
      takeaway: "Counting spanning trees is a determinant. Multiply the nonzero eigenvalues and divide by $n$, the number of vertices.",
      followups: [
        {
          id: "cube-edge",
          title: "Trees through one edge",
          teaser: "Symmetry instead of eigenvalues.",
          level: 2,
          prompt: () => T`What fraction of the $384$ spanning trees of $Q_3$ contain one particular edge?`,
          answer: { type: "number", value: () => 7 / 12, traps: [{ value: () => 0.5, say: T`Count edges. Each tree uses $7$ of the cube's $12$ edges.` }] },
          hints: [
            T`Every spanning tree of the $8$ vertices has $7$ edges, and $Q_3$ has $12$ edges.`,
            T`The cube looks the same from every edge, so every edge lies in the same number of trees.`,
          ],
          solution: () => T`Counting pairs (tree, edge in it) two ways, $384 \cdot 7 = 12 \cdot t$, where $t$ is the number of trees through each edge. So $t = 224$, a fraction $\tfrac{7}{12}$. By Kirchhoff's theorem this fraction is also the effective resistance between the edge's ends when every edge is a $1$ ohm resistor. Foster's theorem says these resistances always add up to $n - 1$ over the edges, which here is $12 \cdot \tfrac7{12} = 7$.`,
          takeaway: T`The fraction of spanning trees through an edge is its effective resistance, and in an edge-symmetric graph it is $\frac{n-1}{m}$.`,
        },
        {
          id: "cayley-derive",
          title: "Cayley's formula",
          teaser: "The complete graph, eigenvalues and all.",
          level: 2,
          gen: (r) => ({ n: r.pick([4, 5, 6, 10]) }),
          prompt: (p) => T`Use the matrix-tree theorem to count the spanning trees of $K_{${p.n}}$. You'll need its Laplacian eigenvalues first.`,
          answer: { type: "number", int: true, value: (p) => Math.pow(p.n, p.n - 2), traps: [{ value: (p) => Math.pow(p.n, p.n - 1), say: T`Divide by $n$. The matrix-tree theorem is $\frac1n\prod_{i\ge2}\lambda_i$.` }] },
          hints: [
            T`The Laplacian of $K_n$ is $L = nI - J$, where $J$ is the all-ones matrix.`,
            T`$J$ has eigenvalue $n$ on $\one$ and $0$ on every vector whose entries sum to zero. So $L$ has eigenvalue $0$ once and $n$ with multiplicity $n - 1$.`,
          ],
          solution: (p) => T`$L = nI - J$ has eigenvalue $0$ on $\one$ and $n$ on the $(n-1)$-dimensional space of vectors summing to zero. So $\tau = \frac{1}{${p.n}}\cdot ${p.n}^{${p.n - 1}} = ${p.n}^{${p.n - 2}} = ${N(Math.pow(p.n, p.n - 2))}$, which is Cayley's formula as a one-line corollary.`,
          takeaway: T`$\tau(K_n) = n^{n-2}$.`,
        },
      ],
    },

    {
      id: "barbell",
      title: "Two cliques and a bridge",
      level: 2,
      prompt: () => T`Two copies of $K_k$ are joined by a single edge. As $k \to \infty$, how does $\lambda_2$ of the unnormalized Laplacian $L$ behave?`,
      answer: { type: "choice", options: () => [T`$\Theta(1/k^2)$`, T`$\Theta(1/k)$`, T`$\Theta(1)$`, T`$\Theta(k)$`], correct: () => 1, why: [T`Try the test vector $+1$ on one clique and $-1$ on the other.`, null, T`The bridge is a severe bottleneck, and a test vector shows $\lambda_2 \to 0$.`, T`That's the scale of the large eigenvalues, the ones inside each clique.`] },
      hints: [
        T`For an upper bound, use the test vector $x = +1$ on one clique and $-1$ on the other, and compute $\frac{x^\top Lx}{x^\top x}$.`,
        T`Only the bridge contributes to $x^\top Lx$, giving $(1 - (-1))^2 = 4$, while $x^\top x = 2k$.`,
      ],
      solution: () => T`With $x = \pm 1$ on the two cliques, $x^\top Lx = (1 - (-1))^2 = 4$ (only the bridge contributes) and $x^\top x = 2k$, so $\lambda_2 \le 2/k$. In fact $k\lambda_2 \to 2$, and numerically it is $1.49, 1.69, 1.83, 1.91$ for $k = 5, 10, 20, 40$. In the playground, the barbell's second eigenvector is $\pm$ on the two cliques and the sweep cut is the bridge.`,
      visual: (el) => {
        const G = GRAPHS.barbell(6), x = spectrum(G, false).vectors[1], mx = Math.max(...x.map(Math.abs));
        const v = drawGraph(el, G, { height: 220 });
        v.color((i) => diverging(x[i] / mx));
        v.edgeStyle(([a, b]) => Math.sign(x[a]) !== Math.sign(x[b]));
        const cap = document.createElement("p");
        cap.className = "chart-note";
        cap.textContent = "The second eigenvector of L for two K₆ joined by an edge (blue positive, red negative). It is nearly constant on each clique, with opposite signs, and its sign pattern cuts exactly the bridge.";
        el.appendChild(cap);
      },
      takeaway: T`A test vector constant on each side of a sparse cut upper-bounds $\lambda_2$.`,
      followups: [
        {
          id: "barbell-normalized",
          title: "Normalized, it's smaller",
          teaser: "The normalized Laplacian sees it differently.",
          level: 2,
          prompt: () => T`For the same graph, how does $\lambda_2$ of the <b>normalized</b> Laplacian $\mathcal L$ behave?`,
          answer: { type: "choice", options: () => [T`$\Theta(1/k^2)$`, T`$\Theta(1/k)$`, T`$\Theta(1)$`, T`$\Theta(k)$`], correct: () => 0, why: [null, T`The normalized version divides by degrees, which are about $k$.`, T`There's still a bottleneck.`, T`$\mathcal L$'s eigenvalues are at most $2$.`] },
          hints: [
            T`For $\mathcal L$, the Rayleigh quotient in terms of $x = D^{-1/2}y$ is $\frac{\sum_{uv}(x_u - x_v)^2}{\sum_v d(v)x_v^2}$.`,
            T`With $x = \pm 1$ on the cliques the numerator is still $4$, but the denominator $\sum_v d(v)x_v^2$ is about $2k^2$.`,
          ],
          solution: () => T`The denominator now weights by degree, $\sum_v d(v)x_v^2 \approx 2k\cdot(k-1)$, so $\lambda_2(\mathcal L) = \Theta(1/k^2)$. That matches the conductance. The bridge cut has $\phi = \frac{1}{\operatorname{vol}(S)} \approx \frac{1}{k^2}$, and Cheeger's lower bound $\lambda_2 \le 2\phi$ is tight here. For random walks this is the right scale, since a walk in one clique crosses the bridge only about once per $k^2$ steps.`,
          takeaway: T`Normalized $\lambda_2$ measures conductance (edges cut per unit volume), which is what random walks feel.`,
        },
      ],
    },

    {
      id: "mixing",
      title: "Which walk mixes fastest?",
      level: 2,
      prompt: () => T`Each graph below has $n$ vertices. On which does the lazy random walk mix fastest, as a function of $n$?`,
      answer: { type: "choice", options: () => ["the cycle", T`the $\sqrt n\times\sqrt n$ grid`, T`the hypercube ($n = 2^d$)`, "the path"], correct: () => 2, why: [T`$\lambda_2 = \Theta(1/n^2)$, so mixing takes $\Theta(n^2)$ steps.`, T`$\lambda_2 = \Theta(1/n)$, so mixing takes $\Theta(n)$ steps (the diameter squared).`, null, T`Like the cycle, it needs $\Theta(n^2)$.`] },
      hints: [
        T`The relaxation time is about $1/\lambda_2(\mathcal L)$ up to constants, and the mixing time is at most that times $O(\log n)$.`,
        T`A bigger spectral gap means faster mixing. Which of these has no bottleneck and a small diameter?`,
      ],
      solution: () => T`The spectral gaps are $\Theta(1/n^2)$ for the cycle and the path, $\Theta(1/n)$ for the grid (the $\sqrt n\times\sqrt n$ grid has diameter $\sqrt n$ and walks diffuse), and $\Theta(1/\log n)$ for the hypercube. So the hypercube mixes in $\Theta(d\log d) = \Theta(\log n\log\log n)$ steps, exponentially faster than the others. Low-dimensional graphs mix in about (diameter)$^2$ steps, while the hypercube has a small diameter and no bottlenecks.`,
      takeaway: T`Mixing time is about $\log n$ divided by the spectral gap, and low dimension means slow mixing.`,
      followups: [
        {
          id: "why-lazy",
          title: "Why lazy?",
          teaser: "What goes wrong without the self-loops.",
          level: 1,
          prompt: () => T`On $C_{100}$, the plain random walk with transition matrix $P$, which always moves, never converges to the uniform distribution from a fixed start. Which eigenvalue of $P$ is to blame?`,
          answer: { type: "number", value: () => -1, traps: [{ value: () => 1, say: T`Eigenvalue $1$ belongs to the uniform distribution, the one you want to converge to.` }, { value: () => 0, say: T`An eigenvalue of $0$ dies out after one step. The trouble is one that never shrinks.` }] },
          hints: [
            T`$C_{100}$ is bipartite. Where can the walk be after an even number of steps?`,
            T`Try the vector that is $+1$ on even vertices and $-1$ on odd ones.`,
          ],
          solution: () => T`The vector that is $+1$ on even vertices and $-1$ on odd ones is flipped by every step, so $P$ has eigenvalue $-1$. Its component never shrinks, and the walk alternates between the even and the odd vertices forever. The lazy walk $\tfrac12(I + P)$ maps each eigenvalue $\mu$ of $P$ to $\tfrac12(1 + \mu)$, so $-1$ becomes $0$ and every eigenvalue lands in $[0, 1]$. The price is only a factor of $2$ in time. The lazy walk's gap is $\tfrac12(1 - \cos\tfrac{2\pi}{100})$, giving a relaxation time of about $n^2/\pi^2 \approx 1000$ steps.`,
          takeaway: T`Bipartite graphs give $P$ the eigenvalue $-1$, and the lazy walk removes it at the cost of a factor of $2$.`,
        },
      ],
    },
    {
      id: "independent",
      title: "Independent sets in an expander",
      level: 2,
      prompt: () => T`A $d$-regular graph on $n$ vertices has every eigenvalue other than $d$ at most $\lambda$ in absolute value. The expander mixing lemma says $\big|e(S, T) - \frac{d|S||T|}{n}\big| \le \lambda\sqrt{|S||T|}$. With $n = 10^6$, $d = 10$ and $\lambda = 6$, how large must a set $S$ be for the lemma to guarantee an edge with both ends in $S$?`,
      answer: {
        type: "number",
        value: () => 600000,
        traps: [{ value: () => 375000, say: T`That's Hoffman's sharper bound $\frac{n\lambda}{d + \lambda}$, from a different argument. Use the mixing lemma with $T = S$.` }],
      },
      hints: [T`Take $T = S$ with $|S| = s$. The lemma guarantees $e(S, S) \ge \frac{ds^2}{n} - \lambda s$.`, T`That is positive when $s > \frac{\lambda n}{d}$.`],
      solution: () => T`$s > \frac{\lambda n}{d} = \frac{6\cdot10^6}{10} = 600{,}000$. So every independent set has at most $60\%$ of the vertices. For Ramanujan graphs $\lambda \approx 2\sqrt{d - 1}$, so independent sets are at most about a $2/\sqrt d$ fraction, and the chromatic number is at least about $\sqrt d/2$. Hoffman's bound $\frac{n\lambda}{d + \lambda} = 375{,}000$ is sharper here.`,
      takeaway: T`In a spectral expander, independent sets have at most a $\frac\lambda d$ fraction of the vertices.`,
    },
    {
      id: "bipartitetrees",
      title: "Spanning trees of a complete bipartite graph",
      level: 3,
      gen: (r) => r.pick([{ a: 3, b: 4 }, { a: 2, b: 5 }, { a: 3, b: 3 }]),
      prompt: (p) => T`How many spanning trees does the complete bipartite graph $K_{${p.a},${p.b}}$ have?`,
      answer: { type: "number", int: true, value: (p) => p.b ** (p.a - 1) * p.a ** (p.b - 1), traps: [{ value: (p) => (p.a + p.b) ** (p.a + p.b - 2), say: "That's Cayley's formula for the complete graph on all the vertices." }] },
      hints: [
        T`By the matrix-tree theorem, the count is $\frac1n$ times the product of the nonzero Laplacian eigenvalues.`,
        (p) => T`The Laplacian of $K_{m,n}$, with parts of sizes $m$ and $n$, has eigenvalues $0$, $m + n$, then $n$ with multiplicity $m - 1$ (vectors on the first part summing to zero) and $m$ with multiplicity $n - 1$.`,
      ],
      solution: (p) => T`The count is $\frac{1}{m + n}(m + n)\,n^{m-1}m^{n-1} = n^{m-1}m^{n-1}$, here $${p.b}^{${p.a - 1}}\cdot${p.a}^{${p.b - 1}} = ${p.b ** (p.a - 1) * p.a ** (p.b - 1)}$. The eigenvectors come from symmetry. Vectors on one side that sum to zero aren't seen by the other side, so the Laplacian just multiplies them by their degree.`,
      takeaway: T`$K_{m,n}$ has $n^{m-1}m^{n-1}$ spanning trees, read off its Laplacian spectrum.`,
      check: (p) => {
        const n = p.a + p.b, L = Array.from({ length: n }, () => new Array(n).fill(0));
        for (let i = 0; i < p.a; i++) for (let j = p.a; j < n; j++) { L[i][j] = L[j][i] = -1; L[i][i]++; L[j][j]++; }
        const M = L.slice(1).map((r2) => r2.slice(1));
        let det = 1;
        for (let c = 0; c < M.length; c++) {
          let piv = c;
          for (let r2 = c; r2 < M.length; r2++) if (Math.abs(M[r2][c]) > Math.abs(M[piv][c])) piv = r2;
          if (piv !== c) { [M[c], M[piv]] = [M[piv], M[c]]; det = -det; }
          det *= M[c][c];
          for (let r2 = c + 1; r2 < M.length; r2++) { const f = M[r2][c] / M[c][c]; for (let k = c; k < M.length; k++) M[r2][k] -= f * M[c][k]; }
        }
        return { value: det, tol: 1e-6 };
      },
    },
  ],
};
