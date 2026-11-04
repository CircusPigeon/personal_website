import { fmtTex as N, fmt } from "../format.js?v=f8acbc396660";
import { chart } from "../plot.js?v=f8acbc396660";
import { controls, stats } from "../widgets.js?v=f8acbc396660";

const T = String.raw;

// n i.i.d. uniform [0,1] values
const emax = (n) => n / (n + 1);
const thresholdValue = (n, t) => (1 - t ** n) * (1 + t) / 2; // accept the first value at least t
function dpValue(n) { let v = 0; for (let k = 0; k < n; k++) v = (1 - v * v) / 2 + v * v; return v; } // E[max(X, v)] = (1 + v^2)/2
const bestThreshold = (n) => { let b = 0, bt = 0; for (let i = 0; i <= 10000; i++) { const t = i / 10000, v = thresholdValue(n, t); if (v > b) { b = v; bt = t; } } return { t: bt, v: b }; };

export default {
  id: "stopping",
  name: "Prophet inequalities & Pandora's box",
  short: "Optimal stopping",
  area: "alg",
  blurb: "Stopping rules for random values seen one at a time. Backward induction, single-threshold prophet inequalities and their factor of 2, the secretary problem, and Pandora's box with Weitzman's reservation values.",
  seeAlso: ["einequalities", "mwu", "bandits", "games"],
  learn: {
    intro: T`Independent random values $X_1, \dots, X_n$ with known distributions arrive one at a time. After seeing each one you must accept it and stop, or reject it forever. A **prophet** who sees everything in advance gets $\E[\max_iX_i]$. How close can a stopping rule come?

    The best rule comes from **backward induction**. With one value left you take it, so its worth is $v_n = \E[X_n]$, and earlier you accept $X_i$ exactly when it beats $v_{i+1}$, the value of continuing. That is optimal but depends on all the distributions. The **prophet inequality** says something much simpler almost as good. A single threshold $\tau$, chosen so that $\Pr[\max_iX_i \ge \tau] = \tfrac12$, or simply $\tau = \tfrac12\E[\max_iX_i]$, already earns at least $\tfrac12\E[\max_iX_i]$, and no stopping rule beats $\tfrac12$ in the worst case.

    **Pandora's box** adds a cost to looking. Box $i$ costs $c_i$ to open and holds a random prize $X_i$. Weitzman found the optimal policy. Give each box a **reservation value** $\sigma_i$ solving $\E[(X_i - \sigma_i)^+] = c_i$, where $(x)^+ = \max(x, 0)$, open boxes in decreasing order of $\sigma_i$, and stop as soon as the best prize found beats the next box's $\sigma$. These ideas, a threshold or index per item, drive posted-price mechanisms, online matching and search with costly information.`,
    facts: [
      { name: "Backward induction", tex: T`$$v_n = \E[X_n], \qquad v_i = \E\big[\max(X_i, v_{i+1})\big], \qquad \text{accept } X_i \iff X_i \ge v_{i+1}$$`, when: T`$v_1$ is the value of the optimal stopping rule. The thresholds decrease as fewer chances remain.` },
      { name: "Prophet inequality", tex: T`$$\E[\text{single threshold}] \ge \tfrac12\,\E\Big[\max_iX_i\Big]$$`, when: T`Krengel and Sucheston, and Samuel-Cahn's threshold with $\Pr[\max_iX_i \ge \tau] = \tfrac12$. Kleinberg and Weinberg showed $\tau = \tfrac12\E[\max_iX_i]$ also works. The factor $\tfrac12$ is tight.` },
      { name: "Better orders", tex: T`$$\text{i.i.d.: } \approx 0.745\,\E[\max], \qquad \text{random order: } \ge \big(1 - \tfrac1e\big)\E[\max] \text{ with adaptive thresholds}$$`, when: T`Here i.i.d. means independent and identically distributed. The i.i.d. constant is by Correa, Foncea, Hoeksma, Oosterwijk and Vredeveld. The secretary problem, with unknown values in random order, gets $\frac1e$ of the chance of picking the best.` },
      { name: "Pandora's box", tex: T`$$\E\big[(X_i - \sigma_i)^+\big] = c_i, \qquad \text{open in decreasing } \sigma_i, \text{ stop once the best prize} \ge \text{the next } \sigma$$`, when: T`Weitzman. The reservation value $\sigma_i$ is the fixed prize that would make you indifferent about paying $c_i$ to open box $i$.` },
      { name: "Posted prices", tex: T`$$\text{a single posted price earns at least } \tfrac12 \text{ of the optimal welfare}$$`, when: T`Sell one item to buyers arriving in sequence by offering each the price $\tau$. That's the prophet inequality, and it extends to many items and matroid constraints.` },
    ],
    sections: [
      {
        title: "Worked example, why one half is tight",
        body: T`$X_1 = 1$ for sure, and $X_2 = \frac1\eps$ with probability $\eps$, else $0$.
        <ul>
          <li><b>The prophet.</b> Gets $\frac1\eps$ when $X_2$ is large and $1$ otherwise, so $\E[\max] = \eps\cdot\frac1\eps + (1 - \eps)\cdot1 = 2 - \eps$.</li>
          <li><b>Any stopping rule.</b> Either accepts $X_1 = 1$, or rejects it and gets $\E[X_2] = 1$. Either way it earns $1$.</li>
        </ul>
        So no rule beats $\frac{1}{2 - \eps}$ of the prophet, and as $\eps \to 0$ the ratio is $\tfrac12$. The trouble is that the big prize is rare and comes last, and to wait for it you must give up a sure thing.`,
      },
      {
        title: "Why a single threshold gets half",
        body: T`Let $p = \Pr[\text{some } X_i \ge \tau]$, the chance the rule accepts anything, and let $q_i$ be the chance that no value before $X_i$ reached $\tau$, which is at least $1 - p$. Split what the rule earns into $\tau$ for stopping and the excess over $\tau$.
        $$\begin{aligned}\E[\text{ALG}] &\ge p\tau + \sum_iq_i\,\E[(X_i - \tau)^+]\\ &\ge p\tau + (1 - p)\sum_i\E[(X_i - \tau)^+].\end{aligned}$$
        Meanwhile the prophet earns
        $$\E\Big[\max_iX_i\Big] \le \tau + \sum_i\E\big[(X_i - \tau)^+\big].$$ With $p = \tfrac12$ the first bound is exactly half of the second.`,
      },
      {
        title: "Pandora's box, worked",
        body: T`A box costs $c = 0.1$ to open and holds a prize uniform on $[0, 1]$. Its reservation value solves $\E[(X - \sigma)^+] = \frac{(1 - \sigma)^2}{2} = 0.1$, so $\sigma = 1 - \sqrt{0.2} \approx 0.553$.

        The meaning is this. If you already held a prize worth more than $0.553$, opening the box would cost more than it is expected to add, and if you held less, opening it would be worth it. Weitzman's theorem says that ranking boxes by this one number and stopping as soon as your best prize beats the next box's number is optimal, even though the boxes differ in costs and distributions. Kleinberg, Waggoner and Weyl turned the same index into simple auctions, and Gittins indices for bandits are the same idea over time.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Thresholds depend on the future, not the past.</b> In backward induction the threshold for $X_i$ is the value of continuing, $v_{i+1}$, not anything you've already seen.</li>
          <li><b>Prophet versus secretary.</b> Prophet inequalities know the distributions, in a fixed order. The secretary problem knows nothing but sees a random order.</li>
          <li><b>Reservation values aren't expected prizes.</b> A box with a low mean but a long right tail can have a high $\sigma$, and should be opened early.</li>
          <li><b>Half is the worst case.</b> On specific distributions, like i.i.d. ones, single thresholds do much better than $\tfrac12$.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "One threshold against the prophet",
      caption: T`$n$ prizes uniform on $[0, 1]$ arrive one at a time. Accepting the first prize at least $\tau$ earns $(1 - \tau^n)\frac{1 + \tau}{2}$ on average. The prophet earns $\frac{n}{n+1}$, and the best adaptive rule, from backward induction, sits in between. Too low a threshold settles early for little, and too high a threshold risks getting nothing.`,
      mount(el) {
        let n = 5, t = 0.7;
        controls(el, [
          { id: "n", type: "range", label: "prizes n", min: 1, max: 30, step: 1, value: n },
          { id: "t", type: "range", label: "threshold τ", min: 0, max: 1, step: 0.01, value: t, fmt: (v) => v.toFixed(2) },
        ], (v) => { n = v.n; t = v.t; draw(); });
        const c = chart(el, { height: 240, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "alg", label: "This threshold" }, { id: "best", label: "Best single threshold" }, { id: "dp", label: "Best adaptive rule" }, { id: "max", label: "Prophet" }]);
        function draw() {
          const ts = Array.from({ length: 101 }, (_, i) => i / 100), b = bestThreshold(n);
          c.update({
            x: { min: 0, max: 1, label: "threshold τ", name: "τ" },
            y: { min: 0, max: 1, label: "expected prize", fmt: (v) => fmt(v) },
            series: [{ label: "single threshold", color: "var(--s1)", width: 2.5, data: ts.map((x) => [x, thresholdValue(n, x)]) }],
            marks: [
              { type: "hline", y: emax(n), label: "prophet", color: "var(--s2)", width: 1.5 },
              { type: "hline", y: dpValue(n), label: "best adaptive", color: "var(--ink-3)", width: 1 },
              { type: "point", x: t, y: thresholdValue(n, t), color: "var(--s1)" },
            ],
          });
          st.update({ alg: fmt(thresholdValue(n, t), 3), best: `${fmt(b.v, 3)} at τ = ${fmt(b.t, 2)}`, dp: fmt(dpValue(n), 3), max: fmt(emax(n), 3) });
        }
        draw();
      },
    },
    thumbs: [
      T`For known distributions in a fixed order, start with backward induction. It's exact, and the threshold sequence explains the structure.`,
      T`When you need robustness or simplicity, use one threshold at half the expected maximum, which guarantees half of the prophet.`,
      T`When looking costs something, compute each option's reservation value and inspect in that order.`,
      T`To bound a stopping rule, split its earnings into the threshold you get for stopping and the surplus above it.`,
    ],
    uses: [
      T`<b>Posted pricing.</b> Selling to buyers in sequence at fixed prices is a prophet problem, and these prices are within a constant of the optimal auction.`,
      T`<b>Online matching and allocation.</b> Prophet inequalities extend to matroids and matchings, with rules for which arrivals to accept.`,
      T`<b>Search and hiring.</b> Pandora's box models costly interviews or inspections, and reservation values say when to stop searching.`,
      T`<b>Bandits.</b> The Gittins index is a reservation value for a whole sequence of pulls, and it solves discounted Bayesian bandits.`,
    ],
    refs: [
      { title: "Optimal Stopping and Applications", by: "Thomas Ferguson", year: 2008, url: "https://www.math.ucla.edu/~tom/Stopping/Contents.html", note: T`Free lecture notes on backward induction, the secretary problem and prophet-style problems.` },
      { title: "Twenty Lectures on Algorithmic Game Theory", by: "Tim Roughgarden", year: 2016, url: "https://timroughgarden.org/f13/f13.html", note: T`Lecture 6 uses the prophet inequality to design simple auctions that are nearly optimal.` },
      { title: "An Economic View of Prophet Inequalities", by: "Brendan Lucier", year: 2017, note: T`A short survey in SIGecom Exchanges on why thresholds work and how they become posted prices.` },
    ],
  },

  problems: [
    {
      id: "twouniform",
      title: "Two prizes, one choice",
      level: 1,
      prompt: () => T`Two prizes, $X_1$ and $X_2$, are independent and uniform on $[0, 1]$. You see $X_1$ and must accept it or move on to $X_2$, which you then must accept. What is the expected prize under the best rule?`,
      answer: { type: "number", value: () => 0.625, traps: [{ value: () => 2 / 3, say: T`That's the prophet's $\E[\max(X_1, X_2)]$.` }, { value: () => 0.5, say: "Always taking the first prize gets 1/2. You can do better by being picky." }] },
      hints: [T`If you reject $X_1$, you get $\E[X_2] = \tfrac12$. So accept $X_1$ exactly when it beats $\tfrac12$.`, T`The value is $\E\big[\max(X_1, \tfrac12)\big]$.`],
      solution: () => T`$\E\big[\max(X_1, \tfrac12)\big] = \tfrac12\cdot\tfrac34 + \tfrac12\cdot\tfrac12 = \tfrac58$, against $\tfrac23$ for the prophet. Backward induction says to compare each prize with the value of continuing.`,
      takeaway: "Accept a prize exactly when it beats the expected value of continuing.",
      check: (p, r) => { let s = 0; const m = 400000; for (let i = 0; i < m; i++) { const a = r(); s += a >= 0.5 ? a : r(); } return { value: s / m, tol: 0.01 }; },
      followups: [
        {
          id: "twouniform-three",
          title: "Three prizes",
          teaser: "One more chance.",
          level: 2,
          prompt: () => T`Now there are three independent uniform prizes. What is the expected prize under the best rule?`,
          answer: { type: "number", value: () => dpValue(3), traps: [{ value: () => 0.75, say: T`That's the prophet's $\E[\max]$ for three.` }] },
          hints: [T`The value of facing $k$ prizes satisfies $v_k = \E[\max(X, v_{k-1})] = \frac{1 + v_{k-1}^2}{2}$.`, T`$v_1 = \tfrac12$ and $v_2 = \tfrac58$.`],
          solution: () => T`$v_3 = \frac{1 + (5/8)^2}{2} = \frac{89}{128} \approx ${N(dpValue(3), 3)}$, so accept the first prize above $\tfrac58$, the second above $\tfrac12$, and take the third. The prophet gets $\tfrac34$.`,
          takeaway: "Backward induction gives thresholds that fall as chances run out.",
          check: () => ({ value: 89 / 128, tol: 1e-9 }),
        },
      ],
    },

    {
      id: "tight",
      title: "A sure thing or a long shot",
      level: 2,
      gen: (r) => ({ e: r.pick([0.01, 0.1, 0.001]) }),
      prompt: (p) => T`$X_1 = 1$ for sure. $X_2 = ${N(1 / p.e)}$ with probability $${p.e}$, and $0$ otherwise. You see $X_1$ first and must keep it or move on to $X_2$. What fraction of the prophet's $\E[\max(X_1, X_2)]$ does the best stopping rule get?`,
      answer: { type: "number", value: (p) => 1 / (2 - p.e), traps: [{ value: () => 1, say: T`The prophet keeps $X_1$ when $X_2$ is $0$ and takes the big prize when it comes.` }] },
      hints: [(p) => T`The prophet gets $${N(1 / p.e)}$ with probability $${p.e}$ and $1$ otherwise.`, T`Any stopping rule either keeps $X_1 = 1$ or gets $\E[X_2] = 1$.`],
      solution: (p) => T`$\E[\max] = ${p.e}\cdot${N(1 / p.e)} + ${N(1 - p.e)}\cdot1 = ${N(2 - p.e)}$, and every rule gets $1$, a fraction $\frac{1}{${N(2 - p.e)}} \approx ${N(1 / (2 - p.e), 4)}$. As the long shot gets rarer and larger, this approaches $\tfrac12$, so the prophet inequality's factor $\tfrac12$ is tight.`,
      takeaway: "No stopping rule can guarantee more than half of the prophet.",
    },

    {
      id: "median",
      title: "A threshold at the median of the maximum",
      level: 2,
      prompt: () => T`Two prizes are independent and uniform on $[0, 1]$. You pick a single threshold $\tau$ with $\Pr[\max(X_1, X_2) \ge \tau] = \tfrac12$ and accept the first prize that reaches it. What is your expected prize?`,
      answer: { type: "number", value: () => thresholdValue(2, Math.SQRT1_2), traps: [{ value: () => Math.SQRT1_2, say: T`That's $\tau$. With probability $\tfrac12$ you get nothing.` }] },
      hints: [T`$\Pr[\max < \tau] = \tau^2 = \tfrac12$, so $\tau = \frac{1}{\sqrt2} \approx 0.707$.`, T`You accept something with probability $\tfrac12$, and the accepted prize is uniform on $[\tau, 1]$, with mean $\frac{1 + \tau}{2}$.`],
      solution: () => T`$\tfrac12\cdot\frac{1 + 0.707}{2} \approx ${N(thresholdValue(2, Math.SQRT1_2), 3)}$. That's $${N(thresholdValue(2, Math.SQRT1_2) / (2 / 3), 2)}$ of the prophet's $\tfrac23$, comfortably above the guaranteed half, though below the $\tfrac58$ of backward induction.`,
      takeaway: "The median-of-max threshold always gets at least half of the prophet.",
      check: (p, r) => { let s = 0; const m = 400000, t = Math.SQRT1_2; for (let i = 0; i < m; i++) { const a = r(), b = r(); s += a >= t ? a : b >= t ? b : 0; } return { value: s / m, tol: 0.01 }; },
      followups: [
        {
          id: "median-best",
          title: "The best single threshold",
          teaser: "Tune τ.",
          level: 2,
          prompt: () => T`Which single threshold $\tau$ maximizes the expected prize with two uniform prizes, and what does it earn? Give the expected prize.`,
          answer: { type: "number", value: () => 16 / 27 },
          hints: [T`The expected prize is $f(\tau) = (1 - \tau^2)\frac{1 + \tau}{2}$.`, T`$f'(\tau) = \frac{1 - 2\tau - 3\tau^2}{2}$, which vanishes at $\tau = \tfrac13$.`],
          solution: () => T`$\tau = \tfrac13$ gives $\big(1 - \tfrac19\big)\cdot\tfrac23 = \tfrac{16}{27} \approx ${N(16 / 27, 3)}$. One fixed threshold can't match the adaptive rule's $\tfrac58$, which uses $\tfrac12$ for the first prize and $0$ for the second.`,
          takeaway: "A single threshold loses a little to adaptive thresholds.",
          check: () => ({ value: bestThreshold(2).v, tol: 1e-4 }),
        },
      ],
    },

    {
      id: "pandora",
      title: "Pandora's reservation value",
      level: 2,
      gen: (r) => ({ c: r.pick([0.1, 0.02, 0.18]) }),
      prompt: (p) => T`A box costs $${p.c}$ to open and holds a prize uniform on $[0, 1]$. Its reservation value $\sigma$ solves $\E\big[(X - \sigma)^+\big] = ${p.c}$. What is $\sigma$?`,
      answer: { type: "number", value: (p) => 1 - Math.sqrt(2 * p.c), traps: [{ value: (p) => 0.5 - p.c, say: "The reservation value isn't the mean minus the cost. It weighs only the upside." }] },
      hints: [T`For $X$ uniform on $[0, 1]$, $\E[(X - \sigma)^+] = \int_\sigma^1(x - \sigma)\,dx = \frac{(1 - \sigma)^2}{2}$.`],
      solution: (p) => T`$\frac{(1 - \sigma)^2}{2} = ${p.c}$ gives $\sigma = 1 - \sqrt{${N(2 * p.c)}} \approx ${N(1 - Math.sqrt(2 * p.c), 3)}$. That's above the box's mean minus its cost, $${N(0.5 - p.c)}$, because only the upside matters. If you already hold more than $\sigma$, the expected gain from opening is below the cost.`,
      takeaway: T`A box's reservation value $\sigma$ solves $\E\big[(X - \sigma)^+\big] = c$, where $c$ is its cost.`,
      followups: [
        {
          id: "pandora-order",
          title: "A box and an outside option",
          teaser: "Open it or not?",
          level: 2,
          prompt: () => T`Take the box with cost $0.1$ and a uniform prize, and also an outside option worth $0.5$ that you can take at any time. What is your expected payoff under the optimal policy?`,
          answer: { type: "number", value: () => -0.1 + 0.625, traps: [{ value: () => 0.5, say: "The box's reservation value, about 0.553, beats 0.5, so open it first." }] },
          hints: [T`The box's $\sigma \approx 0.553$ is above $0.5$, so Weitzman's rule opens the box first, then keeps the better of the prize and the outside option.`, T`That earns $-0.1 + \E[\max(X, 0.5)]$.`],
          solution: () => T`$-0.1 + \tfrac58 = 0.525$, better than taking the outside option at once. Had the cost been $0.125$ or more, $\sigma$ would drop to $0.5$ or below, and taking the outside option without looking would be optimal.`,
          takeaway: "Open boxes whose reservation value beats what you already have.",
          check: (p, r) => { let s = 0; const m = 400000; for (let i = 0; i < m; i++) s += Math.max(r(), 0.5) - 0.1; return { value: s / m, tol: 0.01 }; },
        },
      ],
    },
    {
      id: "longshot",
      title: "Open the long shot first",
      level: 2,
      prompt: () => T`Box A costs $0.05$ to open and always holds $0.5$. Box B costs $0.1$ to open and holds $1$ with probability $0.3$, otherwise $0$. You may open boxes in any order, stop whenever you like, and keep the best prize found. What is your expected payoff, prize minus costs, under the optimal policy?`,
      answer: {
        type: "number",
        value: () => 0.515,
        traps: [
          { value: () => 0.5, say: "Opening A first and then B is close but not optimal. Compare the boxes' reservation values." },
          { value: () => 0.45, say: "That opens only A. Box B's upside is worth checking first." },
        ],
      },
      hints: [
        T`Reservation values solve $\E[(X - \sigma)^+] = c$. For A, $(0.5 - \sigma)^+ = 0.05$ gives $\sigma_A = 0.45$. For B, $0.3(1 - \sigma) = 0.1$ gives $\sigma_B = \tfrac23$.`,
        T`Weitzman's rule opens B first, stops if it finds $1$, and otherwise opens A, since $\sigma_A = 0.45$ beats the $0$ you hold.`,
      ],
      solution: () => T`Open B for $0.1$. With probability $0.3$ you get $1$ and stop, and otherwise you open A for $0.05$ and take $0.5$. That's $-0.1 + 0.3\cdot1 + 0.7\,(0.5 - 0.05) = 0.515$. Opening A first earns at most $0.5$. B has the lower mean and the higher cost, but its reservation value is higher, because only the upside above what you already hold matters. That's why risky options should be explored early.`,
      takeaway: "Pandora's rule can open a riskier, costlier box first, because only its upside counts.",
      check: () => {
        const pol = [0, -0.05 + 0.5, -0.1 + 0.3, -0.15 + 0.3 * 1 + 0.7 * 0.5, -0.1 + 0.3 * 1 + 0.7 * (0.5 - 0.05)];
        return { value: Math.max(...pol), tol: 1e-9 };
      },
    },
    {
      id: "costlysearch",
      title: "How long to keep looking",
      level: 3,
      prompt: () => T`Offers arrive one at a time, independent and uniform on $[0, 1]$. Seeing each offer, including the first, costs $0.02$. You can accept the current offer and stop, or pay to see another, and rejected offers are gone for good. There's no limit on the number of offers. What is your expected net payoff under the best strategy?`,
      answer: {
        type: "number",
        value: () => 0.8,
        traps: [
          { value: () => 0.48, say: "That's taking the first offer. Search is cheap compared with how much better the next offers can be." },
          { value: () => 0.9, say: "That's the average accepted offer under the best rule, before paying for the search." },
        ],
      },
      hints: [
        T`After every rejection the future looks exactly the same, so the value $V$ of continuing is a constant. Accept an offer exactly when it beats $V$.`,
        T`That means $V = -0.02 + \E\big[\max(X, V)\big]$. Rearrange to $\E\big[(X - V)^+\big] = 0.02$.`,
      ],
      solution: () => T`$\E\big[(X - V)^+\big] = \frac{(1 - V)^2}{2} = 0.02$ gives $V = 0.8$, so accept the first offer above $0.8$. As a check, you see $5$ offers on average and pay $0.10$, and the accepted offer averages $0.9$, which nets $0.8$. The value of the search equals its own threshold. The equation $\E\big[(X - \sigma)^+\big] = c$ is the reservation value from Pandora's box, and this problem is Pandora's box with infinitely many identical boxes.`,
      takeaway: T`When the search is stationary, its value equals the reservation price that solves $\E\big[(X - V)^+\big] = c$.`,
      check: () => { let best = -1; for (let i = 0; i < 100000; i++) { const t = i / 100000; best = Math.max(best, (1 + t) / 2 - 0.02 / (1 - t)); } return { value: best, tol: 1e-6 }; },
    },
  ],
};
