import { binomLogPmf, klBern, rng as makeRng } from "../num.js?v=b72e1a2f49b1";
import { fmtTex as N, fmt } from "../format.js?v=b72e1a2f49b1";
import { chart } from "../plot.js?v=b72e1a2f49b1";
import { curves, pairedBars } from "../viz/pics.js?v=b72e1a2f49b1";
import { controls, stats } from "../widgets.js?v=b72e1a2f49b1";

const T = String.raw;

// TV between Bin(n, p) and Bin(n, q), exactly
function tvBinom(n, p, q) {
  let s = 0;
  for (let k = 0; k <= n; k++) s += Math.abs(Math.exp(binomLogPmf(n, p, k)) - Math.exp(binomLogPmf(n, q, k)));
  return s / 2;
}
// Bhattacharyya coefficient of two Bernoullis; Hellinger^2 = 1 - BC
const bcBern = (p, q) => Math.sqrt(p * q) + Math.sqrt((1 - p) * (1 - q));

// The loaded die: Pr[6] = s, the other faces share the rest equally.
function dieTV(s, rolls) {
  // the number of sixes is sufficient: given it, both dice are uniform on the non-six faces
  const pmf = (q, k) => Math.exp(binomLogPmf(rolls, q, k));
  let t = 0;
  for (let k = 0; k <= rolls; k++) t += Math.abs(pmf(s, k) - pmf(1 / 6, k));
  return t / 2;
}
const frac6 = (s) => (s === 1 / 3 ? "1/3" : "1/2");

export default {
  id: "tv",
  name: "Total variation & distinguishers",
  short: "TV distance",
  area: "info",
  blurb: "How well can any test tell two distributions apart? Total variation, couplings and earth-mover distance, Hellinger and KL, sample complexity, and the Fourier view.",
  seeAlso: ["info", "fourier", "chernoff", "poisson"],
  learn: {
    intro: T`The total variation distance between distributions $P$ and $Q$ on the same space $\Omega$ is
    $$\TV(P, Q) = \max_{A \subseteq \Omega}\,|P(A) - Q(A)| = \tfrac12\sum_{x \in \Omega}|P(x) - Q(x)|.$$
    The maximum is over **events** $A$, which are sets of outcomes, and $P(A) = \sum_{x \in A}P(x)$ is the probability that a sample from $P$ lands in $A$. Its meaning is operational. It is the **best advantage of any distinguisher**. Given one sample, drawn from $P$ or $Q$ with equal probability, the best possible guess is right with probability $\tfrac12 + \tfrac12\TV(P,Q)$, and no test, however clever or computationally expensive, does better. That is why cryptography, pseudorandomness, property testing and lower bounds all speak in TV.

    Three tools make TV usable. **Couplings** show that $\TV(P, Q)$ is the smallest possible $\Pr[X \ne Y]$ over joint distributions with $X \sim P$ and $Y \sim Q$, which makes TV the earth-mover distance when every move costs $1$. **Data processing** says no function of the sample can increase TV. And **other divergences** help with many samples, because TV of $n$ independent samples is awkward to compute while Hellinger distance and KL divergence tensorize and sandwich TV. Finally, for distributions on $\{0,1\}^n$, the **Fourier view** bounds TV to uniform by the biases of parities.`,
    facts: [
      { name: "Two definitions, one distance", tex: T`$$\TV(P,Q) = \max_{A \subseteq \Omega} |P(A) - Q(A)| = \tfrac12\|P - Q\|_1 = \max_{f : \Omega \to [0,1]}\big|\E_P[f] - \E_Q[f]\big|$$`, when: T`Here $A$ ranges over events, sets of outcomes. The maximizing event is $A = \{x : P(x) > Q(x)\}$, so the best test guesses "$P$" exactly when the likelihood ratio favours it.` },
      { name: "Coupling", tex: T`$$|P(A) - Q(A)| \le \Pr[X \ne Y] \ \text{ for every event } A \subseteq \Omega, \qquad \TV(P, Q) = \min_{(X,Y):\ X\sim P,\ Y\sim Q}\Pr[X \ne Y]$$`, when: T`The inequality holds for every coupling of $X \sim P$ and $Y \sim Q$ (proof below). The maximal coupling makes $X = Y$ with probability $\sum_x\min(P(x), Q(x)) = 1 - \TV(P, Q)$, so the minimum is attained.` },
      { name: "Earth-mover distance", tex: T`$$W_d(P, Q) = \min_{(X,Y)}\E[d(X, Y)], \qquad W_d = \TV \text{ when } d(x, y) = \one[x \ne y]$$`, when: T`Transport plans are couplings, so under the metric that charges $1$ for every move the cost is $\Pr[X \ne Y]$. If distinct points are between $\delta$ and $D$ apart, then $\delta\,\TV \le W_d \le D\,\TV$.` },
      { name: "Data processing and hybrids", tex: T`$$\TV(f(X), f(Y)) \le \TV(X, Y), \qquad \TV(P_1\otimes\cdots\otimes P_n,\ Q_1\otimes\cdots\otimes Q_n) \le \sum_i \TV(P_i, Q_i)$$`, when: T`Here $P_1\otimes\cdots\otimes P_n$ is the distribution of independent samples, one from each $P_i$. The second inequality is the hybrid argument, which changes one coordinate at a time.` },
      { name: "Sandwiches", tex: T`$$H^2 \le \TV \le \sqrt{1 - (1 - H^2)^2} \le \sqrt2\,H, \qquad \TV \le \sqrt{\tfrac12\KL(P\|Q)}\ \ \text{(Pinsker)}$$`, when: T`Here $H^2(P,Q) = 1 - \sum_x\sqrt{P(x)Q(x)}$ is the squared Hellinger distance, and $P^{\otimes n}$ is the distribution of $n$ independent samples from $P$. They tensorize, with $1 - H^2(P^{\otimes n}, Q^{\otimes n}) = (1 - H^2(P,Q))^n$ and $\KL(P^{\otimes n}\|Q^{\otimes n}) = n\KL(P\|Q)$.` },
      { name: "Fourier view on the cube", tex: T`$$\tfrac12\max_{S\ne\emptyset}|\hat\mu(S)| \;\le\; \TV(\mu, U) \;\le\; \tfrac12\Big(\sum_{S\ne\emptyset}\hat\mu(S)^2\Big)^{1/2}, \qquad \hat\mu(S) = \E_{x\sim\mu}\big[(-1)^{\sum_{i\in S}x_i}\big]$$`, when: T`$\hat\mu(S)$ is the bias of the parity of the bits in $S$. By Vazirani's XOR lemma, if every bias is at most $\eps$ then $\TV(\mu, U) \le \tfrac12\,2^{n/2}\eps$.` },
    ],
    sections: [
      {
        title: "Worked example, one pair three ways",
        body: T`Take $P = (\tfrac12, \tfrac13, \tfrac16)$ and $Q = (\tfrac13, \tfrac13, \tfrac13)$ on three outcomes.

        <ul>
          <li><b>As a sum.</b> $\TV = \tfrac12\big(\tfrac16 + 0 + \tfrac16\big) = \tfrac16$.</li>
          <li><b>As a test.</b> Guess $P$ on outcome $1$, $Q$ on outcome $3$, and either on outcome $2$. That is right with probability $\tfrac12 + \tfrac12\cdot\tfrac16 = \tfrac{7}{12}$, and nothing does better.</li>
          <li><b>As a coupling.</b> Let $X$ and $Y$ agree as much as possible. They can share $\min(P(x), Q(x))$ on each outcome, which adds up to $\tfrac13 + \tfrac13 + \tfrac16 = \tfrac56$, so they disagree with probability $\tfrac16$.</li>
          <li><b>Through KL.</b> $\KL(P\|Q) = \tfrac12\ln\tfrac32 + \tfrac16\ln\tfrac12 \approx 0.087$ nats, and Pinsker gives $\TV \le \sqrt{0.044} \approx 0.21$, a valid but loose bound on $\tfrac16 \approx 0.17$.</li>
        </ul>`,
      },
      {
        title: T`Why the best event gives half of $\|P - Q\|_1$`,
        body: T`Write $\Delta(x) = P(x) - Q(x)$, and split any number into its positive and negative parts, $t^+ = \max(t, 0)$ and $t^- = \max(-t, 0)$, so that $t = t^+ - t^-$ and $|t| = t^+ + t^-$.

        For an event $A$, $P(A) - Q(A) = \sum_{x \in A}\Delta(x)$. Outcomes with $\Delta(x) > 0$ add to this and outcomes with $\Delta(x) < 0$ subtract, so it is largest when $A$ holds exactly the first kind, $A^* = \{x : P(x) > Q(x)\}$. That gives
        $$\max_A\,\big(P(A) - Q(A)\big) = \sum_x\Delta(x)^+.$$
        The other sign, $Q(A) - P(A)$, is largest on the complement of $A^*$, where it equals $\sum_x\Delta(x)^-$. These two sums are equal. Their difference is $\sum_x\Delta(x)$, which is $1 - 1 = 0$ because both distributions add up to $1$. They also add up to $\sum_x|\Delta(x)| = \|P - Q\|_1$. Two equal numbers that add up to $\|P - Q\|_1$ are each half of it, so with either sign
        $$\max_A|P(A) - Q(A)| = \tfrac12\|P - Q\|_1.$$
        In earth-mover terms, $\Delta^+$ is the sand $P$ has to spare and $\Delta^-$ is the sand $Q$ is missing. The spare sand exactly fills the gaps, and $\|P - Q\|_1$ counts every unit that moves twice, once where it leaves and once where it arrives. That is where the $\tfrac12$ comes from, and it is why TV is the earth-mover distance below.`,
      },
      {
        title: "Why no test does better",
        body: T`A randomized test outputs "P" with probability $f(x) \in [0,1]$ on sample $x$. With equal priors its success probability is $\tfrac12\E_P[f] + \tfrac12\E_Q[1 - f] = \tfrac12 + \tfrac12(\E_P[f] - \E_Q[f])$. The difference $\E_P[f] - \E_Q[f] = \sum_x f(x)(P(x) - Q(x))$ is maximized by $f = \one[P(x) > Q(x)]$, giving $\sum_{x: P > Q}(P(x) - Q(x)) = \TV(P, Q)$ by the section above. The optimal test is the likelihood ratio test. No cleverness is needed, only knowledge of $P$ and $Q$.`,
      },
      {
        title: "The coupling inequality, and why it's tight",
        body: T`Take any joint distribution of $X \sim P$ and $Y \sim Q$, and any event $A$. Split each probability by whether $X$ and $Y$ agree.
        $$P(A) - Q(A) = \Pr[X \in A] - \Pr[Y \in A] = \Pr[X \in A,\, X \ne Y] - \Pr[Y \in A,\, X \ne Y] \le \Pr[X \ne Y].$$
        The outcomes with $X = Y$ cancel, because there $X \in A$ exactly when $Y \in A$. What's left is at most $\Pr[X \in A, X \ne Y] \le \Pr[X \ne Y]$. Swapping the roles of $X$ and $Y$ bounds $Q(A) - P(A)$ the same way, so
        $$|P(A) - Q(A)| \le \Pr[X \ne Y] \quad \text{for every coupling and every event } A.$$
        Taking the best $A$ gives $\TV(P, Q) \le \Pr[X \ne Y]$. For two Bernoullis, $A = \{1\}$ gives $$\Pr[X \ne Y] \ge \big|\Pr[X = 1] - \Pr[Y = 1]\big|.$$

        The **maximal coupling** shows the bound can't be improved. With probability $\sum_x\min(P(x), Q(x)) = 1 - \TV(P, Q)$, draw one value from the overlap $\min(P, Q)$, normalized, and set both $X$ and $Y$ to it. Otherwise draw $X$ from the normalized excess $(P - Q)^+$ and $Y$ from $(Q - P)^+$. Those two have disjoint supports, so $X \ne Y$ exactly in the second case, and $\Pr[X \ne Y] = \TV(P, Q)$. You can check that $X$ and $Y$ have the right marginals by adding the two cases.`,
      },
      {
        title: "TV is earth-mover distance",
        body: T`Think of $P$ as a pile of sand on the points of $\Omega$ and $Q$ as the shape you want. Moving one unit of sand from $x$ to $y$ costs $d(x, y)$ for some metric $d$. A **transport plan** says how much sand $\pi(x, y)$ goes from each $x$ to each $y$. Everything at $x$ has to go somewhere, and everything $y$ needs has to come from somewhere, so
        $$\sum_y \pi(x, y) = P(x), \quad \sum_x \pi(x, y) = Q(y).$$
        Those are exactly the conditions for $\pi(x, y) = \Pr[X = x, Y = y]$ to be a coupling of $X \sim P$ and $Y \sim Q$, and the cost of the plan is $\sum_{x,y}\pi(x, y)\,d(x, y) = \E[d(X, Y)]$. The **earth-mover distance**, also called the Wasserstein-1 distance, is the cheapest plan,
        $$W_d(P, Q) = \min_{(X, Y)}\E[d(X, Y)].$$
        Now charge $1$ for every move, $d(x, y) = \one[x \ne y]$. Then $\E[d(X, Y)] = \Pr[X \ne Y]$, and the coupling inequality and the maximal coupling above give
        $$W_{\one[x \ne y]} = \min\Pr[X \ne Y] = \TV(P, Q).$$
        In sand terms, the overlap $\min(P(x), Q(x))$ can stay where it is for free, so the sand that must move is the excess $\sum_x(P(x) - Q(x))^+ = \TV(P, Q)$, and each unit of it costs $1$ wherever it goes.

        The same argument compares TV with earth-mover distance for any metric. If any two distinct points are at least $\delta$ and at most $D$ apart, then $\delta\,\one[x \ne y] \le d(x, y) \le D\,\one[x \ne y]$. Every coupling has $\E[d(X, Y)] \ge \delta\Pr[X \ne Y] \ge \delta\,\TV(P, Q)$, and the maximal coupling has $\E[d(X, Y)] \le D\Pr[X \ne Y] = D\,\TV(P, Q)$. So
        $$\delta\,\TV(P, Q) \le W_d(P, Q) \le D\,\TV(P, Q).$$
        For the worked example's pair on the points $0, 1, 2$ of a line, with $d(x, y) = |x - y|$, the excess $\tfrac16$ at $0$ has to reach $2$, so $W_d = 2\cdot\tfrac16 = \tfrac13$ while $\TV = \tfrac16$. The gap can be huge. Point masses at $0$ and at $\eps$ have $\TV = 1$, since one sample tells them apart, but $W_d = \eps$. TV ignores geometry and earth-mover distance measures it.`,
      },
      {
        title: "Why more samples help slowly",
        body: T`TV doesn't behave well under products, and $\TV(P^{\otimes 2}, Q^{\otimes 2})$ is not a simple function of $\TV(P,Q)$. Hellinger affinity does behave well, since $$\sum_{x,y}\sqrt{P(x)P(y)Q(x)Q(y)} = \Big(\sum_x\sqrt{P(x)Q(x)}\Big)^2.$$ For coins with biases $\tfrac12$ and $\tfrac12 + \eps$, $H^2 \approx \eps^2/2$, so $n$ flips have $1 - H^2_n \approx e^{-n\eps^2/2}$. The distributions become distinguishable exactly when $n \gtrsim 1/\eps^2$, which is the source of the ubiquitous $\Theta(1/\eps^2)$ sample complexity.`,
      },
      {
        title: "The Fourier view, biases of parities",
        body: T`Write $\mu$ for a distribution on $\{0,1\}^n$ and $U$ for uniform. Each parity $\chi_S(x) = (-1)^{\sum_{i\in S}x_i}$ is a $\pm1$-valued test, and $|\E_\mu[\chi_S] - \E_U[\chi_S]| = |\hat\mu(S)|$, so $\TV \ge \tfrac12|\hat\mu(S)|$ for every $S \ne \emptyset$. Conversely, by Cauchy–Schwarz and Parseval,
        $$\|\mu - U\|_1 = 2^n\,\E_x\big[|\mu(x) - 2^{-n}|\big] \le 2^n\sqrt{\E_x\big[(\mu(x) - 2^{-n})^2\big]} = \Big(\sum_{S\ne\emptyset}\hat\mu(S)^2\Big)^{1/2}.$$
        So "every parity is nearly unbiased" implies "nearly uniform", losing a $2^{n/2}$ factor in the worst case. That loss is why small-bias spaces fool linear tests but not all tests, and why $\eps$ must be below $2^{-n/2}$ for full pseudorandomness.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Advantage or success probability?</b> The best success probability is $\tfrac12 + \tfrac12\TV$. TV itself is the advantage over a coin flip, doubled.</li>
          <li><b>The half.</b> $\TV = \tfrac12\sum_x|P(x) - Q(x)|$, so the full $\ell_1$ distance is twice TV.</li>
          <li><b>Products.</b> TV of $n$ samples is not $n$ times TV of one. The hybrid bound $n\cdot\TV$ is an upper bound that is only useful when it is already small.</li>
          <li><b>Units in Pinsker.</b> $\TV \le \sqrt{\KL/2}$ uses KL in nats.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Telling two coins apart",
      caption: T`Flip a coin $n$ times. It is fair or has bias $\tfrac12 + \eps$. The bars are the two distributions of the number of heads, and their overlap is $1 - \TV$. Increase $n$ and watch TV climb from near $0$ to near $1$ around $n \approx 1/\eps^2$, with the Hellinger sandwich bracketing it and the hybrid bound $n\eps$ useless almost immediately.`,
      mount(el) {
        let eps = 0.05, n = 100;
        controls(el, [
          { id: "eps", type: "range", label: "bias ε", min: 0.01, max: 0.2, step: 0.005, value: eps, fmt: (v) => v.toFixed(3) },
          { id: "n", type: "range", label: "flips n", min: 1, max: 20000, log: true, int: true, value: n, fmt: (v) => fmt(v) },
        ], (v) => { eps = v.eps; n = v.n; draw(); });
        const c = chart(el, { height: 240, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [
          { id: "tv", label: "TV, exactly" },
          { id: "hel", label: "Hellinger sandwich" },
          { id: "pin", label: "Pinsker √(n·KL/2)" },
          { id: "hyb", label: "Hybrid bound nε" },
          { id: "guess", label: "Best guess succeeds" },
        ]);
        function draw() {
          const q = 0.5 + eps, mu = n / 2, sd = Math.sqrt(n) / 2;
          const lo = Math.max(0, Math.floor(mu - 4 * sd)), hi = Math.min(n, Math.ceil(n * q + 4 * sd));
          const step = Math.max(1, Math.round((hi - lo) / 120));
          const a = [], b = [];
          for (let k = lo; k <= hi; k += step) {
            a.push([k, Math.exp(binomLogPmf(n, 0.5, k))]);
            b.push([k, Math.exp(binomLogPmf(n, q, k))]);
          }
          const top = Math.max(...a.map((d) => d[1]), ...b.map((d) => d[1]));
          c.update({
            x: { min: lo - 0.6 * step, max: hi + 0.6 * step, label: "number of heads", name: "heads", int: true },
            y: { min: 0, max: top * 1.15, label: "probability" },
            series: [
              { label: "fair coin", color: "var(--s1)", type: step > 1 ? "area" : "bars", group: 0, groups: 2, step: 1, data: a },
              { label: `bias ½ + ${eps.toFixed(3)}`, color: "var(--s2)", type: step > 1 ? "area" : "bars", group: 1, groups: 2, step: 1, data: b },
            ],
          });
          const tv = tvBinom(n, 0.5, q), bcn = Math.pow(bcBern(0.5, q), n);
          st.update({
            tv: fmt(tv, 3),
            hel: `${fmt(1 - bcn, 3)} – ${fmt(Math.sqrt(1 - bcn * bcn), 3)}`,
            pin: fmt(Math.sqrt((n * klBern(0.5, q)) / 2), 3),
            hyb: fmt(n * eps, 3),
            guess: fmt(0.5 + tv / 2, 3),
          });
        }
        draw();
      },
    },
    thumbs: [
      T`TV is about the best test, not a particular one. To show two things are hard to tell apart, bound TV. To show they're easy, exhibit a test.`,
      T`Distinguishing a bias of $\eps$ takes $\Theta(1/\eps^2)$ samples. That's the price of averaging away noise of size $1/\sqrt n$.`,
      T`For products, convert TV to Hellinger or KL, tensorize, and convert back. The hybrid bound $n\cdot\TV$ is fine only when it's already small.`,
      T`Small bias for every parity means close to uniform only up to a $2^{n/2}$ factor, which is why $\eps$-biased spaces fool linear tests but not arbitrary ones.`,
    ],
    uses: [
      T`<b>Cryptography.</b> Indistinguishability and the hybrid argument, and statistical versus computational distance.`,
      T`<b>Lower bounds.</b> Le Cam's method, the sample complexity of testing, and query lower bounds via indistinguishable input distributions.`,
      T`<b>Pseudorandomness.</b> $\eps$-biased spaces, $k$-wise independence, and extractors, whose output is close to uniform in TV.`,
      T`<b>Markov chains.</b> The mixing time is the time until the chain is within TV $\tfrac14$ of stationarity, and couplings bound it.`,
    ],
    refs: [
      { title: "Markov Chains and Mixing Times", by: "David Levin, Yuval Peres and Elizabeth Wilmer", year: 2017, url: "https://pages.uoregon.edu/dlevin/MARKOV/", note: T`Chapter 4 introduces total variation and coupling, with the proofs given here and their use for mixing times.` },
      { title: "Information Theory, From Coding to Learning", by: "Yury Polyanskiy and Yihong Wu", year: 2025, url: "https://people.lids.mit.edu/yp/homepage/data/itbook-export.pdf", note: T`The chapters on $f$-divergences cover total variation, Hellinger and KL, the inequalities between them and how they tensorize.` },
      { title: "A Survey on Distribution Testing", by: "Clément Canonne", year: 2020, url: "https://theoryofcomputing.org/articles/gs009/", note: T`Shows how these distances set the number of samples needed to test properties of distributions.` },
    ],
  },

  problems: [
    {
      id: "die",
      title: "Fair or loaded?",
      level: 1,
      gen: (r) => ({ s: r.pick([1 / 3, 1 / 2]) }),
      prompt: (p) => T`A die is either fair or loaded so that it shows $6$ with probability $${frac6(p.s)}$, with the other five faces equally likely. Each die is equally likely a priori. You see one roll. What is the best possible probability of guessing correctly which die it is?`,
      answer: {
        type: "number", tol: 0.002, value: (p) => 0.5 + dieTV(p.s, 1) / 2,
        traps: [{ value: (p) => dieTV(p.s, 1), say: T`That's the total variation distance, which is the <i>advantage</i>. The success probability is $\tfrac12 + \tfrac12\TV$.` }],
      },
      hints: [
        T`Compute $\TV = \tfrac12\sum_x|P(x) - Q(x)|$ over the six faces.`,
        T`The best test guesses "loaded" exactly on the outcomes that are more likely under the loaded die, and it succeeds with probability $\tfrac12 + \tfrac12\TV$.`,
      ],
      solution: (p) => {
        const other = (1 - p.s) / 5, tv = dieTV(p.s, 1);
        return T`The loaded die has $\Pr[6] = ${frac6(p.s)}$ and $${N(other, 3)}$ for each other face, and the fair die has $\tfrac16$ each. So
        $$\TV = \tfrac12\Big(\big|${frac6(p.s)} - \tfrac16\big| + 5\big|${N(other, 3)} - \tfrac16\big|\Big) = ${N(tv, 4)},$$
        and the best guess is right with probability $\tfrac12 + \tfrac12\cdot${N(tv, 4)} = ${N(0.5 + tv / 2, 4)}$. The test says "loaded" if you see a $6$ and "fair" otherwise. The two halves of the sum are equal, because the excess on $\{6\}$ is exactly matched by the deficit on the other faces.`;
      },
      takeaway: T`The best one-shot success probability is $\tfrac12 + \tfrac12\TV$, achieved by the likelihood ratio test.`,
      followups: [
        {
          id: "die-two",
          title: "Two rolls",
          teaser: "Does a second roll double your advantage?",
          level: 2,
          prompt: (p) => T`Now you see two independent rolls of the same die. What is the best possible probability of guessing correctly?`,
          answer: {
            type: "number", tol: 0.002, value: (p) => 0.5 + dieTV(p.s, 2) / 2,
            traps: [{ value: (p) => 0.5 + dieTV(p.s, 1), say: "That doubles the one-roll advantage. TV doesn't add up like that." }],
          },
          hints: [
            T`Only the number of sixes matters. Given it, both dice are uniform over the non-six faces.`,
            (p) => T`So compare the number of sixes, $\Bin(2, ${frac6(p.s)})$ against $\Bin(2, \tfrac16)$. Compute their TV and use $\tfrac12 + \tfrac12\TV$.`,
          ],
          solution: (p) => {
            const tv2 = dieTV(p.s, 2), q = p.s;
            return T`The number of sixes $K$ is a sufficient statistic, so the TV of the two-roll distributions equals the TV of $K$. The loaded die gives $(${N((1 - q) ** 2, 3)}, ${N(2 * q * (1 - q), 3)}, ${N(q * q, 3)})$ for $K = 0, 1, 2$, and the fair die gives $(\tfrac{25}{36}, \tfrac{10}{36}, \tfrac{1}{36})$. Half the $\ell_1$ distance is $${N(tv2, 4)}$, so the best success probability is $${N(0.5 + tv2 / 2, 4)}$, less than the $${N(0.5 + dieTV(p.s, 1), 4)}$ you'd get by doubling the advantage.

            In general $\TV(P^{\otimes n}, Q^{\otimes n}) \le n\,\TV(P,Q)$, but the truth grows more slowly, and it can never exceed $1$. Samples help like $\sqrt n$ at first (the $1/\eps^2$ law), not like $n$.`;
          },
          visual: (el, p) => {
            const rolls = [1, 2, 3, 4, 6, 8, 12, 16, 24, 32];
            chart(el, {
              height: 210,
              x: { min: 0, max: 33, label: "rolls", name: "rolls", int: true },
              y: { min: 0, max: 1.05, label: "TV between n rolls of the two dice" },
              series: [
                { label: "TV exactly", color: "var(--s1)", type: "dots", data: rolls.map((k) => [k, dieTV(p.s, k)]) },
                { label: "hybrid bound n·TV", color: "var(--ink-3)", dash: "5 4", data: rolls.map((k) => [k, Math.min(1.05, k * dieTV(p.s, 1))]) },
              ],
            });
          },
          takeaway: T`TV is subadditive over independent samples, and usually far below $n\cdot\TV$.`,
        },
      ],
    },

    {
      id: "coupling",
      title: "The best coupling",
      level: 1,
      gen: (r) => r.pick([[0.3, 0.5], [0.1, 0.4], [0.25, 0.75]].map(([a, b]) => ({ a, b }))),
      prompt: (p) => T`$X \sim \Ber(${p.a})$ and $Y \sim \Ber(${p.b})$ can be jointly distributed however you like. What is the smallest possible $\Pr[X \ne Y]$?`,
      answer: { type: "number", tol: 0.002, value: (p) => p.b - p.a, traps: [{ value: (p) => p.a * (1 - p.b) + p.b * (1 - p.a), say: "That's for independent X and Y. You may correlate them." }] },
      hints: [
        (p) => T`Try a shared source of randomness. Draw $U$ uniform on $[0,1]$ and set $X = \one[U < ${p.a}]$ and $Y = \one[U < ${p.b}]$.`,
        (p) => T`With that coupling, $X \ne Y$ exactly when $${p.a} \le U < ${p.b}$. No coupling can do better than $|\Pr[X = 1] - \Pr[Y = 1]|$.`,
      ],
      solution: (p) => T`With a shared uniform $U$, $X \ne Y$ exactly when $${p.a} \le U < ${p.b}$, which has probability $${N(p.b - p.a, 3)}$. No coupling does better, by the coupling inequality with $A = \{1\}$, proved in the explainer, which gives $\Pr[X \ne Y] \ge |\Pr[X = 1] - \Pr[Y = 1]| = ${N(p.b - p.a, 3)}$. In general $\min\Pr[X \ne Y] = \TV(P, Q)$, and the optimal coupling agrees on the overlap $\min(P(x), Q(x))$.`,
      takeaway: "TV is the smallest disagreement probability over all couplings.",
      followups: [
        {
          id: "coupling-poisson",
          title: "Coupling a coin with a Poisson",
          teaser: "The coupling behind the Poisson approximation.",
          level: 2,
          gen: (r, p) => ({ ...p, q: r.pick([0.1, 0.05]) }),
          prompt: (p) => T`What is $\TV(\Ber(${p.q}), \Poi(${p.q}))$? Le Cam's bound for sums of Bernoullis comes from adding these up.`,
          answer: { type: "number", approx: true, tol: 0.01, value: (p) => p.q * (1 - Math.exp(-p.q)) },
          hints: [
            T`Compare the two pmfs at $0$, at $1$, and on $\{2, 3, \dots\}$.`,
            T`TV is the total amount by which one pmf exceeds the other. The Bernoulli exceeds the Poisson only at $1$, by $p - pe^{-p}$.`,
          ],
          solution: (p) => T`At $0$ the values are $1 - p$ and $e^{-p}$, and the Poisson is larger by $e^{-p} - 1 + p$. At $1$ they are $p$ and $pe^{-p}$, and the Bernoulli is larger by $p(1 - e^{-p})$. Beyond that the Poisson has $1 - e^{-p} - pe^{-p}$ and the Bernoulli $0$. The total excess of the Bernoulli is $p(1 - e^{-p}) = ${N(p.q * (1 - Math.exp(-p.q)), 3)} \le p^2$. Couple each $\Ber(p_i)$ with a $\Poi(p_i)$ so that they disagree with probability at most $p_i^2$. Then the sums disagree with probability at most $\sum_i p_i^2$, which is Le Cam's theorem.`,
          takeaway: T`Couple coordinate by coordinate, then union bound, to get $\TV(\sum\Ber(p_i), \Poi(\sum p_i)) \le \sum p_i^2$.`,
        },
      ],
    },

    {
      id: "hybrid",
      title: "A hybrid argument",
      level: 1,
      gen: (r) => ({ n: r.pick([100, 1000]), e: r.pick([6, 9]) }),
      prompt: (p) => T`Each of $${p.n}$ independent random strings is within total variation $10^{-${p.e}}$ of uniform. How far, at most, is the whole tuple of $${p.n}$ strings from uniform?`,
      answer: { type: "number", tol: 0.002, value: (p) => p.n * 10 ** -p.e },
      hints: [
        (p) => T`Swap the strings for truly uniform ones, one at a time. Each swap changes the distribution by at most $10^{-${p.e}}$ in TV.`,
        T`Add up the steps with the triangle inequality.`,
      ],
      solution: (p) => T`Take hybrids $H_0, \dots, H_{${p.n}}$, where $H_i$ has the first $i$ strings uniform. Consecutive hybrids differ in one independent coordinate, so $\TV(H_{i-1}, H_i) \le 10^{-${p.e}}$, and the triangle inequality gives $\TV(H_0, H_{${p.n}}) \le ${p.n}\cdot 10^{-${p.e}} = ${N(p.n * 10 ** -p.e)}$. This is the pattern behind every "a polynomial number of samples doesn't help" argument in cryptography, since negligible times polynomial is negligible.`,
      takeaway: "The hybrid argument changes one piece at a time and adds up with the triangle inequality.",
      followups: [
        {
          id: "data-processing",
          title: "Post-processing can't help",
          teaser: "Could clever processing of the strings reveal more?",
          level: 1,
          prompt: () => T`You apply a (possibly randomized, possibly exponential-time) function $f$ to a sample before testing it. Compared with $\TV(X, Y)$, $\TV(f(X), f(Y))$ is`,
          answer: { type: "choice", options: () => ["always at most TV(X, Y)", "always at least TV(X, Y)", "can be either", "always equal"], correct: () => 0, why: [null, T`Take $f$ constant, and then $\TV(f(X), f(Y)) = 0$.`, T`Any test of $f(X)$ is a test of $X$ (first apply $f$).`, T`Take $f$ constant.`] },
          hints: [T`Any test you run on $f$'s output is also a test on the original sample. Just apply $f$ first.`],
          solution: () => T`Any test $g$ on $f$'s output gives the test $g \circ f$ on the original samples, so the best advantage after processing is at most the best before. This is the data processing inequality for TV, and KL, Hellinger and mutual information satisfy it too. It's why statistical security is "information-theoretic". No amount of computation extracts an advantage that isn't there.`,
          takeaway: "No function of the sample increases TV.",
        },
      ],
    },

    {
      id: "parity",
      title: "Even-parity strings",
      level: 1,
      gen: (r) => ({ n: r.pick([3, 10, 64]) }),
      prompt: (p) => T`Let $\mu$ be the uniform distribution on strings $x \in \{0,1\}^{${p.n}}$ with an even number of ones. What is $\TV(\mu, U)$, its distance from uniform?`,
      answer: { type: "number", tol: 0.001, value: () => 0.5 },
      hints: [
        T`$\mu$ is uniform on exactly half of the cube. Use $\max_A|\mu(A) - U(A)|$ with $A$ the set of even strings.`,
        T`$\mu$ gives the even strings probability $1$, and the uniform distribution gives them $\tfrac12$.`,
      ],
      solution: (p) => T`$\mu(\text{even}) = 1$ and $U(\text{even}) = \tfrac12$, so $\TV \ge \tfrac12$. In fact $\tfrac12\|\mu - U\|_1 = \tfrac12\big(2^{${p.n}-1}\cdot 2^{-${p.n}} + 2^{${p.n}-1}\cdot 2^{-${p.n}}\big) = \tfrac12$, since each even string has excess $2^{-${p.n}}$ and each odd string a deficit of $2^{-${p.n}}$.

      In the Fourier picture, every parity $\chi_S$ with $S \ne \emptyset, [n]$ has bias exactly $0$ under $\mu$, but $\chi_{[n]}$ has bias $1$. A single parity test exposes $\mu$ perfectly, even though $\mu$ is $(n-1)$-wise independent, meaning any $n - 1$ of its bits are uniform.`,
      takeaway: T`$\TV(\mu, U) \ge \tfrac12|\hat\mu(S)|$, so one biased parity is a distinguisher.`,
    },

    {
      id: "pinsker",
      title: "From KL to TV",
      level: 1,
      gen: (r) => ({ kl: r.pick([0.02, 0.08, 0.005]) }),
      prompt: (p) => T`Two distributions have $\KL(P\|Q) = ${p.kl}$ nats. What upper bound does Pinsker's inequality give on $\TV(P, Q)$?`,
      answer: { type: "number", tol: 0.002, value: (p) => Math.sqrt(p.kl / 2) },
      hints: [T`Pinsker's inequality says $\TV \le \sqrt{\KL/2}$, with KL in nats.`],
      solution: (p) => T`$\sqrt{${p.kl}/2} = ${N(Math.sqrt(p.kl / 2), 3)}$. For example $\KL(\Ber(0.6)\|\Ber(0.5)) \approx 0.0201$, and Pinsker gives $0.1003$ against the true $\TV = 0.1$, nearly tight for close distributions.`,
      takeaway: T`Pinsker says $\TV \le \sqrt{\KL/2}$, which is tight for nearby distributions.`,
      followups: [
        {
          id: "pinsker-n",
          title: "When Pinsker gives up",
          teaser: "KL adds over samples. When does Pinsker become useless?",
          level: 2,
          prompt: (p) => T`KL adds over independent samples, so $\KL(P^{\otimes n}\|Q^{\otimes n}) = n\cdot${p.kl}$. For which $n$ does Pinsker's bound on $\TV(P^{\otimes n}, Q^{\otimes n})$ reach $1$ and stop saying anything?`,
          answer: { type: "number", tol: 0.005, value: (p) => 2 / p.kl },
          hints: [
            T`Pinsker's bound for $n$ samples is $\sqrt{n\cdot\KL/2}$.`,
            T`Set it equal to $1$ and solve for $n$.`,
          ],
          solution: (p) => T`$\sqrt{n\cdot ${p.kl}/2} = 1$ at $n = ${N(2 / p.kl)}$. Beyond that Pinsker is vacuous, though the distributions keep getting further apart, and TV approaches $1$ exponentially fast. For that regime, use Hellinger ($\TV \ge 1 - BC^n$) or the Chernoff and Stein exponents, which say the error of the best test decays like $e^{-n\cdot\KL}$.`,
          takeaway: "Pinsker is for small TV. For TV near 1, use Hellinger or exponents.",
        },
      ],
    },

    {
      id: "coins",
      title: "How many flips to spot a biased coin?",
      level: 2,
      gen: (r) => ({ eps: r.pick([0.01, 0.02, 0.05]) }),
      prompt: (p) => T`A coin is either fair or has $\Pr[\text{heads}] = \tfrac12 + ${p.eps}$. Roughly how many flips do you need before some test tells them apart with success probability $0.9$?`,
      answer: {
        type: "choice",
        options: (p) => {
          const k = Math.round(Math.log10(1 / (p.eps * p.eps)));
          return [k - 2, k, k + 2, 2 * k].map((e) => T`about $10^{${e}}$`);
        },
        correct: () => 1,
        why: [T`With that few flips, the heads count has standard deviation $\tfrac12\sqrt n$, much larger than the shift $\eps n$.`, null, T`That many is more than enough, since the shift $\eps n$ is already many standard deviations.`, T`Far more than needed.`],
      },
      hints: [
        T`The number of heads has standard deviation about $\tfrac12\sqrt n$, and the two hypotheses shift its mean by $\eps n$. When does the shift exceed the noise?`,
        T`You need $\eps n \gtrsim \tfrac12\sqrt n$, so $n \gtrsim \frac{1}{4\eps^2}$, times a modest constant for success $0.9$.`,
      ],
      solution: (p) => T`The means differ by $\eps n$ and the standard deviation is about $\tfrac12\sqrt n$, so the hypotheses separate once $\eps n \gtrsim \sqrt n$, that is $n \gtrsim 1/\eps^2 = ${N(1 / (p.eps * p.eps))}$, and a constant multiple of that achieves success $0.9$. No test can do better than order $1/\eps^2$. The Hellinger affinity per flip is $1 - \Theta(\eps^2)$ and multiplies across flips, so after $n \ll 1/\eps^2$ flips the two distributions are still close in TV.`,
      takeaway: T`Distinguishing a bias of $\eps$ costs $\Theta(1/\eps^2)$ samples.`,
      followups: [
        {
          id: "coins-hellinger",
          title: "Hellinger, exactly",
          teaser: T`Make the $1/\eps^2$ precise with the Hellinger affinity.`,
          level: 2,
          prompt: (p) => T`The Bhattacharyya coefficient of the two coins is $BC = \sqrt{\tfrac12(\tfrac12 + \eps)} + \sqrt{\tfrac12(\tfrac12 - \eps)} \approx 1 - \eps^2/2$, and for $n$ independent flips it is $BC^n$. For $\eps = ${p.eps}$, about how many flips until $BC^n = \tfrac12$?`,
          answer: { type: "number", approx: true, tol: 0.02, value: (p) => Math.log(2) / -Math.log(bcBern(0.5, 0.5 + p.eps)) },
          hints: [
            T`$BC^n \approx (1 - \eps^2/2)^n \approx e^{-n\eps^2/2}$.`,
            T`Set $e^{-n\eps^2/2} = \tfrac12$ and take logs.`,
          ],
          solution: (p) => T`$n \approx \frac{2\ln 2}{\eps^2} = ${N((2 * Math.LN2) / (p.eps * p.eps))}$. Since $1 - BC^n \le \TV \le \sqrt{1 - BC^{2n}}$, at that point $\TV$ is between $0.5$ and $0.87$, a constant. Hellinger's product rule turns the one-sample quantity $\eps^2/2$ into the $n$-sample answer with no further work.`,
          visual: (el, p) => curves(el, {
            x: { min: 1, max: 40 / (p.eps * p.eps), log: true, label: "flips n" },
            y: { min: 0, max: 1.02, label: "TV between n flips of the two coins" },
            fns: [
              { label: "upper, √(1 − BC²ⁿ)", color: "var(--s2)", f: (n) => Math.sqrt(1 - Math.pow(bcBern(0.5, 0.5 + p.eps), 2 * n)) },
              { label: "lower, 1 − BCⁿ", color: "var(--s1)", f: (n) => 1 - Math.pow(bcBern(0.5, 0.5 + p.eps), n) },
            ],
            marks: [{ type: "vline", x: 1 / (p.eps * p.eps), label: "1/ε²", color: "var(--ink-3)", width: 1 }],
          }),
          takeaway: T`Hellinger tensorizes, with $BC(P^{\otimes n}, Q^{\otimes n}) = BC(P,Q)^n$.`,
        },
      ],
    },

    {
      id: "xor-lemma",
      title: "Slightly biased bits",
      level: 2,
      // 4δ²n stays small, so the hint's (1 + x)^n - 1 ≈ nx is accurate
      gen: (r) => r.pick([[100, 0.01], [25, 0.02], [400, 0.005], [36, 0.025]].map(([n, d]) => ({ n, d }))),
      prompt: (p) => T`Each of $n = ${p.n}$ independent bits is $1$ with probability $\tfrac12 + ${p.d}$. In $\pm1$ notation each bit has bias $\E[(-1)^{x_i}] = -2\delta$, so the parity of a set $S$ has bias $(-2\delta)^{|S|}$. Use the Fourier bound $\TV(\mu, U) \le \tfrac12\big(\sum_{S\ne\emptyset}\hat\mu(S)^2\big)^{1/2}$ to bound the distance from uniform.`,
      answer: { type: "number", approx: true, tol: 0.02, value: (p) => 0.5 * Math.sqrt(Math.pow(1 + 4 * p.d * p.d, p.n) - 1) },
      hints: [
        T`Each squared bias is $(4\delta^2)^{|S|}$, and $\sum_{S}\prod_{i\in S}a = (1 + a)^n$. So $\sum_{S\ne\emptyset}(4\delta^2)^{|S|} = (1 + 4\delta^2)^n - 1$.`,
        T`For small $x$, $(1 + x)^n - 1 \approx nx$.`,
        T`So the bound is about $\tfrac12\sqrt{4\delta^2 n} = \delta\sqrt n$.`,
      ],
      solution: (p) => {
        const s = Math.pow(1 + 4 * p.d * p.d, p.n) - 1;
        return T`$\sum_{S\ne\emptyset}(2\delta)^{2|S|} = (1 + 4\delta^2)^{n} - 1 \approx 4\delta^2 n = ${N(4 * p.d * p.d * p.n, 3)}$, and exactly $${N(s, 4)}$. So $\TV \le \tfrac12\sqrt{${N(s, 4)}} \approx ${N(0.5 * Math.sqrt(s), 3)}$, which is about $\delta\sqrt n$.

        Read it as a sample-complexity statement. The $n$ bits are $n$ flips of a coin with bias $\delta$, and they are hard to tell from fair until $\delta\sqrt n$ is a constant, that is until $n \approx 1/\delta^2$. That is the same law as the coin problem, now derived purely from Fourier coefficients.`;
      },
      takeaway: T`By Parseval and Cauchy–Schwarz, TV to uniform is at most $\tfrac12\sqrt{\sum_{S\ne\emptyset}\text{bias}_S^2}$.`,
      followups: [
        {
          id: "small-bias",
          title: "Small-bias spaces",
          teaser: "How small must every parity's bias be for full closeness to uniform?",
          level: 1,
          prompt: () => T`A distribution on $\{0,1\}^{20}$ has every nonempty parity's bias at most $\eps$ in absolute value. The XOR lemma gives $\TV(\mu, U) \le \tfrac12\,2^{n/2}\eps$. What $\eps$ makes this at most $0.01$?`,
          answer: { type: "number", tol: 0.01, value: () => 0.02 / 1024 },
          hints: [
            T`$2^{20/2} = 1024$.`,
            T`So you need $\tfrac12\cdot 1024\cdot\eps \le 0.01$.`,
          ],
          solution: () => T`$\tfrac12\cdot 1024\,\eps \le 0.01$ needs $\eps \le 0.02/1024 \approx ${N(0.02 / 1024, 3)}$. The $2^{n/2}$ loss is real. The uniform distribution on a random subset of size about $\eps^{-2}n$ is $\eps$-biased but supported on a tiny fraction of the cube, so it's far from uniform in TV. $\eps$-biased spaces (Naor–Naor, Alon–Goldreich–Håstad–Peralta) of size $\poly(n/\eps)$ fool every <i>linear</i> test, which is exactly what they're used for.`,
          takeaway: T`Small bias fools parities, and for TV you pay a $2^{n/2}$ factor.`,
        },
      ],
    },
    {
      id: "switching",
      title: "A random function or a random permutation?",
      level: 3,
      prompt: () => T`A black box computes either a uniformly random function or a uniformly random permutation on a set of $N = 2^{20} \approx 1.05\times10^6$ points. You query $1000$ distinct inputs and look at the outputs. What is the best possible advantage for telling the two cases apart, that is, the total variation distance between the two output distributions?`,
      answer: {
        type: "number", approx: true,
        value: () => { let q = 1; for (let i = 1; i < 1000; i++) q *= 1 - i / 2 ** 20; return 1 - q; },
        traps: [{ value: () => (1000 * 999) / 2 / 2 ** 20, say: T`That's the union bound $\binom{q}{2}/N$ from the switching lemma. It's only an upper bound, and here the exact distance is noticeably smaller.` }],
      },
      hints: [
        T`On distinct inputs, a random permutation gives a uniformly random sequence of distinct outputs, and a random function gives independent uniform outputs.`,
        T`So the permutation's output distribution is the function's conditioned on the event $A$ that all outputs are distinct. What is $\TV(P, P \mid A)$ for an event $A$?`,
      ],
      solution: () => T`Conditioning on $A$ raises each probability on $A$ by the factor $\frac1{P(A)}$ and removes all mass off $A$, so $\TV(P, P\mid A) = P(\bar A) = 1 - P(A)$. Here $P(A) = \prod_{i<1000}\big(1 - \frac iN\big) \approx e^{-\binom{1000}{2}/N} = e^{-0.476} \approx 0.621$, so the advantage is about $0.379$. The optimal test answers "function" exactly when some output repeats. Cryptographers usually quote the PRP/PRF switching lemma as the bound $\binom q2/N \approx 0.476$, which is the union bound on the same collision event.`,
      takeaway: "Conditioning P on an event A moves it by exactly 1 − P(A) in total variation.",
      check: (p, r) => { const N = 2 ** 20, seen = new Int32Array(N), m = 20000; let c = 0; for (let t = 1; t <= m; t++) for (let i = 0; i < 1000; i++) { const x = Math.floor(r() * N); if (seen[x] === t) { c++; break; } seen[x] = t; } return { value: c / m, tol: 0.04 }; },
    },
  ],
};
