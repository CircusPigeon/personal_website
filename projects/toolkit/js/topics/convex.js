import { rng as makeRng } from "../num.js?v=4e31681f51bf";
import { fmt } from "../format.js?v=4e31681f51bf";
import { curves } from "../viz/pics.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";
const comma = (x) => x.toLocaleString("en-US").replace(/,/g, "{,}");

// Goemans–Williamson constant: min over angles of (theta/pi) / ((1 - cos theta)/2)
function gwConstant() {
  let best = Infinity;
  for (let i = 1; i < 200000; i++) {
    const th = (Math.PI * i) / 200000;
    best = Math.min(best, th / Math.PI / ((1 - Math.cos(th)) / 2));
  }
  return best;
}
const GW = gwConstant();

export default {
  id: "convex",
  name: "Convex optimization & SDP",
  short: "Convex & SDP",
  area: "opt",
  blurb: "Convexity makes local optima global, gradient descent converges at a rate set by the condition number, and semidefinite programs give Goemans–Williamson rounding.",
  seeAlso: ["lp", "norms", "ineq", "highdim"],
  learn: {
    intro: T`A convex optimization problem minimizes a convex function over a convex set. The defining inequality, $f(\lambda x + (1-\lambda)y) \le \lambda f(x) + (1-\lambda)f(y)$, has one enormous consequence. **Every local minimum is a global minimum.** So simple local methods like gradient descent find the optimum, with running times governed by one number, the **condition number** $\kappa = L/\mu$, which measures how much the curvature varies between directions. A function is $L$-smooth if its curvature is at most $L$ in every direction, and $\mu$-strongly convex if it's at least $\mu$. For example, $f(x, y) = \frac12(x^2 + 10y^2)$ has $\mu = 1$, $L = 10$ and $\kappa = 10$.

    **Semidefinite programs** are the convex problems TCS uses most after LPs. Instead of a vector $x \ge 0$, the variable is a symmetric matrix $X \succeq 0$, which is the same as a Gram matrix $X_{ij} = \langle v_i, v_j\rangle$ of vectors. Relaxing "$x_i \in \{\pm1\}$" to "$v_i$ is a unit vector" turns MAX-CUT into an SDP, and Goemans and Williamson's random-hyperplane rounding gets back a cut within $0.878$ of the optimum.`,
    facts: [
      { name: "Convexity", tex: T`$$f(y) \ge f(x) + \nabla f(x)^\top(y - x) \quad\text{for all } x, y \qquad\Longleftrightarrow\qquad \nabla^2 f \succeq 0$$`, when: T`Here $\nabla^2 f$ is the Hessian, the matrix of second derivatives. The tangent plane is a global underestimate, so $\nabla f(x) = 0$ certifies a global minimum.` },
      { name: "Gradient descent rates", tex: T`$$L\text{-smooth: } f(x_t) - f^* \le \frac{L\|x_0 - x^*\|^2}{2t}, \qquad \text{plus } \mu\text{-strongly convex: } f(x_t) - f^* \le \Big(1 - \frac\mu L\Big)^t(f(x_0) - f^*)$$`, when: T`With step size $1/L$. Nesterov's acceleration needs only about $\sqrt{L/\mu}$ steps per factor of $e$, and gets $1/t^2$ in the smooth case.` },
      { name: "Lagrange duality", tex: T`$$\min_x\max_{\lambda \ge 0}\ f(x) + \lambda^\top g(x) \ \ge\ \max_{\lambda\ge 0}\min_x\ f(x) + \lambda^\top g(x)$$`, when: T`The two sides are equal for convex problems that satisfy Slater's condition, that some point satisfies every inequality strictly. The optimal multipliers are shadow prices, as in LP.` },
      { name: "Positive semidefinite", tex: T`$$X \succeq 0 \iff z^\top Xz \ge 0\ \forall z \iff \text{all eigenvalues} \ge 0 \iff X = V^\top V \ (\text{a Gram matrix})$$`, when: T`A $2\times2$ symmetric matrix is PSD exactly when its diagonal is nonnegative and $\det X \ge 0$.` },
      { name: "MAX-CUT SDP and Goemans–Williamson", tex: T`$$\max\sum_{ij\in E}\frac{1 - \langle v_i, v_j\rangle}{2}\ \text{ s.t. } \|v_i\| = 1, \qquad \Pr[\text{random hyperplane cuts } ij] = \frac{\theta_{ij}}{\pi}$$`, when: T`Since $\frac{\theta/\pi}{(1 - \cos\theta)/2} \ge 0.878$ for every angle, the expected cut is at least $0.878\cdot\text{SDP} \ge 0.878\cdot\text{MAXCUT}$.` },
    ],
    sections: [
      {
        title: T`Why convex problems are the easy ones`,
        body: T`A function is convex if the segment between any two points on its graph lies above the graph, meaning $f(\lambda x + (1 - \lambda)y) \le \lambda f(x) + (1 - \lambda)f(y)$. That one condition removes what makes optimization hard.

        <b>Every local minimum is global.</b> Suppose $x$ is a local minimum and $f(y) < f(x)$ for some $y$. Moving a small way from $x$ toward $y$ lowers $f$, because the graph lies below the chord, and that contradicts $x$ being a local minimum. So descending can't get stuck.

        <b>The tangent is a global lower bound.</b> For differentiable convex $f$ we have $f(y) \ge f(x) + \nabla f(x)^\top(y - x)$. So the derivative at one point tells you something about every other point, and $\nabla f(x) = 0$ proves that $x$ is a global minimum.

        <b>Constraints have prices.</b> To minimize $f$ subject to $g(x) \le 0$, form the Lagrangian $f(x) + \lambda g(x)$ with $\lambda \ge 0$. At an optimum, the pull of $\nabla f$ is balanced by $\lambda\nabla g$, and $\lambda > 0$ only if the constraint is tight. These are the Karush–Kuhn–Tucker (KKT) conditions, which for convex problems are sufficient as well as necessary. The multiplier says how fast the optimum improves if you relax the constraint.

        Non-convex problems have none of this, and most of them are NP-hard. So recognizing or creating convexity, as in an SDP relaxation, is usually the main step.`,
      },
      {
        title: "Why the condition number controls gradient descent",
        body: T`On a quadratic $f(x) = \tfrac12 x^\top Ax$ with eigenvalues between $\mu$ and $L$, a gradient step of size $1/L$ multiplies the component along an eigenvector with eigenvalue $\lambda$ by $1 - \lambda/L$. Directions with $\lambda = L$ are finished in one step, and directions with $\lambda = \mu$ shrink only by a factor of $1 - \mu/L$ per step. So reaching accuracy $\eps$ takes about $\kappa\ln(1/\eps)$ steps, and long thin valleys are slow. Momentum methods get $\sqrt\kappa\ln(1/\eps)$, which is the best possible for methods that only use gradients.`,
      },
      {
        title: "Worked example, a narrow valley",
        body: T`Take $f(x, y) = \tfrac12(x^2 + 10y^2)$, so $\mu = 1$, $L = 10$ and $\kappa = 10$. Gradient descent with step $\tfrac1{10}$ maps $(x, y)$ to $(x - \tfrac{x}{10},\ y - \tfrac{10y}{10}) = (0.9x,\ 0)$.
        <ul>
          <li>The steep direction $y$ is solved in a single step.</li>
          <li>The flat direction $x$ shrinks by $0.9$ per step, so making it $100$ times smaller takes $t$ with $0.9^t = 0.01$, about $\ln 100/0.105 \approx 44$ steps.</li>
          <li>A larger step size would speed up $x$, but a step above $\tfrac2{10}$ makes the $y$ component grow, and the method diverges.</li>
        </ul>
        The step size is held back by the steepest direction and the progress by the flattest one, which is exactly what $\kappa$ measures. Rescaling $y$ to make the valley round, called preconditioning, would solve it in one step.`,
      },
      {
        title: "From cuts to vectors and back",
        body: T`MAX-CUT asks for $x_i \in \{\pm1\}$ maximizing $\sum_{ij\in E}\frac{1 - x_ix_j}{2}$. Replace each $x_i$ by a unit vector $v_i \in \R^n$ and each product $x_ix_j$ by $\langle v_i, v_j\rangle$. This is a relaxation, since $v_i = x_ie_1$ recovers any cut, and it is an SDP in the matrix $X_{ij} = \langle v_i, v_j\rangle$.

        To round, pick a uniformly random hyperplane through the origin and put each $v_i$ on its side. Two vectors at angle $\theta$ are separated with probability exactly $\theta/\pi$, while they contributed $\frac{1 - \cos\theta}{2}$ to the SDP. The worst ratio over all $\theta$ is $\alpha_{\mathrm{GW}} \approx 0.878$, and under the Unique Games Conjecture no polynomial-time algorithm does better.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Step sizes above $2/L$ diverge.</b> The safe default is $1/L$, and a line search avoids having to know $L$.</li>
          <li><b>Convex doesn't mean smooth.</b> $\max(x_1, \dots, x_n)$ and $\|x\|_1$ have corners. Use subgradients, and expect the slower $1/\sqrt t$ rate.</li>
          <li><b>A PSD matrix needs more than a positive diagonal.</b> $\begin{pmatrix}1 & 2\\2 & 1\end{pmatrix}$ has eigenvalue $-1$.</li>
          <li><b>The SDP value is a bound.</b> It overestimates MAX-CUT, by up to a factor of $1/0.878$, and only the rounding produces an actual cut.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Rounding an SDP with a random hyperplane",
      caption: T`The optimal SDP vectors for a cycle lie on a circle, and for an odd cycle $C_n$ consecutive vectors are $\pi(n-1)/n$ apart. A random line through the origin splits them into two sides, blue and orange, and the highlighted chords are the cut edges. Average over many hyperplanes and compare with the SDP value and the true maximum cut.`,
      mount(el) {
        const r = makeRng();
        let n = 5, cut = 0, trials = 0, total = 0, phi = r() * Math.PI;
        controls(el, [
          { id: "n", type: "seg", label: "graph", options: [[3, "triangle"], [5, "C₅"], [7, "C₇"], [4, "C₄ (bipartite)"]], value: n },
          { id: "one", type: "button", label: "New hyperplane", onClick: () => { phi = r() * Math.PI; trials++; total += cutOf(phi); draw(); } },
          { id: "many", type: "button", label: "Average 2,000", primary: true, onClick: () => { for (let i = 0; i < 2000; i++) { trials++; total += cutOf(r() * Math.PI); } phi = r() * Math.PI; draw(); } },
        ], (v) => { n = +v.n; trials = 0; total = 0; draw(); });
        const box = div(el, "");
        const st = stats(el, [{ id: "cut", label: "This cut" }, { id: "avg", label: "Average cut" }, { id: "sdp", label: "SDP value" }, { id: "max", label: "Maximum cut" }]);
        const angles = () => {
          const step = n % 2 ? (Math.PI * (n - 1)) / n : Math.PI;
          return Array.from({ length: n }, (_, i) => i * step);
        };
        const side = (a, ph) => (Math.cos(a - ph) >= 0 ? 1 : -1);
        function cutOf(ph) {
          const A = angles();
          let c = 0;
          for (let i = 0; i < n; i++) if (side(A[i], ph) !== side(A[(i + 1) % n], ph)) c++;
          return c;
        }
        function draw() {
          const A = angles(), S = 300, c0 = S / 2, R = 118;
          const P = (a) => [c0 + R * Math.cos(a), c0 - R * Math.sin(a)];
          let h = `<circle cx="${c0}" cy="${c0}" r="${R}" fill="none" stroke="var(--chart-grid)" stroke-width="1.5"/>`;
          const hx = Math.cos(phi + Math.PI / 2), hy = Math.sin(phi + Math.PI / 2);
          h += `<line x1="${c0 - 145 * hx}" y1="${c0 + 145 * hy}" x2="${c0 + 145 * hx}" y2="${c0 - 145 * hy}" stroke="var(--ink-2)" stroke-width="2" stroke-dasharray="6 4"/>`;
          cut = 0;
          for (let i = 0; i < n; i++) {
            const a = A[i], b = A[(i + 1) % n], isCut = side(a, phi) !== side(b, phi);
            if (isCut) cut++;
            const [x1, y1] = P(a), [x2, y2] = P(b);
            h += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${isCut ? "var(--s3)" : "var(--chart-axis)"}" stroke-width="${isCut ? 3 : 1.5}"/>`;
          }
          A.forEach((a, i) => {
            const [x, y] = P(a), col = side(a, phi) > 0 ? "var(--s1)" : "var(--s2)";
            h += `<line x1="${c0}" y1="${c0}" x2="${x}" y2="${y}" stroke="${col}" stroke-width="1.5" opacity="0.6"/><circle cx="${x}" cy="${y}" r="9" fill="${col}" stroke="var(--card)" stroke-width="2"/><text x="${x}" y="${y + 4}" text-anchor="middle" style="fill:#fff;font-size:10px;font-weight:700">${i + 1}</text>`;
          });
          const svg = document.createElementNS(NS, "svg");
          svg.setAttribute("viewBox", `0 0 ${S} ${S}`);
          svg.setAttribute("class", "pic");
          svg.style.maxWidth = "320px";
          svg.style.margin = "0 auto";
          svg.innerHTML = h;
          box.innerHTML = "";
          box.appendChild(svg);
          const sdp = n % 2 ? (n * (1 + Math.cos(Math.PI / n))) / 2 : n;
          st.update({ cut: `${cut} of ${n}`, avg: trials ? `${fmt(total / trials, 4)} (${fmt(trials)} trials)` : "–", sdp: fmt(sdp, 4), max: n % 2 ? n - 1 : n });
        }
        draw();
      },
    },
    thumbs: [
      T`Before optimizing, check convexity. If the problem is convex, a zero gradient certifies a global optimum.`,
      T`The number of iterations scales with the condition number $\kappa$, or $\sqrt\kappa$ with momentum. Preconditioning is about making $\kappa$ smaller.`,
      T`An SDP is an LP over vectors. Wherever an integer program has products $x_ix_j$, try replacing them with inner products.`,
      T`Random-hyperplane rounding respects angles. The chance that two vectors are separated is their angle divided by $\pi$.`,
    ],
    uses: [
      T`<b>Approximation algorithms.</b> Goemans–Williamson gets $0.878$ for MAX-CUT, similar SDPs handle MAX-2SAT, and Karger, Motwani and Sudan colour $3$-colourable graphs with $\tilde O(n^{1/4})$ colours.`,
      T`<b>The Lovász theta function.</b> An SDP value that sits between the clique number and the chromatic number, and is computable in polynomial time.`,
      T`<b>Learning and statistics.</b> Logistic regression and support vector machines minimize convex losses, and gradient methods converge at $O(1/\eps)$ or $O(\log(1/\eps))$ rates.`,
      T`<b>Hardness.</b> The Unique Games Conjecture predicts that simple SDPs are the best possible algorithms for many constraint satisfaction problems.`,
    ],
    refs: [
      { title: "Convex Optimization", by: "Stephen Boyd and Lieven Vandenberghe", year: 2004, url: "https://web.stanford.edu/~boyd/cvxbook/", note: T`Chapters 2 to 5 cover convex sets, functions and duality, and chapter 9 covers gradient descent and the condition number.` },
      { title: "Convex Optimization, Algorithms and Complexity", by: "Sébastien Bubeck", year: 2015, url: "https://arxiv.org/abs/1405.4980", note: T`A short monograph proving the rates for gradient descent, acceleration and their lower bounds.` },
      { title: "The Design of Approximation Algorithms", by: "David Williamson and David Shmoys", year: 2011, url: "https://www.designofapproxalgs.com/", note: T`Chapter 6 covers semidefinite programming and the Goemans–Williamson rounding.` },
    ],
  },

  problems: [
    {
      id: "gw-angle",
      title: "A random hyperplane",
      level: 1,
      gen: (r) => ({ deg: r.pick([60, 120, 144, 150]) }), // at 90° the two quantities coincide
      prompt: (p) => T`Two unit vectors make an angle of $${p.deg}°$. A uniformly random hyperplane through the origin is chosen. What is the probability that it separates them?`,
      answer: { type: "number", value: (p) => p.deg / 180, traps: [{ value: (p) => (1 - Math.cos((p.deg * Math.PI) / 180)) / 2, say: T`That's the SDP's contribution $\frac{1 - \cos\theta}{2}$, not the rounding probability.` }] },
      hints: [T`Look only at the plane spanned by the two vectors. There the hyperplane becomes a random line through the origin.`],
      solution: (p) => T`In the plane of the two vectors, the hyperplane cuts out a uniformly random line through the origin, and it separates them exactly when its direction falls inside the angle between them or the opposite angle. That has probability $\theta/\pi = ${p.deg}/180 \approx ${fmt(p.deg / 180, 4)}$. The SDP counted this edge as $\frac{1 - \cos\theta}{2} \approx ${fmt((1 - Math.cos((p.deg * Math.PI) / 180)) / 2, 4)}$.`,
      visual: (el, p) => curves(el, {
        x: { min: 0, max: 180, label: "angle θ between the vectors (degrees)" },
        y: { min: 0, max: 1.02, label: "probability or contribution" },
        fns: [
          { label: "Pr[separated] = θ/π", color: "var(--s1)", f: (d) => d / 180 },
          { label: "SDP contribution (1 − cos θ)/2", color: "var(--s2)", f: (d) => (1 - Math.cos((d * Math.PI) / 180)) / 2 },
        ],
        marks: [{ type: "vline", x: p.deg, label: `${p.deg}°`, color: "var(--ink-3)", width: 1 }],
      }),
      takeaway: T`A random hyperplane separates two vectors with probability equal to their angle over $\pi$.`,
      followups: [
        {
          id: "gw-constant",
          title: "The Goemans–Williamson constant",
          teaser: "What's the worst ratio over all angles?",
          level: 2,
          prompt: () => T`Over all angles $\theta \in (0, \pi]$, what is the minimum of $\dfrac{\theta/\pi}{(1 - \cos\theta)/2}$, approximately?`,
          answer: { type: "choice", options: () => ["0.5", "0.75", "0.878", "0.95"], correct: () => 2, why: [T`Much better than a random cut's $\tfrac12$. Look at the curves near $\theta \approx 134°$.`, T`A little better than that.`, null, T`The ratio dips lower, around $\theta \approx 134°$.`] },
          hints: [T`At $\theta = \pi$ the ratio is $1$, and as $\theta \to 0$ it blows up. The minimum is somewhere in between.`],
          solution: () => T`The minimum is $\alpha_{\mathrm{GW}} \approx ${fmt(GW, 4)}$, at $\theta \approx 133.6°$. So every edge is cut with probability at least $0.878$ times its SDP contribution, and by linearity the expected cut is at least $0.878\cdot\text{SDP} \ge 0.878\cdot\text{MAXCUT}$. Khot, Kindler, Mossel and O'Donnell showed that, under the Unique Games Conjecture, beating $\alpha_{\mathrm{GW}}$ is $\cls{NP}$-hard.`,
          visual: (el) => curves(el, {
            x: { min: 5, max: 180, label: "angle θ (degrees)" },
            y: { min: 0.8, max: 2.2, label: "ratio (θ/π) / ((1 − cos θ)/2)" },
            fns: [{ label: "ratio", color: "var(--s1)", f: (d) => d / 180 / ((1 - Math.cos((d * Math.PI) / 180)) / 2) }],
            marks: [{ type: "hline", y: GW, label: "0.878", color: "var(--s2)" }],
          }),
          takeaway: T`$\alpha_{\mathrm{GW}} \approx 0.878$ is the worst-case ratio of rounding to SDP.`,
        },
        {
          id: "triangle-gap",
          title: "The triangle",
          teaser: "How far is the SDP from the true max cut on a triangle?",
          level: 2,
          prompt: () => T`For the triangle $K_3$, the best SDP solution places the three vectors $120°$ apart. What is the ratio $\text{MAXCUT}/\text{SDP}$?`,
          answer: { type: "number", value: () => 8 / 9 },
          hints: [T`Each edge contributes $\frac{1 - \cos 120°}{2} = \tfrac34$ to the SDP. The maximum cut of a triangle is $2$.`],
          solution: () => T`The SDP value is $3\cdot\tfrac34 = \tfrac94$ and MAXCUT is $2$, so the ratio is $\tfrac89 \approx 0.889$. The SDP overestimates, and the triangle shows its integrality gap is at most $0.889$. The $5$-cycle gives about $0.884$, and worse instances get arbitrarily close to $\alpha_{\mathrm{GW}}$ (Feige and Schechtman), so the Goemans–Williamson analysis is tight.`,
          takeaway: T`SDP relaxations have integrality gaps too, and this one's is exactly $\alpha_{\mathrm{GW}}$.`,
        },
      ],
    },

    {
      id: "gram",
      title: "Equally spaced unit vectors",
      level: 2,
      gen: (r) => ({ k: r.pick([3, 4, 5, 10]) }),
      prompt: (p) => T`You want $${p.k}$ unit vectors, in any dimension, with every pair having the same inner product $c$. What is the smallest possible $c$?`,
      answer: { type: "number", value: (p) => -1 / (p.k - 1), traps: [{ value: () => -1, say: "Only two vectors can be antipodal. With three or more, they can't all point away from each other." }] },
      hints: [T`Expand $\big\|\sum_i v_i\big\|^2 \ge 0$.`],
      solution: (p) => T`$0 \le \|\sum_i v_i\|^2 = ${p.k} + ${p.k}(${p.k} - 1)c$, so $c \ge -\frac{1}{${p.k - 1}} \approx ${fmt(-1 / (p.k - 1), 4)}$, which the corners of a regular simplex centred at the origin achieve. In matrix terms, the Gram matrix $(1 - c)I + cJ$ is PSD exactly when its eigenvalue $1 + (k-1)c$, on the all-ones vector, is nonnegative.`,
      takeaway: T`$k$ unit vectors can have common inner product as low as $-1/(k - 1)$, the regular simplex.`,
      followups: [
        {
          id: "gram-psd",
          title: "Is it a Gram matrix?",
          teaser: "Test a specific matrix.",
          level: 2,
          prompt: () => T`Is the $4\times 4$ matrix with $1$ on the diagonal and $-\tfrac12$ everywhere else positive semidefinite?`,
          answer: { type: "choice", options: () => ["No", "Yes", "Only if the vectors live in 4 dimensions", "You can't tell without computing all the eigenvalues"], correct: () => 0, why: [null, T`Test it on $z = \one$, which gives $z^\top Xz = 4 + 12\cdot(-\tfrac12) = -2$.`, T`Every PSD $n \times n$ matrix is the Gram matrix of vectors in $n$ dimensions, so the dimension isn't the obstacle.`, T`One good test vector is enough to show a matrix is not PSD.`] },
          hints: [T`Try $z^\top X z$ for $z = \one$.`],
          solution: () => T`$\one^\top X\one = 4 - 6 = -2 < 0$, so no. Four unit vectors can't be pairwise $120°$ apart. The limit is $-\tfrac13$, the regular tetrahedron with angles of about $109.5°$. SDP relaxations encode constraints like this automatically, and LP relaxations miss them.`,
          takeaway: T`One test vector $z$ with $z^\top Xz < 0$ shows $X$ is not PSD.`,
        },
      ],
    },

    {
      id: "psd2",
      title: "When is a 2×2 matrix PSD?",
      level: 1,
      gen: (r) => r.pick([[2, 8], [1, 9], [3, 12]].map(([a, d]) => ({ a, d }))),
      prompt: (p) => T`What is the largest $b$ for which $\begin{pmatrix} ${p.a} & b \\ b & ${p.d}\end{pmatrix}$ is positive semidefinite?`,
      answer: { type: "number", value: (p) => Math.sqrt(p.a * p.d), traps: [{ value: (p) => p.a * p.d, say: T`The condition is $b^2 \le ad$, so take a square root.` }] },
      hints: [T`A symmetric $2\times 2$ matrix is PSD exactly when its diagonal entries are nonnegative and its determinant is nonnegative.`],
      solution: (p) => T`$\det = ${p.a * p.d} - b^2 \ge 0$ gives $|b| \le \sqrt{${p.a * p.d}} = ${Math.sqrt(p.a * p.d)}$. As a Gram matrix, it describes vectors of lengths $\sqrt{${p.a}}$ and $\sqrt{${p.d}}$, whose inner product is at most the product of the lengths by Cauchy–Schwarz, with equality when they are parallel.`,
      takeaway: T`A $2 \times 2$ matrix is PSD when its diagonal is nonnegative and $b^2 \le ad$, which is Cauchy–Schwarz.`,
    },

    {
      id: "gd-rate",
      title: "How many gradient steps?",
      level: 1,
      gen: (r) => ({ kappa: r.pick([100, 1000, 10000]) }),
      prompt: (p) => T`Gradient descent on a function with condition number $\kappa = L/\mu = ${comma(p.kappa)}$ reduces $f - f^*$ by a factor of $(1 - 1/\kappa)$ per step. About how many steps does it take to reduce it by a factor of $10^6$?`,
      answer: { type: "number", approx: true, value: (p) => p.kappa * Math.log(1e6), traps: [{ value: (p) => 6 * p.kappa, say: T`Use the natural log, $\ln 10^6 \approx 13.8$, not $\log_{10}$.` }] },
      hints: [T`$(1 - 1/\kappa)^t \approx e^{-t/\kappa}$, and $\ln 10^6 \approx 13.8$.`],
      solution: (p) => T`$e^{-t/\kappa} = 10^{-6}$ needs $t = \kappa\ln 10^6 \approx 13.8 \cdot ${comma(p.kappa)} \approx ${comma(Math.round(p.kappa * Math.log(1e6)))}$ steps. That's linear convergence, fast in the exponent, but with the condition number in front.`,
      visual: (el, p) => curves(el, {
        x: { min: 0, max: 1.2 * p.kappa * Math.log(1e6), label: "gradient steps t" },
        y: { min: 1e-8, max: 1.5, log: true, label: "f(x_t) − f* as a fraction of the start" },
        fns: [
          { label: "gradient descent (1 − 1/κ)ᵗ", color: "var(--s1)", f: (t) => Math.pow(1 - 1 / p.kappa, t) },
          { label: "accelerated ≈ (1 − 1/√κ)ᵗ", color: "var(--s2)", f: (t) => Math.pow(1 - 1 / Math.sqrt(p.kappa), t) },
        ],
        marks: [{ type: "hline", y: 1e-6, label: "10⁻⁶", color: "var(--ink-3)", width: 1 }],
      }),
      takeaway: T`Gradient descent on a strongly convex function takes about $\kappa\ln(1/\eps)$ steps.`,
      followups: [
        {
          id: "gd-step",
          title: "Why the condition number?",
          teaser: "The steep direction limits the step.",
          level: 2,
          prompt: (p) => T`Take $f(x, y) = \tfrac12\big(x^2 + ${comma(p.kappa)}\,y^2\big)$, which has condition number $${comma(p.kappa)}$. Gradient descent with a fixed step size $\eta$ maps $(x, y)$ to $(x, y) - \eta\nabla f(x, y)$. Above what step size $\eta$ does it blow up from some starting points?`,
          answer: {
            type: "number", value: (p) => 2 / p.kappa,
            traps: [{ value: () => 2, say: T`That's the limit for $x$ alone. The steep $y$ direction is the one that blows up first.` }, { value: (p) => 1 / p.kappa, say: T`At $\eta = 1/\kappa$ the $y$ coordinate goes to $0$ in one step, but somewhat larger steps still converge.` }],
          },
          hints: [
            (p) => T`One step multiplies $x$ by $1 - \eta$ and $y$ by $1 - ${comma(p.kappa)}\,\eta$.`,
            T`Both factors must have absolute value below $1$.`,
          ],
          solution: (p) => T`One step multiplies $x$ by $1 - \eta$ and $y$ by $1 - ${comma(p.kappa)}\,\eta$. The second factor stays inside $(-1, 1)$ only for $\eta < 2/${comma(p.kappa)} = ${fmt(2 / p.kappa, 3)}$. With such a small step, $x$ shrinks by a factor of at least $1 - 2/\kappa$ per step, so the flat direction needs on the order of $\kappa$ steps. That is where the $\kappa$ in the rate comes from. Momentum helps because it lets the flat direction build up speed without making the steep direction overshoot, and it improves $\kappa$ to $\sqrt\kappa$, which Nemirovski and Yudin showed is optimal for methods that only use gradients.`,
          takeaway: T`The steepest direction caps the step size at $2/L$, so the flattest direction crawls, and that gap is the condition number.`,
        },
      ],
    },

    {
      id: "lagrange",
      title: "Closest point on a line",
      level: 1,
      gen: (r) => ({ b: r.pick([5, 10, 15]) }),
      prompt: (p) => T`Minimize $x^2 + y^2$ subject to $x + 2y = ${p.b}$.`,
      answer: { type: "number", value: (p) => (p.b * p.b) / 5, traps: [{ value: (p) => p.b / Math.sqrt(5), say: "That's the distance itself. The objective is its square." }] },
      hints: [T`This is the squared distance from the origin to the line.`, T`Or use Cauchy–Schwarz, $(x + 2y)^2 \le (1 + 4)(x^2 + y^2)$.`],
      solution: (p) => T`By Cauchy–Schwarz, $${p.b}^2 = (x + 2y)^2 \le 5(x^2 + y^2)$, so the minimum is $${p.b * p.b}/5 = ${(p.b * p.b) / 5}$, at the point proportional to $(1, 2)$, which is $(${p.b / 5}, ${(2 * p.b) / 5})$. Lagrange multipliers give the same point, since $\nabla(x^2 + y^2) = \lambda\nabla(x + 2y)$ means $(2x, 2y) = \lambda(1, 2)$.`,
      takeaway: "Minimizing a norm on a hyperplane is a projection, and Cauchy–Schwarz and Lagrange give the same answer.",
      followups: [
        {
          id: "lagrange-multiplier",
          title: "The multiplier is a price",
          teaser: "What does the Lagrange multiplier mean?",
          level: 2,
          prompt: (p) => T`With $\mathcal L = x^2 + y^2 - \lambda(x + 2y - ${p.b})$, what is the optimal $\lambda$?`,
          answer: { type: "number", value: (p) => (2 * p.b) / 5 },
          hints: [T`$2x = \lambda$ and $2y = 2\lambda$. Substitute into the constraint.`],
          solution: (p) => T`$x = \lambda/2$ and $y = \lambda$, so $\tfrac52\lambda = ${p.b}$ and $\lambda = ${(2 * p.b) / 5}$. As a check, the optimal value is $b^2/5$, whose derivative in $b$ is $2b/5 = ${(2 * p.b) / 5}$. The multiplier is the rate at which the optimum changes as the constraint moves, the same shadow-price meaning as an LP dual variable.`,
          takeaway: "The optimal multiplier is the derivative of the optimum with respect to the constraint.",
        },
      ],
    },

    {
      id: "convexity",
      title: "Spot the non-convex function",
      level: 2,
      prompt: () => T`Which of these functions is <b>not</b> convex on the given domain?`,
      answer: {
        type: "choice",
        options: () => [T`$\log\big(e^{x_1} + \dots + e^{x_n}\big)$ on $\R^n$`, T`$\max(x_1, \dots, x_n)$ on $\R^n$`, T`$x_1x_2$ on $\{x_1, x_2 > 0\}$`, T`$\|Ax - b\|_2^2$ on $\R^n$`],
        correct: () => 2,
        why: [T`Log-sum-exp is convex. It's a smooth version of max, and its Hessian is a covariance matrix.`, "A maximum of linear functions is convex.", null, T`It's a convex quadratic, with Hessian $2A^\top A \succeq 0$.`],
      },
      hints: [T`Compute the Hessian of $x_1x_2$.`],
      solution: () => T`The Hessian of $x_1x_2$ is $\begin{pmatrix}0 & 1\\ 1 & 0\end{pmatrix}$, with eigenvalues $\pm1$, so it's indefinite, a saddle. Restricting to the positive orthant doesn't help. Along $x_1 = x_2$ it's $x_1^2$, which is convex, but along $x_1 + x_2 = \text{const}$ it's concave. Its geometric mean $\sqrt{x_1x_2}$ is concave on the orthant, which is the AM–GM inequality in disguise.`,
      takeaway: "Check the Hessian, or build the function from operations that preserve convexity, like max, sums and affine substitutions.",
    },
    {
      id: "waterfill",
      title: "Pouring power into channels",
      level: 3,
      prompt: () => T`Three parallel channels have noise levels $N_1 = 1$, $N_2 = 2$ and $N_3 = 4$. Putting power $p_i \ge 0$ into channel $i$ yields $\log_2(1 + p_i/N_i)$ bits, and the total power is $5$. What is the most bits you can get in total?`,
      answer: {
        type: "number",
        value: () => 3,
        traps: [
          { value: () => Math.log2(8 / 3) + Math.log2(11 / 6) + Math.log2(17 / 12), say: "Splitting the power equally isn't optimal. The quiet channels deserve more." },
          { value: () => Math.log2(6), say: "Putting everything into the quietest channel wastes power, since each channel has diminishing returns." },
        ],
      },
      hints: [
        T`The objective is concave, so the KKT conditions find the optimum. Setting the derivative of $\sum_i\ln(1 + p_i/N_i) - \lambda\sum_ip_i$ to zero gives $N_i + p_i = \frac1\lambda$ wherever $p_i > 0$.`,
        T`So $p_i = (\nu - N_i)^+$ for a common water level $\nu$. Raise $\nu$ until the powers add up to $5$.`,
      ],
      solution: () => T`At $\nu = 4$ the powers are $3$, $2$ and $0$, which add up to $5$. The noisiest channel gets nothing, since the water only just reaches it. The total is $\log_2(1 + 3) + \log_2(1 + 1) = 3$ bits, against $2.79$ for an equal split. This is water-filling. Any budget spread across concave rewards has the same KKT shape, filling the best options until their marginal values fall to a common level, with the options below that level left empty.`,
      takeaway: "KKT for a budget spread over concave rewards is water-filling. Fill the best channels up to a common level.",
      check: () => { const N = [1, 2, 4]; let best = 0; for (let i = 0; i <= 500; i++) for (let j = 0; i + j <= 500; j++) { const p = [i / 100, j / 100, (500 - i - j) / 100]; best = Math.max(best, p.reduce((s, pi, k) => s + Math.log2(1 + pi / N[k]), 0)); } return { value: best, tol: 1e-6 }; },
    },
  ],
};
