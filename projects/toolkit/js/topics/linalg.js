import { fmt } from "../format.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;

// Eigen-decomposition of the symmetric 2x2 matrix [[a, b], [b, c]].
function eig2(a, b, c) {
  const m = (a + c) / 2, r = Math.hypot((a - c) / 2, b);
  const l1 = m + r, l2 = m - r;
  let v1 = Math.abs(b) > 1e-12 ? [b, l1 - a] : a >= c ? [1, 0] : [0, 1];
  const n = Math.hypot(v1[0], v1[1]);
  v1 = [v1[0] / n, v1[1] / n];
  return { l1, l2, v1, v2: [-v1[1], v1[0]] };
}

export default {
  id: "linalg",
  name: "Linear algebra basics",
  short: "Linear algebra",
  area: "opt",
  blurb: "Rank and null spaces, eigenvalues as the trace and determinant, the spectral theorem, Rayleigh quotients, and power iteration.",
  seeAlso: ["norms", "spectral", "convex"],
  learn: {
    intro: T`A matrix $A$ is a linear map, and most questions about it are questions about what it does to vectors. Its **rank** is the dimension of everything it can output, and its **null space** is everything it sends to $0$. An **eigenvector** is a direction that $A$ only stretches, $Av = \lambda v$, and the stretch factor $\lambda$ is its **eigenvalue**. For example, $\begin{pmatrix} 1 & 1 \\ 1 & 1 \end{pmatrix}$ has rank $1$, since every output is a multiple of $(1, 1)$. Its null space is spanned by $(1, -1)$, and its eigenvalues are $2$, for the direction $(1, 1)$, and $0$, for $(1, -1)$.

    Symmetric matrices are the ones TCS uses most, as adjacency matrices, Laplacians, covariance matrices and Hessians, and they are especially well behaved. The **spectral theorem** says a symmetric $n \times n$ matrix has $n$ real eigenvalues and an orthonormal basis of eigenvectors, so
    $$A = \sum_{i=1}^n \lambda_i\, v_iv_i^\top.$$
    In that basis $A$ just scales each coordinate, so powers, inverses and quadratic forms all become easy.

    A few identities do a lot of the work. The **trace** $\tr A$, the sum of the diagonal entries, is also the sum of the eigenvalues, and the determinant is their product. The example above has trace $2 = 2 + 0$ and determinant $0 = 2 \cdot 0$. The largest eigenvalue is the maximum of the **Rayleigh quotient** $x^\top Ax / x^\top x$. And repeatedly applying $A$ to a vector, **power iteration**, finds the top eigenvector at a rate set by the gap between the top two eigenvalues.`,
    facts: [
      { name: "Rank–nullity", tex: T`$$\operatorname{rank}A + \dim\ker A = n \qquad (A \text{ is } m \times n)$$`, when: T`Here $\ker A$ is the null space. Row rank equals column rank, so $\operatorname{rank}A \le \min(m, n)$. A rank-one matrix is an outer product $uv^\top$.` },
      { name: "Trace and determinant", tex: T`$$\tr A = \sum_i\lambda_i, \qquad \det A = \prod_i\lambda_i, \qquad \tr(AB) = \tr(BA)$$`, when: T`The cyclic trace rule gives tricks like $x^\top Ax = \tr(Axx^\top)$. Also $\tr(A^k) = \sum_i\lambda_i^k$.` },
      { name: "Spectral theorem", tex: T`$$A = A^\top \implies A = \sum_i\lambda_iv_iv_i^\top, \quad v_i \text{ orthonormal}, \quad A^k = \sum_i\lambda_i^kv_iv_i^\top$$`, when: "Real eigenvalues, and eigenvectors for different eigenvalues are orthogonal." },
      { name: "Rayleigh quotient", tex: T`$$\lambda_{\max} = \max_{x \ne 0}\frac{x^\top Ax}{x^\top x}, \qquad \lambda_2 = \max_{x \perp v_1}\frac{x^\top Ax}{x^\top x}$$`, when: T`For symmetric $A$. Any test vector gives a lower bound on $\lambda_{\max}$. This is the Courant–Fischer min-max principle.` },
      { name: "Positive semidefinite", tex: T`$$A \succeq 0 \iff x^\top Ax \ge 0\ \forall x \iff \text{all } \lambda_i \ge 0 \iff A = B^\top B$$`, when: "A matrix with these properties is positive semidefinite, or PSD. Covariance matrices, Gram matrices and Laplacians are all PSD." },
    ],
    sections: [
      {
        title: "Worked example, a 2 × 2 matrix",
        body: T`Take $A = \begin{pmatrix}2 & 1\\ 1 & 2\end{pmatrix}$.
        <ul>
          <li><b>Eigenvectors.</b> $A\binom11 = \binom33$ and $A\binom{1}{-1} = \binom{1}{-1}$, so the eigenvalues are $3$ and $1$, with orthogonal eigenvectors $\tfrac1{\sqrt2}(1, 1)$ and $\tfrac1{\sqrt2}(1, -1)$.</li>
          <li><b>Checks.</b> $\tr A = 4 = 3 + 1$ and $\det A = 3 = 3 \cdot 1$.</li>
          <li><b>Powers.</b> $A^{10} = 3^{10}v_1v_1^\top + 1^{10}v_2v_2^\top$, so its entries are $\frac{3^{10} \pm 1}{2}$, giving $\begin{pmatrix}29525 & 29524\\ 29524 & 29525\end{pmatrix}$ with no multiplying.</li>
          <li><b>Rayleigh.</b> For $x = (1, 0)$, $x^\top Ax / x^\top x = 2$, between $1$ and $3$ as it must be.</li>
        </ul>`,
      },
      {
        title: T`What a symmetric matrix does`,
        body: T`The spectral theorem says $A = Q\Lambda Q^\top$, with $Q$ orthogonal and $\Lambda$ diagonal. Read from right to left, that's a recipe for applying $A$. Rotate into the eigenbasis, scale each coordinate by its eigenvalue, then rotate back. So a symmetric matrix is just a scaling along some perpendicular axes. It turns the unit circle into an ellipse whose axes are the eigenvectors, with semi-axis lengths $|\lambda_i|$.

        Everything about $A$ then becomes a statement about the numbers on the diagonal. $A^k = Q\Lambda^kQ^\top$ scales by $\lambda_i^k$. $A^{-1}$ exists exactly when no $\lambda_i$ is $0$. $A$ is positive semidefinite exactly when every $\lambda_i \ge 0$, so it never flips a direction. And the rank is the number of nonzero eigenvalues.

        Null space and column space fit in too. Applying $A$ to $x = \sum_ic_iv_i$ gives $\sum_i\lambda_ic_iv_i$, so any component along an eigenvector with $\lambda_i = 0$ disappears. Those eigenvectors span the null space, and the others span the column space. That's rank–nullity in this basis, since the two counts add up to $n$.`,
      },
      {
        title: "Why power iteration works",
        body: T`Write a starting vector in the eigenbasis, $x = \sum_i c_iv_i$. Then $A^kx = \sum_i c_i\lambda_i^kv_i$, and if $|\lambda_1| > |\lambda_2|$ the first term wins. After normalizing, the other components shrink by a factor of about $|\lambda_2/\lambda_1|$ per step, so getting within $\eps$ takes about $\frac{\ln(1/\eps)}{\ln|\lambda_1/\lambda_2|}$ steps. A big gap between the top two eigenvalues means fast convergence. The same gap controls how fast random walks mix and how well spectral partitioning works.`,
      },
      {
        title: "Why symmetric matrices behave so well",
        body: T`<b>Real eigenvalues.</b> If $Av = \lambda v$ with $v$ complex, then $\bar v^\top Av = \lambda\|v\|^2$. For real symmetric $A$, the left side equals its own conjugate, so $\lambda$ is real.

        <b>Orthogonal eigenvectors.</b> If $Au = \lambda u$ and $Av = \mu v$ with $\lambda \ne \mu$, then $\lambda u^\top v = (Au)^\top v = u^\top Av = \mu u^\top v$, which forces $u^\top v = 0$.

        <b>The Rayleigh quotient.</b> Write $x = \sum_ic_iv_i$ in the eigenbasis. Then $\frac{x^\top Ax}{x^\top x} = \frac{\sum_i\lambda_ic_i^2}{\sum_ic_i^2}$, a weighted average of the eigenvalues. So it lies between $\lambda_{\min}$ and $\lambda_{\max}$, and it reaches each one at the matching eigenvector. Restricting $x$ to be orthogonal to the top eigenvector removes $\lambda_1$ from the average, which is where the variational formula for $\lambda_2$ comes from. Every test-vector bound on an eigenvalue is this one line.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Eigenvalues don't add.</b> In general the eigenvalues of $A + B$ are not sums of eigenvalues of $A$ and $B$, unless the two share eigenvectors. The traces do add.</li>
          <li><b>Not every matrix is diagonalizable.</b> $\begin{pmatrix}0 & 1\\0 & 0\end{pmatrix}$ has only the eigenvalue $0$ and a single eigenvector direction. Symmetric matrices are always fine.</li>
          <li><b>$AB \ne BA$.</b> But $AB$ and $BA$ have the same nonzero eigenvalues, and the same trace.</li>
          <li><b>Rank is not the number of nonzero entries.</b> The all-ones matrix is completely dense and has rank $1$.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "What a symmetric matrix does to the circle",
      caption: T`The matrix $A = \begin{pmatrix}a & b\\ b & c\end{pmatrix}$ maps the unit circle (grey) to an ellipse (blue). The ellipse's axes point along the eigenvectors, and their half-lengths are the absolute eigenvalues, drawn as the orange and green arrows. The yellow arrow is a unit vector $x$, and the purple arrow is $Ax$. The Rayleigh quotient $x^\top Ax$ always lies between the two eigenvalues, and hits them when $x$ lines up with an eigenvector.`,
      mount(el) {
        let a = 2, b = 1, c = 2, th = 20;
        const f2 = (v) => v.toFixed(2);
        controls(el, [
          { id: "a", type: "range", label: "a", min: -3, max: 3, step: 0.25, value: a, fmt: f2 },
          { id: "b", type: "range", label: "b", min: -3, max: 3, step: 0.25, value: b, fmt: f2 },
          { id: "c", type: "range", label: "c", min: -3, max: 3, step: 0.25, value: c, fmt: f2 },
          { id: "th", type: "range", label: "angle of x", min: 0, max: 180, step: 1, value: th, fmt: (v) => `${v}°` },
        ], (v) => { a = v.a; b = v.b; c = v.c; th = v.th; draw(); });
        const host = div(el, "");
        const st = stats(el, [{ id: "ev", label: "Eigenvalues" }, { id: "tr", label: "Trace = sum" }, { id: "det", label: "Determinant = product" }, { id: "ray", label: "Rayleigh xᵀAx" }, { id: "psd", label: "PSD?" }]);
        function draw() {
          const { l1, l2, v1, v2 } = eig2(a, b, c);
          const R = Math.max(1.3, Math.abs(l1), Math.abs(l2)) * 1.15, S = 320, k = S / 2 / R, o = S / 2;
          const P = ([x, y]) => [o + k * x, o - k * y];
          const circ = [], ell = [];
          for (let i = 0; i <= 120; i++) {
            const t = (2 * Math.PI * i) / 120, x = [Math.cos(t), Math.sin(t)];
            circ.push(P(x)); ell.push(P([a * x[0] + b * x[1], b * x[0] + c * x[1]]));
          }
          const path = (pts) => "M" + pts.map((q) => q.map((z) => z.toFixed(1)).join(",")).join("L");
          const arrow = (to, col, w) => { const [x2, y2] = P(to); return `<line x1="${o}" y1="${o}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${w}"/><circle cx="${x2}" cy="${y2}" r="${w + 1.5}" fill="${col}"/>`; };
          const t = (th * Math.PI) / 180, x = [Math.cos(t), Math.sin(t)], Ax = [a * x[0] + b * x[1], b * x[0] + c * x[1]];
          host.innerHTML = `<svg class="pic" viewBox="0 0 ${S} ${S}" style="max-width:340px;margin:0 auto;display:block">
            <line x1="0" y1="${o}" x2="${S}" y2="${o}" class="edge"/><line x1="${o}" y1="0" x2="${o}" y2="${S}" class="edge"/>
            <path d="${path(circ)}" fill="none" stroke="var(--ink-3)" stroke-dasharray="4 4" stroke-width="1.3"/>
            <path d="${path(ell)}" fill="color-mix(in srgb, var(--s1) 12%, transparent)" stroke="var(--s1)" stroke-width="2"/>
            ${arrow([l1 * v1[0], l1 * v1[1]], "var(--s2)", 2.5)}${arrow([l2 * v2[0], l2 * v2[1]], "var(--s3)", 2.5)}
            ${arrow(Ax, "var(--s7)", 2)}${arrow(x, "var(--s4)", 2)}</svg>`;
          const ray = x[0] * Ax[0] + x[1] * Ax[1];
          st.update({
            ev: `${f2(l1)} and ${f2(l2)}`,
            tr: `${f2(a + c)} = ${f2(l1 + l2)}`,
            det: `${f2(a * c - b * b)} = ${f2(l1 * l2)}`,
            ray: f2(ray),
            psd: l2 >= -1e-9 ? "yes" : "no, λ₂ < 0",
          });
        }
        draw();
      },
    },
    thumbs: [
      T`For a symmetric matrix, guess eigenvectors from its symmetries first. The all-ones vector is one whenever every row has the same sum.`,
      T`Check eigenvalues with the trace and determinant. For a $2 \times 2$ matrix those two numbers determine both eigenvalues.`,
      T`To lower-bound the top eigenvalue, plug a test vector into the Rayleigh quotient. To upper-bound it, use a norm like the maximum row sum.`,
      T`When you need $A^k$ or $f(A)$, diagonalize, apply the function to the eigenvalues, and change back.`,
    ],
    uses: [
      T`<b>Spectral graph theory.</b> Adjacency and Laplacian eigenvalues measure connectivity, expansion and mixing, as in Cheeger's inequality.`,
      T`<b>PageRank and power iteration.</b> The top eigenvector of a huge sparse matrix, found by repeated multiplication.`,
      T`<b>Statistics and learning.</b> Principal component analysis (PCA) keeps the top eigenvectors of a covariance matrix, and least squares is a projection onto a column space.`,
      T`<b>Randomized numerical linear algebra.</b> Trace estimation with random vectors, sketching for low-rank approximation, and random projections.`,
    ],
    refs: [
      { title: "Linear Algebra Done Right", by: "Sheldon Axler", year: 2024, url: "https://linear.axler.net/", note: T`Chapters 5 and 7 build eigenvalues and the spectral theorem carefully, without determinants.` },
      { title: "Introduction to Linear Algebra", by: "Gilbert Strang", year: 2023, note: T`A concrete, computational treatment, with the four subspaces and many worked examples.` },
      { title: "Foundations of Data Science", by: "Avrim Blum, John Hopcroft and Ravi Kannan", year: 2020, url: "https://www.cs.cornell.edu/jeh/book.pdf", note: T`Chapter 3 develops the singular value decomposition and power iteration with data in mind.` },
    ],
  },

  problems: [
    {
      id: "eig2",
      title: "Eigenvalues of a symmetric pair",
      level: 1,
      gen: (r) => r.pick([{ a: 2, b: 1 }, { a: 5, b: 3 }, { a: 4, b: 4 }, { a: 3, b: 1 }]),
      prompt: (p) => T`What is the larger eigenvalue of $A = \begin{pmatrix}${p.a} & ${p.b}\\ ${p.b} & ${p.a}\end{pmatrix}$?`,
      answer: { type: "number", value: (p) => p.a + p.b, traps: [{ value: (p) => p.a - p.b, say: "That's the smaller one." }] },
      hints: [T`Try $A\binom11$ and $A\binom{1}{-1}$.`],
      solution: (p) => T`$A\binom11 = ${p.a + p.b}\binom11$ and $A\binom{1}{-1} = ${p.a - p.b}\binom{1}{-1}$, so the eigenvalues are $${p.a + p.b}$ and $${p.a - p.b}$. Any matrix that is unchanged by swapping the two coordinates has these eigenvectors.`,
      takeaway: T`Symmetry suggests eigenvectors. Here they are $(1, 1)$ and $(1, -1)$.`,
      followups: [
        {
          id: "eig2-commute",
          title: "Which matrices commute with it?",
          teaser: "Shared eigenvectors.",
          level: 1,
          prompt: () => T`Which of these matrices commutes with $A$, whatever the numbers in $A$ are?`,
          answer: {
            type: "choice",
            options: () => [T`$\begin{pmatrix}5 & -2\\ -2 & 5\end{pmatrix}$`, T`$\begin{pmatrix}1 & 0\\ 0 & 2\end{pmatrix}$`, T`$\begin{pmatrix}0 & 1\\ -1 & 0\end{pmatrix}$`, T`$\begin{pmatrix}1 & 2\\ 2 & 3\end{pmatrix}$`],
            correct: () => 0,
            why: [null, T`Its eigenvectors are $(1, 0)$ and $(0, 1)$, which $A$ doesn't share unless its off-diagonal entry is $0$.`, T`Multiply it out. $AB$ and $BA$ differ unless the off-diagonal entry of $A$ is $0$.`, T`Its eigenvectors aren't $(1, 1)$ and $(1, -1)$, since swapping the coordinates changes it.`],
          },
          hints: [T`Two diagonalizable matrices with the same eigenvectors commute, since in that basis both are diagonal.`, T`Which option is unchanged by swapping the two coordinates, like $A$?`],
          solution: () => T`Every matrix of the form $\begin{pmatrix}c & d\\ d & c\end{pmatrix}$ has eigenvectors $(1, 1)$ and $(1, -1)$, so in that basis it and $A$ are both diagonal, and diagonal matrices commute. That's $\begin{pmatrix}5 & -2\\ -2 & 5\end{pmatrix}$, with eigenvalues $3$ and $7$. For symmetric matrices the converse holds too. They commute exactly when they can be diagonalized by the same orthonormal basis.`,
          takeaway: "Symmetric matrices commute exactly when they share an orthonormal basis of eigenvectors.",
        },
        {
          id: "eig2-cube",
          title: "A power without multiplying",
          teaser: "Use the spectral decomposition.",
          level: 2,
          prompt: () => T`What is the top-left entry of $A^3$?`,
          answer: { type: "number", value: (p) => ((p.a + p.b) ** 3 + (p.a - p.b) ** 3) / 2 },
          hints: [T`$A^3 = \lambda_1^3v_1v_1^\top + \lambda_2^3v_2v_2^\top$ with $v_1 = \tfrac1{\sqrt2}(1, 1)$ and $v_2 = \tfrac1{\sqrt2}(1, -1)$.`, T`The top-left entry of each $v_iv_i^\top$ is $\tfrac12$.`],
          solution: (p) => T`$\frac{${p.a + p.b}^3 + ${p.a - p.b}^3}{2} = \frac{${(p.a + p.b) ** 3} + ${(p.a - p.b) ** 3}}{2} = ${((p.a + p.b) ** 3 + (p.a - p.b) ** 3) / 2}$. Diagonalizing turns powers of a matrix into powers of numbers.`,
          takeaway: T`$A^k = \sum_i\lambda_i^k v_iv_i^\top$.`,
        },
      ],
    },

    {
      id: "trace",
      title: "Trace of a square",
      level: 1,
      gen: (r) => r.pick([{ ev: [1, 2, 3] }, { ev: [2, -1, 4] }, { ev: [0, 3, 4] }]),
      prompt: (p) => T`A $3 \times 3$ matrix $A$ has eigenvalues $${p.ev.join(", ")}$. What is $\tr(A^2)$?`,
      answer: { type: "number", value: (p) => p.ev.reduce((s, x) => s + x * x, 0), traps: [{ value: (p) => p.ev.reduce((s, x) => s + x, 0) ** 2, say: T`That's $(\tr A)^2$. The eigenvalues of $A^2$ are the squares.` }] },
      hints: [T`$A^2$ has eigenvalues $\lambda_i^2$.`],
      solution: (p) => T`$\tr(A^2) = \sum_i\lambda_i^2 = ${p.ev.map((x) => (x < 0 ? `(${x})^2` : `${x}^2`)).join(" + ")} = ${p.ev.reduce((s, x) => s + x * x, 0)}$. For a graph's adjacency matrix, $\tr(A^2)$ counts closed walks of length $2$, which is twice the number of edges.`,
      takeaway: T`$\tr(A^k) = \sum_i\lambda_i^k$.`,
      followups: [
        {
          id: "trace-rank",
          title: "Rank from eigenvalues?",
          teaser: "Repeated eigenvalues hide information.",
          level: 2,
          prompt: () => T`Another $3 \times 3$ matrix $B$ has eigenvalues $0$, $0$ and $5$. What is the largest rank $B$ can have?`,
          answer: { type: "number", int: true, value: () => 2, traps: [{ value: () => 1, say: T`That's the rank if $B$ is diagonalizable. It doesn't have to be.` }, { value: () => 3, say: T`$0$ is an eigenvalue, so $B$ is singular.` }] },
          hints: [
            T`If $B$ were diagonalizable, its rank would be the number of nonzero eigenvalues.`,
            T`$B$ need not be diagonalizable. Try a block like $\begin{pmatrix}0 & 1\\ 0 & 0\end{pmatrix}$, which has eigenvalue $0$ twice.`,
          ],
          solution: () => T`$B = \begin{pmatrix}0 & 1 & 0\\ 0 & 0 & 0\\ 0 & 0 & 5\end{pmatrix}$ is upper triangular with diagonal $0, 0, 5$, so those are its eigenvalues, and it has rank $2$. Rank $3$ is impossible because $0$ is an eigenvalue. So the eigenvalues don't determine the rank. They only give a lower bound, the number of nonzero eigenvalues counted with multiplicity, and for symmetric matrices, which are always diagonalizable, that bound is exact.`,
          takeaway: "Eigenvalues determine the rank only for diagonalizable matrices, such as symmetric ones.",
        },
      ],
    },

    {
      id: "rank",
      title: "Rank and null space",
      level: 1,
      gen: (r) => r.pick([{ m: 5, n: 8, k: 3 }, { m: 10, n: 10, k: 7 }, { m: 4, n: 12, k: 4 }]),
      prompt: (p) => T`A $${p.m} \times ${p.n}$ matrix $A$ has rank $${p.k}$. What is the dimension of its null space, the set of $x \in \R^{${p.n}}$ with $Ax = 0$?`,
      answer: { type: "number", int: true, value: (p) => p.n - p.k, traps: [{ value: (p) => p.m - p.k, say: T`The null space lives in the input space, which has dimension $n$, the number of columns.` }] },
      hints: [T`Rank–nullity counts dimensions of the input space, $\R^n$.`],
      solution: (p) => T`$${p.n} - ${p.k} = ${p.n - p.k}$. The input space has dimension $${p.n}$, of which $${p.k}$ dimensions survive to the output and the rest are sent to $0$.`,
      takeaway: "rank + nullity = number of columns.",
      followups: [
        {
          id: "rank-ones",
          title: "The all-ones matrix",
          teaser: "Dense, but rank one.",
          level: 1,
          prompt: () => T`$J$ is the $10 \times 10$ matrix of all ones. How many of its eigenvalues are $0$, counted with multiplicity?`,
          answer: { type: "number", int: true, value: () => 9, traps: [{ value: () => 0, say: T`$J$ is completely dense, but every row is the same.` }] },
          hints: [T`$J = \one\one^\top$ has rank $1$. What is the dimension of its null space?`],
          solution: () => T`$J$ has rank $1$, so its null space, every vector whose entries sum to $0$, has dimension $9$. The remaining eigenvalue is $10$, on $\one$, which matches $\tr J = 10$.`,
          takeaway: "Rank one means one nonzero eigenvalue.",
        },
      ],
    },

    {
      id: "rayleigh",
      title: "A lower bound from one test vector",
      level: 2,
      gen: (r) => r.pick([{ n: 10, m: 30 }, { n: 20, m: 50 }, { n: 100, m: 400 }]),
      prompt: (p) => T`A graph has $${p.n}$ vertices and $${p.m}$ edges, with adjacency matrix $A$. Using the all-ones vector in the Rayleigh quotient $\frac{x^\top Ax}{x^\top x}$, what lower bound do you get on the largest eigenvalue of $A$?`,
      answer: { type: "number", value: (p) => (2 * p.m) / p.n, traps: [{ value: (p) => p.m / p.n, say: T`Each edge is counted twice in $x^\top Ax$, once from each end.` }] },
      hints: [T`$\one^\top A\one$ adds up every entry of $A$, which is twice the number of edges.`],
      solution: (p) => T`$\one^\top A\one = 2\cdot${p.m} = ${2 * p.m}$ and $\one^\top\one = ${p.n}$, so $\lambda_{\max} \ge ${(2 * p.m) / p.n}$, the average degree. Equality holds for regular graphs, whose top eigenvector is exactly $\one$.`,
      takeaway: "The top adjacency eigenvalue is at least the average degree.",
      followups: [
        {
          id: "rayleigh-max",
          title: "An upper bound too",
          teaser: "The other side of the sandwich.",
          level: 2,
          prompt: () => T`Which quantity is always an upper bound on the largest eigenvalue of an adjacency matrix?`,
          answer: {
            type: "choice",
            options: () => ["The maximum degree", "The average degree", "The number of edges divided by 2", "The minimum degree"],
            correct: () => 0,
            why: [null, "That's the lower bound.", "Far too large in general.", "That can be much smaller than the top eigenvalue."],
          },
          hints: [T`Take the eigenvector $v$ and look at its largest entry $v_i$. What is $(Av)_i$ at most?`],
          solution: () => T`The maximum degree. If $Av = \lambda v$ and $v_i$ is the largest entry in absolute value, then $|\lambda v_i| = |\sum_{j \sim i}v_j| \le \deg(i)\,|v_i|$. So $\text{average degree} \le \lambda_{\max} \le \text{maximum degree}$.`,
          takeaway: T`Average degree $\le \lambda_{\max} \le$ maximum degree.`,
        },
      ],
    },

    {
      id: "power",
      title: "How fast is power iteration?",
      level: 2,
      gen: (r) => r.pick([{ l1: 10, l2: 9 }, { l1: 2, l2: 1 }, { l1: 4, l2: 3 }]),
      prompt: (p) => T`A symmetric matrix has top eigenvalues $\lambda_1 = ${p.l1}$ and $\lambda_2 = ${p.l2}$. In power iteration, the error shrinks by a factor of about $\lambda_2/\lambda_1$ per step. About how many steps make it $1000$ times smaller?`,
      answer: { type: "number", approx: true, value: (p) => Math.log(1000) / Math.log(p.l1 / p.l2) },
      hints: [(p) => T`Solve $(${p.l2}/${p.l1})^k = 10^{-3}$, so $k = \frac{\ln 1000}{\ln(${p.l1}/${p.l2})}$, with $\ln 1000 \approx 6.91$.`],
      solution: (p) => T`$k = \frac{6.91}{\ln(${p.l1}/${p.l2})} \approx ${fmt(Math.log(1000) / Math.log(p.l1 / p.l2), 3)}$ steps. ${p.l1 / p.l2 > 1.5 ? "A big gap between the top two eigenvalues makes power iteration fast." : "A small gap makes it slow, since the second eigenvector takes a long time to fade."}`,
      takeaway: T`Power iteration needs about $\ln(1/\eps)/\ln(\lambda_1/\lambda_2)$ steps, so the eigengap sets the speed.`,
    },

    {
      id: "hutchinson",
      title: "Estimating a trace with random signs",
      level: 2,
      gen: (r) => r.pick([{ A: [[3, 1], [1, 5]] }, { A: [[2, -4], [-4, 7]] }, { A: [[10, 3], [3, -2]] }]),
      prompt: (p) => T`$x$ has independent uniform $\pm1$ entries and $A = \begin{pmatrix}${p.A[0][0]} & ${p.A[0][1]}\\ ${p.A[1][0]} & ${p.A[1][1]}\end{pmatrix}$. What is $\E[x^\top Ax]$?`,
      answer: { type: "number", value: (p) => p.A[0][0] + p.A[1][1], traps: [{ value: (p) => p.A[0][0] + p.A[0][1] + p.A[1][0] + p.A[1][1], say: "That's the sum of all entries, what you'd get with $x = (1, 1)$. The cross terms average out." }] },
      hints: [T`$x^\top Ax = \sum_{i,j}A_{ij}x_ix_j$, and $\E[x_ix_j]$ is $1$ if $i = j$ and $0$ otherwise.`],
      solution: (p) => T`Only the diagonal terms survive, since $\E[x_ix_j] = 0$ for $i \ne j$ and $x_i^2 = 1$. So $\E[x^\top Ax] = \tr A = ${p.A[0][0] + p.A[1][1]}$. Equivalently $\E[x^\top Ax] = \tr\big(A\,\E[xx^\top]\big) = \tr A$. Averaging this over a few random $x$ estimates the trace of a huge matrix you can only multiply by vectors, which is Hutchinson's estimator.`,
      check: (p, r) => {
        let s = 0;
        for (let t = 0; t < 20000; t++) { const x = [r() < 0.5 ? 1 : -1, r() < 0.5 ? 1 : -1]; s += x[0] * (p.A[0][0] * x[0] + p.A[0][1] * x[1]) + x[1] * (p.A[1][0] * x[0] + p.A[1][1] * x[1]); }
        return { value: s / 20000, abs: 0.3 };
      },
      takeaway: T`$\E[x^\top Ax] = \tr A$ for random sign vectors, by the cyclic trace rule.`,
    },
    {
      id: "rank3",
      title: "The rank of a distance table",
      level: 2,
      prompt: () => T`The $100\times100$ matrix $A$ has entries $A_{ij} = (i - j)^2$. What is its rank?`,
      answer: {
        type: "number", int: true,
        value: () => 3,
        traps: [{ value: () => 100, say: T`The entries follow a simple formula. Expand $(i - j)^2$.` }, { value: () => 2, say: T`Count all three terms of $i^2 - 2ij + j^2$.` }],
      },
      hints: [T`$(i - j)^2 = i^2 - 2ij + j^2$.`, T`Each term is a rank-one matrix, such as $u\one^\top$ with $u_i = i^2$, or $vv^\top$ with $v_i = i$.`],
      solution: () => T`$A = u\one^\top - 2vv^\top + \one u^\top$ with $u_i = i^2$ and $v_i = i$, a sum of three rank-one matrices, so the rank is at most $3$, and it is exactly $3$ because $u$, $v$ and $\one$ are independent. Squared distances of points on a line always give rank $3$, and points in $\R^k$ give rank at most $k + 2$, which is the starting point of classical multidimensional scaling.`,
      takeaway: T`Entries that are a sum of $k$ products $f(i)g(j)$ give rank at most $k$.`,
      check: () => {
        const n = 12, A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i - j) ** 2));
        let rank = 0;
        for (let c = 0; c < n && rank < n; c++) {
          let piv = -1, best = 1e-9;
          for (let r2 = rank; r2 < n; r2++) if (Math.abs(A[r2][c]) > best) { best = Math.abs(A[r2][c]); piv = r2; }
          if (piv < 0) continue;
          [A[rank], A[piv]] = [A[piv], A[rank]];
          for (let r2 = 0; r2 < n; r2++) if (r2 !== rank) { const f = A[r2][c] / A[rank][c]; for (let k = 0; k < n; k++) A[r2][k] -= f * A[rank][k]; }
          rank++;
        }
        return { value: rank, tol: 1e-9 };
      },
    },
    {
      id: "cuberoot",
      title: "A cube root of the identity",
      level: 3,
      prompt: () => T`$A$ is a real $5 \times 5$ matrix with $A^3 = I$ and $\tr A = -1$. What is the rank of $A - I$?`,
      answer: {
        type: "number", int: true,
        value: () => 4,
        traps: [{ value: () => 1, say: T`That's the dimension of the null space of $A - I$. The rank is the rest.` }, { value: () => 5, say: T`Then $1$ wouldn't be an eigenvalue. Count how often each eigenvalue appears, using the trace.` }],
      },
      hints: [
        T`The polynomial $x^3 - 1$ has three distinct roots $1, \omega, \bar\omega$, and $A$ satisfies it. So $A$ is diagonalizable over $\C$, with eigenvalues among these three.`,
        T`$A$ is real, so $\omega$ and $\bar\omega$ appear equally often. If $1$ appears $k$ times and each of the others $m$ times, then $k + 2m = 5$ and $\tr A = k + m(\omega + \bar\omega) = k - m$.`,
      ],
      solution: () => T`$k + 2m = 5$ and $k - m = -1$ give $k = 1$ and $m = 2$. Because $A$ is diagonalizable, the null space of $A - I$ is the whole eigenspace for $1$, of dimension $k = 1$, so the rank is $4$. An example is a $1$ followed by two $120^\circ$ rotations as $2 \times 2$ blocks on the diagonal. Diagonalizability is the step people skip. In general an eigenvalue's eigenspace can be smaller than its multiplicity, but a matrix that satisfies a polynomial with distinct roots has no nontrivial Jordan blocks.`,
      takeaway: "A matrix that satisfies a polynomial with distinct roots is diagonalizable, and a real one has its complex eigenvalues in conjugate pairs.",
    },
  ],
};
