import { binomPmf, poissonPmf, choose, factorial, rng as makeRng } from "../num.js?v=86184b1e253d";
import { fmtTex as N, fmt } from "../format.js?v=86184b1e253d";
import { chart } from "../plot.js?v=86184b1e253d";
import { curves, pairedBars } from "../viz/pics.js?v=86184b1e253d";
import { controls, stats } from "../widgets.js?v=86184b1e253d";

const T = String.raw;

// derangement probability !n/n!
const derangeP = (n) => { let s = 0; for (let k = 0; k <= n; k++) s += (k % 2 ? -1 : 1) / factorial(k); return s; };
const tv = (n, lam) => {
  let s = 0;
  const K = Math.max(40, Math.ceil(lam * 4 + 20));
  for (let k = 0; k <= K; k++) s += Math.abs((k <= n ? binomPmf(n, lam / n, k) : 0) - poissonPmf(lam, k));
  return s / 2;
};

export default {
  id: "poisson",
  name: "Binomial → Poisson",
  short: "Poisson limit",
  area: "dist",
  blurb: "Many rare, nearly independent events give a Poisson count. Typos, fixed points, hash collisions, triangles in sparse graphs.",
  seeAlso: ["bins", "distributions", "linearity"],
  learn: {
    intro: T`If $n$ is large and $p$ is small with $np = \lambda$ fixed, $\Bin(n, p)$ is almost exactly $\Poi(\lambda)$,
    $$\binom nk p^k(1-p)^{n-k} \;\longrightarrow\; e^{-\lambda}\frac{\lambda^k}{k!}.$$
    This is the **law of rare events**, and it is much more robust than the binomial setting suggests. The **Poisson paradigm** says that a count of many rare events, each nearly independent of most of the others, is approximately Poisson with the same mean. Fixed points of a permutation, coinciding birthdays, triangles in a sparse random graph and empty bins all work this way. Compute the expected count $\lambda$, and the probability of none is about $e^{-\lambda}$.`,
    facts: [
      { name: "The limit", tex: T`$$\Bin(n, \lambda/n) \to \Poi(\lambda), \qquad \Pr[\Poi(\lambda) = k] = e^{-\lambda}\frac{\lambda^k}{k!}$$`, when: T`The mean and the variance are both $\lambda$.` },
      { name: "How close (Le Cam)", tex: T`$$\TV\Big(\textstyle\sum_i \Ber(p_i),\ \Poi\big(\sum_i p_i\big)\Big) \le \sum_i p_i^2$$`, when: T`Here $\TV$ is the total variation distance, the largest difference between the probabilities that the two distributions give to one event. The bound is for independent Bernoullis with different $p_i$. With $n$ copies of $\lambda/n$ this is $\lambda^2/n$.` },
      { name: "Thinning and splitting", tex: T`$$N \sim \Poi(\lambda),\ \text{keep each point w.p. } q \implies \text{kept} \sim \Poi(\lambda q),\ \text{dropped} \sim \Poi(\lambda(1-q)), \text{ independent}$$`, when: T`The independence is the surprising part, and it fails for any non-Poisson $N$.` },
      { name: "Superposition", tex: T`$$\Poi(\lambda) + \Poi(\mu) = \Poi(\lambda + \mu)$$`, when: "For independent Poisson variables." },
      { name: "Poisson paradigm", tex: T`$$X = \sum_i \one[A_i] \text{ rare, weakly dependent} \implies \Pr[X = 0] \approx e^{-\E[X]}$$`, when: T`Made rigorous by Janson's inequality, Stein–Chen, or the method of moments (factorial moments $\E\big[\binom Xk\big] \to \lambda^k/k!$).` },
    ],
    sections: [
      {
        title: "Worked example",
        body: T`A service handles $10^6$ requests a day, and each fails independently with probability $2\times 10^{-6}$. The number of failures is $\Bin(10^6, 2\times 10^{-6})$, which is essentially $\Poi(2)$.

        <ul>
          <li>A day with no failures has probability $e^{-2} \approx 0.135$.</li>
          <li>At most two failures has probability $e^{-2}(1 + 2 + \tfrac{2^2}{2}) = 5e^{-2} \approx 0.68$.</li>
          <li>Five or more has probability $1 - e^{-2}(1 + 2 + 2 + \tfrac43 + \tfrac23) = 1 - 7e^{-2} \approx 0.053$, so about one day in nineteen.</li>
        </ul>

        None of that needed the huge binomial coefficients. And the answers barely change if each request has its own small failure probability, as long as they add up to $2$. That is Le Cam's bound at work.`,
      },
      {
        title: "Why the limit holds",
        body: T`Write
        $$\binom nk\left(\tfrac\lambda n\right)^k\left(1-\tfrac\lambda n\right)^{n-k} = \frac{n(n-1)\cdots(n-k+1)}{n^k}\cdot\frac{\lambda^k}{k!}\cdot\left(1 - \tfrac\lambda n\right)^{n}\left(1 - \tfrac\lambda n\right)^{-k}.$$
        For fixed $k$, the first factor tends to $1$, the third to $e^{-\lambda}$ and the last to $1$.

        A cleaner route for the paradigm is factorial moments. If $\E\big[X(X-1)\cdots(X-k+1)\big] \to \lambda^k$ for every $k$, then $X \to \Poi(\lambda)$. For fixed points of a random permutation, $\E[X(X-1)\cdots(X-k+1)]$ counts ordered $k$-tuples of fixed points and equals exactly $1$ for $k \le n$.`,
      },
      {
        title: "The paradigm on three classic counts",
        body: T`Each of these is a sum of many rare, weakly dependent indicators, so the recipe is the same. Find the mean $\lambda$, and the chance of none is about $e^{-\lambda}$.

        <ul>
          <li><b>Birthdays.</b> With $23$ people there are $\binom{23}{2} = 253$ pairs, each matching with probability $\frac1{365}$, so $\lambda \approx 0.693$. Then $e^{-0.693} \approx 0.50$, and the exact chance of no match is $0.493$.</li>
          <li><b>Fixed points.</b> A random permutation of $n$ elements fixes each one with probability $\frac1n$, so $\lambda = 1$. The chance of no fixed point is about $e^{-1} \approx 0.368$, correct to seven digits once $n \ge 10$.</li>
          <li><b>Empty bins.</b> Throw $n\ln n$ balls into $n$ bins. Each bin stays empty with probability about $\frac1n$, so $\lambda \approx 1$, and every bin is hit with probability about $e^{-1}$.</li>
        </ul>

        None of these indicators are independent. The approximation still works because each event depends strongly on only a small fraction of the others, which is what the Chen–Stein method makes precise.`,
      },
      {
        title: "When the approximation breaks",
        body: T`<ul>
          <li><b>The events aren't rare.</b> $\Bin(10, \tfrac12)$ has variance $2.5$, but $\Poi(5)$ has variance $5$. Poisson needs $p$ small, so that the variance is close to the mean.</li>
          <li><b>The events come in clumps.</b> Count the positions where HHHH starts in a long run of coin flips. Occurrences overlap, so they arrive in bunches, and the count of <i>clumps</i> is Poisson while the count of occurrences is not.</li>
          <li><b>The extremes.</b> Exactly $n - 1$ fixed points is impossible, whatever the Poisson says. The approximation describes the typical range, not the far corners.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Binomial against Poisson",
      caption: T`The bars show $\Bin(n, \lambda/n)$ and $\Poi(\lambda)$. Increase $n$ with $\lambda$ fixed and watch the total variation distance fall like $\lambda^2/n$, shown alongside Le Cam's bound.`,
      mount(el) {
        let lam = 3, n = 10;
        controls(el, [
          { id: "lam", type: "range", label: "λ", min: 0.5, max: 10, step: 0.5, value: lam, fmt: (v) => v.toFixed(1) },
          { id: "n", type: "range", label: "n", min: 2, max: 2000, log: true, int: true, value: n, fmt: (v) => fmt(v) },
        ], (v) => { lam = v.lam; n = Math.max(v.n, Math.ceil(v.lam) + 1); draw(); });
        const c = chart(el, { height: 250, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "tv", label: "Total variation distance" }, { id: "lc", label: "Le Cam bound λ²/n" }, { id: "p0", label: "Pr[0], binomial vs Poisson" }]);
        function draw() {
          const K = Math.ceil(lam + 4 * Math.sqrt(lam) + 3);
          const b = [], q = [];
          for (let k = 0; k <= K; k++) { b.push([k, k <= n ? binomPmf(n, lam / n, k) : 0]); q.push([k, poissonPmf(lam, k)]); }
          c.update({
            x: { min: -0.6, max: K + 0.6, label: "k", name: "k", int: true },
            y: { min: 0, max: Math.max(...b.map((d) => d[1]), ...q.map((d) => d[1])) * 1.12, label: "probability" },
            series: [
              { label: `Bin(${fmt(n)}, λ/n)`, color: "var(--s1)", type: "bars", group: 0, groups: 2, step: 1, data: b },
              { label: `Poi(${lam})`, color: "var(--s2)", type: "bars", group: 1, groups: 2, step: 1, data: q },
            ],
          });
          st.update({ tv: fmt(tv(n, lam), 3), lc: fmt(Math.min(1, (lam * lam) / n), 3), p0: `${fmt(Math.pow(1 - lam / n, n), 3)} vs ${fmt(Math.exp(-lam), 3)}` });
        }
        draw();
      },
    },
    thumbs: [
      T`The probability of none of $\lambda$ expected rare events is $e^{-\lambda}$. That is $37\%$ at $\lambda = 1$, $50\%$ at $\lambda = \ln 2$ and $5\%$ at $\lambda = 3$.`,
      T`Poisson variance equals the mean, so counts of rare events fluctuate by about $\pm\sqrt\lambda$.`,
      T`To model a binomial with small $p$, or a count of nearly independent rare events, switch to Poisson and use its clean algebra for splitting, adding and conditioning.`,
      T`Poissonization replaces a fixed number of balls $n$ by $\Poi(n)$. It makes bin loads exactly independent and changes little.`,
    ],
    uses: [
      T`<b>Random graphs.</b> The number of copies of a small balanced subgraph near its threshold is Poisson. Isolated vertices at $p = (\ln n + c)/n$ give $\Pr[\text{connected}] \to e^{-e^{-c}}$.`,
      T`<b>Hashing and sketching.</b> Bucket loads are approximately $\Poi(m/n)$, and Poissonization makes occupancy calculations exact.`,
      T`<b>Coding theory and networks.</b> Counts of rare errors, and packet arrivals.`,
      T`<b>Lower bounds.</b> Poissonized sample sizes in distribution testing make the counts of different symbols independent.`,
    ],
    refs: [
      { title: "Probability and Computing", by: "Michael Mitzenmacher and Eli Upfal", year: 2017, note: T`Chapter 5 uses the Poisson approximation for balls and bins, with an exact coupling argument.` },
      { title: "The Probabilistic Method", by: "Noga Alon and Joel Spencer", year: 2016, note: T`Chapter 8 is the Poisson paradigm, with Janson's inequality and Brun's sieve.` },
      { title: "Poisson Approximation", by: "Andrew Barbour, Lars Holst and Svante Janson", year: 1992, note: T`The reference for the Chen–Stein method and error bounds like Le Cam's.` },
    ],
  },

  problems: [
    {
      id: "typos",
      title: "A page without typos",
      level: 1,
      gen: (r) => ({ c: r.pick([1000, 2000, 3000]) }),
      prompt: (p) => T`A page has $${N(p.c)}$ characters, and each is mistyped independently with probability $1/1000$. What is the probability that the page has no typos?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => Math.pow(0.999, p.c) },
      hints: [
        (p) => T`The number of typos is $\Bin(${p.c}, 1/1000)$, with mean $\lambda = ${p.c / 1000}$.`,
        (p) => T`Use the Poisson approximation $\Pr[0] \approx e^{-\lambda}$, or compute $(1 - 1/1000)^{${p.c}}$ directly.`,
      ],
      solution: (p) => T`The count is $\Bin(${p.c}, 0.001) \approx \Poi(${p.c / 1000})$, so $\Pr[0] \approx e^{-${p.c / 1000}} = ${N(Math.exp(-p.c / 1000), 4)}$. The exact value is $0.999^{${p.c}} = ${N(Math.pow(0.999, p.c), 4)}$, and the two agree to within a factor of about $1 + \lambda^2/(2n) = 1 + ${N((p.c / 1000) ** 2 / (2 * p.c), 2)}$.`,
      takeaway: T`$(1 - \lambda/n)^n \approx e^{-\lambda}$.`,
      followups: [
        {
          id: "typos-three",
          title: "Three or more",
          teaser: "And how likely is a really bad page?",
          level: 1,
          prompt: (p) => T`For the same page, what is the probability of at least $3$ typos? Use the Poisson approximation.`,
          answer: { type: "number", approx: true, tol: 0.01, value: (p) => { const l = p.c / 1000; return 1 - Math.exp(-l) * (1 + l + (l * l) / 2); } },
          hints: [
            T`Take the complement, $1 - \Pr[0] - \Pr[1] - \Pr[2]$.`,
            (p) => T`Each term is $\Pr[k] = e^{-\lambda}\lambda^k/k!$ with $\lambda = ${p.c / 1000}$, so the three together are $e^{-\lambda}(1 + \lambda + \lambda^2/2)$.`,
          ],
          solution: (p) => {
            const l = p.c / 1000;
            return T`$1 - e^{-${l}}\left(1 + ${l} + \tfrac{${l}^2}{2}\right) = ${N(1 - Math.exp(-l) * (1 + l + (l * l) / 2), 4)}$.`;
          },
          visual: (el, p) => pairedBars(el, {
            a: { label: `Bin(${p.c}, 1/1000)`, p: (k) => binomPmf(p.c, 0.001, k) },
            b: { label: `Poi(${p.c / 1000})`, p: (k) => poissonPmf(p.c / 1000, k) },
            kmax: 8, x: { label: "typos on the page" }, y: { label: "probability" },
          }),
          takeaway: T`Poisson probabilities are quick by hand. Take $e^{-\lambda}$ times the first few terms of $e^\lambda$.`,
        },
      ],
    },

    {
      id: "derange",
      title: "Nobody gets their own hat",
      level: 2,
      gen: (r) => ({ n: r.pick([8, 10, 20]) }),
      prompt: (p) => T`$${p.n}$ people's hats are returned in a uniformly random order. What is the probability that nobody gets their own hat back?`,
      answer: { type: "number", tol: 0.001, value: (p) => derangeP(p.n), traps: [{ value: (p) => Math.pow(1 - 1 / p.n, p.n), say: T`That treats the $n$ events "person $i$ gets their hat" as independent. They aren't quite, so use inclusion–exclusion.` }] },
      hints: [
        T`Use inclusion–exclusion over the set of people who do get their own hat.`,
        T`A given set of $k$ people all get their own hats with probability $\frac{(n-k)!}{n!}$, and there are $\binom nk$ such sets. The signed sum simplifies to $\sum_k \frac{(-1)^k}{k!}$.`,
      ],
      solution: (p) => T`By inclusion–exclusion,
      $$\Pr[\text{no fixed point}] = \sum_{k=0}^{${p.n}}(-1)^k\binom{${p.n}}{k}\frac{(${p.n}-k)!}{${p.n}!} = \sum_{k=0}^{${p.n}}\frac{(-1)^k}{k!} = ${N(derangeP(p.n), 6)},$$
      already within $${N(Math.abs(derangeP(p.n) - Math.exp(-1)), 2)}$ of $1/e = 0.367879\ldots$ The alternating series converges so fast that the answer is $1/e$ to within $1/(n+1)!$.

      The number of fixed points has mean $1$, and its factorial moments are all exactly $1$, which are the factorial moments of $\Poi(1)$.`,
      takeaway: T`Fixed points of a random permutation are approximately $\Poi(1)$, and $\Pr[\text{none}] \approx 1/e$.`,
      followups: [
        {
          id: "derange-one",
          title: "Exactly one",
          teaser: "And exactly one person gets their hat?",
          level: 2,
          prompt: (p) => T`What is the probability that exactly one of the $${p.n}$ people gets their own hat?`,
          answer: { type: "number", tol: 0.001, value: (p) => derangeP(p.n - 1) },
          hints: [
            T`Choose the lucky person ($n$ ways). Everyone else must then miss their own hat.`,
            (p) => T`So the probability is $${p.n}\cdot\frac{1}{${p.n}}$ times the probability that the other $${p.n - 1}$ are all deranged, and you know how to compute that.`,
          ],
          solution: (p) => T`$\frac{${p.n}\cdot !(${p.n - 1})}{${p.n}!} = \frac{!(${p.n - 1})}{(${p.n - 1})!} = ${N(derangeP(p.n - 1), 6)}$, also about $1/e$. That matches $\Pr[\Poi(1) = 1] = e^{-1}$. Zero and one fixed point are equally likely in the limit, then $\frac{1}{2e}$ for two and $\frac{1}{6e}$ for three.`,
          takeaway: T`$\Pr[\Poi(1) = 0] = \Pr[\Poi(1) = 1] = 1/e$.`,
        },
        {
          id: "derange-all-but-one",
          title: "All but one",
          teaser: "A trick question about the other end of the distribution.",
          level: 1,
          prompt: (p) => T`What is the probability that exactly $${p.n - 1}$ of the $${p.n}$ people get their own hat?`,
          answer: { type: "number", abs: 1e-12, value: () => 0 },
          hints: [T`If $n - 1$ hats are in the right place, where can the last one be?`],
          solution: () => T`Zero. If all but one hat are correct, the remaining hat has only one place to go, which is its owner. The Poisson approximation is about typical behaviour, and at the extreme end the exact combinatorics take over.`,
          visual: (el, p) => pairedBars(el, {
            a: { label: `exact, n = ${p.n}`, p: (k) => (k > p.n ? 0 : derangeP(p.n - k) / factorial(k)) },
            b: { label: "Poi(1)", p: (k) => poissonPmf(1, k) },
            kmax: 6, x: { label: "people who get their own hat" }, y: { label: "probability" },
          }),
          takeaway: "Approximations describe the bulk, not the impossible corners.",
        },
      ],
    },

    {
      id: "thinning",
      title: "Spam calls",
      level: 2,
      // keep lam*q small enough that a spam-free hour is plausible (probability e^{-lam q})
      gen: (r) => r.pick([[10, 0.1], [10, 0.2], [10, 0.3], [20, 0.1], [20, 0.15]].map(([lam, q]) => ({ lam, q }))),
      prompt: (p) => T`Calls arrive as a Poisson process with an average of $${p.lam}$ per hour, and each call is spam with probability $${p.q}$, independently. Given that you received **no spam calls** in a particular hour, what is the expected number of non-spam calls in that hour?`,
      answer: {
        type: "number", tol: 0.002, value: (p) => p.lam * (1 - p.q),
        traps: [{ value: (p) => p.lam, say: "That's the expected number of all calls." }],
      },
      hints: [
        T`Split the Poisson stream into spam and non-spam. What is the joint distribution of the two counts?`,
        T`Thinning a Poisson process gives two <i>independent</i> Poisson processes. So what does "no spam" tell you about the non-spam count?`,
      ],
      solution: (p) => T`Thinning a Poisson process gives two **independent** Poisson processes, spam with rate $${N(p.lam * p.q, 3)}$ and non-spam with rate $${N(p.lam * (1 - p.q), 3)}$. Knowing there was no spam tells you nothing about the non-spam count, so its conditional mean is still $${N(p.lam * (1 - p.q), 3)}$.

      This is special to the Poisson. If the total number of calls were fixed, or binomial, or anything else, "no spam" would carry information about the total.`,
      check: (p, r) => {
        let s = 0, k = 0;
        for (let t = 0; t < 60000 && k < 3000; t++) {
          const n = r.poisson(p.lam);
          let spam = 0;
          for (let i = 0; i < n; i++) if (r() < p.q) spam++;
          if (spam === 0) { s += n; k++; }
        }
        return { value: s / k, tol: 0.05 };
      },
      takeaway: "Poisson thinning produces independent streams.",
      followups: [
        {
          id: "thinning-fixed",
          title: "Conditioning on the total",
          teaser: "Now condition on the total instead.",
          level: 1,
          gen: (r, p) => ({ ...p, n: r.pick([8, 10, 15]) }),
          prompt: (p) => T`Given that exactly $${p.n}$ calls arrived in the hour, what is the expected number of spam calls?`,
          answer: { type: "number", tol: 0.002, value: (p) => p.n * p.q },
          hints: [
            T`Given the total, each call is still spam with probability $q$, independently of the others.`,
            (p) => T`So the spam count is $\Bin(${p.n}, ${p.q})$.`,
          ],
          solution: (p) => T`Given the total, each of the $${p.n}$ calls is independently spam with probability $${p.q}$, so the spam count is $\Bin(${p.n}, ${p.q})$ with mean $${N(p.n * p.q, 3)}$. Conditioning a Poisson process on its count gives a binomial, and un-conditioning a binomial over a Poisson total gives independent Poissons. These two directions are the whole theory of thinning.`,
          takeaway: T`A Poisson given its total is binomial, and a binomial with a Poisson total splits into independent Poissons.`,
        },
      ],
    },

    {
      id: "birthday-poisson",
      title: "The birthday problem, Poisson-style",
      level: 2,
      gen: (r) => ({ n: r.pick([23, 30, 40]) }),
      prompt: (p) => T`$${p.n}$ people have independent uniform birthdays among $365$ days. Approximate the probability that no two share a birthday by treating the number of coinciding pairs as Poisson.`,
      answer: {
        type: "number", approx: true, tol: 0.01, value: (p) => Math.exp(-choose(p.n, 2) / 365),
      },
      hints: [
        T`Each of the $\binom n2$ pairs shares a birthday with probability $1/365$, so the number of coinciding pairs has mean $\binom n2/365$.`,
        T`No shared birthday means that count is $0$, and $\Pr[\Poi(\lambda) = 0] = e^{-\lambda}$.`,
      ],
      solution: (p) => {
        let ex = 1;
        for (let i = 0; i < p.n; i++) ex *= 1 - i / 365;
        return T`$\lambda = \binom{${p.n}}{2}/365 = ${N(choose(p.n, 2) / 365, 4)}$, so $\Pr[\text{no shared birthday}] \approx e^{-\lambda} = ${N(Math.exp(-choose(p.n, 2) / 365), 4)}$. The exact value is $\prod_{i<${p.n}}(1 - i/365) = ${N(ex, 4)}$.

        Pairs sharing a person are not independent as events, but any two pairs coincide independently, and triple coincidences are rare. So the Poisson approximation is good.`;
      },
      visual: (el, p) => curves(el, {
        x: { min: 1, max: 70, int: true, label: "people" },
        y: { min: 0, max: 1.02, label: "Pr[no shared birthday]" },
        fns: [
          { label: "exact ∏(1 − i/365)", color: "var(--s1)", f: (n) => { let s = 1; for (let i = 0; i < n; i++) s *= 1 - i / 365; return s; } },
          { label: "Poisson e^(−C(n,2)/365)", color: "var(--s2)", dash: "5 4", f: (n) => Math.exp(-choose(n, 2) / 365) },
        ],
        marks: [{ type: "vline", x: p.n, color: "var(--ink-3)", width: 1, label: `n = ${p.n}` }],
      }),
      takeaway: T`$\Pr[\text{no collision}] \approx e^{-\binom k2/N}$.`,
      followups: [
        {
          id: "your-birthday",
          title: "Someone with your birthday",
          teaser: "The version people think they're answering.",
          level: 1,
          prompt: () => T`How many <b>other</b> people do you need before the probability that at least one of them shares <i>your</i> birthday reaches $1/2$?`,
          answer: { type: "number", approx: true, int: true, value: () => Math.ceil(Math.log(2) / -Math.log(364 / 365)) },
          hints: [
            T`Each other person misses your birthday with probability $364/365$, independently.`,
            T`You need $(364/365)^m \le \tfrac12$. Take logs, using $\ln(365/364) \approx 1/365$.`,
          ],
          solution: () => T`You need $1 - (364/365)^m \ge \tfrac12$, so $m \ge \ln 2/\ln(365/364) = ${N(Math.log(2) / -Math.log(364 / 365), 5)}$ and $m = 253$. Twenty-three people make $253$ pairs, while matching your birthday needs $253$ <i>other people</i>. The birthday paradox is about counting pairs, not people.`,
          takeaway: T`Collisions among $k$ items have about $k^2$ pairs to work with. Collisions with one fixed item have only $k$ chances.`,
        },
      ],
    },

    {
      id: "triangle-free",
      title: "A triangle-free random graph",
      level: 2,
      gen: (r) => ({ c: r.pick([1, 1.5, 2, 3]) }),
      prompt: (p) => T`In $G(n, p)$ with $p = ${p.c}/n$ and $n$ very large, what is the limiting probability that the graph contains no triangle?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => Math.exp(-(p.c ** 3) / 6) },
      hints: [
        T`Compute the expected number of triangles as $n \to \infty$.`,
        T`Triangles are rare and nearly independent, so their number is approximately Poisson.`,
        (p) => T`$\E[\#\text{triangles}] = \binom n3 p^3 \to \frac{c^3}{6}$ with $c = ${p.c}$, and $\Pr[\Poi(\mu) = 0] = e^{-\mu}$.`,
      ],
      solution: (p) => T`$\E[X] = \binom n3 p^3 \to \frac{c^3}{6} = ${N(p.c ** 3 / 6, 4)}$. Two triangles are dependent only if they share an edge, and the expected number of such pairs is $O(n^4p^5) = O(1/n)$. So the triangles are nearly independent and $X \to \Poi(c^3/6)$. Hence
      $$\Pr[\text{triangle-free}] \to e^{-c^3/6} = ${N(Math.exp(-(p.c ** 3) / 6), 4)}.$$`,
      check: (p, r) => {
        const n = 300, q = p.c / n, trials = 800;
        let none = 0;
        for (let t = 0; t < trials; t++) {
          const adj = Array.from({ length: n }, () => []);
          const has = new Set();
          for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (r() < q) { adj[i].push(j); adj[j].push(i); has.add(i * n + j); }
          let found = false;
          for (let i = 0; i < n && !found; i++) for (const j of adj[i]) { if (j <= i) continue; for (const k of adj[i]) if (k > j && has.has(j * n + k)) { found = true; break; } if (found) break; }
          if (!found) none++;
        }
        return { value: none / trials, abs: 0.05 };
      },
      takeaway: T`In $G(n, c/n)$ the triangle count is $\Poi(c^3/6)$.`,
      followups: [
        {
          id: "triangle-half",
          title: "A coin flip",
          teaser: "Where is it fifty-fifty?",
          level: 2,
          prompt: () => T`For which $c$ is $G(n, c/n)$ triangle-free with probability $1/2$ in the limit?`,
          answer: { type: "number", approx: true, tol: 0.003, value: () => Math.cbrt(6 * Math.LN2) },
          hints: [
            T`The limiting probability of no triangle is $e^{-c^3/6}$.`,
            T`Set $e^{-c^3/6} = \tfrac12$ and solve for $c$.`,
          ],
          solution: () => T`$e^{-c^3/6} = \tfrac12 \iff c = (6\ln 2)^{1/3} \approx ${N(Math.cbrt(6 * Math.LN2), 4)}$, which is about $0.7$ triangles expected at the halfway point. Contrast this with connectivity, whose threshold is at $p \approx \ln n/n$. Subgraph thresholds are at $p = n^{-1/m}$ for the subgraph's density $m$, and triangles have $m = 1$.`,
          visual: (el) => curves(el, {
            x: { min: 0, max: 3, label: "c (edge probability c/n)" },
            y: { min: 0, max: 1.02, label: "Pr[triangle-free], n → ∞" },
            fns: [{ label: "e^(−c³/6)", color: "var(--s1)", f: (c) => Math.exp(-(c ** 3) / 6) }],
            marks: [{ type: "hline", y: 0.5, label: "1/2", color: "var(--ink-3)", width: 1 }, { type: "vline", x: Math.cbrt(6 * Math.LN2), label: "c ≈ 1.61", color: "var(--s2)" }],
          }),
          takeaway: T`$\Pr[\text{no events}] = 1/2$ when $\lambda = \ln 2 \approx 0.69$.`,
        },
      ],
    },
    {
      id: "declump",
      title: "No run of twenty heads",
      level: 3,
      prompt: () => T`Flip a fair coin $10^6$ times. What is the probability that there is no run of $20$ heads in a row?`,
      answer: {
        type: "number", approx: true,
        value: () => Math.exp(-1e6 / 2 ** 21),
        traps: [{ value: () => Math.exp(-1e6 / 2 ** 20), say: "That counts every position where twenty heads start, so one long run is counted many times. Count each run once, by its first head." }],
      },
      hints: [
        T`Runs clump. A run of $25$ heads contains six places where twenty heads start. Count runs by their start instead, a head that follows a tail.`,
        T`A run of at least $20$ starts at a given position with probability about $2^{-21}$, the preceding tail and twenty heads. Treat the number of runs as Poisson.`,
      ],
      solution: () => T`The number of runs is about Poisson with mean $\lambda = 10^6/2^{21} \approx 0.477$, so the answer is $e^{-0.477} \approx 0.62$. Counting starting positions instead gives mean $0.95$ and probability $0.39$, which is badly off because those events come in clumps. This declumping is the key step in Poisson approximation for runs, repeats in DNA and long matches between sequences.`,
      takeaway: "Clumped events aren't Poisson. Count clumps, each by one representative event.",
      check: () => {
        const k = 20, n = 1e6;
        let st = new Float64Array(k); st[0] = 1;
        for (let i = 0; i < n; i++) { const nx = new Float64Array(k); let tot = 0; for (let j = 0; j < k; j++) tot += st[j]; nx[0] = tot / 2; for (let j = 0; j < k - 1; j++) nx[j + 1] = st[j] / 2; st = nx; }
        let s = 0; for (let j = 0; j < k; j++) s += st[j];
        return { value: s, tol: 0.01 };
      },
    },
  ],
};
