import { lgamma, rng as makeRng } from "../num.js?v=4e31681f51bf";
import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { curves, pairedBars } from "../viz/pics.js?v=4e31681f51bf";
import { controls, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;

const ballVol = (d) => Math.exp((d / 2) * Math.log(Math.PI) - lgamma(d / 2 + 1));
const jlK = (n, e) => (4 * Math.log(n)) / (e * e / 2 - (e * e * e) / 3);
// standard deviation of ||g|| for g ~ N(0, I_d): Var = d - (sqrt2 Gamma((d+1)/2)/Gamma(d/2))^2
// (for large d the difference of lgammas loses precision; use Var = 1/2 - 1/(8d) + O(1/d^2) there)
const normSD = (d) => {
  if (d > 2000) return Math.sqrt(0.5 - 1 / (8 * d));
  const m = Math.SQRT2 * Math.exp(lgamma((d + 1) / 2) - lgamma(d / 2));
  return Math.sqrt(Math.max(0, d - m * m));
};

export default {
  id: "highdim",
  name: "High-dimensional geometry",
  short: "High dimensions",
  area: "geom",
  blurb: T`Volume lives near the surface, random vectors are nearly orthogonal, and $n$ points fit in $O(\log n)$ dimensions.`,
  seeAlso: ["compgeom", "chernoff", "distributions", "spectral"],
  learn: {
    intro: T`Pictures drawn in two or three dimensions mislead badly in dimension $d = 1000$. Almost all of a ball's volume is in a thin shell at its surface, and also in a thin slab around any equator. Two random directions are almost exactly perpendicular. A Gaussian vector has length $\sqrt d$ give or take a constant, so a cloud of Gaussian points looks like a thin spherical shell in which every pair is at nearly the same distance.

    These are all instances of **concentration of measure**. A function of many independent coordinates that doesn't depend much on any one of them is nearly constant. The length of a Gaussian vector is the standard example. A sum of $d$ independent squared coordinates concentrates the way a Chernoff bound says. The payoff for algorithms is the Johnson–Lindenstrauss lemma. Any $n$ points can be mapped into $O(\log n/\eps^2)$ dimensions by a random linear map, with all pairwise distances preserved to within $1 \pm \eps$.`,
    facts: [
      { name: "Volume of the unit ball", tex: T`$$V_d = \frac{\pi^{d/2}}{\Gamma(d/2 + 1)} \to 0, \qquad \frac{\operatorname{vol}\{x : 1-\eps \le \|x\| \le 1\}}{V_d} = 1 - (1-\eps)^d \ge 1 - e^{-\eps d}$$`, when: T`Here $\Gamma$ is the gamma function, with $\Gamma(k + 1) = k!$. $V_d$ peaks at $d = 5$ and then decays super-exponentially.` },
      { name: "Gaussian vectors", tex: T`$$g \sim N(0, I_d) \implies \E\big[\|g\|^2\big] = d, \qquad \|g\| = \sqrt d \pm O(1)$$`, when: T`$N(0, I_d)$ is the standard Gaussian in $\R^d$, with independent $N(0, 1)$ coordinates. $\|g\|^2$ has the chi-squared distribution $\chi^2_d$, a sum of $d$ independent squared standard normals, so it concentrates. $\Pr\big[|\|g\|^2 - d| \ge \eps d\big] \le 2e^{-\eps^2 d/8}$ for $\eps \le 1$.` },
      { name: "Near-orthogonality", tex: T`$$u, v \text{ uniform on } S^{d-1} \implies \E\big[\langle u,v\rangle\big] = 0,\ \ \Var\big[\langle u,v\rangle\big] = \frac1d, \qquad \Pr\big[|\langle u, v\rangle| \ge \eps\big] \le 2e^{-d\eps^2/2}$$`, when: T`Here $S^{d-1}$ is the unit sphere in $\R^d$. So you can fit $e^{\Omega(\eps^2 d)}$ unit vectors with all pairwise $|\langle u,v\rangle| \le \eps$.` },
      { name: "Johnson–Lindenstrauss", tex: T`$$k \ge \frac{4\ln n}{\eps^2/2 - \eps^3/3} \implies \exists\, f : \R^d \to \R^k \text{ with } (1-\eps)\|x-y\|^2 \le \|f(x)-f(y)\|^2 \le (1+\eps)\|x-y\|^2$$`, when: T`For all pairs among $n$ points. A random Gaussian matrix scaled by $1/\sqrt k$ works with high probability (these are the Dasgupta–Gupta constants), and $k$ does not depend on $d$.` },
    ],
    sections: [
      {
        title: "Worked example, a cloud of random points",
        body: T`Draw $1000$ independent Gaussian points in $d = 10{,}000$ dimensions.

        <ul>
          <li>Each point has length $\sqrt d = 100$, give or take $0.7$.</li>
          <li>Each pair is at distance $\sqrt{2d} \approx 141.4$, give or take about $1$.</li>
          <li>Each pair of directions is at $90°$, give or take $\frac{180°}{\pi\sqrt d} \approx 0.57°$. Over all half-million pairs, the worst is still within about $3°$ of perpendicular.</li>
        </ul>

        So the nearest and the farthest neighbour of a point are at nearly the same distance, within about $5\%$ of each other. "Find the nearest point" is nearly meaningless for random data in high dimension, and it only makes sense when the data has low-dimensional structure. JL says $1000$ points need only about $\frac{4\ln 1000}{0.005 - 0.0003} \approx 5900$ dimensions to keep all distances within $10\%$, whatever $d$ was.`,
      },
      {
        title: "Low-dimensional intuitions that fail",
        body: T`<ul>
          <li><b>"Most of a ball is near its centre."</b> In dimension $d$, the ball of half the radius holds a $2^{-d}$ fraction of the volume.</li>
          <li><b>"A random point of a cube is near the centre."</b> Its distance from the centre concentrates around $\sqrt{d/3}$, and almost all the volume is out towards the corners.</li>
          <li><b>"Only $d$ directions can be perpendicular."</b> Exactly perpendicular, yes. Nearly perpendicular, exponentially many.</li>
          <li><b>"Random vectors point every which way relative to each other."</b> They are all nearly orthogonal.</li>
        </ul>`,
      },
      {
        title: T`Where the volume of a ball goes`,
        body: T`In $d$ dimensions, scaling a body by a factor $r$ scales its volume by $r^d$. So the fraction of a unit ball within radius $1 - \epsilon$ is $(1 - \epsilon)^d \le e^{-\epsilon d}$. With $d = 1000$ and $\epsilon = 0.01$ that's about $e^{-10}$, so nearly all the volume sits in a thin shell at the surface. There are simply far more ways to be near the surface than near the centre.

        The same thing happens to a Gaussian. A point $x \sim N(0, I_d)$ has $\E\big[\|x\|^2\big] = d$, and $\|x\|^2$ is a sum of $d$ independent terms with total variance $2d$. So $\|x\|^2 = d \pm O(\sqrt d)$, which means $\|x\| = \sqrt d \pm O(1)$. The density is highest at the origin, yet almost no points are near it, because there's so little volume at small radius. A high-dimensional Gaussian is a thin shell of radius $\sqrt d$, and it doesn't look like a ball at all.`,
      },
      {
        title: T`Why a random projection keeps distances`,
        body: T`Take a fixed vector $x$ and project it onto $k$ random directions, by setting $y_i = g_i^\top x$ with each $g_i \sim N(0, I_d)$. Each $y_i$ is $N(0, \|x\|^2)$, so $\frac1k\sum_iy_i^2$ has mean $\|x\|^2$.

        That average is built from $k$ independent squared Gaussians, so a Chernoff-type bound says its multiplicative error exceeds $\epsilon$ with probability at most $2e^{-\Omega(\epsilon^2k)}$. Now apply this to all $\binom n2$ difference vectors of $n$ points. A union bound asks for $\binom n2\cdot2e^{-\Omega(\epsilon^2k)} < 1$, so $k = O\big(\frac{\log n}{\epsilon^2}\big)$ is enough.

        That's the Johnson–Lindenstrauss lemma. The target dimension doesn't depend on $d$ at all, only on the number of points, and the map doesn't even look at the data.`,
      },
      {
        title: "Why random directions are orthogonal",
        body: T`Fix $u$ (by symmetry) and take $v = g/\|g\|$ for a Gaussian $g$. Then $\langle u, v\rangle = g_1/\|g\|$. The numerator is $N(0,1)$ and the denominator is about $\sqrt d$, so the inner product is about $N(0, 1/d)$. Its size is $1/\sqrt d$, which is an angle within about $\frac{180°}{\pi\sqrt d}$ of $90°$.

        The same calculation is the heart of JL. For a fixed vector $x$ and a random Gaussian $k \times d$ matrix $A$, $\|Ax\|^2/\|x\|^2$ is $\chi^2_k$, concentrated within $1 \pm \eps$ except with probability $e^{-\Theta(\eps^2 k)}$. A union bound over the $\binom n2$ difference vectors needs $e^{-\Theta(\eps^2 k)} \ll n^{-2}$, so $k = \Theta(\log n/\eps^2)$.`,
      },
    ],
    playground: {
      title: "Random vectors as the dimension grows",
      caption: T`On the left, angles between 2,000 pairs of independent random Gaussian vectors. On the right, the lengths $\|g\|/\sqrt d$. As $d$ grows both histograms collapse, so that every angle is near $90°$ and every length is near $\sqrt d$.`,
      mount(el) {
        const r = makeRng();
        let d = 3;
        controls(el, [{ id: "d", type: "range", label: "dimension d", min: 2, max: 2000, log: true, int: true, value: d, fmt: (v) => fmt(v) }], (v) => { d = v.d; draw(); });
        const row = div(el, "viz-row");
        const L = div(row, ""), R = div(row, "");
        div(L, "viz-caption", "Angle between two random vectors");
        div(R, "viz-caption", "Length ‖g‖ / √d");
        const c1 = chart(L, { height: 220, x: { min: 0, max: 180 }, y: { min: 0, max: 1 }, series: [] });
        const c2 = chart(R, { height: 220, x: { min: 0, max: 2 }, y: { min: 0, max: 1 }, series: [] });
        function draw() {
          const ang = new Array(36).fill(0), len = new Array(40).fill(0);
          const M = 2000;
          for (let t = 0; t < M; t++) {
            let uu = 0, vv = 0, uv = 0;
            for (let i = 0; i < d; i++) { const a = r.normal(), b = r.normal(); uu += a * a; vv += b * b; uv += a * b; }
            const th = (Math.acos(Math.max(-1, Math.min(1, uv / Math.sqrt(uu * vv)))) * 180) / Math.PI;
            ang[Math.min(35, Math.floor(th / 5))]++;
            len[Math.min(39, Math.floor((Math.sqrt(uu / d) / 2) * 40))]++;
          }
          c1.update({
            x: { min: 0, max: 180, label: "degrees", name: "angle", ticks: [0, 45, 90, 135, 180] },
            y: { min: 0, max: Math.max(...ang) / M * 1.1, label: "fraction" },
            series: [{ label: "pairs", color: "var(--s1)", type: "bars", step: 5, data: ang.map((c, i) => [i * 5 + 2.5, c / M]) }],
          });
          c2.update({
            x: { min: 0, max: 2, label: "‖g‖ / √d", name: "length" },
            y: { min: 0, max: Math.max(...len) / M * 1.1, label: "fraction" },
            series: [{ label: "vectors", color: "var(--s3)", type: "bars", step: 0.05, data: len.map((c, i) => [i * 0.05 + 0.025, c / M]) }],
          });
        }
        draw();
      },
    },
    thumbs: [
      T`In high dimension, "random" means "generic". A random vector is nearly orthogonal to any fixed vector, and to any fixed low-dimensional subspace.`,
      T`Typical sizes are worth memorizing. A coordinate of a random unit vector is about $\pm 1/\sqrt d$, an inner product of two is about $\pm 1/\sqrt d$, and the length of a Gaussian vector is $\sqrt d \pm 0.7$.`,
      T`The number of almost-orthogonal directions is exponential in $d$, which is why so much fits into so few dimensions in JL, sketching and embeddings.`,
      T`Volume arguments in high dimension are dominated by boundaries, because $(1 - \eps)^d$ is tiny once $\eps \gg 1/d$.`,
    ],
    uses: [
      T`<b>Dimension reduction.</b> JL for nearest neighbour search, clustering, and fast least squares (sketch-and-solve).`,
      T`<b>Lower bounds.</b> Packing arguments with $e^{\Omega(d)}$ nearly orthogonal vectors in coding theory, compressed sensing and communication complexity.`,
      T`<b>Learning theory.</b> Margins and random projections, and the curse of dimensionality for nonparametric methods.`,
      T`<b>Approximation algorithms.</b> Goemans and Williamson's random hyperplane rounding of SDP vectors.`,
    ],
    refs: [
      { title: "Foundations of Data Science", by: "Avrim Blum, John Hopcroft and Ravi Kannan", year: 2020, url: "https://www.cs.cornell.edu/jeh/book.pdf", note: T`Chapter 2 is a gentle tour of high-dimensional space, including the shell, the equator and random projection.` },
      { title: "High-Dimensional Probability", by: "Roman Vershynin", year: 2018, url: "https://www.math.uci.edu/~rvershyn/papers/HDP-book/HDP-book.pdf", note: T`Chapter 3 covers random vectors in high dimension, and section 5.3 proves the Johnson–Lindenstrauss lemma.` },
      { title: "An Elementary Introduction to Modern Convex Geometry", by: "Keith Ball", year: 1997, url: "https://library.slmath.org/books/Book31/files/ball.pdf", note: T`Short lecture notes on volumes, sections and concentration on the sphere, with pictures.` },
    ],
  },

  problems: [
    {
      id: "peel",
      title: "How much of an orange is peel?",
      level: 1,
      gen: (r) => ({ d: r.pick([10, 100, 1000]), eps: r.pick([0.01, 0.05]) }),
      prompt: (p) => T`In dimension $d = ${p.d}$, what fraction of the volume of the unit ball lies within distance $${p.eps}$ of its surface?`,
      answer: { type: "number", approx: true, tol: 0.002, value: (p) => 1 - Math.pow(1 - p.eps, p.d) },
      hints: [
        T`Volume scales like the $d$-th power of the radius. The ball of radius $1 - \eps$ has $(1-\eps)^d$ times the volume of the unit ball.`,
        (p) => T`So the shell holds the rest, $1 - (1 - ${p.eps})^{${p.d}}$. You can use $(1 - \eps)^d \approx e^{-\eps d}$.`,
      ],
      solution: (p) => T`Volume scales like the $d$-th power of the radius, so the inner ball of radius $${1 - p.eps}$ holds a fraction $${1 - p.eps}^{${p.d}} = ${N(Math.pow(1 - p.eps, p.d), 4)}$, and the shell holds $${N(1 - Math.pow(1 - p.eps, p.d), 4)}$. ${p.d >= 100 ? "Essentially all of the ball is peel." : "Even in 10 dimensions a thin shell holds a noticeable share."} Once $\eps d \gg 1$ the shell is everything, since $1 - (1-\eps)^d \ge 1 - e^{-\eps d}$.`,
      visual: (el, p) => curves(el, {
        x: { min: 1, max: 3000, log: true, label: "dimension d" },
        y: { min: 0, max: 1.02, label: `fraction of the ball within ${p.eps} of the surface` },
        fns: [{ label: "1 − (1 − ε)^d", color: "var(--s1)", f: (d) => 1 - Math.pow(1 - p.eps, d) }],
        marks: [{ type: "point", x: p.d, y: 1 - Math.pow(1 - p.eps, p.d), color: "var(--s2)" }],
      }),
      takeaway: T`Volume concentrates within $O(1/d)$ of the surface.`,
      followups: [
        {
          id: "ball-cube",
          title: "Ball inside the cube",
          teaser: "How much of the cube does its inscribed ball fill?",
          level: 2,
          gen: (r) => ({ d: r.pick([10, 20]) }),
          prompt: (p) => T`What fraction of the cube $[-1, 1]^{${p.d}}$ is occupied by the unit ball inside it? In 2D it's $\pi/4 \approx 79\%$, and in 3D about $52\%$.`,
          answer: {
            type: "choice",
            options: (p) => (p.d === 10 ? ["about 40%", "about 10%", "about 0.25%", T`about $10^{-8}$`] : ["about 10%", "about 1%", T`about $10^{-4}$`, T`about $2\times 10^{-8}$`]),
            correct: (p) => (p.d === 10 ? 2 : 3),
            why: [T`Much smaller. $V_d = \pi^{d/2}/(d/2)!$ while the cube's volume is $2^d$.`, T`Still too big. Compare $\pi^{d/2}/(d/2)!$ with $2^d$.`, null, null],
          },
          hints: [
            (p) => T`The ball has volume $V_{${p.d}} = \pi^{${p.d / 2}}/${p.d / 2}!$, and the cube has volume $2^{${p.d}}$.`,
            (p) => (p.d === 10 ? T`$\pi^5 \approx 306$, $5! = 120$ and $2^{10} = 1024$.` : T`$\pi^{10} \approx 9.4\times 10^4$, $10! \approx 3.6\times 10^6$ and $2^{20} \approx 10^6$.`),
          ],
          solution: (p) => T`$V_{${p.d}} = \pi^{${p.d / 2}}/${p.d / 2}! \approx ${N(ballVol(p.d), 4)}$, and the cube has volume $2^{${p.d}} = ${N(2 ** p.d)}$, so the ball fills $${N(ballVol(p.d) / 2 ** p.d, 3)}$ of it. In 2D it's $\pi/4 \approx 79\%$, and in 3D $52\%$. In high dimension nearly all of the cube's volume is out in the corners, at distance up to $\sqrt d$ from the centre.`,
          takeaway: "Cubes are mostly corners.",
        },
        {
          id: "center-ball",
          title: "The ball that pokes out of its box",
          teaser: "A classic, with a ball that escapes the box built around it.",
          level: 2,
          prompt: () => T`In the cube $[-1,1]^d$, place $2^d$ balls of radius $\tfrac12$, one in each orthant, centred at $(\pm\tfrac12, \dots, \pm\tfrac12)$. Each touches its neighbours and the cube's faces. Now put a ball at the origin just touching all of them. What is the smallest $d$ for which this central ball sticks out of the cube?`,
          answer: { type: "number", int: true, value: () => 10 },
          hints: [
            T`The distance from the origin to a corner ball's centre is $\sqrt{d \cdot (1/2)^2} = \sqrt{d}/2$.`,
            T`So the central ball has radius $\sqrt d/2 - 1/2$. It sticks out once that exceeds $1$, the cube's half-width.`,
          ],
          solution: () => T`The central ball's radius is $\frac{\sqrt d}{2} - \frac12$. It reaches the cube's faces when this equals $1$, that is at $\sqrt d = 3$ or $d = 9$, and it pokes out for $d \ge 10$. In 2D the central circle has radius $0.21$. In dimension $100$ it has radius $4.5$, four and a half times the cube's half-width, even though it is "surrounded" by the corner balls. The corner balls hug the corners, and the corners are far away.`,
          visual: (el) => curves(el, {
            x: { min: 1, max: 30, int: true, label: "dimension d" },
            y: { min: 0, max: 2.5, label: "radius" },
            fns: [{ label: "central ball radius √d/2 − 1/2", color: "var(--s1)", f: (d) => Math.sqrt(d) / 2 - 0.5 }],
            marks: [{ type: "hline", y: 1, label: "the cube's half-width", color: "var(--s2)" }, { type: "vline", x: 9, label: "d = 9", color: "var(--ink-3)", width: 1 }],
          }),
          takeaway: T`Distances to corners grow like $\sqrt d$, and low-dimensional pictures badly underestimate them.`,
        },
      ],
    },

    {
      id: "gaussnorm",
      title: "How long is a Gaussian vector?",
      level: 1,
      gen: (r) => ({ d: r.pick([100, 1e4, 1e6]) }),
      prompt: (p) => T`Let $g \sim N(0, I_d)$ with $d = ${N(p.d)}$. Its length $\|g\|$ is close to $\sqrt d = ${N(Math.sqrt(p.d))}$. What is the standard deviation of $\|g\|$?`,
      answer: {
        type: "number", approx: true, tol: 0.01, value: (p) => normSD(p.d),
        traps: [{ value: (p) => Math.sqrt(2 * p.d), say: T`That's the standard deviation of $\|g\|^2$. You want $\|g\|$ itself.` }, { value: () => 1, say: "Close, but compute it with the delta method applied to the square root." }],
      },
      hints: [
        T`$\|g\|^2$ is a sum of $d$ independent $\chi^2_1$ terms, each with variance $2$, so $\Var[\|g\|^2] = 2d$.`,
        T`Use the delta method. If $Y = \|g\|^2 \approx d$, then $\sqrt Y \approx \sqrt d + \frac{Y - d}{2\sqrt d}$, so the standard deviation gets divided by $2\sqrt d$.`,
      ],
      solution: (p) => T`$\|g\|^2$ has mean $d$ and variance $2d$. By the delta method, $\|g\| \approx \sqrt d + \frac{\|g\|^2 - d}{2\sqrt d}$, whose standard deviation is $\frac{\sqrt{2d}}{2\sqrt d} = \frac{1}{\sqrt 2} \approx 0.707$. The exact value is $${N(normSD(p.d), 5)}$.

      The length's spread doesn't grow with $d$ at all. A Gaussian vector in a million dimensions has length $1000 \pm 0.7$, so Gaussian space is a thin shell.`,
      check: (p, r) => {
        const d = Math.min(p.d, 400);
        const xs = [];
        for (let t = 0; t < 4000; t++) { let s = 0; for (let i = 0; i < d; i++) { const a = r.normal(); s += a * a; } xs.push(Math.sqrt(s)); }
        const m = xs.reduce((a, b) => a + b, 0) / xs.length;
        return { value: Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length), tol: 0.05 };
      },
      visual: (el, p) => {
        const r = makeRng(3), d = Math.min(p.d, 2000), M = 3000, bins = new Array(40).fill(0);
        for (let t = 0; t < M; t++) {
          let s = 0;
          for (let i = 0; i < d; i++) { const a = r.normal(); s += a * a; }
          const b = Math.floor((Math.sqrt(s) - Math.sqrt(d) + 4) / 0.2);
          if (b >= 0 && b < 40) bins[b]++;
        }
        chart(el, {
          height: 210,
          x: { min: -4, max: 4, label: `‖g‖ − √d, simulated with d = ${fmt(d)}`, name: "‖g‖ − √d" },
          y: { min: 0, max: (Math.max(...bins) / M) * 1.15, label: "fraction" },
          series: [{ label: "simulated", color: "var(--s1)", type: "bars", step: 0.2, data: bins.map((c, i) => [-4 + 0.2 * i + 0.1, c / M]) }],
        });
      },
      takeaway: T`$\|g\| = \sqrt d \pm 0.71$ in any dimension.`,
      followups: [
        {
          id: "gauss-dist",
          title: "Distances between random points",
          teaser: "And the distance between two such vectors?",
          level: 1,
          prompt: () => T`For two independent $g, h \sim N(0, I_d)$ with $d$ large, what does the ratio $\|g - h\|/\|g\|$ concentrate around?`,
          answer: { type: "number", approx: true, tol: 0.005, value: () => Math.SQRT2 },
          hints: [
            T`$g - h$ is Gaussian with covariance $2I_d$.`,
            T`So $\|g - h\| \approx \sqrt{2d}$, while $\|g\| \approx \sqrt d$.`,
          ],
          solution: () => T`$g - h \sim N(0, 2I_d)$, so $\|g - h\| \approx \sqrt{2d}$ while $\|g\| \approx \sqrt d$, and the ratio tends to $\sqrt 2 \approx 1.414$. Two random points on a thin shell of radius $\sqrt d$ are orthogonal as vectors, so they are at distance $\sqrt 2$ times the radius. Every pair in a random Gaussian cloud is at nearly the same distance, which is why nearest-neighbour search in high dimension is hard without structure.`,
          takeaway: "In a random high-dimensional cloud, all pairwise distances are nearly equal.",
        },
      ],
    },

    {
      id: "orthogonal",
      title: "Two random directions",
      level: 2,
      gen: (r) => ({ d: r.pick([100, 1e4, 1e6]) }),
      prompt: (p) => T`Take two independent uniformly random unit vectors in $\R^{${N(p.d)}}$. The angle between them is close to $90°$. What is its standard deviation, in degrees? Use $\langle u,v \rangle \approx N(0, 1/d)$.`,
      answer: { type: "number", approx: true, tol: 0.03, value: (p) => 180 / Math.PI / Math.sqrt(p.d) },
      hints: [
        (p) => T`The inner product has standard deviation $1/\sqrt d = ${N(1 / Math.sqrt(p.d), 3)}$.`,
        T`Near $90°$, $\arccos(x) \approx \frac\pi2 - x$, so the angle in degrees is about $90° - \frac{180}{\pi}\langle u,v\rangle$.`,
      ],
      solution: (p) => T`$\langle u,v\rangle$ has standard deviation $1/\sqrt d = ${N(1 / Math.sqrt(p.d), 3)}$, and $\arccos(x) \approx \frac\pi2 - x$, so the angle's standard deviation is $\frac{180}{\pi\sqrt d} \approx ${N(180 / Math.PI / Math.sqrt(p.d), 3)}°$. In $${N(p.d)}$ dimensions, two random directions are perpendicular to within ${p.d >= 1e4 ? "a fraction of a degree" : "a few degrees"}.`,
      check: (p, r) => {
        const d = Math.min(p.d, 400);
        const xs = [];
        for (let t = 0; t < 3000; t++) {
          let uu = 0, vv = 0, uv = 0;
          for (let i = 0; i < d; i++) { const a = r.normal(), b = r.normal(); uu += a * a; vv += b * b; uv += a * b; }
          xs.push((Math.acos(uv / Math.sqrt(uu * vv)) * 180) / Math.PI);
        }
        const m = xs.reduce((a, b) => a + b, 0) / xs.length;
        const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length);
        return { value: (sd * Math.sqrt(d)) / Math.sqrt(p.d), tol: 0.05 };
      },
      takeaway: T`Random unit vectors have $\langle u,v\rangle = \pm 1/\sqrt d$.`,
      followups: [
        {
          id: "many-orthogonal",
          title: "How many nearly perpendicular directions?",
          teaser: "How many directions can be pairwise almost perpendicular?",
          level: 2,
          prompt: () => T`In $\R^{10{,}000}$, you pick $N$ random unit vectors. Using $\Pr[|\langle u,v\rangle| \ge 0.1] \le 2e^{-d(0.1)^2/2}$ and a union bound over pairs, roughly how large can $N$ be while all pairs still have $|\langle u, v\rangle| < 0.1$ with good probability?`,
          answer: {
            type: "choice",
            options: () => ["About 10,000, the dimension", "About a million", "Tens of billions", T`About $10^{100}$`],
            correct: () => 2,
            why: [T`Exactly orthogonal vectors are limited to $d$, but nearly orthogonal ones are not.`, T`Do the union bound. You need $N^2 e^{-50} < 1$.`, null, T`Do the union bound. You need $N^2 e^{-50} < 1$.`],
          },
          hints: [
            T`There are about $N^2/2$ pairs, each bad with probability about $e^{-d\eps^2/2} = e^{-50}$. You need $N^2 e^{-50} \lesssim 1$.`,
            T`That gives $N \approx e^{25}$. Convert to a power of ten using $\ln 10 \approx 2.3$.`,
          ],
          solution: () => T`$N^2\cdot e^{-50} \lesssim 1$ gives $N \approx e^{25} \approx 7\times 10^{10}$. Only $10^4$ vectors can be exactly orthogonal, but tens of billions can be orthogonal to within $\cos^{-1}(0.1) \approx 84°$. This exponential packing is what makes JL, sparse recovery and many lower bounds work.`,
          takeaway: T`$e^{\Theta(\eps^2 d)}$ directions can be pairwise $\eps$-orthogonal.`,
        },
      ],
    },

    {
      id: "jl",
      title: "How many dimensions do you need?",
      level: 2,
      gen: (r) => ({ n: r.pick([1e4, 1e6, 1e9]), eps: r.pick([0.1, 0.2]) }),
      prompt: (p) => T`A random projection from $\R^d$ to $\R^k$, suitably scaled, distorts one given squared distance by more than a factor $1 \pm \eps$ with probability at most $2e^{-ck/2}$, where $c = \eps^2/2 - \eps^3/3$. You have $n = ${N(p.n)}$ points and want every pairwise squared distance kept within a factor $1 \pm ${p.eps}$. How large must $k$ be for a union bound to show that a random projection works with positive probability?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => jlK(p.n, p.eps), traps: [{ value: (p) => jlK(p.n, p.eps) / 2, say: T`There are about $n^2/2$ pairs, not $n$. The union bound is over pairs.` }] },
      hints: [
        T`There are $\binom n2$ pairs. The chance that some pair is distorted is at most $\binom n2 \cdot 2e^{-ck/2} < n^2e^{-ck/2}$.`,
        (p) => T`So $k \ge \frac{4\ln n}{c}$ is enough. Here $\ln n = ${N(Math.log(p.n), 4)}$ and $c = ${N(p.eps * p.eps / 2 - p.eps ** 3 / 3, 4)}$.`,
      ],
      solution: (p) => T`A union bound over the fewer than $n^2/2$ pairs needs $n^2e^{-ck/2} \le 1$, that is $k \ge \frac{4\ln n}{c} = \frac{4\cdot ${N(Math.log(p.n), 4)}}{${p.eps}^2/2 - ${p.eps}^3/3} = ${N(jlK(p.n, p.eps))}$. The pairs enter only through $\ln(n^2)$, which is why the dimension grows like $\log n$. For $${N(p.n)}$ points that's a big saving if they started in, say, a million dimensions, and none if they started in 100. JL is about the number of points, not the ambient dimension. The $1/\eps^2$ dependence is tight (Larsen and Nelson), so the bound is far from free for small $\eps$.`,
      takeaway: T`JL needs $k = O(\log n/\eps^2)$ dimensions, independent of $d$.`,
      followups: [
        {
          id: "jl-d",
          title: "Does the original dimension matter?",
          teaser: "What happens if the points started in a trillion dimensions?",
          level: 1,
          prompt: (p) => T`If the same $${N(p.n)}$ points had started in $\R^{10^{12}}$ instead, the required $k$ would`,
          answer: {
            type: "choice",
            options: () => ["be unchanged", T`grow like $\log d$`, T`grow like $\sqrt d$`, T`grow linearly in $d$`],
            correct: () => 0,
            why: [null, T`Look at the bound. $d$ doesn't appear in it.`, T`Look at the bound. $d$ doesn't appear in it.`, T`Look at the bound. $d$ doesn't appear in it.`],
          },
          hints: [
            T`Look at the bound. Which quantities does $k$ depend on?`,
            T`The proof only looks at the $\binom n2$ difference vectors, one direction each.`,
          ],
          solution: () => T`Unchanged. The proof only looks at the $\binom n2$ difference vectors. Each is a single direction, and a random projection preserves the length of any single vector with probability $1 - e^{-\Theta(\eps^2 k)}$, whatever $d$ is. The $n$ points span at most an $n$-dimensional subspace anyway.`,
          takeaway: "JL depends on the number of points, never on the ambient dimension.",
        },
      ],
    },
    {
      id: "ballvol",
      title: "The biggest unit ball",
      level: 2,
      prompt: () => T`The unit ball in $\R^d$ has volume $V_d = \frac{\pi^{d/2}}{\Gamma(d/2 + 1)}$, so $V_1 = 2$, $V_2 = \pi$ and $V_3 = \frac43\pi$. For which dimension $d$ is the volume largest?`,
      answer: {
        type: "number", int: true,
        value: () => { const V = [1, 2]; for (let d = 2; d <= 40; d++) V.push(((2 * Math.PI) / d) * V[d - 2]); let b = 1; for (let d = 1; d <= 40; d++) if (V[d] > V[b]) b = d; return b; },
        traps: [{ value: () => 6, say: T`$V_6 = \pi^3/6 \approx 5.17$ is just below $V_5 = 8\pi^2/15 \approx 5.26$.` }, { value: () => 3, say: "It keeps growing for a while after three dimensions." }],
      },
      hints: [T`Use $V_d = \frac{2\pi}{d}V_{d-2}$.`, T`The factor $\frac{2\pi}{d}$ is above $1$ while $d \le 6$, so the even and odd sequences grow up to $V_6$ and $V_5$. Compare those two.`],
      solution: () => T`$V_4 = \pi^2/2 \approx 4.93$, $V_5 = 8\pi^2/15 \approx 5.26$ and $V_6 = \pi^3/6 \approx 5.17$, so the peak is at $d = 5$. After that $V_d$ falls to $0$ faster than exponentially, because the unit cube's corners, at distance $\sqrt d/2$, run far outside the ball. The peak itself is an accident of the unit radius. For radius $r$ it moves to about $2\pi r^2$.`,
      takeaway: T`Unit-ball volume peaks at $d = 5$ and then vanishes superexponentially.`,
    },
    {
      id: "cubedist",
      title: "How far apart are two random points?",
      level: 3,
      prompt: () => T`Two independent uniform random points lie in the cube $[0, 1]^d$ with $d = 10^4$. Their distance is close to $\sqrt{d/6} \approx 40.8$. About what is its standard deviation?`,
      answer: {
        type: "number", approx: true, tol: 0.05,
        value: () => Math.sqrt(7 / 120),
        traps: [{ value: () => 1 / Math.sqrt(6), say: "That's the typical gap in one coordinate. The distance concentrates much more tightly than that." }, { value: () => 40.8 / 100, say: "Standard deviations don't simply scale with the mean here. Use the delta method." }],
      },
      hints: [
        T`The squared distance $S = \sum_i(x_i - y_i)^2$ is a sum of $d$ independent terms, each with mean $\frac16$ and variance $\E[(x - y)^4] - \frac1{36} = \frac{1}{15} - \frac1{36} = \frac{7}{180}$.`,
        T`The distance is $\sqrt S$, and a small change in $S$ changes $\sqrt S$ by about $\frac{1}{2\sqrt{\E[S]}}$ times as much.`,
      ],
      solution: () => T`$S$ has standard deviation $\sqrt{7d/180}$, so the distance has standard deviation about $\frac{\sqrt{7d/180}}{2\sqrt{d/6}} = \sqrt{\frac{7}{120}} \approx 0.24$, whatever $d$ is. In $10{,}000$ dimensions almost every pair of random points is $40.8 \pm 0.24$ apart, so the nearest and farthest neighbours are almost equally far, which is why exact nearest-neighbour search degrades in high dimension.`,
      takeaway: T`Distances between random points concentrate with constant spread, while the mean grows like $\sqrt d$.`,
      check: (p, r) => {
        const d = 10000, m = 2500;
        let s = 0, s2 = 0;
        for (let t = 0; t < m; t++) { let q = 0; for (let i = 0; i < d; i++) { const z = r() - r(); q += z * z; } const dist = Math.sqrt(q); s += dist; s2 += dist * dist; }
        return { value: Math.sqrt(s2 / m - (s / m) ** 2), tol: 0.08 };
      },
    },
  ],
};
