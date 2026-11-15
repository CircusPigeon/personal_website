import { harmonic, poissonPmf, binomTailGE, rng as makeRng } from "../num.js?v=4e31681f51bf";
import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { curves, pairedBars } from "../viz/pics.js?v=4e31681f51bf";
import { controls, stats } from "../widgets.js?v=4e31681f51bf";
import { pow10, fromLog10 } from "../viz/tails.js?v=4e31681f51bf";

const T = String.raw;

// E[draws until every one of k types has appeared twice], via Poissonization:
// k * integral_0^inf 1 - (1 - e^{-u}(1+u))^k du
function doubleDixie(k) {
  const f = (u) => 1 - Math.pow(1 - Math.exp(-u) * (1 + u), k);
  const H = 60, steps = 6000, h = H / steps;
  let s = f(0) + f(H);
  for (let i = 1; i < steps; i++) s += (i % 2 ? 4 : 2) * f(i * h);
  return (k * s * h) / 3;
}

// Pr[Poi(1) <= k]
function poiCdf1(k) {
  let s = 0;
  for (let j = 0; j <= k; j++) s += poissonPmf(1, j);
  return s;
}

// expected length of the longest run of heads in n fair flips (exact DP)
function longestRun(n) {
  let e = 0;
  for (let k = 1; k <= n; k++) {
    let dp = new Float64Array(k);
    dp[0] = 1;
    for (let i = 0; i < n; i++) {
      const nd = new Float64Array(k);
      for (let r = 0; r < k; r++) {
        nd[0] += dp[r] / 2;
        if (r + 1 < k) nd[r + 1] += dp[r] / 2;
      }
      dp = nd;
    }
    const noRun = dp.reduce((a, b) => a + b, 0);
    e += 1 - noRun;
    if (1 - noRun < 1e-12) break;
  }
  return e;
}

const birthdayK = (bits, p) => Math.sqrt(2 * Math.pow(2, bits) * Math.log(1 / (1 - p)));

export default {
  id: "bins",
  name: "Balls, bins & birthdays",
  short: "Balls & bins",
  area: "prob",
  blurb: "The union bound, collisions, coupon collecting and maximum load. The arithmetic behind hashing and load balancing.",
  seeAlso: ["linearity", "poisson", "chernoff", "chebyshev", "hashing"],
  learn: {
    intro: T`Throw $m$ balls independently and uniformly into $n$ bins. Almost every question about hashing, load balancing, sampling and randomized data structures is a question about this experiment, and the answers come in a few characteristic sizes.

    <ul>
      <li>The **first collision** happens after about $\sqrt{\pi n/2} \approx 1.25\sqrt n$ balls. This is the birthday paradox.</li>
      <li>**Every bin is hit** after about $n\ln n$ balls. This is the coupon collector.</li>
      <li>With $m = n$, about $n/e$ bins stay **empty** and the **fullest** bin has about $\ln n/\ln\ln n$ balls. Letting each ball pick the lighter of two random bins drops that to $\ln\ln n/\ln 2 + O(1)$.</li>
    </ul>

    The main tool is the **union bound**, $\Pr[\bigcup_i A_i] \le \sum_i \Pr[A_i]$. It needs no independence, and it is nearly exact when the events are rare. For example, the chance that one of $10$ given people shares your birthday is at most $\frac{10}{365}$, and the exact answer is about $\frac{9.9}{365}$.`,
    facts: [
      { name: "Union bound", tex: T`$$\Pr\Big[\bigcup_i A_i\Big] \le \sum_i \Pr[A_i], \qquad \text{equivalently } \Pr[X \ge 1] \le \E[X] \text{ for a count } X$$`, when: "Sharp when the events are rare and roughly disjoint." },
      { name: "Birthday bound", tex: T`$$\Pr[\text{no collision among } k] = \prod_{i<k}\Big(1 - \frac in\Big) \approx e^{-k^2/(2n)}$$`, when: T`The chance of a collision reaches 50% at $k \approx 1.177\sqrt n$. The expected first collision is at $\approx \sqrt{\pi n/2}$, and the expected number of colliding pairs is $\binom k2/n$.` },
      { name: "Coupon collector", tex: T`$$\E[T] = nH_n = n\ln n + \gamma n + O(1), \qquad \Pr[T > n\ln n + cn] \le e^{-c}$$`, when: T`Here $T$ is the number of balls until every bin is hit, $H_n = 1 + \frac12 + \dots + \frac1n$, and $\gamma \approx 0.577$ is Euler's constant. $T$ is a sum of geometrics with success probabilities $\tfrac nn, \tfrac{n-1}n, \dots, \tfrac1n$.` },
      { name: "Occupancy", tex: T`$$\E[\#\text{empty bins}] = n\Big(1 - \frac1n\Big)^m \approx n e^{-m/n}, \qquad \text{load of a bin} \approx \Poi(m/n)$$`, when: T`Here $\Poi(\lambda)$ is the Poisson distribution with mean $\lambda$. Bin loads are not independent, but they are negatively associated, which roughly means that a full bin makes the others emptier. Chernoff bounds still apply to them.` },
      { name: "Maximum load ($m = n$)", tex: T`$$\max \text{load} = (1+o(1))\frac{\ln n}{\ln\ln n}, \qquad \text{two choices give } \frac{\ln\ln n}{\ln 2} + O(1)$$`, when: "Both hold with high probability, meaning with probability tending to $1$ as $n$ grows. The two-choice result is due to Azar, Broder, Karlin and Upfal." },
    ],
    sections: [
      {
        title: "Worked example, sizing a hash table",
        body: T`You will store $n = 1000$ keys with a good hash function.

        <ul>
          <li><b>With $1000$ buckets.</b> Each bucket is empty with probability $(1 - 1/1000)^{1000} \approx e^{-1}$, so about $368$ are empty. The expected number of colliding pairs is $\binom{1000}{2}/1000 \approx 500$. The longest chain is typically $5$ or $6$.</li>
          <li><b>With $10^6$ buckets.</b> The expected number of colliding pairs is $\binom{1000}{2}/10^6 \approx 0.5$, so a collision happens with probability about $1 - e^{-0.5} \approx 39\%$. A table a thousand times bigger than the data still collides more than a third of the time.</li>
          <li><b>To be collision-free with probability $99\%$.</b> You need $\binom{1000}{2}/m \le 0.01$, so $m \approx 5\times 10^7$, fifty thousand times more buckets than keys.</li>
        </ul>

        That last number is why real hash tables tolerate collisions instead of avoiding them, and why the perfect hashing scheme of Fredman, Komlós and Szemerédi (FKS) uses two levels.`,
      },
      {
        title: T`Why the maximum load is $\ln n/\ln\ln n$`,
        body: T`A given bin gets at least $k$ balls with probability about $\Pr[\Poi(1) \ge k] \approx \frac{1}{e\,k!}$. By the union bound, some bin gets $k$ balls with probability at most $n/k!$, which is small once $k! \gg n$. That means $k\ln k \gtrsim \ln n$, so $k \approx \ln n/\ln\ln n$. Conversely, near that $k$ the expected number of bins with load $k$ is large, and a second moment argument (or Poissonization) shows one exists.

        It grows very slowly. For $n = 10^6$ the maximum load is usually $9$, sometimes $8$ or $10$, and for $n = 10^{12}$ only about $14$.`,
      },
      {
        title: "The power of two choices",
        body: T`Let each ball look at two uniformly random bins and go into the less loaded one. The maximum load drops from about $\frac{\ln n}{\ln\ln n}$ to $\log_2\ln n + O(1)$. At $n = 10^6$ that is $4$ instead of $9$, and at $n = 10^{12}$ it is $5$ instead of $14$.

        <b>Why it works.</b> Let $\beta_i$ be the fraction of bins with load at least $i$. A ball can only land at height $i + 1$ if <i>both</i> of its choices already have load at least $i$, which happens with probability $\beta_i^2$. There are $n$ balls, so about $n\beta_i^2$ of them land that high, and $\beta_{i+1} \lesssim \beta_i^2$. With one choice the same count gives $\beta_{i+1} \lesssim \beta_i/(i+1)$, which only shrinks the fractions by a factorial. Squaring at every level makes them doubly exponentially small instead. Since there are only $n$ balls, $\beta_2 \le \tfrac12$, so $\beta_i \le 2^{-2^{i-2}}$, and that drops below $1/n$ once $2^{i-2} > \log_2 n$, that is at $i \approx \log_2\log_2 n$. Turning this sketch into a proof is the layered induction of Azar, Broder, Karlin and Upfal, which needs a Chernoff bound at each level because $\beta_i$ is random.

        <b>More choices help less.</b> With $d$ choices, $\beta_{i+1} \lesssim \beta_i^d$ and the maximum is $\frac{\ln\ln n}{\ln d} + O(1)$. Going from one choice to two is an exponential improvement, while going from two to four only halves the $\ln\ln n$ term. Vöcking showed that splitting the bins into $d$ groups, taking one choice from each group and breaking ties toward the leftmost group does better still, with maximum $\frac{\ln\ln n}{d\ln\phi_d} + O(1)$, where $\phi_d$ is the growth rate of the $d$-step Fibonacci numbers, so $\phi_2 \approx 1.618$ is the golden ratio.

        <b>Many more balls than bins.</b> With $m \gg n$ balls and one choice, the fullest bin sits about $\sqrt{2(m/n)\ln n}$ above the average, a gap that keeps growing with $m$. With two choices the gap stays $\log_2\ln n + O(1)$ however many balls there are (Berenbrink, Czumaj, Steger and Vöcking). The second choice keeps correcting imbalance as it arises.

        <b>Where it's used.</b> Load balancers that send each request to the less busy of two random servers, two-choice hashing with chains of length $O(\log\log n)$, and cuckoo hashing, which goes further by moving keys between their two cells so that every lookup takes at most two probes.`,
      },
      {
        title: "Why the union bound is often nearly exact",
        body: T`By Bonferroni, $\Pr[\bigcup A_i] \ge \sum_i\Pr[A_i] - \sum_{i<j}\Pr[A_i \cap A_j]$. When $\sum_i \Pr[A_i] = \mu$ is small and the events are close to independent, the correction is about $\mu^2/2$, so the union bound is off by a factor $1 + O(\mu)$. That's why "expected number of bad events" is a good proxy for "probability of a bad event" in the tail.`,
      },
      {
        title: "Common slips",
        body: T`<ul>
          <li><b>A collision with one item versus any pair.</b> Matching one fixed ID takes about $N$ tries. Some pair matching takes only about $\sqrt N$.</li>
          <li><b>$n\ln n$ for small $n$.</b> The coupon collector's exact mean is $nH_n$, and $n\ln n$ undercounts by about $0.58n$.</li>
          <li><b>A union bound above $1$.</b> If $\sum_i\Pr[A_i] \ge 1$ the bound says nothing, which usually means you are below the threshold you are trying to prove.</li>
          <li><b>Treating loads as independent.</b> They are not (they add up to $m$), but they are negatively associated, so upper-tail bounds and union bounds still work.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Throw balls into bins",
      caption: T`Each throw puts a ball in a uniformly random bin, or with two choices on, in the less loaded of two random bins. Watch for the first collision, the first time every bin is hit, the number of empty bins against $n(1-1/n)^m$, and how slowly the maximum grows.`,
      mount(el) {
        const r = makeRng();
        let n = 100, two = false, loads, m, firstColl, allHit, empties;
        const reset = () => { loads = new Array(n).fill(0); m = 0; firstColl = null; allHit = null; empties = n; };
        const throwOne = () => {
          let j = Math.floor(r() * n);
          if (two) { const k = Math.floor(r() * n); if (loads[k] < loads[j]) j = k; }
          if (loads[j] === 0) empties--;
          else if (firstColl == null) firstColl = m + 1;
          loads[j]++;
          m++;
          if (empties === 0 && allHit == null) allHit = m;
        };
        reset();
        controls(el, [
          { id: "n", type: "range", label: "bins n", min: 10, max: 400, step: 10, value: n },
          { id: "two", type: "toggle", label: "two choices", value: false },
          { id: "b1", type: "button", label: "+1 ball", onClick: () => { throwOne(); draw(); } },
          { id: "bn", type: "button", label: "+n balls", primary: true, onClick: () => { for (let i = 0; i < n; i++) throwOne(); draw(); } },
          { id: "ball", type: "button", label: "until all hit", onClick: () => { let g = 0; while (empties > 0 && g++ < 1e6) throwOne(); draw(); } },
          { id: "reset", type: "button", label: "Reset", onClick: () => { reset(); draw(); } },
        ], (v) => { n = v.n; two = v.two; reset(); draw(); });
        const c = chart(el, { height: 220, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [], hover: false });
        const st = stats(el, [
          { id: "m", label: "Balls thrown", sub: true },
          { id: "coll", label: "First collision at", sub: true },
          { id: "empty", label: "Empty bins", sub: true },
          { id: "all", label: "Every bin hit at", sub: true },
          { id: "max", label: "Max load", sub: true },
        ]);
        function draw() {
          const mx = Math.max(1, ...loads);
          c.update({
            x: { min: -0.5, max: n - 0.5, label: "bin", int: true },
            y: { min: 0, max: Math.max(4, mx + 1), label: "balls", int: true },
            series: [{ label: "load", color: "var(--s1)", type: "bars", step: 1, data: loads.map((l, i) => [i, l]) }],
            marks: m ? [{ type: "hline", y: m / n, label: `average ${fmt(m / n, 3)}`, color: "var(--s2)" }] : [],
          });
          st.update({
            m: { value: fmt(m), sub: two ? "two choices" : "one choice" },
            coll: { value: firstColl ?? "–", sub: `expected ≈ ${fmt(Math.sqrt((Math.PI * n) / 2), 3)}` },
            empty: { value: fmt(empties), sub: `predicted ${fmt(n * Math.pow(1 - 1 / n, m), 3)}` },
            all: { value: allHit ?? "–", sub: `n·H_n = ${fmt(n * harmonic(n), 4)}` },
            max: { value: fmt(mx), sub: `ln n / ln ln n = ${fmt(Math.log(n) / Math.log(Math.log(n)), 2)}` },
          });
        }
        draw();
      },
    },
    thumbs: [
      T`Collisions appear at $\sqrt n$ and full coverage at $n\ln n$. A $b$-bit hash collides after about $2^{b/2}$ items.`,
      T`$(1 - 1/n)^n \approx 1/e$, so throwing $n$ balls into $n$ bins misses about $37\%$ of the bins.`,
      T`The last coupon is the expensive one. Collecting the first half takes about $n\ln 2$ draws and the second half about $n\ln n$.`,
      T`For the probability that the maximum of many weakly dependent quantities exceeds a threshold, try "expected number of exceedances" first.`,
    ],
    uses: [
      T`<b>Hashing.</b> Chaining with $n$ keys in $n$ buckets has expected chain length $O(1)$ but longest chain $\Theta(\log n/\log\log n)$. Cuckoo hashing and two-choice hashing exploit the power of two choices.`,
      T`<b>Cryptography.</b> Birthday attacks find collisions in a $b$-bit hash with about $2^{b/2}$ evaluations.`,
      T`<b>Random walks.</b> The cover time of the complete graph is the coupon collector, about $n\ln n$.`,
      T`<b>Distributed systems.</b> Random server assignment, and the two-choices trick in load balancers.`,
    ],
    refs: [
      { title: "Probability and Computing", by: "Michael Mitzenmacher and Eli Upfal", year: 2017, note: T`Chapter 5 covers balls and bins, the birthday problem and the Poisson approximation, and chapter 17 covers two choices and cuckoo hashing.` },
      { title: "The Power of Two Random Choices, a Survey of Techniques and Results", by: "Michael Mitzenmacher, Andréa Richa and Ramesh Sitaraman", year: 2001, note: T`The layered induction and the differential-equation method for two choices, with many variations.` },
    ],
  },

  problems: [
    {
      id: "birthday-ids",
      title: "How many random IDs before a collision?",
      level: 1,
      gen: (r) => ({ bits: r.pick([32, 40, 48]) }),
      prompt: (p) => T`A system assigns each new object a uniformly random $${p.bits}$-bit ID. Roughly how many objects can it create before the probability that two share an ID reaches $1/2$? Use $\Pr[\text{no collision among } k] \approx e^{-k^2/(2N)}$ with $N = 2^{${p.bits}}$.`,
      answer: {
        type: "number", approx: true, tol: 0.02, value: (p) => birthdayK(p.bits, 0.5),
        traps: [
          { value: (p) => Math.pow(2, p.bits / 2), say: T`That's the right order of magnitude, $\sqrt N$, but solve for the constant in $e^{-k^2/2N} = 1/2$.`, tol: 0.03 },
          { value: (p) => Math.pow(2, p.bits - 1), say: T`That's how many you'd need for a collision with one <i>fixed</i> ID. Any pair counts.` },
        ],
      },
      hints: [
        T`Set $e^{-k^2/(2N)} = 1/2$ and solve for $k$.`,
        (p) => T`That gives $k^2 = 2N\ln 2$, so $k = \sqrt{2\ln 2}\cdot\sqrt N \approx 1.18\cdot 2^{${p.bits / 2}}$.`,
      ],
      solution: (p) => T`$k^2/(2N) = \ln 2$, so $k = \sqrt{2\ln 2\cdot N} = 1.177\cdot 2^{${p.bits / 2}} \approx ${N(birthdayK(p.bits, 0.5))}$.

      The approximation comes from the $i$-th object avoiding the previous $i - 1$ with probability $1 - (i-1)/N \approx e^{-(i-1)/N}$, and $\sum_{i<k} i/N \approx k^2/(2N)$. With $${p.bits}$-bit IDs you get only about $${N(birthdayK(p.bits, 0.5), 2)}$ objects before a coin-flip chance of collision, out of $2^{${p.bits}} \approx ${N(2 ** p.bits, 2)}$ possible IDs.`,
      visual: (el) => curves(el, {
        x: { min: 0, max: 4, label: "number of items k, in units of √N" },
        y: { min: 0, max: 1.02, label: "Pr[some collision]" },
        fns: [{ label: "1 − e^(−x²/2)", color: "var(--s1)", f: (x) => 1 - Math.exp((-x * x) / 2) }],
        marks: [{ type: "hline", y: 0.5, label: "50%", color: "var(--ink-3)", width: 1 }, { type: "vline", x: Math.sqrt(2 * Math.LN2), label: "k = 1.177 √N", color: "var(--s2)" }],
      }),
      takeaway: T`Collisions start at about $\sqrt N$, so a $b$-bit hash gives only $b/2$ bits of collision resistance.`,
      followups: [
        {
          id: "birthday-small",
          title: "One in a million",
          teaser: "What if you can only tolerate a one-in-a-million chance of collision?",
          level: 1,
          prompt: (p) => T`Same $${p.bits}$-bit IDs. How many objects can you create while keeping the collision probability at most $10^{-6}$?`,
          answer: { type: "number", approx: true, tol: 0.02, value: (p) => birthdayK(p.bits, 1e-6) },
          hints: [
            T`The collision probability is $1 - e^{-k^2/(2N)}$. For a tiny target, use $1 - e^{-x} \approx x$.`,
            T`So you need $k^2/(2N) \approx 10^{-6}$, that is, $k \approx \sqrt{2N\cdot 10^{-6}}$.`,
          ],
          solution: (p) => T`$k \approx \sqrt{2N\cdot 10^{-6}} = \sqrt{2\cdot 2^{${p.bits}}\cdot 10^{-6}} \approx ${N(birthdayK(p.bits, 1e-6), 3)}$, which is $\sqrt{10^{-6}/\ln 2} \approx 1/833$ of the 50% point. The collision probability grows quadratically in $k$, so asking for a $500{,}000$ times smaller risk shrinks capacity by only about $833$. ${p.bits <= 32 ? "With 32-bit IDs that is under a hundred objects." : ""}`,
          takeaway: T`For small $k$ the collision probability is about $k^2/(2N)$, quadratic in the number of items.`,
        },
        {
          id: "birthday-pairs",
          title: "Counting colliding pairs",
          teaser: "At the square-root point, how many colliding pairs are there on average?",
          level: 1,
          prompt: (p) => T`With $k = 2^{${p.bits / 2}}$ objects and $N = 2^{${p.bits}}$ possible IDs, what is the expected number of pairs of objects with the same ID?`,
          answer: { type: "number", tol: 0.005, value: (p) => (Math.pow(2, p.bits / 2) * (Math.pow(2, p.bits / 2) - 1)) / 2 / Math.pow(2, p.bits) },
          hints: [
            T`Use linearity over the $\binom k2$ pairs. Each pair collides with probability $1/N$.`,
            T`$\binom k2 \approx k^2/2$, and here $k^2 = N$.`,
          ],
          solution: (p) => T`$\binom{k}{2}/N = \frac{k(k-1)}{2k^2} \approx \tfrac12$. The number of colliding pairs is approximately $\Poi(\binom k2/N)$, so an expected $\tfrac12$ colliding pairs goes with a collision probability of about $1 - e^{-1/2} \approx 0.39$.`,
          takeaway: T`The expected number of colliding pairs is $\binom k2/N$, and the probability of any collision is about $1 - e^{-\binom k2/N}$.`,
        },
      ],
    },

    {
      id: "coupons",
      title: "Collecting every face",
      level: 1,
      gen: (r) => ({ k: r.pick([6, 8, 12, 20]) }),
      prompt: (p) => T`You roll a fair $${p.k}$-sided die until every face has appeared at least once. What is the expected number of rolls?`,
      answer: { type: "number", approx: true, tol: 0.005, value: (p) => p.k * harmonic(p.k), traps: [{ value: (p) => p.k * Math.log(p.k), say: T`$n\ln n$ is the leading term. For small $n$ use the exact $nH_n$.` }] },
      hints: [
        T`Split the time into phases. Phase $i$ lasts while you have seen exactly $i - 1$ distinct faces.`,
        (p) => T`In phase $i$ each roll is new with probability $\frac{${p.k} - i + 1}{${p.k}}$, so the phase lasts a geometric number of rolls with mean $\frac{${p.k}}{${p.k} - i + 1}$.`,
        (p) => T`Add up the phase means. The sum is $${p.k}\big(1 + \tfrac12 + \dots + \tfrac1{${p.k}}\big) = ${p.k}H_{${p.k}}$, which you can type as <code>${p.k}*H(${p.k})</code>.`,
      ],
      solution: (p) => T`$$\E[T] = \sum_{i=1}^{${p.k}} \frac{${p.k}}{${p.k} - i + 1} = ${p.k}\Big(1 + \tfrac12 + \dots + \tfrac1{${p.k}}\Big) = ${p.k}H_{${p.k}} \approx ${N(p.k * harmonic(p.k), 4)}.$$
      The phases get longer and longer. The first new face takes $1$ roll, and the last takes $${p.k}$ on average.`,
      check: (p, r) => {
        let s = 0;
        for (let t = 0; t < 4000; t++) {
          const seen = new Set();
          let c = 0;
          while (seen.size < p.k) { seen.add(Math.floor(r() * p.k)); c++; }
          s += c;
        }
        return { value: s / 4000, tol: 0.03 };
      },
      visual: (el, p) => chart(el, {
        height: 210,
        x: { min: 0.4, max: p.k + 0.6, int: true, label: "phase i (waiting for the i-th new face)", name: "phase" },
        y: { min: 0, max: p.k * 1.1, label: "expected rolls in the phase" },
        series: [{ label: "k / (k − i + 1)", color: "var(--s1)", type: "bars", step: 1, data: Array.from({ length: p.k }, (_, i) => [i + 1, p.k / (p.k - i)]) }],
      }),
      takeaway: T`The coupon collector needs $nH_n \approx n\ln n$ draws.`,
      followups: [
        {
          id: "coupons-halves",
          title: "The expensive half",
          teaser: "Which half of the collection costs more?",
          level: 1,
          prompt: () => T`Now there are $100$ coupon types. What is the expected number of draws needed to go from $50$ distinct coupons to all $100$?`,
          answer: { type: "number", approx: true, tol: 0.005, value: () => 100 * harmonic(50) },
          hints: [
            T`Going from $50$ to $100$ covers the phases where $50, 49, \dots, 1$ types are still missing.`,
            T`With $j$ types missing, a draw is new with probability $j/100$, so that phase takes $100/j$ draws on average. Add these for $j = 1, \dots, 50$.`,
          ],
          solution: () => T`$100\,H_{50} \approx ${N(100 * harmonic(50), 4)}$, while the first $50$ coupons take $100(H_{100} - H_{50}) \approx ${N(100 * (harmonic(100) - harmonic(50)), 4)}$ draws. The second half costs about $6.5$ times the first. In general the first half costs about $n\ln 2$ and the second about $n\ln(n/2)$.`,
          takeaway: "Almost all of coupon collecting is waiting for the last few coupons.",
        },
        {
          id: "coupons-double",
          title: "Every face twice",
          teaser: "And if you need to see every face twice?",
          level: 2,
          prompt: (p) => T`Back to the $${p.k}$-sided die. You now roll until every face has appeared at least <b>twice</b>. The expected number of rolls is`,
          answer: {
            type: "choice",
            options: (p) => [T`less than $2\cdot ${p.k}H_{${p.k}} \approx ${N(2 * p.k * harmonic(p.k), 3)}$`, T`exactly $2\cdot ${p.k}H_{${p.k}}$`, T`more than $2\cdot ${p.k}H_{${p.k}}$`],
            correct: () => 0,
            why: [null, T`Once you've collected every face once, many faces have already appeared twice.`, T`Think about how many faces already have a second copy when the first round is complete.`],
          },
          hints: [
            T`In the first pass, most of the time goes into waiting for the last few new faces.`,
            T`While you wait for the last new face, what happens to the faces you have already seen?`,
          ],
          solution: (p) => T`The answer is about $${N(doubleDixie(p.k), 4)}$, well under $${N(2 * p.k * harmonic(p.k), 4)}$. By the time the last face shows up, the others have been seen about $H_{${p.k}}$ times each on average, so most second copies are already in hand. Asymptotically, collecting $r$ copies of each of $n$ coupons takes $n\ln n + (r-1)n\ln\ln n + O(n)$ draws (Newman and Shepp, Erdős and Rényi). Each extra copy costs only $n\ln\ln n$.`,
          takeaway: T`The second copy of everything costs $n\ln\ln n$ extra, not another $n\ln n$.`,
        },
      ],
    },

    {
      id: "empty",
      title: "Empty buckets",
      level: 1,
      gen: (r) => ({ n: r.pick([100, 1000, 10000]) }),
      prompt: (p) => T`You hash $${N(p.n)}$ keys into $${N(p.n)}$ buckets with an ideal random hash function. What fraction of the buckets do you expect to be empty?`,
      answer: { type: "number", approx: true, tol: 0.002, value: (p) => Math.pow(1 - 1 / p.n, p.n) },
      hints: [
        T`A given bucket is missed by one key with probability $1 - 1/n$.`,
        T`It is missed by all $n$ keys with probability $(1 - 1/n)^n$, which is close to $1/e$. By linearity that is also the expected fraction of empty buckets.`,
      ],
      solution: (p) => T`Each bucket is empty with probability $(1 - 1/${N(p.n)})^{${N(p.n)}} \approx ${N(Math.pow(1 - 1 / p.n, p.n), 4)}$, so by linearity that's the expected fraction. As $n$ grows it tends to $1/e \approx 0.3679$.`,
      check: (p, r) => {
        const n = Math.min(p.n, 2000);
        let tot = 0;
        for (let t = 0; t < 200; t++) {
          const hit = new Uint8Array(n);
          for (let i = 0; i < n; i++) hit[Math.floor(r() * n)] = 1;
          tot += n - hit.reduce((a, b) => a + b, 0);
        }
        return { value: tot / (200 * n), tol: 0.02 };
      },
      takeaway: T`$n$ balls in $n$ bins leave about $n/e$ bins empty.`,
      followups: [
        {
          id: "empty-crowded",
          title: "Crowded buckets",
          teaser: "And how many buckets hold two or more keys?",
          level: 1,
          prompt: (p) => T`With the same $${N(p.n)}$ keys and buckets, what fraction of buckets do you expect to hold at least $2$ keys?`,
          answer: { type: "number", approx: true, tol: 0.003, value: (p) => 1 - Math.pow(1 - 1 / p.n, p.n) - Math.pow(1 - 1 / p.n, p.n - 1) },
          hints: [
            T`Take the complement. "At least $2$" means not $0$ and not $1$.`,
            T`$\Pr[\text{exactly one key}] = n\cdot\frac1n(1 - \frac1n)^{n-1}$, which is also close to $1/e$.`,
          ],
          solution: (p) => T`$1 - \Pr[0] - \Pr[1] = 1 - (1-\tfrac1n)^n - (1-\tfrac1n)^{n-1} \approx ${N(1 - Math.pow(1 - 1 / p.n, p.n) - Math.pow(1 - 1 / p.n, p.n - 1), 4)} \to 1 - 2/e \approx 0.264$. A bucket's load is approximately $\Poi(1)$, so about $37\%$ of buckets are empty, $37\%$ hold one key and $26\%$ hold two or more.`,
          takeaway: T`Bucket loads are approximately $\Poi(m/n)$.`,
        },
        {
          id: "empty-cover",
          title: "Until no bucket is empty",
          teaser: "How many keys until you expect no empty bucket at all?",
          level: 2,
          prompt: (p) => T`Still $${N(p.n)}$ buckets. How many keys $m$ do you need before the expected number of empty buckets drops below $1$?`,
          answer: { type: "number", approx: true, tol: 0.002, value: (p) => Math.log(p.n) / -Math.log(1 - 1 / p.n) },
          hints: [
            T`After $m$ keys the expected number of empty buckets is $n(1 - 1/n)^m$.`,
            T`Set that equal to $1$ and take logs. You can use $-\ln(1 - 1/n) \approx 1/n$.`,
          ],
          solution: (p) => T`$m = \frac{\ln n}{-\ln(1 - 1/n)} \approx n\ln n = ${N(Math.log(p.n) / -Math.log(1 - 1 / p.n))}$. This is the coupon-collector threshold again. The expected number of empty buckets is about $ne^{-m/n}$, which crosses $1$ at $m = n\ln n$, and $\Pr[\text{some empty}] \le ne^{-m/n}$ by the union bound.`,
          takeaway: T`Covering all $n$ bins takes $n\ln n$ balls, so occupancy and coupon collecting are the same question.`,
        },
      ],
    },

    {
      id: "runs",
      title: "Long runs of heads",
      level: 2,
      gen: (r) => ({ n: r.pick([1000, 1e6]) }),
      prompt: (p) => T`You flip a fair coin $${N(p.n)}$ times. A run of $k$ heads can start at any of fewer than $${N(p.n)}$ positions, and a given position starts one with probability at most $2^{-k}$. Using the union bound, what is the smallest $k$ for which you can conclude that $\Pr[\text{some run of } k \text{ heads}] \le 0.01$?`,
      answer: { type: "number", int: true, value: (p) => Math.ceil(Math.log2(p.n / 0.01)) },
      hints: [
        (p) => T`The union bound over starting positions needs $${N(p.n)}\cdot 2^{-k} \le 0.01$.`,
        (p) => T`That means $2^k \ge ${N(p.n * 100)}$. Use $2^{10} \approx 10^3$ to find the smallest such $k$.`,
      ],
      solution: (p) => T`$${N(p.n)}\cdot 2^{-k} \le 0.01 \iff 2^k \ge ${N(p.n * 100)} \iff k \ge \log_2(${N(p.n * 100)}) = ${N(Math.log2(p.n * 100), 4)}$. So $k = ${Math.ceil(Math.log2(p.n * 100))}$.

      The same calculation from the other side shows that runs of length about $\log_2 n$ do occur. The longest run in $n$ flips is $\log_2 n + O(1)$ with high probability.`,
      visual: (el, p) => {
        const c = Math.round(Math.log2(p.n)), kStar = Math.ceil(Math.log2(p.n / 0.01));
        const G = (k) => Math.exp(-p.n * Math.pow(2, -(k + 2))); // Pr[longest run <= k], Poisson clumping
        pairedBars(el, {
          a: { label: "Pr[longest run = k]", p: (k) => G(k) - G(k - 1) },
          kmin: Math.max(1, c - 5), kmax: kStar + 1,
          x: { label: `longest run of heads in ${fmt(p.n)} flips (Poisson approximation)` }, y: { label: "probability" },
          marks: [{ type: "vline", x: kStar, label: `union-bound threshold ${kStar}`, color: "var(--s2)" }],
        });
      },
      takeaway: T`The longest run in $n$ fair flips is about $\log_2 n$.`,
      followups: [
        {
          id: "runs-200",
          title: "Spotting fake coin flips",
          teaser: "A classroom classic with real and made-up coin flips.",
          level: 2,
          prompt: () => T`In a classic classroom test, students either flip a real coin $200$ times or invent a sequence of $200$ "random" flips. The expected length of the longest run of heads in $200$ real flips is closest to`,
          answer: {
            type: "choice",
            options: () => ["3", "5", "7", "10"],
            correct: () => 2,
            why: [T`Runs of length $3$ start at a given position with probability $1/16$, and there are 200 positions.`, T`People who invent sequences usually stop at about $4$ or $5$. Real coins do better.`, null, T`$\log_2 200 \approx 7.6$ is the scale. Ten heads in a row happens in only a few percent of sequences.`],
          },
          hints: [
            T`About $n/4$ runs of heads begin somewhere in the sequence, and each has length at least $\ell$ with probability $2^{-(\ell-1)}$.`,
            T`The longest run is near the $\ell$ where the expected number of runs of length at least $\ell$ is about $1$. That is close to $\log_2 n$.`,
          ],
          solution: () => T`The exact expectation (by dynamic programming over the current run length) is $${N(longestRun(200), 3)}$, close to $\log_2 200 - 2/3 \approx 6.98$. People inventing sequences almost never write runs this long because they feel non-random, so a sequence of $200$ "flips" with no run of $6$ or more heads is likely fake.`,
          takeaway: T`The expected longest run of heads in $n$ flips is about $\log_2 n - \tfrac23$.`,
        },
      ],
    },

    {
      id: "maxload",
      title: "The fullest bin",
      level: 2,
      prompt: () => T`Throw $10^6$ balls independently and uniformly into $10^6$ bins. What is the most likely value of the maximum load?`,
      answer: {
        type: "choice",
        options: () => ["4", "9", "14", "20"],
        correct: () => 1,
        why: [T`That's what you get with two choices per ball. With one choice, a bin gets at least $5$ balls with probability about $0.004$, and there are a million bins.`, null, T`Use $\Pr[\text{a bin has at least } k] \approx \Pr[\Poi(1) \ge k]$ and multiply by $10^6$.`, T`$\ln n \approx 13.8$ is an upper bound on the scale, and the true answer is smaller by a $\ln\ln n$ factor.`],
      },
      hints: [
        T`A bin's load is approximately $\Poi(1)$. The expected number of bins with load at least $k$ is about $10^6\Pr[\Poi(1) \ge k]$.`,
        T`$\Pr[\Poi(1) \ge 9] \approx 1.1\times 10^{-6}$ and $\Pr[\Poi(1) \ge 10] \approx 1.1 \times 10^{-7}$. Where does the expected count cross $1$?`,
      ],
      solution: () => {
        const n = 1e6;
        const rows = [7, 8, 9, 10, 11].map((k) => T`$${N(n * (1 - poiCdf1(k - 1)), 3)}$ for $k = ${k}$`);
        return T`The expected number of bins with load at least $k$ is about $10^6\Pr[\Poi(1) \ge k]$, which is ${rows.join(", ")}. Treating the loads as independent Poissons, $\Pr[\max \le k] \approx \Pr[\Poi(1) \le k]^{10^6}$, which gives the distribution below. The maximum is $9$ about half the time and $8$ or $10$ most of the rest, and simulations agree.

        Compare $\ln n/\ln\ln n = ${N(Math.log(n) / Math.log(Math.log(n)), 3)}$. The asymptotic formula has the right growth but a poor constant at practical sizes.`;
      },
      visual: (el) => {
        const n = 1e6, data = [];
        for (let k = 6; k <= 13; k++) data.push([k, Math.pow(poiCdf1(k), n) - Math.pow(poiCdf1(k - 1), n)]);
        chart(el, {
          height: 210,
          x: { min: 5.5, max: 13.5, label: "maximum load, n = 10⁶", name: "max load", int: true },
          y: { min: 0, max: 0.7, label: "probability (Poisson approximation)" },
          series: [{ label: "Pr[max load = k]", color: "var(--s1)", type: "bars", data }],
        });
      },
      takeaway: T`The maximum load with $n$ balls in $n$ bins is $\Theta(\log n/\log\log n)$, which is usually 9 at a million, sometimes 8 or 10.`,
      followups: [
        {
          id: "maxload-two",
          title: "The power of two choices",
          teaser: "Now let each ball look at two bins first.",
          level: 2,
          prompt: () => T`Same $10^6$ balls and bins, but each ball picks two uniformly random bins and goes into the less loaded one (ties broken arbitrarily). Now the maximum load is most likely`,
          answer: {
            type: "choice",
            options: () => ["2", "4", "6", "8"],
            correct: () => 1,
            why: [T`Too small. Even the average load is $1$, and there are many bins with $2$ and $3$.`, null, T`Close, but it's smaller. The maximum is $\ln\ln n/\ln 2 + O(1)$, and $\ln\ln 10^6/\ln 2 \approx 3.7$.`, T`Two choices helps far more than a constant factor.`],
          },
          hints: [
            T`A ball lands at height $i + 1$ only if <i>both</i> of its choices already have load at least $i$.`,
            T`So the fraction of bins with load at least $i$ roughly squares from one level to the next. How many squarings does it take to get from a constant down to $10^{-6}$?`,
          ],
          solution: () => T`The maximum load is $4$ in essentially every run at $n = 10^6$ (try the playground with two choices on). Let $\beta_i$ be the fraction of bins with load at least $i$. A ball lands at height $i+1$ only if <i>both</i> its choices already have load at least $i$, so $\beta_{i+1} \lesssim \beta_i^2$. Squaring at each level means the fractions die off doubly exponentially, and the maximum is $\log_2\ln n + O(1)$.

          Going from one choice to two is an exponential improvement. Going from two to $d$ choices only changes $\log_2$ to $\log_d$.`,
          takeaway: T`With two random choices the maximum load is $\ln\ln n/\ln 2 + O(1)$.`,
        },
        {
          id: "maxload-ten",
          title: "Ten or more",
          teaser: "How often does some bin reach ten?",
          level: 2,
          prompt: () => T`With one choice again, what upper bound does the union bound give on the probability that some bin gets at least $10$ balls? Approximate each bin's load by $\Poi(1)$.`,
          answer: { type: "number", approx: true, tol: 0.1, value: () => 1e6 * binomTailGE(1e6, 1e-6, 10) },
          hints: [
            T`$\Pr[\text{some bin} \ge 10] \le 10^6 \cdot \Pr[\text{one bin} \ge 10]$.`,
            T`$\Pr[\Poi(1) = 10] = e^{-1}/10! \approx 1.01\times10^{-7}$, and the later terms of the tail add only about $10\%$ to it, since each is at most $\tfrac1{11}$ of the one before.`,
          ],
          solution: () => T`$\Pr[\Poi(1) \ge 10] = e^{-1}\big(\tfrac1{10!} + \tfrac1{11!} + \dots\big) \approx 1.11\times10^{-7}$, so the union bound gives $10^6 \cdot 1.11\times 10^{-7} \approx ${N(1e6 * binomTailGE(1e6, 1e-6, 10), 3)}$, about $11\%$. The Poisson approximation of the exact probability is $1 - e^{-0.111} \approx 10.5\%$, so in the tail the union bound is almost an equality. The same estimate at $9$ gives about $1.1$, which says nothing, and that is why the maximum usually sits at $9$.`,
          takeaway: T`$\Pr[\max \ge k] \le n\Pr[\text{one bin} \ge k]$, and in the tail this is nearly an equality.`,
        },
      ],
    },

    {
      id: "twochoice",
      title: "Squaring the tail",
      level: 2,
      prompt: () => T`In the two-choice process, a ball lands at height $i+1$ only if both of its bins already hold at least $i$ balls. So if a fraction $\beta$ of the bins have load at least $i$, only about $\beta^2$ of them reach load $i + 1$. Start from $\beta = \tfrac12$ and square once per level. After how many levels does $\beta$ first drop below $10^{-6}$?`,
      answer: { type: "number", int: true, value: () => 5 },
      hints: [
        T`Write $\beta$ as a power of $2$. After $k$ squarings, $\beta = 2^{-2^k}$.`,
        T`You need $2^{2^k} > 10^6 \approx 2^{20}$, so $2^k > 20$.`,
      ],
      solution: () => T`The values are $\tfrac14, \tfrac1{16}, \tfrac1{256}, \tfrac{1}{65536} \approx 1.5\times 10^{-5}$, and then $2^{-32} \approx 2.3\times 10^{-10}$. So it takes $5$ levels. In general it takes about $\log_2\log_2 n$ levels to get below $1/n$, because the exponent doubles at each level. With one choice the fraction only shrinks by a factor of about $i$ at level $i$, which takes $\frac{\ln n}{\ln\ln n}$ levels.

      The chart shows both tails in a simulation of $10^5$ balls in $10^5$ bins. The one-choice tail bends down gently, and the two-choice tail falls off a cliff.`,
      visual: (el) => {
        const r = makeRng(4), n = 100000;
        const one = new Int32Array(n), two = new Int32Array(n);
        for (let b = 0; b < n; b++) {
          one[(r() * n) | 0]++;
          const j = (r() * n) | 0, k = (r() * n) | 0;
          two[two[k] < two[j] ? k : j]++;
        }
        const tail = (loads) => {
          const mx = Math.max(...loads), out = [];
          for (let i = 1; i <= mx; i++) { let c = 0; for (const l of loads) if (l >= i) c++; out.push([i, Math.log10(c / n)]); }
          return out;
        };
        chart(el, {
          height: 240,
          x: { min: 0.5, max: 9.5, int: true, label: "load i", name: "load" },
          y: { min: -5.3, max: 0.2, label: "fraction of bins with load at least i", ticks: [0, -1, -2, -3, -4, -5], fmt: (v) => pow10(Math.round(v)), tipFmt: fromLog10 },
          series: [
            { label: "one choice", color: "var(--s2)", width: 2.5, data: tail(one) },
            { label: "two choices", color: "var(--s1)", width: 2.5, data: tail(two) },
          ],
        });
      },
      takeaway: T`Two choices square the tail at every level, so the maximum load is $\log_2\ln n + O(1)$.`,
      followups: [
        {
          id: "twochoice-start",
          title: "Where the squaring starts",
          teaser: "Something has to make the fraction small first.",
          level: 1,
          prompt: () => T`The squaring argument needs a starting level where the fraction is already small. After $n$ balls go into $n$ bins, by any process at all, at most what fraction of the bins can hold at least $4$ balls?`,
          answer: { type: "number", value: () => 0.25, traps: [{ value: () => 1 / 16, say: "No randomness is needed, and none is used. Count the balls." }] },
          hints: [T`Each bin with at least $4$ balls uses up $4$ of the $n$ balls.`],
          solution: () => T`If $m$ bins hold at least $4$ balls each, they hold at least $4m$ balls between them, so $4m \le n$ and $m \le n/4$. In general at most $n/i$ bins can have load $i$ or more. That plain counting bound gives a starting level with $\beta_i \le \tfrac1i$, and from there the two-choice process squares the fraction at every level. The standard proof starts this way at load $6$ and then has to check that the squaring holds with high probability, not just on average.`,
          takeaway: T`With $n$ balls in $n$ bins, at most $n/i$ bins can have load $i$ or more, whatever the process.`,
        },
        {
          id: "twochoice-d",
          title: "More than two choices",
          teaser: "If two choices are good, are four much better?",
          level: 2,
          prompt: () => T`With $d$ choices, a ball reaches height $i + 1$ only if all $d$ of its bins have load at least $i$, so the tail goes from $\beta$ to about $\beta^d$ per level. Compared with two choices, four choices`,
          answer: {
            type: "choice",
            options: () => ["halve the whole maximum load", T`halve the $\log\log n$ term of the maximum load`, "make the maximum load bounded by a constant", "don't help at all"],
            correct: () => 1,
            why: [T`Only the $\log\log n$ term depends on $d$. The additive constant doesn't shrink.`, null, T`With $d$ choices the maximum still grows like $\frac{\ln\ln n}{\ln d}$.`, T`They do help, just much less than the first extra choice did.`],
          },
          hints: [
            T`After $k$ levels, $\beta \approx 2^{-d^k}$. You need $d^k \approx \log_2 n$.`,
            T`So $k \approx \log_d\log_2 n = \frac{\ln\log_2 n}{\ln d}$. Compare $d = 2$ with $d = 4$, using $\ln 4 = 2\ln 2$.`,
          ],
          solution: () => T`With $d$ choices it takes about $\frac{\ln\ln n}{\ln d}$ levels, and $\ln 4 = 2\ln 2$, so four choices halve that term. Going from one choice to two changed $\frac{\ln n}{\ln\ln n}$ into $\frac{\ln\ln n}{\ln 2}$, an exponential improvement. Going from two to four is only a factor of $2$ on an already tiny term. That's why real systems almost always use exactly two choices, since each extra choice costs a probe.`,
          takeaway: T`$d$ choices give maximum load $\frac{\ln\ln n}{\ln d} + O(1)$, and the second choice does almost all the work.`,
        },
        {
          id: "twochoice-heavy",
          title: "Many more balls than bins",
          teaser: "Does the advantage survive when the bins are heavily loaded?",
          level: 2,
          prompt: () => T`Now throw $m = 1000n$ balls into $n$ bins, with two choices per ball. As $m$ grows with $n$ fixed, how far above the average $m/n$ is the fullest bin?`,
          answer: {
            type: "choice",
            options: () => [T`about $\sqrt{(m/n)\ln n}$, growing with $m$`, T`about $\log_2\ln n$, whatever $m$ is`, T`about $\tfrac12(m/n)$`, T`exactly $0$, since the loads even out`],
            correct: () => 1,
            why: [T`That's the gap with one choice. The second choice keeps correcting imbalance.`, null, T`That would be a constant fraction of all the balls.`, T`Randomness always leaves some imbalance.`],
          },
          hints: [
            T`With one choice, a bin's load is $\Bin(m, 1/n)$, which spreads out like $\sqrt{m/n}$, so the gap grows with $m$.`,
            T`With two choices, a bin that has fallen behind is the one that gets picked. Can the gap keep growing?`,
          ],
          solution: () => T`With two choices the gap between the fullest bin and the average stays $\log_2\ln n + O(1)$ no matter how many balls are thrown (Berenbrink, Czumaj, Steger and Vöcking). With one choice it is about $\sqrt{2(m/n)\ln n}$, which for $m = 1000n$ and $n = 10^6$ is about $166$ balls. The second choice acts like a restoring force. Whenever a bin falls behind, it gets picked more often and catches up.`,
          takeaway: T`With two choices the imbalance stays about $\log\log n$, however heavily loaded the bins are.`,
        },
      ],
    },

    {
      id: "cuckoo",
      title: "Cuckoo hashing",
      level: 2,
      gen: (r) => ({ c: r.pick([5, 6, 8]) }),
      prompt: (p) => T`Cuckoo hashing gives each key two possible cells and stores it in one of them, moving other keys to their other cell when needed. Draw a graph whose vertices are the cells, with one edge per key joining its two cells. One connected piece of this graph has $${p.c}$ cells. At most how many keys whose cells lie in this piece can be stored at once?`,
      answer: { type: "number", int: true, value: (p) => p.c },
      hints: [
        T`Each key must sit in one of its two cells, and each cell holds at most one key. So you are picking one endpoint of every edge, with no vertex picked twice.`,
        T`A piece with $c$ vertices can't absorb more than $c$ edges. Can it always absorb exactly $c$?`,
      ],
      solution: (p) => T`At most $${p.c}$, since each stored key uses up a cell. And $${p.c}$ keys do fit when the piece has exactly one cycle. Point the edges of the cycle the same way around it and every other edge away from the cycle, and each cell receives exactly one key. So an insertion fails exactly when some piece ends up with more keys than cells, that is with two cycles.`,
      takeaway: "Cuckoo hashing succeeds exactly when every component of the cuckoo graph has at most as many keys as cells.",
      followups: [
        {
          id: "cuckoo-lookup",
          title: "The payoff",
          teaser: "Why bother moving keys around?",
          level: 1,
          prompt: () => T`How many cells does a lookup in cuckoo hashing check in the worst case?`,
          answer: { type: "choice", options: () => ["1", "2", T`$O(\log\log n)$`, T`$O(\log n)$`], correct: () => 1, why: [T`The key might be in either of its two cells.`, null, T`That's two-choice hashing with chains. Cuckoo hashing does better.`, T`That's the longest chain with plain chaining.`] },
          hints: [T`Where can a key possibly be stored?`],
          solution: () => T`Every key sits in one of its two cells, so a lookup checks two cells and stops. That's a worst-case guarantee, not an average. Insertions do the extra work, moving keys along a path in the cuckoo graph, and take $O(1)$ expected time while the table is below its load threshold.`,
          takeaway: "Cuckoo hashing moves the work from lookups to insertions.",
        },
        {
          id: "cuckoo-load",
          title: "How full can it get?",
          teaser: "When do two-cycle components start to appear?",
          level: 2,
          prompt: () => T`The table has $2m$ cells in total (two tables of $m$ cells each), and the keys' cells are random. Roughly how many keys can cuckoo hashing hold before failures become likely?`,
          answer: { type: "choice", options: () => [T`about $m/2$, a quarter of the cells`, T`about $m$, half of the cells`, T`about $2m$, all of the cells`, T`about $m\log m$`], correct: () => 1, why: [T`It can go further than that before components with two cycles appear.`, null, T`Well before that, the cuckoo graph has components with more keys than cells.`, T`There are only $2m$ cells.`] },
          hints: [
            T`The cuckoo graph is a random graph on $2m$ vertices with one edge per key. Components with two cycles appear once a giant component forms.`,
            T`A random graph gets a giant component when its average degree passes $1$, and here the average degree is $2\cdot(\text{keys})/(2m)$.`,
          ],
          solution: () => T`With $n$ keys the average degree is $n/m$, and the giant component, full of cycles, appears at $n \approx m$. Below $(1 - \eps)m$ keys every component has at most one cycle with high probability, so all insertions succeed. So plain cuckoo hashing fills only half its cells. Giving each key more choices, or letting each cell hold a few keys, pushes the usable load above $90\%$.`,
          takeaway: "Two-choice cuckoo hashing works up to about half full, the random-graph giant-component threshold.",
        },
      ],
    },
    {
      id: "triple",
      title: "Three people, one birthday",
      level: 2,
      prompt: () => T`People have independent uniform birthdays among $365$ days. With how many people does the expected number of triples of people who all share one birthday reach $1$?`,
      answer: {
        type: "number", approx: true,
        value: () => { let k = 3; while ((k * (k - 1) * (k - 2)) / 6 / 365 ** 2 < 1) k += 0.01; return k; },
        traps: [{ value: () => 28, say: "That's for pairs. Triples need many more people." }],
      },
      hints: [T`A given triple shares a birthday with probability $\frac{1}{365^2}$.`, T`So you need $\binom k3 \approx \frac{k^3}{6} = 365^2$.`],
      solution: () => T`$k \approx (6\cdot365^2)^{1/3} \approx 93$, or about $94$ solving $\binom k3 = 365^2$ exactly, compared with about $28$ for pairs. In general $j$-way collisions among $k$ throws into $N$ bins start when $k \approx N^{1 - 1/j}$, which is why multicollisions in hash functions cost much more than collisions.`,
      takeaway: T`$j$-way collisions in $N$ bins appear around $N^{1 - 1/j}$ throws.`,
    },
    {
      id: "chainsquares",
      title: "Squared chain lengths",
      level: 2,
      gen: (r) => ({ n: r.pick([1000, 1000000]) }),
      prompt: (p) => T`You hash $n = ${N(p.n)}$ keys into $n$ buckets with an ideal random hash function. Let $L_i$ be the number of keys in bucket $i$. What is $\E\big[\sum_iL_i^2\big]$?`,
      answer: { type: "number", int: true, value: (p) => 2 * p.n - 1, traps: [{ value: (p) => p.n, say: "Each bucket holds one key on average, but squaring weights the crowded buckets more." }] },
      hints: [T`$\sum_iL_i^2$ counts ordered pairs of keys, a key with itself included, that land in the same bucket.`, T`There are $n$ pairs of a key with itself, and $n(n - 1)$ ordered pairs of distinct keys, each colliding with probability $\frac1n$.`],
      solution: (p) => T`$n + n(n - 1)\cdot\frac1n = 2n - 1 = ${N(2 * p.n - 1)}$. This is what FKS perfect hashing pays. It stores bucket $i$ in a collision-free table of size $L_i^2$, so the expected total space is under $2n$, and by Markov a random first-level hash keeps it under $4n$ with probability at least $\tfrac12$.`,
      takeaway: T`$\sum_iL_i^2$ counts colliding ordered pairs, so its expectation is $2n - 1$.`,
      check: (p, r) => {
        if (p.n > 1000) return { value: 2 * p.n - 1, tol: 1e-9 };
        let tot = 0;
        const m = 3000, L = new Int32Array(p.n);
        for (let t = 0; t < m; t++) { L.fill(0); for (let k = 0; k < p.n; k++) L[Math.floor(r() * p.n)]++; let s = 0; for (let i = 0; i < p.n; i++) s += L[i] * L[i]; tot += s; }
        return { value: tot / m, tol: 0.01 };
      },
    },
    {
      id: "birthdaytime",
      title: "When does the first shared birthday arrive?",
      level: 3,
      prompt: () => T`People enter a room one at a time, with independent birthdays uniform over $365$ days. On average, how many people enter until two share a birthday, counting the person who completes the pair?`,
      answer: {
        type: "number", approx: true,
        value: () => { let s = 0, q = 1; for (let k = 0; k <= 365; k++) { s += q; q *= 1 - k / 365; } return s; },
        traps: [{ value: () => 23, say: "That's the median, where the chance of a shared birthday first passes 1/2. The mean is a little larger." }],
      },
      hints: [
        T`If $T$ is the arrival that completes the first pair, $\E[T] = \sum_{k\ge0}\Pr[T > k]$, and $T > k$ means the first $k$ birthdays are distinct.`,
        T`$\Pr[\text{first } k \text{ distinct}] \approx e^{-k^2/730}$, and $\sum_k e^{-k^2/2N} \approx \int_0^\infty e^{-x^2/2N}dx = \sqrt{\pi N/2}$.`,
      ],
      solution: () => T`$\sqrt{\pi\cdot365/2} \approx 23.9$, and the exact sum $\sum_k\prod_{j<k}(1 - j/365)$ is about $24.6$. Ramanujan found the correction, $\E[T] = \sqrt{\pi N/2} + \tfrac23 + O(1/\sqrt N)$. The same $\sqrt{\pi N/2}$ is the expected running time of Pollard's rho method and of generic collision attacks on hash functions.`,
      takeaway: T`The first collision among $N$ values arrives after about $\sqrt{\pi N/2}$ draws on average.`,
      check: (p, r) => { let tot = 0; const m = 100000; for (let t = 0; t < m; t++) { const seen = new Uint8Array(365); let k = 0; for (;;) { k++; const b = Math.floor(r() * 365); if (seen[b]) break; seen[b] = 1; } tot += k; } return { value: tot / m, tol: 0.01 }; },
    },
  ],
};
