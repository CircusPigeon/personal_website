import { betaPdf, betaCdf, klBern, rng as makeRng } from "../num.js?v=eb7b8f9bfc66";
import { fmtTex as N, fmt } from "../format.js?v=eb7b8f9bfc66";
import { chart } from "../plot.js?v=eb7b8f9bfc66";
import { curves, pairedBars } from "../viz/pics.js?v=eb7b8f9bfc66";
import { controls, stats } from "../widgets.js?v=eb7b8f9bfc66";

const T = String.raw;

// [prevalence, sensitivity, false-positive rate], chosen so the posterior odds come out as 1:5, 1:1, 1:11 and 1:3
const TESTS = [[0.01, 0.99, 0.05], [0.02, 0.98, 0.02], [0.01, 0.9, 0.1], [0.01, 0.99, 0.03]];
const pct = (x) => `${+(x * 100).toFixed(2)}\\%`;
const postSick = ([prev, sens, fpr], k = 1) => {
  const odds = (prev / (1 - prev)) * Math.pow(sens / fpr, k);
  return odds / (1 + odds);
};
const qText = (q) => (q === 0.5 ? "1/2" : q === 1 / 3 ? "1/3" : q === 2 / 3 ? "2/3" : String(q));

function credible(a, b) {
  const grid = [];
  let c = 0;
  const n = 2000;
  for (let i = 1; i < n; i++) {
    const x = i / n;
    c += betaPdf(a, b, x) / n;
    grid.push([x, c]);
  }
  const tot = c;
  const q = (t) => (grid.find((g) => g[1] / tot >= t) || [1])[0];
  return [q(0.025), q(0.975)];
}

export default {
  id: "bayes",
  name: "Bayesian inference",
  short: "Bayes",
  area: "stat",
  blurb: "Prior times likelihood. Base rates, odds, conjugate updates, and why estimates regress toward the prior.",
  seeAlso: ["mle", "info", "martingales"],
  learn: {
    intro: T`Bayes' rule turns a model of how data arise into beliefs about what produced them,
    $$\Pr[\theta \mid x] = \frac{\Pr[x \mid \theta]\Pr[\theta]}{\Pr[x]} \;\propto\; \text{likelihood} \times \text{prior}.$$
    The rule itself is one line. The skill is in setting problems up, which means naming the hypotheses, writing down how likely the evidence is under each, and not forgetting the prior. Most famous mistakes (the base-rate fallacy, the prosecutor's fallacy, Monty Hall) come from dropping one of those terms.

    The **odds** of an event are $\Pr[A] : \Pr[\text{not } A]$, so probability $\frac15$ is odds $1:4$. The **odds form** makes most calculations mental math. Posterior odds are prior odds times the likelihood ratio, and independent pieces of evidence just multiply their likelihood ratios. **Conjugate priors** make updating a matter of adding counts. The beta distribution $\Betad(a, b)$ lives on $[0, 1]$ with density proportional to $p^{a-1}(1 - p)^{b-1}$, so $\Betad(1, 1)$ is uniform. A $\Betad(a,b)$ prior on a coin's bias becomes $\Betad(a+\text{heads}, b+\text{tails})$. For example, a uniform prior and $3$ heads in $4$ flips give $\Betad(4, 2)$, with mean $\frac46$.`,
    facts: [
      { name: "Odds form", tex: T`$$\underbrace{\frac{\Pr[H \mid E]}{\Pr[\neg H \mid E]}}_{\text{posterior odds}} = \underbrace{\frac{\Pr[H]}{\Pr[\neg H]}}_{\text{prior odds}} \times \underbrace{\frac{\Pr[E \mid H]}{\Pr[E \mid \neg H]}}_{\text{likelihood ratio}}$$`, when: T`Here $\neg H$ means that $H$ is false. For independent evidence, multiply the likelihood ratios. In logs, evidence adds.` },
      { name: "Beta–Binomial", tex: T`$$p \sim \Betad(a, b),\ k \text{ heads in } n \implies p \mid \text{data} \sim \Betad(a + k,\ b + n - k), \qquad \E[p \mid \text{data}] = \frac{a + k}{a + b + n}$$`, when: T`The prior acts like $a$ extra heads and $b$ extra tails. The uniform prior $\Betad(1,1)$ gives Laplace's rule $\frac{k+1}{n+2}$.` },
      { name: "Normal–Normal", tex: T`$$\mu \sim N(m_0, \tau^2),\ x \mid \mu \sim N(\mu, \sigma^2) \implies \E[\mu \mid x] = \frac{m_0/\tau^2 + x/\sigma^2}{1/\tau^2 + 1/\sigma^2}, \quad \frac{1}{\Var[\mu \mid x]} = \frac1{\tau^2} + \frac1{\sigma^2}$$`, when: "Precisions (inverse variances) add, and the posterior mean is the precision-weighted average." },
      { name: "Point estimates", tex: T`$$\text{MAP} = \argmax_\theta \Pr[\theta \mid x], \qquad \text{posterior mean} = \E[\theta \mid x]$$`, when: "MAP is the maximum a posteriori estimate, the mode of the posterior. With a flat prior it is the MLE, the maximum likelihood estimate. The posterior mean minimizes expected squared error, and MAP with a Gaussian prior is ridge regression." },
    ],
    sections: [
      {
        title: "Odds make Bayes mental math",
        body: T`A test with sensitivity $99\%$ and false-positive rate $5\%$ has likelihood ratio $0.99/0.05 \approx 20$ for a positive result. If the condition has prevalence $1\%$, the prior odds are $1:99$, so after a positive test the odds are $20:99 \approx 1:5$, a probability of about $1/6$. A second independent positive multiplies by $20$ again, giving $4:1$, about $80\%$.

        In log-odds every piece of evidence is an additive nudge. That is why a sequence of weak, independent clues can add up to near-certainty, and why an initially tiny prior needs a lot of evidence to overcome.`,
      },
      {
        title: "Worked example, a spam filter",
        body: T`Half of incoming mail is spam, so the prior odds are $1:1$. The word "free" appears in $40\%$ of spam and $2\%$ of real mail. The word "meeting" appears in $1\%$ of spam and $10\%$ of real mail. A message contains both.

        <ul>
          <li>"free" has likelihood ratio $0.40/0.02 = 20$ in favour of spam.</li>
          <li>"meeting" has likelihood ratio $0.01/0.10 = 1/10$, which is evidence against spam.</li>
          <li>Treating the words as independent given the class (the "naive" in naive Bayes), the posterior odds are $1 \times 20 \times \tfrac{1}{10} = 2:1$, so the message is spam with probability $2/3$.</li>
        </ul>

        In log-odds base 10 that is $0 + 1.3 - 1 = 0.3$. Each word casts a vote of its own size, and the votes add. Real filters do exactly this over thousands of words. The independence assumption is false, which makes the probabilities overconfident, but the ranking of messages is usually good.`,
      },
      {
        title: "Mistakes that Bayes catches",
        body: T`<ul>
          <li><b>Base-rate neglect.</b> A $99\%$ accurate test for a $1$-in-$1000$ condition is usually wrong when it says positive. The prior matters.</li>
          <li><b>The prosecutor's fallacy.</b> "The chance of this evidence if innocent is one in a million" is $\Pr[E \mid \text{innocent}]$, not $\Pr[\text{innocent} \mid E]$. With ten million possible suspects, the evidence alone leaves about ten of them.</li>
          <li><b>Double counting.</b> Two news reports that both cite the same source are one piece of evidence, not two. Likelihood ratios only multiply for conditionally independent evidence.</li>
          <li><b>Ignoring how the evidence was produced.</b> In Monty Hall, the host's choice of door is the evidence, and its likelihood depends on how the host behaves.</li>
        </ul>`,
      },
      {
        title: "Priors as pseudo-counts, and regression to the mean",
        body: T`A $\Betad(a,b)$ prior behaves exactly like having already seen $a$ heads and $b$ tails. With little data the prior dominates. With much data it washes out, and the posterior mean approaches the MLE $k/n$. The same thing in the Normal model is **regression to the mean**. A single noisy measurement far from the prior mean is pulled back toward it, by an amount set by how noisy the measurement is relative to the spread of the prior.`,
      },
    ],
    playground: {
      title: "Updating a Beta prior",
      caption: T`Choose a prior, then feed in coin flips, either by hand or from a coin with a hidden bias. The posterior is $\Betad(a + \text{heads},\ b + \text{tails})$. Watch it narrow around the truth while the prior's influence fades.`,
      mount(el) {
        const r = makeRng();
        let a = 2, b = 2, h = 0, t = 0, ptrue = 0.7;
        controls(el, [
          { id: "a", type: "range", label: "prior a", min: 0.5, max: 20, step: 0.5, value: a, fmt: (v) => v.toFixed(1) },
          { id: "b", type: "range", label: "prior b", min: 0.5, max: 20, step: 0.5, value: b, fmt: (v) => v.toFixed(1) },
          { id: "p", type: "range", label: "hidden bias", min: 0.05, max: 0.95, step: 0.05, value: ptrue, fmt: (v) => v.toFixed(2) },
        ], (v) => { a = v.a; b = v.b; ptrue = v.p; draw(); });
        controls(el, [
          { id: "H", type: "button", label: "+ heads", onClick: () => { h++; draw(); } },
          { id: "T", type: "button", label: "+ tails", onClick: () => { t++; draw(); } },
          { id: "10", type: "button", label: "flip 10", primary: true, onClick: () => { for (let i = 0; i < 10; i++) r() < ptrue ? h++ : t++; draw(); } },
          { id: "100", type: "button", label: "flip 100", onClick: () => { for (let i = 0; i < 100; i++) r() < ptrue ? h++ : t++; draw(); } },
          { id: "reset", type: "button", label: "Reset", onClick: () => { h = 0; t = 0; draw(); } },
        ]);
        const c = chart(el, { height: 250, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "d", label: "Data" }, { id: "mean", label: "Posterior mean" }, { id: "map", label: "MAP" }, { id: "ci", label: "95% credible interval" }]);
        function draw() {
          const A = a + h, B = b + t;
          const prior = [], post = [];
          for (let i = 1; i < 400; i++) { const x = i / 400; prior.push([x, betaPdf(a, b, x)]); post.push([x, betaPdf(A, B, x)]); }
          const ymax = Math.min(60, Math.max(...post.map((d) => d[1]), ...prior.map((d) => d[1]))) * 1.1;
          c.update({
            x: { min: 0, max: 1, label: "bias p", name: "p" },
            y: { min: 0, max: ymax, label: "density" },
            series: [
              { label: `prior Beta(${a}, ${b})`, color: "var(--ink-3)", dash: "5 4", data: prior },
              { label: `posterior Beta(${fmt(A)}, ${fmt(B)})`, color: "var(--s1)", type: "area", data: post },
            ],
            marks: [{ type: "vline", x: ptrue, label: "hidden bias", color: "var(--s2)" }],
          });
          const ci = credible(A, B);
          st.update({
            d: `${h} H · ${t} T`,
            mean: fmt(A / (A + B), 3),
            map: A > 1 && B > 1 ? fmt((A - 1) / (A + B - 2), 3) : "at an endpoint",
            ci: `[${fmt(ci[0], 3)}, ${fmt(ci[1], 3)}]`,
          });
        }
        draw();
      },
    },
    thumbs: [
      T`Always ask what the prior is and how probable the evidence is under <i>each</i> hypothesis. The posterior needs all three numbers.`,
      T`A test is only as useful as its likelihood ratio, and a likelihood ratio of $20$ can't overcome prior odds of $1:1000$.`,
      T`"Independent evidence" is a strong assumption. Repeating a test on the same sample doesn't give a second, independent likelihood ratio.`,
      T`With a conjugate prior, the posterior is the prior with the data's counts added. Read the prior as "how many observations is my belief worth?"`,
    ],
    uses: [
      T`<b>Learning theory.</b> PAC-Bayes bounds, and regularization as a prior (ridge is a Gaussian prior, lasso a Laplace prior).`,
      T`<b>Online learning.</b> Multiplicative weights is Bayesian updating on experts with a tempered likelihood.`,
      T`<b>Bandits.</b> Thompson sampling plays each arm with the posterior probability that it's best.`,
      T`<b>Information theory.</b> The expected log likelihood ratio is a KL divergence, and it controls how fast evidence accumulates.`,
    ],
    refs: [
      { title: "Bayesian Data Analysis", by: "Andrew Gelman, John Carlin, Hal Stern, David Dunson, Aki Vehtari and Donald Rubin", year: 2013, url: "http://www.stat.columbia.edu/~gelman/book/BDA3.pdf", note: T`Chapters 1 and 2 build Bayesian updating from single-parameter models, including the beta-binomial.` },
      { title: "Introduction to Probability", by: "Joseph Blitzstein and Jessica Hwang", year: 2019, url: "http://probabilitybook.net", note: T`Chapter 2 covers Bayes' rule with many classic puzzles, and chapter 8 introduces beta-binomial conjugacy.` },
    ],
  },

  problems: [
    {
      id: "disease",
      title: "A positive test",
      level: 1,
      gen: (r) => ({ t: r.pick(TESTS) }),
      prompt: (p) => T`A condition has prevalence $${pct(p.t[0])}$. A test detects it with probability $${pct(p.t[1])}$ (sensitivity) and gives a false positive for a healthy person with probability $${pct(p.t[2])}$. A randomly chosen person tests positive. What is the probability that they have the condition?`,
      answer: {
        type: "number", tol: 0.01, value: (p) => postSick(p.t),
        traps: [
          { value: (p) => p.t[1], say: T`That's $\Pr[+ \mid \text{sick}]$. You want $\Pr[\text{sick} \mid +]$, which needs the prior.` },
          { value: (p) => 1 - p.t[2], say: "That's the probability a healthy person tests negative." },
        ],
      },
      hints: [
        (p) => T`Work in odds. The prior odds of having the condition are $${N(p.t[0], 3)} : ${N(1 - p.t[0], 3)}$.`,
        (p) => T`Multiply by the likelihood ratio $\Pr[+\mid\text{sick}]/\Pr[+\mid\text{healthy}] = ${N(p.t[1], 3)}/${N(p.t[2], 3)}$. Then turn odds $o$ into a probability $o/(1+o)$.`,
      ],
      solution: (p) => {
        const [prev, sens, fpr] = p.t, lr = sens / fpr, po = prev / (1 - prev);
        return T`The prior odds are $${N(prev, 3)} : ${N(1 - prev, 3)}$ and the likelihood ratio is $${N(sens, 3)}/${N(fpr, 3)} = ${N(lr, 3)}$. So the posterior odds are $${N(po * lr, 3)} : 1$, and
        $$\Pr[\text{sick} \mid +] = \frac{${N(po * lr, 3)}}{1 + ${N(po * lr, 3)}} = ${N(postSick(p.t), 3)}.$$
        In a population of $100{,}000$, $${N(prev * 1e5)}$ are sick and $${N(prev * sens * 1e5)}$ of them test positive, while $${N((1 - prev) * fpr * 1e5)}$ healthy people also test positive. Positives from the large healthy group swamp those from the small sick one.`;
      },
      visual: (el, p) => {
        const [prev, sens, fpr] = p.t, N0 = 100000;
        const tp = prev * sens * N0, fp = (1 - prev) * fpr * N0;
        const names = ["", "sick and positive", "healthy and positive"];
        chart(el, {
          height: 200,
          x: { min: 0.4, max: 2.6, ticks: [1, 2], fmt: (v) => names[Math.round(v)] || "", tipFmt: (v) => names[Math.round(v)] },
          y: { min: 0, max: Math.max(tp, fp) * 1.15, label: "people out of 100,000 tested" },
          series: [{ label: "people", color: "var(--s1)", type: "bars", step: 1, data: [[1, tp], [2, fp]] }],
        });
      },
      takeaway: "Posterior odds are prior odds times the likelihood ratio. Low base rates make even good tests inconclusive.",
      followups: [
        {
          id: "disease-two",
          title: "Test again",
          teaser: "A second, independent test also comes back positive.",
          level: 1,
          prompt: () => T`The same person takes a second, independent test of the same kind, and it is also positive. What is the probability now?`,
          answer: { type: "number", tol: 0.01, value: (p) => postSick(p.t, 2) },
          hints: [
            T`Multiply the posterior odds from the first test by the same likelihood ratio again.`,
            T`Then convert odds $o$ back into a probability $o/(1+o)$.`,
          ],
          solution: (p) => {
            const [prev, sens, fpr] = p.t, o = (prev / (1 - prev)) * (sens / fpr) ** 2;
            return T`The odds are $\frac{${N(prev, 3)}}{${N(1 - prev, 3)}}\times ${N(sens / fpr, 3)}^2 = ${N(o, 3)}$, a probability of $${N(o / (1 + o), 3)}$. Each independent positive multiplies the odds by the same factor, so in log-odds, evidence adds.`;
          },
          takeaway: "Independent evidence multiplies likelihood ratios.",
        },
        {
          id: "disease-repeat",
          title: "Same sample, tested twice",
          teaser: "What if the second test isn't really independent?",
          level: 2,
          prompt: () => T`Suppose instead the lab re-runs the test on the <i>same</i> blood sample, and false positives come from something in the sample, so a healthy person's sample that tests positive once always tests positive again. After two positives, the probability of having the condition is`,
          answer: {
            type: "choice",
            options: (p) => [T`the same as after one positive, $${N(postSick(p.t), 3)}$`, T`the two-test value, $${N(postSick(p.t, 2), 3)}$`, T`somewhere strictly between them`, T`lower than after one positive`],
            correct: () => 0,
            why: [null, T`That assumes the second result is independent of the first given the person's status.`, T`What's the likelihood ratio of the second positive, given the first?`, T`A second positive can't be evidence against the condition here.`],
          },
          hints: [
            T`What matters is the likelihood ratio of the <i>second</i> positive, given that the first was positive.`,
            T`Given the first positive, how likely is the second under each hypothesis?`,
          ],
          solution: () => T`Given the first positive, the second is certain whether or not the person is sick, so its likelihood ratio is $1$. It carries no information and the posterior doesn't move. Multiplying likelihood ratios requires the pieces of evidence to be conditionally independent given each hypothesis. Repeated measurements of the same thing, correlated sources, and citing the same original study twice all violate it.`,
          takeaway: "Evidence multiplies only when it's conditionally independent.",
        },
      ],
    },

    {
      id: "coin-bag",
      title: "Which coin did you pick?",
      level: 1,
      // posterior 2/3, 1/4, 1/2 and 4/5
      gen: (r) => r.pick([[8, 4], [96, 5], [1024, 10], [16, 6]].map(([m, k]) => ({ m, k }))),
      prompt: (p) => T`A bag has one two-headed coin and $${p.m}$ fair coins. You draw a coin at random, flip it $${p.k}$ times and get $${p.k}$ heads. What is the probability you drew the two-headed coin?`,
      answer: { type: "number", tol: 0.005, value: (p) => 2 ** p.k / (2 ** p.k + p.m) },
      hints: [
        (p) => T`The prior odds for the two-headed coin are $1 : ${p.m}$.`,
        (p) => T`$${p.k}$ heads have probability $1$ under the two-headed coin and $2^{-${p.k}}$ under a fair one, so the likelihood ratio is $2^{${p.k}} = ${2 ** p.k}$.`,
      ],
      solution: (p) => T`The prior odds are $1 : ${p.m}$, and the likelihood ratio of $${p.k}$ heads is $1/2^{-${p.k}} = ${2 ** p.k}$. The posterior odds are $${2 ** p.k} : ${p.m}$, so the probability is $\frac{${2 ** p.k}}{${2 ** p.k + p.m}} = ${N(2 ** p.k / (2 ** p.k + p.m), 4)}$. Each head doubles the odds, so you need about $\log_2 ${p.m}$ heads just to get to even odds.`,
      visual: (el, p) => curves(el, {
        x: { min: 0, max: Math.max(15, Math.ceil(Math.log2(p.m)) + 6), int: true, label: "heads in a row k" },
        y: { min: 0, max: 1.02, label: "Pr[two-headed coin]" },
        fns: [{ label: "2^k / (2^k + m)", color: "var(--s1)", type: "step", f: (k) => 2 ** k / (2 ** k + p.m) }],
        marks: [{ type: "hline", y: 0.5, label: "even odds", color: "var(--ink-3)", width: 1 }, { type: "point", x: p.k, y: 2 ** p.k / (2 ** p.k + p.m), color: "var(--s2)" }],
      }),
      takeaway: T`Each head is worth one bit, a factor of 2 in the odds, toward "two-headed".`,
      followups: [
        {
          id: "coin-bag-next",
          title: "The next flip",
          teaser: "What's the chance the next flip is heads too?",
          level: 1,
          prompt: (p) => T`After those $${p.k}$ heads, what is the probability that the next flip is heads?`,
          answer: { type: "number", tol: 0.005, value: (p) => { const q = 2 ** p.k / (2 ** p.k + p.m); return q + (1 - q) / 2; } },
          hints: [
            T`Average the two hypotheses' predictions, weighted by their posterior probabilities.`,
            T`The two-headed coin predicts heads with probability $1$, and a fair coin with probability $\tfrac12$.`,
          ],
          solution: (p) => {
            const q = 2 ** p.k / (2 ** p.k + p.m);
            return T`Average over the two hypotheses with their posterior weights, $${N(q, 4)}\cdot 1 + ${N(1 - q, 4)}\cdot\tfrac12 = ${N(q + (1 - q) / 2, 4)}$. Predictions are posterior-weighted averages of each hypothesis's prediction.`;
          },
          takeaway: "The posterior predictive is the average of the predictions, weighted by the posterior.",
        },
      ],
    },

    {
      id: "laplace",
      title: "Laplace's rule of succession",
      level: 2,
      gen: (r) => ({ n: r.pick([3, 5, 10, 20]) }),
      prompt: (p) => T`A coin of unknown bias $p$, with a uniform prior on $p$, comes up heads in all of its first $${p.n}$ flips. What is the probability that the next flip is heads?`,
      answer: { type: "number", tol: 0.002, value: (p) => (p.n + 1) / (p.n + 2), traps: [{ value: () => 1, say: T`That's the MLE plug-in $\hat p = 1$. The Bayesian answer averages over your uncertainty about $p$.` }, { value: () => 0.5, say: T`The flips are informative about $p$.` }] },
      hints: [
        T`The uniform prior is $\Betad(1,1)$. After $k$ heads in $n$ flips the posterior is $\Betad(1+k, 1+n-k)$.`,
        T`The probability that the next flip is heads is the posterior mean of $p$, and $\Betad(\alpha, \beta)$ has mean $\frac{\alpha}{\alpha+\beta}$.`,
      ],
      solution: (p) => T`The posterior is $\Betad(${p.n + 1}, 1)$, whose mean is $\frac{${p.n + 1}}{${p.n + 2}} = ${N((p.n + 1) / (p.n + 2), 4)}$. Laplace's rule $\frac{k+1}{n+2}$ is the MLE $\frac kn$ after adding one imaginary head and one imaginary tail. It never says "certain" from finite data, which is exactly what you want from a frequency you've only observed a few times.`,
      visual: (el, p) => curves(el, {
        x: { min: 0, max: 1, label: "bias p" },
        y: { min: 0, max: p.n + 1.5, label: "density" },
        fns: [
          { label: "prior Beta(1, 1)", color: "var(--ink-3)", dash: "5 4", f: () => 1 },
          { label: `posterior Beta(${p.n + 1}, 1)`, color: "var(--s1)", type: "area", f: (x) => betaPdf(p.n + 1, 1, x) },
        ],
        marks: [{ type: "vline", x: (p.n + 1) / (p.n + 2), label: "posterior mean", color: "var(--s2)" }],
      }),
      takeaway: T`A uniform prior gives the predictive probability $\frac{k+1}{n+2}$.`,
      followups: [
        {
          id: "laplace-prior",
          title: "A more confident prior",
          teaser: "Change the prior. You think the coin is probably close to fair.",
          level: 2,
          prompt: (p) => T`Now use a $\Betad(5, 5)$ prior, which says roughly "I've seen 5 heads and 5 tails already". After the same $${p.n}$ heads in a row, what is the probability the next flip is heads?`,
          answer: { type: "number", tol: 0.002, value: (p) => (5 + p.n) / (10 + p.n) },
          hints: [
            T`The posterior is $\Betad(5 + \text{heads}, 5 + \text{tails})$.`,
            T`The predictive probability is its mean, $\frac{\alpha}{\alpha + \beta}$.`,
          ],
          solution: (p) => T`The posterior is $\Betad(${5 + p.n}, 5)$ with mean $\frac{${5 + p.n}}{${10 + p.n}} = ${N((5 + p.n) / (10 + p.n), 4)}$. The prior is worth $10$ observations, so it still has a lot of say after $${p.n}$ flips. After $1000$ heads it would barely matter.`,
          takeaway: T`A $\Betad(a, b)$ prior is worth $a + b$ observations.`,
        },
        {
          id: "laplace-two",
          title: "Two more heads",
          teaser: "Is the chance of two more heads just the square?",
          level: 2,
          prompt: (p) => T`Back to the uniform prior and $${p.n}$ heads in a row. What is the probability that the next <b>two</b> flips are both heads?`,
          answer: { type: "number", tol: 0.002, value: (p) => (p.n + 1) / (p.n + 3), traps: [{ value: (p) => ((p.n + 1) / (p.n + 2)) ** 2, say: "Squaring treats the two flips as independent. Given the data they are not, because the first head is evidence about $p$." }] },
          hints: [
            T`It isn't the square of the last answer. If the next flip is heads, that is more evidence that $p$ is large.`,
            T`So apply the rule twice. After the next head you have seen $n+1$ heads in $n+1$ flips.`,
          ],
          solution: (p) => T`$\frac{${p.n + 1}}{${p.n + 2}}\cdot\frac{${p.n + 2}}{${p.n + 3}} = \frac{${p.n + 1}}{${p.n + 3}} = ${N((p.n + 1) / (p.n + 3), 4)}$, larger than $\big(\frac{${p.n + 1}}{${p.n + 2}}\big)^2 = ${N(((p.n + 1) / (p.n + 2)) ** 2, 4)}$. Future flips are positively correlated through the unknown $p$. They are exchangeable but not independent, and this is Pólya's urn from the Martingales topic.`,
          takeaway: "Given an unknown parameter, future observations are correlated.",
        },
      ],
    },

    {
      id: "regression",
      title: "Regression to the mean",
      level: 2,
      gen: (r) => ({ x: r.pick([130, 70, 160, 40]) }),
      prompt: (p) => T`Test scores in a population are $N(100, 15^2)$. A test measures a person's true score with independent noise $N(0, 15^2)$. Someone scores $${p.x}$. What is the posterior mean of their true score?`,
      answer: { type: "number", tol: 0.003, value: (p) => (100 + p.x) / 2, traps: [{ value: (p) => p.x, say: "That's the MLE, ignoring the prior. It treats every true score as equally likely a priori." }] },
      hints: [
        T`The posterior mean is the precision-weighted average of the prior mean and the measurement.`,
        T`Here the prior variance and the noise variance are both $15^2$, so the two get equal weight.`,
      ],
      solution: (p) => T`The prior precision $1/15^2$ and the measurement precision $1/15^2$ are equal, so the posterior mean is the plain average $\frac{100 + ${p.x}}{2} = ${(100 + p.x) / 2}$. Half of the deviation from $100$ is attributed to noise. This is why the top scorers on one test tend to do worse on the next, and the bottom scorers better, with no change in ability.`,
      visual: (el, p) => {
        const pdf = (m, s) => (x) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
        curves(el, {
          x: { min: 20, max: 200, label: "true score" },
          y: { min: 0, max: 0.04, label: "density" },
          fns: [
            { label: "prior N(100, 15²)", color: "var(--ink-3)", dash: "5 4", f: pdf(100, 15) },
            { label: `likelihood of the score ${p.x}`, color: "var(--s2)", f: pdf(p.x, 15) },
            { label: "posterior", color: "var(--s1)", type: "area", f: pdf((100 + p.x) / 2, 15 / Math.SQRT2) },
          ],
        });
      },
      takeaway: "A noisy extreme measurement is pulled toward the prior mean, in proportion to the noise.",
      followups: [
        {
          id: "regression-two",
          title: "Two tests",
          teaser: "They take a second, independent test with the same score.",
          level: 2,
          prompt: (p) => T`They take a second independent test and again score $${p.x}$. Now what is the posterior mean of their true score?`,
          answer: { type: "number", tol: 0.003, value: (p) => (100 + 2 * p.x) / 3 },
          hints: [
            T`Two measurements of precision $1/15^2$ each give total data precision $2/15^2$, against prior precision $1/15^2$.`,
            T`So the weights are $1 : 2$ for the prior mean and the average score.`,
          ],
          solution: (p) => T`The weights are $1 : 2$ for prior and data, so the posterior mean is $\frac{100 + 2\cdot ${p.x}}{3} = ${N((100 + 2 * p.x) / 3, 4)}$. The posterior standard deviation drops from $15/\sqrt2 \approx 10.6$ to $15/\sqrt3 \approx 8.7$. With $n$ tests the weights are $1 : n$ and the prior's pull fades like $1/(n+1)$.`,
          takeaway: "Precisions add, and data outweighs the prior as measurements accumulate.",
        },
        {
          id: "regression-retest",
          title: "Predicting the retest",
          teaser: "What should you predict for a retest?",
          level: 1,
          prompt: (p) => T`After only the first test, with score $${p.x}$, what is the expected score on a retest?`,
          answer: {
            type: "choice",
            options: (p) => [T`$${p.x}$`, T`$${(100 + p.x) / 2}$`, T`$100$`, T`$${p.x + (p.x - 100) / 2}$`],
            correct: () => 1,
            why: [T`That assumes the first score has no noise in it.`, null, T`That ignores the first test entirely.`, T`That moves away from the mean, while a retest regresses toward it.`],
          },
          hints: [
            T`The retest is the true score plus fresh noise with mean $0$.`,
            T`So its expectation is your best estimate of the true score.`,
          ],
          solution: (p) => T`The retest is the true score plus fresh independent noise, so its expectation is the posterior mean of the true score, $${(100 + p.x) / 2}$. No causal story is needed. Selecting someone for an extreme first score selects for favourable noise, which doesn't repeat.`,
          takeaway: "The expected retest is the posterior mean, not the first score.",
        },
      ],
    },

    {
      id: "monty",
      title: "Monty Hall with a lazy host",
      level: 2,
      gen: (r) => ({ q: r.pick([1, 1 / 3, 2 / 3]) }), // q = 1/2 is the classic 2/3 case
      prompt: (p) => T`You pick door 1 of three, and one door hides a car. The host, who knows where it is, always opens a door with a goat that you didn't pick. When he has a choice (the car is behind your door), he opens door 3 with probability $${qText(p.q)}$. He opens door 3. What is the probability that the car is behind door 2?`,
      answer: { type: "number", tol: 0.002, value: (p) => 1 / (1 + p.q), traps: [{ value: () => 2 / 3, say: "That's the classic answer, which assumes the host picks uniformly when he has a choice." }] },
      hints: [
        T`Doors 1 and 2 start equally likely, so the posterior odds are the ratio of the likelihoods of "host opens door 3".`,
        (p) => T`If the car is behind door 1, he opens door 3 with probability $${qText(p.q)}$. If it's behind door 2, he must open door 3.`,
      ],
      solution: (p) => T`If the car is behind door 2, the host must open door 3 (probability $1$). If it's behind door 1, he opens door 3 with probability $${qText(p.q)}$. The two hypotheses start with equal prior, so the posterior odds of door 2 against door 1 are $1 : ${qText(p.q)}$, and
      $$\Pr[\text{car behind 2}] = \frac{1}{1 + ${qText(p.q)}} = ${N(1 / (1 + p.q), 4)}.$$
      ${p.q === 1 ? "With a host who always prefers door 3, his opening it tells you nothing about doors 1 versus 2, so it's 50/50." : "Switching is never worse than staying, but how much better depends on the host's habits."} The classic $2/3$ is the special case $q = 1/2$.`,
      takeaway: "The likelihood of the host's action under each hypothesis is the whole problem.",
      followups: [
        {
          id: "monty-door2",
          title: "He opens the other door",
          teaser: "And if he had opened door 2?",
          level: 2,
          prompt: (p) => T`Same host, who opens door 3 with probability $${qText(p.q)}$ when he has a choice. This time he opens door 2. What is the probability that the car is behind door 3?`,
          answer: { type: "number", tol: 0.002, value: (p) => 1 / (2 - p.q) },
          hints: [
            (p) => T`If the car is behind door 1, he opens door 2 with probability $1 - ${qText(p.q)}$. If it's behind door 3, he must open door 2.`,
            T`Doors 1 and 3 start equally likely, so the posterior odds are the ratio of those two likelihoods.`,
          ],
          solution: (p) => T`If the car is behind door 3, he must open door 2. If it's behind door 1, he opens door 2 with probability $1 - ${qText(p.q)}$. The posterior odds are $1 : (1 - ${qText(p.q)})$, so $\Pr = \frac{1}{2 - ${qText(p.q)}} = ${N(1 / (2 - p.q), 4)}$. ${p.q === 1 ? "A host who always prefers door 3 but opened door 2 has given the car away." : "Opening the door he doesn't usually open is strong evidence."}`,
          takeaway: "Unusual actions carry more information.",
        },
      ],
    },

    {
      id: "fair-or-biased",
      title: "Fair or biased?",
      level: 2,
      gen: (r) => r.pick([[100, 60], [100, 55], [400, 240], [50, 30]].map(([n, k]) => ({ n, k }))),
      prompt: (p) => T`A coin is either fair or has $\Pr[\text{heads}] = 0.6$. In $${p.n}$ flips you see $${p.k}$ heads. What is the likelihood ratio $\frac{\Pr[\text{data} \mid p = 0.6]}{\Pr[\text{data} \mid p = 0.5]}$? Type an expression, since the arithmetic isn't the point.`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => Math.pow(1.2, p.k) * Math.pow(0.8, p.n - p.k) },
      hints: [
        T`A specific sequence with $k$ heads in $n$ flips has probability $p^k(1-p)^{n-k}$. The binomial coefficient is the same under both hypotheses, so it cancels.`,
        T`So each head contributes a factor $0.6/0.5$ and each tail a factor $0.4/0.5$.`,
      ],
      solution: (p) => {
        const lr = Math.pow(1.2, p.k) * Math.pow(0.8, p.n - p.k);
        return T`$\left(\tfrac{0.6}{0.5}\right)^{${p.k}}\left(\tfrac{0.4}{0.5}\right)^{${p.n - p.k}} = 1.2^{${p.k}}\cdot 0.8^{${p.n - p.k}} \approx ${N(lr, 4)}$. ${lr > 1 ? T`The data favour the biased coin by a factor of about $${N(lr, 2)}$, and from even prior odds that's a posterior of $${N(lr / (1 + lr), 3)}$.` : T`The data actually favour the fair coin.`} In logs, each head adds $\ln 1.2 = 0.182$ and each tail subtracts $0.223$, so the ratio depends only on the counts. The break-even heads fraction is $\frac{0.223}{0.182 + 0.223} = 0.55$, not $0.5$ or $0.6$.`;
      },
      takeaway: "Likelihood ratios depend on the data only through sufficient statistics, here the counts.",
      followups: [
        {
          id: "evidence-rate",
          title: "How fast evidence accumulates",
          teaser: "If the coin really is biased, how fast does the evidence grow?",
          level: 2,
          prompt: () => T`If the coin really has $p = 0.6$, the log likelihood ratio $\ln\frac{\Pr[\text{data} \mid 0.6]}{\Pr[\text{data} \mid 0.5]}$ grows on average by a fixed amount per flip. That amount is`,
          answer: {
            type: "choice",
            options: () => [T`$\KL(0.6 \,\|\, 0.5) \approx 0.020$ nats`, T`$\KL(0.5 \,\|\, 0.6) \approx 0.020$ nats`, T`$0.6 - 0.5 = 0.1$`, T`$\ln 1.2 \approx 0.182$`],
            correct: () => 0,
            why: [null, T`That's the rate when the coin is actually fair, where the log ratio drifts down at that rate.`, T`Compute $\E[\ln\frac{p_{0.6}(X)}{p_{0.5}(X)}]$ under $X \sim \Ber(0.6)$.`, T`That's the gain from a head only. Tails come with probability $0.4$ and cost $\ln 1.25$.`],
          },
          hints: [
            T`Per flip, the log likelihood ratio changes by $\ln(0.6/0.5)$ after a head and by $\ln(0.4/0.5)$ after a tail.`,
            T`Average those two using the true coin, which lands heads with probability $0.6$. Which divergence is that?`,
          ],
          solution: () => T`$\E_{X\sim\Ber(0.6)}\big[\ln\frac{0.6^X0.4^{1-X}}{0.5}\big] = 0.6\ln 1.2 + 0.4\ln 0.8 = \KL(0.6\|0.5) \approx ${N(klBern(0.6, 0.5), 3)}$ nats per flip. So reaching odds of $100:1$ takes about $\ln 100/0.02 \approx 230$ flips on average. KL divergence is literally the expected rate at which evidence accumulates, which is why it governs both hypothesis testing (Stein's lemma) and Chernoff exponents.`,
          visual: (el) => {
            const r = makeRng(11), up = Math.log(1.2), dn = Math.log(0.8), series = [];
            for (const [q, color] of [[0.6, "var(--s1)"], [0.5, "var(--s2)"]]) {
              for (let j = 0; j < 6; j++) {
                let s = 0;
                const d = [[0, 0]];
                for (let t = 1; t <= 400; t++) { s += r() < q ? up : dn; if (t % 4 === 0) d.push([t, s]); }
                series.push({ label: j === 0 ? (q === 0.6 ? "coin with p = 0.6" : "fair coin") : null, color, width: 1.3, opacity: 0.7, data: d, nohover: true });
              }
            }
            series.push({ label: "drift of ±KL per flip", color: "var(--ink-3)", dash: "5 4", data: [[0, 0], [400, 400 * klBern(0.6, 0.5)]], nohover: true });
            series.push({ label: null, color: "var(--ink-3)", dash: "5 4", data: [[0, 0], [400, -400 * klBern(0.5, 0.6)]], nohover: true });
            chart(el, { height: 240, hover: false, x: { min: 0, max: 400, label: "flips" }, y: { min: -25, max: 25, label: "log likelihood ratio, biased : fair" }, series });
          },
          takeaway: "KL divergence is the expected log-likelihood ratio per observation.",
        },
      ],
    },
    {
      id: "ignorantmonty",
      title: "Monty Hall with a host who doesn't know",
      level: 3,
      prompt: () => T`There are $100$ doors, one hiding a car. You pick door $1$. The host doesn't know where the car is. He opens $98$ of the other doors at random, and by luck all of them show goats. What is the probability that the car is behind the one other door still closed?`,
      answer: {
        type: "number",
        value: () => 0.5,
        traps: [{ value: () => 0.99, say: "That's when the host knows where the car is and avoids it on purpose. Here the goats were luck." }],
      },
      hints: [
        T`Compare the two hypotheses still possible, car behind door $1$ and car behind the remaining door $d$. Both have prior $\frac1{100}$.`,
        T`Opening $98$ of the $99$ other doors at random is the same as choosing which one to leave closed. If the car is behind door $1$, every choice reveals only goats. If it's behind $d$, the host must happen to leave $d$ closed.`,
      ],
      solution: () => T`If the car is behind door $1$, the observation "door $d$ left closed, all goats" has probability $\frac1{99}$. If it's behind $d$, the same observation also has probability $\frac1{99}$. Equal priors and equal likelihoods give $\tfrac12$. The goats carry no information about your door because the host wasn't choosing them. With a host who knows, the observation is certain under "car behind $d$" and has probability $\frac1{99}$ under "car behind $1$", which gives $\frac{99}{100}$. The same evidence means different things depending on how it was generated.`,
      takeaway: "Likelihoods depend on how the data were produced, not just on what was seen.",
      check: (p, r) => { let stay = 0, other = 0; for (let t = 0; t < 400000; t++) { const car = Math.floor(r() * 100); const closed = 1 + Math.floor(r() * 99); if (car !== 0 && car !== closed) continue; if (car === 0) stay++; else other++; } return { value: other / (stay + other), tol: 0.03 }; },
    },
  ],
};
