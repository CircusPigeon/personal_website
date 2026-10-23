import { rng as makeRng } from "../num.js?v=1c393a4001c2";
import { fmtTex as N, fmt } from "../format.js?v=1c393a4001c2";
import { chart } from "../plot.js?v=1c393a4001c2";
import { curves } from "../viz/pics.js?v=1c393a4001c2";
import { controls, stats, div } from "../widgets.js?v=1c393a4001c2";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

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
  blurb: "Convexity makes local optima global; gradient descent converges at rates set by the condition number; semidefinite programs and Goemans–Williamson rounding.",
  seeAlso: ["lp", "norms", "ineq", "highdim"],
  learn: {
    intro: T`A convex optimization problem minimizes a convex function over a convex set. The defining property, $f(\lambda x + (1-\lambda)y) \le \lambda f(x) + (1-\lambda)f(y)$, has one enormous consequence: **every local minimum is global**. So simple local methods (gradient descent and its relatives) find the optimum, with running times governed by a single number, the **condition number** $\kappa = L/\mu$ (how much the curvature varies across directions).

    **Semidefinite programs** are the convex problems TCS uses most after LPs. Instead of a vector $x \ge 0$, the variable is a symmetric matrix $X \succeq 0$, equivalently a Gram matrix $X_{ij} = \langle v_i, v_j\rangle$ of vectors. Relaxing "$x_i \in \{\pm1\}$" to "$v_i$ a unit vector" turns MAX-CUT into an SDP, and Goemans–Williamson's random-hyperplane rounding recovers a cut within $0.878$ of optimal.`,
    facts: [
      { name: "Convexity", tex: T`$$f(y) \ge f(x) + \nabla f(x)^\top(y - x) \quad\text{for all } x, y \qquad\Longleftrightarrow\qquad \nabla^2 f \succeq 0$$`, when: T`The tangent plane is a global under-estimator, so $\nabla f(x) = 0$ certifies a global minimum.` },
      { name: "Gradient descent rates", tex: T`$$L\text{-smooth: } f(x_t) - f^* \le \frac{L\|x_0 - x^*\|^2}{2t}, \qquad \text{plus } \mu\text{-strongly convex: } f(x_t) - f^* \le \Big(1 - \frac\mu L\Big)^t(f(x_0) - f^*)$$`, when: T`Step size $1/L$. Nesterov acceleration improves $t$ to $\sqrt{L/\mu}$ per factor of $e$ (and $1/t^2$ in the smooth case).` },
      { name: "Lagrange duality", tex: T`$$\min_x\max_{\lambda \ge 0}\ f(x) + \lambda^\top g(x) \ \ge\ \max_{\lambda\ge 0}\min_x\ f(x) + \lambda^\top g(x)$$`, when: T`Equality (strong duality) for convex problems satisfying Slater's condition. Optimal multipliers are shadow prices, as in LP.` },
      { name: "Positive semidefinite", tex: T`$$X \succeq 0 \iff z^\top Xz \ge 0\ \forall z \iff \text{all eigenvalues} \ge 0 \iff X = V^\top V \ (\text{a Gram matrix})$$`, when: T`For $2\times2$: $X \succeq 0$ iff the diagonal is nonnegative and $\det X \ge 0$.` },
      { name: "MAX-CUT SDP and Goemans–Williamson", tex: T`$$\max\sum_{ij\in E}\frac{1 - \langle v_i, v_j\rangle}{2}\ \text{ s.t. } \|v_i\| = 1, \qquad \Pr[\text{random hyperplane cuts } ij] = \frac{\theta_{ij}}{\pi}$$`, when: T`Since $\frac{\theta/\pi}{(1 - \cos\theta)/2} \ge 0.878$ for every angle, the expected cut is at least $0.878\cdot\text{SDP} \ge 0.878\cdot\text{MAXCUT}$.` },
    ],
    sections: [
      {
        title: "Why the condition number controls gradient descent",
        body: T`On a quadratic $f(x) = \tfrac12 x^\top Ax$ with eigenvalues between $\mu$ and $L$, a gradient step with step size $1/L$ multiplies the component along an eigenvector with eigenvalue $\lambda$ by $1 - \lambda/L$. Directions with $\lambda = L$ are fixed in one step; directions with $\lambda = \mu$ shrink only by $1 - \mu/L$ per step. So reaching accuracy $\eps$ takes about $\kappa\ln(1/\eps)$ steps: long, thin valleys are slow. Acceleration (momentum) gets $\sqrt\kappa\ln(1/\eps)$, which is optimal for first-order methods.`,
      },
      {
        title: "From cuts to vectors and back",
        body: T`MAX-CUT asks for $x_i \in \{\pm1\}$ maximizing $\sum_{ij\in E}\frac{1 - x_ix_j}{2}$. Replace each $x_i$ by a unit vector $v_i \in \R^n$ and $x_ix_j$ by $\langle v_i, v_j\rangle$: this is a relaxation (take $v_i = x_ie_1$), and it's an SDP in $X_{ij} = \langle v_i, v_j\rangle$. To round, pick a uniformly random hyperplane through the origin and put each $v_i$ on its side. Two vectors at angle $\theta$ are separated with probability exactly $\theta/\pi$, while they contributed $\frac{1 - \cos\theta}{2}$ to the SDP; the worst ratio over all $\theta$ is $\alpha_{GW} \approx 0.878$. Under the Unique Games Conjecture, no polynomial-time algorithm does better.`,
      },
    ],
    playground: {
      title: "Rounding an SDP with a random hyperplane",
      caption: T`The optimal SDP vectors for a cycle lie on a circle: for an odd cycle $C_n$, consecutive vectors are $\pi(n-1)/n$ apart. A random line through the origin splits them into two sides (blue and orange); highlighted chords are cut edges. Average over many hyperplanes and compare with the SDP value and the true maximum cut.`,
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
      T`Before optimizing, check convexity: if the problem is convex, a gradient of zero is a certificate of global optimality.`,
      T`Iterations scale with the condition number $\kappa$ (or $\sqrt\kappa$ with momentum); preconditioning is about shrinking $\kappa$.`,
      T`An SDP is an LP over vectors: wherever an integer program has products $x_ix_j$, try replacing them by inner products.`,
      T`Random-hyperplane rounding preserves angles: the probability two vectors are separated is their angle over $\pi$.`,
    ],
    uses: [
      T`<b>Approximation:</b> Goemans–Williamson MAX-CUT ($0.878$), MAX-2SAT, coloring 3-colorable graphs with $\tilde O(n^{1/4})$ colors (Karger–Motwani–Sudan).`,
      T`<b>Lovász theta:</b> an SDP sandwiched between clique number and chromatic number, computable in polynomial time.`,
      T`<b>Learning and statistics:</b> convex losses (logistic regression, SVMs), gradient methods, and their $O(1/\eps)$ / $O(\log(1/\eps))$ rates.`,
      T`<b>Hardness:</b> the Unique Games Conjecture predicts that simple SDPs are optimal for many constraint satisfaction problems.`,
    ],
  },

  problems: [
    {
      id: "gw-angle",
      title: "A random hyperplane",
      level: 1,
      gen: (r) => ({ deg: r.pick([60, 120, 144, 150]) }), // at 90° the two quantities coincide
      prompt: (p) => T`Two unit vectors make an angle of $${p.deg}°$. A uniformly random hyperplane through the origin is chosen. What is the probability that it separates them?`,
      answer: { type: "number", tol: 0.002, value: (p) => p.deg / 180, traps: [{ value: (p) => (1 - Math.cos((p.deg * Math.PI) / 180)) / 2, say: T`That's the SDP's contribution $\frac{1 - \cos\theta}{2}$, not the rounding probability.` }] },
      hints: [T`Project onto the plane spanned by the two vectors: the hyperplane becomes a random line through the origin.`],
      solution: (p) => T`In the plane of the two vectors, the hyperplane's trace is a uniformly random line through the origin, and it separates them exactly when its direction falls inside the angle between them (or its opposite): probability $\theta/\pi = ${p.deg}/180 = ${N(p.deg / 180, 4)}$. The SDP counted this edge as $\frac{1 - \cos\theta}{2} = ${N((1 - Math.cos((p.deg * Math.PI) / 180)) / 2, 4)}$.`,
      visual: (el, p) => curves(el, {
        x: { min: 0, max: 180, label: "angle θ between the vectors (degrees)" },
        y: { min: 0, max: 1.02, label: "probability / contribution" },
        fns: [
          { label: "Pr[separated] = θ/π", color: "var(--s1)", f: (d) => d / 180 },
          { label: "SDP contribution (1 − cos θ)/2", color: "var(--s2)", f: (d) => (1 - Math.cos((d * Math.PI) / 180)) / 2 },
        ],
        marks: [{ type: "vline", x: p.deg, label: `${p.deg}°`, color: "var(--ink-3)", width: 1 }],
      }),
      takeaway: "Random hyperplane: Pr[separate] = angle / π.",
      followups: [
        {
          id: "gw-constant",
          title: "The Goemans–Williamson constant",
          teaser: "What's the worst ratio over all angles?",
          level: 2,
          prompt: () => T`Over all angles $\theta \in (0, \pi]$, what is the minimum of $\dfrac{\theta/\pi}{(1 - \cos\theta)/2}$, approximately?`,
          answer: { type: "choice", options: () => ["0.5", "0.75", "0.878", "0.95"], correct: () => 2, why: [T`Much better than a random cut's $\tfrac12$: look at the curves near $\theta \approx 134°$.`, T`A little better than that.`, null, T`The ratio dips lower, around $\theta \approx 134°$.`] },
          solution: () => T`The minimum is $\alpha_{GW} \approx ${N(GW, 4)}$, at $\theta \approx 133.6°$. So every edge is cut with probability at least $0.878$ times its SDP contribution, and by linearity the expected cut is at least $0.878\cdot\text{SDP} \ge 0.878\cdot\text{MAXCUT}$. Khot–Kindler–Mossel–O'Donnell showed that, assuming the Unique Games Conjecture, beating $\alpha_{GW}$ is NP-hard.`,
          visual: (el) => curves(el, {
            x: { min: 5, max: 180, label: "angle θ (degrees)" },
            y: { min: 0.8, max: 2.2, label: "ratio (θ/π) / ((1 − cos θ)/2)" },
            fns: [{ label: "ratio", color: "var(--s1)", f: (d) => d / 180 / ((1 - Math.cos((d * Math.PI) / 180)) / 2) }],
            marks: [{ type: "hline", y: GW, label: "0.878", color: "var(--s2)" }],
          }),
          takeaway: T`$\alpha_{GW} \approx 0.878$: the worst-case ratio of rounding to SDP.`,
        },
        {
          id: "triangle-gap",
          title: "The triangle",
          teaser: "How far is the SDP from the true max cut on a triangle?",
          level: 2,
          prompt: () => T`For the triangle $K_3$, the best SDP solution places the three vectors $120°$ apart. What is the ratio $\text{MAXCUT}/\text{SDP}$?`,
          answer: { type: "number", tol: 0.002, value: () => 8 / 9 },
          hints: [T`Each edge contributes $\frac{1 - \cos 120°}{2} = \tfrac34$ to the SDP. The maximum cut of a triangle is $2$.`],
          solution: () => T`SDP $= 3\cdot\tfrac34 = \tfrac94$ and MAXCUT $= 2$: ratio $\tfrac89 \approx 0.889$. The SDP overestimates, and the triangle shows its integrality gap is at most $0.889$; the 5-cycle gives $\approx 0.884$, and worse instances approach $\alpha_{GW}$ (Feige–Schechtman), so GW's analysis is tight.`,
          takeaway: "SDP relaxations have integrality gaps too; GW's is exactly α_GW.",
        },
      ],
    },

    {
      id: "gram",
      title: "Equally spaced unit vectors",
      level: 2,
      gen: (r) => ({ k: r.pick([3, 4, 5, 10]) }),
      prompt: (p) => T`You want $${p.k}$ unit vectors (in any dimension) with every pair having the same inner product $c$. What is the smallest possible $c$?`,
      answer: { type: "number", tol: 0.002, value: (p) => -1 / (p.k - 1), traps: [{ value: () => -1, say: "Only two vectors can be antipodal. With three or more, they can't all point away from each other." }] },
      hints: [T`Compute $\big\|\sum_i v_i\big\|^2 \ge 0$.`],
      solution: (p) => T`$0 \le \|\sum_i v_i\|^2 = ${p.k} + ${p.k}(${p.k} - 1)c$, so $c \ge -\frac{1}{${p.k - 1}} = ${N(-1 / (p.k - 1), 4)}$, achieved by the vertices of a regular simplex centred at the origin. Equivalently the Gram matrix $(1 - c)I + cJ$ is PSD iff its eigenvalue $1 + (k-1)c$ (on $\one$) is nonnegative.`,
      takeaway: T`$k$ unit vectors: the most negative common inner product is $-1/(k-1)$ (a simplex).`,
      followups: [
        {
          id: "gram-psd",
          title: "Is it a Gram matrix?",
          teaser: "Test a specific matrix.",
          level: 2,
          prompt: () => T`Is the $4\times 4$ matrix with $1$ on the diagonal and $-\tfrac12$ everywhere else positive semidefinite?`,
          answer: { type: "choice", options: () => ["No", "Yes", "Only if the vectors live in 4 dimensions", "Cannot tell without computing all eigenvalues"], correct: () => 0, why: [null, T`Test it on $z = \one$: $z^\top Xz = 4 + 12\cdot(-\tfrac12) = -2$.`, "Being a Gram matrix doesn't depend on the ambient dimension being large enough beyond the size.", T`One good test vector suffices to disprove PSD-ness.`] },
          solution: () => T`$\one^\top X\one = 4 - 6 = -2 < 0$, so no. Four unit vectors can't be pairwise at $120°$: the limit is $-\tfrac13$ (the tetrahedron, about $109.5°$). This is the kind of constraint SDP relaxations encode automatically, and LP relaxations miss.`,
          takeaway: "One test vector z with z^T X z < 0 disproves PSD.",
        },
      ],
    },

    {
      id: "psd2",
      title: "When is a 2×2 matrix PSD?",
      level: 1,
      gen: (r) => r.pick([[2, 8], [1, 9], [3, 12]].map(([a, d]) => ({ a, d }))),
      prompt: (p) => T`For which largest $b$ is $\begin{pmatrix} ${p.a} & b \\ b & ${p.d}\end{pmatrix}$ positive semidefinite?`,
      answer: { type: "number", tol: 0.002, value: (p) => Math.sqrt(p.a * p.d) },
      hints: [T`A symmetric $2\times 2$ matrix is PSD iff its diagonal entries are $\ge 0$ and its determinant is $\ge 0$.`],
      solution: (p) => T`$\det = ${p.a * p.d} - b^2 \ge 0$ gives $|b| \le \sqrt{${p.a * p.d}} = ${N(Math.sqrt(p.a * p.d), 4)}$. As a Gram matrix: vectors of lengths $\sqrt{${p.a}}$ and $\sqrt{${p.d}}$ have inner product at most the product of the lengths (Cauchy–Schwarz), with equality when parallel.`,
      takeaway: T`$2\times 2$ PSD: nonnegative diagonal and $b^2 \le ad$, i.e. Cauchy–Schwarz.`,
    },

    {
      id: "gd-rate",
      title: "How many gradient steps?",
      level: 2,
      gen: (r) => ({ kappa: r.pick([100, 1000, 10000]) }),
      prompt: (p) => T`Gradient descent on a function with condition number $\kappa = L/\mu = ${N(p.kappa)}$ reduces $f - f^*$ by a factor $(1 - 1/\kappa)$ per step. About how many steps does it take to reduce it by a factor of $10^6$?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => p.kappa * Math.log(1e6) },
      hints: [T`$(1 - 1/\kappa)^t \approx e^{-t/\kappa}$, and $\ln 10^6 \approx 13.8$.`],
      solution: (p) => T`$e^{-t/\kappa} = 10^{-6}$ needs $t = \kappa\ln 10^6 \approx ${N(p.kappa * Math.log(1e6))}$ steps. Linear convergence ("exponentially fast"), but with the condition number in front.`,
      visual: (el, p) => curves(el, {
        x: { min: 0, max: 1.2 * p.kappa * Math.log(1e6), label: "gradient steps t" },
        y: { min: 1e-8, max: 1.5, log: true, label: "f(x_t) − f*, relative" },
        fns: [
          { label: "gradient descent (1 − 1/κ)ᵗ", color: "var(--s1)", f: (t) => Math.pow(1 - 1 / p.kappa, t) },
          { label: "accelerated ≈ (1 − 1/√κ)ᵗ", color: "var(--s2)", f: (t) => Math.pow(1 - 1 / Math.sqrt(p.kappa), t) },
        ],
        marks: [{ type: "hline", y: 1e-6, label: "10⁻⁶", color: "var(--ink-3)", width: 1 }],
      }),
      takeaway: T`Strongly convex GD: $\kappa\ln(1/\eps)$ steps.`,
      followups: [
        {
          id: "gd-accel",
          title: "With momentum",
          teaser: "What does Nesterov's acceleration buy?",
          level: 1,
          prompt: (p) => T`Accelerated gradient descent needs about $\sqrt\kappa\ln(1/\eps)$ steps. How many for the same $\kappa = ${N(p.kappa)}$ and factor $10^6$?`,
          answer: { type: "number", approx: true, tol: 0.01, value: (p) => Math.sqrt(p.kappa) * Math.log(1e6) },
          solution: (p) => T`$\sqrt{${N(p.kappa)}}\cdot 13.8 \approx ${N(Math.sqrt(p.kappa) * Math.log(1e6))}$, a factor $\sqrt\kappa = ${N(Math.sqrt(p.kappa))}$ fewer. No method using only gradients can beat $\Omega(\sqrt\kappa\ln(1/\eps))$ in general (Nemirovski–Yudin), so acceleration is optimal.`,
          takeaway: T`Acceleration: $\sqrt\kappa$ instead of $\kappa$, and that's optimal.`,
        },
      ],
    },

    {
      id: "lagrange",
      title: "Closest point on a line",
      level: 1,
      gen: (r) => ({ b: r.pick([5, 10, 15]) }),
      prompt: (p) => T`Minimize $x^2 + y^2$ subject to $x + 2y = ${p.b}$.`,
      answer: { type: "number", tol: 0.001, value: (p) => (p.b * p.b) / 5 },
      hints: [T`Geometrically: the squared distance from the origin to the line. Or Cauchy–Schwarz: $(x + 2y)^2 \le (1 + 4)(x^2 + y^2)$.`],
      solution: (p) => T`Cauchy–Schwarz: $${p.b}^2 = (x + 2y)^2 \le 5(x^2 + y^2)$, so the minimum is $${p.b * p.b}/5 = ${N((p.b * p.b) / 5)}$, at $(x, y) \propto (1, 2)$: $(${p.b / 5}, ${(2 * p.b) / 5})$. Lagrange: $\nabla(x^2 + y^2) = \lambda\nabla(x + 2y)$ gives $(2x, 2y) = \lambda(1, 2)$, the same point.`,
      takeaway: "Minimizing a norm on a hyperplane = projecting: Cauchy–Schwarz or Lagrange give the same answer.",
      followups: [
        {
          id: "lagrange-multiplier",
          title: "The multiplier is a price",
          teaser: "What does the Lagrange multiplier mean?",
          level: 2,
          prompt: (p) => T`With $\mathcal L = x^2 + y^2 - \lambda(x + 2y - ${p.b})$, what is the optimal $\lambda$?`,
          answer: { type: "number", tol: 0.001, value: (p) => (2 * p.b) / 5 },
          hints: [T`$2x = \lambda$ and $2y = 2\lambda$. Substitute into the constraint.`],
          solution: (p) => T`$x = \lambda/2$, $y = \lambda$, so $\tfrac52\lambda = ${p.b}$ and $\lambda = ${N((2 * p.b) / 5)}$. Check: the optimal value is $b^2/5$, whose derivative in $b$ is $2b/5 = ${N((2 * p.b) / 5)}$. The multiplier is the rate at which the optimum changes as the constraint moves: the same shadow-price meaning as an LP dual variable.`,
          takeaway: T`$\lambda^* = \partial\,\text{OPT}/\partial b$.`,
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
        why: [T`Log-sum-exp is convex (it's a smooth version of max; its Hessian is a covariance matrix).`, "A maximum of linear functions is convex.", null, T`A convex quadratic: Hessian $2A^\top A \succeq 0$.`],
      },
      hints: [T`Compute the Hessian of $x_1x_2$.`],
      solution: () => T`The Hessian of $x_1x_2$ is $\begin{pmatrix}0 & 1\\ 1 & 0\end{pmatrix}$, with eigenvalues $\pm1$: indefinite, a saddle. Restricting to the positive orthant doesn't help (along $x_1 = x_2$ it's $x_1^2$, convex; along $x_1 + x_2 = \text{const}$ it's concave). Its geometric mean $\sqrt{x_1x_2}$ is concave on the orthant, which is the AM–GM inequality in disguise.`,
      takeaway: "Check the Hessian, or build from convexity-preserving operations (max, sums, composition with affine maps).",
    },
  ],
};
