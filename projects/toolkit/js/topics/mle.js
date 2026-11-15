import { choose, logChoose, rng as makeRng } from "../num.js?v=4e31681f51bf";
import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { curves, pairedBars } from "../viz/pics.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const mean = (xs) => sum(xs) / xs.length;
const mleVar = (xs) => { const m = mean(xs); return sum(xs.map((x) => (x - m) ** 2)) / xs.length; };

function coinLogLik(k, n, p) {
  if (p <= 0) return k === 0 ? 0 : -Infinity;
  if (p >= 1) return k === n ? 0 : -Infinity;
  return k * Math.log(p) + (n - k) * Math.log1p(-p);
}

// data sets with a whole-number mean and a whole-number standard deviation
const NORMAL_DATA = [[4, 6, 7, 8, 10], [4, 8, 10, 12, 16], [1, 7, 7, 9], [3, 5, 5, 11], [2, 4, 4, 4, 5, 5, 7, 9]];
// email counts with a whole-number mean
const EMAIL_DATA = [[2, 0, 3, 1, 4], [3, 1, 4, 2, 5], [1, 0, 2, 1, 1], [2, 2, 0, 4, 2], [4, 2, 3, 3, 3]];

export default {
  id: "mle",
  name: "Maximum likelihood",
  short: "MLE",
  area: "stat",
  blurb: "Pick the parameter that makes the data most probable. Why that usually works, and the classic cases where it's biased.",
  seeAlso: ["bayes", "chernoff", "info"],
  learn: {
    intro: T`Given data $x_1, \dots, x_n$ from a model $p_\theta$, the **likelihood** $L(\theta) = \prod_i p_\theta(x_i)$ is the probability of the data as a function of the parameter. For example, if a coin with heads probability $\theta$ gives $7$ heads in $10$ flips, then $L(\theta) = \theta^7(1 - \theta)^3$. The **maximum likelihood estimator** is $\hat\theta = \argmax_\theta L(\theta)$, usually found by maximizing the log-likelihood $\ell(\theta) = \sum_i \log p_\theta(x_i)$. For the coin, $\ell(\theta) = 7\ln\theta + 3\ln(1 - \theta)$ is largest at $\hat\theta = 0.7$, the fraction of heads.

    The MLE is the default estimator for good reasons. It is consistent, meaning it converges to the true parameter as $n$ grows. It is asymptotically normal, and asymptotically as accurate as possible (it attains the Cramér–Rao bound). It is also **invariant**, meaning the MLE of $g(\theta)$ is $g(\hat\theta)$. But "asymptotically" is doing work there. In small samples the MLE can be noticeably biased (the sample variance, or the German tank problem of estimating how many tanks there are from the serial numbers seen), and when the likelihood has no interior maximum the calculus recipe fails.`,
    facts: [
      { name: "Definition", tex: T`$$\hat\theta = \argmax_\theta \sum_{i=1}^n \log p_\theta(x_i)$$`, when: "Usually you set the derivative (the score) to zero, then check the boundary." },
      { name: "Standard MLEs", tex: T`$$\Ber \to \hat p = \tfrac kn \quad \Poi \to \hat\lambda = \bar x \quad \Expo \to \hat\lambda = \tfrac{1}{\bar x} \quad N(\mu,\sigma^2) \to \hat\mu = \bar x,\ \hat\sigma^2 = \tfrac1n\textstyle\sum(x_i - \bar x)^2 \quad \Unif[0,\theta] \to \hat\theta = \max_i x_i$$`, when: T`The last two are biased, with $\E[\hat\sigma^2] = \frac{n-1}{n}\sigma^2$ and $\E[\max_i x_i] = \frac{n}{n+1}\theta$.` },
      { name: "Fisher information", tex: T`$$I(\theta) = \E\Big[\big(\tfrac{\partial}{\partial\theta}\log p_\theta(X)\big)^2\Big] = -\E\Big[\tfrac{\partial^2}{\partial\theta^2}\log p_\theta(X)\Big]$$`, when: T`For a Bernoulli, $I(p) = \frac{1}{p(1-p)}$. Information adds over independent samples.` },
      { name: "Asymptotics and Cramér–Rao", tex: T`$$\sqrt n(\hat\theta - \theta) \to N\big(0, I(\theta)^{-1}\big), \qquad \Var[\tilde\theta] \ge \frac{1}{nI(\theta)} \text{ for unbiased } \tilde\theta$$`, when: T`Here $\tilde\theta$ is any unbiased estimator, one whose average is the true $\theta$. So the MLE's standard error is about $1/\sqrt{nI(\hat\theta)}$, which for a coin is $\sqrt{\hat p(1-\hat p)/n}$.` },
    ],
    sections: [
      {
        title: "Worked example, an exponential rate",
        body: T`You time five waits for a bus, $2, 1, 4, 3, 5$ minutes, and model them as $\Expo(\lambda)$.

        <ol>
          <li><b>Write the log-likelihood.</b> Each wait has density $\lambda e^{-\lambda x}$, so $\ell(\lambda) = 5\ln\lambda - \lambda\sum_i x_i = 5\ln\lambda - 15\lambda$.</li>
          <li><b>Set the derivative to zero.</b> $5/\lambda - 15 = 0$ gives $\hat\lambda = 1/3$ per minute, one over the mean wait.</li>
          <li><b>Check it's a maximum.</b> $\ell''(\lambda) = -5/\lambda^2 < 0$, and $\ell \to -\infty$ at both ends.</li>
          <li><b>Get a standard error from the curvature.</b> $-\ell''(\hat\lambda) = 5\cdot 9 = 45$, so $\text{SE} \approx 1/\sqrt{45} \approx 0.15$.</li>
        </ol>

        So the rate is about $0.33 \pm 0.15$ per minute. Five observations don't pin it down well. By invariance, the MLE of the mean wait $1/\lambda$ is $1/\hat\lambda = 3$ minutes, and the MLE of $\Pr[\text{wait} > 5] = e^{-5\lambda}$ is $e^{-5/3} \approx 0.19$.`,
      },
      {
        title: T`What likelihood is, and what it isn't`,
        body: T`Take a coin with unknown bias $\theta$, and suppose you flip it $10$ times and see $7$ heads. The likelihood is $L(\theta) = \theta^7(1 - \theta)^3$, the probability of this data under each candidate $\theta$. It's a function of $\theta$, with the data held fixed.

        It isn't a probability distribution over $\theta$. It needn't integrate to $1$, and $L(0.7)$ isn't the chance that $\theta = 0.7$. Getting that kind of probability takes a prior, which is what Bayesian inference adds. Likelihood only compares candidates. Here $L(0.7) \approx 0.0022$ and $L(0.5) \approx 0.00098$, so the data are about $2.3$ times more likely if $\theta = 0.7$ than if the coin is fair.

        Logs make the maximization easy, because a product over independent observations turns into a sum, and the maximizer stays the same. Here $\ell(\theta) = 7\ln\theta + 3\ln(1 - \theta)$, and $\ell'(\theta) = \frac7\theta - \frac3{1 - \theta} = 0$ gives $\hat\theta = 0.7$, the fraction of heads, just as you'd expect.`,
      },
      {
        title: "Curvature is information",
        body: T`Near its peak the log-likelihood is roughly a parabola, $\ell(\theta) \approx \ell(\hat\theta) - \frac12 nI(\hat\theta)(\theta - \hat\theta)^2$. A sharply peaked likelihood (large $nI$) pins $\theta$ down, and a flat one doesn't. The standard error $1/\sqrt{nI}$ is the width of that parabola, and the likelihood-ratio interval $\{\theta : \ell(\hat\theta) - \ell(\theta) \le 1.92\}$ is an approximate $95\%$ confidence interval, where $1.92 = 1.96^2/2$.`,
      },
      {
        title: "Where the standard error comes from",
        body: T`The derivative of the log-likelihood of one observation is the **score** $s(x) = \partial_\theta\log p_\theta(x)$. It has mean $0$ at the true $\theta$, since $\E[s] = \int\partial_\theta p_\theta = \partial_\theta\int p_\theta = 0$. Its variance is the **Fisher information** $I(\theta)$, which also equals $-\E[\partial_\theta^2\log p_\theta]$.

        At the MLE the total score is zero. Expanding around the truth gives $0 \approx \sum_is(x_i) - nI(\theta)(\hat\theta - \theta)$, so $\hat\theta - \theta \approx \frac1{nI}\sum_is(x_i)$. That's a sum of independent mean-zero terms, so by the central limit theorem it's approximately normal with variance $\frac1{nI}$.

        For a coin, $\log p_\theta(x) = x\ln\theta + (1 - x)\ln(1 - \theta)$ and $I(\theta) = \frac1{\theta(1 - \theta)}$. So the standard error is $\sqrt{\theta(1 - \theta)/n}$, exactly what the variance of the sample mean gives directly.`,
      },
      {
        title: "When the recipe misleads",
        body: T`<ul>
          <li><b>A maximum on the boundary.</b> For $\Unif[0,\theta]$, $L(\theta) = \theta^{-n}$ for $\theta \ge \max_i x_i$ and $0$ below. It is decreasing wherever it is positive, so the maximum is at the boundary $\hat\theta = \max_i x_i$, where the derivative is not zero. The usual asymptotics don't apply either, since the error is of order $1/n$ rather than $1/\sqrt n$.</li>
          <li><b>Zero counts.</b> Ten tails in ten flips gives $\hat p = 0$, which claims heads is impossible. With little data the MLE overfits, and a prior (see Bayesian inference) pulls it back.</li>
          <li><b>Small-sample bias.</b> The MLE of a normal variance divides by $n$ and is too small on average by a factor $\frac{n-1}{n}$.</li>
          <li><b>Invariance is not unbiasedness.</b> The MLE commutes with reparametrization. Unbiased estimators don't, so the square root of an unbiased variance estimate is a biased estimate of $\sigma$.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Look at the likelihood",
      caption: T`In <b>Coin flips</b>, the likelihood of $p$ after $k$ heads in $n$ flips is scaled to peak at $1$ and shown with its Gaussian approximation from the curvature at $\hat p$ and the $95\%$ likelihood-ratio interval. More data gives a narrower peak. In <b>Serial numbers</b>, the likelihood of the largest serial number $N$ given $k$ observed serials with maximum $m$ is zero below $m$ and then decreases like $N^{-k}$, so the MLE sits at the edge.`,
      mount(el) {
        let mode = "coin";
        const top = div(el, ""), host = div(el, "");
        controls(top, [{ id: "mode", type: "seg", options: [["coin", "Coin flips"], ["tank", "Serial numbers"]], value: mode }], (v) => { mode = v.mode; build(); });
        function build() {
          host.innerHTML = "";
          if (mode === "coin") coin(host); else tank(host);
        }
        function coin(h) {
          let n = 20, k = 14;
          const ui = controls(h, [
            { id: "n", type: "range", label: "flips n", min: 1, max: 1000, log: true, int: true, value: n, fmt: (v) => fmt(v) },
            { id: "f", type: "range", label: "heads fraction", min: 0, max: 1, step: 0.01, value: k / n, fmt: () => `${k} heads` },
          ], (v) => { n = v.n; k = Math.round(v.f * n); draw(); });
          const c = chart(h, { height: 240, x: { min: 0, max: 1 }, y: { min: 0, max: 1.1 }, series: [] });
          const st = stats(h, [{ id: "mle", label: "MLE p̂" }, { id: "se", label: "Standard error" }, { id: "lr", label: "95% likelihood interval" }]);
          function draw() {
            ui.set("f", k / n);
            const ph = k / n, top2 = coinLogLik(k, n, ph);
            const like = [], gauss = [];
            const se = Math.sqrt(Math.max(ph * (1 - ph), 1e-9) / n);
            let lo = 1, hi = 0;
            for (let i = 0; i <= 400; i++) {
              const p = i / 400;
              const l = Math.exp(coinLogLik(k, n, p) - top2);
              like.push([p, l]);
              gauss.push([p, Math.exp(-((p - ph) ** 2) / (2 * se * se))]);
              if (coinLogLik(k, n, p) >= top2 - 1.92) { lo = Math.min(lo, p); hi = Math.max(hi, p); }
            }
            c.update({
              x: { min: 0, max: 1, label: "p", name: "p" },
              y: { min: 0, max: 1.1, label: "L(p) / L(p̂)" },
              series: [
                { label: "likelihood", color: "var(--s1)", type: "area", data: like },
                { label: "Gaussian approx.", color: "var(--s2)", dash: "5 4", data: gauss },
              ],
              marks: [{ type: "band", x0: lo, x1: hi, color: "var(--s1)", opacity: 0.08 }, { type: "vline", x: ph, label: `p̂ = ${fmt(ph, 3)}`, color: "var(--ink-2)", width: 1 }],
            });
            st.update({ mle: fmt(ph, 3), se: fmt(se, 3), lr: `[${fmt(lo, 3)}, ${fmt(hi, 3)}]` });
          }
          draw();
        }
        function tank(h) {
          const r = makeRng();
          let Ntrue = 200, k = 4, sample = [];
          const resample = () => { const s = new Set(); while (s.size < k) s.add(1 + Math.floor(r() * Ntrue)); sample = [...s].sort((a, b) => a - b); };
          resample();
          controls(h, [
            { id: "k", type: "range", label: "observed k", min: 1, max: 20, value: k },
            { id: "go", type: "button", label: "New sample", primary: true, onClick: () => { resample(); draw(); } },
          ], (v) => { k = v.k; resample(); draw(); });
          const c = chart(h, { height: 240, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [] });
          const st = stats(h, [{ id: "s", label: "Observed serials" }, { id: "mle", label: "MLE (= max)" }, { id: "ub", label: "Unbiased m(1+1/k) − 1" }, { id: "t", label: "True N" }]);
          function draw() {
            const m = sample[sample.length - 1];
            const data = [];
            const hiN = Math.max(Ntrue * 1.6, m * 2);
            for (let Nn = 1; Nn <= hiN; Nn++) data.push([Nn, Nn < m ? 0 : Math.exp(k * (Math.log(m) - Math.log(Nn)))]);
            c.update({
              x: { min: 0, max: hiN, label: "N (largest serial number)", name: "N", int: true },
              y: { min: 0, max: 1.1, label: "L(N) / L(m)" },
              series: [{ label: "likelihood", color: "var(--s1)", type: "area", data }],
              marks: [{ type: "vline", x: Ntrue, label: `true N = ${Ntrue}`, color: "var(--s2)" }, { type: "vline", x: m * (1 + 1 / k) - 1, label: "unbiased", color: "var(--ink-3)", dy: 16 }],
            });
            st.update({ s: sample.length > 8 ? `${sample.slice(0, 8).join(", ")}, …` : sample.join(", "), mle: fmt(m), ub: fmt(m * (1 + 1 / k) - 1, 4), t: fmt(Ntrue) });
          }
          draw();
        }
        build();
      },
    },
    thumbs: [
      T`Take logs, differentiate and set to zero. Then check the boundary, and check whether the likelihood is even differentiable.`,
      T`The standard error is about $1/\sqrt{\text{observed information}}$. For proportions it is $\sqrt{\hat p(1-\hat p)/n} \le \frac{1}{2\sqrt n}$.`,
      T`The MLE of a transformed parameter is the transformed MLE, as in $\widehat{\sigma} = \sqrt{\widehat{\sigma^2}}$. Unbiasedness doesn't survive transformations.`,
      T`An MLE that sits on the edge of the parameter space, such as a maximum or a zero count, is a warning sign. Expect bias of order $1/n$.`,
    ],
    uses: [
      T`<b>Learning distributions.</b> The empirical distribution is the MLE over all distributions on a finite set, and its error in total variation after $n$ samples is $\Theta(\sqrt{k/n})$.`,
      T`<b>Cross-entropy training</b> of classifiers and language models is maximum likelihood.`,
      T`<b>Estimating sizes.</b> Capture–recapture and collision counting estimate a hidden set's size from overlaps.`,
      T`<b>Lower bounds.</b> Fisher information and Cramér–Rao give sample-complexity lower bounds for parameter estimation.`,
    ],
    refs: [
      { title: "All of Statistics", by: "Larry Wasserman", year: 2004, note: T`Chapter 9 covers maximum likelihood, Fisher information and the delta method, concisely and with examples.` },
      { title: "Statistical Inference", by: "George Casella and Roger Berger", year: 2002, note: T`Chapters 7 and 10 treat point estimation and its large-sample theory in full.` },
    ],
  },

  problems: [
    {
      id: "capture",
      title: "Counting fish in a lake",
      level: 1,
      gen: (r) => r.pick([[50, 40, 8], [100, 60, 12], [30, 50, 6], [80, 100, 16], [60, 90, 9]].map(([n1, n2, m]) => ({ n1, n2, m }))),
      prompt: (p) => T`You catch, tag and release $${p.n1}$ fish. Later you catch $${p.n2}$ fish and find that $${p.m}$ of them are tagged. Estimate the number of fish in the lake by maximum likelihood, or equivalently here, by matching the tagged fraction.`,
      answer: { type: "number", tol: 0.01, value: (p) => (p.n1 * p.n2) / p.m },
      hints: [
        (p) => T`If the lake has $N$ fish, a fraction $${p.n1}/N$ of them are tagged, so the second catch should be about that fraction tagged.`,
        (p) => T`Solve $\frac{${p.m}}{${p.n2}} = \frac{${p.n1}}{N}$ for $N$.`,
      ],
      solution: (p) => T`Matching $\frac{${p.m}}{${p.n2}} \approx \frac{${p.n1}}{N}$ gives $\hat N = \frac{${p.n1}\cdot ${p.n2}}{${p.m}} = ${N((p.n1 * p.n2) / p.m)}$, the Lincoln–Petersen estimate. The exact hypergeometric likelihood $L(N) = \binom{${p.n1}}{${p.m}}\binom{N - ${p.n1}}{${p.n2 - p.m}}\big/\binom{N}{${p.n2}}$ satisfies $L(N)/L(N-1) \ge 1$ exactly when $N \le n_1n_2/m$, so the MLE is $\lfloor n_1 n_2/m\rfloor$ (tied with one less when that's an integer).`,
      visual: (el, p) => {
        const ll = (N0) => logChoose(N0 - p.n1, p.n2 - p.m) - logChoose(N0, p.n2);
        const lo = p.n1 + p.n2 - p.m, mle = Math.floor((p.n1 * p.n2) / p.m), top = ll(mle);
        curves(el, {
          x: { min: lo, max: mle * 3, int: true, label: "population N" },
          y: { min: 0, max: 1.05, label: "likelihood (scaled to peak at 1)" },
          fns: [{ label: "hypergeometric likelihood", color: "var(--s1)", type: "area", f: (N0) => Math.exp(ll(N0) - top) }],
          marks: [{ type: "vline", x: mle, label: `MLE ≈ ${mle}`, color: "var(--s2)" }],
        });
      },
      takeaway: "Overlap between two random samples reveals the size of the population.",
      followups: [
        {
          id: "collisions",
          title: "Estimating a set's size from collisions",
          teaser: "The same idea, with a single sample and the birthday paradox.",
          level: 2,
          gen: (r) => r.pick([[100, 5], [200, 4], [1000, 10], [50, 1]].map(([k, c]) => ({ k, c }))),
          prompt: (p) => T`You can sample uniformly (with replacement) from an unknown set of size $N$. You draw $${p.k}$ samples and see $${p.c}$ colliding pair${p.c === 1 ? "" : "s"}, meaning pairs of draws that are the same element. Estimate $N$ by matching the expected number of colliding pairs.`,
          answer: { type: "number", approx: true, tol: 0.01, value: (p) => choose(p.k, 2) / p.c },
          hints: [
            T`Each of the $\binom k2$ pairs of draws collides with probability $1/N$.`,
            (p) => T`Set $\binom{${p.k}}{2}/N$ equal to the observed $${p.c}$ and solve for $N$.`,
          ],
          solution: (p) => T`$\E[\text{colliding pairs}] = \binom{${p.k}}{2}/N$, so $\hat N = \binom{${p.k}}{2}/${p.c} = ${N(choose(p.k, 2) / p.c)}$. With $k$ samples you can estimate set sizes up to about $k^2$. This is the birthday paradox run backwards, and it's how you estimate support size, the number of distinct web pages, or a hash's output range with only $\sqrt N$ samples.`,
          takeaway: T`Collision counting estimates $N$ from $O(\sqrt N)$ samples.`,
        },
      ],
    },

    {
      id: "variance",
      title: "The biased variance estimate",
      level: 1,
      gen: (r) => ({ xs: r.pick(NORMAL_DATA) }),
      prompt: (p) => T`You observe $${p.xs.join(", ")}$ from a normal distribution with unknown mean and variance. What is the maximum likelihood estimate of the variance $\sigma^2$?`,
      answer: {
        type: "number", tol: 0.002,
        value: (p) => mleVar(p.xs),
        traps: [{ value: (p) => (mleVar(p.xs) * p.xs.length) / (p.xs.length - 1), say: T`That's the unbiased sample variance with $n - 1$. The MLE divides by $n$.` }],
      },
      hints: [
        T`First find the sample mean $\bar x$, which is the MLE of $\mu$.`,
        T`The MLE of $\sigma^2$ averages the squared deviations from $\bar x$, dividing by $n$ rather than $n - 1$.`,
      ],
      solution: (p) => {
        const m = mean(p.xs);
        const dev = p.xs.map((x) => (x - m) ** 2);
        return T`$\bar x = ${N(m, 4)}$. The squared deviations are $${dev.map((d) => N(d, 4)).join(", ")}$, which sum to $${N(sum(dev), 5)}$. Dividing by $n = ${p.xs.length}$ gives $\hat\sigma^2 = ${N(sum(dev) / p.xs.length, 5)}$.

        To derive it, write $\ell(\mu, \sigma^2) = -\frac n2\log(2\pi\sigma^2) - \frac{1}{2\sigma^2}\sum(x_i - \mu)^2$. Setting $\partial_\mu\ell = 0$ gives $\hat\mu = \bar x$, and then $\partial_{\sigma^2}\ell = 0$ gives $\hat\sigma^2 = \frac1n\sum(x_i - \bar x)^2$.`;
      },
      takeaway: T`The normal MLE of the variance divides by $n$.`,
      followups: [
        {
          id: "variance-bias",
          title: T`Why $n - 1$?`,
          teaser: T`How biased is dividing by $n$?`,
          level: 2,
          prompt: (p) => T`For $n = ${p.xs.length}$ samples, $\E[\hat\sigma^2] = c\,\sigma^2$. What is $c$?`,
          answer: { type: "number", tol: 0.001, value: (p) => (p.xs.length - 1) / p.xs.length },
          hints: [
            T`Expand around the true mean. $\sum_i (x_i - \bar x)^2 = \sum_i (x_i - \mu)^2 - n(\bar x - \mu)^2$.`,
            T`Take expectations, using $\E\big[\sum_i(x_i - \mu)^2\big] = n\sigma^2$ and $\E\big[(\bar x - \mu)^2\big] = \sigma^2/n$.`,
          ],
          solution: (p) => T`$\E\big[\sum(x_i - \bar x)^2\big] = n\sigma^2 - n\cdot\frac{\sigma^2}{n} = (n-1)\sigma^2$, so $\E[\hat\sigma^2] = \frac{n-1}{n}\sigma^2 = ${N((p.xs.length - 1) / p.xs.length, 4)}\,\sigma^2$. The deviations are measured from $\bar x$, which was fitted to these same points and so sits closer to them than the true mean does. One "degree of freedom" is used up estimating the mean.`,
          takeaway: T`$\E[\hat\sigma^2_{\text{MLE}}] = \frac{n-1}{n}\sigma^2$, a bias of order $1/n$.`,
        },
        {
          id: "variance-sd",
          title: "Invariance",
          teaser: "What's the MLE of the standard deviation?",
          level: 1,
          prompt: (p) => T`What is the maximum likelihood estimate of the standard deviation $\sigma$ for the data $${p.xs.join(", ")}$?`,
          answer: { type: "number", tol: 0.002, value: (p) => Math.sqrt(mleVar(p.xs)) },
          hints: [
            T`The MLE of a function of the parameter is that function of the MLE.`,
            T`So take the square root of the variance estimate from before.`,
          ],
          solution: (p) => {
            const v = mleVar(p.xs);
            return T`By invariance, $\hat\sigma = \sqrt{\hat\sigma^2} = \sqrt{${N(v, 5)}} = ${N(Math.sqrt(v), 5)}$, because reparametrizing doesn't move the maximum. Unbiasedness doesn't transform the same way. Even $\sqrt{s^2}$ with the $n-1$ correction underestimates $\sigma$ on average, by Jensen ($\E[\sqrt{Y}] \le \sqrt{\E[Y]}$).`;
          },
          takeaway: "MLEs commute with reparametrization, and unbiased estimators don't.",
        },
      ],
    },

    {
      id: "coin-se",
      title: "How sure are you about the coin?",
      level: 2,
      gen: (r) => r.pick([[100, 80], [400, 200], [2500, 500], [625, 500], [100, 90]].map(([n, k]) => ({ n, k }))),
      prompt: (p) => T`A coin lands heads $${p.k}$ times in $${p.n}$ flips, so the MLE is $\hat p = ${N(p.k / p.n, 3)}$. Using the Fisher information, what is its approximate standard error?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => Math.sqrt(((p.k / p.n) * (1 - p.k / p.n)) / p.n), traps: [{ value: (p) => ((p.k / p.n) * (1 - p.k / p.n)) / p.n, say: "That's the variance. Take the square root." }] },
      hints: [
        T`One Bernoulli flip has Fisher information $I(p) = \frac{1}{p(1-p)}$, and $n$ flips have $n$ times that.`,
        T`The standard error is $1/\sqrt{nI(\hat p)} = \sqrt{\hat p(1-\hat p)/n}$.`,
      ],
      solution: (p) => {
        const ph = p.k / p.n, se = Math.sqrt((ph * (1 - ph)) / p.n);
        return T`$\text{SE} \approx \frac{1}{\sqrt{nI(\hat p)}} = \sqrt{\frac{\hat p(1-\hat p)}{n}} = \sqrt{\frac{${N(ph, 3)}\cdot ${N(1 - ph, 3)}}{${p.n}}} = ${N(se, 4)}$. An approximate $95\%$ interval is $${N(ph, 3)} \pm ${N(1.96 * se, 3)}$.`;
      },
      visual: (el, p) => {
        const ph = p.k / p.n, se = Math.sqrt((ph * (1 - ph)) / p.n);
        const ll = (q) => p.k * Math.log(q) + (p.n - p.k) * Math.log(1 - q), top = ll(ph);
        curves(el, {
          x: { min: Math.max(0.001, ph - 6 * se), max: Math.min(0.999, ph + 6 * se), label: "p" },
          y: { min: 0, max: 1.05, label: "likelihood L(p) / L(p̂)" },
          fns: [{ label: "likelihood", color: "var(--s1)", type: "area", f: (q) => Math.exp(ll(q) - top) }],
          marks: [{ type: "band", x0: ph - 1.96 * se, x1: ph + 1.96 * se, color: "var(--s2)", opacity: 0.12 }, { type: "vline", x: ph, label: "p̂, with p̂ ± 1.96 SE shaded", color: "var(--s2)" }],
        });
      },
      takeaway: T`For a proportion, $\text{SE} = \sqrt{\hat p(1-\hat p)/n}$.`,
      followups: [
        {
          id: "coin-n",
          title: "Enough flips for two decimals",
          teaser: "How many flips for a standard error of 0.01?",
          level: 1,
          prompt: (p) => T`If the coin's bias is about $${N(p.k / p.n, 3)}$, how many flips do you need for a standard error of $0.01$?`,
          answer: { type: "number", approx: true, tol: 0.01, value: (p) => ((p.k / p.n) * (1 - p.k / p.n)) / 1e-4 },
          hints: [
            T`Set $\sqrt{p(1-p)/n} = 0.01$ and solve for $n$.`,
            T`Squaring gives $n = p(1-p)/0.01^2 = p(1-p)\cdot 10^4$.`,
          ],
          solution: (p) => T`$n = \hat p(1-\hat p)/0.01^2 = ${N(((p.k / p.n) * (1 - p.k / p.n)) / 1e-4)}$. The worst case $p = \tfrac12$ needs $2500$. Polls quoting a "margin of error of $\pm 3\%$" (about two standard errors) use roughly $1000$ people.`,
          takeaway: "Each extra decimal of precision costs 100 times the data.",
        },
      ],
    },

    {
      id: "poisson-inv",
      title: "Estimating a quiet hour",
      level: 2,
      gen: (r) => ({ xs: r.pick(EMAIL_DATA) }),
      prompt: (p) => T`The number of emails you receive per hour is Poisson with unknown rate $\lambda$. Over five hours you got $${p.xs.join(", ")}$ emails. What is the maximum likelihood estimate of the probability of an hour with no emails, $e^{-\lambda}$?`,
      answer: { type: "number", approx: true, tol: 0.005, value: (p) => Math.exp(-mean(p.xs)), traps: [{ value: (p) => p.xs.filter((x) => x === 0).length / 5, say: "That's the observed fraction of empty hours, a different (and noisier) estimator." }] },
      hints: [
        T`The likelihood is $\prod_i e^{-\lambda}\lambda^{x_i}/x_i!$. Maximizing its log in $\lambda$ gives $\hat\lambda = \bar x$.`,
        T`By invariance, the MLE of $e^{-\lambda}$ is $e^{-\hat\lambda}$.`,
      ],
      solution: (p) => T`$\hat\lambda = \bar x = ${N(mean(p.xs), 3)}$, and by invariance the MLE of $e^{-\lambda}$ is $e^{-\hat\lambda} = ${N(Math.exp(-mean(p.xs)), 4)}$. It uses all the data, not just how many hours happened to be empty.`,
      takeaway: "By invariance, estimate the parameter, then plug it in.",
      followups: [
        {
          id: "poisson-unbiased",
          title: "An unbiased alternative",
          teaser: "Is it unbiased? And if not, what is?",
          level: 2,
          prompt: (p) => T`$e^{-\hat\lambda}$ is biased. There is an estimator of the form $z^S$, where $S = \sum x_i$ is the total count over the $5$ hours and $z$ is a constant, that is exactly unbiased for $e^{-\lambda}$. What is its value for the data $${p.xs.join(", ")}$?`,
          answer: { type: "number", approx: true, tol: 0.005, value: (p) => Math.pow(0.8, sum(p.xs)), traps: [{ value: (p) => Math.exp(-mean(p.xs)), say: "That's the MLE again, which is biased." }] },
          hints: [
            T`$S$ is a sum of $5$ independent $\Poi(\lambda)$ counts, so $S \sim \Poi(5\lambda)$.`,
            T`For $S \sim \Poi(\mu)$, $\E[z^S] = \sum_s e^{-\mu}\frac{(z\mu)^s}{s!} = e^{\mu(z - 1)}$.`,
            (p) => T`You need $e^{5\lambda(z - 1)} = e^{-\lambda}$ for every $\lambda$, so $z = 1 - \tfrac15$. Then evaluate $z^{${sum(p.xs)}}$.`,
          ],
          solution: (p) => T`$0.8^{${sum(p.xs)}} = ${N(Math.pow(0.8, sum(p.xs)), 4)}$, against the MLE $${N(Math.exp(-mean(p.xs)), 4)}$. It's unbiased because $\E[z^S] = e^{n\lambda(z-1)}$ for $S \sim \Poi(n\lambda)$, and $z = 1 - 1/n$ makes this $e^{-\lambda}$.

          The two are close for large $n$, since both tend to $e^{-\bar x}$, and the MLE has smaller mean squared error in many regimes. Unbiasedness is a property you can always ask for, but not always the one you want. With a single observation ($n = 1$) the only unbiased estimator of $e^{-\lambda}$ is $\one[X = 0]$, and of $e^{-2\lambda}$ it is $(-1)^X$, which is absurd.`,
          takeaway: "Unbiased isn't automatically better. Compare mean squared errors.",
        },
      ],
    },

    {
      id: "tank",
      title: "The German tank problem",
      level: 2,
      gen: (r) => {
        const k = r.pick([3, 4]);
        const Ntrue = r.pick([99, 199, 299]);
        // the largest serial is a multiple of 10k, so m(1 + 1/k) - 1 is a whole number
        const step = 10 * k, tops = [];
        for (let m = step; m <= Ntrue; m += step) if (m >= Ntrue / 2) tops.push(m);
        const top = r.pick(tops);
        const s = new Set([top]);
        while (s.size < k) s.add(1 + Math.floor(r() * (top - 1)));
        return { Ntrue, k, serials: [...s].sort((a, b) => a - b) };
      },
      prompt: (p) => T`Tanks are numbered $1, 2, \dots, N$ and you capture $${p.k}$ of them, uniformly at random without replacement. Their serial numbers are $${p.serials.join(", ")}$. What is the maximum likelihood estimate of $N$?`,
      answer: {
        type: "number", int: true, value: (p) => p.serials[p.serials.length - 1],
        traps: [{ value: (p) => p.serials[p.serials.length - 1] * (1 + 1 / p.k) - 1, say: "That's the minimum-variance unbiased estimator. The question asks for the value that maximizes the likelihood.", tol: 0.001 }],
      },
      hints: [
        T`The probability of seeing this particular set of serials is $1/\binom{N}{k}$ if $N$ is at least every serial, and $0$ otherwise.`,
        T`$1/\binom Nk$ is decreasing in $N$, so the likelihood is largest at the smallest $N$ the data allow.`,
      ],
      solution: (p) => {
        const m = p.serials[p.serials.length - 1];
        return T`$L(N) = 1/\binom{N}{${p.k}}$ for $N \ge ${m}$ and $0$ for $N < ${m}$. It's decreasing in $N$, so the maximum is at the smallest allowed value, $\hat N = ${m}$, the largest serial seen.

        This can't be a good estimator on average. The largest serial you see is never more than $N$, so $\hat N$ always underestimates or equals the truth. The follow-ups measure the bias and fix it.`;
      },
      visual: (el, p) => {
        const m = p.serials[p.serials.length - 1], hi = Math.round(Math.max(p.Ntrue, m) * 1.6);
        curves(el, {
          x: { min: 1, max: hi, int: true, label: "N (number of tanks)" },
          y: { min: 0, max: 1.05, label: "likelihood L(N) / L(m)" },
          fns: [{ label: "1 / C(N, k), scaled", color: "var(--s1)", type: "area", f: (N0) => (N0 < m ? 0 : Math.exp(logChoose(m, p.k) - logChoose(N0, p.k))) }],
          marks: [{ type: "vline", x: m, label: `MLE = ${m}`, color: "var(--s2)" }, { type: "vline", x: p.Ntrue, label: `truth ${p.Ntrue}`, color: "var(--ink-3)", dy: 16 }],
        });
      },
      takeaway: "When the likelihood is monotone, the MLE sits on the boundary of what the data allow.",
      followups: [
        {
          id: "tank-bias",
          title: "How biased?",
          teaser: "How far below the truth is it on average?",
          level: 2,
          prompt: (p) => T`Suppose the truth is $N = ${p.Ntrue}$. With $k = ${p.k}$ tanks sampled without replacement, what is $\E[\max]$, the expected value of the MLE?`,
          answer: { type: "number", tol: 0.002, value: (p) => (p.k * (p.Ntrue + 1)) / (p.k + 1) },
          hints: [
            T`Use symmetry. The $k$ sampled values cut the other $N - k$ numbers into $k + 1$ gaps, and the gaps are exchangeable.`,
            T`So each gap has expected size $\frac{N - k}{k + 1}$, and the maximum sits one gap below $N$.`,
          ],
          solution: (p) => T`By symmetry the $k$ sampled values split the $N - k$ unsampled ones into $k + 1$ exchangeable gaps, each with expected size $\frac{N - k}{k+1}$. The gap above the maximum is one of them, so
          $$\E[\max] = N - \frac{N-k}{k+1} = \frac{k(N+1)}{k+1} = ${N((p.k * (p.Ntrue + 1)) / (p.k + 1), 5)}.$$
          With $${p.k}$ tanks, the MLE is low by about $${N(p.Ntrue - (p.k * (p.Ntrue + 1)) / (p.k + 1), 3)}$ on average.`,
          check: (p, r) => {
            let s = 0;
            for (let t = 0; t < 20000; t++) {
              const seen = new Set();
              while (seen.size < p.k) seen.add(1 + Math.floor(r() * p.Ntrue));
              s += Math.max(...seen);
            }
            return { value: s / 20000, tol: 0.01 };
          },
          takeaway: T`$\E[\max] = \frac{k}{k+1}(N+1)$, one average gap short.`,
        },
        {
          id: "tank-unbiased",
          title: "Correcting the bias",
          teaser: "Use the gap argument to fix it.",
          level: 2,
          prompt: (p) => T`Use the last result to build an estimator of $N$ that depends only on the largest serial $m$ and is unbiased for every $N$. What does it give for the serials $${p.serials.join(", ")}$?`,
          answer: { type: "number", tol: 0.002, value: (p) => p.serials[p.serials.length - 1] * (1 + 1 / p.k) - 1, traps: [{ value: (p) => p.serials[p.serials.length - 1] * (1 + 1 / p.k), say: T`Close. Solve $\E[m] = \frac{k}{k+1}(N + 1)$ for $N$ exactly, including the $+1$.` }] },
          hints: [
            T`$\E[m] = \frac{k}{k+1}(N + 1)$. Solve for $N$ in terms of $\E[m]$.`,
            T`$N = \frac{k+1}{k}\E[m] - 1$. Because this is linear, putting $m$ in place of $\E[m]$ gives an unbiased estimator.`,
          ],
          solution: (p) => {
            const m = p.serials[p.serials.length - 1];
            return T`$${m}\cdot\left(1 + \tfrac1{${p.k}}\right) - 1 = ${N(m * (1 + 1 / p.k) - 1, 5)}$, and the truth in this generated example is $${p.Ntrue}$. In World War II, Allied statisticians estimated German tank production this way from serial numbers on captured tanks. Their estimates were far closer to the figures in German records found after the war than conventional intelligence estimates, which were several times too high. Among unbiased estimators this one has minimum variance, since it is a function of the sufficient statistic $m$.`;
          },
          takeaway: T`The unbiased estimate is the maximum plus the average gap, $m(1 + 1/k) - 1$.`,
        },
      ],
    },
    {
      id: "censored",
      title: "Bulbs that haven't failed yet",
      level: 2,
      prompt: () => T`Lightbulb lifetimes are exponential with unknown mean $\mu$. You test $10$ bulbs. Eight burn out, and their lifetimes add up to $400$ hours, while the other two are still working when you stop the test at $100$ hours. What is the maximum likelihood estimate of $\mu$, in hours?`,
      answer: {
        type: "number",
        value: () => 75,
        traps: [
          { value: () => 50, say: "That throws away the two working bulbs, which lasted at least 100 hours each." },
          { value: () => 60, say: "That treats the two working bulbs as if they had failed at 100 hours." },
        ],
      },
      hints: [
        T`A failure at time $t$ contributes the density $\frac1\mu e^{-t/\mu}$. A bulb still working at $100$ hours contributes $\Pr[T > 100] = e^{-100/\mu}$.`,
        T`The log-likelihood is $-8\ln\mu - \frac{400 + 2\cdot100}{\mu}$.`,
      ],
      solution: () => T`Setting the derivative $-\frac8\mu + \frac{600}{\mu^2}$ to zero gives $\mu = \frac{600}{8} = 75$ hours, the total time on test divided by the number of failures. Ignoring censored items biases lifetimes down, and treating them as failures does too. Survival analysis in medicine handles patients still alive at the end of a study the same way.`,
      takeaway: "With censoring, the exponential MLE is total time on test over the number of failures.",
      check: () => {
        let best = 0, arg = 0;
        for (let m = 10; m <= 200; m += 0.01) { const ll = -8 * Math.log(m) - 600 / m; if (arg === 0 || ll > best) { best = ll; arg = m; } }
        return { value: arg, tol: 0.001 };
      },
    },
    {
      id: "uniformtheta",
      title: "An MLE at the edge",
      level: 3,
      gen: (r) => r.pick([{ x: [4, 5, 7] }, { x: [6, 9, 10] }, { x: [3, 4, 5] }]),
      prompt: (p) => T`Observations are independent and uniform on $[\theta, 2\theta]$ for an unknown $\theta > 0$. You observe $${p.x.join(", ")}$. What is the maximum likelihood estimate of $\theta$?`,
      answer: {
        type: "number",
        value: (p) => Math.max(...p.x) / 2,
        traps: [
          { value: (p) => Math.min(...p.x), say: T`$\theta \le \min x_i$ is required, but it isn't where the likelihood is largest.` },
          { value: (p) => (p.x.reduce((a, b) => a + b, 0) / p.x.length) / 1.5, say: T`That's the method of moments, from $\E[X] = 1.5\theta$. The MLE is different.` },
        ],
      },
      hints: [T`The likelihood is $\theta^{-n}$ when every observation lies in $[\theta, 2\theta]$, and $0$ otherwise.`, T`So $\theta$ must satisfy $\theta \le \min_ix_i$ and $\theta \ge \frac12\max_ix_i$. Which allowed $\theta$ makes $\theta^{-n}$ largest?`],
      solution: (p) => T`The likelihood $\theta^{-n}$ decreases in $\theta$, so the MLE is the smallest allowed value, $\hat\theta = \frac{\max_ix_i}{2} = ${Math.max(...p.x) / 2}$. It sits at the edge of the feasible interval and ignores the minimum except to check feasibility. For non-regular families like this, MLEs live on boundaries, converge at rate $\frac1n$ rather than $\frac1{\sqrt n}$, and the Fisher-information theory doesn't apply.`,
      takeaway: "When the support depends on the parameter, the MLE sits on a boundary of the feasible set.",
    },
  ],
};
