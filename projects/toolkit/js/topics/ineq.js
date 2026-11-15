import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { curves } from "../viz/pics.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

const powerMean = (xs, p) => {
  if (p === 0) return Math.exp(xs.reduce((s, x) => s + Math.log(x), 0) / xs.length);
  if (p === Infinity) return Math.max(...xs);
  if (p === -Infinity) return Math.min(...xs);
  return Math.pow(xs.reduce((s, x) => s + x ** p, 0) / xs.length, 1 / p);
};

export default {
  id: "ineq",
  name: "Classic inequalities & tightness",
  short: "Inequalities",
  area: "asym",
  blurb: "AM–GM, Cauchy–Schwarz, Hölder, Jensen and the triangle inequality, and the real skill of choosing the split that makes them tight.",
  seeAlso: ["einequalities", "norms", "convex"],
  learn: {
    intro: T`A handful of inequalities do most of the work in analysis-style proofs. They are **AM–GM**, **Cauchy–Schwarz**, **Hölder**, **Jensen** and the **triangle inequality**. For example, AM–GM, the inequality between arithmetic and geometric means, says $\frac{a + b}{2} \ge \sqrt{ab}$ for $a, b \ge 0$, so a rectangle with perimeter $4$ has area at most $1$, with equality for the square. Knowing them is easy, and using them well is not. Applied carelessly, an inequality gives a true but weak bound. Applied well, it gives the exact optimum, and the way to tell is the **equality case**. AM–GM is tight when all the terms are equal, Cauchy–Schwarz when the vectors are parallel, and Jensen when the variable is constant.

    So the method is to guess where the optimum is, then split or weight the expression so that the inequality's equality case happens exactly there. The problems here are all of that form.`,
    facts: [
      { name: "AM–GM (weighted)", tex: T`$$\prod_i x_i^{w_i} \le \sum_i w_ix_i \qquad (x_i \ge 0,\ w_i \ge 0,\ \textstyle\sum w_i = 1)$$`, when: T`Equality holds exactly when all the $x_i$ with positive weight are equal. It is Jensen for the concave log.` },
      { name: "Cauchy–Schwarz, and its Engel form", tex: T`$$\Big(\sum_i a_ib_i\Big)^2 \le \sum_i a_i^2\sum_i b_i^2, \qquad \sum_i\frac{a_i^2}{b_i} \ge \frac{(\sum_i a_i)^2}{\sum_i b_i}\ \ (b_i > 0)$$`, when: T`Equality holds when $a$ and $b$ are parallel, or for the Engel form when $a_i/b_i$ is constant.` },
      { name: "Hölder", tex: T`$$\sum_i|a_ib_i| \le \|a\|_p\|b\|_q, \qquad \tfrac1p + \tfrac1q = 1$$`, when: T`Here $\|a\|_p = \big(\sum_i |a_i|^p\big)^{1/p}$. Equality holds when $|a_i|^p \propto |b_i|^q$. Cauchy–Schwarz is the case $p = q = 2$.` },
      { name: "Jensen and power means", tex: T`$$f(\E[X]) \le \E[f(X)] \text{ for convex } f, \qquad \min \le \text{HM} \le \text{GM} \le \text{AM} \le \text{QM} \le \max$$`, when: T`The power mean is $M_p = \big(\frac1n\sum_i x_i^p\big)^{1/p}$, and $p = -1, 0, 1, 2$ give the harmonic, geometric, arithmetic and quadratic means, written HM, GM, AM and QM. For $1$ and $4$ they're $1.6$, $2$, $2.5$ and about $2.92$. They increase with $p$ and coincide when the numbers are equal.` },
      { name: "Triangle inequality", tex: T`$$\big|d(x, y) - d(y, z)\big| \le d(x, z) \le d(x, y) + d(y, z)$$`, when: T`For any metric $d$, such as Euclidean distance. Squared distances are not a metric. The best you get is $\|x - z\|^2 \le 2\|x - y\|^2 + 2\|y - z\|^2$.` },
    ],
    sections: [
      {
        title: "How to split for AM–GM",
        body: T`To minimize $x^2 + \frac{16}{x}$ for $x > 0$, plain AM–GM on two terms gives $x^2 + \frac{16}x \ge 2\sqrt{16x}$, which still depends on $x$ and so is useless. Split instead so that the product is constant, $x^2 + \frac8x + \frac8x \ge 3\sqrt[3]{x^2\cdot\frac8x\cdot\frac8x} = 3\sqrt[3]{64} = 12$. Equality needs $x^2 = \frac8x$, so $x = 2$, which is attainable, and $12$ is the minimum.

        There are two requirements. The product (or the right side) must be constant, and the equality case must be achievable under the constraints. If equality can't happen, the bound is valid but not the optimum.`,
      },
      {
        title: "Worked example, the cheapest open box",
        body: T`An open-top box has a square base of side $x$, height $h$ and volume $x^2h = 32$. Minimize the material, $x^2 + 4xh$.

        <ol>
          <li><b>Guess the shape of the optimum.</b> Both terms matter, so expect them to balance.</li>
          <li><b>Split so the product is fixed.</b> Write $x^2 + 4xh = x^2 + 2xh + 2xh$. The product of the three terms is $4x^4h^2 = 4(x^2h)^2 = 4\cdot 32^2 = 4096$, a constant.</li>
          <li><b>Apply AM–GM.</b> $x^2 + 2xh + 2xh \ge 3\sqrt[3]{4096} = 3\cdot 16 = 48$.</li>
          <li><b>Check that equality can happen.</b> It needs $x^2 = 2xh$, so $x = 2h$. Then $x^2h = 4h^3 = 32$ gives $h = 2$ and $x = 4$, and $16 + 32 = 48$.</li>
        </ol>

        So the best box has a base twice as wide as it is tall, and uses $48$ units of material. No derivatives were needed, and the equality case told us the shape.`,
      },
      {
        title: "Where these inequalities come from",
        body: T`They all reduce to two facts, that a square is nonnegative and that a convex function lies above its tangent lines.

        <ul>
          <li><b>Cauchy–Schwarz.</b> For every real $t$, $\sum_i(a_i - tb_i)^2 \ge 0$. This is a quadratic in $t$ with at most one root, so its discriminant is at most $0$, which says $\big(\sum_ia_ib_i\big)^2 \le \sum_ia_i^2\sum_ib_i^2$.</li>
          <li><b>Jensen.</b> For convex $f$, the tangent at $\mu = \E[X]$ gives $f(X) \ge f(\mu) + f'(\mu)(X - \mu)$. Taking expectations removes the last term.</li>
          <li><b>AM–GM.</b> Apply Jensen to the concave function $\ln$. The log of the average is at least the average of the logs, and exponentiating gives the result.</li>
        </ul>

        So the equality cases aren't separate facts to memorize. Cauchy–Schwarz is tight when $a_i = tb_i$ for all $i$, which means parallel vectors. Jensen is tight for strictly convex $f$ when $X$ always sits at the tangent point, which means $X$ is constant.`,
      },
      {
        title: "Cauchy–Schwarz as a projection",
        body: T`$\max\{a^\top x : \|x\|_2 = 1\} = \|a\|_2$, attained at $x = a/\|a\|_2$. So "maximize a linear function on a sphere" and "minimize a quadratic on a hyperplane" are Cauchy–Schwarz problems, solved by pointing $x$ along $a$. The Engel form $\sum a_i^2/b_i \ge (\sum a_i)^2/\sum b_i$ is Cauchy–Schwarz with the vectors $(a_i/\sqrt{b_i})$ and $(\sqrt{b_i})$, and it is tight when $a_i/b_i$ is constant.`,
      },
    ],
    playground: {
      title: "Power means on a number line",
      caption: T`Three positive numbers and their harmonic, geometric, arithmetic and quadratic means. The order $\min \le \text{HM} \le \text{GM} \le \text{AM} \le \text{QM} \le \max$ never breaks, and the means all collapse to one point exactly when the numbers are equal. Spread the numbers out and watch the gaps open.`,
      mount(el) {
        let xs = [1, 4, 16];
        controls(el, [
          { id: "a", type: "range", label: "a", min: 0.5, max: 20, step: 0.5, value: xs[0], fmt: (v) => v.toFixed(1) },
          { id: "b", type: "range", label: "b", min: 0.5, max: 20, step: 0.5, value: xs[1], fmt: (v) => v.toFixed(1) },
          { id: "c", type: "range", label: "c", min: 0.5, max: 20, step: 0.5, value: xs[2], fmt: (v) => v.toFixed(1) },
        ], (v) => { xs = [v.a, v.b, v.c]; draw(); });
        const box = div(el, "");
        const st = stats(el, [{ id: "hm", label: "HM" }, { id: "gm", label: "GM" }, { id: "am", label: "AM" }, { id: "qm", label: "QM" }]);
        function draw() {
          const means = [["HM", -1, "var(--s7)"], ["GM", 0, "var(--s3)"], ["AM", 1, "var(--s1)"], ["QM", 2, "var(--s2)"]].map(([n, p, c]) => [n, powerMean(xs, p), c]);
          const W = 560, H = 120, L = 30, R = W - 20, sx = (v) => L + ((v - 0) / 21) * (R - L);
          let h = `<line x1="${L}" y1="70" x2="${R}" y2="70" class="edge"/>`;
          for (let t = 0; t <= 20; t += 5) h += `<line x1="${sx(t)}" y1="66" x2="${sx(t)}" y2="74" class="edge"/><text x="${sx(t)}" y="90" text-anchor="middle" class="muted-text">${t}</text>`;
          for (const x of xs) h += `<circle cx="${sx(x)}" cy="70" r="6" fill="var(--ink-2)"/>`;
          means.forEach(([n, v, c], i) => {
            h += `<line x1="${sx(v)}" y1="${70 - 12}" x2="${sx(v)}" y2="${32 - (i % 2) * 14}" stroke="${c}" stroke-width="2"/><circle cx="${sx(v)}" cy="70" r="5" fill="${c}" stroke="var(--card)" stroke-width="2"/><text x="${sx(v)}" y="${26 - (i % 2) * 14}" text-anchor="middle" style="fill:${c};font-weight:700">${n}</text>`;
          });
          const svg = document.createElementNS(NS, "svg");
          svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
          svg.setAttribute("class", "pic");
          svg.innerHTML = h;
          box.innerHTML = "";
          box.appendChild(svg);
          st.update(Object.fromEntries(means.map(([n, v]) => [n.toLowerCase(), fmt(v, 4)])));
        }
        draw();
      },
    },
    thumbs: [
      T`Find the equality case first. It tells you how to split terms for AM–GM, or which vector to pair with for Cauchy–Schwarz.`,
      T`For AM–GM, arrange for the product of the terms to be constant. For Cauchy–Schwarz, arrange for one side to be the constraint.`,
      T`If a bound you derived can't be attained under the constraints, it isn't the optimum. Rebalance the split.`,
      T`Squared distances satisfy only a relaxed triangle inequality (with a factor $2$), which matters for $k$-means and other squared-distance objectives.`,
    ],
    uses: [
      T`<b>Collision probability.</b> $\sum_ip_i^2 \ge 1/n$ by Cauchy–Schwarz, which is the basis of birthday-type lower bounds and of Rényi entropy.`,
      T`<b>Extremal combinatorics.</b> Cauchy–Schwarz on degrees (Mantel, Kővári–Sós–Turán) and on codegrees (counting 4-cycles).`,
      T`<b>Approximation analysis.</b> AM–GM compares products with sums, as in the $(1 - 1/k)^k$ bounds of greedy analyses.`,
      T`<b>Metric embeddings and clustering.</b> Triangle inequality arguments, and their factor-2 relaxations for squared distances.`,
    ],
    refs: [
      { title: "The Cauchy–Schwarz Master Class", by: "J. Michael Steele", year: 2004, note: T`Teaches the classic inequalities through problems, with a chapter each on Hölder, Jensen and their equality cases.` },
      { title: "Inequalities", by: "G. H. Hardy, J. E. Littlewood and G. Pólya", year: 1952, note: T`The classic reference, with careful proofs and every equality case.` },
      { title: "Useful Inequalities", by: "László Kozma", year: 2023, url: "https://www.lkozma.net/inequalities_cheat_sheet/", note: T`A two-page sheet of standard inequalities, handy for looking one up.` },
    ],
  },

  problems: [
    {
      id: "amgm-min",
      title: "A quick minimum",
      level: 1,
      gen: (r) => ({ a: r.pick([4, 9, 16, 25]) }),
      prompt: (p) => T`What is the minimum of $x + \dfrac{${p.a}}{x}$ over $x > 0$?`,
      answer: { type: "number", tol: 0.001, value: (p) => 2 * Math.sqrt(p.a) },
      hints: [
        T`Use AM–GM on the two terms. Their product is constant.`,
        (p) => T`$x + \frac{${p.a}}{x} \ge 2\sqrt{x\cdot\frac{${p.a}}{x}}$. When is that tight?`,
      ],
      solution: (p) => T`$x + \frac{${p.a}}{x} \ge 2\sqrt{x\cdot\frac{${p.a}}{x}} = ${2 * Math.sqrt(p.a)}$, with equality when $x = \frac{${p.a}}{x}$, that is $x = ${Math.sqrt(p.a)}$.`,
      visual: (el, p) => curves(el, {
        x: { min: 0.3, max: 4 * Math.sqrt(p.a), label: "x" },
        y: { min: 0, max: 5 * Math.sqrt(p.a), label: `x + ${p.a}/x` },
        fns: [{ label: `x + ${p.a}/x`, color: "var(--s1)", f: (x) => x + p.a / x }],
        marks: [{ type: "point", x: Math.sqrt(p.a), y: 2 * Math.sqrt(p.a), color: "var(--s2)" }, { type: "hline", y: 2 * Math.sqrt(p.a), label: `AM–GM bound ${2 * Math.sqrt(p.a)}`, color: "var(--ink-3)", width: 1 }],
      }),
      takeaway: "AM–GM is tight when the terms are equal.",
      followups: [
        {
          id: "amgm-split",
          title: "Split before you apply it",
          teaser: "Now the product of the two terms isn't constant.",
          level: 2,
          prompt: () => T`What is the minimum of $x^2 + \dfrac{16}{x}$ over $x > 0$?`,
          answer: { type: "number", tol: 0.001, value: () => 12, traps: [{ value: () => 8, say: T`Check where equality would hold. Two-term AM–GM gives $2\sqrt{16x}$, which isn't constant. Split $\frac{16}{x}$ into two equal pieces.` }] },
          hints: [
            T`Write $\frac{16}{x} = \frac8x + \frac8x$ and use AM–GM on three terms.`,
            T`$x^2 + \frac8x + \frac8x \ge 3\sqrt[3]{x^2\cdot\frac8x\cdot\frac8x}$, and the product inside the root no longer depends on $x$.`,
          ],
          solution: () => T`$x^2 + \frac8x + \frac8x \ge 3\sqrt[3]{x^2\cdot\frac{64}{x^2}} = 12$, with equality when $x^2 = \frac8x$, that is $x = 2$, and indeed $4 + 8 = 12$. The split was chosen so that the product is constant (the powers of $x$ cancel) and the three terms can be equal.`,
          takeaway: "Choose the split so the product is constant and equality is reachable.",
        },
      ],
    },

    {
      id: "cs-sphere",
      title: "A linear function on a circle",
      level: 1,
      gen: (r) => ({ R: r.pick([1, 2, 3]) }),
      prompt: (p) => T`What is the maximum of $3x + 4y$ over the circle $x^2 + y^2 = ${p.R * p.R}$?`,
      answer: { type: "number", tol: 0.001, value: (p) => 5 * p.R },
      hints: [
        T`By Cauchy–Schwarz, $3x + 4y \le \|(3,4)\|\cdot\|(x,y)\|$.`,
        T`Equality holds when $(x, y)$ points in the same direction as $(3, 4)$, and $\|(3, 4)\| = 5$.`,
      ],
      solution: (p) => T`$3x + 4y \le \sqrt{9 + 16}\cdot ${p.R} = ${5 * p.R}$, with equality at $(x, y) = ${p.R}\cdot(\tfrac35, \tfrac45)$, which points along $(3, 4)$.`,
      takeaway: "A linear function on a sphere is maximized along its coefficient vector.",
      followups: [
        {
          id: "cs-3d",
          title: "In three dimensions",
          teaser: "Same idea, one more coordinate.",
          level: 1,
          prompt: () => T`What is the maximum of $x + 2y + 2z$ over the unit sphere $x^2 + y^2 + z^2 = 1$?`,
          answer: { type: "number", tol: 0.001, value: () => 3 },
          hints: [T`Use the same bound, $x + 2y + 2z \le \|(1, 2, 2)\|\cdot\|(x, y, z)\|$.`],
          solution: () => T`$\|(1, 2, 2)\| = \sqrt{1 + 4 + 4} = 3$, attained at $\tfrac13(1, 2, 2)$.`,
          takeaway: T`$\max_{\|x\|=1}a^\top x = \|a\|$.`,
        },
      ],
    },

    {
      id: "harmonic",
      title: "Sums against reciprocals",
      level: 1,
      gen: (r) => ({ k: r.pick([3, 4, 10]) }),
      prompt: (p) => T`For positive reals $a_1, \dots, a_{${p.k}}$, what is the minimum of $\Big(\sum_i a_i\Big)\Big(\sum_i \frac{1}{a_i}\Big)$?`,
      answer: { type: "number", tol: 0.001, value: (p) => p.k * p.k },
      hints: [
        T`Use Cauchy–Schwarz with the vectors $(\sqrt{a_i})$ and $(1/\sqrt{a_i})$.`,
        (p) => T`Their inner product is $\sum_i\sqrt{a_i}\cdot\frac{1}{\sqrt{a_i}} = ${p.k}$. Equality holds when all the $a_i$ are equal.`,
      ],
      solution: (p) => T`$\big(\sum_i\sqrt{a_i}\cdot\tfrac{1}{\sqrt{a_i}}\big)^2 \le \sum_i a_i\sum_i\frac1{a_i}$, and the left side is $${p.k}^2 = ${p.k * p.k}$. Equality holds when all the $a_i$ are equal. Equivalently, AM $\ge$ HM.`,
      takeaway: T`$\text{AM} \ge \text{HM}$, so $\big(\sum a\big)\big(\sum 1/a\big) \ge n^2$.`,
      followups: [
        {
          id: "engel",
          title: "Weighted reciprocals",
          teaser: "Now the reciprocals have different weights.",
          level: 2,
          prompt: () => T`For $a, b, c > 0$ with $a + b + c = 1$, what is the minimum of $\dfrac1a + \dfrac4b + \dfrac9c$?`,
          answer: { type: "number", tol: 0.001, value: () => 36, traps: [{ value: () => 42, say: T`That's at $a = b = c = \tfrac13$. Equal values aren't optimal when the weights differ.` }] },
          hints: [
            T`Use the Engel form, $\frac{1^2}{a} + \frac{2^2}{b} + \frac{3^2}{c} \ge \frac{(1 + 2 + 3)^2}{a + b + c}$.`,
            T`Equality holds when $\frac1a = \frac2b = \frac3c$. Check that this is possible with $a + b + c = 1$.`,
          ],
          solution: () => T`$\frac{1^2}{a} + \frac{2^2}{b} + \frac{3^2}{c} \ge \frac{(1+2+3)^2}{a + b + c} = 36$, with equality when $\frac1a = \frac2b = \frac3c$, that is $(a, b, c) = (\tfrac16, \tfrac13, \tfrac12)$. Check that $6 + 12 + 18 = 36$. The optimum allocates more to the terms with bigger numerators, in proportion to the square roots of the weights.`,
          takeaway: T`$\sum\frac{w_i^2}{x_i} \ge \frac{(\sum w_i)^2}{\sum x_i}$, tight at $x_i \propto w_i$.`,
        },
      ],
    },

    {
      id: "triangle",
      title: "Triangle inequality, both ways",
      level: 1,
      gen: (r) => r.pick([[3, 4], [2, 7], [5, 5]].map(([u, v]) => ({ u, v }))),
      prompt: (p) => T`In a metric space, $d(a, b) = ${p.u}$ and $d(b, c) = ${p.v}$. What is the largest possible value of $d(a, c)$?`,
      answer: { type: "number", tol: 0.001, value: (p) => p.u + p.v },
      hints: [
        T`The triangle inequality bounds $d(a, c)$ by $d(a, b) + d(b, c)$.`,
        T`It is tight when $b$ lies on a shortest route from $a$ to $c$, for instance three points on a line with $b$ in the middle.`,
      ],
      solution: (p) => T`$d(a,c) \le d(a,b) + d(b,c) = ${p.u + p.v}$, attained on a line with $b$ between $a$ and $c$. The reverse triangle inequality gives the other end, $d(a,c) \ge |${p.u} - ${p.v}| = ${Math.abs(p.u - p.v)}$, attained with $a$ and $c$ on the same side of $b$.`,
      takeaway: T`$|d(a,b) - d(b,c)| \le d(a,c) \le d(a,b) + d(b,c)$, and both ends are tight on a line.`,
      followups: [
        {
          id: "triangle-squared",
          title: "Squared distances",
          teaser: "What if the 'distance' is squared Euclidean distance?",
          level: 2,
          prompt: (p) => T`Now $D(x, y) = \|x - y\|^2$ for points in the plane, with $D(a, b) = ${p.u}$ and $D(b, c) = ${p.v}$. What is the largest possible $D(a, c)$?`,
          answer: { type: "number", tol: 0.002, value: (p) => (Math.sqrt(p.u) + Math.sqrt(p.v)) ** 2, traps: [{ value: (p) => p.u + p.v, say: "Squared distances don't obey the triangle inequality. Put the three points on a line." }] },
          hints: [
            (p) => T`The actual distances are $\sqrt{${p.u}}$ and $\sqrt{${p.v}}$. Put the points on a line.`,
            (p) => T`So $\|a - c\| \le \sqrt{${p.u}} + \sqrt{${p.v}}$, and $D(a,c)$ is at most the square of that.`,
          ],
          solution: (p) => T`$\|a - c\| \le \sqrt{${p.u}} + \sqrt{${p.v}}$, so $D(a,c) \le (\sqrt{${p.u}} + \sqrt{${p.v}})^2 = ${p.u} + ${p.v} + 2\sqrt{${p.u * p.v}} = ${N((Math.sqrt(p.u) + Math.sqrt(p.v)) ** 2, 4)}$, more than $${p.u + p.v}$. In general $D(a,c) \le 2D(a,b) + 2D(b,c)$ (here $${2 * (p.u + p.v)}$), tight when $D(a,b) = D(b,c)$. This factor $2$ is why $k$-means analyses lose constants that $k$-median ones don't.`,
          takeaway: "Squared distances obey only a relaxed triangle inequality, with a factor 2.",
        },
      ],
    },

    {
      id: "collision",
      title: "The least collision-prone distribution",
      level: 1,
      gen: (r) => ({ n: r.pick([6, 10, 365]) }),
      prompt: (p) => T`Take a distribution $p$ on $${p.n}$ outcomes. Two independent draws collide with probability $\sum_i p_i^2$. What is the smallest possible collision probability?`,
      answer: { type: "number", tol: 0.002, value: (p) => 1 / p.n },
      hints: [
        T`Cauchy–Schwarz with the all-ones vector gives $1 = \big(\sum_i p_i\cdot 1\big)^2 \le \sum_i p_i^2\cdot n$.`,
        T`Equality needs $p$ to be proportional to $(1, \dots, 1)$, which is the uniform distribution.`,
      ],
      solution: (p) => T`$1 = (\sum_ip_i)^2 \le ${p.n}\sum_ip_i^2$, so $\sum_ip_i^2 \ge \frac1{${p.n}}$, with equality for the uniform distribution. Any non-uniformity raises the collision probability, which is why birthday collisions come <i>sooner</i> for real birthdays, which are not uniform.`,
      takeaway: T`$\sum p_i^2 \ge 1/n$, so the uniform distribution minimizes collisions.`,
      followups: [
        {
          id: "collision-support",
          title: "Support from collisions",
          teaser: "Turn it around. What does the collision probability say about the support?",
          level: 1,
          prompt: () => T`A distribution has collision probability $\sum_i p_i^2 = 0.002$. At least how many outcomes have positive probability?`,
          answer: { type: "number", int: true, value: () => 500 },
          hints: [
            T`If $p$ is supported on $s$ outcomes, the same argument gives $\sum_ip_i^2 \ge 1/s$.`,
            T`So $s \ge 1/0.002$.`,
          ],
          solution: () => T`Apply the same inequality on the support $S$. Then $1 \le |S|\sum_ip_i^2 = 0.002|S|$, so $|S| \ge 500$. $\log_2(1/\sum p_i^2)$ is the collision (Rényi-2) entropy, here about $9$ bits, and it lower-bounds the support size in bits. Estimating $\sum p_i^2$ from samples by counting collisions is how you test whether a distribution is close to uniform with $O(\sqrt n)$ samples.`,
          takeaway: "Collision probability lower-bounds the support size.",
        },
      ],
    },

    {
      id: "weighted",
      title: "Maximize a product",
      level: 2,
      gen: (r) => ({ s: r.pick([3, 6, 9]) }),
      prompt: (p) => T`For $x, y > 0$ with $x + y = ${p.s}$, what is the maximum of $x^2y$?`,
      answer: { type: "number", tol: 0.001, value: (p) => (4 * p.s ** 3) / 27, traps: [{ value: (p) => (p.s / 2) ** 3, say: T`That's at $x = y$, which is optimal for $xy$, not $x^2y$.` }] },
      hints: [
        T`Write $x + y = \frac x2 + \frac x2 + y$ and apply AM–GM to the three terms.`,
        (p) => T`That gives $\frac{${p.s}}{3} \ge \sqrt[3]{\frac{x^2y}{4}}$. Equality needs $\frac x2 = y$.`,
      ],
      solution: (p) => T`$\frac{${p.s}}{3} = \frac{\frac x2 + \frac x2 + y}{3} \ge \sqrt[3]{\frac{x^2y}{4}}$, so $x^2y \le 4\left(\frac{${p.s}}{3}\right)^3 = ${N((4 * p.s ** 3) / 27)}$, with equality when $\frac x2 = y$, that is $x = ${(2 * p.s) / 3}$ and $y = ${p.s / 3}$. The exponent of each variable tells you how many equal pieces to split it into.`,
      takeaway: T`To maximize $x^ay^b$ on $x + y = s$, split $x$ into $a$ pieces and $y$ into $b$. The optimum has $x : y = a : b$.`,
    },
    {
      id: "product",
      title: "A product of reciprocals",
      level: 2,
      prompt: () => T`For $x, y > 0$ with $x + y = 1$, what is the minimum of $\big(1 + \frac1x\big)\big(1 + \frac1y\big)$?`,
      answer: {
        type: "number",
        value: () => 9,
        traps: [{ value: () => 4, say: T`$1 + \frac1x \ge 2$ is true, but with $x + y = 1$ both factors can't be close to $2$ at once.` }],
      },
      hints: [
        T`Expand. $\big(1 + \frac1x\big)\big(1 + \frac1y\big) = 1 + \frac{x + y + 1}{xy} = 1 + \frac{2}{xy}$.`,
        T`AM–GM gives $xy \le \big(\frac{x + y}{2}\big)^2 = \tfrac14$.`,
      ],
      solution: () => T`$1 + \frac{2}{xy} \ge 1 + \frac{2}{1/4} = 9$, with equality at $x = y = \tfrac12$. The trap is to bound each factor separately. Bounds that are tight at different points don't combine into a tight bound, so first rewrite the expression in terms of one symmetric quantity, here $xy$.`,
      takeaway: "Reduce to a symmetric quantity before applying AM–GM.",
      check: () => { let m = Infinity; for (let i = 1; i < 100000; i++) { const x = i / 100000; m = Math.min(m, (1 + 1 / x) * (1 + 1 / (1 - x))); } return { value: m, tol: 1e-6 }; },
    },
    {
      id: "nesbitt",
      title: "Nesbitt's inequality",
      level: 3,
      prompt: () => T`For positive $a, b, c$, what is the minimum of $\frac{a}{b + c} + \frac{b}{c + a} + \frac{c}{a + b}$?`,
      answer: { type: "number", value: () => 1.5, traps: [{ value: () => 1, say: T`The infimum isn't reached by making one variable tiny. Try $a = b = c$, then prove nothing does better.` }] },
      hints: [T`Write each term as $\frac{a^2}{ab + ac}$ and use Cauchy–Schwarz in the form $\sum\frac{x_i^2}{y_i} \ge \frac{(\sum x_i)^2}{\sum y_i}$.`, T`That gives $\frac{(a + b + c)^2}{2(ab + bc + ca)}$. Compare $(a + b + c)^2$ with $3(ab + bc + ca)$.`],
      solution: () => T`Cauchy–Schwarz gives $\sum\frac{a}{b + c} \ge \frac{(a + b + c)^2}{2(ab + bc + ca)}$, and $(a + b + c)^2 \ge 3(ab + bc + ca)$ because $a^2 + b^2 + c^2 \ge ab + bc + ca$. So the sum is at least $\tfrac32$, with equality at $a = b = c$. Rewriting $\frac ab$ as $\frac{a^2}{ab}$ to set up Cauchy–Schwarz is a standard move, and it needs two inequalities chained, each tight at the same point.`,
      takeaway: T`Rewrite $\frac ab$ as $\frac{a^2}{ab}$ to apply Cauchy–Schwarz in Engel form.`,
      check: (p, r) => { let m = Infinity; for (let t = 0; t < 200000; t++) { const a = r() + 1e-3, b = r() + 1e-3, c = r() + 1e-3; m = Math.min(m, a / (b + c) + b / (c + a) + c / (a + b)); } return { value: m, tol: 0.005 }; },
    },
  ],
};
