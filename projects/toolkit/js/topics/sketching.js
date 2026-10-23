import { rng as makeRng } from "../num.js?v=bbec36ef6df4";
import { fmtTex as N, fmt } from "../format.js?v=bbec36ef6df4";
import { chart } from "../plot.js?v=bbec36ef6df4";
import { curves, pairedBars } from "../viz/pics.js?v=bbec36ef6df4";
import { controls, stats } from "../widgets.js?v=bbec36ef6df4";

const T = String.raw;
const bloomFP = (b, k) => Math.pow(1 - Math.exp(-k / b), k);

export default {
  id: "sketching",
  name: "Hashing & sketching",
  short: "Sketching",
  area: "alg",
  blurb: "Bloom filters, distinct-element counting, reservoir sampling and approximate counters: randomness that saves space.",
  seeAlso: ["bins", "chebyshev", "distributions"],
  learn: {
    intro: T`A sketch is a small summary of a large data set that supports approximate queries. The recurring trick is to hash items to random-looking values and keep only a few statistics of those values: which bits are set (Bloom filters), the smallest hash seen (distinct elements), a few counters per row (count-min). The analysis is always the same toolkit: expectations by linearity, variance by pairwise independence, and the median or average of independent copies to boost confidence.

    The payoff is dramatic: a Bloom filter answers membership with a $1\%$ false-positive rate using under $10$ bits per item, whatever the items are; a distinct-elements sketch counts billions of distinct items to within a few percent in kilobytes (HyperLogLog).`,
    facts: [
      { name: "Universal hashing", tex: T`$$\Pr_h\big[h(x) = h(y)\big] \le \frac1m \quad (x \ne y), \qquad h_{a,b}(x) = ((ax + b) \bmod p) \bmod m$$`, when: "Pairwise independence is enough for most expectation and variance arguments." },
      { name: "Bloom filter", tex: T`$$\Pr[\text{false positive}] \approx \big(1 - e^{-kn/m}\big)^k, \qquad k^* = \frac mn\ln 2, \qquad \text{FP at } k^* \approx 0.6185^{m/n}$$`, when: T`$m$ bits, $n$ items, $k$ hash functions. About $1.44\log_2(1/\eps)$ bits per item for false-positive rate $\eps$.` },
      { name: "Distinct elements", tex: T`$$\E\Big[\min_{i\le d}h(x_i)\Big] = \frac{1}{d+1}, \qquad \hat d = \frac{k - 1}{v_{(k)}} \text{ from the } k\text{-th smallest hash}$$`, when: T`Hashes uniform in $[0,1]$; $d$ distinct items. The $k$-th-minimum estimator is accurate to a factor of about $1 \pm 1/\sqrt k$.` },
      { name: "Count-min sketch", tex: T`$$\text{width } \lceil e/\eps\rceil,\ \text{depth } \lceil\ln(1/\delta)\rceil:\quad f_x \le \hat f_x \le f_x + \eps\|f\|_1 \text{ w.p. } 1 - \delta$$`, when: "Each row overestimates by at most ε‖f‖₁ with probability ≥ 1 − 1/e (Markov); take the minimum over rows." },
      { name: "Reservoir sampling", tex: T`$$\text{keep item } t \text{ with probability } \frac kt \implies \text{every item is in the final sample w.p. } \frac kn$$`, when: "One pass, k memory, n unknown in advance." },
    ],
    sections: [
      {
        title: "The Bloom filter optimum, intuitively",
        body: T`After inserting $n$ items with $k$ hashes into $m$ bits, a given bit is still $0$ with probability $(1 - \frac1m)^{kn} \approx e^{-kn/m}$. A false positive needs all $k$ probed bits to be $1$: $(1 - e^{-kn/m})^k$. More hash functions mean more chances to hit a $0$, but also more $1$s overall. The optimum is where exactly half the bits are set, $e^{-kn/m} = \tfrac12$, i.e. $k = \frac mn\ln 2$: a filter that's half full carries the most information per bit.`,
      },
    ],
    playground: {
      title: "Tuning a Bloom filter",
      caption: T`False-positive rate against the number of hash functions $k$, for a given number of bits per item. The curve is the formula $(1 - e^{-k\,n/m})^k$; the dots are a simulated filter with $1{,}000$ items. The optimum sits at $k = \frac mn\ln 2$.`,
      mount(el) {
        let b = 10;
        const r = makeRng(5);
        controls(el, [
          { id: "b", type: "range", label: "bits per item m/n", min: 2, max: 20, value: b },
          { id: "sim", type: "button", label: "Resimulate", primary: true, onClick: () => draw() },
        ], (v) => { b = v.b; draw(); });
        const c = chart(el, { height: 260, x: { min: 1, max: 16 }, y: { min: 1e-5, max: 1 }, series: [] });
        const st = stats(el, [{ id: "k", label: "Optimal k" }, { id: "fp", label: "FP rate at optimum" }, { id: "rule", label: "0.6185^(m/n)" }]);
        function draw() {
          const n = 1000, m = b * n;
          const ks = [], sim = [];
          for (let k = 1; k <= 16; k++) {
            ks.push([k, bloomFP(b, k)]);
            const bits = new Uint8Array(m);
            for (let i = 0; i < n * k; i++) bits[Math.floor(r() * m)] = 1;
            let fp = 0;
            const Q = 20000;
            for (let q = 0; q < Q; q++) {
              let all = true;
              for (let j = 0; j < k && all; j++) if (!bits[Math.floor(r() * m)]) all = false;
              if (all) fp++;
            }
            if (fp > 0) sim.push([k, fp / Q]);
          }
          const kopt = b * Math.LN2;
          c.update({
            x: { min: 0.5, max: 16.5, label: "hash functions k", name: "k", int: true },
            y: { min: Math.max(1e-6, Math.min(...ks.map((d) => d[1])) / 3), max: 1, log: true, label: "false-positive rate" },
            series: [
              { label: "formula", color: "var(--s1)", data: ks },
              { label: "simulated", color: "var(--s2)", type: "dots", data: sim },
            ],
            marks: [{ type: "vline", x: kopt, label: `k* = ${fmt(kopt, 3)}`, color: "var(--ink-3)" }],
          });
          const kInt = Math.max(1, Math.round(kopt));
          st.update({ k: `${fmt(kopt, 3)} → ${kInt}`, fp: fmt(bloomFP(b, kInt), 3), rule: fmt(Math.pow(0.6185, b), 3) });
        }
        draw();
      },
    },
    thumbs: [
      T`Estimate with an unbiased statistic, bound its variance, average to shrink the variance, take a median of averages to shrink the failure probability.`,
      T`Space lower bounds usually come from communication complexity; upper bounds from hashing plus Chebyshev.`,
      T`The minimum of $d$ uniform values is about $1/d$: "how small is the smallest hash" estimates "how many distinct things".`,
      T`Bloom filters: about $1.44\log_2(1/\eps)$ bits per item, and you can't delete (use a counting Bloom filter for that).`,
    ],
    uses: [
      T`<b>Databases and networks:</b> Bloom filters for joins and caches; count-min for heavy hitters in traffic.`,
      T`<b>Big data:</b> HyperLogLog for distinct counts; MinHash for Jaccard similarity.`,
      T`<b>Streaming theory:</b> AMS sketches for frequency moments; lower bounds via communication complexity.`,
      T`<b>Sampling:</b> reservoir sampling in one pass; weighted variants for streams with weights.`,
    ],
  },

  problems: [
    {
      id: "bloom",
      title: "A Bloom filter's false positives",
      level: 2,
      gen: (r) => r.pick([[10, 7], [8, 6], [16, 11], [10, 3]].map(([b, k]) => ({ b, k }))),
      prompt: (p) => T`A Bloom filter uses $${p.b}$ bits per stored item and $k = ${p.k}$ hash functions. What is its false-positive probability, approximately? (Type an expression.)`,
      answer: { type: "number", approx: true, tol: 0.02, value: (p) => bloomFP(p.b, p.k) },
      hints: [(p) => T`A given bit is still $0$ with probability $\approx e^{-kn/m} = e^{-${p.k}/${p.b}}$.`, T`A false positive needs all $k$ probed bits to be $1$.`],
      solution: (p) => T`$\big(1 - e^{-${p.k}/${p.b}}\big)^{${p.k}} \approx ${N(bloomFP(p.b, p.k), 3)}$. ${p.k === Math.round(p.b * Math.LN2) ? "This k is (rounded) optimal." : T`The optimum would be $k \approx ${N(p.b * Math.LN2, 3)}$, giving $${N(bloomFP(p.b, Math.round(p.b * Math.LN2)), 3)}$.`} The filter never gives false negatives; all of its error is one-sided.`,
      check: (p, r) => {
        const n = 8000, m = p.b * n, bits = new Uint8Array(m);
        for (let i = 0; i < n * p.k; i++) bits[Math.floor(r() * m)] = 1;
        let fp = 0;
        const Q = 1000000;
        for (let q = 0; q < Q; q++) { let all = true; for (let j = 0; j < p.k && all; j++) if (!bits[Math.floor(r() * m)]) all = false; if (all) fp++; }
        return { value: fp / Q, tol: 0.15 };
      },
      takeaway: T`False positives $\approx (1 - e^{-kn/m})^k$.`,
      followups: [
        {
          id: "bloom-k",
          title: "The best number of hash functions",
          teaser: "How many hash functions should you use?",
          level: 2,
          prompt: (p) => T`With $${p.b}$ bits per item, which $k$ minimizes $(1 - e^{-k/${p.b}})^k$? Give the real-valued optimum.`,
          answer: { type: "number", approx: true, tol: 0.01, value: (p) => p.b * Math.LN2 },
          hints: [T`Write $q = e^{-k/b}$ (the fraction of zero bits). Then the log of the FP rate is $-b\ln q\cdot\ln(1-q)$, symmetric in $q \leftrightarrow 1-q$.`],
          solution: (p) => T`With $q = e^{-k/b}$, $\ln\text{FP} = k\ln(1 - q) = -b\ln q\,\ln(1-q)$, which is symmetric under $q \leftrightarrow 1 - q$ and so extremal at $q = \tfrac12$: half the bits set. Then $k = b\ln 2 = ${N(p.b * Math.LN2, 4)}$, and the FP rate is $2^{-k} = 2^{-b\ln 2} \approx 0.6185^{b}$.`,
          takeaway: "Optimal Bloom filter: half the bits set, k = (m/n) ln 2.",
        },
        {
          id: "bloom-size",
          title: "Sizing for 1%",
          teaser: "How many bits per item for a 1% false-positive rate?",
          level: 2,
          prompt: () => T`With the optimal $k$, how many bits per item does a Bloom filter need for a false-positive rate of $1\%$?`,
          answer: { type: "number", approx: true, tol: 0.01, value: () => Math.log2(100) / Math.LN2 },
          hints: [T`At the optimum, FP $= 2^{-k}$ with $k = b\ln 2$. Solve $2^{-b\ln 2} = 0.01$.`],
          solution: () => T`$b\ln 2 = \log_2 100 \approx 6.64$, so $b \approx 9.59$ bits per item (with $k = 7$ hash functions). Each factor of $10$ in accuracy costs $\log_2 10/\ln 2 \approx 4.8$ more bits per item. The information-theoretic minimum is $\log_2(1/\eps) \approx 6.64$: Bloom filters are within a factor $1/\ln 2 \approx 1.44$ of optimal.`,
          visual: (el) => curves(el, {
            x: { min: 1, max: 24, label: "bits per item m/n" },
            y: { min: 1e-5, max: 1, log: true, label: "false-positive rate" },
            fns: [
              { label: "Bloom filter, optimal k: 0.6185^(m/n)", color: "var(--s1)", f: (b) => Math.pow(0.6185, b) },
              { label: "information-theoretic limit 2^(−m/n)", color: "var(--ink-3)", dash: "5 4", f: (b) => Math.pow(2, -b) },
            ],
            marks: [{ type: "hline", y: 0.01, label: "1%", color: "var(--s2)" }, { type: "vline", x: 9.59, label: "9.6 bits", color: "var(--s2)", dy: 16 }],
          }),
          takeaway: T`$1.44\log_2(1/\eps)$ bits per item.`,
        },
      ],
    },

    {
      id: "distinct",
      title: "Counting distinct items with one number",
      level: 2,
      gen: (r) => ({ v: r.pick([0.0002, 0.001, 0.00005]) }),
      prompt: (p) => T`You hash every item of a stream to a uniform value in $[0,1]$ (repeats of an item hash to the same value) and remember only the smallest hash seen: $${p.v}$. Using $\E[\min] = \frac{1}{d+1}$ for $d$ distinct items, estimate $d$.`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => 1 / p.v - 1 },
      solution: (p) => T`Solve $\frac{1}{d+1} = ${p.v}$: $\hat d = \frac{1}{${p.v}} - 1 = ${N(1 / p.v - 1)}$. Repeats don't matter (same hash), which is what makes this a <i>distinct</i>-count estimator, using one number of memory. The catch is accuracy: the minimum of $d$ uniforms is roughly $\Expo(d)$-distributed, so a single estimate is off by a constant factor with constant probability.`,
      visual: (el) => {
        const r = makeRng(4), d = 10000, M = 6000, bins = new Array(32).fill(0);
        for (let t = 0; t < M; t++) {
          const m = 1 - Math.pow(r(), 1 / d); // minimum of d uniforms
          const b = Math.floor((Math.log2((1 / m - 1) / d) + 4) * 4);
          if (b >= 0 && b < 32) bins[b]++;
        }
        chart(el, {
          height: 210,
          x: { min: -4, max: 4, label: "estimate ÷ true count (log scale)", ticks: [-3, -2, -1, 0, 1, 2, 3], fmt: (v) => (v === 0 ? "1" : v > 0 ? `${2 ** v}×` : `1/${2 ** -v}`), tipFmt: (v) => `ratio ≈ ${fmt(2 ** v, 2)}` },
          y: { min: 0, max: (Math.max(...bins) / M) * 1.15, label: "fraction of 6,000 runs" },
          series: [{ label: "one-minimum estimator", color: "var(--s1)", type: "bars", step: 0.25, data: bins.map((c, i) => [i / 4 - 4 + 0.125, c / M]) }],
        });
      },
      takeaway: T`Smallest of $d$ uniform hashes $\approx 1/d$.`,
      followups: [
        {
          id: "distinct-k",
          title: "Keep the k smallest",
          teaser: "Keep a few more hashes to sharpen it.",
          level: 2,
          gen: (r, p) => ({ ...p, k: r.pick([100, 400]), vk: r.pick([0.02, 0.05]) }),
          prompt: (p) => T`Instead, keep the $k = ${p.k}$ smallest distinct hash values. The $${p.k}$-th smallest is $${p.vk}$. Using $\hat d = \frac{k-1}{v_{(k)}}$, estimate $d$.`,
          answer: { type: "number", approx: true, tol: 0.01, value: (p) => (p.k - 1) / p.vk },
          solution: (p) => T`$\hat d = \frac{${p.k - 1}}{${p.vk}} = ${N((p.k - 1) / p.vk)}$. The $k$-th smallest of $d$ uniforms concentrates around $k/d$, with standard deviation about $1/\sqrt k$ times its mean, so keeping $${p.k}$ values gives roughly $${N(100 / Math.sqrt(p.k), 2)}\%$ error. (HyperLogLog gets similar accuracy keeping only small registers instead of full hash values.)`,
          takeaway: T`$k$ hashes of memory give multiplicative error about $1 \pm 1/\sqrt k$.`,
        },
      ],
    },

    {
      id: "reservoir",
      title: "A fair sample from a stream",
      level: 1,
      gen: (r) => ({ i: r.pick([1, 3, 7]), n: r.pick([10, 100]) }),
      prompt: (p) => T`Reservoir sampling keeps one item: it keeps item $1$, and when item $t$ arrives it replaces the kept item with probability $1/t$. After $n = ${p.n}$ items, what is the probability that the kept item is item $${p.i}$?`,
      answer: { type: "number", tol: 0.001, value: (p) => 1 / p.n },
      hints: [(p) => T`Item $${p.i}$ must be chosen when it arrives, then survive each later item $t$ (probability $1 - 1/t$).`],
      solution: (p) => T`$\frac{1}{${p.i}}\prod_{t=${p.i + 1}}^{${p.n}}\left(1 - \frac1t\right) = \frac1{${p.i}}\cdot\frac{${p.i}}{${p.n}} = \frac1{${p.n}}$: the product telescopes. Every item ends up equally likely, without knowing $n$ in advance.`,
      check: (p, r) => {
        let c = 0;
        for (let t0 = 0; t0 < 40000; t0++) { let keep = 1; for (let t = 2; t <= p.n; t++) if (r() < 1 / t) keep = t; if (keep === p.i) c++; }
        return { value: c / 40000, tol: 0.2 }; // ~4 standard deviations at n = 100
      },
      takeaway: "Replace with probability 1/t: a uniform sample in one pass.",
      followups: [
        {
          id: "reservoir-k",
          title: "A bigger reservoir",
          teaser: "Keep k items instead of one.",
          level: 1,
          gen: (r, p) => ({ ...p, k: r.pick([5, 10]) }),
          prompt: (p) => T`Keep $k = ${p.k}$ items: the first $${p.k}$ fill the reservoir, and item $t > ${p.k}$ enters with probability $${p.k}/t$, evicting a uniformly random current member. After $n = ${p.n}$ items, what is the probability that a given item is in the reservoir?`,
          answer: { type: "number", tol: 0.001, value: (p) => p.k / p.n },
          solution: (p) => T`By induction (or the same telescoping), each item is present with probability $\frac{${p.k}}{${p.n}}$, and in fact the reservoir is a uniformly random $${p.k}$-subset. An item that enters at time $t$ survives step $s > t$ with probability $1 - \frac{k}{s}\cdot\frac1k = \frac{s-1}{s}$.`,
          takeaway: "Reservoir of size k: each item kept with probability k/n.",
        },
      ],
    },

    {
      id: "morris",
      title: "Counting to a billion in a byte",
      level: 3,
      gen: (r) => ({ n: r.pick([1000, 1e6]) }),
      prompt: (p) => T`A Morris counter stores a small integer $X$, starting at $0$. On each increment, $X$ goes up by $1$ with probability $2^{-X}$. After $n = ${N(p.n)}$ increments, what is $\E\big[2^X\big]$?`,
      answer: { type: "number", tol: 0.001, value: (p) => p.n + 1, traps: [{ value: (p) => Math.log2(p.n), say: T`That's roughly the typical value of $X$. The question asks for $\E[2^X]$.` }] },
      hints: [T`Show $\E[2^{X_{t+1}} \mid X_t] = 2^{X_t} + 1$.`],
      solution: (p) => T`Given $X_t = x$: with probability $2^{-x}$ the value $2^X$ doubles (gaining $2^x$), otherwise it stays, so $\E[2^{X_{t+1}} \mid X_t] = 2^x + 2^{-x}\cdot 2^x = 2^x + 1$. Starting from $2^0 = 1$, $\E[2^{X_n}] = n + 1 = ${N(p.n + 1)}$, so $2^X - 1$ is an unbiased estimate of $n$. $X$ itself is only about $\log_2 n \approx ${N(Math.log2(p.n), 3)}$: storing it takes $O(\log\log n)$ bits.`,
      check: (p, r) => {
        const n = Math.min(p.n, 1000);
        let s = 0;
        for (let t = 0; t < 20000; t++) { let x = 0; for (let i = 0; i < n; i++) if (r() < Math.pow(2, -x)) x++; s += Math.pow(2, x); }
        return { value: (s / 20000) * ((p.n + 1) / (n + 1)), tol: 0.05 };
      },
      takeaway: T`$2^X - 1$ is unbiased, with $X \approx \log_2 n$: counting in $O(\log\log n)$ bits.`,
      followups: [
        {
          id: "morris-var",
          title: "How noisy is it?",
          teaser: "Unbiased, but how accurate?",
          level: 3,
          prompt: () => T`One can show $\Var\big[2^X\big] = \frac{n(n-1)}{2}$. So for large $n$, the standard deviation of the estimate $2^X - 1$, divided by its mean, is about`,
          answer: { type: "choice", options: () => [T`$1/n$`, T`$1/\sqrt n$`, T`$1/\sqrt2 \approx 0.71$`, T`$\log n$`], correct: () => 2, why: [T`Compute $\sqrt{\Var}/n$.`, T`Compute $\sqrt{\Var}/n$.`, null, T`Compute $\sqrt{\Var}/n$.`] },
          solution: () => T`$\frac{\sqrt{n(n-1)/2}}{n} \to \frac{1}{\sqrt2}$: a single Morris counter is typically off by $70\%$. It's a constant-factor approximation in $O(\log\log n)$ bits.`,
          takeaway: "One Morris counter has constant multiplicative error.",
        },
        {
          id: "morris-avg",
          title: "Averaging counters",
          teaser: "How many counters to average for 10% error?",
          level: 2,
          prompt: () => T`Average $s$ independent Morris counters. How many do you need for the standard deviation to be at most $10\%$ of the mean?`,
          answer: { type: "number", int: true, value: () => 50 },
          hints: [T`Averaging $s$ independent copies divides the standard deviation by $\sqrt s$.`],
          solution: () => T`$\frac{0.707}{\sqrt s} \le 0.1$ needs $s \ge 50$. Then Chebyshev gives a $(1 \pm 0.3)$-approximation with probability $\ge 0.89$, and a median of $O(\log\frac1\delta)$ such averages boosts the confidence. (Changing the base from $2$ to $1 + a$ trades memory for accuracy without averaging.)`,
          takeaway: "Average to shrink variance, median to shrink failure probability.",
        },
      ],
    },

    {
      id: "countmin",
      title: "Sizing a count-min sketch",
      level: 2,
      gen: (r) => r.pick([[0.001, 0.01], [0.01, 0.001], [0.0001, 0.05]].map(([eps, delta]) => ({ eps, delta }))),
      prompt: (p) => T`A count-min sketch with width $\lceil e/\eps\rceil$ and depth $\lceil\ln(1/\delta)\rceil$ overestimates any item's count by at most $\eps\cdot(\text{stream length})$ with probability $1 - \delta$. How many counters does it use for $\eps = ${p.eps}$ and $\delta = ${p.delta}$?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => Math.ceil(Math.E / p.eps) * Math.ceil(Math.log(1 / p.delta)) },
      hints: [(p) => T`$e/\eps = ${N(Math.E / p.eps, 5)}$ and $\ln(1/\delta) = ${N(Math.log(1 / p.delta), 3)}$.`],
      solution: (p) => {
        const w = Math.ceil(Math.E / p.eps), d = Math.ceil(Math.log(1 / p.delta));
        return T`Width $${N(w)}$, depth $${d}$: $${N(w * d)}$ counters, independent of the number of distinct items. Why it works: in one row, the expected overcount from colliding items is at most $\|f\|_1/w = \eps\|f\|_1/e$, so by Markov it exceeds $\eps\|f\|_1$ with probability at most $1/e$; taking the minimum over $d$ independent rows fails only if all of them do, $e^{-d} \le \delta$.`;
      },
      takeaway: "Markov per row, independence across rows: width 1/ε, depth log(1/δ).",
    },
  ],
};
