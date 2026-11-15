import { rng as makeRng, normalPdf } from "../num.js?v=4e31681f51bf";
import { fmt, fmtTex } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const comma = (x) => x.toLocaleString("en-US").replace(/,/g, "{,}");

const DISTS = {
  die: { label: "a fair die", mu: 3.5, sd: Math.sqrt(35 / 12), lattice: true, draw: (r) => 1 + Math.floor(r() * 6) },
  coin: { label: "a fair coin, 0 or 1", mu: 0.5, sd: 0.5, lattice: true, draw: (r) => (r() < 0.5 ? 1 : 0) },
  exp: { label: "exponential, mean 1", mu: 1, sd: 1, draw: (r) => r.exp() },
  cauchy: { label: "Cauchy, no mean", mu: 0, sd: null, draw: (r) => Math.tan(Math.PI * (r() - 0.5)) },
};

export default {
  id: "averages",
  name: T`Averages & the $\sqrt n$ law`,
  short: T`Averages & $\sqrt n$`,
  area: "prob",
  blurb: T`The law of large numbers, why averaging $n$ samples shrinks the error like $1/\sqrt n$, what the central limit theorem adds, and when it all breaks down.`,
  seeAlso: ["moments", "chebyshev", "chernoff"],
  learn: {
    intro: T`Take $n$ independent samples $X_1, \dots, X_n$, each with mean $\mu$ and standard deviation $\sigma$, and average them, $\bar X = \frac1n\sum_i X_i$. The average is unbiased, $\E[\bar X] = \mu$, and because the variances of independent variables add,
    $$\Var[\bar X] = \frac{1}{n^2}\cdot n\sigma^2 = \frac{\sigma^2}{n}, \qquad \text{so the error is about } \frac{\sigma}{\sqrt n}.$$
    Since that variance goes to $0$, the average closes in on $\mu$ as $n$ grows, which is the **law of large numbers**. The typical error $\sigma/\sqrt n$ is the **standard error**, and it says how fast. It is the most important scaling law in statistics and in randomized algorithms. Averaging $100$ samples cuts the error by $10$, and every further factor of $10$ costs $100$ times as many samples.

    The **central limit theorem** says more. For large $n$, $\bar X$ is approximately normal with mean $\mu$ and standard deviation $\sigma/\sqrt n$, whatever the distribution of the samples, as long as $\sigma$ is finite. So about $68\%$ of averages land within one standard error of $\mu$ and about $95\%$ within two.

    The law has two requirements, and both matter. The samples must be independent, or at least uncorrelated, since correlated errors don't cancel. And the variance must be finite. For heavy-tailed samples averaging doesn't help at all. The standard example is the Cauchy distribution, with density $\frac1{\pi(1 + x^2)}$, which decays so slowly that it has no mean.`,
    facts: [
      { name: "The average", tex: T`$$\E[\bar X] = \mu, \qquad \Var[\bar X] = \frac{\sigma^2}{n}, \qquad \text{standard error } \frac{\sigma}{\sqrt n}$$`, when: T`For independent, or just pairwise uncorrelated, samples with mean $\mu$ and variance $\sigma^2$.` },
      { name: "Law of large numbers", tex: T`$$\Pr\big[|\bar X - \mu| \ge \eps\big] \le \frac{\sigma^2}{n\eps^2} \to 0$$`, when: T`This weak law is Chebyshev's inequality applied to the average. The strong law says $\bar X \to \mu$ with probability $1$, and it needs only a finite mean, not a finite variance.` },
      { name: "A yes-or-no sample", tex: T`$$X \sim \Ber(p) \implies \sigma = \sqrt{p(1 - p)} \le \tfrac12$$`, when: T`Here $\Ber(p)$ is the Bernoulli distribution, which is $1$ with probability $p$ and $0$ otherwise. Since $X^2 = X$, $\E[X^2] = p$ and $\Var[X] = p - p^2 = p(1 - p)$. The maximum is at $p = \tfrac12$, and $\sigma$ stays above $0.45$ for any $p$ between $0.3$ and $0.7$, so polls use $\tfrac12$. A $\pm1$ step is $2X - 1$, with twice the standard deviation, which is $1$ for a fair coin.` },
      { name: "The sum", tex: T`$$S_n = \sum_{i=1}^n X_i, \qquad \Var[S_n] = n\sigma^2, \qquad \text{standard deviation } \sigma\sqrt n$$`, when: T`The total drifts by about $\sqrt n$ while the average settles down. A fair $\pm1$ random walk is typically $\sqrt n$ from where it started.` },
      { name: "Central limit theorem", tex: T`$$\frac{\bar X - \mu}{\sigma/\sqrt n} \to N(0, 1), \qquad \Pr\Big[|\bar X - \mu| \le 1.96\,\tfrac{\sigma}{\sqrt n}\Big] \approx 95\%$$`, when: "Here $N(0, 1)$ is the standard normal distribution. The 68, 95, 99.7 rule is for 1, 2 and 3 standard errors. The approximation is good near the middle and poor far out in the tails, where Chernoff bounds are the right tool." },
      { name: "How many samples", tex: T`$$n \approx \Big(\frac{z\,\sigma}{\eps}\Big)^2, \qquad z \approx 2 \text{ for } 95\%$$`, when: T`To get within $\eps$ of $\mu$. Halving $\eps$ takes four times as many samples.` },
      { name: "Correlated samples", tex: T`$$\Var[\bar X] = \frac{\sigma^2}{n}\big(1 + (n - 1)\rho\big) \;\to\; \rho\,\sigma^2$$`, when: T`When every pair has correlation $\rho > 0$. The error stops shrinking at $\sigma\sqrt\rho$, as if there were only about $1/\rho$ samples.` },
    ],
    sections: [
      {
        title: "Worked example, a poll",
        body: T`Poll $2{,}500$ people, and record $1$ for yes and $0$ for no. If the true support is $p$, each answer is a Bernoulli variable with standard deviation $\sqrt{p(1 - p)}$. Near $50\%$ that's $\sqrt{\tfrac12\cdot\tfrac12} = \tfrac12$.
        <ul>
          <li>The standard error of the fraction of yes answers is $\frac{0.5}{\sqrt{2500}} = \frac{0.5}{50} = 0.01$, one percentage point.</li>
          <li>About $95\%$ of the time the poll lands within $1.96$ standard errors, so the margin of error is about $\pm2$ points.</li>
          <li>For $\pm1$ point you'd need the standard error to halve, which takes $4 \times 2{,}500 = 10{,}000$ people.</li>
        </ul>
        Notice what didn't matter, the size of the population. A poll of $2{,}500$ is as precise for a city as for a country, because the error depends only on $n$ and $\sigma$.`,
      },
      {
        title: T`Why it's $\sqrt n$ and not $n$`,
        body: T`Each sample's error $X_i - \mu$ is random, with typical size $\sigma$. Adding $n$ of them, the errors partly cancel. Variances add, so the total error has variance $n\sigma^2$ and typical size $\sigma\sqrt n$, much less than the $n\sigma$ you'd get if every error pointed the same way. Dividing by $n$ to get the average leaves $\sigma/\sqrt n$.

        This is the same arithmetic as a random walk. After $n$ steps of $\pm1$, the walker is typically about $\sqrt n$ from the start. The total keeps wandering, and the average, which is the position divided by $n$, homes in on $0$.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Luck doesn't even out.</b> After a run of heads, the next flips are still fair. The fraction of heads drifts back to $\tfrac12$ because the early surplus gets diluted by more flips, not cancelled by extra tails.</li>
          <li><b>Standard error is not standard deviation.</b> $\sigma$ describes single samples and doesn't shrink. $\sigma/\sqrt n$ describes the average.</li>
          <li><b>Correlated samples don't average out.</b> Asking the same people twice, or measuring with a biased instrument, adds samples without adding information.</li>
          <li><b>Heavy tails.</b> The average of $n$ standard Cauchy samples is again standard Cauchy. Without a finite variance there's no $\sqrt n$ law.</li>
          <li><b>Far tails need more than the central limit theorem.</b> The normal approximation can be badly off for events many standard errors out. Use Chernoff or Hoeffding there.</li>
          <li><b>Sample variance divides by $n - 1$.</b> The data sit closer to their own average than to the true mean, so $\frac1n\sum(X_i - \bar X)^2$ underestimates $\sigma^2$.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Watch the averages settle",
      caption: T`Each run averages $n$ samples, and the histogram shows $2{,}000$ runs. The curve is the normal distribution the central limit theorem predicts, with standard deviation $\sigma/\sqrt n$. Multiply $n$ by $4$ and the histogram gets half as wide. For the Cauchy distribution nothing happens, because it has no variance to divide.`,
      mount(el) {
        const r = makeRng();
        let key = "die", n = 16;
        controls(el, [
          { id: "d", type: "select", label: "samples from", options: Object.entries(DISTS).map(([k, v]) => [k, v.label]), value: key },
          { id: "n", type: "range", label: "n", min: 1, max: 1000, log: true, int: true, value: n, fmt: (v) => String(Math.round(v)) },
          { id: "again", type: "button", label: "Resample", onClick: () => draw() },
        ], (v) => { key = v.d; n = Math.round(v.n); draw(); });
        const ch = chart(div(el, ""), { height: 240, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "pred", label: "Predicted σ/√n" }, { id: "obs", label: "Spread of the averages" }, { id: "within", label: "Within 2σ/√n of the mean" }, { id: "iqr", label: "Middle half spans" }]);
        function draw() {
          const D = DISTS[key], reps = 2000, avgs = new Float64Array(reps);
          for (let k = 0; k < reps; k++) { let s = 0; for (let i = 0; i < n; i++) s += D.draw(r); avgs[k] = s / n; }
          const se = D.sd ? D.sd / Math.sqrt(n) : null;
          let lo = se ? D.mu - 4 * se : -8, w = ((se ? D.mu + 4 * se : 8) - lo) / 40;
          // Averages of integer samples land on multiples of 1/n, so line the bins up with them.
          if (D.lattice) { const step = 1 / n; w = Math.max(1, Math.round(w / step)) * step; lo = Math.floor(lo / step) * step - step / 2; }
          const bins = Math.ceil((se ? D.mu + 4 * se - lo : 16) / w), hi = lo + bins * w;
          const counts = new Array(bins).fill(0);
          let inside = 0;
          for (const a of avgs) { const b = Math.floor((a - lo) / w); if (b >= 0 && b < bins) counts[b]++; if (se && Math.abs(a - D.mu) <= 2 * se) inside++; }
          const dens = counts.map((c, i) => [lo + (i + 0.5) * w, c / (reps * w)]);
          const curve = se ? Array.from({ length: 121 }, (_, i) => { const x = lo + ((hi - lo) * i) / 120; return [x, normalPdf((x - D.mu) / se) / se]; }) : [];
          const top = Math.max(...dens.map((d) => d[1]), ...curve.map((d) => d[1]));
          ch.update({
            x: { min: lo, max: hi, label: `average of n = ${n} samples` },
            y: { min: 0, max: top * 1.15 },
            series: [
              { label: "averages", color: "var(--s1)", type: "bars", step: w, data: dens },
              ...(se ? [{ label: "normal, sd σ/√n", color: "var(--s2)", width: 2.2, data: curve }] : []),
            ],
          });
          const m = avgs.reduce((s, a) => s + a, 0) / reps;
          const sd = Math.sqrt(avgs.reduce((s, a) => s + (a - m) ** 2, 0) / reps);
          const sorted = Array.from(avgs).sort((a, b) => a - b);
          st.update({
            pred: se ? fmt(se, 3) : "no σ",
            obs: D.sd ? fmt(sd, 3) : "unbounded",
            within: se ? `${fmt((100 * inside) / reps, 3)}%` : "–",
            iqr: fmt(sorted[Math.floor(0.75 * reps)] - sorted[Math.floor(0.25 * reps)], 3),
          });
        }
        draw();
      },
    },
    thumbs: [
      T`Error shrinks like $1/\sqrt n$. Ten times the accuracy costs a hundred times the samples.`,
      T`A sum of $n$ independent pieces fluctuates by about $\sigma\sqrt n$. Divide by $n$ for the average, by $\sqrt n$ for the standardized version.`,
      T`About $95\%$ of averages fall within $2\sigma/\sqrt n$ of the mean. For a yes or no poll, that's roughly $\pm 1/\sqrt n$.`,
      T`Before trusting $\sigma/\sqrt n$, ask whether the samples are really independent and whether the variance is finite.`,
    ],
    uses: [
      T`<b>Monte Carlo.</b> Estimating an expectation by simulation has error $\sigma/\sqrt n$, which is why variance reduction matters so much.`,
      T`<b>Randomized algorithms.</b> Averaging independent estimates is the first step of every sketch, followed by a median to control failures.`,
      T`<b>Statistics.</b> Confidence intervals, A/B tests and margins of error are all multiples of the standard error.`,
      T`<b>Stochastic gradient descent.</b> A minibatch of size $b$ cuts gradient noise by $\sqrt b$, which sets how learning rates and batch sizes trade off.`,
    ],
    refs: [
      { title: "Introduction to Probability", by: "Joseph Blitzstein and Jessica Hwang", year: 2019, url: "http://probabilitybook.net", note: T`Chapter 10 proves the law of large numbers and the central limit theorem, with simulations and examples.` },
      { title: "All of Statistics", by: "Larry Wasserman", year: 2004, note: T`Chapter 5 covers the kinds of convergence and the limit theorems as they're used in statistics.` },
    ],
  },

  problems: [
    {
      id: "se",
      title: "The standard error",
      level: 1,
      gen: (r) => r.pick([{ s: 10, n: 25 }, { s: 12, n: 36 }, { s: 5, n: 100 }, { s: 20, n: 400 }]),
      prompt: (p) => T`Each measurement has standard deviation $${p.s}$. You average $n = ${p.n}$ independent measurements. What is the standard deviation of the average?`,
      answer: { type: "number", value: (p) => p.s / Math.sqrt(p.n), traps: [{ value: (p) => p.s / p.n, say: T`Variances divide by $n$, so standard deviations divide by $\sqrt n$.` }] },
      hints: [T`$\Var[\bar X] = \sigma^2/n$. Take the square root.`],
      solution: (p) => T`$\frac{${p.s}}{\sqrt{${p.n}}} = \frac{${p.s}}{${Math.sqrt(p.n)}} = ${fmt(p.s / Math.sqrt(p.n), 3)}$. The individual measurements are just as noisy as before, and only their average is more precise.`,
      takeaway: T`Averaging $n$ independent samples divides the standard deviation by $\sqrt n$.`,
      followups: [
        {
          id: "se-halve",
          title: "Twice as precise",
          teaser: "What it costs to halve the error.",
          level: 1,
          prompt: (p) => T`How many measurements would make the standard deviation of the average half as large?`,
          answer: { type: "number", int: true, value: (p) => 4 * p.n, traps: [{ value: (p) => 2 * p.n, say: T`The error scales with $1/\sqrt n$, so doubling $n$ only divides it by $\sqrt2$.` }] },
          hints: [T`You need $\sqrt n$ to double.`],
          solution: (p) => T`$\sqrt n$ has to double, so $n$ goes from $${p.n}$ to $${4 * p.n}$. Every halving of the error costs four times the work.`,
          takeaway: "Halving the error takes 4 times as many samples.",
        },
        {
          id: "se-combine",
          title: "A better instrument",
          teaser: "Combining two averages of different quality.",
          level: 2,
          prompt: (p) => T`You also take $12$ measurements of the same quantity with a better instrument, whose standard deviation is $${(2 * p.s) / Math.sqrt(p.n)}$. Combining all $${p.n + 12}$ measurements in the best possible weighted average, what is the standard deviation of the result?`,
          answer: {
            type: "number", value: (p) => p.s / Math.sqrt(p.n) / 2,
            traps: [{ value: (p) => Math.sqrt(p.n * p.s * p.s + 12 * (4 * p.s * p.s) / p.n) / (p.n + 12), say: "That's the plain average of all of them, which gives the noisy measurements too much say." }],
          },
          hints: [
            (p) => T`The $12$ new measurements average to an estimate with variance $${fmt((4 * p.s * p.s) / p.n, 3)}/12$. Compare that with the variance $${fmt((p.s * p.s) / p.n, 3)}$ of the first average.`,
            T`The best way to combine two independent unbiased estimates weights each by $1/\text{variance}$, and then the precisions $1/\text{variance}$ add.`,
          ],
          solution: (p) => {
            const v = (p.s * p.s) / p.n;
            return T`The first average has variance $${fmt(v, 3)}$, and the new one has variance $${fmt(4 * v, 3)}/12 = ${fmt(v / 3, 3)}$, a third as much. Weighting each by its precision gives total precision $\tfrac{1}{${fmt(v, 3)}} + \tfrac{3}{${fmt(v, 3)}} = \tfrac{4}{${fmt(v, 3)}}$, so the variance is $${fmt(v / 4, 3)}$ and the standard deviation is $${fmt(Math.sqrt(v) / 2, 3)}$, half the old standard error. The new estimate gets three quarters of the weight. Averaging all $${p.n + 12}$ measurements equally would do worse, because each noisy measurement would count as much as a good one.`;
          },
          takeaway: T`Independent estimates combine best with weights proportional to $1/\text{variance}$, and their precisions add.`,
        },
      ],
    },

    {
      id: "poll",
      title: "A margin of error",
      level: 1,
      gen: (r) => ({ n: r.pick([400, 1600, 2500, 10000]) }),
      prompt: (p) => T`A poll asks $${comma(p.n)}$ random people a yes or no question, and about half say yes. What is the $95\%$ margin of error for the fraction saying yes? Give a fraction like $0.05$, or a percentage like 5%.`,
      answer: { type: "number", approx: true, value: (p) => 0.98 / Math.sqrt(p.n), traps: [{ value: (p) => 0.49 / Math.sqrt(p.n), say: "That's one standard error. The 95% margin is about two." }] },
      hints: [T`Each answer is $0$ or $1$, with standard deviation $\sqrt{p(1 - p)} \approx \sqrt{\tfrac12\cdot\tfrac12} = \tfrac12$.`, (p) => T`The standard error is $\frac{0.5}{\sqrt{${comma(p.n)}}} = ${fmtTex(0.5 / Math.sqrt(p.n), 3)}$. Multiply by about $2$.`],
      solution: (p) => T`The standard error is $\frac{0.5}{${Math.sqrt(p.n)}} = ${fmt(0.5 / Math.sqrt(p.n), 3)}$, and $1.96$ of them is about $${fmt(0.98 / Math.sqrt(p.n), 3)}$, so roughly $\pm${fmt(100 / Math.sqrt(p.n), 3)}$ percentage points. A handy rule is that the margin is about $1/\sqrt n$.`,
      takeaway: T`A 50/50 poll of $n$ people has a 95% margin of about $1/\sqrt n$.`,
      followups: [
        {
          id: "poll-size",
          title: "One point either way",
          teaser: T`How big a poll for $\pm1\%$?`,
          level: 1,
          prompt: () => T`How many people would bring the $95\%$ margin of error down to $1$ percentage point?`,
          answer: { type: "number", approx: true, tol: 0.05, value: () => 9604 },
          hints: [T`Solve $1/\sqrt n = 0.01$.`],
          solution: () => T`$1/\sqrt n = 0.01$ gives $n = 10{,}000$, or $9{,}604$ using $1.96$ instead of $2$. That's why national polls with $\pm1$ point accuracy are rare and expensive.`,
          takeaway: T`A margin of $\eps$ needs about $1/\eps^2$ people.`,
        },
      ],
    },

    {
      id: "walk",
      title: "How far does a random walk go?",
      level: 1,
      gen: (r) => ({ n: r.pick([100, 10000, 1000000]) }),
      prompt: (p) => T`Flip a fair coin $${comma(p.n)}$ times, stepping $+1$ for heads and $-1$ for tails. What is the standard deviation of your final position?`,
      answer: { type: "number", value: (p) => Math.sqrt(p.n), traps: [{ value: (p) => p.n / 2, say: "That's the expected number of heads. The question is about the position." }] },
      hints: [T`Each step has mean $0$ and variance $1$, and the steps are independent.`],
      solution: (p) => T`The variances add to $${comma(p.n)}$, so the standard deviation is $\sqrt{${comma(p.n)}} = ${comma(Math.sqrt(p.n))}$. After $${comma(p.n)}$ steps, the walker is typically only about $${comma(Math.sqrt(p.n))}$ from the start.`,
      takeaway: T`A sum of $n$ independent $\pm1$ steps is typically about $\sqrt n$ from $0$.`,
      followups: [
        {
          id: "walk-frac",
          title: "The fraction of heads",
          teaser: T`Same flips, now as a fraction.`,
          level: 1,
          prompt: () => T`What is the standard deviation of the fraction of flips that came up heads?`,
          answer: { type: "number", value: (p) => 0.5 / Math.sqrt(p.n), traps: [{ value: (p) => 1 / Math.sqrt(p.n), say: T`A flip recorded as $0$ or $1$ has standard deviation $\sqrt{\tfrac12\cdot\tfrac12} = \tfrac12$, not $1$.` }] },
          hints: [T`Each flip is $0$ or $1$, with standard deviation $\sqrt{p(1 - p)} = \sqrt{\tfrac12\cdot\tfrac12} = \tfrac12$.`],
          solution: (p) => T`$\frac{0.5}{\sqrt{${comma(p.n)}}} = ${fmtTex(0.5 / Math.sqrt(p.n), 3)}$. The number of excess heads grows like $\sqrt n$, but the fraction of heads closes in on $\tfrac12$.`,
          takeaway: T`Counts drift like $\sqrt n$ while proportions settle like $1/\sqrt n$.`,
        },
      ],
    },

    {
      id: "gambler",
      title: "Does luck even out?",
      level: 1,
      gen: (r) => ({ d: r.pick([10, 20, 50]) }),
      prompt: (p) => T`A fair coin has come up heads $${p.d}$ more times than tails so far. You flip it $10{,}000$ more times. What is the expected number of heads minus tails at the end?`,
      answer: { type: "number", value: (p) => p.d, traps: [{ value: () => 0, say: "That's the gambler's fallacy. Future flips are still fair, so nothing pushes the count back." }] },
      hints: [T`Each future flip adds $+1$ or $-1$ to heads minus tails, with mean $0$.`],
      solution: (p) => T`The new flips add up $10{,}000$ terms with mean $0$, so the expected difference stays $${p.d}$. The coin doesn't remember the surplus and nothing corrects it. The law of large numbers still holds, because $${p.d}$ extra heads become a vanishing fraction of all the flips. Averages converge by dilution, not by compensation.`,
      takeaway: "The law of large numbers works by dilution. A past surplus is never paid back, only outnumbered.",
      followups: [
        {
          id: "gambler-spread",
          title: "How big are the new swings?",
          teaser: "Compare the surplus with the noise to come.",
          level: 1,
          prompt: () => T`What is the standard deviation of the change in heads minus tails over those $10{,}000$ flips?`,
          answer: { type: "number", value: () => 100, traps: [{ value: () => 5000, say: T`That's the expected number of heads. Each flip adds $\pm1$, so the variances add up to $10{,}000$.` }] },
          hints: [T`Each flip adds $\pm1$, with variance $1$, and the flips are independent.`],
          solution: (p) => T`The variances add to $10{,}000$, so the standard deviation is $\sqrt{10{,}000} = 100$. The current surplus of $${p.d}$ is small next to the swings still to come, and those swings are themselves tiny compared with the $10{,}000$ flips, which is why the fraction of heads settles at $\tfrac12$.`,
          takeaway: T`Counts wander by $\sqrt n$ while the fraction settles, so old surpluses get swamped.`,
        },
      ],
    },

    {
      id: "corrfloor",
      title: "When samples are correlated",
      level: 2,
      gen: (r) => ({ rho: r.pick([0.01, 0.04, 0.09, 0.25]) }),
      prompt: (p) => T`You average $n$ measurements, each with standard deviation $1$, but every pair has correlation $\rho = ${p.rho}$, say from a shared calibration error. What does the standard deviation of the average approach as $n \to \infty$?`,
      answer: { type: "number", value: (p) => Math.sqrt(p.rho), traps: [{ value: () => 0, say: "Correlated errors don't cancel. The variance has a floor." }, { value: (p) => p.rho, say: "That's the limiting variance. Take the square root." }] },
      hints: [
        T`$\Var\big[\sum_i X_i\big]$ is the sum of all the variances and all the covariances $\Cov[X_i, X_j]$ with $i \ne j$.`,
        T`There are $n$ variances equal to $1$ and $n(n - 1)$ ordered pairs with covariance $\rho$. Divide by $n^2$ for the average.`,
      ],
      solution: (p) => T`$\Var\big[\sum_i X_i\big] = n + n(n - 1)\rho$, so $\Var[\bar X] = \frac{1}{n}\big(1 + (n - 1)\rho\big)$. The first part dies away, but $\frac{n - 1}{n}\rho \to \rho = ${p.rho}$. So the standard deviation tends to $\sqrt{${p.rho}} = ${fmt(Math.sqrt(p.rho), 3)}$. No amount of averaging gets below it, because the shared part of the error is in every measurement.`,
      takeaway: T`Correlation $\rho$ puts a floor of $\sigma\sqrt\rho$ under the error of an average.`,
      followups: [
        {
          id: "corrfloor-neff",
          title: "Effective sample size",
          teaser: "How many independent samples is that worth?",
          level: 2,
          prompt: () => T`For very large $n$, how many independent measurements would give the same precision?`,
          answer: { type: "number", approx: true, value: (p) => 1 / p.rho },
          hints: [T`Independent samples give variance $1/n_{\text{eff}}$. Set that equal to $\rho$.`],
          solution: (p) => T`$1/n_{\text{eff}} = ${p.rho}$ gives $n_{\text{eff}} = ${fmt(1 / p.rho, 3)}$. However many correlated measurements you take, they are worth at most about $${fmt(1 / p.rho, 3)}$ independent ones.`,
          takeaway: T`With pairwise correlation $\rho$, an average is worth at most about $1/\rho$ independent samples.`,
        },
      ],
    },

    {
      id: "cauchy",
      title: "When averaging doesn't help",
      level: 2,
      prompt: () => T`You average $n$ independent samples from the standard Cauchy distribution, which has density $\frac{1}{\pi(1 + x^2)}$ and no finite mean. How does the spread of the average change as $n$ grows?`,
      answer: {
        type: "choice",
        options: () => ["It stays exactly the same", T`It shrinks like $1/\sqrt n$`, T`It shrinks like $1/n$`, T`It grows like $\sqrt n$`],
        correct: () => 0,
        why: [null, "That needs a finite variance, and the Cauchy distribution doesn't have one.", "Not even close. A single huge sample keeps dominating.", T`The extreme samples are offset by dividing by $n$, exactly.`],
      },
      hints: [T`The average of $n$ independent standard Cauchy samples has exactly the same distribution as a single one. Try the playground.`],
      solution: () => T`It stays exactly the same. The average of $n$ standard Cauchy samples is again standard Cauchy, for every $n$. The tails are so heavy that the largest of the $n$ samples is about $n$ in size, and dividing by $n$ just cancels it. The $\sqrt n$ law needs a finite variance, and the law of large numbers needs a finite mean.`,
      takeaway: T`No finite variance, no $\sqrt n$ law. Heavy tails can make averaging useless.`,
    },

    {
      id: "sampvar",
      title: T`Why divide by $n - 1$?`,
      level: 2,
      gen: (r) => r.pick([{ n: 5, v: 4 }, { n: 10, v: 1 }, { n: 3, v: 9 }]),
      prompt: (p) => T`$X_1, \dots, X_{${p.n}}$ are independent with variance $\sigma^2 = ${p.v}$, and $\bar X$ is their average. What is $\E\big[\sum_i (X_i - \bar X)^2\big]$?`,
      answer: { type: "number", value: (p) => (p.n - 1) * p.v, traps: [{ value: (p) => p.n * p.v, say: T`That would be right with $\mu$ in place of $\bar X$. The average sits closer to the data than $\mu$ does.` }] },
      hints: [T`$\sum_i(X_i - \mu)^2 = \sum_i(X_i - \bar X)^2 + n(\bar X - \mu)^2$.`, (p) => T`Take expectations. The left side is $${p.n}\sigma^2$ and $\E\big[n(\bar X - \mu)^2\big] = n\cdot\frac{\sigma^2}{n} = \sigma^2$.`],
      solution: (p) => T`From the identity in the hint, $\E\big[\sum(X_i - \bar X)^2\big] = n\sigma^2 - \sigma^2 = (n - 1)\sigma^2 = ${p.n - 1}\cdot${p.v} = ${(p.n - 1) * p.v}$. That's why the unbiased sample variance divides by $n - 1$.`,
      check: (p, r) => {
        let tot = 0;
        const M = 40000, sd = Math.sqrt(p.v);
        for (let t = 0; t < M; t++) { const xs = Array.from({ length: p.n }, () => sd * r.normal()); const m = xs.reduce((a, b) => a + b, 0) / p.n; tot += xs.reduce((a, x) => a + (x - m) ** 2, 0); }
        return { value: tot / M };
      },
      takeaway: T`Deviations from the sample mean add up to $(n - 1)\sigma^2$ on average, one $\sigma^2$ short.`,
    },
    {
      id: "abtest",
      title: "Sizing an A/B test",
      level: 2,
      prompt: () => T`An A/B test compares a web page with a variant, and both convert about $10\%$ of visitors. Each version is shown to its own $n$ users, independently, and you want the standard error of the difference between the two conversion rates to be at most half a percentage point, $0.005$. How large must $n$ be?`,
      answer: {
        type: "number", approx: true,
        value: () => 7200,
        traps: [{ value: () => 3600, say: "That's the sample size for one rate. The difference of two independent averages has twice the variance." }],
      },
      hints: [
        T`Each user converts or not, a Bernoulli with $p \approx 0.1$, so one version's rate has variance $\frac{p(1 - p)}{n}$.`,
        T`The difference of two independent averages has variance $\frac{2p(1 - p)}{n}$, and you need its square root to be at most $0.005$.`,
      ],
      solution: () => T`$n \ge \frac{2\cdot0.1\cdot0.9}{0.005^2} = \frac{0.18}{0.000025} = 7{,}200$ per version. That is what it takes to detect a one-point lift at two standard errors. Halving the lift you want to detect quadruples $n$, which is why most A/B tests are underpowered.`,
      takeaway: "A difference of two averages has twice the variance of one.",
      check: () => ({ value: (2 * 0.1 * 0.9) / 0.005 ** 2, tol: 1e-9 }),
    },
    {
      id: "median",
      title: "The median against the mean",
      level: 2,
      prompt: () => T`For normally distributed data, both the sample mean and the sample median estimate the centre. For large $n$, how many times as many samples does the median need to be as precise as the mean?`,
      answer: {
        type: "number",
        value: () => Math.PI / 2,
        traps: [{ value: () => 1, say: "For normal data the median is noticeably less efficient than the mean." }, { value: () => Math.sqrt(Math.PI / 2), say: "That's the ratio of standard deviations. Sample sizes scale with variances." }],
      },
      hints: [
        T`For large $n$ the sample median has variance about $\frac{1}{4nf(m)^2}$, where $f(m)$ is the density at the median.`,
        T`For $N(0, \sigma^2)$, $f(0) = \frac{1}{\sigma\sqrt{2\pi}}$, so the median's variance is $\frac{\pi\sigma^2}{2n}$.`,
      ],
      solution: () => T`The median's variance is $\frac{\pi}{2}\cdot\frac{\sigma^2}{n}$, so it needs $\frac\pi2 \approx 1.57$ times as many samples. The trade can still be worth it. For heavy-tailed data such as the Cauchy distribution the mean doesn't converge at all, while the median keeps its $\frac1{\sqrt n}$ rate, which is why robust statistics prefer medians.`,
      takeaway: T`For normal data the median needs $\frac\pi2$ times as many samples as the mean.`,
      check: (p, r) => {
        const n = 201, m = 20000;
        let vm = 0, vd = 0;
        const xs = new Array(n);
        for (let t = 0; t < m; t++) {
          let s = 0;
          for (let i = 0; i < n; i++) { xs[i] = r.normal(); s += xs[i]; }
          xs.sort((a, b) => a - b);
          vm += (s / n) ** 2; vd += xs[(n - 1) / 2] ** 2;
        }
        return { value: vd / vm, tol: 0.06 };
      },
    },
    {
      id: "meanabs",
      title: "How far does the walk end up, on average?",
      level: 3,
      prompt: () => T`Flip a fair coin $10^6$ times, stepping $+1$ for heads and $-1$ for tails. What is the expected distance $\E\big[|S_n|\big]$ of the final position from $0$?`,
      answer: {
        type: "number", approx: true,
        value: () => Math.sqrt((2 * 1e6) / Math.PI),
        traps: [{ value: () => 1000, say: T`That's the standard deviation $\sqrt{\E[S_n^2]}$. The mean absolute value is smaller.` }],
      },
      hints: [T`By the central limit theorem, $S_n$ is approximately $N(0, n)$.`, T`For $Z \sim N(0, 1)$, $\E\big[|Z|\big] = 2\int_0^\infty \frac{z}{\sqrt{2\pi}}e^{-z^2/2}\,dz = \sqrt{2/\pi}$.`],
      solution: () => T`$\E\big[|S_n|\big] \approx \sqrt n\cdot\sqrt{2/\pi} = \sqrt{2\cdot10^6/\pi} \approx 798$, about $80\%$ of the standard deviation $1000$. Exactly, $\E\big[|S_{2m}|\big] = 2m\binom{2m}{m}4^{-m}$, which matches to three digits. Mean absolute deviation and standard deviation differ by the fixed factor $\sqrt{2/\pi}$ for anything close to normal.`,
      takeaway: T`For a normal, the mean absolute deviation is $\sqrt{2/\pi} \approx 0.8$ times the standard deviation.`,
      check: () => { const m = 500000; let lc = 0; for (let k = 1; k <= m; k++) lc += Math.log((m + k) / (4 * k)); return { value: 2 * m * Math.exp(lc), tol: 0.01 }; },
    },
  ],
};
