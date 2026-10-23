import { harmonic, poissonPmf, binomTailGE, rng as makeRng } from "../num.js?v=6062a1f3a54a";
import { fmtTex as N, fmt } from "../format.js?v=6062a1f3a54a";
import { chart } from "../plot.js?v=6062a1f3a54a";
import { curves, pairedBars } from "../viz/pics.js?v=6062a1f3a54a";
import { controls, stats } from "../widgets.js?v=6062a1f3a54a";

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
  blurb: "The union bound, collisions, coupon collecting and maximum load: the arithmetic behind hashing and load balancing.",
  seeAlso: ["linearity", "poisson", "chernoff", "chebyshev"],
  learn: {
    intro: T`Throw $m$ balls independently and uniformly into $n$ bins. Almost every question about hashing, load balancing, sampling and randomized data structures is a question about this experiment, and the answers come in a few characteristic sizes:

    <ul>
      <li>The **first collision** happens after about $\sqrt{\pi n/2} \approx 1.25\sqrt n$ balls (the birthday paradox).</li>
      <li>**Every bin is hit** after about $n\ln n$ balls (coupon collector).</li>
      <li>With $m = n$, about $n/e$ bins stay **empty** and the **fullest** bin has about $\ln n/\ln\ln n$ balls. Letting each ball pick the lighter of two random bins drops that to $\ln\ln n/\ln 2 + O(1)$.</li>
    </ul>

    The main tool is the **union bound**, $\Pr[\bigcup_i A_i] \le \sum_i \Pr[A_i]$, which needs no independence and is surprisingly sharp when the events are rare.`,
    facts: [
      { name: "Union bound", tex: T`$$\Pr\Big[\bigcup_i A_i\Big] \le \sum_i \Pr[A_i], \qquad \text{equivalently } \Pr[X \ge 1] \le \E[X] \text{ for a count } X$$`, when: "Sharp when the events are rare and roughly disjoint." },
      { name: "Birthday bound", tex: T`$$\Pr[\text{no collision among } k] = \prod_{i<k}\Big(1 - \frac in\Big) \approx e^{-k^2/(2n)}$$`, when: T`50% at $k \approx 1.177\sqrt n$; expected first collision at $\approx \sqrt{\pi n/2}$; expected colliding pairs $\binom k2/n$.` },
      { name: "Coupon collector", tex: T`$$\E[T] = nH_n = n\ln n + \gamma n + O(1), \qquad \Pr[T > n\ln n + cn] \le e^{-c}$$`, when: T`Sum of geometrics with success probabilities $\tfrac nn, \tfrac{n-1}n, \dots, \tfrac1n$.` },
      { name: "Occupancy", tex: T`$$\E[\#\text{empty bins}] = n\Big(1 - \frac1n\Big)^m \approx n e^{-m/n}, \qquad \text{load of a bin} \approx \Poi(m/n)$$`, when: "Bin loads are not independent, but they are negatively associated, so Chernoff bounds still apply to them." },
      { name: "Maximum load ($m = n$)", tex: T`$$\max \text{load} = (1+o(1))\frac{\ln n}{\ln\ln n}, \qquad \text{two choices: } \frac{\ln\ln n}{\ln 2} + O(1)$$`, when: "With high probability. Two choices is Azar–Broder–Karlin–Upfal." },
    ],
    sections: [
      {
        title: "Why the maximum load is ln n / ln ln n",
        body: T`A given bin gets at least $k$ balls with probability about $\Pr[\Poi(1) \ge k] \approx \frac{1}{e\,k!}$. By the union bound, some bin gets $k$ balls with probability at most $n/k!$, which is small once $k! \gg n$, i.e. $k\ln k \gtrsim \ln n$, i.e. $k \approx \ln n/\ln\ln n$. Conversely, near that $k$ the expected number of bins with load $k$ is large and a second moment argument (or Poissonization) shows one exists.

        Note how slowly it grows: for $n = 10^6$ the max load is usually $9$ or $10$, and for $n = 10^{12}$ only about $14$.`,
      },
      {
        title: "Why the union bound is often nearly exact",
        body: T`$\Pr[\bigcup A_i] \ge \sum_i\Pr[A_i] - \sum_{i<j}\Pr[A_i \cap A_j]$ (Bonferroni). When $\sum_i \Pr[A_i] = \mu$ is small and the events are close to independent, the correction is about $\mu^2/2$, so the union bound is off by a factor $1 + O(\mu)$. That's why "expected number of bad events" is a good proxy for "probability of a bad event" in the tail.`,
      },
    ],
    playground: {
      title: "Throw balls into bins",
      caption: T`Each throw puts a ball in a uniformly random bin (or, with two choices on, in the less loaded of two random bins). Watch for the first collision, the first time every bin is hit, the number of empty bins against $n(1-1/n)^m$, and how slowly the maximum grows.`,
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
      T`Collisions appear at $\sqrt n$, full coverage at $n\ln n$. A $b$-bit hash collides after about $2^{b/2}$ items.`,
      T`$(1 - 1/n)^n \approx 1/e$: throwing $n$ balls into $n$ bins misses about $37\%$ of the bins.`,
      T`The last coupon is the expensive one: collecting the first half takes about $n\ln 2$ draws, the second half about $n\ln n$.`,
      T`For the probability that the maximum of many weakly dependent quantities exceeds a threshold, try "expected number of exceedances" first.`,
    ],
    uses: [
      T`<b>Hashing:</b> chaining with $n$ keys in $n$ buckets has expected chain length $O(1)$ but longest chain $\Theta(\log n/\log\log n)$; cuckoo hashing and two-choice hashing exploit the power of two choices.`,
      T`<b>Cryptography:</b> birthday attacks find collisions in a $b$-bit hash with $\approx 2^{b/2}$ evaluations.`,
      T`<b>Random walks:</b> cover time of the complete graph is the coupon collector, $\approx n\ln n$.`,
      T`<b>Distributed systems:</b> random server assignment and the two-choices trick (e.g. in load balancers).`,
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
          { value: (p) => Math.pow(2, p.bits / 2), say: T`Right order of magnitude ($\sqrt N$), but solve for the constant: $e^{-k^2/2N} = 1/2$.`, tol: 0.03 },
          { value: (p) => Math.pow(2, p.bits - 1), say: T`That's how many you'd need for a collision with one <i>fixed</i> ID. Any pair counts.` },
        ],
      },
      hints: [T`Set $e^{-k^2/(2N)} = 1/2$ and solve for $k$.`],
      solution: (p) => T`$k^2/(2N) = \ln 2$, so $k = \sqrt{2\ln 2\cdot N} = 1.177\cdot 2^{${p.bits / 2}} \approx ${N(birthdayK(p.bits, 0.5))}$.

      Where the approximation comes from: the $i$-th object avoids the previous $i - 1$ with probability $1 - (i-1)/N \approx e^{-(i-1)/N}$, and $\sum_{i<k} i/N \approx k^2/(2N)$. With $${p.bits}$-bit IDs you get only about $${N(birthdayK(p.bits, 0.5), 2)}$ objects before a coin-flip chance of collision, out of $2^{${p.bits}} \approx ${N(2 ** p.bits, 2)}$ possible IDs.`,
      visual: (el) => curves(el, {
        x: { min: 0, max: 4, label: "number of items k, in units of √N" },
        y: { min: 0, max: 1.02, label: "Pr[some collision]" },
        fns: [{ label: "1 − e^(−x²/2)", color: "var(--s1)", f: (x) => 1 - Math.exp((-x * x) / 2) }],
        marks: [{ type: "hline", y: 0.5, label: "50%", color: "var(--ink-3)", width: 1 }, { type: "vline", x: Math.sqrt(2 * Math.LN2), label: "k = 1.177 √N", color: "var(--s2)" }],
      }),
      takeaway: T`Collisions start at $\approx\sqrt N$: a $b$-bit hash gives only $b/2$ bits of collision resistance.`,
      followups: [
        {
          id: "birthday-small",
          title: "One in a million",
          teaser: "What if you can only tolerate a one-in-a-million chance of collision?",
          level: 1,
          prompt: (p) => T`Same $${p.bits}$-bit IDs. How many objects can you create while keeping the collision probability at most $10^{-6}$?`,
          answer: { type: "number", approx: true, tol: 0.02, value: (p) => birthdayK(p.bits, 1e-6) },
          hints: [T`For small $p$, $1 - e^{-x} \approx x$, so you need $k^2/(2N) \approx 10^{-6}$.`],
          solution: (p) => T`$k \approx \sqrt{2N\cdot 10^{-6}} = \sqrt{2\cdot 2^{${p.bits}}\cdot 10^{-6}} \approx ${N(birthdayK(p.bits, 1e-6), 3)}$, which is $\sqrt{10^{-6}/\ln 2} \approx 1/833$ of the 50% point. The collision probability grows quadratically in $k$, so asking for a $500{,}000$ times smaller risk shrinks capacity by only about $833$. ${p.bits <= 32 ? "With 32-bit IDs that is under a hundred objects." : ""}`,
          takeaway: T`Collision probability $\approx k^2/(2N)$ for small $k$: quadratic in the number of items.`,
        },
        {
          id: "birthday-pairs",
          title: "Counting colliding pairs",
          teaser: "At the square-root point, how many colliding pairs are there on average?",
          level: 1,
          prompt: (p) => T`With $k = 2^{${p.bits / 2}}$ objects and $N = 2^{${p.bits}}$ possible IDs, what is the expected number of pairs of objects with the same ID?`,
          answer: { type: "number", tol: 0.005, value: (p) => (Math.pow(2, p.bits / 2) * (Math.pow(2, p.bits / 2) - 1)) / 2 / Math.pow(2, p.bits) },
          hints: [T`Linearity over the $\binom k2$ pairs, each colliding with probability $1/N$.`],
          solution: (p) => T`$\binom{k}{2}/N = \frac{k(k-1)}{2k^2} \approx \tfrac12$. The expected number of collisions is about $\tfrac12$ exactly when the collision probability is around $1 - e^{-1/2} \approx 0.39$: the number of colliding pairs is approximately $\Poi(\binom k2/N)$.`,
          takeaway: T`Expected colliding pairs $\binom k2/N$; probability of any collision $\approx 1 - e^{-\binom k2/N}$.`,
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
      hints: [T`Split the time into phases: phase $i$ lasts while you have seen exactly $i - 1$ distinct faces.`, (p) => T`In phase $i$ each roll is new with probability $\frac{${p.k} - i + 1}{${p.k}}$, so the phase lasts a geometric number of rolls with mean $\frac{${p.k}}{${p.k} - i + 1}$.`],
      solution: (p) => T`$$\E[T] = \sum_{i=1}^{${p.k}} \frac{${p.k}}{${p.k} - i + 1} = ${p.k}\Big(1 + \tfrac12 + \dots + \tfrac1{${p.k}}\Big) = ${p.k}H_{${p.k}} \approx ${N(p.k * harmonic(p.k), 4)}.$$
      The phases get longer and longer: the first new face takes $1$ roll, the last takes $${p.k}$ on average.`,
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
      takeaway: T`Coupon collector: $nH_n \approx n\ln n$.`,
      followups: [
        {
          id: "coupons-halves",
          title: "The expensive half",
          teaser: "Which half of the collection costs more?",
          level: 1,
          prompt: () => T`Now there are $100$ coupon types. What is the expected number of draws needed to go from $50$ distinct coupons to all $100$?`,
          answer: { type: "number", approx: true, tol: 0.005, value: () => 100 * harmonic(50) },
          hints: [T`Only the last 50 phases: $\sum_{j=1}^{50} 100/j$.`],
          solution: () => T`$100\,H_{50} \approx ${N(100 * harmonic(50), 4)}$, while the first $50$ coupons take $100(H_{100} - H_{50}) \approx ${N(100 * (harmonic(100) - harmonic(50)), 4)}$ draws. The second half costs about $6.5$ times the first. In general the first half costs $\approx n\ln 2$ and the second $\approx n\ln(n/2)$.`,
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
          solution: (p) => T`The answer is about $${N(doubleDixie(p.k), 4)}$, well under $${N(2 * p.k * harmonic(p.k), 4)}$. By the time the last face shows up, the others have been seen about $H_{${p.k}}$ times each on average, so most second copies are already in hand. Asymptotically, collecting $r$ copies of each of $n$ coupons takes $n\ln n + (r-1)n\ln\ln n + O(n)$ draws (Newman–Shepp, Erdős–Rényi): each extra copy costs only $n\ln\ln n$.`,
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
      hints: [T`A given bucket is missed by one key with probability $1 - 1/n$.`],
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
      takeaway: T`$n$ balls in $n$ bins: $\approx n/e$ empty.`,
      followups: [
        {
          id: "empty-crowded",
          title: "Crowded buckets",
          teaser: "And how many buckets hold two or more keys?",
          level: 1,
          prompt: (p) => T`With the same $${N(p.n)}$ keys and buckets, what fraction of buckets do you expect to hold at least $2$ keys?`,
          answer: { type: "number", approx: true, tol: 0.003, value: (p) => 1 - Math.pow(1 - 1 / p.n, p.n) - Math.pow(1 - 1 / p.n, p.n - 1) },
          hints: [T`$\Pr[\text{exactly one key}] = n\cdot\frac1n(1 - \frac1n)^{n-1}$.`],
          solution: (p) => T`$1 - \Pr[0] - \Pr[1] = 1 - (1-\tfrac1n)^n - (1-\tfrac1n)^{n-1} \approx ${N(1 - Math.pow(1 - 1 / p.n, p.n) - Math.pow(1 - 1 / p.n, p.n - 1), 4)} \to 1 - 2/e \approx 0.264$. A bucket's load is approximately $\Poi(1)$: empty $37\%$, one key $37\%$, two or more $26\%$.`,
          takeaway: T`Bucket loads are approximately $\Poi(m/n)$.`,
        },
        {
          id: "empty-cover",
          title: "Until no bucket is empty",
          teaser: "How many keys until you expect no empty bucket at all?",
          level: 2,
          prompt: (p) => T`Still $${N(p.n)}$ buckets. How many keys $m$ do you need before the expected number of empty buckets drops below $1$?`,
          answer: { type: "number", approx: true, tol: 0.002, value: (p) => Math.log(p.n) / -Math.log(1 - 1 / p.n) },
          hints: [T`Solve $n(1 - 1/n)^m = 1$ for $m$.`],
          solution: (p) => T`$m = \frac{\ln n}{-\ln(1 - 1/n)} \approx n\ln n = ${N(Math.log(p.n) / -Math.log(1 - 1 / p.n))}$. This is the coupon-collector threshold again: the expected number of empty buckets is $\approx ne^{-m/n}$, which crosses $1$ at $m = n\ln n$, and $\Pr[\text{some empty}] \le ne^{-m/n}$ by the union bound.`,
          takeaway: T`Covering all $n$ bins takes $n\ln n$ balls: occupancy and coupon collecting are the same question.`,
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
        why: [T`That's what you get with two choices per ball. With one choice, a bin gets $\ge 5$ balls with probability $\approx 0.004$; there are a million bins.`, null, T`Use $\Pr[\text{a bin has} \ge k] \approx \Pr[\Poi(1) \ge k]$ and multiply by $10^6$.`, T`$\ln n \approx 13.8$ is an upper bound on the scale; the true answer is smaller by a $\ln\ln n$ factor.`],
      },
      hints: [T`A bin's load is approximately $\Poi(1)$. The expected number of bins with load $\ge k$ is about $10^6\Pr[\Poi(1) \ge k]$.`, T`$\Pr[\Poi(1) \ge 9] \approx 1.0\times 10^{-6}$ and $\Pr[\Poi(1) \ge 10] \approx 1.1 \times 10^{-7}$.`],
      solution: () => {
        const n = 1e6;
        const rows = [7, 8, 9, 10, 11].map((k) => T`$k = ${k}$: $${N(n * (1 - poiCdf1(k - 1)), 3)}$`);
        return T`The expected number of bins with load at least $k$ is about $10^6\Pr[\Poi(1) \ge k]$: ${rows.join(", ")}. Treating the loads as independent Poissons, $\Pr[\max \le k] \approx \Pr[\Poi(1) \le k]^{10^6}$, which gives the distribution below: the maximum is $9$ about half the time, $8$ or $10$ most of the rest. (Simulations agree.)

        Compare $\ln n/\ln\ln n = ${N(Math.log(n) / Math.log(Math.log(n)), 3)}$: the asymptotic formula has the right growth but a poor constant at practical sizes.`;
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
      takeaway: T`Max load with $n$ balls in $n$ bins is $\Theta(\log n/\log\log n)$, in practice 9 or 10 at a million.`,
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
            why: [T`Too small: even the average load is $1$, and there are many bins with $2$ and $3$.`, null, T`Close, but it's smaller: the maximum is $\ln\ln n/\ln 2 + O(1)$, and $\ln\ln 10^6/\ln 2 \approx 3.7$.`, T`Two choices helps far more than a constant factor.`],
          },
          solution: () => T`The maximum load is $4$ in essentially every run at $n = 10^6$ (try the playground with two choices on). The theory: let $\beta_i$ be the fraction of bins with load $\ge i$. A ball lands at height $\ge i+1$ only if <i>both</i> its choices already have load $\ge i$, so $\beta_{i+1} \lesssim \beta_i^2$. Squaring at each level means the fractions die off doubly exponentially, and the maximum is $\log_2\ln n + O(1)$.

          One choice to two is an exponential improvement; two to $d$ choices only changes $\log_2$ to $\log_d$.`,
          takeaway: T`Two random choices: max load $\ln\ln n/\ln 2 + O(1)$.`,
        },
        {
          id: "maxload-count",
          title: "Bins with at least ten",
          teaser: "How many bins have ten or more balls, on average?",
          level: 2,
          prompt: () => T`With one choice again: a bin's load is about $\Poi(1)$, and $\Pr[\Poi(1) \ge 10] \approx 1.11\times 10^{-7}$. What is the expected number of bins (out of $10^6$) that receive at least $10$ balls?`,
          answer: { type: "number", approx: true, tol: 0.02, value: () => 1e6 * binomTailGE(1e6, 1e-6, 10) },
          hints: [T`Linearity over the $10^6$ bins.`],
          solution: () => T`$10^6\cdot\Pr[\Bin(10^6, 10^{-6}) \ge 10] \approx 10^6\cdot ${N(binomTailGE(1e6, 1e-6, 10), 3)} \approx ${N(1e6 * binomTailGE(1e6, 1e-6, 10), 3)}$. By Markov (the union bound), the probability that the maximum is at least $10$ is at most this, about $11\%$; the Poisson approximation says $1 - e^{-0.111} \approx 10.5\%$. The union bound is almost exact in the tail.`,
          takeaway: T`$\Pr[\max \ge k] \le n\Pr[\text{one bin} \ge k]$, and in the tail this is nearly equality.`,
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
      hints: [(p) => T`You need $${N(p.n)}\cdot 2^{-k} \le 0.01$.`],
      solution: (p) => T`$${N(p.n)}\cdot 2^{-k} \le 0.01 \iff 2^k \ge ${N(p.n * 100)} \iff k \ge \log_2(${N(p.n * 100)}) = ${N(Math.log2(p.n * 100), 4)}$. So $k = ${Math.ceil(Math.log2(p.n * 100))}$.

      The same calculation from the other side shows that runs of length about $\log_2 n$ do occur: the longest run in $n$ flips is $\log_2 n + O(1)$ with high probability.`,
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
      takeaway: T`The longest run in $n$ fair flips is $\approx \log_2 n$.`,
      followups: [
        {
          id: "runs-200",
          title: "Spotting fake coin flips",
          teaser: "A classroom classic: real versus made-up coin flips.",
          level: 2,
          prompt: () => T`A classic classroom test: students either flip a real coin $200$ times or invent a sequence of $200$ "random" flips. The expected length of the longest run of heads in $200$ real flips is closest to`,
          answer: {
            type: "choice",
            options: () => ["3", "5", "7", "10"],
            correct: () => 2,
            why: [T`Runs of length $3$ start at a given position with probability $1/16$; there are 200 positions.`, T`People who invent sequences usually stop at about $4$ or $5$. Real coins do better.`, null, T`$\log_2 200 \approx 7.6$ is the scale; $10$ heads in a row would happen in only a few percent of sequences.`],
          },
          solution: () => T`The exact expectation (by dynamic programming over the current run length) is $${N(longestRun(200), 3)}$, close to $\log_2 200 - 2/3 \approx 6.98$. People inventing sequences almost never write runs this long because they feel non-random, so a sequence of $200$ "flips" with no run of $6$ or more heads is likely fake.`,
          takeaway: T`Expected longest run of heads in $n$ flips: $\approx \log_2 n - \tfrac23$.`,
        },
      ],
    },
  ],
};
