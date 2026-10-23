import { fmtTex as N, fmt } from "../format.js?v=6062a1f3a54a";
import { chart } from "../plot.js?v=6062a1f3a54a";
import { curves, pairedBars } from "../viz/pics.js?v=6062a1f3a54a";
import { controls, stats } from "../widgets.js?v=6062a1f3a54a";

const T = String.raw;

// Recurrences and their solutions, for the classification problem.
const RECS = [
  { tex: T`T(n) = 2T(n/2) + n`, ans: T`\Theta(n\log n)` },
  { tex: T`T(n) = 3T(n/2) + n`, ans: T`\Theta(n^{\log_2 3}) \approx \Theta(n^{1.585})` },
  { tex: T`T(n) = 4T(n/2) + n^2`, ans: T`\Theta(n^2\log n)` },
  { tex: T`T(n) = T(n/2) + 1`, ans: T`\Theta(\log n)` },
  { tex: T`T(n) = 2T(n/2) + n^2`, ans: T`\Theta(n^2)` },
  { tex: T`T(n) = 7T(n/2) + n^2`, ans: T`\Theta(n^{\log_2 7}) \approx \Theta(n^{2.81})` },
  { tex: T`T(n) = 2T(n/4) + \sqrt n`, ans: T`\Theta(\sqrt n\log n)` },
  { tex: T`T(n) = T(n/2) + T(n/3) + n`, ans: T`\Theta(n)` },
  { tex: T`T(n) = T(n/3) + T(2n/3) + n`, ans: T`\Theta(n\log n)` },
  { tex: T`T(n) = T(n-1) + n`, ans: T`\Theta(n^2)` },
  { tex: T`T(n) = 2T(n-1) + 1`, ans: T`\Theta(2^n)` },
  { tex: T`T(n) = 2T(\sqrt n) + \log n`, ans: T`\Theta(\log n\log\log n)` },
  { tex: T`T(n) = T(\sqrt n) + 1`, ans: T`\Theta(\log\log n)` },
];
const ANSWERS = [...new Set(RECS.map((r) => r.ans))];
const WHY = {
  [T`T(n) = 2T(n/2) + n`]: T`Each of the $\log_2 n$ levels of the recursion tree costs $n$.`,
  [T`T(n) = 3T(n/2) + n`]: T`Level $i$ costs $(3/2)^i n$: increasing, so the leaves dominate: $3^{\log_2 n} = n^{\log_2 3}$.`,
  [T`T(n) = 4T(n/2) + n^2`]: T`Level $i$ costs $4^i(n/2^i)^2 = n^2$: all $\log_2 n$ levels are equal.`,
  [T`T(n) = T(n/2) + 1`]: T`Constant work at each of $\log_2 n$ levels: binary search.`,
  [T`T(n) = 2T(n/2) + n^2`]: T`Level $i$ costs $n^2/2^i$: geometric decreasing, so the root dominates.`,
  [T`T(n) = 7T(n/2) + n^2`]: T`Level $i$ costs $(7/4)^i n^2$: increasing, leaves dominate: $7^{\log_2 n} = n^{\log_2 7}$ (Strassen).`,
  [T`T(n) = 2T(n/4) + \sqrt n`]: T`Level $i$ costs $2^i\sqrt{n/4^i} = \sqrt n$: equal levels, $\log_4 n$ of them.`,
  [T`T(n) = T(n/2) + T(n/3) + n`]: T`Level $i$ costs at most $(5/6)^i n$: geometric decreasing, root dominates.`,
  [T`T(n) = T(n/3) + T(2n/3) + n`]: T`Each level costs $n$ (until the short branches end), over $\Theta(\log n)$ levels.`,
  [T`T(n) = T(n-1) + n`]: T`$n + (n-1) + \dots + 1$: selection sort.`,
  [T`T(n) = 2T(n-1) + 1`]: T`The number of calls doubles each level: Towers of Hanoi.`,
  [T`T(n) = 2T(\sqrt n) + \log n`]: T`Substitute $m = \log n$: $S(m) = 2S(m/2) + m = \Theta(m\log m)$.`,
  [T`T(n) = T(\sqrt n) + 1`]: T`$\log n$ halves each step, so there are $\log\log n$ steps.`,
};

export default {
  id: "sums",
  name: "Sums, telescoping & recurrences",
  short: "Sums & recurrences",
  area: "asym",
  blurb: "Collapse sums and products by telescoping, bound them by geometric series, and read recurrences off a recursion tree.",
  seeAlso: ["growth", "einequalities", "linearity"],
  learn: {
    intro: T`Three ideas evaluate or bound most sums in algorithm analysis.

    **Telescoping**: if each term is a difference $a_{k+1} - a_k$, the sum collapses to $a_{n+1} - a_1$ (and a product of ratios $a_{k+1}/a_k$ collapses to $a_{n+1}/a_1$). Partial fractions are the usual way to expose it: $\frac{1}{k(k+1)} = \frac1k - \frac1{k+1}$. Amortized analysis with a potential function is telescoping in disguise.

    **Geometric series dominate**: if consecutive terms shrink (or grow) by a constant factor, the sum is a constant times its largest term. This is the whole content of the master theorem: in a recursion tree, the cost per level is geometric, so either the root, the leaves, or (if all levels are equal) the number of levels times one level dominates.

    **Sums versus integrals**: for monotone $f$, $\sum_{k=1}^n f(k)$ is within one term of $\int_1^n f$.`,
    facts: [
      { name: "Telescoping", tex: T`$$\sum_{k=1}^{n} (a_{k+1} - a_k) = a_{n+1} - a_1, \qquad \prod_{k=1}^{n}\frac{a_{k+1}}{a_k} = \frac{a_{n+1}}{a_1}$$` },
      { name: "Geometric series", tex: T`$$\sum_{k=0}^{n} x^k = \frac{x^{n+1} - 1}{x - 1}, \qquad \sum_{k\ge 1} kx^k = \frac{x}{(1-x)^2}\ \ (|x| < 1)$$`, when: T`So $\sum_{k \ge 1} k/2^k = 2$: the average "height" of a node in a balanced binary tree is $O(1)$.` },
      { name: "Master theorem", tex: T`$$T(n) = aT(n/b) + \Theta(n^c):\quad T(n) = \begin{cases}\Theta(n^c) & c > \log_b a \\ \Theta(n^c\log n) & c = \log_b a \\ \Theta(n^{\log_b a}) & c < \log_b a\end{cases}$$`, when: "Root-heavy, balanced, or leaf-heavy recursion tree." },
      { name: "Akra–Bazzi (uneven splits)", tex: T`$$T(n) = \sum_i a_iT(b_in) + g(n):\quad \text{find } p \text{ with } \sum_i a_ib_i^p = 1;\ \ T(n) = \Theta\Big(n^p\Big(1 + \int_1^n \frac{g(u)}{u^{p+1}}du\Big)\Big)$$`, when: T`E.g. $T(n) = T(n/2) + T(n/3) + n$: $p < 1$, so $T = \Theta(n)$.` },
      { name: "Sum versus integral", tex: T`$$\int_1^{n+1} f(x)\,dx \le \sum_{k=1}^n f(k) \le f(1) + \int_1^n f(x)\,dx \quad (f \text{ decreasing})$$`, when: T`Gives $\ln(n+1) \le H_n \le 1 + \ln n$.` },
    ],
    sections: [
      {
        title: "Amortization is telescoping",
        body: T`With a potential function $\Phi \ge 0$ (starting at $0$), define amortized cost $\hat c_i = c_i + \Phi_i - \Phi_{i-1}$. Then $\sum_i c_i = \sum_i \hat c_i - (\Phi_n - \Phi_0) \le \sum_i\hat c_i$: the potential terms telescope away. For a doubling array, $\Phi = 2\cdot\text{size} - \text{capacity}$ makes every insertion cost $3$ amortized.`,
      },
    ],
    playground: {
      title: "Recursion tree, level by level",
      caption: T`Cost of each level of the recursion tree for $T(n) = aT(n/b) + n^c$, with $n = b^{L}$. Level $i$ has $a^i$ subproblems of size $n/b^i$, costing $a^i(n/b^i)^c = n^c(a/b^c)^i$ in total: a geometric sequence with ratio $a/b^c$. Ratio below $1$: the root dominates. Ratio $1$: every level costs the same. Above $1$: the leaves dominate.`,
      mount(el) {
        let a = 3, b = 2, c = 1, L = 12;
        controls(el, [
          { id: "a", type: "range", label: "a", min: 1, max: 9, value: a },
          { id: "b", type: "range", label: "b", min: 2, max: 4, value: b },
          { id: "c", type: "range", label: "c", min: 0, max: 3, step: 0.5, value: c, fmt: (v) => v.toFixed(1) },
          { id: "L", type: "range", label: "levels", min: 4, max: 20, value: L },
        ], (v) => { a = v.a; b = v.b; c = v.c; L = v.L; draw(); });
        const ch = chart(el, { height: 240, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "ratio", label: "Ratio a / b^c" }, { id: "case", label: "Dominated by" }, { id: "ans", label: "T(n)" }]);
        function draw() {
          const n = Math.pow(b, L), ratio = a / Math.pow(b, c);
          const data = [];
          for (let i = 0; i <= L; i++) data.push([i, Math.pow(a, i) * Math.pow(n / Math.pow(b, i), c)]);
          const total = data.reduce((s, d) => s + d[1], 0);
          const ymax = Math.max(...data.map((d) => d[1]));
          ch.update({
            x: { min: -0.6, max: L + 0.6, label: "level i (0 = root)", name: "level", int: true },
            y: { min: 0, max: ymax * 1.12, label: "total cost of the level", tipFmt: (v) => fmt(v, 3) },
            series: [{ label: "cost", color: ratio < 0.999 ? "var(--s1)" : ratio > 1.001 ? "var(--s2)" : "var(--s3)", type: "bars", step: 1, data }],
          });
          const crit = Math.log(a) / Math.log(b);
          st.update({
            ratio: fmt(ratio, 3),
            case: ratio < 0.999 ? "the root" : ratio > 1.001 ? "the leaves" : "all levels equally",
            ans: ratio < 0.999 ? `Θ(n^${c})` : ratio > 1.001 ? `Θ(n^${fmt(crit, 3)})` : `Θ(n^${c} log n)`,
          });
          void total;
        }
        draw();
      },
    },
    thumbs: [
      T`Look for a difference: partial fractions, $\frac{1}{k!} - \frac{1}{(k+1)!}$, $\ln\frac{k+1}{k}$, or a potential function.`,
      T`A sum whose terms grow or shrink geometrically is $\Theta(\text{largest term})$. Only "flat" sums pick up a factor of the number of terms.`,
      T`For recurrences, draw the tree and compute the cost per level before reaching for a theorem.`,
      T`$\sum_{k\le n} k^p = \Theta(n^{p+1})$, $\sum_{k \le n} 1/k = \Theta(\log n)$, $\sum_k 1/k^2 = \pi^2/6$.`,
    ],
    uses: [
      T`<b>Heapify in linear time:</b> $\sum_h h\cdot n/2^{h+1} = O(n)$.`,
      T`<b>Dynamic arrays and hash table resizing:</b> geometric growth gives $O(1)$ amortized cost.`,
      T`<b>Divide and conquer:</b> Karatsuba ($n^{1.585}$), Strassen ($n^{2.81}$), median of medians ($T(n/5) + T(7n/10) + n = \Theta(n)$).`,
      T`<b>Probability:</b> telescoping products for survival probabilities, $\prod_k(1 - \frac1k)$, and reservoir sampling.`,
    ],
  },

  problems: [
    {
      id: "telescope",
      title: "A sum that collapses",
      level: 1,
      gen: (r) => ({ n: r.pick([9, 99, 999]) }),
      prompt: (p) => T`Evaluate $\displaystyle\sum_{k=1}^{${p.n}} \frac{1}{k(k+1)}$.`,
      answer: { type: "number", tol: 1e-6, value: (p) => 1 - 1 / (p.n + 1) },
      hints: [T`$\frac{1}{k(k+1)} = \frac1k - \frac1{k+1}$.`],
      solution: (p) => T`$\sum_{k=1}^{${p.n}}\left(\frac1k - \frac1{k+1}\right) = 1 - \frac{1}{${p.n + 1}} = ${N(1 - 1 / (p.n + 1), 6)}$: every inner term cancels with its neighbour.`,
      takeaway: "Partial fractions expose telescoping.",
      followups: [
        {
          id: "telescope-three",
          title: "Three factors",
          teaser: "One more factor in the denominator.",
          level: 2,
          prompt: () => T`Evaluate $\displaystyle\sum_{k=1}^{\infty} \frac{1}{k(k+1)(k+2)}$.`,
          answer: { type: "number", tol: 1e-6, value: () => 0.25 },
          hints: [T`$\frac{1}{k(k+1)(k+2)} = \frac12\left(\frac{1}{k(k+1)} - \frac{1}{(k+1)(k+2)}\right)$.`],
          solution: () => T`It telescopes to $\frac12\cdot\frac{1}{1\cdot 2} = \frac14$. In general $\sum_{k\ge1}\frac{1}{k(k+1)\cdots(k+m)} = \frac{1}{m\cdot m!}$.`,
          takeaway: "Differences of shorter products telescope longer ones.",
        },
      ],
    },

    {
      id: "product",
      title: "A product that collapses",
      level: 2,
      gen: (r) => ({ n: r.pick([10, 100, 1000]) }),
      prompt: (p) => T`Evaluate $\displaystyle\prod_{k=2}^{${p.n}}\left(1 - \frac{1}{k^2}\right)$.`,
      answer: { type: "number", tol: 1e-6, value: (p) => (p.n + 1) / (2 * p.n) },
      hints: [T`$1 - \frac1{k^2} = \frac{k-1}{k}\cdot\frac{k+1}{k}$. Each factor telescopes separately.`],
      solution: (p) => T`$\prod_{k=2}^n\frac{k-1}{k} = \frac1n$ and $\prod_{k=2}^n\frac{k+1}{k} = \frac{n+1}{2}$, so the product is $\frac{n+1}{2n} = ${N((p.n + 1) / (2 * p.n), 6)} \to \tfrac12$.`,
      takeaway: "Factor, then telescope each factor.",
      followups: [
        {
          id: "product-cubes",
          title: "A classic",
          teaser: "A harder one with cubes.",
          level: 3,
          prompt: () => T`Evaluate $\displaystyle\prod_{k=2}^{\infty}\frac{k^3 - 1}{k^3 + 1}$.`,
          answer: { type: "number", tol: 1e-5, value: () => 2 / 3 },
          hints: [T`$k^3 - 1 = (k-1)(k^2 + k + 1)$ and $k^3 + 1 = (k+1)(k^2 - k + 1)$.`, T`Notice $(k+1)^2 - (k+1) + 1 = k^2 + k + 1$.`],
          solution: () => T`$\prod\frac{k-1}{k+1}$ telescopes (with a shift of $2$) to $\frac{1\cdot 2}{n(n+1)}$, and $\prod\frac{k^2+k+1}{k^2-k+1}$ telescopes because the numerator at $k$ equals the denominator at $k+1$, giving $\frac{n^2+n+1}{3}$. The product up to $n$ is $\frac{2(n^2+n+1)}{3n(n+1)} \to \frac23$.`,
          takeaway: "Look for a factor whose value at k matches another's at k + 1.",
        },
      ],
    },

    {
      id: "recurrence",
      title: "Read off the recurrence",
      level: 1,
      gen: (r) => {
        const rec = r.pick(RECS);
        const others = r.shuffle(ANSWERS.filter((a) => a !== rec.ans)).slice(0, 3);
        const options = r.shuffle([rec.ans, ...others]);
        return { tex: rec.tex, ans: rec.ans, options };
      },
      prompt: (p) => T`Solve $${p.tex}$ (with $T$ of a constant equal to a constant).`,
      answer: { type: "choice", options: (p) => p.options.map((o) => `$${o}$`), correct: (p) => p.options.indexOf(p.ans) },
      hints: [T`Draw the recursion tree and compute the total cost of level $i$. Is it growing, shrinking, or constant in $i$?`],
      solution: (p) => T`$${p.tex} \implies ${p.ans}$. ${WHY[p.tex]}`,
      takeaway: "Root-heavy, balanced, or leaf-heavy: the per-level cost decides.",
      followups: [
        {
          id: "recurrence-uneven",
          title: "Median of medians",
          teaser: "An uneven split from a famous algorithm.",
          level: 2,
          prompt: () => T`The median-of-medians selection algorithm satisfies $T(n) \le T(n/5) + T(7n/10) + O(n)$. What is $T(n)$?`,
          answer: { type: "choice", options: () => [T`$\Theta(n)$`, T`$\Theta(n\log n)$`, T`$\Theta(n^{1.1})$`, T`$\Theta(n\log\log n)$`], correct: () => 0, why: [null, T`That would need the two parts to sum to the whole: $\frac15 + \frac7{10} = \frac9{10} < 1$.`, T`The level costs shrink geometrically.`, T`The level costs shrink geometrically.`] },
          solution: () => T`The subproblem sizes sum to $\frac{9}{10}n$, so level $i$ of the recursion tree costs at most $(0.9)^i\cdot O(n)$, a geometric series summing to $O(10n)$. Groups of $5$ are the smallest odd size where the fractions add to less than $1$: with groups of $3$, $T(n/3) + T(2n/3) + n = \Theta(n\log n)$.`,
          takeaway: "If the subproblem sizes sum to a constant fraction less than 1, the work is linear.",
        },
      ],
    },

    {
      id: "dynarray",
      title: "Growing an array",
      level: 2,
      gen: (r) => ({ g: r.pick([2, 1.5, 3, 4]) }),
      prompt: (p) => T`A dynamic array multiplies its capacity by $${p.g}$ whenever it is full, copying every element to the new buffer. Ignoring rounding, at most how many element copies per insertion does this cost, amortized over a long run (the worst case is right after a resize)?`,
      answer: { type: "number", tol: 0.01, value: (p) => p.g / (p.g - 1), traps: [{ value: (p) => 1 / (p.g - 1), say: T`That counts the earlier copies but not the final resize. Include the copy of all $n$ elements at the last resize.` }] },
      hints: [(p) => T`Right after a resize at size $n$, the copies so far were $n + n/${p.g} + n/${p.g}^2 + \cdots$.`],
      solution: (p) => T`After a resize at size $n$, the total copying is $n\left(1 + \frac1{${p.g}} + \frac1{${p.g}^2} + \cdots\right) = n\cdot\frac{${p.g}}{${p.g} - 1}$, so $${N(p.g / (p.g - 1), 4)}$ copies per element. A smaller growth factor wastes less memory but copies more: factor $2$ gives $2$, factor $1.5$ gives $3$.`,
      visual: (el, p) => {
        let cap = 1, total = 0;
        const cost = [], avg = [];
        for (let i = 1; i <= 300; i++) {
          let c = 0;
          if (i > cap) { c = cap; cap = Math.max(cap + 1, Math.ceil(cap * p.g)); }
          total += c;
          if (c > 0) cost.push([i, c]);
          avg.push([i, total / i]);
        }
        chart(el, {
          height: 230,
          x: { min: 0, max: 300, label: "insertion number", name: "insertion" },
          y: { min: 0.5, max: 600, log: true, label: "element copies (log scale)" },
          series: [
            { label: "copies at this insertion (a resize)", color: "var(--s1)", type: "bars", step: 2, data: cost },
            { label: "average copies per insertion so far", color: "var(--s2)", data: avg.filter((d) => d[1] > 0) },
          ],
          marks: [{ type: "hline", y: p.g / (p.g - 1), label: `α/(α − 1) = ${fmt(p.g / (p.g - 1), 3)}`, color: "var(--ink-3)", width: 1 }],
        });
      },
      takeaway: T`Geometric growth by $\alpha$: amortized $\frac{\alpha}{\alpha - 1}$ copies per insert.`,
      followups: [
        {
          id: "dynarray-additive",
          title: "Growing by a constant",
          teaser: "What if it grows by a fixed amount instead?",
          level: 2,
          prompt: () => T`Instead, the array grows by $1000$ slots each time it fills. About how many element copies does it make in total over $10^6$ insertions?`,
          answer: { type: "number", approx: true, tol: 0.01, value: () => (1000 * 999 * 1000) / 2 },
          hints: [T`Resizes happen at sizes $1000, 2000, \dots$, copying that many elements each time.`],
          solution: () => T`$1000 + 2000 + \dots + 999{,}000 = 1000\cdot\frac{999\cdot 1000}{2} \approx 5\times 10^8$, i.e. $\Theta(n^2/c)$: $500$ copies per insertion on average, against $2$ for doubling.`,
          takeaway: "Arithmetic growth is quadratic total work; geometric growth is linear.",
        },
        {
          id: "dynarray-shrink",
          title: "Shrinking safely",
          teaser: "Now allow deletions. When should it shrink?",
          level: 2,
          prompt: () => T`With deletions, the array also halves its capacity to save memory. Which rule keeps every operation $O(1)$ amortized?`,
          answer: { type: "choice", options: () => ["Halve when the array becomes half full", "Halve when the array becomes a quarter full", "Halve when it becomes 90% full", "Never shrink"], correct: () => 1, why: [T`At exactly half full, alternating insert/delete forces a doubling and a halving every operation: $\Theta(n)$ each.`, null, T`It would shrink when nearly full and immediately need to grow again.`, "That's O(1) amortized time, but it doesn't save memory, which was the point."] },
          solution: () => T`Shrinking at a quarter full leaves the array half full after shrinking, so at least $n/4$ operations happen before the next resize, paying for its $O(n)$ copying. Shrinking at half full can thrash: insert to trigger a doubling, delete to trigger a halving, and repeat.`,
          takeaway: "Leave slack on both sides of a resize threshold.",
        },
      ],
    },

    {
      id: "heapify",
      title: "Why heapify is linear",
      level: 2,
      gen: (r) => ({ h: r.pick([9, 14, 19]) }),
      prompt: (p) => T`Bottom-up heap construction sifts each node down at most its height. In a perfect binary tree with $n = 2^{${p.h + 1}} - 1$ nodes (heights $0$ to $${p.h}$), what is the sum of all node heights?`,
      answer: { type: "number", int: true, value: (p) => 2 ** (p.h + 1) - 1 - (p.h + 1) },
      hints: [(p) => T`There are $2^{${p.h} - j}$ nodes at height $j$.`, T`$\sum_j j\,2^{h-j} = 2^h\sum_j j/2^j$ and $\sum_{j\ge1} j/2^j = 2$. The exact finite sum is $n - (h + 1)$.`],
      solution: (p) => T`$\sum_{j=0}^{${p.h}} j\cdot 2^{${p.h}-j} = 2^{${p.h + 1}} - ${p.h} - 2 = n - (h+1) = ${2 ** (p.h + 1) - 1 - (p.h + 1)}$. Less than $n$! Most nodes are near the bottom, where sifting down is cheap; the expensive ones near the root are rare. So heapify is $O(n)$, while inserting the keys one by one (sifting up, cost up to the depth) is $\Theta(n\log n)$ in the worst case.`,
      visual: (el, p) => chart(el, {
        height: 210,
        x: { min: -0.6, max: p.h + 0.6, int: true, label: "height j", name: "height" },
        y: { min: 0, max: 2 ** (p.h - 1) * 1.15, label: "(nodes at height j) × j" },
        series: [{ label: "sift-down work at height j", color: "var(--s1)", type: "bars", step: 1, data: Array.from({ length: p.h + 1 }, (_, j) => [j, j * 2 ** (p.h - j)]) }],
      }),
      takeaway: T`$\sum_h h\cdot n/2^{h+1} = O(n)$: weight by how many nodes sit at each height.`,
    },
  ],
};
