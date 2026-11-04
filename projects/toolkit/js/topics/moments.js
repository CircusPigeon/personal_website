import { rng as makeRng } from "../num.js?v=b7d6d1450694";
import { fmt } from "../format.js?v=b7d6d1450694";
import { chart } from "../plot.js?v=b7d6d1450694";
import { controls, stats, div } from "../widgets.js?v=b7d6d1450694";

const T = String.raw;

const dieVar = (d) => (d * d - 1) / 12;
const FACT = { 2: 2, 3: 6, 4: 24 };

export default {
  id: "moments",
  name: "Moments, covariance & correlation",
  short: "Moments & covariance",
  area: "prob",
  blurb: "Variance and higher moments, how covariance makes variances of sums work, correlation as a cosine, and why uncorrelated doesn't mean independent.",
  seeAlso: ["independence", "averages", "chebyshev"],
  learn: {
    intro: T`The **moments** of a random variable $X$ are $\E[X], \E[X^2], \E[X^3], \dots$. For a fair coin recorded as $0$ or $1$, every moment is $\frac12$, because $X^k = X$. The first is the mean $\mu$, and the second, after centring, is the **variance**
    $$\Var[X] = \E\big[(X - \mu)^2\big] = \E[X^2] - \E[X]^2,$$
    the average squared distance from the mean. Its square root, the **standard deviation** $\sigma$, is in the same units as $X$ and is the typical size of a fluctuation. The same coin has $\Var[X] = \frac12 - \frac14 = \frac14$ and $\sigma = \frac12$.

    For two variables, the **covariance** $\Cov[X, Y] = \E[XY] - \E[X]\E[Y]$ measures whether they tend to be above their means together. For example, $\Cov[X, X] = \Var[X]$ and $\Cov[X, -X] = -\Var[X]$, and independent variables have covariance $0$. It is what makes variances of sums work, $\Var[X + Y] = \Var[X] + \Var[Y] + 2\Cov[X, Y]$, so variances add exactly when the covariances vanish. Dividing by both standard deviations $\sigma_X$ and $\sigma_Y$ gives the **correlation** $\Corr[X, Y] = \Cov[X, Y]/(\sigma_X\sigma_Y)$, a number in $[-1, 1]$. It's $1$ when $Y = 2X + 3$, $-1$ when $Y = -X$, and $0$ when they're independent.

    Geometrically, centred random variables are vectors, covariance is their inner product, standard deviation is length, and correlation is the cosine of the angle between them. That picture explains most of the rules, from $|\Corr| \le 1$, which is Cauchy–Schwarz, to the fact that variances add for uncorrelated variables, which is Pythagoras.`,
    facts: [
      { name: "Variance", tex: T`$$\Var[X] = \E[X^2] - \E[X]^2, \qquad \Var[aX + b] = a^2\,\Var[X]$$`, when: "Adding a constant doesn't change the spread, and scaling by $a$ multiplies the standard deviation by $|a|$." },
      { name: "Popoviciu's inequality", tex: T`$$\Var[X] \le \frac{(b - a)^2}{4} \quad \text{for } X \in [a, b]$$`, when: T`Equality when $X$ is an endpoint with probability $\tfrac12$ each. It sets the constant in Hoeffding's inequality.` },
      { name: "Indicators", tex: T`$$\E[\one_A] = p, \qquad \Var[\one_A] = p(1 - p) \le \tfrac14$$`, when: T`Here $p = \Pr[A]$, and the variance follows from $\one_A^2 = \one_A$, so $\E[\one_A^2] = p$. A fair coin flip recorded as $0$ or $1$ has variance $\tfrac14$ and standard deviation $\tfrac12$, and $n$ independent flips have standard deviation $\tfrac12\sqrt n$.` },
      { name: "Covariance", tex: T`$$\Cov[X, Y] = \E[XY] - \E[X]\E[Y], \qquad \Cov[aX + bY, Z] = a\Cov[X, Z] + b\Cov[Y, Z]$$`, when: T`It is bilinear and symmetric, and $\Cov[X, X] = \Var[X]$. Independent variables have covariance $0$.` },
      { name: "Variance of a sum", tex: T`$$\Var\Big[\sum_i X_i\Big] = \sum_i\Var[X_i] + \sum_{i \ne j}\Cov[X_i, X_j]$$`, when: T`In matrix form $\Var[a^\top X] = a^\top\Sigma a$ for the covariance matrix $\Sigma$ with entries $\Sigma_{ij} = \Cov[X_i, X_j]$, which is why covariance matrices are positive semidefinite.` },
      { name: "Correlation", tex: T`$$\Corr[X, Y] = \frac{\Cov[X, Y]}{\sigma_X\,\sigma_Y} \in [-1, 1]$$`, when: T`It is $\pm1$ exactly when $Y = aX + b$. It measures only linear dependence, so $\Corr = 0$ does not mean independent.` },
      { name: "Moment generating function", tex: T`$$M_X(t) = \E\big[e^{tX}\big] = \sum_k \frac{t^k}{k!}\E[X^k], \qquad X, Y \text{ independent} \implies M_{X+Y} = M_XM_Y$$`, when: T`For a fair coin recorded as $0$ or $1$ it's $\frac{1 + e^t}{2}$. The $k$-th derivative at $0$ is $\E[X^k]$. Chernoff bounds come from applying Markov's inequality to $e^{tX}$.` },
    ],
    sections: [
      {
        title: "Worked example, dice",
        body: T`For one fair die, $\E[X] = 3.5$ and $\E[X^2] = \frac{1 + 4 + 9 + 16 + 25 + 36}{6} = \frac{91}{6}$, so
        $$\Var[X] = \tfrac{91}{6} - 3.5^2 = \tfrac{35}{12} \approx 2.92, \qquad \sigma \approx 1.71.$$
        <ul>
          <li><b>Two dice.</b> The sum $S = X_1 + X_2$ has $\Var[S] = \tfrac{35}{12} + \tfrac{35}{12} = \tfrac{35}{6}$, since independent dice have covariance $0$.</li>
          <li><b>Doubling one die.</b> $2X_1$ has the same mean as $S$, but $\Var[2X_1] = 4\cdot\tfrac{35}{12} = \tfrac{35}{3}$, twice as much. Independent dice partly cancel, and one die counted twice doesn't.</li>
          <li><b>A die and the sum.</b> $\Cov[X_1, S] = \Cov[X_1, X_1] + \Cov[X_1, X_2] = \tfrac{35}{12}$, so $\Corr[X_1, S] = \frac{35/12}{\sqrt{35/12}\sqrt{35/6}} = \tfrac1{\sqrt2} \approx 0.71$.</li>
        </ul>`,
      },
      {
        title: "Uncorrelated but dependent",
        body: T`Let $X$ be uniform on $\{-1, 0, 1\}$ and $Y = X^2$. Then $\E[X] = 0$ and $\E[XY] = \E[X^3] = 0$, so $\Cov[X, Y] = 0$. But $Y$ is a function of $X$, as dependent as it gets. If you know $X = 0$, then $Y = 0$ for certain.

        Correlation only detects a linear trend. Here $Y$ goes up on both sides of $0$, the trends cancel, and the correlation is $0$. Points spread around a circle are another example, as the playground shows. Independence implies zero correlation, but not the other way round, except for jointly Gaussian variables.`,
      },
      {
        title: "Variance by indicators, fixed points",
        body: T`Many counts are sums of indicators, $X = \sum_i\one_{A_i}$ with $p_i = \Pr[A_i]$. Then
        $$\begin{aligned} \Var[X] = {} &\sum_ip_i(1 - p_i) \\ &+ \sum_{i\ne j}\Cov[\one_{A_i}, \one_{A_j}], \end{aligned}$$
        where the second sum runs over ordered pairs.

        Take $X$, the number of fixed points of a random permutation of $n$ elements. Each element is fixed with probability $\frac1n$, so $\E[X] = 1$ and the first sum is $1 - \frac1n$. Two given elements are both fixed with probability $\frac1{n(n-1)}$, so each covariance is $\frac1{n(n-1)} - \frac1{n^2} = \frac1{n^2(n-1)}$. There are $n(n - 1)$ ordered pairs, which contribute $\frac1n$ in total. So $\Var[X] = 1$ for every $n \ge 2$. The covariances are tiny, but they matter because there are so many of them. This calculation is the heart of the second moment method.`,
      },
      {
        title: T`How large can a variance be?`,
        body: T`If $X$ lies in $[a, b]$, its variance is at most $\frac{(b - a)^2}{4}$. That's **Popoviciu's inequality**, and the proof is short. Expanding the square gives $\E\big[(X - c)^2\big] = \Var[X] + (\mu - c)^2$, so the variance is the smallest mean squared distance to any fixed point $c$. Take $c$ to be the midpoint $\frac{a + b}{2}$. Every value is within $\frac{b - a}{2}$ of it, so $\Var[X] \le \big(\frac{b - a}{2}\big)^2$.

        Equality needs every value to be as far from the midpoint as possible, so $X$ must be $a$ or $b$ with probability $\tfrac12$ each. A Bernoulli's $p(1 - p) \le \tfrac14$ is the case $[0, 1]$. A uniform variable has only $\frac{(b - a)^2}{12}$, a third of the maximum.

        This small fact has a long reach. It's what sets the constant in Hoeffding's inequality, whose proof applies it to a reweighted version of the variable. The Chernoff topic has the details.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Variance is not linear.</b> $\Var[2X] = 4\Var[X]$, and $\Var[X - Y] = \Var[X] + \Var[Y] - 2\Cov[X, Y]$, which is a sum, not a difference, for independent variables.</li>
          <li><b>Standard deviations don't add.</b> For independent variables the variances add, so $\sigma_{X+Y} = \sqrt{\sigma_X^2 + \sigma_Y^2}$, like the hypotenuse of a right triangle.</li>
          <li><b>$\E[X^2] \ne \E[X]^2$.</b> Their difference is the variance, and it is never negative.</li>
          <li><b>Correlation is not slope.</b> A steep line with a lot of noise can have a smaller correlation than a shallow line with none.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "What correlation sees",
      caption: T`Each dot is one sample of $(X, Y)$, and the line is the best linear fit. In the Gaussian mode you set the correlation $\rho$, and $\Var[X + Y]$ tracks $2 + 2\rho$. The other two modes have correlation near $0$ even though $Y$ is completely determined by $X$, or $X$ and $Y$ are tied to a circle. Correlation only sees the straight-line part.`,
      mount(el) {
        const r = makeRng();
        let mode = "gauss", rho = 0.6;
        controls(el, [
          { id: "mode", type: "seg", label: "pairs", options: [["gauss", "Gaussian"], ["square", "Y = X²"], ["circle", "circle"]], value: mode },
          { id: "rho", type: "range", label: "ρ", min: -1, max: 1, step: 0.05, value: rho, fmt: (v) => fmt(v, 2) },
          { id: "new", type: "button", label: "New sample", onClick: () => draw() },
        ], (v) => { mode = v.mode; rho = v.rho; draw(); });
        const ch = chart(div(el, ""), { height: 290, x: { min: -3.5, max: 3.5 }, y: { min: -3.5, max: 3.5 }, series: [], hover: false });
        const st = stats(el, [{ id: "corr", label: "Sample correlation" }, { id: "cov", label: "Sample covariance" }, { id: "vs", label: "Var[X + Y], sample" }, { id: "vf", label: "Var[X] + Var[Y] + 2Cov" }]);
        function draw() {
          const n = 400, pts = [];
          for (let i = 0; i < n; i++) {
            if (mode === "gauss") { const z1 = r.normal(), z2 = r.normal(); pts.push([z1, rho * z1 + Math.sqrt(Math.max(0, 1 - rho * rho)) * z2]); }
            else if (mode === "square") { const x = r.normal(); pts.push([x, x * x - 1]); }
            else { const t = 2 * Math.PI * r(), rad = 2 + 0.15 * r.normal(); pts.push([rad * Math.cos(t), rad * Math.sin(t)]); }
          }
          const mean = (k) => pts.reduce((s, p) => s + p[k], 0) / n;
          const mx = mean(0), my = mean(1);
          const vx = pts.reduce((s, p) => s + (p[0] - mx) ** 2, 0) / n, vy = pts.reduce((s, p) => s + (p[1] - my) ** 2, 0) / n;
          const cov = pts.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0) / n;
          const corr = cov / Math.sqrt(vx * vy);
          const vs = pts.reduce((s, p) => s + (p[0] + p[1] - mx - my) ** 2, 0) / n;
          const slope = cov / vx;
          const ymin = mode === "square" ? -1.5 : -3.5, ymax = mode === "square" ? 6 : 3.5;
          ch.update({
            x: { min: -3.5, max: 3.5, label: "X" },
            y: { min: ymin, max: ymax, label: "Y" },
            series: [
              { label: "samples", color: "var(--s1)", type: "dots", data: pts, nolegend: true },
              { label: "best linear fit", color: "var(--s2)", width: 2.5, data: [[-3.5, my + slope * (-3.5 - mx)], [3.5, my + slope * (3.5 - mx)]], nolegend: true },
            ],
          });
          const two = (x) => (Math.abs(x) < 0.005 ? 0 : x).toFixed(2);
          st.update({ corr: two(corr), cov: two(cov), vs: fmt(vs, 3), vf: fmt(vx + vy + 2 * cov, 3) });
        }
        draw();
      },
    },
    thumbs: [
      T`To compute a variance, compute $\E[X^2]$ and subtract $\E[X]^2$. For a sum, add the variances and then add twice every covariance.`,
      T`Variances add for independent, or merely uncorrelated, variables. Standard deviations add like the sides of a right triangle.`,
      T`Correlation is a cosine. Two variables built from shared pieces are correlated in proportion to how much they share.`,
      T`A correlation near $0$ rules out a linear trend, not a relationship. Plot the data before trusting the number.`,
    ],
    uses: [
      T`<b>Concentration.</b> Chebyshev's inequality and the second moment method need only the variance, and Chernoff bounds come from the moment generating function.`,
      T`<b>Statistics and machine learning.</b> Covariance matrices drive principal component analysis, linear regression is built from covariances, and correlation measures how well a linear model can do.`,
      T`<b>Finance.</b> Portfolio risk is $w^\top\Sigma w$, so diversification works exactly to the extent that assets are uncorrelated.`,
      T`<b>Randomized algorithms.</b> Pairwise independent hashing makes all covariances $0$, which is enough for variance-based estimates in streaming.`,
    ],
    refs: [
      { title: "Probability and Computing", by: "Michael Mitzenmacher and Eli Upfal", year: 2017, note: T`Chapter 3 covers variance, covariance and the second moment method, including the variance of a sum of indicators.` },
      { title: "Introduction to Probability", by: "Joseph Blitzstein and Jessica Hwang", year: 2019, url: "http://probabilitybook.net", note: T`Chapter 6 covers moments and generating functions, and chapter 7 covers covariance and correlation, each with worked examples.` },
    ],
  },

  problems: [
    {
      id: "dievar",
      title: "The variance of a die",
      level: 1,
      gen: (r) => ({ d: r.pick([4, 6, 8]) }),
      prompt: (p) => T`A fair $${p.d}$-sided die shows $1, 2, \dots, ${p.d}$ with equal probability. What is its variance?`,
      answer: { type: "number", value: (p) => dieVar(p.d), traps: [{ value: (p) => ((p.d + 1) * (2 * p.d + 1)) / 6, say: T`That's $\E[X^2]$. Subtract $\E[X]^2$.` }] },
      hints: [(p) => T`$\E[X] = ${(p.d + 1) / 2}$.`, (p) => T`$\E[X^2]$ is the average of $1, 4, \dots, ${p.d * p.d}$, which is $\frac{(d+1)(2d+1)}{6} = ${fmt(((p.d + 1) * (2 * p.d + 1)) / 6, 4)}$.`],
      solution: (p) => T`$\Var[X] = \E[X^2] - \E[X]^2 = ${fmt(((p.d + 1) * (2 * p.d + 1)) / 6, 4)} - ${(p.d + 1) / 2}^2 = \frac{${p.d}^2 - 1}{12} \approx ${fmt(dieVar(p.d), 4)}$. The standard deviation is about $${fmt(Math.sqrt(dieVar(p.d)), 3)}$, so a typical roll lands that far from the mean.`,
      takeaway: T`$\Var[X] = \E[X^2] - \E[X]^2$. A fair $d$-sided die has variance $(d^2 - 1)/12$.`,
      followups: [
        {
          id: "dievar-sum",
          title: "Three dice",
          teaser: "Add independent dice.",
          level: 1,
          prompt: (p) => T`What is the variance of the sum of three independent ${p.d}-sided dice?`,
          answer: { type: "number", value: (p) => 3 * dieVar(p.d), traps: [{ value: (p) => 9 * dieVar(p.d), say: "That's the variance of one die tripled. Independent dice add their variances." }] },
          hints: [T`Independent variables have covariance $0$, so variances add.`],
          solution: (p) => T`$3\cdot\frac{${p.d * p.d - 1}}{12} \approx ${fmt(3 * dieVar(p.d), 4)}$. The standard deviation grows only by $\sqrt3$, because independent dice partly cancel.`,
          takeaway: "Independent variances add.",
        },
        {
          id: "dievar-double",
          title: "One die, counted twice",
          teaser: "Same mean as two dice, different spread.",
          level: 1,
          prompt: (p) => T`Now roll one ${p.d}-sided die and double it. What is $\Var[2X]$?`,
          answer: { type: "number", value: (p) => 4 * dieVar(p.d), traps: [{ value: (p) => 2 * dieVar(p.d), say: "That's two independent dice. Scaling by 2 multiplies the variance by 4." }] },
          hints: [T`$\Var[aX] = a^2\Var[X]$.`],
          solution: (p) => T`$\Var[2X] = 4\Var[X] \approx ${fmt(4 * dieVar(p.d), 4)}$, twice the variance of two independent dice. $2X = X + X$ has $\Cov[X, X] = \Var[X]$, so nothing cancels.`,
          takeaway: T`$\Var[aX] = a^2\Var[X]$. Copies add up fully, independent pieces partly cancel.`,
        },
      ],
    },

    {
      id: "sumdiff",
      title: "Sums and differences",
      level: 1,
      gen: (r) => ({ c: r.pick([-2, 3, 6]) }),
      prompt: (p) => T`$\Var[X] = 4$, $\Var[Y] = 9$ and $\Cov[X, Y] = ${p.c}$. What is $\Var[X + Y]$?`,
      answer: { type: "number", value: (p) => 13 + 2 * p.c, traps: [{ value: () => 13, say: T`That would be right if $X$ and $Y$ were uncorrelated. Add twice the covariance.` }] },
      hints: [T`$\Var[X + Y] = \Var[X] + \Var[Y] + 2\Cov[X, Y]$.`],
      solution: (p) => T`$4 + 9 + 2\cdot(${p.c}) = ${13 + 2 * p.c}$. ${p.c > 0 ? "Positive covariance means $X$ and $Y$ tend to move together, so their sum swings more." : "Negative covariance means they tend to move in opposite directions, so the sum is steadier."}`,
      takeaway: T`$\Var[X + Y] = \Var[X] + \Var[Y] + 2\Cov[X, Y]$.`,
      followups: [
        {
          id: "sumdiff-diff",
          title: "The difference",
          teaser: "Subtract instead.",
          level: 1,
          prompt: () => T`What is $\Var[X - Y]$?`,
          answer: { type: "number", value: (p) => 13 - 2 * p.c, traps: [{ value: () => -5, say: T`Variances never subtract. $\Var[-Y] = \Var[Y]$.` }] },
          hints: [T`$\Cov[X, -Y] = -\Cov[X, Y]$, and $\Var[-Y] = \Var[Y]$.`],
          solution: (p) => T`$\Var[X - Y] = 4 + 9 - 2\cdot(${p.c}) = ${13 - 2 * p.c}$. The variances still add, and only the covariance term changes sign.`,
          takeaway: T`$\Var[X - Y] = \Var[X] + \Var[Y] - 2\Cov[X, Y]$.`,
        },
        {
          id: "sumdiff-corr",
          title: "The correlation",
          teaser: "Put the covariance on a scale.",
          level: 1,
          prompt: () => T`What is $\Corr[X, Y]$?`,
          answer: { type: "number", value: (p) => p.c / 6, traps: [{ value: (p) => p.c / 36, say: "Divide by the standard deviations, 2 and 3, not the variances." }] },
          hints: [T`$\sigma_X = 2$ and $\sigma_Y = 3$.`],
          solution: (p) => T`$\frac{${p.c}}{2\cdot 3} = ${fmt(p.c / 6, 3)}$.${p.c === 6 ? " That's the largest possible value, so Y is an increasing linear function of X, here $Y = 1.5X + b$." : ""}`,
          takeaway: "Correlation is covariance divided by both standard deviations.",
        },
      ],
    },

    {
      id: "uncorr",
      title: "Zero covariance",
      level: 1,
      prompt: () => T`$X$ is uniform on $\{-1, 0, 1\}$ and $Y = X^2$. What is $\Cov[X, Y]$?`,
      answer: { type: "number", abs: 1e-9, value: () => 0 },
      hints: [T`$\Cov[X, Y] = \E[XY] - \E[X]\E[Y]$, and $XY = X^3$.`],
      solution: () => T`$\E[X] = 0$ and $\E[XY] = \E[X^3] = \tfrac{-1 + 0 + 1}{3} = 0$, so the covariance is $0$.`,
      takeaway: T`Symmetry can make the covariance vanish even when $Y$ is a function of $X$.`,
      followups: [
        {
          id: "uncorr-indep",
          title: "Are they independent?",
          teaser: "Zero covariance, but…",
          level: 1,
          prompt: () => T`Are $X$ and $Y = X^2$ independent?`,
          answer: {
            type: "choice",
            options: () => [T`No, knowing $X$ tells you $Y$ exactly`, "Yes, their covariance is 0", T`Yes, because $\E[XY] = \E[X]\E[Y]$`, T`Only if $X$ is Gaussian`],
            correct: () => 0,
            why: [null, "Zero covariance only rules out a linear relationship.", "That's the definition of uncorrelated, which is weaker than independent.", T`The question is about this $X$, and its distribution is given.`],
          },
          hints: [T`Compare $\Pr[Y = 0]$ with $\Pr[Y = 0 \mid X = 0]$.`],
          solution: () => T`No. $\Pr[Y = 0] = \tfrac13$, but $\Pr[Y = 0 \mid X = 0] = 1$. Uncorrelated means no linear trend, and here $Y$ rises on both sides of $0$, so the two halves cancel.`,
          takeaway: "Independent implies uncorrelated, not the other way round.",
        },
      ],
    },

    {
      id: "corrsum",
      title: "A die and the total",
      level: 2,
      gen: (r) => ({ k: r.pick([2, 4, 9]) }),
      prompt: (p) => T`Roll $${p.k}$ independent fair dice and let $S$ be their total. What is the correlation between the first die $X_1$ and $S$?`,
      answer: { type: "number", value: (p) => 1 / Math.sqrt(p.k), traps: [{ value: (p) => 1 / p.k, say: "Correlation divides by standard deviations, which bring in a square root." }] },
      hints: [T`$\Cov[X_1, S] = \Cov[X_1, X_1] + \sum_{j > 1}\Cov[X_1, X_j] = \Var[X_1]$.`, (p) => T`$\Var[S] = ${p.k}\Var[X_1]$, so $\sigma_S = \sqrt{${p.k}}\,\sigma_{X_1}$.`],
      solution: (p) => T`$\Corr[X_1, S] = \frac{\Var[X_1]}{\sigma_{X_1}\cdot\sqrt{${p.k}}\,\sigma_{X_1}} = \frac{1}{\sqrt{${p.k}}} \approx ${fmt(1 / Math.sqrt(p.k), 3)}$. One die is a smaller and smaller part of the total, but only like $1/\sqrt k$, not $1/k$.`,
      check: (p, r) => {
        let sx = 0, ss = 0, sxx = 0, sss = 0, sxs = 0;
        const M = 40000;
        for (let t = 0; t < M; t++) { let s = 0, x = 0; for (let i = 0; i < p.k; i++) { const d = 1 + Math.floor(r() * 6); s += d; if (!i) x = d; } sx += x; ss += s; sxx += x * x; sss += s * s; sxs += x * s; }
        const cov = sxs / M - (sx / M) * (ss / M);
        return { value: cov / Math.sqrt((sxx / M - (sx / M) ** 2) * (sss / M - (ss / M) ** 2)) };
      },
      takeaway: T`A part of $k$ equal independent pieces has correlation $1/\sqrt k$ with the whole.`,
      followups: [
        {
          id: "corrsum-overlap",
          title: "Overlapping sums",
          teaser: "Two totals that share a die.",
          level: 2,
          prompt: () => T`For three independent dice, what is $\Corr[X_1 + X_2,\ X_2 + X_3]$?`,
          answer: { type: "number", value: () => 0.5 },
          hints: [T`The only shared piece is $X_2$, so the covariance is $\Var[X_2]$.`, T`Each sum has variance $2\Var[X_2]$.`],
          solution: () => T`$\Cov = \Var[X_2]$ and each sum has variance $2\Var[X_2]$, so the correlation is $\frac{\Var[X_2]}{2\Var[X_2]} = \tfrac12$. In general, sums of independent equal pieces are correlated by the fraction of pieces they share, measured against each sum's size.`,
          takeaway: "Shared pieces create correlation in proportion to how much is shared.",
        },
      ],
    },

    {
      id: "cs",
      title: "How large can covariance be?",
      level: 1,
      gen: (r) => r.pick([{ vx: 4, vy: 25 }, { vx: 9, vy: 16 }, { vx: 1, vy: 36 }]),
      prompt: (p) => T`$\Var[X] = ${p.vx}$ and $\Var[Y] = ${p.vy}$. What is the largest possible value of $\Cov[X, Y]$?`,
      answer: { type: "number", value: (p) => Math.sqrt(p.vx * p.vy), traps: [{ value: (p) => p.vx * p.vy, say: "Cauchy–Schwarz bounds it by the product of standard deviations, not variances." }] },
      hints: [T`Correlation is at most $1$, so $\Cov[X, Y] \le \sigma_X\sigma_Y$.`],
      solution: (p) => T`$\Cov[X, Y] \le \sigma_X\sigma_Y = ${Math.sqrt(p.vx)}\cdot${Math.sqrt(p.vy)} = ${Math.sqrt(p.vx * p.vy)}$, by Cauchy–Schwarz. Equality holds when $Y = aX + b$ with $a > 0$, here $a = ${Math.sqrt(p.vy)}/${Math.sqrt(p.vx)}$.`,
      takeaway: T`$|\Cov[X, Y]| \le \sigma_X\sigma_Y$, which is Cauchy–Schwarz.`,
    },

    {
      id: "mgf",
      title: "Moments from a generating function",
      level: 2,
      gen: (r) => ({ k: r.pick([2, 3, 4]) }),
      prompt: (p) => T`$X$ has moment generating function (MGF) $M(t) = \E[e^{tX}] = \frac{1}{1 - t}$ for $t < 1$. What is $\E[X^{${p.k}}]$?`,
      answer: { type: "number", int: true, value: (p) => FACT[p.k], traps: [{ value: () => 1, say: T`That's $\E[X]$. Read off a higher coefficient.` }] },
      hints: [T`Expand $\frac1{1-t} = 1 + t + t^2 + \cdots$ and compare with $\sum_k \frac{t^k}{k!}\E[X^k]$.`],
      solution: (p) => T`The coefficient of $t^{${p.k}}$ is $1$, and it equals $\E[X^{${p.k}}]/${p.k}!$, so $\E[X^{${p.k}}] = ${p.k}! = ${FACT[p.k]}$. This is the exponential distribution with mean $1$, whose $k$-th moment is $k!$.`,
      takeaway: T`The $k$-th moment is $k!$ times the coefficient of $t^k$ in the MGF.`,
      followups: [
        {
          id: "mgf-sum",
          title: "Multiplying generating functions",
          teaser: T`What has MGF $1/(1 - t)^2$?`,
          level: 2,
          prompt: () => T`Which random variable has moment generating function $\frac{1}{(1 - t)^2}$?`,
          answer: {
            type: "choice",
            options: () => [T`The sum of two independent copies of $X$`, T`$2X$`, T`$X^2$`, T`$X$ conditioned on $X > 1$`],
            correct: () => 0,
            why: [null, T`$M_{2X}(t) = M_X(2t) = \frac{1}{1 - 2t}$.`, "Squaring doesn't act on the MGF in such a simple way.", T`By memorylessness that's $1 + X$, with MGF $\frac{e^t}{1 - t}$.`],
          },
          hints: [T`For independent $X$ and $Y$, $\E[e^{t(X+Y)}] = \E[e^{tX}]\E[e^{tY}]$.`],
          solution: () => T`The sum of two independent copies, since independence turns $\E[e^{t(X_1 + X_2)}]$ into the product $M(t)^2$. That's why MGFs suit sums of independent variables, and it's the first step of every Chernoff bound.`,
          takeaway: "Independent sums multiply MGFs.",
        },
      ],
    },
    {
      id: "recordvar",
      title: "How variable is the number of records?",
      level: 3,
      gen: (r) => ({ n: r.pick([10, 100]) }),
      prompt: (p) => T`You see $${p.n}$ distinct values in uniformly random order, and the $k$-th one is a record if it beats all the earlier ones. What is the variance of the number of records?`,
      answer: {
        type: "number",
        value: (p) => { let v = 0; for (let k = 1; k <= p.n; k++) v += (1 / k) * (1 - 1 / k); return v; },
        traps: [{ value: (p) => { let h = 0; for (let k = 1; k <= p.n; k++) h += 1 / k; return h; }, say: "That's the expected number of records, not the variance." }],
      },
      hints: [
        T`The $k$-th value is a record with probability $\frac1k$.`,
        T`The record indicators are independent. Whether the $k$-th value is a record depends only on where it ranks among the first $k$, which is independent of how the first $k - 1$ are ordered among themselves.`,
      ],
      solution: (p) => { let h = 0, h2 = 0; for (let k = 1; k <= p.n; k++) { h += 1 / k; h2 += 1 / (k * k); } return T`With independent indicators, $\Var = \sum_{k=1}^{${p.n}}\frac1k\big(1 - \frac1k\big) = H_{${p.n}} - \sum_k\frac1{k^2} \approx ${(+h.toFixed(3))} - ${(+h2.toFixed(3))} = ${(+(h - h2).toFixed(3))}$. For large $n$ it is about $\ln n - 1.07$, so the count of records concentrates around $\ln n$ with fluctuations of order $\sqrt{\ln n}$.`; },
      takeaway: "Record indicators are independent, so their variances simply add.",
      check: (p, r) => {
        let s = 0, s2 = 0;
        const m = 20000;
        for (let t = 0; t < m; t++) {
          let best = -1, c = 0;
          for (let k = 0; k < p.n; k++) { const x = r(); if (x > best) { best = x; c++; } }
          s += c; s2 += c * c;
        }
        return { value: s2 / m - (s / m) ** 2, tol: 0.06 };
      },
    },

    {
      id: "popoviciu",
      title: "How large can a variance be?",
      level: 1,
      gen: (r) => r.pick([{ a: 0, b: 10 }, { a: 2, b: 8 }, { a: -3, b: 3 }]),
      prompt: (p) => T`A random variable always lies in $[${p.a}, ${p.b}]$. What is the largest its variance can be?`,
      answer: {
        type: "number",
        value: (p) => (p.b - p.a) ** 2 / 4,
        traps: [
          { value: (p) => (p.b - p.a) ** 2 / 12, say: "That's the uniform distribution, which isn't the extreme case. Moving mass out to the endpoints raises the variance." },
          { value: (p) => (p.b - p.a) ** 2, say: "A value is at most half the range from the midpoint, so its squared distance is at most a quarter of the squared range." },
        ],
      },
      hints: [
        T`The variance is the smallest value of $\E\big[(X - c)^2\big]$ over all $c$, so any choice of $c$ gives an upper bound.`,
        T`Try $c$ at the midpoint of the interval. How far can $X$ be from it?`,
      ],
      solution: (p) => T`With $c$ at the midpoint, $(X - c)^2 \le \big(\frac{b - a}{2}\big)^2$ always, so $\Var[X] \le \frac{(b - a)^2}{4} = ${(p.b - p.a) ** 2 / 4}$. A variable equal to $${p.a}$ or $${p.b}$ with probability $\tfrac12$ each reaches it. This is Popoviciu's inequality, and it's where the constant in Hoeffding's inequality comes from.`,
      takeaway: T`Popoviciu's inequality says $\Var[X] \le \frac{(b - a)^2}{4}$ for $X \in [a, b]$, with equality at a fair choice of endpoints.`,
      check: (p, r) => {
        let best = 0;
        for (let t = 0; t < 4000; t++) {
          const w = [r(), r(), r()], s = w[0] + w[1] + w[2], x = [p.a, p.a + r() * (p.b - p.a), p.b];
          const m = (w[0] * x[0] + w[1] * x[1] + w[2] * x[2]) / s, v = (w[0] * x[0] ** 2 + w[1] * x[1] ** 2 + w[2] * x[2] ** 2) / s - m * m;
          best = Math.max(best, v);
        }
        return { value: Math.max(best, (p.b - p.a) ** 2 / 4), tol: 1e-9 };
      },
      followups: [
        {
          id: "bhatiadavis",
          title: "When you also know the mean",
          teaser: "A sharper bound from one more number.",
          level: 2,
          gen: (r, parent) => ({ ...parent, mu: parent.a + (parent.b - parent.a) / 5 }),
          prompt: (p) => T`The variable still lies in $[${p.a}, ${p.b}]$, and now you also know that its mean is $${p.mu}$. What is the largest its variance can be?`,
          answer: { type: "number", value: (p) => (p.b - p.mu) * (p.mu - p.a), traps: [{ value: (p) => (p.b - p.a) ** 2 / 4, say: "That's the bound without the mean. An off-centre mean can't have equal mass at both endpoints, so the variance must be smaller." }] },
          hints: [
            T`Since $X$ lies in the interval, $(b - X)(X - a) \ge 0$ always. Take expectations.`,
            T`That gives $\E[X^2] \le (a + b)\mu - ab$. Subtract $\mu^2$.`,
          ],
          solution: (p) => T`Expanding $\E[(b - X)(X - a)] \ge 0$ gives $\Var[X] \le (b - \mu)(\mu - a) = ${(p.b - p.mu) * (p.mu - p.a)}$. The variable that takes only the two endpoint values, with the right probabilities for this mean, reaches it. This is the Bhatia–Davis inequality. AM–GM on the two factors, whose sum is $b - a$, recovers Popoviciu's bound, and a Bernoulli's $p(1 - p)$ is the case $[0, 1]$.`,
          takeaway: T`Knowing the mean sharpens the bound to $\Var[X] \le (b - \mu)(\mu - a)$.`,
        },
      ],
    },
  ],
};
