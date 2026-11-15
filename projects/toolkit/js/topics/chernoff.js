import { binomTailGE, binomCdf, klBern, normalTail, poissonTailGE, rng as makeRng } from "../num.js?v=4e31681f51bf";
import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { tailPlot, pow10, fromLog10 } from "../viz/tails.js?v=4e31681f51bf";
import { stats } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;

// distribution of the sum of `count` fair dice, as probabilities indexed by the sum
function diceSum(count, faces = [1, 2, 3, 4, 5, 6]) {
  let dist = new Map([[0, 1]]);
  for (let i = 0; i < count; i++) {
    const nd = new Map();
    for (const [s, pr] of dist) for (const f of faces) nd.set(s + f, (nd.get(s + f) || 0) + pr / faces.length);
    dist = nd;
  }
  return dist;
}
const tailOf = (dist, s) => [...dist].reduce((a, [v, pr]) => a + (v >= s ? pr : 0), 0);

const majErr = (k, pc) => binomCdf(k, pc, (k - 1) / 2);
function smallestOdd(pred, start = 1) {
  for (let k = start % 2 ? start : start + 1; k < 1e6; k += 2) if (pred(k)) return k;
  return NaN;
}

const fullChernoff = (mu, R) => Math.exp(-mu) * Math.pow((Math.E * mu) / R, R);
const pcTex = (pc) => (pc === 2 / 3 ? "2/3" : "3/4");

export default {
  id: "chernoff",
  name: "Chernoff & Hoeffding bounds",
  short: "Chernoff",
  area: "conc",
  blurb: "Sums of independent bounded variables have exponentially small tails. How small, and which form of the bound to reach for.",
  seeAlso: ["chebyshev", "bins", "martingales", "info"],
  learn: {
    intro: T`Let $X = X_1 + \dots + X_n$ be a sum of **independent** random variables with each $X_i \in [0,1]$, and write $\mu = \E[X]$. Chebyshev only knows the variance, so its tails decay like $1/t^2$. Independence gives far more. The chance that $X$ lands $t$ above its mean falls off like $e^{-2t^2/n}$. The chance that it exceeds its mean by a factor $1 + \delta$, for $0 < \delta \le 1$, falls off like $e^{-\delta^2 \mu/3}$. For example, $1000$ fair coins land $100$ heads above their mean with probability at most $e^{-2\cdot100^2/1000} = e^{-20}$, which is the factor $1.2$ above the mean of $500$.

    This is the inequality behind amplification, sampling, load balancing, randomized rounding, and nearly every "union bound over polynomially many bad events". The skill worth having is knowing which of its several forms fits the situation, and how loose each one is.`,
    facts: [
      { name: "Hoeffding (additive)", tex: T`$$\Pr[X - \mu \ge t] \le e^{-2t^2/n}, \qquad \Pr[X - \mu \le -t] \le e^{-2t^2/n}$$`, when: T`For $X_i \in [a_i, b_i]$ the exponent is $2t^2/\sum_i (b_i-a_i)^2$. Only the ranges matter, not the variances.` },
      { name: "Chernoff (multiplicative)", tex: T`$$\Pr[X \ge (1+\delta)\mu] \le \left(\frac{e^{\delta}}{(1+\delta)^{1+\delta}}\right)^{\mu} \le e^{-\delta^2\mu/(2+\delta)}$$`, when: T`For $0 < \delta \le 1$ this gives the familiar $e^{-\delta^2\mu/3}$. The lower tail is $\Pr[X \le (1-\delta)\mu] \le e^{-\delta^2\mu/2}$.` },
      { name: "Chernoff (relative entropy)", tex: T`$$\Pr[X \ge qn] \le e^{-n\,\KL(q\,\|\,p)}, \qquad \KL(q\|p) = q\ln\tfrac{q}{p} + (1-q)\ln\tfrac{1-q}{1-p}$$`, when: T`For $X \sim \Bin(n,p)$, the number of heads in $n$ flips that each land heads with probability $p$, and for $q > p$. This has the exact exponent. Pinsker's inequality $\KL(q\|p) \ge 2(q-p)^2$ turns it into Hoeffding.` },
      { name: "Far above a small mean", tex: T`$$\Pr[X \ge R] \le e^{-\mu}\left(\frac{e\mu}{R}\right)^{R}, \qquad \Pr[X \ge R] \le 2^{-R} \text{ for } R \ge 6\mu$$`, when: T`The same bound as the multiplicative one with $R = (1+\delta)\mu$. Use it when $\mu$ is small and the deviation is many times $\mu$.` },
    ],
    sections: [
      {
        title: "A worked example",
        body: T`Flip $1000$ fair coins. How unlikely are $600$ or more heads?

        The mean is $500$, so the deviation is $t = 100$. Hoeffding gives $e^{-2t^2/n} = e^{-2\cdot 10^4/1000} = e^{-20} \approx 2\times 10^{-9}$. Chebyshev, using $\sigma^2 = 250$, only gives $250/100^2 = 0.025$. The exact probability is about $1.4\times 10^{-10}$.

        Three things to notice. Hoeffding is right to within a factor of about $15$ on a number near $10^{-10}$, while Chebyshev is off by a factor of $10^8$. The exponent $20$ came from mental arithmetic. And the relative-entropy form does better still, with exponent $1000\cdot\KL(0.6\|0.5) \approx 20.1$, because $\KL(0.6\|0.5) \approx 0.0201$ is slightly larger than Hoeffding's $2(0.1)^2 = 0.02$. What remains is the missing $1/\sqrt n$ prefactor.`,
      },
      {
        title: "Why it holds",
        body: T`It is Markov's inequality applied to $e^{\lambda X}$. For any $\lambda > 0$ the map $x \mapsto e^{\lambda x}$ is increasing, so
        $$\Pr[X \ge a] = \Pr[e^{\lambda X} \ge e^{\lambda a}] \le e^{-\lambda a}\,\E[e^{\lambda X}] = e^{-\lambda a}\prod_i \E[e^{\lambda X_i}],$$
        and the last step is where independence is used. For $X_i \sim \Ber(p_i)$ we have $\E[e^{\lambda X_i}] = 1 + p_i(e^\lambda - 1) \le \exp(p_i(e^\lambda - 1))$, so the product is at most $\exp(\mu(e^\lambda-1))$.

        Take $a = (1+\delta)\mu$ and the best $\lambda = \ln(1+\delta)$, and the bound becomes $\big(e^\delta/(1+\delta)^{1+\delta}\big)^\mu$. The simpler forms follow from $\ln(1+\delta) \ge 2\delta/(2+\delta)$.

        Hoeffding replaces the Bernoulli computation with Hoeffding's lemma, $\E[e^{\lambda(Y-\E[Y])}] \le e^{\lambda^2(b-a)^2/8}$ for $Y \in [a,b]$, and takes $\lambda = 4t/n$.`,
      },
      {
        title: T`Where Hoeffding's constant comes from`,
        body: T`Hoeffding's inequality rests on a bound for one bounded variable. Let $X$ have mean $0$ and lie in an interval of length $\ell = b - a$, and look at its log moment generating function $\psi(\lambda) = \ln\E[e^{\lambda X}]$. Then $\psi(0) = 0$ and $\psi'(0) = \E[X] = 0$, so the whole question is how large $\psi''$ can be.

        A short calculation shows that $\psi''(\lambda)$ is a variance. It's the variance of $X$ under the tilted distribution, which reweights each outcome $x$ in proportion to $e^{\lambda x}$. Tilting changes the probabilities but not the range, so the tilted variable still lies in the same interval. **Popoviciu's inequality** says that any variable in an interval of length $\ell$ has variance at most $\frac{\ell^2}{4}$. So $\psi''(\lambda) \le \frac{\ell^2}{4}$ for every $\lambda$, and Taylor's theorem gives
        $$\psi(\lambda) \le \frac{\lambda^2\ell^2}{8}.$$
        That's Hoeffding's lemma, and it says $X$ has tails like a Gaussian with variance $\frac{\ell^2}{4}$. Summing over $n$ independent terms and choosing the best $\lambda$ gives $\Pr[\bar X - \mu \ge t] \le e^{-2nt^2/\ell^2}$, which is exactly the Gaussian tail $e^{-nt^2/(2\sigma^2)}$ with $\sigma^2 = \frac{\ell^2}{4}$.

        So Hoeffding treats every bounded variable as if it had the largest variance its range allows. That's exact for a fair coin and wasteful for a rare event, whose true variance is far smaller. Bernstein's inequality and the multiplicative Chernoff bound use the true variance, which is why they win when $p$ is small.`,
      },
      {
        title: "Which form to use",
        body: T`<ul>
          <li><b>Additive error over $n$ terms</b>, such as estimating a fraction to $\pm\eps$. Use Hoeffding, $2e^{-2\eps^2 n}$.</li>
          <li><b>Multiplicative error around a known mean.</b> Use $e^{-\delta^2\mu/3}$, which is valid for $\delta \le 1$.</li>
          <li><b>Small mean, large multiple</b>, as in balls and bins or rare events. Use $(e\mu/R)^R e^{-\mu}$. The form $e^{-\delta^2\mu/3}$ is <i>false</i> for large $\delta$, where the true decay is $e^{-\Theta(\mu\,\delta\log\delta)}$.</li>
          <li><b>Variance much smaller than the range.</b> Use Bernstein, $\exp\!\big(-\tfrac{t^2}{2(\sigma^2 + Mt/3)}\big)$ where $\sigma^2 = \Var[X]$ and $|X_i - \E[X_i]| \le M$.</li>
          <li><b>Not independent.</b> Negatively associated variables (such as bin loads) still satisfy Chernoff. Martingales with bounded differences get Azuma. $k$-wise independence, where any $k$ of the variables are independent, only gets moment bounds.</li>
        </ul>`,
      },
      {
        title: "Mistakes to avoid",
        body: T`<ul>
          <li><b>The wrong scale.</b> Hoeffding for the sum uses $t$ in units of heads and $e^{-2t^2/n}$. For the average it uses $\eps = t/n$ and $e^{-2n\eps^2}$. Mixing the two loses a factor of $n$ in the exponent.</li>
          <li><b>$e^{-\delta^2\mu/3}$ for large $\delta$.</b> It is only valid for $\delta \le 1$, and for larger $\delta$ it can be smaller than the true probability.</li>
          <li><b>Forgetting the union bound.</b> If you need every one of $m$ quantities to behave, each one must fail with probability at most $\delta/m$. That costs only $\ln m$ in the exponent, but it does cost it.</li>
          <li><b>Applying it without independence.</b> Pairwise independence gives you Chebyshev and no more.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "How tight is each bound?",
      caption: T`The upper tail $\Pr[X \ge k]$ of $X \sim \Bin(n,p)$ on a log scale, against Markov, Chebyshev, Hoeffding, the KL form of Chernoff, and the normal approximation. Near the mean the normal curve is best and every bound is loose by a constant. Far out, Chebyshev and Markov are hopeless, Hoeffding has the wrong exponent, and the KL bound runs parallel to the truth.`,
      mount(el) {
        tailPlot(el, { n: 100, p: 0.5, controls: true });
      },
    },
    thumbs: [
      T`To fail with probability at most $\delta$ you need about $\ln(1/\delta)$ in the exponent. So $n \approx \ln(2/\delta)/(2\eps^2)$ samples estimate a fraction to $\pm\eps$.`,
      T`A union bound over $N$ events costs only $\ln N$ in the exponent, which is why $O(\log n)$ repetitions and $\Theta(\sqrt{n\log n})$ deviations show up everywhere.`,
      T`Halving the error quadruples the samples. Squaring the failure probability only doubles them.`,
      T`Within a few standard deviations of the mean, trust the normal approximation over the bounds. In the far tail, the KL exponent is the truth up to a $\Theta(1/\sqrt n)$ factor.`,
    ],
    uses: [
      T`<b>Amplification.</b> The majority of $O(\log(1/\delta))$ runs of a bounded-error (BPP) algorithm errs with probability at most $\delta$.`,
      T`<b>Load balancing.</b> With $n$ jobs on $n/\log n$ machines, the busiest machine has $O(\log n)$ jobs with high probability.`,
      T`<b>Randomized rounding.</b> Raghavan and Thompson route with congestion $O(\log n/\log\log n)$ times the LP optimum.`,
      T`<b>Learning theory.</b> A finite hypothesis class $H$ needs $O\big((\log|H| + \log\frac1\delta)/\eps^2\big)$ samples, by Hoeffding for each hypothesis and a union bound.`,
    ],
    refs: [
      { title: "Probability and Computing", by: "Michael Mitzenmacher and Eli Upfal", year: 2017, note: T`Chapter 4 derives the Chernoff bounds step by step and applies them to sampling, routing and set balancing.` },
      { title: "Concentration of Measure for the Analysis of Randomized Algorithms", by: "Devdatt Dubhashi and Alessandro Panconesi", year: 2009, note: T`Chapter 1 gives every common form of the bound, and later chapters cover dependent variables.` },
      { title: "High-Dimensional Probability", by: "Roman Vershynin", year: 2018, url: "https://www.math.uci.edu/~rvershyn/papers/HDP-book/HDP-book.pdf", note: T`Chapter 2 treats Hoeffding, Chernoff and Bernstein through sub-Gaussian and sub-exponential tails.` },
    ],
  },

  problems: [
    {
      id: "coins",
      title: "How unlikely is a lopsided coin run?",
      level: 1,
      gen: (r) => {
        const n = r.pick([100, 200, 400]);
        const q = r.pick([0.6, 0.65, 0.7, 0.75]);
        return { n, q, k: Math.round(n * q) };
      },
      prompt: (p) => T`You flip a fair coin $n = ${p.n}$ times. Use Hoeffding's inequality to bound the probability of seeing at least $${p.k}$ heads.`,
      answer: {
        type: "number", approx: true,
        value: (p) => Math.exp((-2 * (p.k - p.n / 2) ** 2) / p.n),
        tol: 0.01,
        traps: [
          { value: (p) => (p.n / 4) / (p.k - p.n / 2) ** 2, say: T`That's Chebyshev's $\sigma^2/t^2$. Hoeffding uses independence and decays exponentially in $t$.` },
          { value: (p) => Math.exp(-((p.k - p.n / 2) ** 2) / p.n), say: T`Check the constant. For $X_i \in [0,1]$ the exponent is $2t^2/n$.` },
          { value: (p) => Math.exp(-((p.k - p.n / 2) ** 2) / (2 * p.n)), say: T`Check the constant. For $X_i \in [0,1]$ the exponent is $2t^2/n$, not $t^2/(2n)$.` },
          { value: (p) => binomTailGE(p.n, 0.5, p.k), say: T`That's the exact probability. The question asks what Hoeffding gives.` },
        ],
      },
      hints: [
        T`Hoeffding says that if $X$ is a sum of $n$ independent variables in $[0,1]$, then $\Pr[X - \E[X] \ge t] \le e^{-2t^2/n}$.`,
        (p) => T`Here $\E[X] = ${p.n / 2}$, so $t = ${p.k} - ${p.n / 2} = ${p.k - p.n / 2}$ and the exponent is $2\cdot ${p.k - p.n / 2}^2/${p.n}$.`,
      ],
      solution: (p) => {
        const t = p.k - p.n / 2, b = Math.exp((-2 * t * t) / p.n), ex = binomTailGE(p.n, 0.5, p.k);
        return T`The number of heads $X$ is a sum of $${p.n}$ independent indicators with $\E[X] = ${p.n / 2}$. With $t = ${t}$,
        $$\Pr[X \ge ${p.k}] \le e^{-2t^2/n} = e^{-${N((2 * t * t) / p.n, 4)}} \approx ${N(b)}.$$
        For comparison, Chebyshev gives $\sigma^2/t^2 = ${N(p.n / 4 / (t * t))}$, and the exact probability is $${N(ex)}$, so Hoeffding is about $${N(b / ex, 2)}$ times too large. The plot shows where that gap comes from. Hoeffding's line falls away more slowly than the exact tail, because its exponent $2(q - \tfrac12)^2$ is smaller than the true exponent.`;
      },
      visual: (el, p) => tailPlot(el, { n: p.n, p: 0.5, k: p.k, show: ["exact", "cheb", "hoeff", "kl"], height: 260 }),
      takeaway: "Hoeffding is exponentially small and right in shape, but not exact, because it only uses the range of each variable.",
      followups: [
        {
          id: "kl-vs-hoeff",
          title: "Hoeffding or relative entropy?",
          teaser: "The KL form of the bound has a different exponent. Which one is smaller?",
          level: 2,
          prompt: (p) => T`The relative-entropy form of the Chernoff bound is $\Pr[X \ge qn] \le e^{-n\KL(q\|p)}$, where here $p = \tfrac12$ and $q = ${p.q}$. Compared with Hoeffding's $e^{-2n(q-p)^2}$, the KL bound is`,
          answer: {
            type: "choice",
            options: () => ["always at most Hoeffding's bound", "always at least Hoeffding's bound", "smaller for some $n$ and larger for others", "exactly equal to it"],
            correct: () => 0,
            why: [null, T`Compare the exponents $\KL(q\|p)$ and $2(q-p)^2$. Which is larger?`, T`Both bounds are $e^{-n\cdot(\text{constant})}$, so the comparison doesn't depend on $n$.`, T`Try $q = 1$. $\KL(1\|\tfrac12) = \ln 2 \approx 0.69$, but $2(1-\tfrac12)^2 = 0.5$.`],
          },
          hints: [
            T`Both bounds have the form $e^{-n c}$, so it comes down to comparing the constants $c$.`,
            T`Pinsker's inequality relates $\KL(q\|p)$ and $(q-p)^2$.`,
          ],
          solution: (p) => T`Pinsker's inequality says $\KL(q\|p) \ge 2(q-p)^2$ (in nats), with equality only at $q = p$. So the KL exponent is always at least Hoeffding's, and the KL bound is always at most Hoeffding's. Here the two exponents are $\KL(${p.q}\|\tfrac12) = ${N(klBern(p.q, 0.5), 4)}$ and $2(${p.q} - \tfrac12)^2 = ${N(2 * (p.q - 0.5) ** 2, 4)}$.

          Hoeffding is what you get by replacing $\KL$ with its quadratic approximation around $q = p$. Near the mean the two agree. Far from it $\KL$ grows faster, and that is why the exact tail eventually drops away from Hoeffding's line.`,
          takeaway: T`Hoeffding is Chernoff with $\KL(q\|p)$ replaced by its quadratic lower bound $2(q-p)^2$.`,
        },
        {
          id: "kl-number",
          title: T`How far off, as $n$ grows?`,
          teaser: T`Both bounds overestimate. How does the gap scale with $n$?`,
          level: 2,
          prompt: (p) => T`Keep $q = ${p.q}$ fixed and let $n$ grow. How do the ratios $\frac{\text{bound}}{\text{exact } \Pr[X \ge qn]}$ behave for Hoeffding's bound and for the KL bound?`,
          answer: {
            type: "choice",
            options: () => [
              "Both ratios stay bounded",
              T`KL's ratio grows like $\sqrt n$, Hoeffding's grows exponentially in $n$`,
              T`Both grow like $\sqrt n$`,
              T`KL's ratio grows exponentially, Hoeffding's like $\sqrt n$`,
            ],
            correct: () => 1,
            why: [T`Neither bound has the $1/\sqrt n$ prefactor that the exact tail has.`, null, T`Hoeffding's exponent $2(q-\tfrac12)^2$ is strictly smaller than the true exponent $\KL(q\|\tfrac12)$, and that difference is multiplied by $n$.`, T`It's the other way round. KL has the exact exponent.`],
          },
          hints: [
            T`The exact tail is $e^{-n\KL(q\|p)}$ times a factor of order $1/\sqrt n$. Which bound has the right exponent?`,
            T`A wrong exponent costs a factor $e^{cn}$. A right exponent with a missing prefactor costs only a polynomial factor.`,
          ],
          solution: (p) => {
            const kl = Math.exp(-p.n * klBern(p.q, 0.5)), ex = binomTailGE(p.n, 0.5, p.k);
            const rr = (0.5 * (1 - p.q)) / (p.q * 0.5);
            const pre = 1 / ((1 - rr) * Math.sqrt(2 * Math.PI * p.n * p.q * (1 - p.q)));
            return T`$\KL(${p.q}\|\tfrac12) = ${N(klBern(p.q, 0.5), 4)}$, so the bound is $e^{-${N(p.n * klBern(p.q, 0.5), 4)}} \approx ${N(kl)}$, against the exact $${N(ex)}$ and Hoeffding's $${N(Math.exp((-2 * (p.k - p.n / 2) ** 2) / p.n))}$.

            The KL bound has the right exponent, and what remains is a polynomial factor. For fixed $q > p$,
            $$\Pr[\Bin(n,p) \ge qn] \approx \frac{1}{(1-r)\sqrt{2\pi n q(1-q)}}\, e^{-n\KL(q\|p)}, \qquad r = \frac{p(1-q)}{q(1-p)},$$
            and here the prefactor is $${N(pre, 3)}$, giving $${N(pre * kl)}$, within a few percent of the exact value.`;
          },
          visual: (el, p) => tailPlot(el, { n: p.n, p: 0.5, k: p.k, show: ["exact", "hoeff", "kl"], height: 240 }),
          takeaway: T`$e^{-n\KL}$ is the true exponential rate, and the truth is smaller only by a $\Theta(1/\sqrt n)$ factor.`,
        },
        {
          id: "near-mean",
          title: "Two standard deviations out",
          teaser: "What about deviations of only a couple of standard deviations?",
          level: 2,
          // n = 100 or 400, so that two standard deviations is a whole number of heads
          gen: (r, p) => ({ ...p, n: p.n === 200 ? r.pick([100, 400]) : p.n }),
          prompt: (p) => T`Now take a small deviation, $\Pr[X \ge ${p.n / 2 + Math.sqrt(p.n)}]$ for $n = ${p.n}$ fair flips. That is $2$ standard deviations above the mean. Which estimate is closest to the exact probability?`,
          answer: {
            type: "choice",
            options: (p) => {
              const t = Math.sqrt(p.n);
              return [
                T`Hoeffding, $e^{-2t^2/n} = e^{-2} \approx 0.135$`,
                T`Chebyshev, $\sigma^2/t^2 = 1/4$`,
                T`The normal approximation, $\Pr[Z \ge ${N((t - 0.5) / (Math.sqrt(p.n) / 2), 3)}] \approx ${N(normalTail((t - 0.5) / (Math.sqrt(p.n) / 2)), 3)}$`,
                T`Markov, $\mu/k \approx ${N(p.n / 2 / (p.n / 2 + t), 3)}$`,
              ];
            },
            correct: () => 2,
            why: [T`Hoeffding is off by a constant factor here. Its exponent is right only to leading order, and its prefactor is 1.`, T`Chebyshev never uses more than the variance, so at $2\sigma$ it can only say $1/4$.`, null, T`Markov ignores the variance entirely and is useless this close to the mean.`],
          },
          hints: [
            T`Two standard deviations is close to the mean. Concentration bounds are designed for the far tail.`,
            T`The central limit theorem is accurate a few standard deviations out, especially with a continuity correction.`,
          ],
          solution: (p) => {
            const k = p.n / 2 + Math.sqrt(p.n);
            return T`The exact value is $\Pr[X \ge ${k}] = ${N(binomTailGE(p.n, 0.5, k), 3)}$. The normal approximation with continuity correction gives $${N(normalTail((Math.sqrt(p.n) - 0.5) / (Math.sqrt(p.n) / 2)), 3)}$, while Hoeffding gives $0.135$ and Chebyshev $0.25$.

            Concentration bounds are built for the far tail, where they are off by small factors in a tiny number. A few standard deviations out, the central limit theorem is accurate and the bounds are loose by constant factors. In an analysis that's fine, since constants rarely matter. In an estimate or a simulation sanity check, use the normal curve.`;
          },
          takeaway: "Use bounds for proofs and the normal curve for estimates near the mean.",
        },
      ],
    },

    {
      id: "amplify",
      title: "Majority vote amplification",
      level: 2,
      gen: (r) => ({ pc: r.pick([2 / 3, 3 / 4]), d: r.pick([6, 9]) }),
      prompt: (p) => T`A randomized algorithm for a decision problem answers correctly with probability $${pcTex(p.pc)}$, independently on each run. You run it $k$ times ($k$ odd) and output the majority answer. Using Hoeffding's inequality, what is the smallest odd $k$ that guarantees error probability at most $10^{-${p.d}}$?`,
      answer: {
        type: "number", approx: true,
        int: true,
        slack: 1,
        value: (p) => smallestOdd((k) => k >= Math.log(10 ** p.d) / (2 * (p.pc - 0.5) ** 2)),
      },
      hints: [
        (p) => T`The majority is wrong only if at most $k/2$ runs are correct. The expected number of correct runs is $${p.pc === 2 / 3 ? "2k/3" : "3k/4"}$, so that is a deviation of $t = ${p.pc === 2 / 3 ? "k/6" : "k/4"}$ below the mean.`,
        (p) => T`Hoeffding gives $e^{-2t^2/k} = e^{-2(${p.pc === 2 / 3 ? "1/6" : "1/4"})^2 k}$. Require this to be at most $10^{-${p.d}}$ and solve for $k$, using $\ln 10 \approx 2.303$.`,
      ],
      solution: (p) => {
        const g = p.pc - 0.5, need = Math.log(10 ** p.d) / (2 * g * g);
        const kH = smallestOdd((k) => k >= need);
        return T`Let $C$ be the number of correct runs. Then $\E[C] = ${p.pc === 2 / 3 ? "2k/3" : "3k/4"}$, and the majority fails only if $C \le k/2$, a deviation of $${N(g, 3)}k$. Hoeffding gives
        $$\Pr[\text{majority wrong}] \le e^{-2(${N(g, 3)})^2 k} \le 10^{-${p.d}} \iff k \ge \frac{${p.d}\ln 10}{2\cdot ${N(g * g, 4)}} = ${N(need, 5)}.$$
        The smallest odd $k$ is $${kH}$. The pattern to remember is that error $\delta$ costs $O(\log(1/\delta))$ runs, with a constant of $1/(2\gamma^2)$ for advantage $\gamma$.`;
      },
      visual: (el, p) => {
        const g = p.pc - 0.5;
        const kH = smallestOdd((k) => k >= Math.log(10 ** p.d) / (2 * g * g));
        const data = [], hoeff = [], kl = [];
        for (let k = 1; k <= kH * 1.15; k += 2) {
          data.push([k, Math.log10(majErr(k, p.pc))]);
          hoeff.push([k, (-2 * g * g * k) / Math.LN10]);
          kl.push([k, (-k * klBern(0.5, p.pc)) / Math.LN10]);
        }
        const ymin = Math.floor(Math.min(...data.map((d) => d[1]))) - 1;
        const ticks = [];
        for (let v = 0; v >= ymin; v -= p.d > 6 ? 2 : 1) ticks.push(v);
        chart(el, {
          height: 260,
          x: { min: 1, max: data[data.length - 1][0], label: "number of runs k", name: "k", int: true },
          y: { min: ymin, max: 0, label: "Pr[majority wrong]", ticks, fmt: (v) => pow10(Math.round(v)), tipFmt: fromLog10 },
          series: [
            { label: "Exact", color: "var(--s1)", data },
            { label: "Hoeffding bound", color: "var(--s2)", data: hoeff },
            { label: "KL bound", color: "var(--s3)", data: kl },
          ],
          marks: [{ type: "hline", y: -p.d, label: `target 10⁻${p.d === 6 ? "⁶" : "⁹"}` }],
        });
      },
      takeaway: T`Error $\delta$ costs $\Theta(\log(1/\delta))$ repetitions.`,
      followups: [
        {
          id: "amplify-exact",
          title: "How many runs do you really need?",
          teaser: "Hoeffding certified a number of runs. How many does the exact binomial need?",
          level: 2,
          prompt: (p) => T`The exact error of a $k$-run majority is $\Pr[\Bin(k, ${pcTex(p.pc)}) \le (k-1)/2]$. The smallest odd $k$ with exact error at most $10^{-${p.d}}$ is closest to`,
          answer: {
            type: "choice",
            options: (p) => {
              const g = p.pc - 0.5;
              const kH = smallestOdd((k) => k >= Math.log(10 ** p.d) / (2 * g * g));
              const kE = smallestOdd((k) => majErr(k, p.pc) <= 10 ** -p.d);
              return [Math.round(kE * 0.45), kE, kH, 2 * kH].map((x) => T`$k \approx ${x}$`);
            },
            correct: () => 1,
            why: [T`Too few. The exponent can't be more than about twice Hoeffding's here.`, null, T`That's what Hoeffding certifies, and the exact requirement is smaller.`, T`Hoeffding's answer is already enough, so the truth can't be larger.`],
          },
          hints: [
            (p) => T`Hoeffding's exponent per run is $2\gamma^2 = ${N(2 * (p.pc - 0.5) ** 2, 3)}$. The true exponent is $\KL(\tfrac12\|${pcTex(p.pc)}) \approx ${N(klBern(0.5, p.pc), 3)}$, a bit larger.`,
            T`The exact tail also carries a $1/\sqrt k$ prefactor that both bounds drop. Both effects make the true $k$ smaller than Hoeffding's, but by a constant factor, not by orders of magnitude.`,
          ],
          solution: (p) => {
            const g = p.pc - 0.5;
            const kH = smallestOdd((k) => k >= Math.log(10 ** p.d) / (2 * g * g));
            const kE = smallestOdd((k) => majErr(k, p.pc) <= 10 ** -p.d);
            const kK = smallestOdd((k) => k >= Math.log(10 ** p.d) / klBern(0.5, p.pc));
            return T`Computing the binomial tail directly, the smallest odd $k$ is $${kE}$, against Hoeffding's $${kH}$ and the KL form's $${kK}$.

            Two things account for the gap. The exponents differ, since the true rate is $\KL(\tfrac12\|${N(p.pc, 3)}) = ${N(klBern(0.5, p.pc), 4)}$ per run while Hoeffding's is $2\gamma^2 = ${N(2 * g * g, 4)}$. And even the KL bound misses a $\Theta(1/\sqrt k)$ prefactor, worth a few dozen runs here. Neither changes the $O(\log 1/\delta)$ shape, but if you are budgeting real computation, compute the binomial.`;
          },
          takeaway: "Bounds certify and the binomial tells the truth. The gap is a constant factor in the number of runs.",
        },
        {
          id: "amplify-scaling",
          title: "A barely-better-than-chance algorithm",
          teaser: "What if the advantage shrinks with the input?",
          level: 2,
          prompt: () => T`Now the algorithm is correct with probability only $\tfrac12 + \tfrac1n$ on inputs of length $n$. With the same Hoeffding argument, how many runs does the majority vote need for error at most $2^{-n}$?`,
          answer: {
            type: "choice",
            options: () => [T`$\Theta(n^3)$`, T`$\Theta(n)$`, T`$\Theta(n^2)$`, T`$2^{\Theta(n)}$`],
            correct: () => 0,
            why: [null, T`That would be right for a constant advantage. Here the advantage shrinks with $n$.`, T`That pays for the advantage but not for the error $2^{-n}$, which costs another factor of $n$.`, "A polynomially small advantage only costs a polynomial number of runs."],
          },
          hints: [T`For advantage $\gamma$, Hoeffding bounds the error by $e^{-2\gamma^2 k}$.`, T`Set $\gamma = 1/n$ and require $e^{-2k/n^2} \le 2^{-n}$.`],
          solution: () => T`The bound $e^{-2\gamma^2k}$ with $\gamma = 1/n$ is $e^{-2k/n^2}$, and it is at most $2^{-n}$ once $k \ge \tfrac{\ln 2}{2}\,n^3$. So $\Theta(n^3)$ runs suffice, a polynomial.

          The cost is $1/\gamma^2$ in the advantage but only $\log(1/\delta)$ in the error. This is why "correct with probability $\tfrac12 + 1/\poly(n)$" is as good as BPP, while "correct with probability $\tfrac12 + 2^{-n}$" (PP) is not. There the number of runs would be exponential.`,
          takeaway: T`Repetitions scale as $\log(1/\delta)/\gamma^2$, cheap in $\delta$ and expensive in the advantage $\gamma$.`,
        },
      ],
    },

    {
      id: "busiest",
      title: "The busiest server",
      level: 2,
      gen: (r) => ({ m: r.pick([10, 20, 50]), mu: r.pick([100, 200]) }),
      prompt: (p) => T`$${p.m * p.mu}$ jobs are assigned to $${p.m}$ servers independently and uniformly at random, so each server expects $\mu = ${p.mu}$ jobs. Using $\Pr[X \ge (1+\delta)\mu] \le e^{-\delta^2\mu/3}$ and a union bound over the servers, find the smallest load $L$ for which the bound shows that some server gets $L$ or more jobs with probability at most $1\%$.`,
      answer: {
        type: "number", approx: true, int: true, slack: 1,
        value: (p) => Math.ceil((1 + Math.sqrt((3 * Math.log(100 * p.m)) / p.mu)) * p.mu),
      },
      hints: [
        (p) => T`For the union bound over $${p.m}$ servers, each server's failure probability must be at most $0.01/${p.m} = 1/${100 * p.m}$.`,
        (p) => T`Solve $e^{-\delta^2 \cdot ${p.mu}/3} \le 1/${100 * p.m}$, which gives $\delta = \sqrt{3\ln(${100 * p.m})/${p.mu}}$.`,
        T`Then $L = (1 + \delta)\mu$, rounded up.`,
      ],
      solution: (p) => {
        const d = Math.sqrt((3 * Math.log(100 * p.m)) / p.mu);
        return T`Each server's load is $\Bin(${p.m * p.mu}, 1/${p.m})$ with mean $${p.mu}$. We need $${p.m}\, e^{-\delta^2 ${p.mu}/3} \le 0.01$, so
        $$\delta \ge \sqrt{\frac{3\ln ${100 * p.m}}{${p.mu}}} = ${N(d, 4)}, \qquad L = \lceil (1+\delta)\mu \rceil = ${Math.ceil((1 + d) * p.mu)}.$$
        The simulation below shows the actual distribution of the busiest server's load. The bound is valid but loose. The constant $3$ and the union bound both cost something, and the true 99th percentile sits well below $L$.`;
      },
      visual: (el, p) => {
        const r = makeRng(7);
        const trials = 1500, n = p.m * p.mu;
        const maxes = [];
        const loads = new Int32Array(p.m);
        for (let t = 0; t < trials; t++) {
          loads.fill(0);
          for (let j = 0; j < n; j++) loads[(r() * p.m) | 0]++;
          let mx = 0;
          for (let i = 0; i < p.m; i++) if (loads[i] > mx) mx = loads[i];
          maxes.push(mx);
        }
        maxes.sort((a, b) => a - b);
        const L = Math.ceil((1 + Math.sqrt((3 * Math.log(100 * p.m)) / p.mu)) * p.mu);
        const q99 = maxes[Math.floor(0.99 * trials)];
        const counts = new Map();
        for (const x of maxes) counts.set(x, (counts.get(x) || 0) + 1);
        const lo = maxes[0], hi = Math.max(L + 2, maxes[trials - 1]);
        const data = [];
        for (let x = lo; x <= hi; x++) data.push([x, (counts.get(x) || 0) / trials]);
        chart(el, {
          height: 230,
          x: { min: lo - 1, max: hi + 1, label: "load of the busiest server (1,500 simulations)", name: "max load", int: true },
          y: { min: 0, max: Math.max(...data.map((d) => d[1])) * 1.15, label: "fraction of runs", fmt: (v) => fmt(v) },
          series: [{ label: "simulated", color: "var(--s1)", type: "bars", data }],
          marks: [
            { type: "vline", x: L, label: `Chernoff + union bound, ${L}`, color: "var(--s2)" },
            { type: "vline", x: q99, label: `simulated 99th pct, ${q99}`, color: "var(--ink-2)", dy: 16 },
          ],
        });
      },
      takeaway: T`With Chernoff plus a union bound over $m$ events, the deviation grows like $\sqrt{\mu \log m}$.`,
      followups: [
        {
          id: "busiest-balance",
          title: "How many jobs before the load evens out?",
          teaser: "With enough jobs, every server is close to average. How many is enough?",
          level: 2,
          prompt: (p) => T`Keep $${p.m}$ servers. Using the same bound and union bound, how large must the per-server mean $\mu$ be before you can guarantee that, with probability at least $99\%$, every server is within $10\%$ above average (that is, $\delta = 0.1$)? Give the smallest integer $\mu$.`,
          answer: { type: "number", approx: true, int: true, slack: 1, value: (p) => Math.ceil((3 * Math.log(100 * p.m)) / 0.01) },
          hints: [
            T`It's the same union bound, but now $\delta = 0.1$ is fixed and you solve for $\mu$.`,
            (p) => T`$${p.m}\, e^{-(0.1)^2\mu/3} \le 0.01$ gives $\mu \ge 300\ln(${100 * p.m})$.`,
          ],
          solution: (p) => T`$\mu \ge 3\ln(${100 * p.m})/0.01 = ${N((3 * Math.log(100 * p.m)) / 0.01, 5)}$, so $\mu = ${Math.ceil((3 * Math.log(100 * p.m)) / 0.01)}$ jobs per server, or about $${N(p.m * Math.ceil((3 * Math.log(100 * p.m)) / 0.01))}$ jobs in total.

          Multiplicative error $1 \pm \delta$ needs $\mu = \Theta(\delta^{-2}\log m)$. Random assignment balances load well only when each bin's expectation is large compared with $\log m$.`,
          takeaway: T`Random allocation is balanced to within $1\pm\delta$ once $\mu \gtrsim 3\ln(m/\text{failure})/\delta^2$.`,
        },
        {
          id: "busiest-unit",
          title: "One job per server",
          teaser: "And if there are only as many jobs as servers?",
          level: 2,
          prompt: () => T`Now assign $n$ jobs to $n$ servers, so $\mu = 1$. How does the busiest server's load grow with $n$ (with high probability)?`,
          answer: {
            type: "choice",
            options: () => [T`$\Theta(1)$`, T`$\Theta(\log n / \log\log n)$`, T`$\Theta(\log n)$`, T`$\Theta(\sqrt n)$`],
            correct: () => 1,
            why: [T`Some server gets at least $k$ jobs with probability about $n/k!$, which is large for any fixed $k$.`, null, T`Close, but too big. Solve $n/k! \approx 1$ more carefully.`, T`That's the scale of the deviation of the <i>total</i>, not of the largest bin.`],
          },
          hints: [
            T`With $\mu = 1$ the form $e^{-\delta^2\mu/3}$ is useless, since it's only valid for $\delta \le 1$. Use $\Pr[X \ge k] \le (e/k)^k$ instead.`,
            T`For a union bound over $n$ servers you need $(e/k)^k \approx 1/n$, which means $k\ln k \approx \ln n$. Solve that to leading order.`,
          ],
          solution: () => T`For a single server, $\Pr[X \ge k] \le e^{-1}(e/k)^k \approx 1/k!$. A union bound over $n$ servers needs $k! \gtrsim n$, so $k \ln k \approx \ln n$ and $k \approx \ln n/\ln\ln n$. A second-moment argument shows this is tight.

          For $n = 10^6$ that is about $9$ in practice (see Balls, bins and birthdays). The form $e^{-\delta^2\mu/3}$ would have suggested $\Theta(\sqrt{\log n})$, but it is false for $\delta > 1$. When $\mu$ is small the tail decays like $e^{-k\ln k}$, faster than exponential in $k$ but slower than Gaussian.`,
          takeaway: T`For a small $\mu$ and a large deviation, use $(e\mu/k)^k$, not $e^{-\delta^2\mu/3}$.`,
        },
      ],
    },

    {
      id: "rare",
      title: "Rare events with a tiny mean",
      level: 2,
      gen: (r) => r.pick([{ mu: 1, R: 8 }, { mu: 2, R: 12 }, { mu: 2, R: 16 }, { mu: 3, R: 18 }]),
      prompt: (p) => T`The number $X$ of requests a server gets in one millisecond is a sum of many independent Bernoulli variables, with $\E[X] = ${p.mu}$. What is the best bound on $\Pr[X \ge ${p.R}]$ that a Chernoff bound gives? Make sure the form you use is valid this far above the mean.`,
      answer: {
        type: "number", approx: true, tol: 0.01, value: (p) => fullChernoff(p.mu, p.R),
        traps: [
          { value: (p) => Math.pow(2, -p.R), say: (p) => T`That's the crude form $2^{-R}$ (valid since $R \ge 6\mu$). The full bound is smaller.` },
          { value: (p) => Math.exp(-((p.R / p.mu - 1) ** 2) * p.mu / 3), say: (p) => T`That's $e^{-\delta^2\mu/3}$, which only holds for $\delta \le 1$. Here $\delta = ${p.R / p.mu - 1}$, and it isn't even true. The actual probability is about $${N(poissonTailGE(p.mu, p.R), 2)}$, larger than this.` },
        ],
      },
      hints: [
        (p) => T`Here $1 + \delta = R/\mu = ${p.R / p.mu}$, so $\delta = ${p.R / p.mu - 1}$, far above $1$. The familiar $e^{-\delta^2\mu/3}$ only holds for $\delta \le 1$.`,
        T`The full bound $\left(\frac{e^\delta}{(1+\delta)^{1+\delta}}\right)^{\mu}$ holds for every $\delta > 0$.`,
        T`In terms of $R = (1 + \delta)\mu$ it is $e^{-\mu}(e\mu/R)^R$, which is easier to evaluate.`,
      ],
      solution: (p) => {
        const d = p.R / p.mu - 1, b = fullChernoff(p.mu, p.R), tr = poissonTailGE(p.mu, p.R);
        return T`With $1+\delta = ${p.R / p.mu}$,
        $$\left(\frac{e^{${d}}}{${p.R / p.mu}^{${p.R / p.mu}}}\right)^{${p.mu}} = e^{-${p.mu}}\left(\frac{${p.mu === 1 ? "" : p.mu}e}{${p.R}}\right)^{${p.R}} \approx ${N(b)}.$$
        When $X$ is a sum of many tiny Bernoullis it is essentially $\Poi(${p.mu})$, whose exact tail is $${N(tr)}$. The crude form $2^{-${p.R}} = ${N(Math.pow(2, -p.R))}$ is valid but weak. The tempting $e^{-\delta^2\mu/3} = ${N(Math.exp((-d * d * p.mu) / 3))}$ is <i>smaller than the truth</i>, because it simply does not hold for $\delta > 1$.`;
      },
      visual: (el, p) => {
        const data = [], full = [], crude = [], bad = [];
        for (let R = p.mu + 1; R <= p.R + 8; R++) {
          data.push([R, Math.log10(poissonTailGE(p.mu, R))]);
          full.push([R, Math.log10(Math.min(1, fullChernoff(p.mu, R)))]);
          if (R >= 6 * p.mu) crude.push([R, -R * Math.log10(2)]);
          const d = R / p.mu - 1;
          bad.push([R, (-d * d * p.mu) / 3 / Math.LN10]);
        }
        const ymin = Math.floor(Math.min(...data.map((d) => d[1]))) - 1;
        const ticks = [];
        for (let v = 0; v >= ymin; v -= ymin < -12 ? 3 : 2) ticks.push(v);
        chart(el, {
          height: 260,
          x: { min: p.mu + 1, max: p.R + 8, label: "R", name: "R", int: true },
          y: { min: ymin, max: 0, label: "Pr[X ≥ R]", ticks, fmt: (v) => pow10(Math.round(v)), tipFmt: fromLog10 },
          series: [
            { label: "Exact (Poisson)", color: "var(--s1)", data },
            { label: "Full Chernoff", color: "var(--s3)", data: full },
            { label: "2^−R (R ≥ 6μ)", color: "var(--s4)", data: crude },
            { label: "e^(−δ²μ/3), invalid for δ > 1", color: "var(--s8)", dash: "5 4", data: bad },
          ],
          marks: [{ type: "vline", x: p.R, color: "var(--ink-3)", width: 1 }],
        });
      },
      takeaway: T`For a small mean the tail decays like $(e\mu/R)^R$, super-exponentially in $R$, and $e^{-\delta^2\mu/3}$ gets it wrong.`,
      followups: [
        {
          id: "rare-normal",
          title: "Provisioning for one-in-a-billion",
          teaser: "Can you trust the bell curve out here?",
          level: 2,
          prompt: (p) => T`To handle all but a $10^{-9}$ fraction of milliseconds, a colleague approximates $X$ by a normal distribution with mean $${p.mu}$ and variance $${p.mu}$, and provisions for $6$ standard deviations above the mean. Compared with what the server really needs, that capacity is`,
          answer: {
            type: "choice",
            options: () => ["too small, because the true tail is far heavier than the normal one this far out", "too large, because the normal tail is heavier than the Poisson one", "about right, by the central limit theorem", "too small, but only by a fraction of a request"],
            correct: () => 0,
            why: [null, T`Out here the normal tail falls like $e^{-t^2/2\sigma^2}$, faster than the Poisson tail's $(e\mu/R)^R$.`, "The central limit theorem describes deviations of a few standard deviations. A one-in-a-billion event is far outside that range, especially for a small mean.", "Compare the two tails at the normal answer. The Poisson tail there is far above one in a billion."],
          },
          hints: [
            (p) => T`The normal answer is about $${p.mu} + 6\sqrt{${p.mu}} \approx ${N(p.mu + 6 * Math.sqrt(p.mu), 3)}$.`,
            T`For large $R$, the normal tail falls like $e^{-(R-\mu)^2/2\mu}$, while the Poisson tail falls like $(e\mu/R)^R = e^{-R\ln(R/e\mu)}$. Which shrinks faster?`,
          ],
          solution: (p) => {
            const Rn = Math.ceil(p.mu + 5.998 * Math.sqrt(p.mu));
            let Rt = p.mu + 1;
            while (poissonTailGE(p.mu, Rt) > 1e-9) Rt++;
            let R = p.mu + 1;
            while (fullChernoff(p.mu, R) > 1e-9) R++;
            return T`The normal approximation puts the $10^{-9}$ point at about $${p.mu} + 6\sqrt{${p.mu}}$, so the colleague provisions $${Rn}$. But $X$ is essentially $\Poi(${p.mu})$, and $\Pr[\Poi(${p.mu}) \ge ${Rn}] \approx ${N(poissonTailGE(p.mu, Rn), 2)}$, far more often than one in a billion. The exact Poisson tail only drops below $10^{-9}$ at $R = ${Rt}$, and the full Chernoff bound guarantees it from $R = ${R}$.

            The normal tail decays like $e^{-t^2}$, faster than the Poisson tail's $e^{-R\ln R}$, so far out it underestimates the risk. The central limit theorem is about a few standard deviations, and a one-in-a-billion event at a small mean is nowhere near that regime. For tails this rare, use a bound that is valid there, like Chernoff, rather than the bell curve.`;
          },
          takeaway: "Far in the tail, a small-mean count is much heavier-tailed than its normal approximation.",
        },
      ],
    },

    {
      id: "dice",
      title: "Hoeffding ignores the variance",
      level: 2,
      // deviations of 25, 50 and 75 give exponents 1/2, 2 and 9/2
      gen: (r) => ({ s: r.pick([375, 400, 425]) }),
      prompt: (p) => T`You roll $100$ fair six-sided dice. Each die lies in $[1, 6]$. Use Hoeffding's inequality to bound the probability that the total is at least $${p.s}$.`,
      answer: {
        type: "number", approx: true, tol: 0.01, value: (p) => Math.exp((-2 * (p.s - 350) ** 2) / (100 * 25)),
        traps: [{ value: (p) => Math.exp((-2 * (p.s - 350) ** 2) / 100), say: T`Each die has range $b - a = 5$, so the denominator is $\sum (b_i - a_i)^2 = 100 \cdot 25$.` }],
      },
      hints: [
        T`Hoeffding for $X_i \in [a_i, b_i]$ says $\Pr[S - \E[S] \ge t] \le \exp\big(-2t^2/\sum_i (b_i - a_i)^2\big)$.`,
        (p) => T`$\E[S] = 350$, so $t = ${p.s - 350}$. Each die has range $5$, so $\sum_i (b_i - a_i)^2 = 100\cdot 25$.`,
      ],
      solution: (p) => {
        const t = p.s - 350, b = Math.exp((-2 * t * t) / 2500), ex = tailOf(diceSum(100), p.s);
        return T`$t = ${t}$ and $\sum(b_i - a_i)^2 = 100\cdot 25 = 2500$, so the bound is $e^{-2\cdot${t}^2/2500} = e^{-${N((2 * t * t) / 2500, 3)}} \approx ${N(b, 3)}$.

        The exact probability (by convolving 100 dice) is $${N(ex, 3)}$, about $${Math.round(b / ex)}$ times smaller. Hoeffding only knows each die lies in $[1,6]$, so it must also cover dice that only ever show $1$ or $6$. Those have variance $6.25$, while a fair die has variance $35/12 \approx 2.92$. The chart compares the two sums.`;
      },
      visual: (el, p) => {
        const fair = diceSum(100), ext = diceSum(100, [1, 6]);
        const fairD = [], extD = [];
        for (let s = 250; s <= 450; s += 5) {
          let a = 0, b2 = 0;
          for (let j = s; j < s + 5; j++) { a += fair.get(j) || 0; b2 += ext.get(j) || 0; }
          fairD.push([s + 2, a]);
          extD.push([s + 2, b2]);
        }
        chart(el, {
          height: 230,
          x: { min: 250, max: 452, label: "sum of 100 dice (bins of 5)", name: "sum" },
          y: { min: 0, max: Math.max(...fairD.map((d) => d[1])) * 1.1, label: "probability" },
          series: [
            { label: "fair dice (σ² = 2.92 each)", color: "var(--s1)", type: "bars", group: 0, groups: 2, data: fairD },
            { label: "dice showing only 1 or 6 (σ² = 6.25)", color: "var(--s2)", type: "bars", group: 1, groups: 2, data: extD },
          ],
          marks: [{ type: "vline", x: p.s, label: `≥ ${p.s}`, color: "var(--ink-2)" }],
        });
      },
      takeaway: "Hoeffding's worst case puts all the mass at the ends of the range. When the variance is much smaller than that, use Bernstein.",
      followups: [
        {
          id: "bernstein",
          title: "What Hoeffding doesn't know",
          teaser: "A bound that knows more about the dice.",
          level: 2,
          prompt: (p) => T`Bernstein's inequality says the sum exceeds its mean by $t$ with probability at most $\exp\!\left(-\frac{t^2}{2(\sigma^2 + Mt/3)}\right)$, where $|X_i - \E[X_i]| \le M$ and $\sigma^2 = \sum_i\Var[X_i]$. For the $100$ dice and threshold $${p.s}$, what does it use that Hoeffding doesn't, and what does that buy?`,
          answer: {
            type: "choice",
            options: (p) => {
              const t = p.s - 350, b = Math.exp(-(t * t) / (2 * ((100 * 35) / 12 + (2.5 * t) / 3)));
              return [
                T`The variance of each die, and the bound improves to about $${N(b, 2)}$`,
                T`Independence of the dice, and the bound improves to about $${N(b, 2)}$`,
                T`The variance of each die, but the bound is unchanged`,
                T`The mean of each die, and the bound improves to about $${N(Math.exp((-2 * t * t) / 2500) / 2, 2)}$`,
              ];
            },
            correct: () => 0,
            why: [null, T`Hoeffding also assumes independence.`, T`Plug in. $\sigma^2 = 100\cdot\tfrac{35}{12} \approx 292$, much less than the range-based $100\cdot\tfrac{25}{4} = 625$ that Hoeffding effectively uses.`, T`Both bounds are about deviations from the mean. The difference is the spread.`],
          },
          hints: [
            T`A fair die has variance $35/12 \approx 2.9$. Hoeffding effectively assumes the largest variance its range allows, $(5/2)^2 = 6.25$.`,
            (p) => T`Plug $t = ${p.s - 350}$, $\sigma^2 = 100\cdot 35/12$ and $M = 2.5$ into Bernstein's formula.`,
          ],
          solution: (p) => {
            const t = p.s - 350, s2 = (100 * 35) / 12;
            const b = Math.exp(-(t * t) / (2 * (s2 + (2.5 * t) / 3)));
            return T`Bernstein uses the variance, $\sigma^2 = 100\cdot\tfrac{35}{12} \approx ${N(s2, 3)}$, together with $M = 2.5$. That gives $\exp\!\big(-\frac{${t * t}}{2(${N(s2, 3)} + 2.5\cdot ${t}/3)}\big) \approx ${N(b, 3)}$, better than Hoeffding's $${N(Math.exp((-2 * t * t) / 2500), 3)}$. Hoeffding's bound is what you'd get if every die had the largest variance its range allows, which is $\tfrac{25}{4}$ for a range of $5$.

            The term $Mt/3$ takes over when $t \gg \sigma^2/M$. There the tail looks exponential rather than Gaussian, which is the right behaviour for sums with rare large terms.`;
          },
          takeaway: T`Bernstein interpolates between a Gaussian tail $e^{-t^2/2\sigma^2}$ for small $t$ and an exponential tail $e^{-3t/2M}$ for large $t$.`,
        },
        {
          id: "dice-clt",
          title: "And the normal approximation?",
          teaser: "Which estimate is actually close to the truth?",
          level: 2,
          prompt: (p) => T`Here are four estimates of $\Pr[\text{sum of 100 dice} \ge ${p.s}]$. Which is closest to the exact probability?`,
          answer: {
            type: "choice",
            options: (p) => {
              const t = p.s - 350, s2 = (100 * 35) / 12;
              return [
                T`Hoeffding, $\approx ${N(Math.exp((-2 * t * t) / 2500), 2)}$`,
                T`Bernstein, $\approx ${N(Math.exp(-(t * t) / (2 * (s2 + (2.5 * t) / 3))), 2)}$`,
                T`The normal approximation, $\approx ${N(normalTail((t - 0.5) / Math.sqrt(s2)), 2)}$`,
                T`Chebyshev $\sigma^2/t^2$, $\approx ${N(Math.min(1, s2 / (t * t)), 2)}$`,
              ];
            },
            correct: () => 2,
            why: [T`Hoeffding ignores the variance and loses a large factor.`, T`Better, but it is still a worst-case bound.`, null, T`Chebyshev only decays like $1/t^2$.`],
          },
          hints: [
            T`The sum has mean $350$ and standard deviation $\sqrt{100\cdot 35/12} \approx 17.1$.`,
            T`Three of the four are worst-case guarantees. Which one is an estimate rather than a bound?`,
          ],
          solution: (p) => {
            const z = (p.s - 0.5 - 350) / Math.sqrt((100 * 35) / 12);
            return T`The exact value (convolving 100 dice) is $${N(tailOf(diceSum(100), p.s), 3)}$, and the normal approximation with continuity correction gives $${N(normalTail(z), 3)}$ at $z = ${N(z, 3)}$. A few standard deviations out from a sum of 100 well-behaved variables, the central limit theorem is accurate to a few percent, while the bounds are off by factors of about $${Math.round(Math.exp((-2 * (p.s - 350) ** 2) / 2500) / tailOf(diceSum(100), p.s))}$ (Hoeffding) and $${Math.round(Math.exp(-((p.s - 350) ** 2) / (2 * (100 * 35 / 12 + (2.5 * (p.s - 350)) / 3))) / tailOf(diceSum(100), p.s))}$ (Bernstein).`;
          },
          takeaway: "For a sanity check of a moderate deviation, the normal approximation beats every bound.",
        },
      ],
    },
    {
      id: "discrepancy",
      title: "Balancing many sets at once",
      level: 2,
      prompt: () => T`You colour each of $n = 1000$ elements red or blue by a fair coin flip. There are $n$ given sets, each with at most $n$ elements, and a set's imbalance is $|\#\text{red} - \#\text{blue}|$. A sum of at most $n$ random signs has $\Pr[|S| \ge t] \le 2e^{-t^2/2n}$. What is the smallest $t$ for which a union bound shows that, with positive probability, every set has imbalance below $t$?`,
      answer: {
        type: "number", approx: true,
        value: () => Math.sqrt(2000 * Math.log(2000)),
        traps: [{ value: () => Math.sqrt(1000), say: "That's one set's standard deviation. A thousand sets need a union bound, which costs a log factor." }],
      },
      hints: [T`You need $n\cdot2e^{-t^2/2n} < 1$.`, T`So $t > \sqrt{2n\ln(2n)}$, and $\ln 2000 \approx 7.6$.`],
      solution: () => T`$t \approx \sqrt{2\cdot1000\cdot7.6} \approx ${N(Math.sqrt(2000 * Math.log(2000)), 3)}$, that is $O(\sqrt{n\log n})$. Spencer's "six standard deviations" theorem removes the log, guaranteeing $6\sqrt n$ with a cleverer colouring. That only beats the random bound once $2\ln 2n > 36$, for $n$ above about $3\times10^7$, but asymptotically it is the truth.`,
      takeaway: T`Random colourings give discrepancy $O(\sqrt{n\log n})$, and Spencer's theorem gives $O(\sqrt n)$.`,
    },
    {
      id: "rareprob",
      title: "Estimating a rare probability",
      level: 2,
      prompt: () => T`You estimate a probability $p \approx 0.001$ by the fraction of successes in $n$ independent trials, and you want the estimate within $10\%$ of $p$, multiplicatively, with probability at least $99\%$. Using the multiplicative Chernoff bound $\Pr\big[|X - \mu| \ge \delta\mu\big] \le 2e^{-\delta^2\mu/3}$ for the number of successes $X$, about how many trials do you need?`,
      answer: {
        type: "number", approx: true,
        value: () => (3 * Math.log(200)) / (0.01 * 0.001),
        traps: [{ value: () => Math.log(200) / (2 * 1e-8), say: T`That's Hoeffding with additive error $\eps = 10^{-4}$. It ignores how small $p$ is and asks for about $166$ times too many trials.` }],
      },
      hints: [T`The mean is $\mu = np$, and you need $2e^{-\delta^2\mu/3} \le 0.01$ with $\delta = 0.1$.`, T`That gives $\mu \ge \frac{3\ln200}{0.01} \approx 1590$ expected successes. Then divide by $p$.`],
      solution: () => T`You need about $1590$ expected successes, whatever $p$ is, so $n \approx \frac{1590}{0.001} \approx ${N((3 * Math.log(200)) / (0.01 * 0.001), 3)}$ trials. Hoeffding treats the error additively and would need $\frac{\ln 200}{2(10^{-4})^2} \approx 2.6\times10^8$. For rare events, a multiplicative bound counts successes rather than trials, which is the right currency.`,
      takeaway: T`Estimating $p$ to within a multiplicative $\epsilon$ needs about $\frac{\log(1/\delta)}{\epsilon^2p}$ trials, roughly the same number of successes for any $p$.`,
    },
    {
      id: "manyrecords",
      title: "Too many records",
      level: 3,
      prompt: () => T`You see $n = 10^6$ distinct values in uniformly random order, and the $k$-th is a record if it beats all earlier ones. The expected number of records is $H_n \approx 14.39$. What bound does the full multiplicative Chernoff bound give on the probability of at least $e\cdot H_n \approx 39$ records? First check that it applies.`,
      answer: {
        type: "number", approx: true,
        value: () => { let h = 0; for (let k = 1; k <= 1e6; k++) h += 1 / k; return Math.exp(-h); },
        traps: [{ value: () => 1 / Math.E, say: T`Check the exponent. With $1 + \delta = e$ the base simplifies to $e^{-1}$, raised to the power $\mu = H_n$.` }],
      },
      hints: [
        T`Chernoff needs independent indicators. Is "the $k$-th value is a record" independent of which earlier values were records? Think about how the relative order of the first $k$ values is generated.`,
        T`The record indicators are independent, with $\Pr[k\text{-th is a record}] = \frac1k$. Now take $1 + \delta = e$ in $\left(\frac{e^{\delta}}{(1+\delta)^{1+\delta}}\right)^{\mu}$.`,
        T`$\frac{e^{e-1}}{e^e} = e^{-1}$.`,
      ],
      solution: () => T`The bound is $(e^{-1})^{H_n} = e^{-H_n} \approx e^{-14.39} \approx 5.6\times10^{-7}$, roughly $\frac{1}{e^\gamma n}$. Two facts make it work. Record indicators are independent, though they don't look it, and $1 + \delta = e$ collapses the Chernoff base to $e^{-1}$. The same trick shows that the depth of a random binary search tree is $O(\log n)$ with high probability.`,
      takeaway: T`Chernoff with $1 + \delta = e$ gives $\Pr[X \ge e\mu] \le e^{-\mu}$.`,
    },

    {
      id: "hoeffdingwaste",
      title: "Where Hoeffding gives up",
      level: 2,
      prompt: () => T`A coin with heads probability $0.01$ is flipped $100$ times. For the fraction of heads $\bar X$, Hoeffding's inequality says $\Pr[\bar X - p \ge t] \le e^{-2nt^2}$. What bound does it give on the probability of at least $5$ heads?`,
      answer: {
        type: "number", approx: true,
        value: () => Math.exp(-2 * 100 * 0.04 ** 2),
        traps: [{ value: () => Math.exp(4) / 5 ** 5, say: T`That's the multiplicative Chernoff bound with $\mu = 1$ and $1 + \delta = 5$, a much better bound. Hoeffding's own form gives something far weaker.` }],
      },
      hints: [T`At least $5$ heads means $\bar X \ge 0.05$, so $t = 0.05 - 0.01 = 0.04$.`],
      solution: () => T`The bound is $e^{-2\cdot100\cdot0.04^2} = e^{-0.32} \approx 0.73$, which is almost useless. The multiplicative Chernoff bound gives $\frac{e^4}{5^5} \approx 0.017$, and the true probability is about $0.003$. Hoeffding's proof treats the coin as if it had variance $\tfrac14$, the most that Popoviciu's inequality allows on $[0, 1]$, when its real variance is about $0.01$. So for rare events, use a bound that knows the variance or the mean.`,
      takeaway: T`Hoeffding acts as if the variance were the maximum its range allows, so it's far too weak for rare events.`,
      check: () => {
        let tail = 0, c = 1;
        for (let k = 0; k <= 100; k++) { if (k >= 5) tail += c * 0.01 ** k * 0.99 ** (100 - k); c = (c * (100 - k)) / (k + 1); }
        return tail < Math.exp(-0.32) && tail > 0.002 && tail < 0.005 ? { value: Math.exp(-0.32), tol: 1e-9 } : { value: -1, tol: 0 };
      },
    },
  ],
};
