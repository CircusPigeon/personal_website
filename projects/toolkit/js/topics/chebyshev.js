import { binomTailGE, binomLogPmf } from "../num.js?v=4e31681f51bf";
import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { curves, pairedBars } from "../viz/pics.js?v=4e31681f51bf";
import { controls, stats } from "../widgets.js?v=4e31681f51bf";
import { pow10, fromLog10 } from "../viz/tails.js?v=4e31681f51bf";

const T = String.raw;

const medianFail = (k) => binomTailGE(k, 0.25, (k + 1) / 2);

export default {
  id: "chebyshev",
  name: "Chebyshev & the second moment",
  short: "Chebyshev",
  area: "conc",
  blurb: "Variance alone gives polynomial tails, and needs only pairwise independence. The second moment method proves things exist.",
  seeAlso: ["markov", "chernoff", "linearity"],
  learn: {
    intro: T`Chebyshev's inequality is Markov applied to $(X - \mu)^2$, which gives $\Pr[|X - \mu| \ge t] \le \Var[X]/t^2$. Its tails decay only like $1/t^2$, far more slowly than Chernoff's. Two things keep it indispensable.

    First, the variance of a sum only involves **pairs** of summands. So Chebyshev works with pairwise-independent randomness, where any two of the random choices are independent but three may not be, which can be generated from very few random bits (hash functions, small sample spaces), while Chernoff needs full independence. Second, there is the **second moment method**. If $\Var[X] \ll \E[X]^2$ then $X$ is concentrated around its mean, and in particular $X > 0$ with high probability. That is how thresholds in random graphs are proved.`,
    facts: [
      { name: "Chebyshev", tex: T`$$\Pr\big[|X - \E[X]| \ge t\big] \le \frac{\Var[X]}{t^2}, \qquad \Pr\big[|X - \E[X]| \ge k\sigma\big] \le \frac1{k^2}$$`, when: T`Holds for any $X$ with finite variance.` },
      { name: "Variance of a sum", tex: T`$$\Var\Big[\sum_i X_i\Big] = \sum_i \Var[X_i] + \sum_{i \ne j}\Cov[X_i, X_j]$$`, when: T`Pairwise independence makes every covariance $0$, so the variances simply add.` },
      { name: "Second moment method", tex: T`$$\Pr[X = 0] \le \frac{\Var[X]}{\E[X]^2}, \qquad \Pr[X > 0] \ge \frac{\E[X]^2}{\E[X^2]}$$`, when: T`The first is Chebyshev with $t = \E[X]$. The second is stronger, comes from Cauchy–Schwarz and needs $X \ge 0$.` },
      { name: "One-sided (Cantelli)", tex: T`$$\Pr[X - \mu \ge t] \le \frac{\sigma^2}{\sigma^2 + t^2}$$`, when: "Slightly better than Chebyshev when only one tail matters." },
    ],
    sections: [
      {
        title: "A worked example, and how loose it is",
        body: T`Flip $100$ fair coins and let $X$ be the number of heads. Each flip contributes a $0$ or $1$ with variance $p(1 - p) = \tfrac14$, so $\E[X] = 50$ and $\Var[X] = 100\cdot\tfrac14 = 25$, giving $\sigma = 5$.

        Chebyshev says $\Pr[|X - 50| \ge 10] \le 25/10^2 = 0.25$. The true probability is about $0.057$. Twenty heads away from the mean, Chebyshev gives $25/400 \approx 0.06$ while the truth is about $8\times 10^{-5}$.

        So Chebyshev is off by a factor of four at two standard deviations and by a factor of almost a thousand at four. For sums of independent terms that is the price of using only the variance, and Chernoff closes the gap. The point of Chebyshev is that it still works when the terms are only pairwise independent, or when you can compute a variance but nothing else.`,
      },
      {
        title: T`What a number of standard deviations buys you`,
        body: T`Chebyshev says that $X$ is more than $k$ standard deviations from its mean with probability at most $\frac1{k^2}$. The proof is Markov applied to $(X - \mu)^2$, whose mean is $\sigma^2$, so the variance is all it uses.

        The bound is tight for some distribution. Let $X$ be $\pm k$ with probability $\frac1{2k^2}$ each and $0$ otherwise. It has mean $0$ and variance $1$, and it reaches $k$ standard deviations with probability exactly $\frac1{k^2}$. So nothing better can hold if the variance is all you know.

        For a normal, the true chance of being $3$ standard deviations away is about $0.3\%$, while Chebyshev only says at most $11\%$. So it's usually far from the truth for well-behaved distributions. Its value is that it asks so little. It applies to dependent variables whenever you can bound covariances, as with pairwise independent hashing. And variances add, so an average of $n$ independent terms deviates by about $\frac{\sigma}{\sqrt n}$, which gives $\Pr\big[|\bar X - \mu| \ge t\big] \le \frac{\sigma^2}{nt^2}$.`,
      },
      {
        title: "The second moment method, step by step",
        body: T`To prove that a random structure contains some pattern with high probability, go through four steps.
        <ol>
          <li>Let $X = \sum_\tau \one_\tau$ count copies of the pattern, one indicator per potential copy $\tau$.</li>
          <li>Check that $\E[X] \to \infty$. If $\E[X] \to 0$, the first moment already shows there are no copies.</li>
          <li>Expand $\Var[X] = \sum_{\tau, \tau'}\Cov[\one_\tau, \one_{\tau'}]$. Pairs of copies built from disjoint random choices are independent and contribute $0$.</li>
          <li>Show the remaining overlapping pairs contribute $o(\E[X]^2)$. Then $\Pr[X = 0] \le \Var[X]/\E[X]^2 \to 0$.</li>
        </ol>
        Almost all of the work is step 3, counting the pairs of copies that overlap and how much they overlap. The triangle problem below goes through it for $G(n, p)$, the random graph on $n$ vertices in which each edge is present independently with probability $p$.`,
      },
      {
        title: "Why only pairs matter",
        body: T`$\Var[X] = \E[(X-\mu)^2]$, and squaring a sum produces only products of two terms, $(\sum_i Y_i)^2 = \sum_{i,j} Y_iY_j$. So the variance of a sum depends only on the joint distributions of pairs. If the $X_i$ are pairwise independent, $\Var[\sum X_i] = \sum \Var[X_i]$ exactly as for fully independent variables, and Chebyshev gives the same bound.

        Chernoff, in contrast, uses $\E[e^{\lambda X}]$, which involves every moment and so all of the joint structure. With only pairwise independence the tail really can be as heavy as Chebyshev allows. The playground shows a construction where it is.`,
      },
      {
        title: "The median trick",
        body: T`Chebyshev gives a constant failure probability cheaply, say at most $\tfrac14$. To get failure $\delta$, don't push Chebyshev harder, since that costs a factor $1/\delta$. Instead take $k = O(\log(1/\delta))$ independent estimates and output their median. The median is bad only if at least half the estimates are bad, which by Chernoff has probability $e^{-\Omega(k)}$. This "median of means" pattern is everywhere in streaming algorithms.`,
      },
    ],
    playground: {
      title: "Same variance, very different tails",
      caption: T`Take $k$ uniform seed bits $s \in \{0,1\}^k$ and output the $n = 2^k - 1$ bits $b_a = \langle s, a\rangle \bmod 2$ for every nonzero $a$. These bits are uniform and pairwise independent, so their sum $S$ has the same mean $n/2$ and variance $n/4$ as $n$ independent coin flips. But $S = 2^{k-1}$ unless $s = 0$, when $S = 0$. So the tail $\Pr[|S - n/2| \ge t]$ stays at $2^{-k} \approx 1/n$, which is exactly the size Chebyshev allows.`,
      mount(el) {
        let k = 6;
        controls(el, [{ id: "k", type: "range", label: "seed bits k", min: 2, max: 12, value: k, fmt: (v) => `${v}  (n = ${2 ** v - 1})` }], (v) => { k = v.k; draw(); });
        const c = chart(el, { height: 270, x: { min: 0, max: 1 }, y: { min: -5, max: 0 }, series: [] });
        const st = stats(el, [{ id: "n", label: "n bits" }, { id: "pw", label: "Pr[S = 0], pairwise" }, { id: "ind", label: "Pr[S = 0], independent" }, { id: "ch", label: "Chebyshev at t = n/2" }]);
        function draw() {
          const n = 2 ** k - 1, mu = n / 2;
          const ts = [];
          for (let t = 1; t <= mu + 1e-9; t += Math.max(0.5, mu / 120)) ts.push(+t.toFixed(3));
          if (ts[ts.length - 1] !== mu) ts.push(mu);
          // independent: two-sided tail of Bin(n, 1/2)
          const lp = [];
          for (let j = 0; j <= n; j++) lp.push(binomLogPmf(n, 0.5, j));
          const indTail = (t) => {
            let s = 0;
            for (let j = 0; j <= n; j++) if (Math.abs(j - mu) >= t - 1e-9) s += Math.exp(lp[j]);
            return s;
          };
          const pwTail = (t) => (t <= 0.5 ? 1 : 2 ** -k); // S = n/2 + 1/2 w.p. 1 - 2^-k, S = 0 w.p. 2^-k
          const lo = Math.max(-40, Math.floor(Math.log10(indTail(mu))) - 1);
          const ticks = [];
          const step = lo < -20 ? 10 : lo < -8 ? 4 : 1;
          for (let v = 0; v >= lo; v -= step) ticks.push(v);
          c.update({
            x: { min: 0.5, max: mu, label: "deviation t", name: "t" },
            y: { min: lo, max: 0.1, label: "Pr[|S − n/2| ≥ t]", ticks, fmt: (v) => pow10(Math.round(v)), tipFmt: fromLog10 },
            series: [
              { label: "Chebyshev n/(4t²)", color: "var(--ink-2)", data: ts.map((t) => [t, Math.min(0, Math.log10(n / (4 * t * t)))]) },
              { label: "pairwise-independent bits", color: "var(--s2)", width: 2.5, data: ts.map((t) => [t, Math.log10(pwTail(t))]) },
              { label: "independent bits", color: "var(--s1)", width: 2.5, data: ts.map((t) => [t, Math.max(lo - 1, Math.log10(indTail(t)))]) },
            ],
          });
          st.update({ n: fmt(n), pw: fmt(2 ** -k, 3), ind: fmt(2 ** -n, 3), ch: fmt(1 / n, 3) });
        }
        draw();
      },
    },
    thumbs: [
      T`Chebyshev at $k$ standard deviations gives $1/k^2$, while the truth for sums of independent terms is like $e^{-k^2/2}$. At $k = 3$ that is $0.11$ against $0.003$.`,
      T`To show $X > 0$ with high probability, show $\Var[X] = o(\E[X]^2)$. Usually the work is counting the pairs of events that overlap.`,
      T`The sample size from Chebyshev is $\sigma^2/(\eps^2\delta)$. Switching to median-of-means turns the $1/\delta$ into $\log(1/\delta)$.`,
      T`Pairwise-independent hash families such as $h(x) = ax + b \bmod p$ use $O(\log n)$ random bits and support every Chebyshev argument.`,
    ],
    uses: [
      T`<b>Random graph thresholds.</b> $G(n,p)$ contains a triangle with high probability exactly when $p \gg 1/n$, by the first moment below the threshold and the second moment above it.`,
      T`<b>Streaming.</b> The AMS estimator for $F_2$ uses 4-wise independent signs and Chebyshev, then the median trick.`,
      T`<b>Derandomization.</b> Pairwise-independent sample spaces of size $O(n)$ give deterministic algorithms (for MAX-CUT, by trying every seed).`,
      T`<b>Coupon collector concentration.</b> $\Var[T] < \tfrac{\pi^2}{6}n^2$, so $T = n\ln n \pm O(n)$ with constant probability.`,
    ],
    refs: [
      { title: "Probability and Computing", by: "Michael Mitzenmacher and Eli Upfal", year: 2017, note: T`Chapter 3 covers Chebyshev's inequality, the second moment method and the median trick.` },
      { title: "The Probabilistic Method", by: "Noga Alon and Joel Spencer", year: 2016, note: T`Chapter 4 is the second moment method, with thresholds for random graphs worked in detail.` },
    ],
  },

  problems: [
    {
      id: "polling",
      title: "How many people to poll?",
      level: 1,
      gen: (r) => ({ eps: r.pick([0.05, 0.02, 0.01]), delta: r.pick([0.05, 0.1]) }),
      prompt: (p) => T`You estimate the fraction $q$ of voters who support a proposal by asking $n$ uniformly random voters (with replacement) and reporting the sample fraction $\hat q$. Using Chebyshev's inequality and $\Var[\hat q] \le \frac{1}{4n}$, what is the smallest $n$ that guarantees $|\hat q - q| < ${p.eps}$ with probability at least $${1 - p.delta}$?`,
      answer: { type: "number", tol: 0.005, value: (p) => 1 / (4 * p.eps * p.eps * p.delta) },
      hints: [
        T`Chebyshev gives $\Pr[|\hat q - q| \ge \eps] \le \frac{\Var[\hat q]}{\eps^2} \le \frac{1}{4n\eps^2}$.`,
        (p) => T`Require $\frac{1}{4n\cdot ${p.eps}^2} \le ${p.delta}$ and solve for $n$.`,
      ],
      solution: (p) => T`$\hat q$ is an average of $n$ independent Bernoulli($q$) variables, so $\Var[\hat q] = q(1-q)/n \le 1/(4n)$. Chebyshev gives $\Pr[|\hat q - q| \ge ${p.eps}] \le \frac{1}{4n\cdot ${p.eps}^2}$. For this to be at most $${p.delta}$ we need
      $$n \ge \frac{1}{4\cdot ${p.eps}^2 \cdot ${p.delta}} = ${N(1 / (4 * p.eps * p.eps * p.delta))}.$$
      The population size isn't in the formula. Polling $${N(1 / (4 * p.eps * p.eps * p.delta))}$ people works equally well for a town or a country.`,
      takeaway: T`Chebyshev's sample size is $\sigma^2/(\eps^2\delta)$.`,
      followups: [
        {
          id: "polling-hoeffding",
          title: "The same poll with Hoeffding",
          teaser: "Chebyshev used only the variance. What does independence buy?",
          level: 1,
          prompt: (p) => T`Now use Hoeffding's inequality, $\Pr[|\hat q - q| \ge \eps] \le 2e^{-2n\eps^2}$. What is the smallest integer $n$ that guarantees $|\hat q - q| < ${p.eps}$ with probability at least $${1 - p.delta}$?`,
          answer: { type: "number", approx: true, int: true, slack: 1, value: (p) => Math.ceil(Math.log(2 / p.delta) / (2 * p.eps * p.eps)) },
          hints: [
            (p) => T`Same target, different tail bound. Require $2e^{-2n\cdot${p.eps}^2} \le ${p.delta}$.`,
            (p) => T`Take logs to get $n \ge \ln(2/${p.delta})/(2\cdot ${p.eps}^2)$.`,
          ],
          solution: (p) => T`$n \ge \frac{\ln(2/${p.delta})}{2\cdot ${p.eps}^2} = ${N(Math.log(2 / p.delta) / (2 * p.eps * p.eps), 5)}$, so $n = ${Math.ceil(Math.log(2 / p.delta) / (2 * p.eps * p.eps))}$, against Chebyshev's $${N(1 / (4 * p.eps * p.eps * p.delta))}$. At $\delta = ${p.delta}$ the gain is a factor of about $${N(1 / (4 * p.eps * p.eps * p.delta) / (Math.log(2 / p.delta) / (2 * p.eps * p.eps)), 2)}$. The real difference shows at small $\delta$.`,
          takeaway: T`Hoeffding's sample size is $\ln(2/\delta)/(2\eps^2)$.`,
        },
        {
          id: "polling-town",
          title: "A small town",
          teaser: "Polling without asking anyone twice.",
          level: 2,
          prompt: (p) => T`Back to Chebyshev. Now the town has exactly $N = ${N(1 / (4 * p.eps * p.eps * p.delta))}$ voters, and you poll without replacement, so nobody is asked twice. Any two draws are then slightly negatively correlated, with covariance $-q(1 - q)/(N - 1)$ between their indicators. Using the worst case $q = \tfrac12$, what is the smallest $n$ that guarantees $|\hat q - q| < ${p.eps}$ with probability at least $${1 - p.delta}$?`,
          answer: {
            type: "number", int: true, approx: true, slack: 1,
            value: (p) => { const n0 = 1 / (4 * p.eps * p.eps * p.delta); return Math.ceil((n0 * n0) / (2 * n0 - 1)); },
            traps: [{ value: (p) => 1 / (4 * p.eps * p.eps * p.delta), say: "That's the answer with replacement. The negative covariances shrink the variance." }],
          },
          hints: [
            T`The number of yes answers has $n$ variances $q(1 - q)$ and $n(n - 1)$ covariances $-q(1-q)/(N-1)$.`,
            T`That gives $\Var[\hat q] = \frac{q(1-q)}{n}\cdot\frac{N - n}{N - 1}$.`,
            (p) => T`With $q = \tfrac12$, require $\frac{1}{4n}\cdot\frac{N - n}{N - 1} \le ${p.eps}^2 \cdot ${p.delta}$, where $\frac{1}{${p.eps}^2 \cdot ${p.delta}} = 4N$.`,
          ],
          solution: (p) => {
            const n0 = 1 / (4 * p.eps * p.eps * p.delta);
            return T`$\Var\big[\sum \text{answers}\big] = nq(1-q) - n(n-1)\frac{q(1-q)}{N-1}$, so $\Var[\hat q] = \frac{q(1-q)}{n}\cdot\frac{N-n}{N-1}$. The second factor is the finite population correction. With $q = \tfrac12$, Chebyshev needs $\frac{N - n}{n(N - 1)} \le \frac1N$, that is $n \ge \frac{N^2}{2N - 1}$, so $n = ${Math.ceil((n0 * n0) / (2 * n0 - 1))}$, about half the town and half of what sampling with replacement needs. The correction matters only when the sample is a real fraction of the population. Asking all $N$ voters gives variance $0$, and for a country of millions the factor is essentially $1$.`;
          },
          takeaway: T`Sampling $n$ out of $N$ without replacement multiplies the variance by $\frac{N - n}{N - 1}$.`,
        },
      ],
    },

    {
      id: "second-moment-fixed",
      title: "A second-moment lower bound",
      level: 2,
      prompt: () => T`Let $X$ be the number of fixed points of a uniformly random permutation of $[n]$, with $n \ge 2$. What lower bound on $\Pr[X > 0]$ does the second moment method give, using only $\E[X]$ and $\E[X^2]$?`,
      answer: { type: "number", tol: 0.001, value: () => 0.5, traps: [{ value: () => 0, say: T`That's what Chebyshev's form $\Pr[X = 0] \le \Var[X]/\E[X]^2 = 1$ gives. The Cauchy–Schwarz form is stronger.` }, { value: () => 1, say: T`$\E[X] = 1$, but $\E[X]^2$ has to be divided by $\E[X^2]$.` }] },
      hints: [
        T`Write $X = \sum_i \one[\sigma(i) = i]$. Then $\E[X] = n \cdot \tfrac1n = 1$.`,
        T`$\E[X^2] = \sum_{i,j}\Pr[\sigma(i) = i \text{ and } \sigma(j) = j]$. The $n$ terms with $i = j$ give $1$, and each of the $n(n-1)$ terms with $i \ne j$ is $\frac{1}{n(n-1)}$.`,
        T`So $\E[X^2] = 2$. Use $\Pr[X > 0] \ge \E[X]^2/\E[X^2]$.`,
      ],
      solution: () => T`$\E[X] = 1$ and $\E[X^2] = 1 + n(n-1)\cdot\frac{1}{n(n-1)} = 2$, so $\E[X]^2/\E[X^2] = 1/2$. The inequality comes from Cauchy–Schwarz, since $\E[X] = \E[X\one[X>0]] \le \sqrt{\E[X^2]\Pr[X>0]}$.

      The weaker Chebyshev form gives nothing here, because $\Var[X]/\E[X]^2 = 1$. The Cauchy–Schwarz form is never worse, since $\E[X]^2/\E[X^2] = 1/(1 + \Var[X]/\E[X]^2)$.`,
      takeaway: T`$\Pr[X > 0] \ge \E[X]^2/\E[X^2] = 1/(1 + \Var[X]/\E[X]^2)$.`,
      followups: [
        {
          id: "second-moment-truth",
          title: "The true value",
          teaser: "How far is 1/2 from the truth?",
          level: 2,
          prompt: () => T`What is $\lim_{n\to\infty} \Pr[X > 0]$, the probability that a random permutation has at least one fixed point?`,
          answer: { type: "number", approx: true, tol: 0.002, value: () => 1 - 1 / Math.E },
          hints: [
            T`By inclusion–exclusion, $\Pr[X = 0] = \sum_{k=0}^{n}\frac{(-1)^k}{k!}$.`,
            T`That sum is the start of the series for $e^{-1}$. Take the complement.`,
          ],
          solution: () => T`$\Pr[X = 0] = \sum_{k=0}^n \frac{(-1)^k}{k!} \to e^{-1}$, so $\Pr[X > 0] \to 1 - 1/e \approx 0.632$. The second moment bound $0.5$ is in the right range. It can never prove more than $\E[X]^2/\E[X^2]$, which is why it's a tool for showing $\Pr[X > 0] \to 1$ (when $\Var[X] = o(\E[X]^2)$) rather than for computing constants.`,
          takeaway: "The second moment method is for 'with high probability', not for exact constants.",
        },
      ],
    },

    {
      id: "median",
      title: "The median trick",
      level: 2,
      gen: (r) => ({ k: r.pick([3, 5]) }),
      prompt: (p) => T`An estimator is within $\eps$ of the truth with probability at least $3/4$ (from Chebyshev). You run $k = ${p.k}$ independent copies and output their median. Assuming each copy fails with probability exactly $1/4$, what is the probability that the median is not within $\eps$?`,
      answer: { type: "number", tol: 0.01, value: (p) => medianFail(p.k), traps: [{ value: (p) => 0.25 ** ((p.k + 1) / 2), say: "That's the chance that a particular half fails. Any majority of copies failing is enough." }] },
      hints: [
        T`If more than half the estimates are within $\eps$, so is the median. So the median fails only if at least $(k+1)/2$ copies fail.`,
        (p) => T`That's $\Pr[\Bin(${p.k}, \tfrac14) \ge ${(p.k + 1) / 2}]$. Add up the few terms, starting with $\binom{${p.k}}{${(p.k + 1) / 2}}(\tfrac14)^{${(p.k + 1) / 2}}(\tfrac34)^{${(p.k - 1) / 2}}$.`,
      ],
      solution: (p) => T`The median is outside $[\theta - \eps, \theta + \eps]$ only if at least $${(p.k + 1) / 2}$ of the $${p.k}$ estimates are. So the failure probability is at most
      $$\Pr[\Bin(${p.k}, \tfrac14) \ge ${(p.k + 1) / 2}] = \sum_{j=${(p.k + 1) / 2}}^{${p.k}} \binom{${p.k}}{j}\left(\tfrac14\right)^j\left(\tfrac34\right)^{${p.k}-j} \approx ${N(medianFail(p.k))}.$$
      Each estimate only needed constant success probability, and the median boosts it exponentially in $k$.`,
      visual: (el, p) => {
        const pm = (j) => Math.exp(binomLogPmf(p.k, 0.25, j));
        const half = (p.k + 1) / 2;
        chart(el, {
          height: 200,
          x: { min: -0.6, max: p.k + 0.6, int: true, label: `copies (out of ${p.k}) that miss`, name: "misses" },
          y: { min: 0, max: Math.max(pm(0), pm(1)) * 1.2, label: "probability" },
          series: [
            { label: "median still within ε", color: "var(--s1)", type: "bars", step: 1, data: Array.from({ length: half }, (_, j) => [j, pm(j)]) },
            { label: "median misses", color: "var(--s8)", type: "bars", step: 1, data: Array.from({ length: p.k - half + 1 }, (_, i) => [half + i, pm(half + i)]) },
          ],
        });
      },
      takeaway: T`The median of $k$ constant-confidence estimates fails with probability $e^{-\Omega(k)}$.`,
      followups: [
        {
          id: "median-copies",
          title: "How many copies for one in a million?",
          teaser: "How many copies do you need for one-in-a-million failure?",
          level: 2,
          prompt: () => T`Each copy still fails with probability $\tfrac14$, independently. Using Hoeffding's inequality, what is the smallest odd $k$ for which the median of $k$ copies provably fails with probability at most $10^{-6}$?`,
          answer: { type: "number", approx: true, int: true, slack: 1, value: () => { const k = Math.ceil(8 * Math.log(1e6)); return k % 2 ? k : k + 1; } },
          hints: [
            T`The median fails only if at least $k/2$ copies fail, while on average only $k/4$ do. So the count of failures must exceed its mean by $t = k/4$.`,
            T`Hoeffding for a sum of $k$ independent variables in $[0, 1]$ gives $\Pr[\text{sum} \ge \text{mean} + t] \le e^{-2t^2/k}$.`,
            T`With $t = k/4$ that is $e^{-k/8}$. Solve $e^{-k/8} \le 10^{-6}$ and round up to an odd integer.`,
          ],
          solution: () => {
            let k = 1;
            while (medianFail(k) > 1e-6) k += 2;
            return T`$k \ge 8\ln 10^6 = ${N(8 * Math.log(1e6), 5)}$, so $k = 111$. The exact binomial needs fewer, and the smallest odd $k$ with $\Pr[\Bin(k,\tfrac14) \ge (k+1)/2] \le 10^{-6}$ is $${k}$. Either way the cost is $O(\log(1/\delta))$ estimates, each needing only constant confidence. Chebyshev alone would have needed a single estimate with $10^6/4$ times more samples.`;
          },
          takeaway: T`Median-of-means needs $O(\sigma^2\eps^{-2}\log(1/\delta))$ samples and only second moments.`,
        },
      ],
    },

    {
      id: "coupon-tail",
      title: "How late can the last coupon be?",
      level: 2,
      gen: (r) => ({ c: r.pick([3, 4, 5, 10]) }),
      prompt: (p) => T`In the coupon collector problem with $n$ coupon types, the time $T$ to collect all of them has $\E[T] = nH_n$ and $\Var[T] \le \frac{\pi^2}{6}n^2$. Use Chebyshev to bound $\Pr[T \ge nH_n + ${p.c}n]$.`,
      answer: { type: "number", approx: true, tol: 0.005, value: (p) => (Math.PI ** 2) / (6 * p.c * p.c) },
      hints: [
        (p) => T`This is Chebyshev with deviation $t = ${p.c}n$ above the mean.`,
        (p) => T`$\frac{\Var[T]}{t^2} \le \frac{\pi^2 n^2/6}{(${p.c}n)^2}$. The $n^2$ cancels.`,
      ],
      solution: (p) => T`$\Pr[T - nH_n \ge ${p.c}n] \le \frac{\Var[T]}{(${p.c}n)^2} \le \frac{\pi^2 n^2/6}{${p.c * p.c}n^2} = \frac{\pi^2}{${6 * p.c * p.c}} \approx ${N((Math.PI ** 2) / (6 * p.c * p.c))}$.

      The variance comes from writing $T = \sum_{i=1}^n G_i$, with $G_i$ geometric with success probability $(n-i+1)/n$. Then $\Var[G_i] \le (n/(n-i+1))^2$ and $\sum_i \Var[G_i] \le n^2\sum_j 1/j^2 < \frac{\pi^2}{6}n^2$. Most of the variance comes from the last few coupons.`,
      takeaway: T`$T = n\ln n + O(n)$, and Chebyshev gives a $1/c^2$ tail on the $O(n)$ part.`,
      followups: [
        {
          id: "coupon-union",
          title: "A union bound does better",
          teaser: "A much cruder-looking argument gives a much better tail.",
          level: 2,
          prompt: (p) => T`Instead, bound $\Pr[T > n\ln n + ${p.c}n]$ by a union bound over coupon types. Each type is missing after $m$ draws with probability $(1 - 1/n)^m \le e^{-m/n}$.`,
          answer: { type: "number", tol: 0.005, value: (p) => Math.exp(-p.c) },
          hints: [
            T`$T > m$ means some type is still missing after $m$ draws. There are $n$ types to union over.`,
            (p) => T`So $\Pr[T > m] \le n\,e^{-m/n}$. Plug in $m = n\ln n + ${p.c}n$.`,
          ],
          solution: (p) => T`$\Pr[T > n\ln n + ${p.c}n] \le n\,e^{-(n\ln n + ${p.c}n)/n} = n\cdot\frac1n e^{-${p.c}} = e^{-${p.c}} \approx ${N(Math.exp(-p.c))}$, far below Chebyshev's $${N((Math.PI ** 2) / (6 * p.c * p.c))}$. (The two thresholds differ by $\gamma n \approx 0.58n$, which only helps Chebyshev.)

          The union bound wins because the events "type $i$ missing" are nearly independent and individually tiny, while Chebyshev throws away everything except the variance.`,
          takeaway: T`$\Pr[T > n\ln n + cn] \le e^{-c}$.`,
        },
        {
          id: "coupon-limit",
          title: "The exact limit",
          teaser: "How close is that union bound to the truth?",
          level: 2,
          prompt: (p) => T`What is $\lim_{n\to\infty}\Pr[T > n\ln n + ${p.c}n]$ exactly? The events "type $i$ is still missing" are rare and nearly independent.`,
          answer: { type: "number", approx: true, tol: 0.002, value: (p) => 1 - Math.exp(-Math.exp(-p.c)) },
          hints: [
            T`Let $M$ be the number of types still missing after $m = n\ln n + cn$ draws. $T > m$ exactly when $M \ge 1$.`,
            T`$\E[M] = n(1 - 1/n)^m \to e^{-c}$. Rare, nearly independent events make $M$ approximately Poisson.`,
            T`$\Pr[\Poi(\lambda) = 0] = e^{-\lambda}$, here with $\lambda = e^{-c}$.`,
          ],
          solution: (p) => T`$\Pr[\Poi(e^{-${p.c}}) \ge 1] = 1 - \exp(-e^{-${p.c}}) \approx ${N(1 - Math.exp(-Math.exp(-p.c)))}$. This is the Gumbel distribution. $(T - n\ln n)/n$ converges to a standard Gumbel.

          The union bound $e^{-${p.c}} = ${N(Math.exp(-p.c))}$ is within a factor $1 + O(e^{-c})$ of the truth. For tails of maxima (the last coupon, the longest run, the fullest bin) the union bound is usually almost exact, because the bad events are rare and nearly independent.`,
          visual: (el) => curves(el, {
            x: { min: 0.5, max: 10, label: "c" },
            y: { min: 1e-5, max: 2, log: true, label: "Pr[T > n ln n + cn]" },
            fns: [
              { label: "Chebyshev π²/(6c²)", color: "var(--s5)", f: (c) => Math.min(1, Math.PI ** 2 / (6 * c * c)) },
              { label: "union bound e^(−c)", color: "var(--s2)", f: (c) => Math.exp(-c) },
              { label: "exact limit 1 − exp(−e^(−c))", color: "var(--s1)", dash: "5 4", f: (c) => 1 - Math.exp(-Math.exp(-c)) },
            ],
          }),
          takeaway: "For the tail of a maximum, the union bound is often essentially exact.",
        },
      ],
    },

    {
      id: "pairwise",
      title: "Pairwise-independent coin flips",
      level: 2,
      gen: (r) => ({ k: r.pick([8, 10, 16, 20]) }),
      prompt: (p) => T`Pick a uniformly random seed $s \in \{0,1\}^{${p.k}}$. For each of the $n = 2^{${p.k}} - 1$ nonzero vectors $a \in \{0,1\}^{${p.k}}$, output the bit $b_a = \langle s, a\rangle \bmod 2$. Each $b_a$ is a fair coin and any two are independent. What is the probability that all $n$ output bits are $0$?`,
      answer: { type: "number", tol: 0.001, value: (p) => 2 ** -p.k, traps: [{ value: (p) => 2 ** -(2 ** p.k - 1), say: "That would be right for fully independent bits. These are only pairwise independent." }] },
      hints: [
        T`The output depends only on the seed. For which seeds $s$ is $\langle s, a \rangle = 0$ for every nonzero $a$?`,
        T`If $s \ne 0$, then $a \mapsto \langle s, a\rangle$ is a nonzero linear function, so it equals $1$ on exactly half of all $a$.`,
        T`So a nonzero seed always produces some $1$. Only one seed makes every bit $0$.`,
      ],
      solution: (p) => T`If $s \ne 0$, then $\langle s, a \rangle = 1$ for exactly half of all $a$ (it is a nonzero linear functional), so some output bit is $1$. Only $s = 0$ makes every bit $0$. So the probability is $2^{-${p.k}} \approx ${N(2 ** -p.k)}$, compared with $2^{-${2 ** p.k - 1}}$ for independent bits.

      In fact the sum $S = \sum_a b_a$ takes only two values, $2^{${p.k - 1}}$ when $s \ne 0$ and $0$ when $s = 0$. Pairwise independence fixes the mean and variance, $n/2$ and $n/4$, and nothing else.`,
      takeaway: "Pairwise independence controls variance, not tails.",
      followups: [
        {
          id: "pairwise-cheb",
          title: "What Chebyshev predicts",
          teaser: "Is Chebyshev's bound close to that?",
          level: 2,
          prompt: (p) => T`For the same $n = 2^{${p.k}} - 1$ bits, let $S$ be the number of them equal to $1$. Use Chebyshev to upper-bound $\Pr[S = 0] \le \Pr\big[|S - \tfrac n2| \ge \tfrac n2\big]$.`,
          answer: { type: "number", tol: 0.002, value: (p) => 1 / (2 ** p.k - 1) },
          hints: [
            T`Chebyshev says $\Pr[|S - \E[S]| \ge t] \le \Var[S]/t^2$. What are $\E[S]$ and $\Var[S]$?`,
            T`Pairwise independence makes the variances add, so $\Var[S] = n/4$. Take $t = n/2$.`,
          ],
          solution: (p) => T`$\Pr[|S - n/2| \ge n/2] \le \frac{n/4}{n^2/4} = \frac1n = \frac{1}{${2 ** p.k - 1}} \approx ${N(1 / (2 ** p.k - 1))}$, while the true probability is $2^{-${p.k}} = \frac{1}{n+1}$.

          Chebyshev is essentially tight here. So no Chernoff-type bound can hold for pairwise-independent variables. This family of $n$ fair, pairwise-independent bits is all zero with probability $\Theta(1/n)$, not $2^{-n}$.`,
          takeaway: "Chebyshev is the best you can do with only pairwise independence.",
        },
      ],
    },

    {
      id: "triangles",
      title: "Does a random graph contain a triangle?",
      level: 2,
      prompt: () => T`To show $G(n, p)$ contains a triangle with high probability, you bound $\Pr[X = 0] \le \Var[X]/\E[X]^2$, where $X = \sum_\tau \one_\tau$ counts triangles, summing over all vertex triples $\tau$, and $\one_\tau$ is $1$ when all three edges of $\tau$ are present. Writing $\Var[X] = \sum_{\tau, \tau'}\Cov[\one_\tau, \one_{\tau'}]$, which pairs of triangles $(\tau, \tau')$ contribute nonzero covariance?`,
      answer: {
        type: "choice",
        options: () => ["All pairs", "Pairs that share at least one vertex", T`Pairs that share an edge (including $\tau = \tau'$)`, T`Only $\tau = \tau'$`],
        correct: () => 2,
        why: [T`Two triangles on disjoint edge sets depend on disjoint sets of independent coin flips.`, T`Two triangles that share a vertex but no edge use disjoint edges, so their indicators are independent.`, null, T`Two triangles sharing an edge are positively correlated, since knowing one is present makes the shared edge present.`],
      },
      hints: [
        T`Each indicator $\one_\tau$ is a function of the three edges of $\tau$, and different edges are independent.`,
        T`Two triangles that share no edge depend on disjoint sets of edges. What does that make their covariance?`,
      ],
      solution: () => T`$\one_\tau$ depends only on $\tau$'s three edges. If $\tau$ and $\tau'$ share no edge, they're functions of disjoint sets of independent edges, so they are independent, even if they share a vertex. So
      $$\Var[X] = \underbrace{\textstyle\sum_\tau (p^3 - p^6)}_{\tau = \tau'} + \underbrace{\textstyle\sum_{\tau \ne \tau' \text{ sharing an edge}}(p^5 - p^6)}_{3(n-3)\binom n3 \text{ ordered pairs}}.$$
      Dividing by $\E[X]^2 = \binom n3^2p^6$ gives $\frac{\Var[X]}{\E[X]^2} \approx \frac{1}{\E[X]} + \frac{18}{n^2p}$. The whole second moment method is this kind of bookkeeping, counting the dependent pairs.`,
      takeaway: "Only overlapping structures contribute to the variance, so count those.",
      followups: [
        {
          id: "triangles-regime",
          title: "When does it prove existence?",
          teaser: "For which edge probabilities does the argument work?",
          level: 2,
          prompt: () => T`For which edge probability does $\Var[X]/\E[X]^2 \to 0$, proving that $G(n,p)$ contains a triangle with high probability?`,
          answer: { type: "choice", options: () => [T`$p = 1/n$`, T`$p = 100/n$`, T`$p = (\log n)/n$`, T`$p = n^{-3/2}$`], correct: () => 2, why: [T`$\E[X] \to 1/6$, so $1/\E[X]$ doesn't vanish.`, T`$\E[X] \to 100^3/6$ is large but constant, so the bound stays at $6/100^3 > 0$.`, null, T`Then $\E[X] \to 0$, and by the first moment there's no triangle with high probability.`] },
          hints: [
            T`The bound is about $\frac{6}{(np)^3} + \frac{18}{n^2p}$. Both terms must go to $0$.`,
            T`The first term goes to $0$ only if $np \to \infty$. A constant times $1/n$ isn't enough.`,
          ],
          solution: () => T`The bound is about $\frac{6}{(np)^3} + \frac{18}{n^2p}$, which tends to $0$ exactly when $np \to \infty$. With $p = \frac{\log n}{n}$ we get $np = \log n \to \infty$. So $1/n$ is a sharp-ish threshold. $np \to 0$ gives no triangles (first moment), $np \to \infty$ gives triangles (second moment), and $np = c$ gives probability $1 - e^{-c^3/6}$ in between.`,
          takeaway: T`The threshold for triangles is $p = \Theta(1/n)$.`,
        },
        {
          id: "triangles-k4",
          title: "Four vertices instead of three",
          teaser: "The same bookkeeping for a bigger clique.",
          level: 2,
          prompt: () => T`Run the same argument for copies of $K_4$, the complete graph on $4$ vertices, in $G(n, p)$. Writing $p = n^{-a}$, the first moment rules out copies of $K_4$ for $a$ above some value and the second moment guarantees them below it. What is that value of $a$?`,
          answer: { type: "number", value: () => 2 / 3, traps: [{ value: () => 1, say: T`That's the triangle threshold. A $K_4$ needs $6$ edges on $4$ vertices.` }] },
          hints: [
            T`The expected number of copies is $\binom n4p^6 = \Theta(n^4p^6)$. Where is that of constant order?`,
            T`For the second moment, two copies sharing $2$ vertices share $1$ edge, and two sharing $3$ vertices share $3$ edges. Check that both kinds of pair are negligible once $n^4p^6 \to \infty$.`,
          ],
          solution: () => T`$\E[X] = \Theta(n^4p^6)$, which tends to $0$ when $p \ll n^{-2/3}$, so there is no $K_4$ by the first moment. Above $n^{-2/3}$, the pairs sharing an edge contribute $\Theta(n^6p^{11})$ to the variance and the pairs sharing a triangle contribute $\Theta(n^5p^9)$. Divided by $\E[X]^2 = \Theta(n^8p^{12})$ these are $\frac{1}{n^2p}$ and $\frac{1}{n^3p^3}$, and both vanish when $p \gg n^{-2/3}$. So the threshold is $p = n^{-2/3}$. It works this cleanly because no part of $K_4$ is denser than the whole. For a graph with a dense piece, the threshold is set by that piece instead.`,
          takeaway: T`The threshold for $K_4$ is $p = n^{-2/3}$, where the expected count becomes constant.`,
        },
      ],
    },
    {
      id: "cantelli",
      title: "A one-sided Chebyshev bound",
      level: 3,
      gen: (r) => ({ k: r.pick([2, 3]) }),
      prompt: (p) => T`A random variable $X$ has mean $0$ and variance $1$. What is the largest possible value of $\Pr[X \ge ${p.k}]$?`,
      answer: {
        type: "number",
        value: (p) => 1 / (1 + p.k * p.k),
        traps: [{ value: (p) => 1 / (p.k * p.k), say: "That's Chebyshev, which bounds both tails together. One tail alone can't be that large." }, { value: (p) => 1 / (2 * p.k * p.k), say: "Halving Chebyshev isn't valid, since all the mass could be in one tail." }],
      },
      hints: [
        (p) => T`For any $s \ge 0$, $X \ge ${p.k}$ implies $(X + s)^2 \ge (${p.k} + s)^2$, so Markov gives $\Pr[X \ge ${p.k}] \le \frac{1 + s^2}{(${p.k} + s)^2}$.`,
        (p) => T`Minimize over $s$. The best is $s = \frac1{${p.k}}$. Then look for a two-point distribution that attains the bound.`,
      ],
      solution: (p) => T`With $s = \frac1{${p.k}}$ the bound is $\frac{1 + 1/${p.k * p.k}}{(${p.k} + 1/${p.k})^2} = \frac{1}{1 + ${p.k * p.k}} = ${(1 / (1 + p.k * p.k)).toFixed(3)}$. It's attained by $X = ${p.k}$ with probability $\frac1{${1 + p.k * p.k}}$ and $X = -\frac1{${p.k}}$ otherwise, which has mean $0$ and variance $1$. This is Cantelli's inequality, $\Pr[X - \mu \ge t] \le \frac{\sigma^2}{\sigma^2 + t^2}$. Shifting before squaring is the trick behind many sharpened moment bounds.`,
      takeaway: T`One tail obeys $\Pr[X - \mu \ge t] \le \frac{\sigma^2}{\sigma^2 + t^2}$, tighter than Chebyshev's $\frac{\sigma^2}{t^2}$.`,
      check: (p) => { let best = 1; for (let i = 0; i <= 100000; i++) { const s = i / 10000; best = Math.min(best, (1 + s * s) / (p.k + s) ** 2); } return { value: best, tol: 1e-6 }; },
    },
  ],
};
