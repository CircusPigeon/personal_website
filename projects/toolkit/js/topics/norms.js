import { symEigen, rng as makeRng } from "../num.js?v=1c393a4001c2";
import { fmtTex as N, fmt } from "../format.js?v=1c393a4001c2";
import { chart } from "../plot.js?v=1c393a4001c2";
import { curves } from "../viz/pics.js?v=1c393a4001c2";
import { controls, stats, div } from "../widgets.js?v=1c393a4001c2";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

const pnorm = (v, p) => (p === Infinity ? Math.max(...v.map(Math.abs)) : Math.pow(v.reduce((s, x) => s + Math.abs(x) ** p, 0), 1 / p));
const VECS = [[3, -7, 2, 5], [1, -2, 2, 4], [6, 0, -3, 2]];
const vtex = (v) => `(${v.join(", ")})`;

// singular values of a random n x n sign matrix, scaled by sqrt(n)
function randomSingular(n, seed) {
  const r = makeRng(seed);
  const A = Array.from({ length: n }, () => Array.from({ length: n }, () => (r() < 0.5 ? -1 : 1)));
  const G = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => {
    let s = 0;
    for (let k = 0; k < n; k++) s += A[k][i] * A[k][j];
    return s;
  }));
  return symEigen(G).values.map((v) => Math.sqrt(Math.max(0, v)) / Math.sqrt(n));
}

export default {
  id: "norms",
  name: "Norms & matrices",
  short: "Norms",
  area: "opt",
  blurb: "ℓp norms and how far apart they can be, Hölder duality, and the operator, Frobenius and nuclear norms of a matrix.",
  seeAlso: ["highdim", "convex", "ineq", "spectral"],
  learn: {
    intro: T`On $\R^n$ all norms are equivalent, but the constants depend on $n$, and in TCS the constants are the whole story. For the three norms that matter most,
    $$\|x\|_\infty \le \|x\|_2 \le \|x\|_1 \le \sqrt n\,\|x\|_2 \le n\,\|x\|_\infty,$$
    and each inequality is tight: the left ends for a vector with a single nonzero entry, the right ends for a vector with all entries equal. "Spread out" and "concentrated" vectors sit at opposite ends, which is why switching norms costs $\sqrt n$ in so many arguments.

    Matrices have several natural norms too. The **operator norm** $\|A\|_2$ (largest singular value) measures the most $A$ can stretch a vector. The **Frobenius norm** $\|A\|_F = \sqrt{\sum_{ij}a_{ij}^2}$ is the $\ell_2$ norm of the entries, and equals $\sqrt{\sum_i\sigma_i^2}$. The **nuclear norm** $\|A\|_* = \sum_i\sigma_i$ is the $\ell_1$ norm of the singular values. They are the $\ell_\infty$, $\ell_2$ and $\ell_1$ norms of the singular value vector, so the same equivalence constants apply, with the rank in place of $n$.`,
    facts: [
      { name: "Norm equivalence", tex: T`$$\|x\|_q \le \|x\|_p \le n^{1/p - 1/q}\,\|x\|_q \qquad (1 \le p \le q \le \infty)$$`, when: T`Left: tight for $x = e_1$. Right: tight for $x = \one$ (by Hölder).` },
      { name: "Hölder and duality", tex: T`$$|\langle x, y\rangle| \le \|x\|_p\|y\|_q \quad (\tfrac1p + \tfrac1q = 1), \qquad \max_{\|x\|_p \le 1}\langle x, y\rangle = \|y\|_q$$`, when: T`Dual pairs: $\ell_1 \leftrightarrow \ell_\infty$, $\ell_2 \leftrightarrow \ell_2$. Cauchy–Schwarz is $p = q = 2$.` },
      { name: "Matrix norms via singular values", tex: T`$$\|A\|_2 = \sigma_1, \qquad \|A\|_F = \sqrt{\textstyle\sum_i\sigma_i^2} = \sqrt{\tr(A^\top A)}, \qquad \|A\|_* = \textstyle\sum_i\sigma_i$$`, when: "For symmetric A, singular values are the absolute values of the eigenvalues." },
      { name: "Their equivalence", tex: T`$$\|A\|_2 \le \|A\|_F \le \sqrt{r}\,\|A\|_2, \qquad \|A\|_F \le \|A\|_* \le \sqrt r\,\|A\|_F \qquad (r = \operatorname{rank} A)$$`, when: "Equalities: rank one on the left, equal nonzero singular values on the right." },
      { name: "Best low-rank approximation (Eckart–Young)", tex: T`$$\min_{\operatorname{rank}B \le k}\|A - B\|_2 = \sigma_{k+1}, \qquad \min_{\operatorname{rank}B \le k}\|A - B\|_F = \Big(\sum_{i > k}\sigma_i^2\Big)^{1/2}$$`, when: "Both achieved by truncating the SVD." },
    ],
    sections: [
      {
        title: "Where the √n comes from",
        body: T`$\|x\|_1 = \langle |x|, \one\rangle \le \|x\|_2\|\one\|_2 = \sqrt n\|x\|_2$ by Cauchy–Schwarz, with equality iff $|x|$ is parallel to $\one$. In words: the $\ell_1$ norm adds magnitudes, the $\ell_2$ norm adds their squares, and they disagree most when the mass is spread evenly. A random $\pm1$ vector is extremal: $\|x\|_1 = n$, $\|x\|_2 = \sqrt n$.`,
      },
      {
        title: "Frobenius versus operator norm",
        body: T`$\|A\|_F^2$ is the sum of all $\sigma_i^2$ while $\|A\|_2^2$ is only the largest, so their ratio $\|A\|_F^2/\|A\|_2^2$ (the "stable rank") counts roughly how many directions carry the matrix's energy. A rank-one matrix has stable rank $1$. The identity has stable rank $n$. A random $n\times n$ sign matrix has $\|A\|_F = n$ but $\|A\|_2 \approx 2\sqrt n$: stable rank about $n/4$, spread across all directions.`,
      },
    ],
    playground: {
      title: "Unit balls of the ℓp norms",
      caption: T`The unit balls of $\ell_1$ (diamond), $\ell_2$ (circle), $\ell_\infty$ (square) and $\ell_p$ for your $p$. The arrow is a unit vector in $\ell_2$ at the chosen angle; along the axes all three norms agree, along the diagonal they differ by $\sqrt 2$, which in $n$ dimensions becomes $\sqrt n$.`,
      mount(el) {
        let p = 3, th = 30;
        controls(el, [
          { id: "p", type: "range", label: "p", min: 1, max: 12, step: 0.25, value: p, fmt: (v) => v.toFixed(2) },
          { id: "th", type: "range", label: "angle", min: 0, max: 90, step: 1, value: th, fmt: (v) => `${v}°` },
        ], (v) => { p = v.p; th = v.th; draw(); });
        const box = div(el, "");
        const st = stats(el, [{ id: "l1", label: "‖x‖₁" }, { id: "l2", label: "‖x‖₂" }, { id: "linf", label: "‖x‖∞" }, { id: "lp", label: "‖x‖_p" }]);
        function ball(q) {
          const pts = [];
          for (let i = 0; i <= 360; i++) {
            const t = (i * Math.PI) / 180, v = [Math.cos(t), Math.sin(t)];
            const s = pnorm(v, q);
            pts.push([v[0] / s, v[1] / s]);
          }
          return pts;
        }
        function draw() {
          const S = 300, c = S / 2, k = S * 0.36;
          const path = (pts) => "M" + pts.map(([x, y]) => `${(c + k * x).toFixed(1)},${(c - k * y).toFixed(1)}`).join("L") + "Z";
          const t = (th * Math.PI) / 180, x = [Math.cos(t), Math.sin(t)];
          const svg = document.createElementNS(NS, "svg");
          svg.setAttribute("viewBox", `0 0 ${S} ${S}`);
          svg.setAttribute("class", "pic");
          svg.style.maxWidth = "340px";
          svg.style.margin = "0 auto";
          svg.innerHTML = `
            <line x1="0" y1="${c}" x2="${S}" y2="${c}" class="edge"/><line x1="${c}" y1="0" x2="${c}" y2="${S}" class="edge"/>
            <path d="${path(ball(1))}" fill="none" stroke="var(--s2)" stroke-width="2"/>
            <path d="${path(ball(2))}" fill="none" stroke="var(--s1)" stroke-width="2"/>
            <path d="${path(ball(Infinity))}" fill="none" stroke="var(--s3)" stroke-width="2"/>
            <path d="${path(ball(p))}" fill="color-mix(in srgb, var(--s7) 12%, transparent)" stroke="var(--s7)" stroke-width="2.5" stroke-dasharray="6 4"/>
            <line x1="${c}" y1="${c}" x2="${c + k * x[0]}" y2="${c - k * x[1]}" stroke="var(--ink)" stroke-width="2.5"/>
            <circle cx="${c + k * x[0]}" cy="${c - k * x[1]}" r="5" fill="var(--ink)" stroke="var(--card)" stroke-width="2"/>`;
          box.innerHTML = `<div class="chart-legend"><span><i class="sw ln" style="--c:var(--s2)"></i>ℓ₁</span><span><i class="sw ln" style="--c:var(--s1)"></i>ℓ₂</span><span><i class="sw ln" style="--c:var(--s3)"></i>ℓ∞</span><span><i class="sw ln dash" style="--c:var(--s7)"></i>ℓ_p, p = ${p.toFixed(2)}</span></div>`;
          box.appendChild(svg);
          st.update({ l1: fmt(pnorm(x, 1), 4), l2: fmt(pnorm(x, 2), 4), linf: fmt(pnorm(x, Infinity), 4), lp: fmt(pnorm(x, p), 4) });
        }
        draw();
      },
    },
    thumbs: [
      T`Moving from $\ell_2$ to $\ell_1$ (or $\ell_\infty$ to $\ell_2$) costs $\sqrt n$ in the worst case; the worst case is a spread-out vector.`,
      T`To maximize a linear function over a norm ball, use the dual norm: over the $\ell_1$ ball pick the largest coordinate, over the $\ell_\infty$ ball pick signs.`,
      T`$\|A\|_F$ is easy to compute (sum of squared entries) and bounds $\|A\|_2$ from above; that's often all you need.`,
      T`Random matrices are far from low rank: their energy $\|A\|_F^2$ is spread over all singular values.`,
    ],
    uses: [
      T`<b>Sparsity and compressed sensing:</b> $\ell_1$ as a proxy for sparsity; $\|x\|_1 \le \sqrt{k}\|x\|_2$ for $k$-sparse $x$.`,
      T`<b>Low-rank approximation and PCA:</b> Eckart–Young; the nuclear norm as a convex proxy for rank (matrix completion).`,
      T`<b>Streaming and sketching:</b> estimating $\ell_p$ norms of frequency vectors; $\ell_2$ via AMS, $\ell_0$ via distinct elements.`,
      T`<b>Spectral algorithms:</b> operator norm bounds for random matrices (matrix Chernoff) in sparsification and planted-structure recovery.`,
    ],
  },

  problems: [
    {
      id: "equivalence",
      title: "How big can the ℓ₁ norm get?",
      level: 1,
      gen: (r) => ({ n: r.pick([100, 400, 10000]) }),
      prompt: (p) => T`$x \in \R^{${N(p.n)}}$ has $\|x\|_2 = 1$. What is the largest possible value of $\|x\|_1$?`,
      answer: { type: "number", tol: 0.001, value: (p) => Math.sqrt(p.n), traps: [{ value: () => 1, say: "That's the smallest possible value (a single nonzero entry)." }, { value: (p) => p.n, say: T`That would need entries of size $1$, but then $\|x\|_2 = \sqrt n$.` }] },
      hints: [T`Cauchy–Schwarz with the all-ones vector: $\|x\|_1 = \langle |x|, \one\rangle$.`],
      solution: (p) => T`$\|x\|_1 = \langle |x|, \one\rangle \le \|x\|_2\|\one\|_2 = \sqrt{${N(p.n)}} = ${N(Math.sqrt(p.n))}$, with equality when every $|x_i| = 1/\sqrt{${N(p.n)}}$. The smallest value is $1$, at a standard basis vector. So the ratio $\|x\|_1/\|x\|_2$ ranges over $[1, \sqrt n]$ and measures how spread out $x$ is.`,
      takeaway: T`$\|x\|_2 \le \|x\|_1 \le \sqrt n\|x\|_2$, extremes at $e_1$ and $\one$.`,
      followups: [
        {
          id: "equivalence-inf",
          title: "And the largest entry?",
          teaser: "How small can the largest entry be?",
          level: 1,
          prompt: (p) => T`Same setting, $\|x\|_2 = 1$ in $\R^{${N(p.n)}}$. What is the smallest possible $\|x\|_\infty$?`,
          answer: { type: "number", tol: 0.001, value: (p) => 1 / Math.sqrt(p.n) },
          solution: (p) => T`$1 = \|x\|_2^2 \le n\|x\|_\infty^2$, so $\|x\|_\infty \ge 1/\sqrt n = ${N(1 / Math.sqrt(p.n), 3)}$, again achieved by the flat vector. A unit vector must have some coordinate of size at least $1/\sqrt n$; a random unit vector has all of them about that size.`,
          takeaway: T`$\|x\|_\infty \ge \|x\|_2/\sqrt n$.`,
        },
        {
          id: "equivalence-general",
          title: "The general constant",
          teaser: "And between ℓ₁ and ℓ∞?",
          level: 1,
          prompt: (p) => T`What is the largest possible ratio $\|x\|_1/\|x\|_\infty$ for $x \in \R^{${N(p.n)}}$, $x \ne 0$?`,
          answer: { type: "number", tol: 0.001, value: (p) => p.n },
          solution: (p) => T`$\|x\|_1 \le n\|x\|_\infty$ (each of the $n$ terms is at most the largest), with equality for $\one$: ratio $${N(p.n)}$. In general $\|x\|_p \le n^{1/p - 1/q}\|x\|_q$ for $p \le q$; here $1/1 - 1/\infty = 1$.`,
          takeaway: T`Constant $n^{1/p - 1/q}$ between $\ell_p$ and $\ell_q$.`,
        },
      ],
    },

    {
      id: "holder",
      title: "Maximizing over a norm ball",
      level: 2,
      gen: (r) => ({ y: r.pick(VECS) }),
      prompt: (p) => T`Let $y = ${vtex(p.y)}$. What is the maximum of $\langle x, y\rangle$ over all $x$ with $\|x\|_1 \le 1$?`,
      answer: { type: "number", tol: 0.001, value: (p) => pnorm(p.y, Infinity), traps: [{ value: (p) => pnorm(p.y, 1), say: T`That's the max over the $\ell_\infty$ ball. Over the $\ell_1$ ball you can only spend a total weight of $1$.` }, { value: (p) => pnorm(p.y, 2), say: T`That's the max over the $\ell_2$ ball.` }] },
      hints: [T`A linear function on the $\ell_1$ ball is maximized at a vertex $\pm e_i$.`],
      solution: (p) => T`The $\ell_1$ ball is the convex hull of $\pm e_i$, so the maximum is at a vertex: $\max_i|y_i| = \|y\|_\infty = ${pnorm(p.y, Infinity)}$. In general $\max_{\|x\|_p \le 1}\langle x, y\rangle = \|y\|_q$ with $\tfrac1p + \tfrac1q = 1$: the dual norm.`,
      takeaway: T`The dual of $\ell_1$ is $\ell_\infty$.`,
      followups: [
        {
          id: "holder-inf",
          title: "Over the cube",
          teaser: "Same y, the ℓ∞ ball.",
          level: 1,
          prompt: (p) => T`Same $y = ${vtex(p.y)}$. What is the maximum of $\langle x, y\rangle$ over $\|x\|_\infty \le 1$?`,
          answer: { type: "number", tol: 0.001, value: (p) => pnorm(p.y, 1) },
          solution: (p) => T`Take $x_i = \sgn(y_i)$: the maximum is $\sum_i|y_i| = \|y\|_1 = ${pnorm(p.y, 1)}$.`,
          takeaway: T`The dual of $\ell_\infty$ is $\ell_1$.`,
        },
        {
          id: "holder-2",
          title: "Over the sphere",
          teaser: "And the Euclidean ball?",
          level: 1,
          prompt: (p) => T`Same $y$. What is the maximum of $\langle x, y\rangle$ over $\|x\|_2 \le 1$?`,
          answer: { type: "number", tol: 0.001, value: (p) => pnorm(p.y, 2) },
          solution: (p) => T`$x = y/\|y\|_2$ gives $\|y\|_2 = \sqrt{${p.y.map((v) => v * v).join(" + ")}} = ${N(pnorm(p.y, 2), 4)}$; Cauchy–Schwarz says nothing does better. Note the order $\|y\|_\infty \le \|y\|_2 \le \|y\|_1$: bigger balls give bigger maxima.`,
          takeaway: T`$\ell_2$ is self-dual: Cauchy–Schwarz.`,
        },
      ],
    },

    {
      id: "frobenius",
      title: "Two norms of the all-ones matrix",
      level: 1,
      gen: (r) => ({ n: r.pick([10, 25, 100]) }),
      prompt: (p) => T`$J$ is the $${p.n}\times${p.n}$ matrix with every entry $1$. What is its operator norm $\|J\|_2$ (largest singular value)?`,
      answer: { type: "number", tol: 0.001, value: (p) => p.n, traps: [{ value: (p) => Math.sqrt(p.n), say: T`Try $J$ on the all-ones vector.` }] },
      hints: [T`$J = \one\one^\top$ is rank one.`],
      solution: (p) => T`$J = \one\one^\top$, so $J\one = n\one$ and every vector orthogonal to $\one$ is killed: the singular values are $${p.n}, 0, \dots, 0$ and $\|J\|_2 = ${p.n}$. Its Frobenius norm is $\sqrt{${p.n}^2} = ${p.n}$ too: for a rank-one matrix the two coincide.`,
      takeaway: T`Rank one: $\|A\|_2 = \|A\|_F$.`,
      followups: [
        {
          id: "frobenius-identity",
          title: "The identity",
          teaser: "The opposite extreme.",
          level: 1,
          prompt: (p) => T`What is the Frobenius norm of the $${p.n * p.n}\times${p.n * p.n}$ identity matrix?`,
          answer: { type: "number", tol: 0.001, value: (p) => p.n },
          solution: (p) => T`$\|I\|_F = \sqrt{${p.n * p.n}} = ${p.n}$, while $\|I\|_2 = 1$. The identity sits at the other end of $\|A\|_2 \le \|A\|_F \le \sqrt r\,\|A\|_2$: all $r = ${p.n * p.n}$ singular values equal. The ratio $\|A\|_F^2/\|A\|_2^2$ (the stable rank) is $1$ for $J$ and $${p.n * p.n}$ for $I$.`,
          takeaway: T`All singular values equal: $\|A\|_F = \sqrt r\,\|A\|_2$.`,
        },
      ],
    },

    {
      id: "eigen-norms",
      title: "Norms from the spectrum",
      level: 1,
      prompt: () => T`A symmetric matrix has eigenvalues $3, -4, 0, 0$. What is its Frobenius norm?`,
      answer: { type: "number", tol: 0.001, value: () => 5, traps: [{ value: () => 7, say: "That's the nuclear norm (sum of the absolute eigenvalues)." }, { value: () => 4, say: "That's the operator norm." }] },
      hints: [T`For symmetric $A$, $\|A\|_F^2 = \tr(A^2) = \sum_i\lambda_i^2$.`],
      solution: () => T`$\|A\|_F = \sqrt{9 + 16} = 5$. The other norms: $\|A\|_2 = \max|\lambda_i| = 4$ and $\|A\|_* = \sum|\lambda_i| = 7$. Check the sandwiches with $r = 2$: $4 \le 5 \le 4\sqrt2$ and $5 \le 7 \le 5\sqrt 2$.`,
      takeaway: T`$\|\cdot\|_2, \|\cdot\|_F, \|\cdot\|_*$ are the $\ell_\infty, \ell_2, \ell_1$ norms of the singular values.`,
    },

    {
      id: "lowrank",
      title: "The best rank-one approximation",
      level: 2,
      gen: (r) => ({ s: r.pick([[10, 6, 3, 1], [8, 4, 4, 2], [12, 5, 4, 0]]) }),
      prompt: (p) => T`A matrix has singular values $${p.s.join(", ")}$. What is the smallest possible Frobenius-norm error $\|A - B\|_F$ over all rank-one matrices $B$?`,
      answer: { type: "number", tol: 0.002, value: (p) => Math.sqrt(p.s.slice(1).reduce((a, b) => a + b * b, 0)), traps: [{ value: (p) => p.s[1], say: "That's the best error in the operator norm. In Frobenius, all the discarded singular values count." }] },
      hints: [T`Eckart–Young: truncate the SVD after the top singular value.`],
      solution: (p) => T`Keep $\sigma_1 = ${p.s[0]}$ and drop the rest: the error is $\sqrt{${p.s.slice(1).map((v) => `${v}^2`).join(" + ")}} = ${N(Math.sqrt(p.s.slice(1).reduce((a, b) => a + b * b, 0)), 4)}$. In the operator norm the error would be just $\sigma_2 = ${p.s[1]}$.`,
      visual: (el, p) => chart(el, {
        height: 190,
        x: { min: 0.4, max: p.s.length + 0.6, int: true, label: "index i", name: "i" },
        y: { min: 0, max: p.s[0] * 1.15, label: "singular value σᵢ" },
        series: [
          { label: "kept", color: "var(--s1)", type: "bars", step: 1, data: [[1, p.s[0]]] },
          { label: "dropped (contribute to the error)", color: "var(--s2)", type: "bars", step: 1, data: p.s.slice(1).map((v, i) => [i + 2, v]) },
        ],
      }),
      takeaway: T`Eckart–Young: Frobenius error $= \sqrt{\sum_{i>k}\sigma_i^2}$.`,
      followups: [
        {
          id: "lowrank-energy",
          title: "Energy captured",
          teaser: "How much of the matrix does rank two capture?",
          level: 1,
          prompt: (p) => T`What fraction of $\|A\|_F^2$ does the best rank-two approximation capture?`,
          answer: { type: "number", tol: 0.002, value: (p) => (p.s[0] ** 2 + p.s[1] ** 2) / p.s.reduce((a, b) => a + b * b, 0) },
          solution: (p) => T`$\frac{\sigma_1^2 + \sigma_2^2}{\sum\sigma_i^2} = \frac{${p.s[0] ** 2 + p.s[1] ** 2}}{${p.s.reduce((a, b) => a + b * b, 0)}} = ${N((p.s[0] ** 2 + p.s[1] ** 2) / p.s.reduce((a, b) => a + b * b, 0), 4)}$. This "explained variance" is what PCA reports.`,
          takeaway: "PCA keeps the top singular directions; the energy captured is the sum of their squares.",
        },
      ],
    },

    {
      id: "random-matrix",
      title: "A random sign matrix",
      level: 3,
      prompt: () => T`$A$ is an $n\times n$ matrix with independent uniformly random $\pm1$ entries. Its Frobenius norm is exactly $n$. How does its operator norm $\|A\|_2$ grow?`,
      answer: { type: "choice", options: () => [T`$\Theta(1)$`, T`$\Theta(\sqrt n)$`, T`$\Theta(n/\log n)$`, T`$\Theta(n)$`], correct: () => 1, why: [T`$\|Ae_1\|_2 = \sqrt n$ already.`, null, T`The singular values share $\|A\|_F^2 = n^2$ fairly evenly.`, T`That would mean $A$ is close to rank one. Test it on a fixed unit vector $x$: $\|Ax\|_2^2$ has expectation $n$.`] },
      hints: [T`For a fixed unit vector $x$, each entry of $Ax$ is a random sign combination with variance $1$, so $\|Ax\|_2 \approx \sqrt n$. The question is how much worse the worst $x$ is.`],
      solution: () => T`$\|A\|_2 \approx 2\sqrt n$ (Bai–Yin; a net argument plus Chernoff gives $O(\sqrt n)$). Since $\sum_i\sigma_i^2 = \|A\|_F^2 = n^2$ is spread over $n$ singular values, a typical one is about $\sqrt n$, and the largest is only twice that. The scaled singular values $\sigma_i/\sqrt n$ follow the quarter-circle law on $[0, 2]$, shown below for a simulated $120\times120$ matrix.`,
      visual: (el) => {
        const s = randomSingular(120, 7);
        const bins = new Array(22).fill(0);
        for (const v of s) bins[Math.min(21, Math.floor(v / 0.1))]++;
        chart(el, {
          height: 210,
          x: { min: 0, max: 2.2, label: "σᵢ / √n (n = 120, simulated)", name: "σ/√n" },
          y: { min: 0, max: 0.8, label: "density" },
          series: [
            { label: "simulated singular values", color: "var(--s1)", type: "bars", step: 0.1, data: bins.map((c, i) => [i * 0.1 + 0.05, c / s.length / 0.1]) },
            { label: "quarter circle √(4 − s²)/π", color: "var(--s2)", data: Array.from({ length: 101 }, (_, i) => { const x = (2 * i) / 100; return [x, Math.sqrt(Math.max(0, 4 - x * x)) / Math.PI]; }) },
          ],
        });
      },
      takeaway: T`Random matrices: $\|A\|_2 \approx 2\sqrt n \ll \|A\|_F = n$.`,
      followups: [
        {
          id: "random-ratio",
          title: "Put numbers on it",
          teaser: "How far apart are the two norms at n = 10,000?",
          level: 1,
          prompt: () => T`For $n = 10{,}000$, about what is $\|A\|_2/\|A\|_F$?`,
          answer: { type: "number", approx: true, tol: 0.05, value: () => 2 / 100 },
          solution: () => T`$\frac{2\sqrt n}{n} = \frac{2}{100} = 0.02$. The stable rank $\|A\|_F^2/\|A\|_2^2 \approx n/4 = 2500$: the matrix has energy in thousands of directions. Contrast a low-rank signal plus noise, where the signal's singular values stand out above $2\sqrt n$, which is how spectral methods find planted structure.`,
          takeaway: T`Noise has operator norm $\approx 2\sqrt n$: signals above that threshold are detectable spectrally.`,
        },
      ],
    },
  ],
};
