import { choose, rng as makeRng } from "../num.js?v=6062a1f3a54a";
import { pow10, fromLog10 } from "../viz/tails.js?v=6062a1f3a54a";
import { fmtTex as N, fmt } from "../format.js?v=6062a1f3a54a";
import { chart } from "../plot.js?v=6062a1f3a54a";
import { curves, pairedBars } from "../viz/pics.js?v=6062a1f3a54a";
import { controls, div } from "../widgets.js?v=6062a1f3a54a";

const T = String.raw;

function secretary(n, r) {
  if (r === 0) return 1 / n;
  let s = 0;
  for (let i = r + 1; i <= n; i++) s += 1 / (i - 1);
  return (r / n) * s;
}
function bestSecretary(n) {
  let best = 0, br = 0;
  for (let r = 0; r < n; r++) { const v = secretary(n, r); if (v > best) { best = v; br = r; } }
  return { r: br, p: best };
}

export default {
  id: "einequalities",
  name: "Inequalities with e (and friends)",
  short: "e & inequalities",
  area: "asym",
  blurb: "1 + x ≤ eˣ and its relatives, plus AM–GM, Cauchy–Schwarz and Jensen: the inequalities that close most proofs.",
  seeAlso: ["growth", "chernoff", "markov"],
  learn: {
    intro: T`Probabilistic arguments keep producing products like $\prod_i(1 - p_i)$ and powers like $(1 - p)^k$. One inequality turns all of them into exponentials, where they are easy to compare and invert:
    $$1 + x \le e^x \quad\text{for all real } x.$$
    So $(1-p)^k \le e^{-pk}$: $k = \frac1p\ln\frac1\delta$ independent tries at success probability $p$ fail with probability at most $\delta$. The reverse direction, $1 - x \ge e^{-x - x^2}$ for $0 \le x \le \tfrac12$, shows this is tight when $p$ is small.

    A second family closes the rest: convexity. **Jensen** ($\E[f(X)] \ge f(\E[X])$ for convex $f$), with **AM–GM** and **Cauchy–Schwarz** as special cases, turns statements about averages into statements about extremes, and powers the classic extremal graph theory bounds.`,
    facts: [
      { name: "The exponential inequality", tex: T`$$1 + x \le e^x, \qquad 1 - x \ge e^{-x - x^2}\ \ (0 \le x \le \tfrac12), \qquad \ln(1+x) \le x$$`, when: "Tangent line below a convex function." },
      { name: "The 1/e sandwich", tex: T`$$\Big(1 - \frac1n\Big)^n \le \frac1e \le \Big(1 - \frac1n\Big)^{n-1}, \qquad \Big(1 + \frac xn\Big)^n \uparrow e^x$$`, when: T`"Something with probability $1/n$, tried $n$ times, never happens" has probability about $1/e$.` },
      { name: "Factorials and binomials", tex: T`$$\Big(\frac ne\Big)^n \le n! \le e\sqrt n\Big(\frac ne\Big)^n, \qquad \Big(\frac nk\Big)^k \le \binom nk \le \Big(\frac{en}k\Big)^k$$` },
      { name: "Convexity", tex: T`$$\E[f(X)] \ge f(\E[X]) \text{ for convex } f, \qquad \frac{x_1 + \dots + x_n}{n} \ge \sqrt[n]{x_1\cdots x_n}, \qquad \Big(\sum a_ib_i\Big)^2 \le \sum a_i^2\sum b_i^2$$`, when: "Jensen, AM–GM, Cauchy–Schwarz." },
    ],
    sections: [
      {
        title: "How tight is 1 − p ≤ e^{−p}?",
        body: T`For small $p$, $1 - p = e^{-p - p^2/2 - p^3/3 - \cdots}$, so $(1-p)^k = e^{-pk(1 + p/2 + \cdots)}$. The bound loses a factor $e^{-kp^2/2}$, which is negligible exactly when $kp^2 \ll 1$. In the typical use ($k \approx \frac1p\ln\frac1\delta$) that means $p\ln\frac1\delta \ll 1$: fine for rare events, wasteful when $p$ is a constant like $\tfrac12$ (where $(1/2)^k$ is much smaller than $e^{-k/2}$).`,
      },
    ],
    playground: {
      title: T`$e^{-x}$ and its friends`,
      caption: T`Left: $e^{-x}$ with its tangent-line lower bound $1 - x$ and the upper bound $1 - x + x^2/2$, on $[0, 1.5]$. Right: $(1 - 1/n)^n$ and $(1 - 1/n)^{n-1}$ squeezing $1/e$ from both sides as $n$ grows.`,
      mount(el) {
        const row = div(el, "viz-row");
        const L = div(row, ""), R = div(row, "");
        div(L, "viz-caption", "Bounds on e^(−x)");
        div(R, "viz-caption", "(1 − 1/n)^n → 1/e");
        const xs = [];
        for (let x = 0; x <= 1.5001; x += 0.01) xs.push(+x.toFixed(3));
        chart(L, {
          height: 230,
          x: { min: 0, max: 1.5, label: "x", name: "x" },
          y: { min: -0.5, max: 1.05 },
          series: [
            { label: "e^(−x)", color: "var(--s1)", width: 2.5, data: xs.map((x) => [x, Math.exp(-x)]) },
            { label: "1 − x", color: "var(--s2)", data: xs.map((x) => [x, 1 - x]) },
            { label: "1 − x + x²/2", color: "var(--s3)", data: xs.map((x) => [x, 1 - x + (x * x) / 2]) },
          ],
        });
        const ns = [];
        for (let n = 2; n <= 60; n++) ns.push(n);
        chart(R, {
          height: 230,
          x: { min: 2, max: 60, label: "n", name: "n", int: true },
          y: { min: 0.2, max: 0.55 },
          series: [
            { label: "(1 − 1/n)^(n−1)", color: "var(--s2)", data: ns.map((n) => [n, Math.pow(1 - 1 / n, n - 1)]) },
            { label: "(1 − 1/n)^n", color: "var(--s1)", data: ns.map((n) => [n, Math.pow(1 - 1 / n, n)]) },
          ],
          marks: [{ type: "hline", y: 1 / Math.E, label: "1/e ≈ 0.368", color: "var(--ink-3)" }],
        });
      },
    },
    thumbs: [
      T`To find how many tries make failure $\le \delta$: $(1-p)^k \le e^{-pk} \le \delta$ when $k \ge \frac1p\ln\frac1\delta$.`,
      T`To show a probability is at least something, use $1 - x \ge e^{-x - x^2}$ or $1 - e^{-x} \ge x/2$ for $x \le 1$.`,
      T`An average of convex things is at least the convex thing of the average: sums of squares of degrees, entropies, log-likelihoods.`,
      T`"Typical" and "average" can differ wildly for products: $\E[\prod X_i] = \prod\E[X_i]$ but $\E[\log\prod X_i] = \sum\E[\log X_i]$ governs what you actually see.`,
    ],
    uses: [
      T`<b>Karger's min cut:</b> $\binom n2\ln n$ repetitions of a $1/\binom n2$-success algorithm.`,
      T`<b>Random sampling:</b> $O(\frac1\eps\log\frac1\delta)$ samples to hit an $\eps$-fraction set; $\eps$-nets in learning theory.`,
      T`<b>Extremal graph theory:</b> Mantel/Turán and Kővári–Sós–Turán by Cauchy–Schwarz on degrees.`,
      T`<b>Online algorithms and secretary problems:</b> the $1/e$ threshold rule.`,
    ],
  },

  problems: [
    {
      id: "witness",
      title: "Sampling for a witness",
      level: 1,
      gen: (r) => ({ p: r.pick([0.01, 0.001]), d: r.pick([6, 9]) }),
      prompt: (p) => T`A $${p.p}$ fraction of inputs are "witnesses" (say, for compositeness). How many independent uniform samples guarantee that you find a witness with probability at least $1 - 10^{-${p.d}}$? Use $1 - p \le e^{-p}$.`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => Math.log(10 ** p.d) / p.p },
      hints: [T`All $k$ samples miss with probability $(1 - p)^k \le e^{-pk}$.`, (p) => T`Solve $e^{-${p.p}k} = 10^{-${p.d}}$, and use $\ln 10 \approx 2.30$.`],
      solution: (p) => T`$(1-p)^k \le e^{-pk} \le 10^{-${p.d}}$ once $k \ge \frac{${p.d}\ln 10}{${p.p}} \approx ${N(Math.log(10 ** p.d) / p.p)}$. The pattern is $\frac1p\ln\frac1\delta$: inversely proportional to the density, logarithmic in the confidence.`,
      takeaway: T`$\frac1p\ln\frac1\delta$ samples to hit a $p$-dense set w.p. $1 - \delta$.`,
      followups: [
        {
          id: "witness-waste",
          title: "How much did the bound waste?",
          teaser: "How many samples does the exact calculation need?",
          level: 1,
          prompt: () => T`Compared with the exact requirement $(1 - p)^k \le \delta$, the bound $1 - p \le e^{-p}$ made you take`,
          answer: { type: "choice", options: () => ["less than 1% more samples than necessary", "about 10% more", "about twice as many", "about 1/p times as many"], correct: () => 0, why: [null, T`Compute the ratio $\frac{-\ln(1-p)}{p}$ for $p = 0.01$.`, T`The bound is very tight for small $p$.`, T`The bound is very tight for small $p$.`] },
          solution: (p) => T`The exact requirement is $k \ge \frac{\ln(1/\delta)}{-\ln(1-p)}$, and $-\ln(1 - p) = p + p^2/2 + \cdots$, so the ratio is $1 + p/2 + \cdots$: $${N(-Math.log(1 - p.p) / p.p, 4)}$ here, i.e. about $${N((100 * (-Math.log(1 - p.p) / p.p - 1)), 2)}\%$ extra. For small $p$, $1 - p \le e^{-p}$ costs essentially nothing.`,
          takeaway: T`$1 - p \approx e^{-p}$ to relative error $p/2$ in the exponent.`,
        },
      ],
    },

    {
      id: "karger",
      title: "Repeating Karger's algorithm",
      level: 2,
      gen: (r) => ({ n: r.pick([50, 100, 1000]) }),
      prompt: (p) => T`One run of Karger's random-contraction algorithm on an $n$-vertex graph returns a particular minimum cut with probability at least $1/\binom n2$. For $n = ${p.n}$, how many independent runs make the probability of never finding it at most $1/n$?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => choose(p.n, 2) * Math.log(p.n) },
      hints: [T`$(1 - 1/\binom n2)^k \le e^{-k/\binom n2}$.`],
      solution: (p) => T`$e^{-k/\binom n2} \le 1/n$ needs $k \ge \binom{n}{2}\ln n = ${N(choose(p.n, 2))}\cdot ${N(Math.log(p.n), 4)} \approx ${N(choose(p.n, 2) * Math.log(p.n))}$. Each run takes $O(n^2)$ time, so $O(n^4\log n)$ overall; Karger–Stein's recursive version brings this to $O(n^2\log^3 n)$ by sharing the early contractions, which are the ones unlikely to go wrong.`,
      takeaway: T`Success probability $p$ per run: $\frac1p\ln\frac1\delta$ runs.`,
      followups: [
        {
          id: "mincuts",
          title: "How many minimum cuts can a graph have?",
          teaser: "The same success probability bounds something structural.",
          level: 2,
          prompt: (p) => T`Every particular minimum cut is output by one run with probability at least $1/\binom n2$, and different cuts are different outputs. So a graph has at most $\binom n2$ minimum cuts. For the cycle $C_{${p.n}}$, how many minimum cuts are there?`,
          answer: { type: "number", int: true, value: (p) => choose(p.n, 2) },
          hints: [T`A minimum cut of a cycle removes exactly $2$ edges. Which pairs of edges work?`],
          solution: (p) => T`Any $2$ of the $${p.n}$ edges disconnect the cycle into two arcs, and no single edge does, so there are $\binom{${p.n}}{2} = ${N(choose(p.n, 2))}$ minimum cuts. The bound from the algorithm's analysis is exactly tight. A probabilistic argument proved a purely combinatorial fact: the events "the run outputs cut $C$" are disjoint, so their probabilities sum to at most $1$.`,
          takeaway: "Disjoint events with probability ≥ q each: at most 1/q of them.",
        },
      ],
    },

    {
      id: "secretary",
      title: "The secretary problem",
      level: 2,
      prompt: () => T`$n$ candidates arrive in random order; you see their relative ranks and must hire or reject each on the spot. Strategy: reject the first $r$ candidates, then hire the first one better than all of them. With $r = xn$, the success probability is about $x\ln(1/x)$ for large $n$. What is the best possible success probability as $n \to \infty$?`,
      answer: { type: "number", approx: true, tol: 0.003, value: () => 1 / Math.E },
      hints: [T`Maximize $f(x) = -x\ln x$: set $f'(x) = -\ln x - 1 = 0$.`],
      solution: () => T`$f'(x) = -\ln x - 1 = 0$ at $x = 1/e$, where $f(1/e) = 1/e \approx 0.368$. So: skip the first $37\%$, then take the next record. Where $x\ln(1/x)$ comes from: the rule succeeds if the best candidate is at position $i > r$ and the best of the first $i - 1$ is among the first $r$, which has probability $\frac1n\sum_{i>r}\frac{r}{i-1} \approx x\int_x^1\frac{dt}{t}$.`,
      takeaway: T`Skip $n/e$, then take the next best-so-far: success $\to 1/e$.`,
      followups: [
        {
          id: "secretary-100",
          title: "With a hundred candidates",
          teaser: "How many to skip with exactly 100 candidates?",
          level: 1,
          prompt: () => T`With exactly $n = 100$ candidates, how many should you reject before starting to hire?`,
          answer: { type: "number", int: true, slack: 1, value: () => bestSecretary(100).r },
          solution: () => T`The exact optimum is $r = ${bestSecretary(100).r}$, with success probability $${N(bestSecretary(100).p, 4)}$; $100/e \approx 36.8$. The $1/e$ answer is accurate already for small $n$: with $n = 10$ the best is $r = 3$, succeeding with probability $${N(bestSecretary(10).p, 4)}$.`,
          visual: (el) => curves(el, {
            x: { min: 0, max: 99, int: true, label: "candidates rejected first, r (n = 100)" },
            y: { min: 0, max: 0.42, label: "Pr[hire the best]" },
            fns: [{ label: "success probability", color: "var(--s1)", f: (r) => secretary(100, r) }],
            marks: [{ type: "vline", x: bestSecretary(100).r, label: `best r = ${bestSecretary(100).r}`, color: "var(--s2)" }, { type: "hline", y: 1 / Math.E, label: "1/e", color: "var(--ink-3)", width: 1 }],
          }),
          takeaway: "The 1/e rule is essentially exact even for small n.",
        },
      ],
    },

    {
      id: "growth-trap",
      title: "A bet that loses almost surely",
      level: 3,
      prompt: () => T`Each round your wealth is multiplied by $1.5$ or by $0.6$, with equal probability. The expected multiplier is $1.05 > 1$. After many rounds, what happens to your wealth in a typical run?`,
      answer: { type: "choice", options: () => ["It grows like 1.05 per round", "It stays roughly constant", "It shrinks toward 0", "It oscillates without trend"], correct: () => 2, why: [T`That's the expectation, which is driven by rare lucky runs. What's the typical outcome? Look at $\log$ of the wealth.`, T`Compute the expected log-multiplier.`, null, T`Log-wealth is a random walk with drift; compute the drift.`] },
      hints: [T`Log-wealth is a sum of independent terms $\ln 1.5$ or $\ln 0.6$. What is their mean?`],
      solution: () => T`$\E[\ln(\text{multiplier})] = \tfrac12(\ln 1.5 + \ln 0.6) = \tfrac12\ln 0.9 < 0$. By the law of large numbers, log-wealth drifts to $-\infty$, so wealth goes to $0$ almost surely, even though $\E[\text{wealth}] = 1.05^t \to \infty$. Jensen: $\E[\ln X] \le \ln\E[X]$, and the gap is what kills you. The expectation is carried by an exponentially rare set of runs with exponentially large wealth.`,
      takeaway: "For repeated multiplicative bets, E[log] decides what you'll see, not E.",
      followups: [
        {
          id: "growth-median",
          title: "The typical outcome",
          teaser: "Put numbers on it.",
          level: 2,
          prompt: () => T`Starting from wealth $1$, after $100$ rounds what is the median wealth? (The median run has $50$ ups and $50$ downs.)`,
          answer: { type: "number", approx: true, tol: 0.01, value: () => Math.pow(0.9, 50) },
          solution: () => T`$1.5^{50}\cdot 0.6^{50} = 0.9^{50} \approx ${N(Math.pow(0.9, 50), 3)}$, while the mean is $1.05^{100} \approx ${N(Math.pow(1.05, 100), 4)}$. A factor of about $25{,}000$ between mean and median.`,
          visual: (el) => {
            const r = makeRng(5), series = [];
            for (let j = 0; j < 12; j++) {
              let w = 0;
              const d = [[0, 0]];
              for (let t = 1; t <= 100; t++) { w += Math.log10(r() < 0.5 ? 1.5 : 0.6); d.push([t, w]); }
              series.push({ label: j === 0 ? "simulated runs" : null, color: "var(--s1)", width: 1.2, opacity: 0.55, data: d, nohover: true });
            }
            series.push({ label: "mean wealth 1.05ᵗ", color: "var(--s2)", width: 2.5, data: Array.from({ length: 101 }, (_, t) => [t, t * Math.log10(1.05)]) });
            series.push({ label: "median 0.9^(t/2)", color: "var(--ink-2)", dash: "5 4", data: Array.from({ length: 101 }, (_, t) => [t, (t / 2) * Math.log10(0.9)]) });
            chart(el, { height: 240, x: { min: 0, max: 100, label: "round", name: "round" }, y: { min: -7, max: 3, label: "wealth", ticks: [-6, -4, -2, 0, 2], fmt: (v) => pow10(Math.round(v)), tipFmt: fromLog10 }, series });
          },
          takeaway: "Mean and median of a product can be astronomically far apart.",
        },
        {
          id: "kelly",
          title: "Betting only part of it",
          teaser: "Can you exploit the good expectation anyway?",
          level: 3,
          prompt: () => T`Instead, each round you bet a fraction $f$ of your wealth on this gamble and keep the rest, so your wealth is multiplied by $1 + 0.5f$ or $1 - 0.4f$. Which $f$ maximizes the long-run growth rate $\tfrac12\ln(1 + 0.5f) + \tfrac12\ln(1 - 0.4f)$?`,
          answer: { type: "number", tol: 0.005, value: () => 0.25 },
          hints: [T`Differentiate: $\frac{0.5}{1 + 0.5f} = \frac{0.4}{1 - 0.4f}$.`],
          solution: () => T`$0.5(1 - 0.4f) = 0.4(1 + 0.5f)$ gives $0.5 - 0.2f = 0.4 + 0.2f$, so $f = 0.25$: the Kelly fraction. Growth rate $\tfrac12\ln(1.125\cdot 0.9) = \tfrac12\ln 1.0125 > 0$: by betting a quarter you turn a gamble that ruins you into one that grows, slowly. The same "maximize expected log" principle drives portfolio selection and the analysis of multiplicative weights.`,
          visual: (el) => curves(el, {
            x: { min: 0, max: 1, label: "fraction of wealth bet, f" },
            y: { min: -0.06, max: 0.012, label: "long-run growth rate per round" },
            fns: [{ label: "½ ln(1 + 0.5f) + ½ ln(1 − 0.4f)", color: "var(--s1)", f: (f) => 0.5 * Math.log(1 + 0.5 * f) + 0.5 * Math.log(1 - 0.4 * f) }],
            marks: [{ type: "hline", y: 0, color: "var(--ink-3)", width: 1 }, { type: "vline", x: 0.25, label: "Kelly f = 1/4", color: "var(--s2)" }],
          }),
          takeaway: "Kelly: maximize E[log wealth]; over-betting a positive-expectation gamble can still ruin you.",
        },
      ],
    },

    {
      id: "mantel",
      title: "Triangle-free graphs",
      level: 2,
      gen: (r) => ({ n: r.pick([10, 100, 1000]) }),
      prompt: (p) => T`What is the maximum number of edges in a triangle-free graph on $${p.n}$ vertices?`,
      answer: { type: "number", int: true, value: (p) => Math.floor((p.n * p.n) / 4) },
      hints: [T`In a triangle-free graph, adjacent vertices $u, v$ have no common neighbour, so $d(u) + d(v) \le n$.`, T`Sum $d(u) + d(v) \le n$ over all edges, and use Cauchy–Schwarz on $\sum_v d(v)^2$.`],
      solution: (p) => T`Summing $d(u) + d(v) \le n$ over the $m$ edges gives $\sum_v d(v)^2 \le mn$. Cauchy–Schwarz: $\sum_v d(v)^2 \ge \frac{(\sum_v d(v))^2}{n} = \frac{4m^2}{n}$. So $\frac{4m^2}{n} \le mn$, i.e. $m \le n^2/4 = ${N(Math.floor((p.n * p.n) / 4))}$. The complete bipartite graph $K_{n/2,n/2}$ achieves it (Mantel's theorem).`,
      takeaway: "Cauchy–Schwarz on the degree sequence: the basic move of extremal graph theory.",
      followups: [
        {
          id: "cherries",
          title: "Counting cherries",
          teaser: "Jensen gives a lower bound on paths of length 2.",
          level: 2,
          prompt: () => T`A graph has $100$ vertices and $1000$ edges. The number of paths of length $2$ ("cherries") is $\sum_v\binom{d(v)}{2}$. What lower bound does Jensen's inequality give?`,
          answer: { type: "number", tol: 0.001, value: () => 100 * choose(20, 2) },
          hints: [T`$x \mapsto \binom x2$ is convex, and the average degree is $2m/n = 20$.`],
          solution: () => T`By convexity, $\sum_v\binom{d(v)}2 \ge n\binom{\bar d}{2} = 100\binom{20}{2} = 19{,}000$, with equality for a $20$-regular graph. Spreading degrees unevenly only creates more cherries. Many counting lower bounds (on cycles, on cliques via Kruskal–Katona, on $C_4$'s in dense graphs) start exactly like this.`,
          takeaway: "Convexity: evenly spread is extremal.",
        },
      ],
    },
  ],
};
