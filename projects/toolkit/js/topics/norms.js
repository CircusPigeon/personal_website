import { symEigen, rng as makeRng } from "../num.js?v=4e31681f51bf";
import { fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";
const comma = (x) => x.toLocaleString("en-US").replace(/,/g, "{,}");

const pnorm = (v, p) => (p === Infinity ? Math.max(...v.map(Math.abs)) : Math.pow(v.reduce((s, x) => s + Math.abs(x) ** p, 0), 1 / p));
const VECS = [[3, -7, 2, 5], [1, -2, 2, 4], [6, 0, -3, 2]];
const vtex = (v) => `(${v.join(", ")})`;
const sq = (s) => s.reduce((a, b) => a + b * b, 0);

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
  blurb: T`$\ell_p$ norms and how far apart they can be, Hölder duality, and the operator, Frobenius and nuclear norms of a matrix.`,
  seeAlso: ["highdim", "convex", "ineq", "spectral"],
  learn: {
    intro: T`On $\R^n$ all norms are equivalent, but the constants depend on $n$, and in TCS the constants are the whole story. The three norms that come up most are $\|x\|_1 = \sum_i|x_i|$, $\|x\|_2 = \sqrt{\sum_ix_i^2}$ and $\|x\|_\infty = \max_i|x_i|$. For $x = (3, -4)$ they are $7$, $5$ and $4$. In general,
    $$\|x\|_\infty \le \|x\|_2 \le \|x\|_1 \le \sqrt n\,\|x\|_2 \le n\,\|x\|_\infty,$$
    and every inequality is tight. The left ends are equalities for a vector with a single nonzero entry, and the right ends for a vector with all entries equal. Concentrated and spread-out vectors sit at opposite extremes, which is why switching norms costs a factor of $\sqrt n$ in so many arguments.

    Matrices have several natural norms too, and they're built from the **singular values** $\sigma_1 \ge \sigma_2 \ge \dots \ge 0$ of $A$, the square roots of the eigenvalues of $A^\top A$. For a symmetric matrix they're the absolute values of the eigenvalues, so $\begin{pmatrix} 3 & 0 \\ 0 & -4 \end{pmatrix}$ has singular values $4$ and $3$. The **operator norm** $\|A\|_2$, the largest singular value, is the most $A$ can stretch a unit vector. The **Frobenius norm** $\|A\|_F = \sqrt{\sum_{ij}a_{ij}^2}$ is the $\ell_2$ norm of the entries, and equals $\sqrt{\sum_i\sigma_i^2}$. The **nuclear norm** $\|A\|_* = \sum_i\sigma_i$ adds up the singular values. These are the $\ell_\infty$, $\ell_2$ and $\ell_1$ norms of the vector of singular values, so the same inequalities hold, with the rank in place of $n$.`,
    facts: [
      { name: "Norm equivalence", tex: T`$$\|x\|_q \le \|x\|_p \le n^{1/p - 1/q}\,\|x\|_q \qquad (1 \le p \le q \le \infty)$$`, when: T`Here $e_1$ is the first standard basis vector and $\one$ is the all-ones vector. The left side is tight for $x = e_1$ and the right side for $x = \one$, by Hölder.` },
      { name: "Hölder and duality", tex: T`$$|\langle x, y\rangle| \le \|x\|_p\|y\|_q \quad (\tfrac1p + \tfrac1q = 1), \qquad \max_{\|x\|_p \le 1}\langle x, y\rangle = \|y\|_q$$`, when: T`The dual pairs are $\ell_1$ with $\ell_\infty$, and $\ell_2$ with itself. Cauchy–Schwarz is the case $p = q = 2$.` },
      { name: "Matrix norms from singular values", tex: T`$$\|A\|_2 = \sigma_1, \qquad \|A\|_F = \sqrt{\textstyle\sum_i\sigma_i^2} = \sqrt{\tr(A^\top A)}, \qquad \|A\|_* = \textstyle\sum_i\sigma_i$$`, when: "For a symmetric matrix, the singular values are the absolute values of the eigenvalues." },
      { name: "Their equivalence", tex: T`$$\|A\|_2 \le \|A\|_F \le \sqrt{r}\,\|A\|_2, \qquad \|A\|_F \le \|A\|_* \le \sqrt r\,\|A\|_F \qquad (r = \operatorname{rank} A)$$`, when: "The left sides are equalities for rank one, and the right sides when all nonzero singular values are equal." },
      { name: "Best low-rank approximation", tex: T`$$\min_{\operatorname{rank}B \le k}\|A - B\|_2 = \sigma_{k+1}, \qquad \min_{\operatorname{rank}B \le k}\|A - B\|_F = \Big(\sum_{i > k}\sigma_i^2\Big)^{1/2}$$`, when: T`This is the Eckart–Young theorem. The singular value decomposition writes $A = \sum_i\sigma_iu_iv_i^\top$ with orthonormal $u_i$ and orthonormal $v_i$, and both minima come from keeping its top $k$ terms.` },
    ],
    sections: [
      {
        title: T`What each norm measures`,
        body: T`A norm says how big a vector is, and the three you meet most often answer different questions.

        <ul>
          <li>$\|x\|_1 = \sum_i|x_i|$ is the total. It suits probability distributions and total variation.</li>
          <li>$\|x\|_2 = \sqrt{\sum_ix_i^2}$ is the length. It's the one that comes from an inner product, so it goes with projections, eigenvalues and variance.</li>
          <li>$\|x\|_\infty = \max_i|x_i|$ is the largest entry. It suits worst-case guarantees.</li>
        </ul>

        Compare a spike and a flat vector. The basis vector $e_1$ has all three norms equal to $1$, while the all-ones vector has norms $n$, $\sqrt n$ and $1$. So the ratio $\frac{\|x\|_1}{\|x\|_2}$ tells you how spread out a vector is, from $1$ for a spike to $\sqrt n$ for a flat vector.

        Each norm also has a dual, $\|x\|_* = \max\{x^\top y : \|y\| \le 1\}$, which measures $x$ by its largest effect on a test vector. The dual of $\ell_1$ is $\ell_\infty$, and $\ell_2$ is its own dual, which is Hölder's inequality. Matrix norms follow the same pattern on the singular values. The operator norm is their $\ell_\infty$ norm, the Frobenius norm is their $\ell_2$ norm, and the nuclear norm is their $\ell_1$ norm.`,
      },
      {
        title: T`Where the $\sqrt n$ comes from`,
        body: T`By Cauchy–Schwarz, $\|x\|_1 = \langle |x|, \one\rangle \le \|x\|_2\,\|\one\|_2 = \sqrt n\,\|x\|_2$, with equality exactly when $|x|$ is a multiple of $\one$. The $\ell_1$ norm adds up magnitudes and the $\ell_2$ norm adds up their squares, and they disagree most when the mass is spread evenly. A random $\pm1$ vector is at the extreme, with $\|x\|_1 = n$ and $\|x\|_2 = \sqrt n$.`,
      },
      {
        title: "Worked example, the same numbers twice",
        body: T`Take $x = (3, -4, 0, 0)$ in $\R^4$.
        <ul>
          <li>$\|x\|_1 = 3 + 4 = 7$, $\|x\|_2 = \sqrt{9 + 16} = 5$ and $\|x\|_\infty = 4$.</li>
          <li>The chain $4 \le 5 \le 7$ holds, and so do the upper bounds $7 \le \sqrt4 \cdot 5 = 10$ and $5 \le \sqrt4 \cdot 4 = 8$. Neither is tight, because $x$ is neither concentrated on one entry nor spread evenly.</li>
        </ul>
        Now take a symmetric matrix $A$ with eigenvalues $3, -4, 0, 0$. Its singular values are $4, 3, 0, 0$, so $\|A\|_2 = 4$, $\|A\|_F = 5$ and $\|A\|_* = 7$, the same three numbers. The rank is $2$, so the matrix bounds use $\sqrt 2$ in place of $\sqrt 4$, and $5 \le 4\sqrt2 \approx 5.66$ is nearly tight.`,
      },
      {
        title: "Frobenius versus operator norm",
        body: T`$\|A\|_F^2$ is the sum of all the $\sigma_i^2$ while $\|A\|_2^2$ is only the largest, so the ratio $\|A\|_F^2/\|A\|_2^2$, called the **stable rank**, counts roughly how many directions carry the matrix's energy. A rank-one matrix has stable rank $1$ and the identity has stable rank $n$. A random $n \times n$ sign matrix has $\|A\|_F = n$ but $\|A\|_2 \approx 2\sqrt n$, so its stable rank is about $n/4$, spread over all directions.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>The operator norm is not the largest entry.</b> The all-ones $n \times n$ matrix has entries $1$ and operator norm $n$.</li>
          <li><b>Eigenvalues are not singular values.</b> For a non-symmetric matrix, $\begin{pmatrix}0 & 1\\0 & 0\end{pmatrix}$ has both eigenvalues $0$ but operator norm $1$.</li>
          <li><b>Frobenius only bounds the operator norm from above.</b> Going the other way costs $\sqrt{\operatorname{rank}}$.</li>
          <li><b>$p < 1$ is not a norm.</b> The "$\ell_p$ ball" for $p < 1$ is not convex, and the triangle inequality fails.</li>
        </ul>`,
      },
    ],
    playground: {
      title: T`Unit balls of the $\ell_p$ norms`,
      caption: T`The unit balls of $\ell_1$ (the diamond), $\ell_2$ (the circle), $\ell_\infty$ (the square) and $\ell_p$ for your choice of $p$. The arrow is a unit vector in $\ell_2$ at the chosen angle. Along the axes the three norms agree, and along the diagonal they differ by $\sqrt 2$, which in $n$ dimensions becomes $\sqrt n$.`,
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
      T`Moving from $\ell_2$ to $\ell_1$, or from $\ell_\infty$ to $\ell_2$, costs $\sqrt n$ in the worst case, and the worst case is a spread-out vector.`,
      T`To maximize a linear function over a norm ball, use the dual norm. Over the $\ell_1$ ball, put everything on the largest coordinate. Over the $\ell_\infty$ ball, match the signs.`,
      T`$\|A\|_F$ is easy to compute, just add up the squared entries, and it bounds $\|A\|_2$ from above. Often that's all you need.`,
      T`Random matrices are far from low rank. Their energy $\|A\|_F^2$ is spread over all the singular values.`,
    ],
    uses: [
      T`<b>Sparsity and compressed sensing.</b> The $\ell_1$ norm is a convex stand-in for sparsity, and $\|x\|_1 \le \sqrt k\,\|x\|_2$ for vectors with $k$ nonzero entries.`,
      T`<b>Low-rank approximation and principal components.</b> Eckart–Young says truncating the SVD is optimal, and the nuclear norm is a convex stand-in for rank in matrix completion.`,
      T`<b>Streaming.</b> Sketches estimate $\ell_p$ norms of frequency vectors, $\ell_2$ by the AMS sketch and $\ell_0$ by counting distinct elements.`,
      T`<b>Spectral algorithms.</b> Operator norm bounds for random matrices drive graph sparsification and the recovery of planted structure.`,
    ],
    refs: [
      { title: "Matrix Analysis", by: "Roger Horn and Charles Johnson", year: 2013, note: T`Chapter 5 covers vector and matrix norms, their duals and the inequalities between them.` },
      { title: "Foundations of Data Science", by: "Avrim Blum, John Hopcroft and Ravi Kannan", year: 2020, url: "https://www.cs.cornell.edu/jeh/book.pdf", note: T`Chapter 3 proves the best low-rank approximation theorem through the singular value decomposition.` },
      { title: "High-Dimensional Probability", by: "Roman Vershynin", year: 2018, url: "https://www.math.uci.edu/~rvershyn/papers/HDP-book/HDP-book.pdf", note: T`Chapter 4 explains why a random sign matrix has operator norm about $2\sqrt n$.` },
    ],
  },

  problems: [
    {
      id: "equivalence",
      title: T`How big can the $\ell_1$ norm get?`,
      level: 1,
      gen: (r) => ({ n: r.pick([100, 400, 10000]) }),
      prompt: (p) => T`$x \in \R^{${comma(p.n)}}$ has $\|x\|_2 = 1$. What is the largest possible value of $\|x\|_1$?`,
      answer: { type: "number", value: (p) => Math.sqrt(p.n), traps: [{ value: () => 1, say: "That's the smallest possible value, from a single nonzero entry." }, { value: (p) => p.n, say: T`That would need entries of size $1$, but then $\|x\|_2 = \sqrt n$.` }] },
      hints: [T`Use Cauchy–Schwarz with the all-ones vector, $\|x\|_1 = \langle |x|, \one\rangle$.`],
      solution: (p) => T`$\|x\|_1 = \langle |x|, \one\rangle \le \|x\|_2\,\|\one\|_2 = \sqrt{${comma(p.n)}} = ${Math.sqrt(p.n)}$, with equality when every $|x_i| = 1/${Math.sqrt(p.n)}$. The smallest value is $1$, at a standard basis vector. So the ratio $\|x\|_1/\|x\|_2$ ranges over $[1, \sqrt n]$ and measures how spread out $x$ is.`,
      takeaway: T`$\|x\|_2 \le \|x\|_1 \le \sqrt n\,\|x\|_2$, with the extremes at $e_1$ and the all-ones vector.`,
      followups: [
        {
          id: "equivalence-inf",
          title: "And the largest entry?",
          teaser: "How small can the largest entry be?",
          level: 1,
          prompt: (p) => T`Same setting, $\|x\|_2 = 1$ in $\R^{${comma(p.n)}}$. What is the smallest possible $\|x\|_\infty$?`,
          answer: { type: "number", value: (p) => 1 / Math.sqrt(p.n) },
          hints: [T`$\|x\|_2^2$ is a sum of $n$ terms, each at most $\|x\|_\infty^2$.`],
          solution: (p) => T`$1 = \|x\|_2^2 \le n\,\|x\|_\infty^2$, so $\|x\|_\infty \ge 1/\sqrt n = ${fmt(1 / Math.sqrt(p.n), 3)}$, again achieved by the flat vector. A unit vector must have some coordinate of size at least $1/\sqrt n$, and a random unit vector has all of them about that size.`,
          takeaway: T`$\|x\|_\infty \ge \|x\|_2/\sqrt n$.`,
        },
        {
          id: "equivalence-general",
          title: "The general constant",
          teaser: T`And between $\ell_1$ and $\ell_\infty$?`,
          level: 1,
          prompt: (p) => T`What is the largest possible ratio $\|x\|_1/\|x\|_\infty$ for nonzero $x \in \R^{${comma(p.n)}}$?`,
          answer: { type: "number", value: (p) => p.n },
          hints: [T`Each of the $n$ terms of $\|x\|_1$ is at most the largest one.`],
          solution: (p) => T`$\|x\|_1 \le n\,\|x\|_\infty$, since each of the $n$ terms is at most the largest, with equality for the all-ones vector. The ratio is $${comma(p.n)}$. In general $\|x\|_p \le n^{1/p - 1/q}\|x\|_q$ for $p \le q$, and here $\tfrac11 - \tfrac1\infty = 1$.`,
          takeaway: T`The constant between $\ell_p$ and $\ell_q$ is $n^{1/p - 1/q}$.`,
        },
      ],
    },

    {
      id: "holder",
      title: "Maximizing over a norm ball",
      level: 1,
      gen: (r) => ({ y: r.pick(VECS) }),
      prompt: (p) => T`Let $y = ${vtex(p.y)}$. What is the maximum of $\langle x, y\rangle$ over all $x$ with $\|x\|_1 \le 1$?`,
      answer: { type: "number", value: (p) => pnorm(p.y, Infinity), traps: [{ value: (p) => pnorm(p.y, 1), say: T`That's the maximum over the $\ell_\infty$ ball. Over the $\ell_1$ ball you only have a total weight of $1$ to spend.` }, { value: (p) => pnorm(p.y, 2), say: T`That's the maximum over the $\ell_2$ ball.` }] },
      hints: [T`A linear function on the $\ell_1$ ball is maximized at a corner $\pm e_i$.`],
      solution: (p) => T`The $\ell_1$ ball is the convex hull of the points $\pm e_i$, so the maximum is at one of them, $\max_i|y_i| = \|y\|_\infty = ${pnorm(p.y, Infinity)}$. In general $\max_{\|x\|_p \le 1}\langle x, y\rangle = \|y\|_q$ with $\tfrac1p + \tfrac1q = 1$, the dual norm.`,
      takeaway: T`The dual of $\ell_1$ is $\ell_\infty$.`,
      followups: [
        {
          id: "holder-inf",
          title: "Over the cube",
          teaser: T`Same $y$, the $\ell_\infty$ ball.`,
          level: 1,
          prompt: (p) => T`Same $y = ${vtex(p.y)}$. What is the maximum of $\langle x, y\rangle$ over $\|x\|_\infty \le 1$?`,
          answer: { type: "number", value: (p) => pnorm(p.y, 1) },
          hints: [T`Each $x_i$ can be anything in $[-1, 1]$, independently of the others.`],
          solution: (p) => T`Take $x_i = \sgn(y_i)$. The maximum is $\sum_i|y_i| = \|y\|_1 = ${pnorm(p.y, 1)}$.`,
          takeaway: T`The dual of $\ell_\infty$ is $\ell_1$.`,
        },
        {
          id: "holder-2",
          title: "Over the sphere",
          teaser: "And the Euclidean ball?",
          level: 1,
          prompt: () => T`Same $y$. What is the maximum of $\langle x, y\rangle$ over $\|x\|_2 \le 1$?`,
          answer: { type: "number", value: (p) => pnorm(p.y, 2) },
          hints: [T`Point $x$ in the direction of $y$.`],
          solution: (p) => T`$x = y/\|y\|_2$ gives $\|y\|_2 = \sqrt{${p.y.map((v) => v * v).join(" + ")}} \approx ${fmt(pnorm(p.y, 2), 4)}$, and Cauchy–Schwarz says nothing does better. Notice the order $\|y\|_\infty \le \|y\|_2 \le \|y\|_1$. Bigger balls give bigger maxima.`,
          takeaway: T`$\ell_2$ is its own dual, which is Cauchy–Schwarz.`,
        },
      ],
    },

    {
      id: "frobenius",
      title: "Two norms of the all-ones matrix",
      level: 1,
      gen: (r) => ({ n: r.pick([10, 25, 100]) }),
      prompt: (p) => T`$J$ is the $${p.n}\times${p.n}$ matrix with every entry $1$. What is its operator norm $\|J\|_2$, the largest singular value?`,
      answer: { type: "number", value: (p) => p.n, traps: [{ value: (p) => Math.sqrt(p.n), say: T`Try $J$ on the all-ones vector.` }, { value: () => 1, say: "The operator norm isn't the largest entry." }] },
      hints: [T`$J = \one\one^\top$ has rank one.`],
      solution: (p) => T`$J = \one\one^\top$, so $J\one = ${p.n}\cdot\one$ and every vector orthogonal to $\one$ is sent to $0$. The singular values are $${p.n}, 0, \dots, 0$, so $\|J\|_2 = ${p.n}$. The Frobenius norm is $\sqrt{${p.n}^2} = ${p.n}$ as well, since for a rank-one matrix the two coincide.`,
      takeaway: T`For rank one, $\|A\|_2 = \|A\|_F$.`,
      followups: [
        {
          id: "frobenius-rank",
          title: "Rank from two norms",
          teaser: "The Frobenius norm needs room.",
          level: 1,
          prompt: () => T`A matrix has $\|A\|_F = 10$ and $\|A\|_2 = 5$. At least what is its rank?`,
          answer: { type: "number", int: true, value: () => 4, traps: [{ value: () => 2, say: T`Compare squares. $\|A\|_F^2$ is the sum of the squared singular values.` }] },
          hints: [T`$\|A\|_F^2 = \sum_i\sigma_i^2$ and $\|A\|_2 = \sigma_1$.`, T`With rank $r$ there are $r$ nonzero singular values, each at most $\sigma_1$.`],
          solution: () => T`$100 = \|A\|_F^2 = \sum_{i \le r}\sigma_i^2 \le r\sigma_1^2 = 25r$, so $r \ge 4$, with equality when four singular values all equal $5$. The ratio $\|A\|_F^2/\|A\|_2^2$ is called the stable rank. It is at most the rank, and unlike the rank it doesn't jump when you perturb the matrix slightly. $J$ has stable rank $1$, and the $n \times n$ identity has stable rank $n$.`,
          takeaway: T`$\operatorname{rank} A \ge \|A\|_F^2/\|A\|_2^2$, the stable rank.`,
        },
      ],
    },

    {
      id: "eigennorms",
      title: "Norms from the spectrum",
      level: 1,
      gen: (r) => r.pick([{ ev: [3, -4, 0, 0] }, { ev: [6, 8, 0, 0] }, { ev: [-5, 12, 0] }, { ev: [2, -2, 1, 4] }]),
      prompt: (p) => T`A symmetric matrix has eigenvalues $${p.ev.join(", ")}$. What is its Frobenius norm?`,
      answer: { type: "number", value: (p) => Math.sqrt(sq(p.ev)), traps: [{ value: (p) => p.ev.reduce((a, b) => a + Math.abs(b), 0), say: "That's the nuclear norm, the sum of the absolute eigenvalues." }, { value: (p) => Math.max(...p.ev.map(Math.abs)), say: "That's the operator norm." }] },
      hints: [T`For symmetric $A$, $\|A\|_F^2 = \tr(A^2) = \sum_i\lambda_i^2$.`],
      solution: (p) => T`$\|A\|_F = \sqrt{${p.ev.filter((x) => x).map((x) => `${Math.abs(x)}^2`).join(" + ")}} = ${Math.sqrt(sq(p.ev))}$. The other two norms are $\|A\|_2 = \max|\lambda_i| = ${Math.max(...p.ev.map(Math.abs))}$ and $\|A\|_* = \sum|\lambda_i| = ${p.ev.reduce((a, b) => a + Math.abs(b), 0)}$, and the Frobenius norm sits between them.`,
      takeaway: T`The operator, Frobenius and nuclear norms are the $\ell_\infty$, $\ell_2$ and $\ell_1$ norms of the singular values.`,
    },

    {
      id: "lowrank",
      title: "The best rank-one approximation",
      level: 2,
      gen: (r) => ({ s: r.pick([[10, 6, 3, 2], [8, 4, 4, 2], [12, 8, 4, 1], [5, 2, 2, 1]]) }),
      prompt: (p) => T`A matrix $A$ has singular values $${p.s.join(", ")}$. What is the smallest possible Frobenius-norm error $\|A - B\|_F$ over all rank-one matrices $B$?`,
      answer: { type: "number", value: (p) => Math.sqrt(sq(p.s.slice(1))), traps: [{ value: (p) => p.s[1], say: "That's the best error in the operator norm. In Frobenius, every discarded singular value counts." }] },
      hints: [T`By Eckart–Young, keep only the top term of the SVD.`, T`The error is the square root of the sum of squares of the singular values you drop.`],
      solution: (p) => T`Keep $\sigma_1 = ${p.s[0]}$ and drop the rest. The error is $\sqrt{${p.s.slice(1).map((v) => `${v}^2`).join(" + ")}} = \sqrt{${sq(p.s.slice(1))}} = ${Math.sqrt(sq(p.s.slice(1)))}$. In the operator norm the error would be just $\sigma_2 = ${p.s[1]}$.`,
      visual: (el, p) => chart(el, {
        height: 190,
        x: { min: 0.4, max: p.s.length + 0.6, int: true, label: "index i", name: "i" },
        y: { min: 0, max: p.s[0] * 1.15, label: "singular value σᵢ" },
        series: [
          { label: "kept", color: "var(--s1)", type: "bars", step: 1, data: [[1, p.s[0]]] },
          { label: "dropped, these make up the error", color: "var(--s2)", type: "bars", step: 1, data: p.s.slice(1).map((v, i) => [i + 2, v]) },
        ],
      }),
      takeaway: T`Eckart–Young says the Frobenius error of the best rank-$k$ approximation is $\sqrt{\sum_{i>k}\sigma_i^2}$.`,
      followups: [
        {
          id: "lowrank-energy",
          title: "Energy captured",
          teaser: "How much of the matrix does rank two capture?",
          level: 1,
          prompt: () => T`What fraction of $\|A\|_F^2$ does the best rank-two approximation capture?`,
          answer: { type: "number", value: (p) => (p.s[0] ** 2 + p.s[1] ** 2) / sq(p.s) },
          hints: [T`Divide $\sigma_1^2 + \sigma_2^2$ by $\sum_i\sigma_i^2$.`],
          solution: (p) => T`$\frac{\sigma_1^2 + \sigma_2^2}{\sum\sigma_i^2} = \frac{${p.s[0] ** 2 + p.s[1] ** 2}}{${sq(p.s)}} \approx ${fmt((p.s[0] ** 2 + p.s[1] ** 2) / sq(p.s), 3)}$. This fraction is the explained variance that principal component analysis reports.`,
          takeaway: "PCA keeps the top singular directions, and the energy captured is the sum of their squares.",
        },
      ],
    },

    {
      id: "randommatrix",
      title: "A random sign matrix",
      level: 2,
      prompt: () => T`$A$ is an $n\times n$ matrix with independent uniformly random $\pm1$ entries. Its Frobenius norm is exactly $n$. How does its operator norm $\|A\|_2$ grow?`,
      answer: { type: "choice", options: () => [T`$\Theta(1)$`, T`$\Theta(\sqrt n)$`, T`$\Theta(n/\log n)$`, T`$\Theta(n)$`], correct: () => 1, why: [T`$\|Ae_1\|_2 = \sqrt n$ already.`, null, T`The singular values share $\|A\|_F^2 = n^2$ fairly evenly.`, T`That would mean $A$ is close to rank one. For a fixed unit vector $x$, $\|Ax\|_2^2$ has expectation $n$.`] },
      hints: [T`For a fixed unit vector $x$, each entry of $Ax$ is a random sign combination with variance $1$, so $\|Ax\|_2 \approx \sqrt n$. The question is how much worse the worst $x$ can be.`],
      solution: () => T`$\|A\|_2 \approx 2\sqrt n$, by a theorem of Bai and Yin, and a net argument with Chernoff bounds gives $O(\sqrt n)$ directly. Since $\sum_i\sigma_i^2 = \|A\|_F^2 = n^2$ is spread over $n$ singular values, a typical one is about $\sqrt n$, and the largest is only twice that. The scaled values $\sigma_i/\sqrt n$ follow the quarter-circle law on $[0, 2]$, shown below for a simulated $120\times120$ matrix.`,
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
      takeaway: T`A random sign matrix has $\|A\|_2 \approx 2\sqrt n$, far below $\|A\|_F = n$.`,
      followups: [
        {
          id: "randommatrix-ratio",
          title: "Put numbers on it",
          teaser: T`How far apart are the two norms at $n = 10{,}000$?`,
          level: 1,
          prompt: () => T`For $n = 10{,}000$, about what is $\|A\|_2/\|A\|_F$?`,
          answer: { type: "number", approx: true, value: () => 0.02 },
          hints: [T`Use $\|A\|_2 \approx 2\sqrt n$ and $\|A\|_F = n$.`],
          solution: () => T`$\frac{2\sqrt n}{n} = \frac{2}{100} = 0.02$. The stable rank $\|A\|_F^2/\|A\|_2^2$ is about $n/4 = 2500$, so the energy is spread over thousands of directions. A low-rank signal added to this noise shows up as singular values above $2\sqrt n$, which is how spectral methods find planted structure.`,
          takeaway: T`Noise has operator norm about $2\sqrt n$, and a signal above that threshold shows up in the spectrum.`,
        },
      ],
    },
    {
      id: "schur",
      title: "Row sums, column sums and the operator norm",
      level: 3,
      prompt: () => T`A matrix $A$ has nonnegative entries, every row sum at most $3$ and every column sum at most $12$. What is the largest possible value of its operator norm $\|A\|_2$?`,
      answer: {
        type: "number",
        value: () => 6,
        traps: [
          { value: () => 12, say: T`That's $\|A\|_{1\to1}$, the largest column sum. The $\ell_2$ norm can be smaller.` },
          { value: () => 3, say: T`That's $\|A\|_{\infty\to\infty}$, the largest row sum. The $\ell_2$ norm can be larger.` },
          { value: () => 7.5, say: "The bound isn't the average of the two sums. Look for a geometric mean." },
        ],
      },
      hints: [
        T`Bound $x^\top Ay \le \sum_{ij}a_{ij}|x_i||y_j|$ and split each term as $\sqrt{a_{ij}}\,|x_i|\cdot\sqrt{a_{ij}}\,|y_j|$ before using Cauchy–Schwarz.`,
        T`That gives $\sqrt{\sum_i r_ix_i^2}\,\sqrt{\sum_j c_jy_j^2}$, where $r_i$ and $c_j$ are the row and column sums. For a matching example, try a block of ones.`,
      ],
      solution: () => T`The bound is $\|A\|_2 \le \sqrt{3\cdot12} = 6$. A $12 \times 3$ block of ones has row sums $3$ and column sums $12$, and it's $\mathbf 1_{12}\mathbf 1_3^\top$, rank one with norm $\sqrt{12}\cdot\sqrt3 = 6$. So $6$ is the answer. This is the Schur test, $\|A\|_2 \le \sqrt{\|A\|_{1\to1}\|A\|_{\infty\to\infty}}$, a special case of Riesz–Thorin interpolation. It bounds a spectral norm without computing any eigenvalues. For the adjacency matrix of a biregular bipartite graph with degrees $a$ and $b$ it gives $\sqrt{ab}$, which is exact.`,
      takeaway: T`The Schur test bounds $\|A\|_2$ by the square root of the largest row sum times the largest column sum.`,
      check: () => {
        const A = Array.from({ length: 12 }, () => [1, 1, 1]); let x = [1, 0.5, 0.2];
        const mul = (v) => A.map((row) => row.reduce((s, a, j) => s + a * v[j], 0));
        for (let it = 0; it < 50; it++) { const y = mul(x); const z = [0, 1, 2].map((j) => A.reduce((s, row, i) => s + row[j] * y[i], 0)); const nz = Math.hypot(...z); x = z.map((v) => v / nz); }
        return { value: Math.hypot(...mul(x)), tol: 1e-6 };
      },
    },
  ],
};
