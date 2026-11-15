import { walsh, popcount } from "../num.js?v=4e31681f51bf";
import { fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;

// Functions on {-1,1}^n as arrays over bitmasks b (bit i set <=> x_{i+1} = -1, which means True).
const xOf = (b, i) => ((b >> i) & 1 ? -1 : 1);
const FAMILIES = {
  maj9: { label: "majority, 9 bits", n: 9, f: (b) => (popcount(b) >= 5 ? -1 : 1) },
  maj15: { label: "majority, 15 bits", n: 15, f: (b) => (popcount(b) >= 8 ? -1 : 1) },
  tribes: { label: "tribes, 5 tribes of 3", n: 15, f: (b) => { for (let t = 0; t < 5; t++) if (((b >> (3 * t)) & 7) === 7) return -1; return 1; } },
  address: { label: "address, 2 + 4 bits", n: 6, f: (b) => xOf(b, 2 + (b & 3)) },
  and9: { label: "AND of 9 bits", n: 9, f: (b) => (b === 511 ? -1 : 1) },
  parity9: { label: "parity of 9 bits", n: 9, f: (b) => (popcount(b) % 2 ? -1 : 1) },
  dict: { label: "dictator", n: 9, f: (b) => xOf(b, 0) },
  random: { label: "random, 12 bits", n: 12, f: null },
};

function levels(fam) {
  const N = 1 << fam.n;
  const vals = fam.f ? Array.from({ length: N }, (_, b) => fam.f(b)) : Array.from({ length: N }, () => (Math.random() < 0.5 ? 1 : -1));
  const fh = walsh(vals);
  const W = new Array(fam.n + 1).fill(0);
  fh.forEach((c, S) => { W[popcount(S)] += c * c; });
  return W;
}

const choose = (n, k) => { let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return c; };

export default {
  id: "hyper",
  name: "Noise, hypercontractivity & learning",
  short: "Noise & learning",
  area: "four",
  blurb: "The noise operator, the spectral sample, why low-degree functions are learnable, and the Bonami lemma behind the Kahn–Kalai–Linial theorem and Friedgut's junta theorem.",
  seeAlso: ["fourier", "smallbias", "chernoff"],
  learn: {
    intro: T`This topic picks up where Boolean Fourier analysis leaves off. For $f : \{-1,1\}^n \to \R$ and $-1 \le \rho \le 1$, let $y$ be a **$\rho$-correlated** copy of $x$, keeping each bit $x_i$ with probability $\tfrac{1+\rho}{2}$ and flipping it otherwise. The **noise operator** averages $f$ over that noise, and it acts on the Fourier expansion level by level,
    $$T_\rho f(x) = \E_y\big[f(y)\big] = \sum_S \rho^{|S|}\,\hat f(S)\,\chi_S(x).$$
    High-degree parts are damped by $\rho^{|S|}$, so noise smooths $f$. The **noise stability** $\Stab_\rho[f] = \E[f(x)f(y)] = \sum_S\rho^{|S|}\hat f(S)^2$ measures how well $f$ survives it. A dictator $f(x) = x_1$ has $\Stab_\rho = \rho$, and the parity of all $n$ bits has $\Stab_\rho = \rho^n$, which is tiny unless $\rho$ is close to $1$.

    It helps to think of the squared coefficients as a probability distribution. By Parseval, a Boolean $f$ has $\sum_S\hat f(S)^2 = 1$, so you can draw a random set $\boldsymbol S$ with probability $\hat f(S)^2$, the **spectral sample**. Then the total influence is $\mathbf I[f] = \E\big[|\boldsymbol S|\big]$, stability is $\E\big[\rho^{|\boldsymbol S|}\big]$, and Markov's inequality says little weight sits above level $k \gg \mathbf I[f]$. A function whose weight sits on low levels can be learned from random examples by estimating its low-degree coefficients.

    **Hypercontractivity** says noise does more than shrink $f$, it makes $f$ smoother in a strong sense. Its most usable form, the Bonami lemma, says low-degree polynomials of random bits can't be too spiky. That one inequality drives the KKL theorem, Friedgut's junta theorem and much of hardness of approximation.`,
    facts: [
      { name: "Noise stability", tex: T`$$\Stab_\rho[f] = \sum_S\rho^{|S|}\hat f(S)^2, \qquad \Pr\big[f(x) \ne f(y)\big] = \frac{1 - \Stab_\rho[f]}{2}$$`, when: T`For Boolean $f$ and $\rho$-correlated $x, y$. Flipping each bit with probability $\delta$ is $\rho = 1 - 2\delta$.` },
      { name: "Tail of the spectral sample", tex: T`$$\sum_{|S| \ge k}\hat f(S)^2 \le \frac{\mathbf I[f]}{k}$$`, when: "Markov's inequality on $|S|$ under the spectral sample. Small total influence means concentration on low degrees." },
      { name: "Decision trees", tex: T`$$\text{depth } d \implies \deg f \le d, \quad \hat f(S) \in 2^{1-d}\,\Z$$`, when: T`So a depth-$d$ tree has at most $4^{d-1}$ nonzero coefficients, since each nonzero one has $\hat f(S)^2 \ge 4^{1-d}$.` },
      { name: "Bonami lemma", tex: T`$$\deg f \le d \implies \E\big[f^4\big] \le 9^d\,\E\big[f^2\big]^2$$`, when: T`Here $\|f\|_p = \E\big[|f|^p\big]^{1/p}$. It's a consequence of the hypercontractive inequality $\|T_\rho f\|_4 \le \|f\|_2$ for $\rho \le 1/\sqrt3$, where $T_\rho$ is the noise operator. Low-degree functions behave like Gaussians.` },
      { name: "KKL and Friedgut", tex: T`$$\max_i\Inf_i[f] \ge c\,\Var[f]\,\frac{\log n}{n}, \qquad f \approx_\eps \text{a } 2^{O(\mathbf I[f]/\eps)}\text{-junta}$$`, when: T`The Kahn–Kalai–Linial (KKL) theorem says some variable has influence at least a constant times $\frac{\log n}{n}$. A $k$-junta is a function of only $k$ of its variables, and $\approx_\eps$ means agreeing on all but an $\eps$ fraction of inputs. Friedgut says small total influence means $f$ nearly depends on few variables.` },
    ],
    sections: [
      {
        title: "Worked example, noise on majority of three",
        body: T`$\Maj_3(x) = \tfrac12(x_1 + x_2 + x_3) - \tfrac12x_1x_2x_3$. With $\rho = \tfrac12$,
        $$T_{1/2}\Maj_3(x) = \tfrac12\cdot\tfrac12(x_1 + x_2 + x_3) - \tfrac18\cdot\tfrac12x_1x_2x_3.$$
        At $x = (1, 1, 1)$ this is $\tfrac34 - \tfrac1{16} = \tfrac{11}{16}$.

        Check it directly. Each bit of $y$ stays $1$ with probability $\tfrac34$, and $\Maj_3(y) = 1$ when at least two stay, which has probability $\big(\tfrac34\big)^3 + 3\big(\tfrac34\big)^2\tfrac14 = \tfrac{27}{64} + \tfrac{27}{64} = \tfrac{54}{64}$. So $\E[\Maj_3(y)] = 2\cdot\tfrac{54}{64} - 1 = \tfrac{44}{64} = \tfrac{11}{16}$, as promised. The Fourier route is just the expansion with each level scaled by $\rho^{|S|}$.`,
      },
      {
        title: "Learning low-degree functions",
        body: T`Suppose $\sum_{|S| > d}\hat f(S)^2 \le \eps$ and you see random examples $(x, f(x))$ with $x$ uniform. The **low-degree algorithm** estimates every coefficient with $|S| \le d$ by an empirical average, $\tilde f(S) = \frac1m\sum_j f(x^j)\chi_S(x^j)$, and predicts with $h = \sgn\big(\sum_{|S|\le d}\tilde f(S)\chi_S\big)$.
        <ul>
          <li>There are $\sum_{j \le d}\binom nj \le n^d + 1$ coefficients to estimate.</li>
          <li>Each one is an average of $\pm1$ values, so $O(\log(n^d)/\gamma^2)$ samples get them all within $\gamma$ at once, by Chernoff and a union bound.</li>
          <li>The error is $\Pr[h \ne f] \le \E[(f - g)^2] \le \eps + n^d\gamma^2$, where $g$ is the estimated polynomial. Taking $\gamma^2 = \eps/n^d$ gives error $2\eps$.</li>
        </ul>
        So the running time is about $n^{O(d)}/\eps$. Functions with total influence $\mathbf I$ have $d = \mathbf I/\eps$. Monotone functions have $\mathbf I \le \sqrt n$, and constant-depth circuits have their weight below $\polylog(n)$, some fixed power of $\log n$ (Linial, Mansour and Nisan), so both are learnable this way.`,
      },
      {
        title: "Hypercontractivity in one paragraph",
        body: T`For a single fair bit, $\E[x^4] = 1 = \E[x^2]^2$. For a sum $f = x_1 + \dots + x_n$, $\E[f^4] = 3n^2 - 2n$ while $\E[f^2]^2 = n^2$, so the ratio is just under $3$, the same as for a Gaussian. The Bonami lemma says every polynomial of degree $d$ in random bits has ratio at most $9^d$. Its fourth moment is controlled by its second, so a low-degree $f$ can't put most of its mass on a tiny set of inputs. KKL applies hypercontractivity to the derivatives $D_if$, which are nonzero only on a set of probability $\Inf_i[f]$. A function supported on such a small set has to keep most of its Fourier weight at high degree, roughly above $\log(1/\Inf_i[f])$. So if every influence is below $1/\sqrt n$, most of the weight of $f$ sits above level about $\log n$, the total influence is at least a constant times $\log n$, and some variable carries at least a $\tfrac1n$ share of it.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>$\rho$ versus $\delta$.</b> Flipping each bit with probability $\delta$ is correlation $\rho = 1 - 2\delta$. $\rho = 0$ means fresh random bits.</li>
          <li><b>Weights are squares.</b> The spectral sample uses $\hat f(S)^2$, never $\hat f(S)$.</li>
          <li><b>Markov is weak.</b> $\mathbf I[f]/k$ is a worst-case bound. Majority has much faster decay at each level, about $k^{-3/2}$.</li>
          <li><b>The uniform distribution matters.</b> The low-degree algorithm and the characters' orthogonality assume uniform $x$. Under other distributions you need a different basis.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Where the weight sits",
      caption: T`The bars show the Fourier weight $W^k = \sum_{|S| = k}\hat f(S)^2$ at each level, and the lighter bars the same weights after noise, $\rho^k W^k$. Their total is $\Stab_\rho[f]$. Parity puts all its weight at the top and is destroyed by any noise, a dictator sits at level $1$, and majority and tribes spread out. Move the cutoff $d$ to compare the true weight above $d$ with Markov's bound $\mathbf I[f]/(d+1)$.`,
      mount(el) {
        let key = "maj15", rho = 0.8, d = 3, W = levels(FAMILIES[key]);
        controls(el, [
          { id: "fam", type: "select", label: "function", options: Object.entries(FAMILIES).map(([k, v]) => [k, v.label]), value: key },
          { id: "rho", type: "range", label: "correlation ρ", min: 0, max: 1, step: 0.05, value: rho, fmt: (v) => fmt(v, 2) },
          { id: "d", type: "range", label: "cutoff d", min: 0, max: 14, value: d },
        ], (v, id) => { if (id === "fam") { key = v.fam; W = levels(FAMILIES[key]); } rho = v.rho; d = v.d; draw(); });
        const ch = chart(div(el, ""), { height: 230, x: { min: -0.6, max: 15.6, int: true, label: "level k = |S|" }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "inf", label: "Total influence Σ k·Wᵏ" }, { id: "stab", label: "Stab_ρ" }, { id: "dis", label: "Pr[f(x) ≠ f(y)]" }, { id: "tail", label: "Weight above d, Markov bound" }]);
        function draw() {
          const n = FAMILIES[key].n;
          const inf = W.reduce((s, w, k) => s + k * w, 0);
          const stab = W.reduce((s, w, k) => s + rho ** k * w, 0);
          const tail = W.reduce((s, w, k) => s + (k > d ? w : 0), 0);
          ch.update({
            x: { min: -0.6, max: n + 0.6, int: true, label: "level k = |S|" },
            y: { min: 0, max: Math.max(0.2, ...W) * 1.12 },
            series: [
              { label: "Wᵏ", color: "var(--a-four)", type: "bars", step: 1, group: 0, groups: 2, data: W.map((w, k) => [k, w]) },
              { label: "ρᵏ Wᵏ", color: "color-mix(in srgb, var(--a-four) 40%, var(--card))", type: "bars", step: 1, group: 1, groups: 2, data: W.map((w, k) => [k, rho ** k * w]) },
            ],
            marks: d < n ? [{ type: "vline", x: d + 0.5, color: "var(--ink-3)", dash: "3 3" }] : [],
          });
          st.update({ inf: fmt(inf, 3), stab: fmt(stab, 3), dis: fmt((1 - stab) / 2, 3), tail: `${fmt(tail, 3)} ≤ ${fmt(Math.min(1, inf / (d + 1)), 3)}` });
        }
        draw();
      },
    },
    thumbs: [
      T`To compute anything about noise, write $f$ in the Fourier basis and multiply level $k$ by $\rho^k$.`,
      T`Total influence is the average level of the spectral sample. Small influence means low degree, which means learnable and noise-stable.`,
      T`To learn with queries rather than random examples, find the few heavy coefficients with Goldreich–Levin. There are at most $1/\tau^2$ of size $\tau$ or more.`,
      T`When a proof needs "low-degree functions can't concentrate on small sets", reach for the Bonami lemma or hypercontractivity.`,
    ],
    uses: [
      T`<b>Learning theory.</b> Constant-depth circuits in quasi-polynomial time, decision trees with queries by Kushilevitz–Mansour, and monotone functions from random examples.`,
      T`<b>Hardness of approximation.</b> Dictator tests in PCPs analyse noise stability, and "majority is stablest" gives the optimal $0.878$ hardness for MAX-CUT under the Unique Games Conjecture.`,
      T`<b>Social choice.</b> Every fair voting rule has a voter with influence at least $c\log n/n$ (KKL), and Kalai's Fourier proof of Arrow's theorem uses noise stability.`,
      T`<b>Percolation.</b> Benjamini, Kalai and Schramm showed that crossing events in critical percolation are noise-sensitive, using these tools.`,
    ],
    refs: [
      { title: "Analysis of Boolean Functions", by: "Ryan O'Donnell", year: 2014, url: "https://www.cs.cmu.edu/~odonnell/boolean-analysis/", note: T`Chapter 3 covers spectral concentration and the low-degree algorithm, and chapter 9 proves the Bonami lemma, KKL and Friedgut's theorem.` },
      { title: "Lecture Notes on Boolean Function Analysis", by: "Ryan O'Donnell", year: 2021, url: "https://arxiv.org/abs/2105.10386", note: T`The arXiv version of the same book, convenient for searching.` },
    ],
  },

  problems: [
    {
      id: "tail",
      title: T`Weight above level $k$`,
      level: 1,
      gen: (r) => ({ I: r.pick([2, 3, 4]), k: r.pick([10, 20, 40]) }),
      prompt: (p) => T`A Boolean function has total influence $\mathbf I[f] = ${p.I}$. At most what fraction of its Fourier weight can sit on sets of size $|S| \ge ${p.k}$?`,
      answer: { type: "number", value: (p) => p.I / p.k, traps: [{ value: (p) => p.k / p.I, say: "Check the direction. More influence allows more high-level weight." }] },
      hints: [T`$\mathbf I[f] = \sum_S |S|\,\hat f(S)^2$ is the expected size of the spectral sample.`, T`Apply Markov's inequality to $|\boldsymbol S|$.`],
      solution: (p) => T`Under the spectral sample, $\E\big[|\boldsymbol S|\big] = \mathbf I[f] = ${p.I}$, so Markov gives $\Pr\big[|\boldsymbol S| \ge ${p.k}\big] \le ${p.I}/${p.k} = ${fmt(p.I / p.k, 3)}$. That probability is exactly the weight on sets of size at least $${p.k}$.`,
      takeaway: T`Weight at level $k$ or more is at most $\mathbf I[f]/k$.`,
      followups: [
        {
          id: "tail-count",
          title: "How many coefficients to learn?",
          teaser: "The cost of the low-degree algorithm.",
          level: 1,
          gen: (r, parent) => ({ ...parent, n: r.pick([10, 20, 30]) }),
          prompt: (p) => T`The low-degree algorithm estimates every coefficient $\hat f(S)$ with $|S| \le 2$. How many is that for $n = ${p.n}$ variables?`,
          answer: { type: "number", int: true, value: (p) => 1 + p.n + choose(p.n, 2), traps: [{ value: (p) => choose(p.n, 2), say: "Include the sets of size 0 and 1 too." }] },
          hints: [(p) => T`Count sets of size $0$, $1$ and $2$, which is $1 + ${p.n} + \binom{${p.n}}{2}$.`],
          solution: (p) => T`$1 + ${p.n} + \binom{${p.n}}2 = 1 + ${p.n} + ${choose(p.n, 2)} = ${1 + p.n + choose(p.n, 2)}$. In general degree $d$ needs about $n^d$ coefficients, which is why the algorithm runs in time $n^{O(d)}$.`,
          takeaway: T`Learning degree $d$ costs about $n^d$ coefficients.`,
        },
        {
          id: "tail-maj",
          title: "Majority of ten thousand",
          teaser: "A big function with modest influence.",
          level: 2,
          prompt: () => T`Majority on $n$ bits has total influence about $0.8\sqrt n$. For $n = 10{,}000$, what does the bound give for the weight on sets of size at least $800$?`,
          answer: { type: "number", value: () => 0.1, traps: [{ value: () => 0.01, say: T`Total influence is $0.8 \times 100 = 80$, not $8$.` }] },
          hints: [T`$\sqrt{10{,}000} = 100$, so $\mathbf I \approx 80$.`],
          solution: () => T`$\mathbf I \approx 0.8 \cdot 100 = 80$, so the weight on $|S| \ge 800$ is at most $80/800 = 0.1$. Out of $10{,}000$ levels, $90\%$ of the weight sits on the bottom $800$. The true weight is much smaller. For majority the weight above level $k$ is about $(2/\pi)^{3/2}/\sqrt k$, around $0.02$ here.`,
          takeaway: "Even majority of 10,000 voters is concentrated on low levels.",
        },
      ],
    },

    {
      id: "dtree",
      title: "Coefficients of a decision tree",
      level: 2,
      gen: (r) => ({ d: r.pick([2, 3, 4]) }),
      prompt: (p) => T`A Boolean function $f : \{-1,1\}^n \to \{-1,1\}$ is computed by a decision tree of depth $${p.d}$, so every Fourier coefficient is an integer multiple of $2^{1-${p.d}} = ${fmt(2 ** (1 - p.d), 3)}$. At most how many coefficients can be nonzero?`,
      answer: { type: "number", int: true, value: (p) => 4 ** (p.d - 1), traps: [{ value: (p) => 2 ** (p.d - 1), say: "Parseval bounds the sum of squares, so square the granularity." }] },
      hints: [T`Parseval says $\sum_S\hat f(S)^2 = 1$.`, (p) => T`Each nonzero coefficient has $\hat f(S)^2 \ge ${fmt(4 ** (1 - p.d), 3)}$.`],
      solution: (p) => T`Every nonzero coefficient has $|\hat f(S)| \ge 2^{${1 - p.d}}$, so $\hat f(S)^2 \ge 4^{${1 - p.d}}$. The squares add to $1$, so there are at most $4^{${p.d - 1}} = ${4 ** (p.d - 1)}$ of them. For example, $f = x_1$ if $x_3 = 1$ and $x_2$ otherwise has depth $2$ and expansion $\tfrac12(x_1 + x_1x_3 + x_2 - x_2x_3)$, four coefficients of size $\tfrac12$.`,
      takeaway: T`A depth-$d$ decision tree has at most $4^{d-1}$ nonzero coefficients, each at least $2^{1-d}$.`,
      followups: [
        {
          id: "dtree-learn",
          title: "Learning the tree",
          teaser: "Few, large coefficients.",
          level: 2,
          prompt: () => T`With query access to $f$, Goldreich–Levin finds every $S$ with $|\hat f(S)| \ge \tau$ in time $\poly(n, 1/\tau)$. How does that let you learn a depth-$d$ decision tree exactly?`,
          answer: {
            type: "choice",
            options: () => [T`Find all coefficients of size at least $2^{1-d}$, estimate each one, and round to the nearest multiple of $2^{1-d}$`, T`Query $f$ on every input`, T`Estimate the coefficients of degree at most $d$ from random examples, without queries`, "Learn the tree's structure first, then its leaves"],
            correct: () => 0,
            why: [null, T`That takes $2^n$ queries.`, T`That doesn't use the queries, and with about $n^d$ coefficients it isn't polynomial in $n$ when $d = \log n$.`, "Many trees compute the same function, and the Fourier route never needs the structure."],
          },
          hints: [T`Every nonzero coefficient is at least $2^{1-d}$ and lies on a grid of spacing $2^{1-d}$.`],
          solution: () => T`All nonzero coefficients have size at least $2^{1-d}$, so Goldreich–Levin with $\tau = 2^{1-d}$ finds all of them. Estimate each to within $2^{-d}$ and round to the grid, which recovers it exactly, and then $f = \sum_S\hat f(S)\chi_S$. The time is $\poly(n, 2^d)$, polynomial for depth $O(\log n)$. This is the Kushilevitz–Mansour algorithm.`,
          takeaway: "Few large coefficients on a grid can be found and rounded exactly.",
        },
      ],
    },

    {
      id: "maj3noise",
      title: "Majority of three under noise",
      level: 1,
      gen: (r) => ({ rho: r.pick([0.5, 0.8]) }),
      prompt: (p) => T`$\Maj_3(x) = \tfrac12(x_1 + x_2 + x_3) - \tfrac12x_1x_2x_3$. Let $y$ be $\rho$-correlated with $x = (1, 1, 1)$ for $\rho = ${p.rho}$, so each $y_i$ is $1$ with probability $\tfrac{1+\rho}{2}$. What is $\E\big[\Maj_3(y)\big]$?`,
      answer: { type: "number", value: (p) => (3 * p.rho - p.rho ** 3) / 2, traps: [{ value: (p) => (3 * p.rho - p.rho) / 2, say: T`The degree-$3$ term is scaled by $\rho^3$, not $\rho$.` }] },
      hints: [T`$\E[\Maj_3(y)] = T_\rho\Maj_3(x)$. Scale level $k$ by $\rho^k$.`, (p) => T`At $x = (1,1,1)$ this is $\tfrac12\cdot 3\rho - \tfrac12\rho^3$ with $\rho = ${p.rho}$.`],
      solution: (p) => T`$T_\rho\Maj_3(x) = \tfrac\rho2(x_1 + x_2 + x_3) - \tfrac{\rho^3}2x_1x_2x_3$. At $(1,1,1)$ with $\rho = ${p.rho}$ this is $\tfrac{3 \cdot ${p.rho} - ${fmt(p.rho ** 3, 3)}}{2} = ${fmt((3 * p.rho - p.rho ** 3) / 2, 4)}$.`,
      takeaway: T`Noise multiplies the degree-$k$ part by $\rho^k$.`,
      check: (p, r) => {
        let s = 0;
        for (let t = 0; t < 40000; t++) { let c = 0; for (let i = 0; i < 3; i++) c += r() < (1 + p.rho) / 2 ? 1 : -1; s += c > 0 ? 1 : -1; }
        return { value: s / 40000, abs: 0.02 };
      },
      followups: [
        {
          id: "maj3noise-prob",
          title: "As a probability",
          teaser: "From an expectation to a chance.",
          level: 1,
          prompt: () => T`What is $\Pr\big[\Maj_3(y) = 1\big]$?`,
          answer: { type: "number", value: (p) => (1 + (3 * p.rho - p.rho ** 3) / 2) / 2 },
          hints: [T`For a $\pm1$ variable $Z$, $\Pr[Z = 1] = \tfrac{1 + \E[Z]}{2}$.`],
          solution: (p) => T`$\Pr[\Maj_3(y) = 1] = \tfrac{1 + ${fmt((3 * p.rho - p.rho ** 3) / 2, 4)}}{2} = ${fmt((1 + (3 * p.rho - p.rho ** 3) / 2) / 2, 4)}$. You can check it directly as the chance that at least two of three bits, each $1$ with probability $${fmt((1 + p.rho) / 2, 3)}$, come up $1$.`,
          takeaway: T`For $\pm1$ values, $\Pr[Z = 1] = (1 + \E[Z])/2$.`,
        },
      ],
    },

    {
      id: "bonami",
      title: "A fourth moment",
      level: 2,
      gen: (r) => ({ n: r.pick([5, 10, 20]) }),
      prompt: (p) => T`Let $x_1, \dots, x_{${p.n}}$ be independent uniform $\pm1$ bits and $f = x_1 + \dots + x_{${p.n}}$. What is $\E\big[f^4\big]$?`,
      answer: { type: "number", int: true, value: (p) => 3 * p.n * p.n - 2 * p.n, traps: [{ value: (p) => p.n * p.n, say: T`That's $\E[f^2]^2$. The fourth moment also counts terms like $x_i^2x_j^2$ in several orders.` }, { value: (p) => 3 * p.n * p.n, say: T`Close. The terms with $i = j$ are counted three times in $3n^2$.` }] },
      hints: [T`Expand $\big(\sum x_i\big)^4$. A term survives the expectation only if every index appears an even number of times.`, T`Count index patterns $iiii$ and $iijj$ with $i \ne j$, in all orders.`],
      solution: (p) => T`Terms with all four indices equal give $${p.n}$. Terms with two distinct indices, each twice, come in $3$ arrangements of positions, so $3 \cdot ${p.n} \cdot ${p.n - 1} = ${3 * p.n * (p.n - 1)}$. Everything else has an odd power and averages to $0$. So $\E[f^4] = 3n^2 - 2n = ${3 * p.n * p.n - 2 * p.n}$.`,
      takeaway: T`$\E[(x_1 + \dots + x_n)^4] = 3n^2 - 2n$.`,
      check: (p, r) => {
        let s = 0;
        for (let t = 0; t < 40000; t++) { let f = 0; for (let i = 0; i < p.n; i++) f += r() < 0.5 ? 1 : -1; s += f ** 4; }
        return { value: s / 40000, tol: 0.05 };
      },
      followups: [
        {
          id: "bonami-weights",
          title: "Unequal weights",
          teaser: "The ratio Bonami controls, for every linear function.",
          level: 2,
          prompt: () => T`Now take any nonzero $f = a_1x_1 + \dots + a_nx_n$ with real weights $a_i$. Where does $\E[f^4]/\E[f^2]^2$ always lie?`,
          answer: {
            type: "choice",
            options: () => [T`In $[1, 3)$, equal to $1$ only when one weight is nonzero`, T`It is always $3 - 2/n$, whatever the weights`, T`In $[3, 9]$`, T`In $(0, 1]$`],
            correct: () => 0,
            why: [null, "That's the value for equal weights. Unequal weights change it.", T`Equal weights already give $3 - 2/n$, which is below $3$.`, T`$\E[f^4] \ge \E[f^2]^2$ always, since $\Var[f^2] \ge 0$.`],
          },
          hints: [T`Redo the expansion with weights. The patterns $iiii$ and $iijj$ give $\E[f^4] = \sum_i a_i^4 + 3\sum_{i \ne j}a_i^2a_j^2$.`, T`That is $3\big(\sum_i a_i^2\big)^2 - 2\sum_i a_i^4$. Compare $\sum_i a_i^4$ with $\big(\sum_i a_i^2\big)^2$.`],
          solution: () => T`The expansion gives $\E[f^4] = 3\big(\sum a_i^2\big)^2 - 2\sum a_i^4$, so $$\frac{\E[f^4]}{\E[f^2]^2} = 3 - 2\,\frac{\sum a_i^4}{\big(\sum a_i^2\big)^2}.$$ The fraction is positive and at most $1$, with $1$ exactly when a single weight is nonzero. So the ratio lies in $[1, 3)$. It is $1$ for a dictator $f = x_1$, which takes only the values $\pm1$, and it approaches $3$, the Gaussian value, when the weight is spread over many bits. The Bonami lemma allows up to $9$ for degree $1$, so it has room to spare here, but $9^d$ is the right growth for degree $d$.`,
          takeaway: T`For linear functions of random bits, $\E[f^4]$ lies between $\E[f^2]^2$ and $3\,\E[f^2]^2$.`,
        },
      ],
    },

    {
      id: "heavy",
      title: "How many heavy coefficients?",
      level: 1,
      gen: (r) => ({ inv: r.pick([2, 4, 5, 10]) }),
      prompt: (p) => T`For a Boolean $f : \{-1,1\}^n \to \{-1,1\}$, at most how many sets $S$ can have $|\hat f(S)| \ge \tfrac1{${p.inv}}$?`,
      answer: { type: "number", int: true, value: (p) => p.inv ** 2, traps: [{ value: (p) => p.inv, say: T`Parseval bounds the sum of squares, so the count is $1/\tau^2$.` }] },
      hints: [T`Parseval says the squares add to $1$.`],
      solution: (p) => T`Each such coefficient contributes at least $\tfrac1{${p.inv * p.inv}}$ to $\sum_S\hat f(S)^2 = 1$, so there are at most $${p.inv * p.inv}$. This bound is what makes Goldreich–Levin efficient. It only has to find a short list.`,
      takeaway: T`At most $1/\tau^2$ coefficients have size $\tau$ or more.`,
      followups: [
        {
          id: "heavy-tight",
          title: "Can the bound be met?",
          teaser: "Every coefficient as large as it can be.",
          level: 2,
          prompt: () => T`Take $\tau = \tfrac14$, so at most $16$ coefficients can have $|\hat f(S)| \ge \tfrac14$. What is the smallest $n$ for which some Boolean $f : \{-1,1\}^n \to \{-1,1\}$ has $16$ such coefficients?`,
          answer: { type: "number", int: true, value: () => 4, traps: [{ value: () => 16, say: T`Sixteen sets don't need sixteen variables. There are $2^n$ sets $S$.` }] },
          hints: [
            T`There are only $2^n$ sets $S$, so $n \ge 4$. The question is whether $n = 4$ works.`,
            T`On two bits, $g(a, b) = \tfrac12(1 + a + b - ab)$ is Boolean and has four coefficients of size $\tfrac12$. Try $f(x) = g(x_1, x_2)\,g(x_3, x_4)$.`,
          ],
          solution: () => T`With $n = 3$ there are only $8$ sets, so $n \ge 4$. On $4$ bits, $f(x) = g(x_1, x_2)\,g(x_3, x_4)$ is Boolean because both factors are $\pm1$. Its coefficients are the products $\hat g(S)\,\hat g(T) = \pm\tfrac14$, one for each of the $16$ sets, so $n = 4$ works and the bound $1/\tau^2$ is met exactly. Functions whose coefficients all have the same size $2^{-n/2}$ are called bent, and they exist for every even $n$.`,
          takeaway: T`The $1/\tau^2$ bound is tight. Bent functions spread their weight evenly over all $2^n$ coefficients.`,
        },
      ],
    },

    {
      id: "junta",
      title: "Small influence, few variables",
      level: 2,
      prompt: () => T`$f : \{-1,1\}^n \to \{-1,1\}$ has total influence $\mathbf I[f] \le 3$, however large $n$ is. What does Friedgut's junta theorem say?`,
      answer: {
        type: "choice",
        options: () => [T`For each $\eps$, $f$ is $\eps$-close to a function of $2^{O(1/\eps)}$ variables`, T`$f$ depends on at most $3$ variables`, T`$f$ is $\eps$-close to a function of $O(\log n)$ variables`, T`$f$ is close to a constant`],
        correct: () => 0,
        why: [null, T`Many variables can each have tiny influence. Only closeness to a junta is promised.`, T`The bound doesn't depend on $n$ at all.`, T`A dictator has $\mathbf I = 1$ and is far from constant.`],
      },
      hints: [T`The theorem gives a junta size that depends only on $\mathbf I[f]$ and $\eps$.`],
      solution: () => T`Friedgut's theorem says $f$ is $\eps$-close to a $2^{O(\mathbf I[f]/\eps)}$-junta, a function of that many variables, and with $\mathbf I[f] \le 3$ that is $2^{O(1/\eps)}$, independent of $n$. The proof finds the variables with influence above a threshold and uses hypercontractivity to show the rest together barely matter. Tribes shows the exponential is needed.`,
      takeaway: "Bounded total influence means $f$ is close to a function of a constant number of variables.",
    },
    {
      id: "tribes",
      title: "Influences in Tribes",
      level: 3,
      prompt: () => T`The Tribes function splits $110$ variables into $22$ tribes of $5$ and outputs $1$ if some tribe is all $1$s. With uniform random bits it's nearly balanced. What is its total influence, the sum over variables of the probability that flipping that variable changes the output?`,
      answer: {
        type: "number", approx: true, tol: 0.04,
        value: () => 110 * (1 / 16) * (31 / 32) ** 21,
        traps: [{ value: () => Math.sqrt(110), say: T`That's the order for majority. Tribes has every influence about $\frac{\ln n}{n}$, not $\frac1{\sqrt n}$.` }],
      },
      hints: [T`Variable $x_1$ is pivotal exactly when the other $4$ variables in its tribe are $1$ and no other tribe is all $1$s.`, T`Each tribe is all $1$s with probability $\frac1{32}$, independently of the others.`],
      solution: () => T`Each variable is pivotal with probability $\frac1{16}\big(\frac{31}{32}\big)^{21} \approx 0.032$, so the total is $110\times0.032 \approx 3.5$. Every influence is about $\frac{\ln n}{n}$, and the Kahn–Kalai–Linial theorem says every balanced function has a variable with influence $\Omega\big(\frac{\log n}{n}\big)$, so Tribes is the extreme case. It's the reason the KKL bound can't be improved.`,
      takeaway: T`Tribes has all influences $\Theta\big(\frac{\log n}{n}\big)$, showing the KKL theorem is tight.`,
      check: (p, r) => { let piv = 0; const m = 200000; for (let t = 0; t < m; t++) { let others = true; for (let i = 0; i < 4; i++) if (r() >= 0.5) others = false; if (!others) continue; let any = false; for (let j = 0; j < 21 && !any; j++) { let all = true; for (let i = 0; i < 5; i++) if (r() >= 0.5) all = false; if (all) any = true; } if (!any) piv++; } return { value: (110 * piv) / m, tol: 0.06 }; },
    },
  ],
};
