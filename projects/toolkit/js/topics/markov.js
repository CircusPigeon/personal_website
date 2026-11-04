import { choose } from "../num.js?v=86184b1e253d";
import { fmtTex as N, fmt } from "../format.js?v=86184b1e253d";
import { chart } from "../plot.js?v=86184b1e253d";
import { curves, pairedBars } from "../viz/pics.js?v=86184b1e253d";
import { controls } from "../widgets.js?v=86184b1e253d";

const T = String.raw;

function restartBound(ratio) {
  let best = Infinity, bestK = 1;
  for (let k = 1; k <= ratio; k++) {
    const b = Math.pow(k / ratio, k);
    if (b < best) { best = b; bestK = k; }
  }
  return { best, k: bestK };
}

export default {
  id: "markov",
  name: "Markov's inequality",
  short: "Markov",
  area: "conc",
  blurb: "One moment, one line of proof, and often all you need. Also the engine inside every other tail bound.",
  seeAlso: ["chebyshev", "chernoff", "linearity"],
  learn: {
    intro: T`If $X \ge 0$, then $X$ can't often be much bigger than its mean, because $\Pr[X \ge a] \le \E[X]/a$. That's the whole statement, and the proof is one line. It is weak, since it only knows the mean, but it needs nothing else. There is no independence, no variance and no bounded range in it.

    Two things make it more useful than it looks. It is **tight**, in the sense that for every threshold some distribution attains it. And it can be applied to any nonnegative function of $X$. Markov on $(X - \mu)^2$ is Chebyshev, and Markov on $e^{\lambda X}$ is Chernoff.`,
    facts: [
      { name: "Markov's inequality", tex: T`$$\Pr[X \ge a] \le \frac{\E[X]}{a} \qquad (X \ge 0,\ a > 0)$$`, when: T`Equivalently $\Pr[X \ge t\,\E[X]] \le 1/t$.` },
      { name: "Applied to a function", tex: T`$$\Pr[X \ge a] \le \frac{\E[f(X)]}{f(a)} \quad \text{for } f \ge 0 \text{ increasing}$$`, when: T`$f(x) = x^2$ gives Chebyshev, $f(x) = e^{\lambda x}$ gives Chernoff, and $f(x) = x^k$ gives moment bounds.` },
      { name: "Reverse Markov", tex: T`$$X \le B \implies \Pr[X > a] \ge \frac{\E[X] - a}{B - a}$$`, when: T`This is Markov applied to $B - X \ge 0$. It turns "good on average" into "good with constant probability" for bounded quantities.` },
      { name: "When it is tight", tex: T`$$X = \begin{cases} a & \text{w.p. } \mu/a \\ 0 & \text{otherwise}\end{cases} \implies \Pr[X \ge a] = \mu/a$$`, when: T`All the mass sits at $0$ and exactly at the threshold. Any mass above $a$, or strictly between $0$ and $a$, makes the bound loose.` },
    ],
    sections: [
      {
        title: "The proof, and why it's tight",
        body: T`Write $\one[X \ge a]$ for the indicator that is $1$ when $X \ge a$ and $0$ otherwise. For $X \ge 0$ we have $a\cdot\one[X \ge a] \le X$ at every outcome. If $X \ge a$ the left side is $a \le X$, and otherwise it is $0 \le X$. Taking expectations gives $a\Pr[X \ge a] \le \E[X]$.

        Equality needs $a\cdot\one[X\ge a] = X$ almost surely, which means $X \in \{0, a\}$. So the extremal distribution for threshold $a$ is unique, and it is useless at every other threshold since it has $\Pr[X \ge 2a] = 0$. This is why Markov can be tight at one point but loose almost everywhere else.`,
      },
      {
        title: "A worked example",
        body: T`Randomized quicksort makes $\E[C] \approx 2n\ln n$ comparisons. How likely is it to use more than ten times that?

        $C \ge 0$, so Markov gives $\Pr[C \ge 20n\ln n] \le \frac{2n\ln n}{20n\ln n} = \frac{1}{10}$. That took one line and used nothing about quicksort beyond its mean. It is also very loose. The true probability falls off faster than any polynomial in $n$, which takes a concentration argument to prove.

        Now use restarts. Run quicksort with a budget of $4n\ln n$ comparisons and start over with fresh randomness if it runs out. Each attempt fails with probability at most $\tfrac12$, so $k$ attempts all fail with probability at most $2^{-k}$. The total work is at most $4kn\ln n$. Markov plus independent restarts is how most "expected time" guarantees become "with high probability" guarantees.`,
      },
      {
        title: "When Markov goes wrong",
        body: T`<ul>
          <li><b>A variable that can be negative.</b> Markov needs $X \ge 0$. For $X - \E[X]$ it says nothing, and you need Chebyshev (Markov on $(X - \E[X])^2$) instead.</li>
          <li><b>A threshold below the mean.</b> If $a \le \E[X]$ the bound is at least $1$ and says nothing.</li>
          <li><b>The wrong direction.</b> Markov bounds the chance of being large. To show a quantity is often large, you need an upper bound $B$ on it and reverse Markov on $B - X$.</li>
          <li><b>Expecting precision.</b> The bound is attained only by a two-point distribution. Any real algorithm with a light tail does much better than Markov says.</li>
        </ul>`,
      },
      {
        title: T`Every tail bound is Markov in disguise`,
        body: T`Markov only sees a mean, so on its own it's weak. Its power comes from applying it to a transformed variable. If $\phi$ is nonnegative and increasing, then $X \ge a$ implies $\phi(X) \ge \phi(a)$, so
        $$\begin{aligned} \Pr[X \ge a] &\le \Pr[\phi(X) \ge \phi(a)] \\ &\le \frac{\E[\phi(X)]}{\phi(a)}. \end{aligned}$$
        Each choice of $\phi$ gives a different inequality.

        <ul>
          <li>$\phi(x) = x^2$, applied to $|X - \mu|$, gives Chebyshev, which needs the variance.</li>
          <li>$\phi(x) = x^k$ gives higher-moment bounds, as used with $k$-wise independence.</li>
          <li>$\phi(x) = e^{\lambda x}$ gives the Chernoff method, which needs the moment generating function.</li>
        </ul>

        The faster $\phi$ grows, the more it punishes large values and the better the tail bound, but the more you need to know about $X$ to compute $\E[\phi(X)]$. So the ladder of tail bounds is a ladder of information. Knowing the mean gets you a bound like $\frac1a$, knowing the variance gets $\frac1{a^2}$, and knowing the moment generating function gets $e^{-a}$ or better.`,
      },
      {
        title: "Las Vegas to Monte Carlo",
        body: T`A **Las Vegas** algorithm always answers correctly but takes a random amount of time, like randomized quicksort. A **Monte Carlo** algorithm takes a fixed amount of time but can be wrong, like a randomized primality test. If a Las Vegas algorithm's running time $R$ has $\E[R] = T$, stop it after $cT$ steps. By Markov it has finished with probability at least $1 - 1/c$. Restarting with fresh randomness turns this into an exponentially small failure probability, and the first problem asks how to do that as well as possible.`,
      },
    ],
    playground: {
      title: "Markov's bound against real tails",
      caption: T`Five nonnegative distributions, all with mean $1$, against the bound $1/a$ on log–log axes. The two-point distribution "$t$ with probability $1/t$" touches the bound at $a = t$ and nowhere else, so drag $t$ to move the touching point. Heavy-tailed distributions (Pareto) run parallel to the bound, while light tails fall away exponentially.`,
      mount(el) {
        let t = 4;
        const ui = controls(el, [{ id: "t", type: "range", label: "two-point at t", min: 1.5, max: 20, step: 0.5, value: t, fmt: (v) => v.toFixed(1) }], (v) => { t = v.t; draw(); });
        const c = chart(el, { height: 280, x: { min: 1, max: 30 }, y: { min: 1e-4, max: 1 }, series: [] });
        function draw() {
          const as = [];
          for (let a = 1; a <= 30.0001; a *= 1.03) as.push(+a.toFixed(4));
          as.push(t);
          as.sort((x, y) => x - y);
          c.update({
            x: { min: 1, max: 30, log: true, label: "threshold a", name: "a", ticks: [1, 2, 5, 10, 20, 30], fmt: (v) => fmt(v) },
            y: { min: 1e-4, max: 1.05, log: true, label: "Pr[X ≥ a]" },
            series: [
              { label: "Markov bound 1/a", color: "var(--ink-2)", width: 2.5, data: as.map((a) => [a, 1 / a]) },
              { label: "two-point (0 or t)", color: "var(--s2)", type: "step", data: as.map((a) => [a, a <= t ? 1 / t : 0]) },
              { label: "Pareto α = 1.2", color: "var(--s7)", data: as.map((a) => [a, Math.min(1, Math.pow(1 / (6 * a), 1.2))]) },
              { label: "Pareto α = 2", color: "var(--s5)", data: as.map((a) => [a, Math.min(1, 1 / (4 * a * a))]) },
              { label: "Exponential", color: "var(--s1)", data: as.map((a) => [a, Math.exp(-a)]) },
              { label: "Uniform[0, 2]", color: "var(--s3)", data: as.map((a) => [a, Math.max(0, 1 - a / 2)]) },
            ],
            marks: [{ type: "point", x: t, y: 1 / t, color: "var(--s2)" }],
          });
        }
        draw();
        return ui;
      },
    },
    thumbs: [
      T`Reach for Markov when all you control is an expectation, such as an expected running time, an expected number of bad events or an expected cost.`,
      T`"Expected number of bad events $< \delta$" gives "no bad event with probability $> 1-\delta$". That is Markov on a count, and it is the same as the union bound.`,
      T`To get high probability out of Markov, repeat independently. Failure $1/2$ per try becomes $2^{-k}$ after $k$ tries.`,
      T`If you know more than the mean, apply Markov to a better function of $X$, such as its square or an exponential.`,
    ],
    uses: [
      T`<b>Las Vegas to Monte Carlo.</b> Stop after twice the expected running time and fail with probability at most $\tfrac12$.`,
      T`<b>Perfect hashing.</b> Hashing $n$ keys into $n$ cells, with $b_i$ keys in cell $i$, gives $\E[\sum_i b_i^2] < 2n$. So by Markov a random hash function gives total space below $4n$ with probability above $\tfrac12$.`,
      T`<b>Karger's min cut, random walks and cover times.</b> Expected-time bounds become probability bounds through Markov plus restarts.`,
      T`<b>Approximation algorithms.</b> An algorithm whose output is near optimal in expectation does well with constant probability, by reverse Markov.`,
    ],
    refs: [
      { title: "Probability and Computing", by: "Michael Mitzenmacher and Eli Upfal", year: 2017, note: T`Chapter 3 starts with Markov's inequality and builds Chebyshev from it.` },
      { title: "Randomized Algorithms", by: "Rajeev Motwani and Prabhakar Raghavan", year: 1995, note: T`Chapters 3 and 4 develop the moment and tail inequalities with algorithmic examples, including Las Vegas and Monte Carlo algorithms in chapter 1.` },
    ],
  },

  problems: [
    {
      id: "hashing",
      title: "A collision-free hash table",
      level: 1,
      gen: (r) => ({ n: r.pick([100, 1000, 10000]), s: r.pick([0.5, 0.9, 0.99]) }),
      prompt: (p) => T`You hash $n = ${N(p.n)}$ keys into $m$ buckets with a universal hash family, so $\Pr[h(x) = h(y)] \le 1/m$ for $x \ne y$. Using Markov's inequality on the number of colliding pairs, how large must $m$ be to guarantee no collisions with probability at least $${p.s}$?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => choose(p.n, 2) / (1 - p.s) },
      hints: [
        T`Let $C$ be the number of colliding pairs. By linearity over the $\binom n2$ pairs, $\E[C] \le \binom n2/m$.`,
        (p) => T`"No collision" means $C = 0$, and Markov gives $\Pr[C \ge 1] \le \E[C]$. You need that to be at most $${N(1 - p.s, 3)}$.`,
      ],
      solution: (p) => T`$\E[C] \le \binom{${p.n}}{2}/m$ and $\Pr[C \ge 1] \le \E[C]$. Requiring $\binom{${p.n}}{2}/m \le ${N(1 - p.s, 3)}$ gives
      $$m \ge \frac{${N(choose(p.n, 2))}}{${N(1 - p.s, 3)}} = ${N(choose(p.n, 2) / (1 - p.s))}.$$
      Quadratic space is the price of a collision-free table. By the birthday bound, $m = o(n^2)$ buckets make collisions likely. FKS perfect hashing avoids paying it, as the follow-up shows.`,
      takeaway: T`Collision-free hashing needs $m = \Theta(n^2)$ buckets.`,
      followups: [
        {
          id: "fks",
          title: "Perfect hashing in linear space",
          teaser: "How FKS gets away with linear space.",
          level: 2,
          prompt: (p) => T`FKS perfect hashing, due to Fredman, Komlós and Szemerédi, first hashes the $n = ${N(p.n)}$ keys into $m = n$ buckets, then gives bucket $i$ (with $b_i$ keys) its own collision-free table of size $b_i^2$. With a universal family, what is $\E\big[\sum_i b_i^2\big]$, assuming $\Pr[h(x)=h(y)] = 1/m$ exactly?`,
          answer: { type: "number", tol: 0.001, value: (p) => 2 * p.n - 1 },
          hints: [
            T`$\sum_i b_i^2$ counts ordered pairs $(x, y)$ of keys that land in the same bucket, including the pairs with $x = y$.`,
            T`There are $n$ pairs with $x = y$, which always collide. Each of the $n(n-1)$ ordered pairs with $x \ne y$ collides with probability $1/m$.`,
          ],
          solution: (p) => T`$\sum_i b_i^2 = \sum_{x,y}\one[h(x) = h(y)] = n + \sum_{x\ne y}\one[h(x)=h(y)]$, so its expectation is $n + n(n-1)/m = 2n - 1 = ${N(2 * p.n - 1)}$.

          By Markov, $\Pr[\sum b_i^2 \ge 4n] < \tfrac12$. So after an expected two tries the second-level tables use total space below $4n$, and each second-level table is collision-free with probability at least $\tfrac12$ by the main problem's argument. That gives linear space and $O(1)$ worst-case lookups.`,
          takeaway: T`$\E[\sum b_i^2] < 2n$, so squaring bucket sizes costs only a constant factor on average.`,
        },
      ],
    },

    {
      id: "reverse",
      title: "Good on average, good often?",
      level: 2,
      // pairs where the answer isn't 1/2 (there the complement mistake would be "right")
      gen: (r) => r.pick([[80, 50], [80, 70], [85, 50], [85, 60], [90, 50], [90, 60], [90, 70]].map(([avg, cut]) => ({ avg, cut }))),
      prompt: (p) => T`Exam scores lie in $[0, 100]$ and the class average is $${p.avg}$. At least what fraction of the class scored strictly above $${p.cut}$?`,
      answer: {
        type: "number", tol: 0.002, value: (p) => 1 - (100 - p.avg) / (100 - p.cut),
        traps: [{ value: (p) => (100 - p.avg) / (100 - p.cut), say: T`That's the bound on the fraction at or below the cutoff. Subtract from 1.` }],
      },
      hints: [
        T`Markov needs a nonnegative variable that is large when the score is low. Try the gap to the maximum, $Y = 100 - X$.`,
        (p) => T`$Y$ has mean $${100 - p.avg}$, and scoring at most $${p.cut}$ means $Y \ge ${100 - p.cut}$. Bound that probability, then take the complement.`,
      ],
      solution: (p) => {
        const f = (100 - p.avg) / (100 - p.cut);
        return T`$Y = 100 - X \ge 0$ has mean $${100 - p.avg}$. Scoring at most $${p.cut}$ means $Y \ge ${100 - p.cut}$, so by Markov
        $$\Pr[X \le ${p.cut}] = \Pr[Y \ge ${100 - p.cut}] \le \frac{${100 - p.avg}}{${100 - p.cut}} = ${N(f, 4)},$$
        and at least $${N(1 - f, 4)}$ of the class scored above $${p.cut}$.

        The bound is tight. Let a fraction $${N(f, 4)}$ score exactly $${p.cut}$ and the rest score $100$. The average is $${N(f, 4)}\cdot ${p.cut} + ${N(1 - f, 4)}\cdot 100 = ${p.avg}$.`;
      },
      visual: (el, p) => {
        const f = (100 - p.avg) / (100 - p.cut);
        chart(el, {
          height: 200,
          x: { min: 0, max: 106, label: "score", name: "score" },
          y: { min: 0, max: 1, label: "fraction of the class (the extremal class)" },
          series: [{ label: "fraction", color: "var(--s1)", type: "bars", step: 8, data: [[p.cut, f], [100, 1 - f]] }],
          marks: [{ type: "vline", x: p.avg, label: `average ${p.avg}`, color: "var(--s2)" }],
        });
      },
      takeaway: "A bounded quantity with a high average is often high. Apply Markov to the gap to the maximum.",
      followups: [
        {
          id: "reverse-approx",
          title: "Boosting an approximation algorithm",
          teaser: "Use the same trick on an approximation algorithm.",
          level: 2,
          gen: (r) => ({ mu: r.pick([0.9, 0.95]), theta: 0.8 }),
          prompt: (p) => T`A randomized algorithm returns a solution whose value is a fraction $X \in [0,1]$ of the optimum, with $\E[X] \ge ${p.mu}$. How many independent runs do you need so that, with probability at least $0.99$, at least one run achieves $X > ${p.theta}$? Use the reverse Markov bound.`,
          answer: {
            type: "number", int: true,
            value: (p) => { const q = (p.mu - p.theta) / (1 - p.theta); return Math.ceil(Math.log(100) / -Math.log(1 - q) - 1e-12); },
          },
          hints: [
            (p) => T`Reverse Markov with the upper bound $1$ gives $\Pr[X > ${p.theta}] \ge \frac{\E[X] - ${p.theta}}{1 - ${p.theta}}$. Call this $q$.`,
            T`All $k$ independent runs fail with probability at most $(1 - q)^k$. Find the smallest $k$ that makes this at most $0.01$.`,
          ],
          solution: (p) => {
            const q = (p.mu - p.theta) / (1 - p.theta);
            const k = Math.ceil(Math.log(100) / -Math.log(1 - q) - 1e-12);
            return T`Reverse Markov with $B = 1$ gives $\Pr[X > ${p.theta}] \ge \frac{${p.mu} - ${p.theta}}{1 - ${p.theta}} = ${N(q, 3)}$. All $k$ runs fail with probability at most $(1 - ${N(q, 3)})^k$, which is at most $0.01$ once $k \ge \ln 100 / \ln\frac{1}{${N(1 - q, 3)}} = ${N(Math.log(100) / -Math.log(1 - q), 4)}$. So $k = ${k}$.`;
          },
          takeaway: "Expected quality, a bound on the maximum and repetition give high-probability quality.",
        },
      ],
    },

    {
      id: "restarts",
      title: "Restart, or keep waiting?",
      level: 3,
      gen: (r) => {
        const T0 = r.pick([5, 10, 20]);
        const ratio = r.pick([6, 10]); // short tables; at 8 the integer optimum equals e^{-B/(eT)} to 0.05%
        return { T: T0, B: T0 * ratio, ratio };
      },
      prompt: (p) => T`A Las Vegas algorithm always returns the right answer, and its running time has expectation $${p.T}$ seconds. You know nothing else about its distribution. You have a budget of $${p.B}$ seconds, which you may split into $k$ equal runs, restarting with fresh randomness each time (a run that hasn't finished is abandoned). Using only Markov's inequality, what is the smallest failure probability you can guarantee?`,
      answer: {
        type: "number", tol: 0.001, value: (p) => restartBound(p.ratio).best,
        traps: [
          { value: (p) => 1 / p.ratio, say: "That's a single long run. Can splitting it help?" },
          { value: (p) => Math.exp(-p.ratio / Math.E), say: T`That's the continuous optimum $e^{-B/(eT)}$, but $k$ has to be an integer.`, tol: 0.0005 },
        ],
      },
      hints: [
        T`By Markov, a single run of length $L$ fails with probability at most $T/L$.`,
        (p) => T`Runs use fresh randomness, so they fail independently. $k$ runs of length $${p.B}/k$ all fail with probability at most $(k\cdot ${p.T}/${p.B})^k$.`,
        (p) => T`More runs means more chances, but each run is shorter. Evaluate $(k/${p.ratio})^k$ for $k = 1, 2, 3, \dots$ and take the smallest.`,
      ],
      solution: (p) => {
        const { best, k } = restartBound(p.ratio);
        const rows = [];
        for (let j = 1; j <= Math.min(p.ratio, 8); j++) rows.push(T`k = ${j}\colon ${N(Math.pow(j / p.ratio, j), 4)}`);
        return T`A run of length $L$ fails with probability at most $T/L$ by Markov, and independent runs fail independently. With $k$ runs of length $B/k$,
        $$\Pr[\text{all fail}] \le \left(\frac{kT}{B}\right)^{k} = \left(\frac{k}{${p.ratio}}\right)^{k}.$$
        The values are $${rows.join(",\\quad ")}$. The best is $k = ${k}$, with bound $${N(best, 4)}$.`;
      },
      visual: (el, p) => {
        const data = [];
        for (let k = 1; k <= p.ratio; k++) data.push([k, Math.pow(k / p.ratio, k)]);
        const cont = [];
        for (let x = 1; x <= p.ratio; x += 0.05) cont.push([+x.toFixed(2), Math.pow(x / p.ratio, x)]);
        chart(el, {
          height: 230,
          x: { min: 0.5, max: p.ratio + 0.5, label: "number of runs k", name: "k", int: true },
          y: { min: Math.min(...data.map((d) => d[1])) / 3, max: 1.2, log: true, label: "guaranteed failure probability" },
          series: [
            { label: "(k T / B)^k", color: "var(--s1)", type: "bars", data },
            { label: "continuous", color: "var(--ink-3)", dash: "4 4", data: cont, nohover: true },
          ],
          marks: [{ type: "vline", x: p.ratio / Math.E, label: "B/(eT)", color: "var(--s2)" }],
        });
      },
      takeaway: "Markov alone can't promise much from one run, but restarts compound it.",
      followups: [
        {
          id: "restarts-rate",
          title: "The optimal restart length",
          teaser: "As the budget grows, how fast can the guaranteed failure probability fall?",
          level: 2,
          prompt: () => T`Write $T$ for the expected running time and $B$ for the budget, and treat $k$ as continuous. For $B \gg T$, the best guarantee $\min_k (kT/B)^k$ behaves like $e^{-cB/T}$. What is $c$?`,
          answer: { type: "number", approx: true, tol: 0.005, value: () => 1 / Math.E },
          hints: [
            T`Substitute $x = kT/B$, which is Markov's bound for a single run of length $B/k$. Then $k = xB/T$ and the bound is $x^{xB/T} = e^{(B/T)\,x\ln x}$.`,
            T`So you want the minimum of $x\ln x$. Set its derivative $\ln x + 1$ to zero.`,
          ],
          solution: () => T`With $x = kT/B$, the bound is $\exp\big(\tfrac{B}{T}\, x\ln x\big)$. The function $x\ln x$ is minimized at $x = 1/e$, where it equals $-1/e$. So the bound is $e^{-B/(eT)}$ and $c = 1/e \approx 0.368$.

          Read it as advice. Restart every $eT$ seconds, where $T$ is the expected running time, and each run fails with probability at most $1/e$ by Markov.`,
          takeaway: T`Restart every $e \cdot \E[\text{time}]$, and the failure probability drops like $e^{-B/(eT)}$.`,
        },
        {
          id: "restarts-exp",
          title: "When restarts don't help",
          teaser: "Restarts guard against heavy tails. What if the tail is light?",
          level: 2,
          prompt: (p) => T`Suppose you learn that the running time is exactly exponential with mean $${p.T}$ seconds. With the same budget of $${p.B}$ seconds, restarting $k$ times instead of running once`,
          answer: {
            type: "choice",
            options: () => ["lowers the failure probability", "makes no difference", "raises the failure probability", T`depends on $k$`],
            correct: () => 1,
            why: [T`Compute it. One run fails with probability $e^{-B/T}$, and $k$ runs fail with probability $(e^{-B/(kT)})^k$.`, null, T`Compute it. $(e^{-B/(kT)})^k = e^{-B/T}$.`, T`Compute $(e^{-B/(kT)})^k$.`],
          },
          hints: [
            T`An exponential running time is memoryless. A run that has gone $t$ seconds without finishing is exactly as good as a fresh one.`,
            T`A run of length $L$ fails with probability $e^{-L/T}$. Compare one run of length $B$ with $k$ runs of length $B/k$.`,
          ],
          solution: (p) => T`For an exponential running time, a run of length $L$ fails with probability $e^{-L/T}$, so $k$ runs of length $B/k$ fail with probability $(e^{-B/(kT)})^k = e^{-B/T} = e^{-${p.ratio}} \approx ${N(Math.exp(-p.ratio))}$, independent of $k$. The exponential is memoryless, so an unfinished run is exactly as good as a fresh one.

          Restarts help when the distribution is heavy-tailed, where a run that has gone on for a long time is likely to go on much longer (as with SAT solvers on unlucky branches). They hurt for light-tailed, concentrated running times. Markov has to plan for the worst case, which is a two-point distribution, and restarts are exactly right against that.`,
          takeaway: "Restarts protect against heavy tails, and memoryless running times are unaffected.",
        },
      ],
    },

    {
      id: "tight",
      title: "Tight at one threshold",
      level: 2,
      gen: (r) => r.pick([{ mu: 1, a: 2, b: 3 }, { mu: 1, a: 4, b: 5 }, { mu: 2, a: 5, b: 8 }]),
      prompt: (p) => T`$X \ge 0$ has $\E[X] = ${p.mu}$, and Markov's bound at $${p.a}$ is attained, meaning $\Pr[X \ge ${p.a}] = ${p.mu}/${p.a}$. What is the largest possible value of $\Pr[X \ge ${p.b}]$?`,
      answer: { type: "number", abs: 1e-9, value: () => 0, traps: [{ value: (p) => p.mu / p.b, say: (p) => T`That's Markov's bound at $${p.b}$. But the distribution is already pinned down by being tight at $${p.a}$.` }] },
      hints: [
        (p) => T`The event $X \ge ${p.a}$ alone contributes at least $${p.a}\cdot\frac{${p.mu}}{${p.a}} = ${p.mu}$ to the mean, which is the whole mean.`,
        T`If any of that mass sat strictly above the threshold, the mean would be larger than it is. Where must all the mass be?`,
      ],
      solution: (p) => T`$\E[X] \ge \E[X\,\one[X \ge ${p.a}]] \ge ${p.a}\Pr[X \ge ${p.a}] = ${p.mu}$, and both inequalities must be equalities. So all the mass is at $0$ or exactly at $${p.a}$, and $\Pr[X \ge ${p.b}] = 0$.

      Markov's bound at different thresholds can't be attained at the same time. A distribution that saturates it at one $a$ has nothing beyond $a$ at all.`,
      visual: (el, p) => chart(el, {
        height: 190,
        x: { min: -0.6, max: p.b + 1, label: "x", name: "x", int: true },
        y: { min: 0, max: 1, label: "Pr[X = x] for the only distribution attaining the bound" },
        series: [{ label: "Pr[X = x]", color: "var(--s1)", type: "bars", step: 1, data: [[0, 1 - p.mu / p.a], [p.a, p.mu / p.a]] }],
        marks: [{ type: "vline", x: p.b, label: `no mass at ${p.b} or above`, color: "var(--s8)" }],
      }),
      takeaway: "Markov is tight only for the two-point distribution on {0, a}.",
      followups: [
        {
          id: "tight-half",
          title: "Half of Markov",
          teaser: "What if the bound is only half attained?",
          level: 2,
          prompt: (p) => T`Now $\E[X] = ${p.mu}$ and $\Pr[X \ge ${p.a}] = \frac{${p.mu}}{${2 * p.a}}$, half of Markov's bound. What is the largest possible $\Pr[X \ge ${2 * p.a}]$?`,
          answer: { type: "number", tol: 0.001, value: (p) => p.mu / (2 * p.a) },
          hints: [
            T`To make the far tail as heavy as possible, spend as little of the mean as you can. Put mass exactly at the thresholds and nowhere in between.`,
            (p) => T`Let $q = \Pr[X \ge ${2 * p.a}]$ and place $q$ at $${2 * p.a}$, $\frac{${p.mu}}{${2 * p.a}} - q$ at $${p.a}$ and the rest at $0$. The mean must not exceed $${p.mu}$.`,
          ],
          solution: (p) => T`With $q = \Pr[X \ge ${2 * p.a}]$, the mean is at least $${2 * p.a}q + ${p.a}\big(\tfrac{${p.mu}}{${2 * p.a}} - q\big) = \tfrac{${p.mu}}{2} + ${p.a}q$, which must be at most $${p.mu}$. So $q \le \frac{${p.mu}}{${2 * p.a}}$. Putting mass $\frac{${p.mu}}{${2 * p.a}}$ at $${2 * p.a}$ and the rest at $0$ achieves it, and that is Markov's bound at $${2 * p.a}$ exactly.`,
          takeaway: "Slack at one threshold is what allows mass further out.",
        },
      ],
    },
  ],
};
