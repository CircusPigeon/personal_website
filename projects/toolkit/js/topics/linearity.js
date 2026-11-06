import { harmonic, choose, rng as makeRng } from "../num.js?v=4bde1b1e29d3";
import { fmtTex as N, fmt } from "../format.js?v=4bde1b1e29d3";
import { chart } from "../plot.js?v=4bde1b1e29d3";
import { curves, pairedBars } from "../viz/pics.js?v=4bde1b1e29d3";
import { controls, stats } from "../widgets.js?v=4bde1b1e29d3";

const T = String.raw;

function randomPerm(n, r) {
  const a = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function permStats(a) {
  const n = a.length;
  let fixed = 0, records = 0, best = 0, inv = 0, cycles = 0;
  const seen = new Uint8Array(n + 1);
  for (let i = 0; i < n; i++) {
    if (a[i] === i + 1) fixed++;
    if (a[i] > best) { best = a[i]; records++; }
  }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (a[i] > a[j]) inv++;
  for (let i = 1; i <= n; i++) {
    if (seen[i]) continue;
    cycles++;
    let j = i;
    while (!seen[j]) { seen[j] = 1; j = a[j - 1]; }
  }
  return { fixed, records, inv, cycles };
}

const ramseyN = (k) => {
  const e = 1 - (k * (k - 1)) / 2;
  let n = k;
  while (choose(n + 1, k) * Math.pow(2, e) < 1) n++;
  return n;
};

export default {
  id: "linearity",
  name: "Linearity of expectation",
  short: "Linearity",
  area: "prob",
  blurb: "Write a count as a sum of indicators and the expectation falls out, with no independence needed.",
  seeAlso: ["markov", "chebyshev", "poisson"],
  learn: {
    intro: T`$\E[X + Y] = \E[X] + \E[Y]$ holds for **any** random variables, dependent or not. Paired with indicators it answers most "how many, on average" questions in algorithms.

    The **indicator** $\one[A]$ of an event $A$ is the random variable that equals $1$ when $A$ happens and $0$ otherwise, so $\E\big[\one[A]\big] = \Pr[A]$. For example, if $A$ is the event that a die shows $6$, then $\one[A]$ is $1$ with probability $\frac16$ and its mean is $\frac16$. To find the expected number of things with some property, write the count as a sum of indicators, $X = \sum_i \one[A_i]$, and add up the probabilities, $\E[X] = \sum_i \Pr[A_i]$. The number of sixes in $10$ rolls is the sum of $10$ such indicators, so its mean is $\frac{10}{6}$.

    The events $A_i$ can depend on each other in complicated ways (fixed points of a permutation, comparisons in quicksort, edges of a random cut) and the formula doesn't change. The second idea in this topic is the probabilistic method. If a random object has $\E[X] \ge c$, then **some** object has $X \ge c$. For example, colour each vertex of a graph with $m$ edges red or blue by a fair coin. Each edge gets two different colours with probability $\frac12$, so on average $\frac m2$ edges do, and some colouring gives different colours to the ends of at least $\frac m2$ edges.`,
    facts: [
      { name: "Linearity", tex: T`$$\E\Big[\sum_i c_i X_i\Big] = \sum_i c_i\, \E[X_i]$$`, when: T`Holds for any random variables with finite expectations. No independence needed.` },
      { name: "Indicator method", tex: T`$$X = \sum_i \one[A_i] \implies \E[X] = \sum_i \Pr[A_i]$$`, when: "Count things, then add up probabilities." },
      { name: "Probabilistic method (first moment)", tex: T`$$\E[X] \ge c \implies \Pr[X \ge c] > 0, \qquad \E[X] < 1 \text{ for integer } X \ge 0 \implies \Pr[X = 0] > 0$$`, when: "If the average random object is good, some object is at least that good." },
      { name: "Tail sum formula", tex: T`$$\E[X] = \sum_{k \ge 1} \Pr[X \ge k] \quad \text{for } X \in \{0, 1, 2, \dots\}$$`, when: T`This is linearity applied to $X = \sum_{k\ge1}\one[X \ge k]$.` },
    ],
    sections: [
      {
        title: "The recipe, on one example",
        body: T`Flip a fair coin $21$ times and count the **runs**, the maximal blocks of equal flips (HHTHHH has three runs). The distribution of the number of runs is messy. Its mean is not.

        <ol>
          <li><b>Name the slots.</b> A new run starts at flip $1$, and at flip $i \ge 2$ exactly when flip $i$ differs from flip $i - 1$.</li>
          <li><b>Write the count as a sum.</b> $R = 1 + \sum_{i=2}^{21}\one[\text{flip } i \ne \text{flip } i-1]$.</li>
          <li><b>Find each probability, usually by symmetry.</b> Two fair flips differ with probability $\tfrac12$.</li>
          <li><b>Add.</b> $\E[R] = 1 + 20\cdot\tfrac12 = 11$.</li>
        </ol>

        Nothing used independence. With a biased coin that lands heads with probability $q$, consecutive change indicators are dependent, each still has probability $2q(1-q)$, and the expected number of runs is $1 + 20\cdot 2q(1-q)$. The same four steps give the expected number of local maxima of a random permutation. An interior position beats both neighbours with probability $\tfrac13$ and an end position beats its one neighbour with probability $\tfrac12$, so the answer is $\frac{n-2}{3} + 1$.`,
      },
      {
        title: "Classic indicator computations",
        body: T`<ul>
          <li><b>Fixed points of a random permutation.</b> $\Pr[\pi(i) = i] = 1/n$, so $\E[\text{fixed points}] = 1$ for every $n$.</li>
          <li><b>Records</b>, positions larger than everything before them. Position $i$ is a record with probability $1/i$, so $\E[\text{records}] = H_n \approx \ln n$, where $H_n = 1 + \frac12 + \dots + \frac1n$ is the $n$-th harmonic number.</li>
          <li><b>Cycles</b> of a random permutation. Also $H_n$ in expectation.</li>
          <li><b>Inversions.</b> Each pair is inverted with probability $\tfrac12$, so $\E[\text{inversions}] = \binom n2/2$.</li>
          <li><b>Random cut.</b> Each edge is cut with probability $\tfrac12$, so a uniformly random 2-colouring cuts $m/2$ edges on average.</li>
          <li><b>Random assignment for MAX-3SAT.</b> A clause on 3 distinct variables fails with probability $1/8$, so $\tfrac78$ of the clauses are satisfied on average.</li>
        </ul>`,
      },
      {
        title: "Mistakes that cost the most points",
        body: T`<ul>
          <li><b>Hunting for the distribution.</b> If the question asks for an expectation, the distribution is usually irrelevant and often hard. Look for indicators first.</li>
          <li><b>Missing a symmetric case.</b> A triangle is monochromatic if it is all red <i>or</i> all blue, so the probability is $2\cdot 2^{-3}$, not $2^{-3}$.</li>
          <li><b>Ordered versus unordered pairs.</b> $\binom n2$ pairs or $n(n-1)$ ordered ones. Pick one and use the matching probability.</li>
          <li><b>Using linearity for the variance.</b> Variances add only for uncorrelated variables. For the second moment you need the pairwise terms (see the hat-check follow-up).</li>
          <li><b>Reading the first moment backwards.</b> $\E[X] \ge 1$ doesn't mean $X \ge 1$ is likely. A count can have a large mean and still be $0$ most of the time. Ruling that out takes the second moment method.</li>
        </ul>`,
      },
      {
        title: "Why dependence doesn't matter",
        body: T`For two discrete variables,
        $$\E[X+Y] = \sum_{x,y}(x+y)\Pr[X=x,Y=y] = \sum_x x\Pr[X=x] + \sum_y y\Pr[Y=y].$$
        Summing the joint distribution over one coordinate gives the marginal of the other, whatever the joint looks like. Dependence changes the **variance** of a sum (through covariances) but never its mean. That is why the first moment is easy and the second moment (see Chebyshev) is where the work is.`,
      },
    ],
    playground: {
      title: "Statistics of a random permutation",
      caption: T`Bars are the values $\pi(1), \dots, \pi(n)$. Records are blue and fixed points get a dot. Sample many permutations and the running averages settle on what linearity predicts, which is $1$ fixed point, $H_n$ records, $H_n$ cycles and $\binom n2/2$ inversions.`,
      mount(el) {
        const r = makeRng();
        let n = 20, perm = randomPerm(n, r);
        const tot = { k: 0, fixed: 0, records: 0, cycles: 0, inv: 0 };
        const reset = () => Object.assign(tot, { k: 0, fixed: 0, records: 0, cycles: 0, inv: 0 });
        const add = (a) => {
          const s = permStats(a);
          tot.k++; tot.fixed += s.fixed; tot.records += s.records; tot.cycles += s.cycles; tot.inv += s.inv;
        };
        controls(el, [
          { id: "n", type: "range", label: "n", min: 5, max: 60, value: n },
          { id: "one", type: "button", label: "New permutation", onClick: () => { perm = randomPerm(n, r); add(perm); draw(); } },
          { id: "many", type: "button", label: "Sample 1,000", primary: true, onClick: () => { for (let i = 0; i < 1000; i++) add(randomPerm(n, r)); perm = randomPerm(n, r); add(perm); draw(); } },
        ], (v) => { n = v.n; reset(); perm = randomPerm(n, r); add(perm); draw(); });
        const c = chart(el, { height: 210, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [
          { id: "fixed", label: "Fixed points", sub: true },
          { id: "records", label: "Records", sub: true },
          { id: "cycles", label: "Cycles", sub: true },
          { id: "inv", label: "Inversions", sub: true },
        ]);
        add(perm);
        function draw() {
          const s = permStats(perm);
          let best = 0;
          const rec = [], other = [], fix = [];
          perm.forEach((v, i) => {
            if (v > best) { best = v; rec.push([i + 1, v]); } else other.push([i + 1, v]);
            if (v === i + 1) fix.push([i + 1, v + n * 0.06]);
          });
          c.update({
            x: { min: 0.3, max: n + 0.7, label: "position i", name: "i", int: true, ticks: n <= 20 ? null : undefined },
            y: { min: 0, max: n * 1.12, label: "π(i)", int: true },
            series: [
              { label: "record", color: "var(--s1)", type: "bars", step: 1, data: rec },
              { label: "not a record", color: "var(--chart-axis)", type: "bars", step: 1, data: other },
              { label: "fixed point", color: "var(--s2)", type: "dots", data: fix, nohover: true },
            ],
          });
          const H = harmonic(n);
          const avg = (x) => fmt(x / tot.k, 3);
          st.update({
            fixed: { value: `${s.fixed}`, sub: `avg ${avg(tot.fixed)} · predicted 1` },
            records: { value: `${s.records}`, sub: `avg ${avg(tot.records)} · H<sub>n</sub> = ${fmt(H, 3)}` },
            cycles: { value: `${s.cycles}`, sub: `avg ${avg(tot.cycles)} · H<sub>n</sub> = ${fmt(H, 3)}` },
            inv: { value: `${s.inv}`, sub: `avg ${avg(tot.inv)} · predicted ${fmt((n * (n - 1)) / 4, 4)}` },
          });
        }
        draw();
      },
    },
    thumbs: [
      T`When asked for an expected count, don't look for the distribution. Find the right indicators.`,
      T`Symmetry gives the probabilities. "Position $i$ is the largest of the first $i$" has probability $1/i$ because each of the first $i$ is equally likely to be the largest.`,
      T`If a count $X$ runs over pairs, $\E[X] = \binom n2 \Pr[\text{a given pair}]$. Most birthday-type and collision computations are this.`,
      T`Linearity gives existence ("some cut has at least $m/2$ edges") and a randomized algorithm at the same time. Conditional expectations usually derandomize it.`,
    ],
    uses: [
      T`<b>Quicksort</b> makes $\E[\text{comparisons}] = \sum_{i<j} \frac{2}{j-i+1} = 2n\ln n + O(n)$ comparisons.`,
      T`<b>Approximation algorithms.</b> A random assignment is a $\tfrac78$-approximation for MAX-3SAT and a random cut is a $\tfrac12$-approximation for MAX-CUT.`,
      T`<b>Ramsey lower bounds.</b> A random colouring of $K_n$ has fewer than one monochromatic $K_k$ in expectation when $n < 2^{k/2}$.`,
      T`<b>Hashing.</b> The expected number of colliding pairs under a universal hash is $\binom n2/m$.`,
    ],
    refs: [
      { title: "Probability and Computing", by: "Michael Mitzenmacher and Eli Upfal", year: 2017, note: T`Chapter 2 introduces linearity and indicators, with coupon collecting and the expected running time of quicksort.` },
      { title: "Introduction to Probability", by: "Joseph Blitzstein and Jessica Hwang", year: 2019, url: "http://probabilitybook.net", note: T`Chapter 4 on expectation has many indicator-variable examples worked slowly, with exercises.` },
      { title: "The Probabilistic Method", by: "Noga Alon and Joel Spencer", year: 2016, note: T`Chapter 2 is the probabilistic method through linearity of expectation, from cuts to tournaments.` },
    ],
  },

  problems: [
    {
      id: "hats",
      title: "The hat-check problem",
      level: 1,
      gen: (r) => ({ n: r.pick([7, 12, 30, 100, 1000]) }),
      prompt: (p) => T`$${p.n}$ people check their hats, and the hats are handed back in a uniformly random order. What is the expected number of people who get their own hat back?`,
      answer: { type: "number", value: () => 1, abs: 1e-9 },
      hints: [
        T`Let $X_i = \one[\text{person } i \text{ gets their own hat}]$, so the count is $X = \sum_i X_i$. What is $\Pr[X_i = 1]$?`,
        (p) => T`Person $i$'s hat is equally likely to go to any of the $${p.n}$ people, so $\Pr[X_i = 1] = 1/${p.n}$. Now add up the indicators. Linearity doesn't need them to be independent.`,
      ],
      solution: (p) => T`$X = \sum_{i=1}^{${p.n}} X_i$ with $\Pr[X_i = 1] = 1/${p.n}$, since person $i$'s hat is equally likely to go to any of the $${p.n}$ people. So $\E[X] = ${p.n}\cdot\frac{1}{${p.n}} = 1$, whatever $n$ is.

      The $X_i$ are dependent (if everyone else gets their own hat, so do you), but linearity doesn't care.`,
      check: (p, r) => {
        let s = 0;
        for (let t = 0; t < 4000; t++) s += permStats(randomPerm(Math.min(p.n, 60), r)).fixed;
        return { value: s / 4000, abs: 0.06 };
      },
      takeaway: T`A random permutation has exactly $1$ fixed point on average, for every $n$.`,
      followups: [
        {
          id: "hats-var",
          title: "And the variance?",
          teaser: "The mean is 1. What about the spread?",
          level: 2,
          prompt: (p) => T`Still with $n = ${p.n}$, compute $\Var[X]$, where $X$ is the number of people who get their own hat.`,
          answer: { type: "number", value: () => 1, abs: 1e-9 },
          hints: [
            T`Since $X_i^2 = X_i$, expanding the square gives $\E[X^2] = \sum_i \E[X_i] + \sum_{i \ne j} \E[X_i X_j]$.`,
            T`For $i \ne j$, both people get their own hats with probability $\frac{1}{n}\cdot\frac{1}{n-1}$. There are $n(n-1)$ ordered pairs $(i, j)$.`,
            T`So $\E[X^2] = 1 + 1$. Finish with $\Var[X] = \E[X^2] - \E[X]^2$.`,
          ],
          solution: (p) => T`$\E[X^2] = \sum_i \Pr[X_i = 1] + \sum_{i\ne j}\Pr[X_i = X_j = 1] = 1 + ${p.n}\cdot${p.n - 1}\cdot\frac{1}{${p.n}\cdot${p.n - 1}} = 2$, so $\Var[X] = 2 - 1^2 = 1$.

          Mean $1$ and variance $1$ is exactly what a $\Poi(1)$ variable has, and that is no coincidence. The number of fixed points converges to $\Poi(1)$, so $\Pr[\text{nobody gets their hat}] \to 1/e$. The pairwise covariances are positive but tiny ($\frac{1}{n^2(n-1)}$ each), and there are just enough of them to make up the $-\sum_i p_i^2 = -1/n$ that independent indicators would lose.`,
          check: (p, r) => {
            const xs = [];
            for (let t = 0; t < 6000; t++) xs.push(permStats(randomPerm(Math.min(p.n, 60), r)).fixed);
            const m = xs.reduce((a, b) => a + b, 0) / xs.length;
            return { value: xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length, abs: 0.08 };
          },
          visual: (el, p) => {
            const fact = (k) => { let f = 1; for (let i = 2; i <= k; i++) f *= i; return f; };
            const alt = (m) => { let s = 0, t = 1; for (let j = 0; j <= m; j++) { s += t; t *= -1 / (j + 1); } return s; };
            pairedBars(el, {
              a: { label: `exact, n = ${p.n}`, p: (k) => (k > p.n ? 0 : alt(p.n - k) / fact(k)) },
              b: { label: "Poisson(1)", p: (k) => Math.exp(-1) / fact(k) },
              kmax: 6, x: { label: "people who get their own hat" }, y: { label: "probability" },
            });
          },
          takeaway: T`Fixed points behave like $\Poi(1)$, with mean 1 and variance 1.`,
        },
      ],
    },

    {
      id: "distinct",
      title: "How many different faces?",
      level: 1,
      gen: (r) => r.pick([{ k: 6, n: 6 }, { k: 6, n: 12 }, { k: 10, n: 10 }, { k: 20, n: 20 }, { k: 365, n: 365 }]),
      prompt: (p) => T`${p.k === 365 ? "There are $365$ people in a room, with independent uniformly random birthdays among $365$ days." : T`You roll a fair $${p.k}$-sided die $${p.n}$ times.`} What is the expected number of distinct ${p.k === 365 ? "birthdays" : "faces"} that appear?`,
      answer: { type: "number", approx: true, tol: 0.002, value: (p) => p.k * (1 - Math.pow(1 - 1 / p.k, p.n)) },
      hints: [
        (p) => T`Use one indicator for each of the $${p.k}$ possible ${p.k === 365 ? "days" : "faces"}, for the event that it shows up at least once.`,
        (p) => T`A given ${p.k === 365 ? "day" : "face"} is missed by all $${p.n}$ ${p.k === 365 ? "people" : "rolls"} with probability $(1 - 1/${p.k})^{${p.n}}$. So it shows up with probability one minus that.`,
      ],
      solution: (p) => {
        const v = p.k * (1 - Math.pow(1 - 1 / p.k, p.n));
        return T`A given ${p.k === 365 ? "day" : "face"} is missed by all $${p.n}$ ${p.k === 365 ? "people" : "rolls"} with probability $(1 - 1/${p.k})^{${p.n}}$. So
        $$\E[\text{distinct}] = ${p.k}\left(1 - \left(1 - \tfrac{1}{${p.k}}\right)^{${p.n}}\right) \approx ${N(v, 5)}.$$
        ${p.n === p.k ? T`With as many draws as values, about $1 - 1/e \approx 63.2\%$ of the values show up, since $(1-1/k)^k \approx 1/e$.` : T`Rolling twice as many times as there are faces still misses about $e^{-2} \approx 13.5\%$ of them.`}`;
      },
      check: (p, r) => {
        let s = 0;
        for (let t = 0; t < 3000; t++) {
          const seen = new Set();
          for (let i = 0; i < p.n; i++) seen.add(Math.floor(r() * p.k));
          s += seen.size;
        }
        return { value: s / 3000, tol: 0.02 };
      },
      takeaway: T`$n$ throws into $n$ bins leave about $n/e$ bins empty.`,
      followups: [
        {
          id: "distinct-empty",
          title: "Days nobody celebrates",
          teaser: "Flip it around. How many days have no birthday at all?",
          level: 1,
          prompt: () => T`$365$ people have independent uniform birthdays. What is the expected number of days of the year on which nobody has a birthday?`,
          answer: { type: "number", approx: true, tol: 0.002, value: () => 365 * Math.pow(364 / 365, 365) },
          hints: [
            T`Use one indicator per day, for the event that nobody was born on it.`,
            T`A given day is missed by all $365$ people with probability $(364/365)^{365}$, which is very close to $1/e$.`,
          ],
          solution: () => T`$365\,(364/365)^{365} \approx ${N(365 * Math.pow(364 / 365, 365), 5)}$, close to $365/e \approx 134.3$. More than a third of the year goes uncelebrated, even though there are as many people as days.`,
          visual: (el) => curves(el, {
            x: { min: 0, max: 1500, label: "people m" },
            y: { min: 0, max: 380, label: "expected days with no birthday" },
            fns: [{ label: "365 (364/365)^m", color: "var(--s1)", f: (m) => 365 * Math.pow(364 / 365, m) }],
            marks: [{ type: "point", x: 365, y: 365 * Math.pow(364 / 365, 365), color: "var(--s2)" }, { type: "label", x: 365, y: 365 * Math.pow(364 / 365, 365), dx: 10, dy: -8, text: "m = 365 gives about 134 (= 365/e)" }],
          }),
          takeaway: T`$(1 - 1/n)^n \approx 1/e$ is the most useful approximation in balls and bins.`,
        },
      ],
    },

    {
      id: "ramsey",
      title: "Monochromatic triangles",
      level: 1,
      gen: (r) => ({ n: r.pick([6, 7, 8, 10, 12]) }),
      prompt: (p) => T`Colour each edge of the complete graph $K_{${p.n}}$ red or blue, independently and uniformly at random. What is the expected number of monochromatic triangles?`,
      answer: { type: "number", value: (p) => choose(p.n, 3) / 4, tol: 0.001, traps: [{ value: (p) => choose(p.n, 3) / 8, say: T`A triangle can be all red <i>or</i> all blue.` }] },
      hints: [
        (p) => T`Use one indicator per triangle. $K_{${p.n}}$ has $\binom{${p.n}}{3}$ triangles.`,
        T`A given triangle is monochromatic if its three edges are all red or all blue, which has probability $2 \cdot (1/2)^3$.`,
      ],
      solution: (p) => T`There are $\binom{${p.n}}{3} = ${choose(p.n, 3)}$ triangles, and each is monochromatic with probability $2\cdot 2^{-3} = \tfrac14$, so the expectation is $${N(choose(p.n, 3) / 4)}$.

      ${p.n === 6 ? T`For $K_6$ every colouring has at least one monochromatic triangle ($R(3,3) = 6$), and in fact at least two (Goodman).` : T`By Goodman's theorem every colouring of $K_n$ has at least about $\tfrac14\binom n3$ monochromatic triangles, so the random colouring is essentially the best you can do.`}`,
      takeaway: T`The same calculation with $K_k$ in place of triangles gives Erdős's lower bound for Ramsey numbers.`,
      followups: [
        {
          id: "ramsey-bound",
          title: "Erdős's Ramsey bound",
          teaser: "Turn the count into a lower bound on a Ramsey number.",
          level: 2,
          gen: (r) => ({ k: r.pick([6, 7, 8, 10]) }),
          prompt: (p) => T`In a uniformly random 2-colouring of $K_n$, the expected number of monochromatic copies of $K_k$ is $\binom{n}{k}\, 2^{1-\binom{k}{2}}$. If this is less than $1$, some colouring has none, so $R(k,k) > n$. Up to what $n$ does this work, as a function of $k$?`,
          answer: {
            type: "choice",
            options: () => [T`$n \approx k^2$`, T`$n \approx 2^{k/2}$`, T`$n \approx 2^{k}$`, T`$n \approx k!$`],
            correct: () => 1,
            why: [T`You can go much higher. Try $n = 2^{k/2}$ in $\binom nk \le n^k/k!$.`, null, T`Then $\binom nk 2^{-\binom k2} \approx 2^{k^2 - k^2/2}/k!$, which is huge.`, T`$\binom{n}{k}$ would be astronomically larger than $2^{\binom k2}$.`],
          },
          hints: [
            T`You need $\binom nk$ to be smaller than $2^{\binom k2 - 1}$. Compare how fast the two sides grow in $k$.`,
            T`Use $\binom nk \le n^k$ and $2^{\binom k2} \approx 2^{k^2/2}$. Which $n$ makes $n^k \approx 2^{k^2/2}$?`,
          ],
          solution: (p) => {
            const n = ramseyN(p.k), e = (p.k * (p.k - 1)) / 2 - 1;
            return T`We need $\binom{n}{${p.k}} < 2^{${e}} \approx ${N(Math.pow(2, e))}$. At $n = ${n}$ we get $\binom{${n}}{${p.k}} = ${N(choose(n, p.k))}$, which is below, and at $n = ${n + 1}$ we get $${N(choose(n + 1, p.k))}$, which is above. So $R(${p.k},${p.k}) > ${n}$.

            In general $\binom nk 2^{1-\binom k2} < 1$ whenever $n \le 2^{k/2}$, giving $R(k,k) > 2^{k/2}$. Explicit constructions lag far behind. No known explicit colouring comes close to $2^{k/2}$, so the random colouring is still the best "construction" there is.`;
          },
          takeaway: T`$R(k,k) > 2^{k/2}$, by counting expected monochromatic cliques.`,
        },
      ],
    },

    {
      id: "records",
      title: "How many times do you hire?",
      level: 2,
      gen: (r) => ({ n: r.pick([10, 20, 50, 100, 1000]) }),
      prompt: (p) => T`You interview $${p.n}$ candidates in uniformly random order and hire a candidate whenever they are better than everyone interviewed so far (the first candidate is always hired). What is the expected number of hires?`,
      answer: { type: "number", approx: true, value: (p) => harmonic(p.n), tol: 0.005, traps: [{ value: (p) => Math.log(p.n), say: T`$\ln n$ is the leading term, but the exact answer is a finite sum. Write it out.` }] },
      hints: [
        T`Candidate $i$ is hired exactly when they are the best of the first $i$ candidates.`,
        T`By symmetry, each of the first $i$ candidates is equally likely to be the best of them. So candidate $i$ is hired with probability $1/i$.`,
        (p) => T`Add up $1/i$ for $i = 1, \dots, ${p.n}$. That is the harmonic number $H_{${p.n}} \approx \ln ${p.n} + 0.577$, and the answer box accepts <code>H(${p.n})</code>.`,
      ],
      solution: (p) => T`Candidate $i$ is hired exactly when they are best among the first $i$, which has probability $1/i$. So
      $$\E[\text{hires}] = \sum_{i=1}^{${p.n}} \frac1i = H_{${p.n}} \approx ${N(harmonic(p.n), 5)}.$$
      In general $H_n = \ln n + \gamma + O(1/n)$ with $\gamma \approx 0.5772$. Even with a million candidates you expect only about $14.4$ hires. The events "candidate $i$ is hired" turn out to be independent, but we never needed that.`,
      check: (p, r) => {
        let s = 0;
        const n = p.n;
        for (let t = 0; t < 3000; t++) {
          let best = -1, c = 0;
          for (let i = 0; i < n; i++) { const v = r(); if (v > best) { best = v; c++; } }
          s += c;
        }
        return { value: s / 3000, tol: 0.03 };
      },
      takeaway: T`A random order has $H_n \approx \ln n$ left-to-right maxima on average.`,
      followups: [
        {
          id: "records-late",
          title: "Late records",
          teaser: "How many of those hires happen in the second half?",
          level: 2,
          gen: (r, p) => ({ n: p.n % 2 ? p.n + 1 : p.n }),
          prompt: (p) => T`With $${p.n}$ candidates, what is the expected number of hires among candidates $${p.n / 2 + 1}, \dots, ${p.n}$, the second half?`,
          answer: { type: "number", approx: true, value: (p) => harmonic(p.n) - harmonic(p.n / 2), tol: 0.005 },
          hints: [
            T`Use the same indicators as before, summed over the second half only.`,
            (p) => T`That is $\sum_{i=${p.n / 2 + 1}}^{${p.n}} \frac1i = H_{${p.n}} - H_{${p.n / 2}}$. Approximate each $H_m$ by $\ln m + 0.577$ and see what cancels.`,
          ],
          solution: (p) => T`$$\sum_{i=${p.n / 2 + 1}}^{${p.n}} \frac1i = H_{${p.n}} - H_{${p.n / 2}} \approx ${N(harmonic(p.n) - harmonic(p.n / 2), 4)} \xrightarrow{n\to\infty} \ln 2 \approx 0.693.$$
          However many candidates there are, you expect fewer than one hire in the second half. The second half contains a hire with probability exactly $\tfrac12$, because it does exactly when the overall best candidate is there.`,
          visual: (el, p) => curves(el, {
            x: { min: 1, max: p.n, int: true, label: "position i" },
            y: { min: 0, max: harmonic(p.n) * 1.15, label: "expected records among the first i" },
            fns: [
              { label: "H_i (exact)", color: "var(--s1)", type: "step", f: (i) => harmonic(i) },
              { label: "ln i + 0.577", color: "var(--s2)", dash: "5 4", f: (i) => Math.log(i) + 0.5772 },
            ],
            marks: [{ type: "band", x0: p.n / 2, x1: p.n, color: "var(--s1)", opacity: 0.08 }, { type: "vline", x: p.n / 2, label: "second half", color: "var(--ink-3)", width: 1 }],
          }),
          takeaway: T`Records thin out like $1/i$, so each doubling of $n$ adds about $\ln 2$ of them.`,
        },
      ],
    },

    {
      id: "maxsat",
      title: "How small can an unsatisfiable formula be?",
      level: 3,
      prompt: () => T`A 3-CNF formula has $m$ clauses, each an OR of exactly three literals on three distinct variables. A uniformly random assignment satisfies each clause with probability $7/8$. What is the smallest $m$ for which such a formula can be unsatisfiable?`,
      answer: { type: "number", int: true, value: () => 8 },
      hints: [
        T`Count the unsatisfied clauses under a uniformly random assignment. Its expectation is $m/8$.`,
        T`If $m < 8$ that expectation is below $1$. A count that averages less than $1$ must be $0$ for some assignment, so every formula with $m < 8$ is satisfiable.`,
        T`To see that $8$ is enough, look for an unsatisfiable formula on just three variables $x, y, z$.`,
      ],
      solution: () => T`Under a random assignment the expected number of unsatisfied clauses is $m/8$. If $m \le 7$ this is less than $1$, so some assignment leaves $0$ clauses unsatisfied, and every such formula is satisfiable.

      With $m = 8$, take all $8$ clauses on $x, y, z$ with every sign pattern, $(x \vee y \vee z) \wedge (x \vee y \vee \bar z) \wedge \dots \wedge (\bar x \vee \bar y \vee \bar z)$. Each assignment to $x,y,z$ falsifies exactly one of them. So the answer is $8$, and the first-moment argument is exactly tight.`,
      takeaway: "If the expected number of bad things is below 1, some outcome has no bad things.",
      followups: [
        {
          id: "maxcut",
          title: "A guaranteed cut",
          teaser: "The same argument for MAX-CUT.",
          level: 2,
          prompt: () => T`The Petersen graph has $10$ vertices and $15$ edges. Colour each vertex red or blue uniformly at random, and call an edge cut if its endpoints get different colours. What is the largest cut size this argument guarantees exists?`,
          answer: { type: "number", int: true, value: () => 8, traps: [{ value: () => 7.5, say: T`$7.5$ is the expectation. Cut sizes are integers, so what does that guarantee?` }] },
          hints: [
            T`Each edge is cut with probability $1/2$, so the expected cut has $15/2$ edges.`,
            T`A random variable is at least its mean with positive probability. Cut sizes are integers, so round in the right direction.`,
          ],
          solution: () => T`The expected cut is $15/2 = 7.5$. A random variable is at least its mean with positive probability, and cut sizes are integers, so some cut has at least $\lceil 7.5 \rceil = 8$ edges.

          The Petersen graph's maximum cut is actually $12$. It is not bipartite (it has 5-cycles), and it takes removing 3 edges to make it bipartite. The random-cut bound is a $\tfrac12$-approximation in general, and Goemans and Williamson's SDP rounding improves it to $0.878$.`,
          takeaway: T`Every graph has a cut with at least $\lceil m/2 \rceil$ edges.`,
        },
      ],
    },

    {
      id: "quicksort",
      title: "Quicksort comparisons",
      level: 2,
      gen: (r) => {
        const n = r.pick([10, 20, 50]);
        const i = r.int(1, Math.floor(n / 2));
        const j = r.int(i + 2, Math.min(n, i + 9));
        return { n, i, j };
      },
      prompt: (p) => T`Randomized quicksort sorts $${p.n}$ distinct keys, choosing each pivot uniformly at random from the current subarray. What is the probability that the keys of rank $${p.i}$ and $${p.j}$ are ever compared with each other?`,
      answer: {
        type: "number", value: (p) => 2 / (p.j - p.i + 1), tol: 0.005,
        traps: [{ value: (p) => 1 / (p.j - p.i + 1), say: T`Close. The pair is compared if the first pivot among them is <i>either</i> endpoint.` }, { value: (p) => 2 / p.n, say: T`That would be right for ranks $1$ and $n$ only. What matters is the keys between $i$ and $j$.` }],
      },
      hints: [
        T`Quicksort compares two keys only when one of them is the pivot and both are still in the same subarray.`,
        (p) => T`Look at the keys of rank $${p.i}, ${p.i + 1}, \dots, ${p.j}$. They stay together in one subarray until the first time one of them is picked as a pivot.`,
        (p) => T`That first pivot is equally likely to be any of these $${p.j - p.i + 1}$ keys. Which of those choices lead to keys $${p.i}$ and $${p.j}$ being compared, and which split them apart for good?`,
      ],
      solution: (p) => T`The keys with ranks $${p.i}$ to $${p.j}$ ($${p.j - p.i + 1}$ of them) stay in the same subarray until one of them is chosen as a pivot, and each of them is equally likely to be the first. If that first pivot is rank $${p.i}$ or $${p.j}$, the two are compared. If it is anything strictly between, they are split and never compared. So
      $$\Pr = \frac{2}{${p.j} - ${p.i} + 1} = ${N(2 / (p.j - p.i + 1), 4)}.$$`,
      check: (p, r) => {
        let hit = 0;
        const trials = 6000;
        for (let t = 0; t < trials; t++) {
          let lo = 1, hi = p.n;
          for (;;) {
            const piv = lo + Math.floor(r() * (hi - lo + 1));
            if (piv === p.i || piv === p.j) { hit++; break; }
            if (piv > p.i && piv < p.j) break;
            if (piv < p.i) lo = piv + 1; else hi = piv - 1;
          }
        }
        return { value: hit / trials, tol: 0.06 };
      },
      takeaway: "Two keys are compared exactly when one of them is the first pivot chosen from the range between them.",
      followups: [
        {
          id: "quicksort-total",
          title: "The total",
          teaser: "Sum over all pairs to get the expected number of comparisons.",
          level: 2,
          prompt: (p) => T`Sum over all pairs. What is the expected total number of comparisons made by randomized quicksort on $n = ${p.n}$ keys?`,
          answer: { type: "number", approx: true, tol: 0.005, value: (p) => 2 * (p.n + 1) * harmonic(p.n) - 4 * p.n },
          hints: [
            T`By linearity the total is $\sum_{i<j} \frac{2}{j-i+1}$, one term per pair.`,
            T`Group the pairs by their distance $d = j - i$. There are $n - d$ pairs at distance $d$, each compared with probability $\frac{2}{d+1}$.`,
            (p) => T`The sum simplifies to $2(n+1)H_n - 4n$, and the answer box accepts <code>2*${p.n + 1}*H(${p.n}) - ${4 * p.n}</code>.`,
          ],
          solution: (p) => T`$$\E[C] = \sum_{d=1}^{n-1} (n-d)\frac{2}{d+1} = 2(n+1)H_n - 4n = ${N(2 * (p.n + 1) * harmonic(p.n) - 4 * p.n, 5)}.$$
          (Substitute $k = d+1$ to get $\sum_{k=2}^{n} \frac{2(n+1-k)}{k} = 2(n+1)(H_n - 1) - 2(n-1)$.) The leading term is $2n\ln n \approx 1.386\, n\log_2 n$.`,
          check: (p, r) => {
            let total = 0;
            const trials = 2000;
            const sort = (len) => {
              if (len <= 1) return 0;
              const piv = Math.floor(r() * len);
              return len - 1 + sort(piv) + sort(len - 1 - piv);
            };
            for (let t = 0; t < trials; t++) total += sort(p.n);
            return { value: total / trials, tol: 0.02 };
          },
          takeaway: T`$\E[\text{comparisons}] = 2n\ln n + O(n)$.`,
        },
        {
          id: "quicksort-ratio",
          title: "Quicksort against the lower bound",
          teaser: "How far is that from the information-theoretic minimum?",
          level: 2,
          prompt: () => T`Any comparison sort needs at least $\log_2 n! = n\log_2 n - O(n)$ comparisons. What is the limit, as $n \to \infty$, of $\frac{\E[\text{quicksort comparisons}]}{n \log_2 n}$?`,
          answer: { type: "number", value: () => 2 * Math.LN2, tol: 0.005, traps: [{ value: () => 2, say: T`Careful with the log base. Compare $2n\ln n$ with $n\log_2 n$.` }] },
          hints: [
            T`The expected number of comparisons is $2n\ln n + O(n)$.`,
            T`Change the base of the logarithm. $\ln n = \ln 2 \cdot \log_2 n$.`,
          ],
          solution: () => T`$2n\ln n = (2\ln 2)\, n\log_2 n$, so the ratio tends to $2\ln 2 \approx 1.386$. Randomized quicksort uses about $39\%$ more comparisons than the lower bound, while mergesort uses $n\log_2 n - O(n)$. Median-of-3 pivots bring quicksort's constant down to $\tfrac{12}{7}\ln 2 \approx 1.188$.`,
          takeaway: T`Quicksort makes about $1.39\, n\log_2 n$ comparisons on average.`,
        },
      ],
    },
    {
      id: "squarefix",
      title: "Fixed points of a permutation squared",
      level: 2,
      gen: (r) => ({ n: r.pick([10, 100, 1000]) }),
      prompt: (p) => T`Let $\sigma$ be a uniformly random permutation of $\{1, \dots, ${p.n}\}$. What is the expected number of $i$ with $\sigma(\sigma(i)) = i$?`,
      answer: { type: "number", value: () => 2, traps: [{ value: () => 1, say: T`That counts the fixed points of $\sigma$. Points in $2$-cycles also come back after two steps.` }] },
      hints: [
        T`$\sigma(\sigma(i)) = i$ exactly when $i$ is a fixed point of $\sigma$ or lies in a $2$-cycle.`,
        (p) => T`$\Pr[i \text{ is in a } 2\text{-cycle}] = \sum_{j\ne i}\Pr[\sigma(i) = j,\ \sigma(j) = i] = (${p.n} - 1)\cdot\frac{1}{${p.n}\cdot${p.n - 1}}$.`,
      ],
      solution: () => T`Fixed points contribute $1$ in expectation. A given point lies in a $2$-cycle with probability $(n - 1)\cdot\frac{1}{n(n - 1)} = \frac1n$, so $2$-cycles contribute another $1$, for a total of $2$ whatever $n \ge 2$ is. In general a random permutation has $\frac1k$ expected $k$-cycles, so $1$ expected point on $k$-cycles, and the expected number of points with $\sigma^k(i) = i$ is the number of divisors of $k$, once $n \ge k$.`,
      takeaway: T`A random permutation has $1$ expected point on cycles of each length $k \le n$.`,
      check: (p, r) => {
        let tot = 0;
        const m = 4000, a = Array.from({ length: p.n }, (_, i) => i);
        for (let t = 0; t < m; t++) {
          for (let i = p.n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
          for (let i = 0; i < p.n; i++) if (a[a[i]] === i) tot++;
        }
        return { value: tot / m, tol: 0.06 };
      },
    },
  ],
};
