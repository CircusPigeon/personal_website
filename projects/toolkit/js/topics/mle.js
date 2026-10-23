import { choose, logChoose, rng as makeRng } from "../num.js?v=6062a1f3a54a";
import { fmtTex as N, fmt } from "../format.js?v=6062a1f3a54a";
import { chart } from "../plot.js?v=6062a1f3a54a";
import { curves, pairedBars } from "../viz/pics.js?v=6062a1f3a54a";
import { controls, stats, div } from "../widgets.js?v=6062a1f3a54a";

const T = String.raw;
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const mean = (xs) => sum(xs) / xs.length;

function coinLogLik(k, n, p) {
  if (p <= 0) return k === 0 ? 0 : -Infinity;
  if (p >= 1) return k === n ? 0 : -Infinity;
  return k * Math.log(p) + (n - k) * Math.log1p(-p);
}

export default {
  id: "mle",
  name: "Maximum likelihood",
  short: "MLE",
  area: "stat",
  blurb: "Pick the parameter that makes the data most probable. When that works beautifully, and the classic cases where it's biased.",
  seeAlso: ["bayes", "chernoff", "info"],
  learn: {
    intro: T`Given data $x_1, \dots, x_n$ from a model $p_\theta$, the **likelihood** $L(\theta) = \prod_i p_\theta(x_i)$ is the probability of the data as a function of the parameter. The **maximum likelihood estimator** is $\hat\theta = \argmax_\theta L(\theta)$, usually found by maximizing the log-likelihood $\ell(\theta) = \sum_i \log p_\theta(x_i)$.

    The MLE is the default estimator for good reasons: it is consistent, asymptotically normal, and asymptotically the most accurate possible (it attains the Cramér–Rao bound). It is also **invariant**: the MLE of $g(\theta)$ is $g(\hat\theta)$. But "asymptotically" is doing work there. In small samples the MLE can be noticeably biased (sample variance, the German tank problem), and when the likelihood has no interior maximum the calculus recipe fails.`,
    facts: [
      { name: "Definition", tex: T`$$\hat\theta = \argmax_\theta \sum_{i=1}^n \log p_\theta(x_i)$$`, when: "Usually: set the derivative (score) to zero; check the boundary." },
      { name: "Standard MLEs", tex: T`$$\Ber: \hat p = \tfrac kn \quad \Poi: \hat\lambda = \bar x \quad \Expo: \hat\lambda = \tfrac{1}{\bar x} \quad N(\mu,\sigma^2): \hat\mu = \bar x,\ \hat\sigma^2 = \tfrac1n\textstyle\sum(x_i - \bar x)^2 \quad \Unif[0,\theta]: \hat\theta = \max_i x_i$$`, when: T`The last two are biased: $\E[\hat\sigma^2] = \frac{n-1}{n}\sigma^2$ and $\E[\max_i x_i] = \frac{n}{n+1}\theta$.` },
      { name: "Fisher information", tex: T`$$I(\theta) = \E\Big[\big(\tfrac{\partial}{\partial\theta}\log p_\theta(X)\big)^2\Big] = -\E\Big[\tfrac{\partial^2}{\partial\theta^2}\log p_\theta(X)\Big]$$`, when: T`Bernoulli: $I(p) = \frac{1}{p(1-p)}$. Information adds over independent samples.` },
      { name: "Asymptotics and Cramér–Rao", tex: T`$$\sqrt n(\hat\theta - \theta) \to N\big(0, I(\theta)^{-1}\big), \qquad \Var[\tilde\theta] \ge \frac{1}{nI(\theta)} \text{ for unbiased } \tilde\theta$$`, when: T`So the MLE's standard error is about $1/\sqrt{nI(\hat\theta)}$: for a coin, $\sqrt{\hat p(1-\hat p)/n}$.` },
    ],
    sections: [
      {
        title: "Curvature is information",
        body: T`Near its peak the log-likelihood is roughly a parabola, $\ell(\theta) \approx \ell(\hat\theta) - \frac12 nI(\hat\theta)(\theta - \hat\theta)^2$. A sharply peaked likelihood (large $nI$) pins $\theta$ down; a flat one doesn't. The standard error $1/\sqrt{nI}$ is the width of that parabola, and the likelihood-ratio interval $\{\theta : \ell(\hat\theta) - \ell(\theta) \le 1.92\}$ is an approximate $95\%$ confidence interval ($1.92 = 1.96^2/2$).`,
      },
      {
        title: "When the calculus recipe fails",
        body: T`For $\Unif[0,\theta]$, $L(\theta) = \theta^{-n}$ for $\theta \ge \max_i x_i$ and $0$ below: it is decreasing wherever it is positive, so the maximum is at the boundary $\hat\theta = \max_i x_i$, where the derivative is not zero. The usual asymptotics don't apply either: the error is of order $1/n$, not $1/\sqrt n$.`,
      },
    ],
    playground: {
      title: "Look at the likelihood",
      caption: T`<b>Coin:</b> the likelihood of $p$ after $k$ heads in $n$ flips, scaled to peak at $1$, with its Gaussian approximation from the curvature at $\hat p$ and the $95\%$ likelihood-ratio interval. More data, narrower peak. <b>Serial numbers:</b> the likelihood of the largest serial number $N$ given $k$ observed serials with maximum $m$: zero below $m$, then decreasing like $N^{-k}$, so the MLE sits at the edge.`,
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
      T`Take logs, differentiate, set to zero, and then check the boundary and whether the likelihood is even differentiable.`,
      T`Standard error $\approx 1/\sqrt{\text{observed information}}$; for proportions, $\sqrt{\hat p(1-\hat p)/n} \le \frac{1}{2\sqrt n}$.`,
      T`The MLE of a transformed parameter is the transformed MLE ($\widehat{\sigma} = \sqrt{\widehat{\sigma^2}}$), but unbiasedness doesn't survive transformations.`,
      T`An MLE that sits on the edge of the parameter space (a maximum, a zero count) is a warning sign: expect bias of order $1/n$.`,
    ],
    uses: [
      T`<b>Learning distributions:</b> the empirical distribution is the MLE over all distributions on a finite set; its error in TV after $n$ samples is $\Theta(\sqrt{k/n})$.`,
      T`<b>Cross-entropy training</b> of classifiers and language models is maximum likelihood.`,
      T`<b>Estimating sizes:</b> capture–recapture and collision counting estimate a hidden set's size from overlaps.`,
      T`<b>Lower bounds:</b> Fisher information and Cramér–Rao give sample-complexity lower bounds for parameter estimation.`,
    ],
  },

  problems: [
    {
      id: "tank",
      title: "The German tank problem",
      level: 2,
      gen: (r) => {
        const Ntrue = r.pick([120, 200, 300]);
        const k = r.pick([3, 4, 5]);
        const s = new Set();
        while (s.size < k) s.add(1 + Math.floor(r() * Ntrue));
        return { Ntrue, k, serials: [...s].sort((a, b) => a - b) };
      },
      prompt: (p) => T`Tanks are numbered $1, 2, \dots, N$ and you capture $${p.k}$ of them, uniformly at random without replacement. Their serial numbers are $${p.serials.join(", ")}$. What is the maximum likelihood estimate of $N$?`,
      answer: {
        type: "number", int: true, value: (p) => p.serials[p.serials.length - 1],
        traps: [{ value: (p) => p.serials[p.serials.length - 1] * (1 + 1 / p.k) - 1, say: "That's the minimum-variance unbiased estimator. The question asks for the value that maximizes the likelihood.", tol: 0.001 }],
      },
      hints: [T`The probability of this particular set of serials is $1/\binom{N}{k}$ if $N \ge$ every serial, and $0$ otherwise.`, T`$1/\binom Nk$ is decreasing in $N$.`],
      solution: (p) => {
        const m = p.serials[p.serials.length - 1];
        return T`$L(N) = 1/\binom{N}{${p.k}}$ for $N \ge ${m}$ and $0$ for $N < ${m}$. It's decreasing in $N$, so the maximum is at the smallest allowed value: $\hat N = ${m}$, the largest serial seen.

        This can't be a good estimator on average: the largest serial you see is never more than $N$, so $\hat N$ always underestimates (or equals) the truth. The follow-ups measure the bias and fix it.`;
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
          hints: [T`$\Pr[\max \le m] = \binom mk/\binom Nk$. Or use symmetry: the $k$ sampled values cut $\{1,\dots,N\}$ into $k+1$ gaps of equal expected size.`],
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
          takeaway: T`$\E[\max] = \frac{k}{k+1}(N+1)$: one average gap short.`,
        },
        {
          id: "tank-unbiased",
          title: "Correcting the bias",
          teaser: "Use the gap argument to fix it.",
          level: 2,
          prompt: (p) => T`Inverting the last formula gives the unbiased estimator $\hat N = m\left(1 + \frac1k\right) - 1$, where $m$ is the largest serial: "add one average gap above the maximum". What is it for the serials $${p.serials.join(", ")}$?`,
          answer: { type: "number", tol: 0.002, value: (p) => p.serials[p.serials.length - 1] * (1 + 1 / p.k) - 1 },
          solution: (p) => {
            const m = p.serials[p.serials.length - 1];
            return T`$${m}\cdot\left(1 + \tfrac1{${p.k}}\right) - 1 = ${N(m * (1 + 1 / p.k) - 1, 5)}$ (the truth in this generated example is $${p.Ntrue}$). In World War II, Allied statisticians estimated German tank production this way from serial numbers on captured tanks, and their estimates were far closer to the figures in German records found after the war than conventional intelligence estimates, which were several times too high. Among unbiased estimators this one has minimum variance (it is a function of the sufficient statistic $m$).`;
          },
          takeaway: "Unbiased: max plus the average gap, m(1 + 1/k) − 1.",
        },
      ],
    },

    {
      id: "capture",
      title: "Counting fish in a lake",
      level: 1,
      gen: (r) => r.pick([[50, 40, 8], [100, 60, 12], [30, 50, 6], [80, 100, 16], [60, 90, 9]].map(([n1, n2, m]) => ({ n1, n2, m }))),
      prompt: (p) => T`You catch, tag and release $${p.n1}$ fish. Later you catch $${p.n2}$ fish and find that $${p.m}$ of them are tagged. Estimate the number of fish in the lake by maximum likelihood (or, equivalently here, by matching the tagged fraction).`,
      answer: { type: "number", tol: 0.01, value: (p) => (p.n1 * p.n2) / p.m },
      hints: [T`The fraction tagged in the second catch should be about $${"n_1"}/N$.`],
      solution: (p) => T`Matching $\frac{${p.m}}{${p.n2}} \approx \frac{${p.n1}}{N}$ gives $\hat N = \frac{${p.n1}\cdot ${p.n2}}{${p.m}} = ${N((p.n1 * p.n2) / p.m)}$ (Lincoln–Petersen). The exact hypergeometric likelihood $L(N) = \binom{${p.n1}}{${p.m}}\binom{N - ${p.n1}}{${p.n2 - p.m}}\big/\binom{N}{${p.n2}}$ satisfies $L(N)/L(N-1) \ge 1$ iff $N \le n_1n_2/m$, so the MLE is $\lfloor n_1 n_2/m\rfloor$ (tied with one less when that's an integer).`,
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
          prompt: (p) => T`You can sample uniformly (with replacement) from an unknown set of size $N$. You draw $${p.k}$ samples and see $${p.c}$ colliding pair${p.c === 1 ? "" : "s"} (pairs of draws that are the same element). Estimate $N$ by matching the expected number of colliding pairs.`,
          answer: { type: "number", approx: true, tol: 0.01, value: (p) => choose(p.k, 2) / p.c },
          hints: [T`Each of the $\binom k2$ pairs collides with probability $1/N$.`],
          solution: (p) => T`$\E[\text{colliding pairs}] = \binom{${p.k}}{2}/N$, so $\hat N = \binom{${p.k}}{2}/${p.c} = ${N(choose(p.k, 2) / p.c)}$. With $k$ samples you can estimate set sizes up to about $k^2$: this is the birthday paradox run backwards, and it's how you estimate support size, the number of distinct web pages, or a hash's output range with only $\sqrt N$ samples.`,
          takeaway: T`Collision counting estimates $N$ from $O(\sqrt N)$ samples.`,
        },
      ],
    },

    {
      id: "variance",
      title: "The biased variance estimate",
      level: 2,
      gen: (r) => {
        let xs;
        do { xs = Array.from({ length: 5 }, () => r.int(1, 10)); } while (new Set(xs).size < 3);
        return { xs };
      },
      prompt: (p) => T`You observe $${p.xs.join(", ")}$ from a normal distribution with unknown mean and variance. What is the maximum likelihood estimate of the variance $\sigma^2$?`,
      answer: {
        type: "number", tol: 0.002,
        value: (p) => { const m = mean(p.xs); return sum(p.xs.map((x) => (x - m) ** 2)) / p.xs.length; },
        traps: [{ value: (p) => { const m = mean(p.xs); return sum(p.xs.map((x) => (x - m) ** 2)) / (p.xs.length - 1); }, say: T`That's the unbiased sample variance with $n - 1$. The MLE divides by $n$.` }],
      },
      hints: [T`The MLE of the mean is $\bar x$; plugging it in, the MLE of $\sigma^2$ is $\frac1n\sum_i(x_i - \bar x)^2$.`],
      solution: (p) => {
        const m = mean(p.xs);
        const dev = p.xs.map((x) => (x - m) ** 2);
        return T`$\bar x = ${N(m, 4)}$. Squared deviations: $${dev.map((d) => N(d, 4)).join(", ")}$, summing to $${N(sum(dev), 5)}$. Dividing by $n = 5$: $\hat\sigma^2 = ${N(sum(dev) / 5, 5)}$.

        Derivation: $\ell(\mu, \sigma^2) = -\frac n2\log(2\pi\sigma^2) - \frac{1}{2\sigma^2}\sum(x_i - \mu)^2$. Setting $\partial_\mu\ell = 0$ gives $\hat\mu = \bar x$; then $\partial_{\sigma^2}\ell = 0$ gives $\hat\sigma^2 = \frac1n\sum(x_i - \bar x)^2$.`;
      },
      takeaway: "The normal MLE of the variance divides by n.",
      followups: [
        {
          id: "variance-bias",
          title: "Why n − 1?",
          teaser: "How biased is dividing by n?",
          level: 2,
          prompt: () => T`For $n = 5$ samples, $\E[\hat\sigma^2] = c\,\sigma^2$. What is $c$?`,
          answer: { type: "number", tol: 0.001, value: () => 0.8 },
          hints: [T`$\sum_i (x_i - \bar x)^2 = \sum_i (x_i - \mu)^2 - n(\bar x - \mu)^2$. Take expectations.`],
          solution: () => T`$\E\big[\sum(x_i - \bar x)^2\big] = n\sigma^2 - n\cdot\frac{\sigma^2}{n} = (n-1)\sigma^2$, so $\E[\hat\sigma^2] = \frac{n-1}{n}\sigma^2 = 0.8\sigma^2$. The deviations are measured from $\bar x$, which was fitted to these same points and so sits closer to them than the true mean does. One "degree of freedom" is used up estimating the mean.`,
          takeaway: T`$\E[\hat\sigma^2_{\text{MLE}}] = \frac{n-1}{n}\sigma^2$: bias of order $1/n$.`,
        },
        {
          id: "variance-sd",
          title: "Invariance",
          teaser: "What's the MLE of the standard deviation?",
          level: 1,
          prompt: (p) => T`What is the maximum likelihood estimate of the standard deviation $\sigma$ for the data $${p.xs.join(", ")}$?`,
          answer: { type: "number", tol: 0.002, value: (p) => { const m = mean(p.xs); return Math.sqrt(sum(p.xs.map((x) => (x - m) ** 2)) / p.xs.length); } },
          solution: (p) => {
            const m = mean(p.xs), v = sum(p.xs.map((x) => (x - m) ** 2)) / p.xs.length;
            return T`By invariance, $\hat\sigma = \sqrt{\hat\sigma^2} = \sqrt{${N(v, 5)}} = ${N(Math.sqrt(v), 5)}$: reparametrizing doesn't move the maximum. Unbiasedness doesn't transform the same way: even $\sqrt{s^2}$ with the $n-1$ correction underestimates $\sigma$ on average, by Jensen ($\E[\sqrt{Y}] \le \sqrt{\E[Y]}$).`;
          },
          takeaway: "MLEs commute with reparametrization; unbiased estimators don't.",
        },
      ],
    },

    {
      id: "coin-se",
      title: "How sure are you about the coin?",
      level: 2,
      gen: (r) => r.pick([[400, 240], [1000, 300], [100, 70], [2500, 1300]].map(([n, k]) => ({ n, k }))),
      prompt: (p) => T`A coin lands heads $${p.k}$ times in $${p.n}$ flips. The MLE is $\hat p = ${N(p.k / p.n, 3)}$. Using the Fisher information, what is its approximate standard error?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => Math.sqrt(((p.k / p.n) * (1 - p.k / p.n)) / p.n), traps: [{ value: (p) => ((p.k / p.n) * (1 - p.k / p.n)) / p.n, say: "That's the variance. Take the square root." }] },
      hints: [T`For one Bernoulli flip, $I(p) = \frac{1}{p(1-p)}$; for $n$ flips it is $n$ times that.`],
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
      takeaway: T`Proportion: $\text{SE} = \sqrt{\hat p(1-\hat p)/n}$.`,
      followups: [
        {
          id: "coin-n",
          title: "Enough flips for two decimals",
          teaser: "How many flips for a standard error of 0.01?",
          level: 1,
          prompt: (p) => T`If the coin's bias is about $${N(p.k / p.n, 3)}$, how many flips do you need for a standard error of $0.01$?`,
          answer: { type: "number", approx: true, tol: 0.01, value: (p) => ((p.k / p.n) * (1 - p.k / p.n)) / 1e-4 },
          solution: (p) => T`$n = \hat p(1-\hat p)/0.01^2 = ${N(((p.k / p.n) * (1 - p.k / p.n)) / 1e-4)}$. The worst case $p = \tfrac12$ needs $2500$; polls quoting a "margin of error of $\pm 3\%$" (about $2\,$SE) use roughly $1000$ people.`,
          takeaway: "Each extra decimal of precision costs 100 times the data.",
        },
      ],
    },

    {
      id: "poisson-inv",
      title: "Estimating a quiet hour",
      level: 2,
      gen: (r) => {
        let xs;
        do { xs = Array.from({ length: 5 }, () => r.int(0, 5)); } while (sum(xs) < 4);
        return { xs };
      },
      prompt: (p) => T`The number of emails you receive per hour is Poisson with unknown rate $\lambda$. Over five hours you got $${p.xs.join(", ")}$ emails. What is the maximum likelihood estimate of the probability of an hour with no emails, $e^{-\lambda}$?`,
      answer: { type: "number", approx: true, tol: 0.005, value: (p) => Math.exp(-mean(p.xs)), traps: [{ value: (p) => p.xs.filter((x) => x === 0).length / 5, say: "That's the observed fraction of empty hours, a different (and noisier) estimator." }] },
      hints: [T`The MLE of $\lambda$ is $\bar x$. Then use invariance.`],
      solution: (p) => T`$\hat\lambda = \bar x = ${N(mean(p.xs), 3)}$, and by invariance the MLE of $e^{-\lambda}$ is $e^{-\hat\lambda} = ${N(Math.exp(-mean(p.xs)), 4)}$. It uses all the data, not just how many hours happened to be empty.`,
      takeaway: "Invariance: estimate the parameter, then plug it in.",
      followups: [
        {
          id: "poisson-unbiased",
          title: "An unbiased alternative",
          teaser: "Is it unbiased? And if not, what is?",
          level: 3,
          prompt: (p) => T`$e^{-\hat\lambda}$ is biased. The unbiased estimator of $e^{-\lambda}$ that uses the total count $S = \sum x_i$ is $\left(1 - \frac1n\right)^S$ with $n = 5$. Evaluate it for the data $${p.xs.join(", ")}$.`,
          answer: { type: "number", approx: true, tol: 0.005, value: (p) => Math.pow(0.8, sum(p.xs)) },
          hints: [T`$S \sim \Poi(n\lambda)$; check $\E\big[(1 - 1/n)^S\big] = e^{-n\lambda}e^{n\lambda(1 - 1/n)} = e^{-\lambda}$.`],
          solution: (p) => T`$0.8^{${sum(p.xs)}} = ${N(Math.pow(0.8, sum(p.xs)), 4)}$, against the MLE $${N(Math.exp(-mean(p.xs)), 4)}$. It's unbiased because $\E[z^S] = e^{n\lambda(z-1)}$ for $S \sim \Poi(n\lambda)$, and $z = 1 - 1/n$ makes this $e^{-\lambda}$.

          The two are close for large $n$ (both tend to $e^{-\bar x}$), and the MLE has smaller mean squared error in many regimes. Unbiasedness is a property you can always ask for, but not always the one you want: with a single observation ($n = 1$) the only unbiased estimator of $e^{-\lambda}$ is $\one[X = 0]$, and of $e^{-2\lambda}$ it is $(-1)^X$, which is absurd.`,
          takeaway: "Unbiased isn't automatically better; compare mean squared errors.",
        },
      ],
    },
  ],
};
