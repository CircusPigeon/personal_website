import { harmonic, lfact, logChoose } from "../num.js?v=6062a1f3a54a";
import { fmtTex as N, fmt } from "../format.js?v=6062a1f3a54a";
import { chart } from "../plot.js?v=6062a1f3a54a";
import { curves, pairedBars } from "../viz/pics.js?v=6062a1f3a54a";
import { div } from "../widgets.js?v=6062a1f3a54a";

const T = String.raw;
const LOG2E = Math.LOG2E;

// Growth classes: rank orders them asymptotically (equal rank = Theta of each other).
const POOL = [
  { tex: T`n^{1/\log_2 n}`, rank: -1 },
  { tex: T`\log^* n`, rank: 0 },
  { tex: T`\log\log n`, rank: 1 },
  { tex: T`\sqrt{\log n}`, rank: 2 },
  { tex: T`\log n`, rank: 3 },
  { tex: T`\log(n^{10})`, rank: 3 },
  { tex: T`\log^2 n`, rank: 4 },
  { tex: T`2^{\sqrt{\log n}}`, rank: 5 },
  { tex: T`n^{1/\log\log n}`, rank: 6 },
  { tex: T`n^{0.01}`, rank: 7 },
  { tex: T`\sqrt n`, rank: 8 },
  { tex: T`n/\log n`, rank: 9 },
  { tex: T`n`, rank: 10 },
  { tex: T`\log(n!)`, rank: 11 },
  { tex: T`n\log n`, rank: 11 },
  { tex: T`n^{1.5}`, rank: 12 },
  { tex: T`4^{\log_2 n}`, rank: 13 },
  { tex: T`n^2`, rank: 13 },
  { tex: T`(\log n)^{\log n}`, rank: 14 },
  { tex: T`n^{\log\log n}`, rank: 14 },
  { tex: T`n^{\log n}`, rank: 15 },
  { tex: T`2^{\sqrt n}`, rank: 16 },
  { tex: T`2^n`, rank: 17 },
  { tex: T`3^n`, rank: 18 },
  { tex: T`n!`, rank: 19 },
  { tex: T`n^n`, rank: 20 },
  { tex: T`2^{2^n}`, rank: 21 },
];

// Pairs of running times / recurrences: winner is "A", "B" or "same".
const DUELS = [
  { a: T`T(n) = 2T(n/2) + n\log n`, b: T`T(n) = 3T(n/2) + n`, win: "A", why: T`A is $\Theta(n\log^2 n)$ (every level costs $n\log n$-ish, over $\log n$ levels); B is $\Theta(n^{\log_2 3}) = \Theta(n^{1.585})$. Any polynomial gap beats any log factor.` },
  { a: T`T(n) = 4T(n/2) + n^2`, b: T`T(n) = T(n/2) + n^2`, win: "B", why: T`A has $\log n$ equal levels: $\Theta(n^2\log n)$. B is root-dominated: $\Theta(n^2)$.` },
  { a: T`T(n) = 8T(n/2) + n^2`, b: T`T(n) = 7T(n/2) + n^{2.8}`, win: "B", why: T`A is $\Theta(n^3)$. In B, $\log_2 7 \approx 2.807 > 2.8$, so the leaves still dominate: $\Theta(n^{2.807})$.` },
  { a: T`T(n) = T(n/2) + T(n/4) + n`, b: T`T(n) = 2T(n/2) + 1`, win: "same", why: T`A: the sizes sum to $\tfrac34 n$, so it's root-dominated, $\Theta(n)$. B: the tree has $\Theta(n)$ nodes of constant cost, $\Theta(n)$.` },
  { a: T`T(n) = 2T(n/2) + n/\log n`, b: T`T(n) = 2T(n/2) + n`, win: "A", why: T`The master theorem doesn't cover A (it falls in the gap between cases). Level $i$ costs $n/\log(n/2^i) = n/(\log n - i)$; summing over $i$ gives $n H_{\log n} = \Theta(n\log\log n)$, against B's $\Theta(n\log n)$.` },
  { a: T`T(n) = T(\sqrt n) + 1`, b: T`\text{binary search: } T(n) = T(n/2) + 1`, win: "A", why: T`A takes $\log\log n$ steps (each halves $\log n$); B takes $\log n$.` },
  { a: T`2^{\sqrt{n\log n}}`, b: T`2^{(\log n)^3}`, win: "B", why: T`Compare exponents: $(\log n)^3 \ll \sqrt{n\log n}$. Quasi-polynomial beats subexponential: this is roughly Babai's graph isomorphism algorithm against the earlier $2^{O(\sqrt{n\log n})}$ bound.` },
  { a: T`n^{100}`, b: T`1.0001^n`, win: "A", why: T`Exponential eventually wins, but only once $0.0001\,n \gtrsim 100\ln n$, near $n \approx 1.7\times 10^7$.` },
  { a: T`2^n`, b: T`3^{n/2}`, win: "B", why: T`$3^{n/2} = (\sqrt 3)^n \approx 1.732^n$, exponentially smaller than $2^n$.` },
  { a: T`T(n) = 3T(n/3) + n\log n`, b: T`T(n) = 2T(n/2) + n\log n`, win: "same", why: T`Both have $\Theta(\log n)$ levels each costing $\Theta(n\log n)$ at the top, giving $\Theta(n\log^2 n)$ either way.` },
  { a: T`\text{TSP by trying all tours: } n!`, b: T`\text{Held–Karp DP: } n^2 2^n`, win: "B", why: T`$n! = 2^{\Theta(n\log n)}$ while $n^22^n = 2^{n + O(\log n)}$.` },
  { a: T`n\log n`, b: T`n\,2^{\log^* n}`, win: "B", why: T`$2^{\log^* n}$ grows slower than any fixed iterate $\log\log\cdots\log n$, so in particular it is $o(\log n)$.` },
];

// Counts of combinatorial objects on n labelled elements, by growth rank.
const COUNTS = [
  { what: "balanced binary strings (n/2 ones)", tex: T`\binom{n}{n/2} \approx 2^n\sqrt{2/(\pi n)}`, rank: 0 },
  { what: "subsets", tex: T`2^n`, rank: 1 },
  { what: "binary trees with n nodes", tex: T`C_n \approx \frac{4^n}{\sqrt\pi\, n^{3/2}}`, rank: 2 },
  { what: "set partitions (Bell numbers)", tex: T`B_n = \Big(\frac{n}{\ln n}\Big)^{n(1+o(1))}`, rank: 3 },
  { what: "permutations", tex: T`n! \approx \Big(\frac ne\Big)^n\sqrt{2\pi n}`, rank: 4 },
  { what: "labelled trees", tex: T`n^{n-2}`, rank: 5 },
  { what: "functions from [n] to itself", tex: T`n^n`, rank: 6 },
  { what: "graphs", tex: T`2^{\binom n2}`, rank: 7 },
];

// log2 of each function at n = 2^L, for the race plot
const RACE = [
  { id: "loglog", label: "log log n", f: (L) => Math.log2(Math.max(1e-9, Math.log2(Math.max(L, 1.0001)))), on: false },
  { id: "log", label: "log n", f: (L) => Math.log2(L), on: true },
  { id: "log3", label: "log³ n", f: (L) => 3 * Math.log2(L), on: false },
  { id: "sqrt", label: "√n", f: (L) => L / 2, on: true },
  { id: "n", label: "n", f: (L) => L, on: true },
  { id: "nlogn", label: "n log n", f: (L) => L + Math.log2(L), on: false },
  { id: "n2", label: "n²", f: (L) => 2 * L, on: true },
  { id: "n10", label: "n¹⁰", f: (L) => 10 * L, on: false },
  { id: "nloglog", label: "n^(log log n)", f: (L) => L * Math.log2(L), on: false },
  { id: "2sqrt", label: "2^√n", f: (L) => Math.sqrt(2 ** L), on: false },
  { id: "2n", label: "2ⁿ", f: (L) => 2 ** L, on: true },
  { id: "fact", label: "n!", f: (L) => lfact(2 ** L) * LOG2E, on: false },
];

export default {
  id: "growth",
  name: "Growth rates & estimates",
  short: "Growth rates",
  area: "asym",
  blurb: "Ordering functions, Stirling, binomial coefficients, harmonic numbers: estimating big quantities in your head.",
  seeAlso: ["sums", "einequalities", "info"],
  learn: {
    intro: T`Most asymptotic comparisons become easy after taking logarithms: to compare $f$ and $g$, compare $\log f$ and $\log g$, and repeat if needed. $n^{\log\log n}$ and $(\log n)^{\log n}$ look different, but both have logarithm $\log n\cdot\log\log n$.

    A few estimates do most of the remaining work. **Stirling**: $n! \approx \sqrt{2\pi n}\,(n/e)^n$, so $\log_2 n! = n\log_2 n - 1.44n + O(\log n)$. **Binomials**: $\binom nk \approx (en/k)^k$ for small $k$, $\binom{n}{n/2} \approx 2^n/\sqrt{\pi n/2}$, and $\binom{n}{\alpha n} = 2^{(h(\alpha) + o(1))n}$. **Harmonic numbers**: $H_n = \ln n + 0.577 + O(1/n)$.`,
    facts: [
      { name: "The hierarchy", tex: T`$$1 \ll \log^* n \ll \log\log n \ll \log n \ll \log^{k} n \ll 2^{\sqrt{\log n}} \ll n^{\eps} \ll n \ll n\log n \ll n^{k} \ll n^{\log n} \ll 2^{n^{\eps}} \ll 2^n \ll n! \ll n^n$$`, when: T`$\log^* n$ is the number of times you apply $\log_2$ before reaching $1$; it's at most $5$ for $n \le 2^{65536}$.` },
      { name: "Stirling", tex: T`$$n! = \sqrt{2\pi n}\left(\frac ne\right)^n\big(1 + O(1/n)\big), \qquad \ln n! = n\ln n - n + O(\log n)$$`, when: "Relative error under 1% already at n = 10." },
      { name: "Binomial coefficients", tex: T`$$\left(\frac nk\right)^k \le \binom nk \le \left(\frac{en}{k}\right)^k, \qquad \binom{2m}{m} \sim \frac{4^m}{\sqrt{\pi m}}$$`, when: "The first pair is the workhorse for union bounds over k-subsets." },
      { name: "Harmonic numbers", tex: T`$$H_n = \sum_{k=1}^n \frac1k = \ln n + \gamma + \frac{1}{2n} - O(n^{-2}), \qquad \gamma \approx 0.5772$$`, when: T`Also $\sum_{p \le n} 1/p = \ln\ln n + O(1)$ over primes.` },
      { name: "Useful identities", tex: T`$$a^{\log_b c} = c^{\log_b a}, \qquad n^{1/\log_2 n} = 2, \qquad 4^{\log_2 n} = n^2$$`, when: "Most 'surprising' asymptotic equalities are one of these in disguise." },
    ],
    sections: [
      {
        title: "Comparing by logarithms",
        body: T`Write $L = \log_2 n$. Then $\log_2$ of the common functions are: $n^k \to kL$; $n^{\log\log n} \to L\log L$; $n^{\log n} \to L^2$; $2^{\sqrt n} \to 2^{L/2}$; $2^n \to 2^L$; $n! \to \approx L\,2^L$. Comparing these as functions of $L$ is usually obvious.

        One caution: $f = \Theta(g)$ needs the logs to differ by $O(1)$, not just to agree in their leading term. $\log_2 n^2 = 2L$ and $\log_2 n = L$ are both "linear in $L$" but $n^2 \ne \Theta(n)$; $\log_2 2^{n+1} = \log_2 2^n + 1$, so those two are $\Theta$ of each other.`,
      },
    ],
    playground: {
      title: "A race between functions",
      caption: T`$\log_2 f(n)$ against $\log_2 n$. Polynomials are straight lines with slope equal to the degree; exponentials curve upward; polylogarithms flatten out. Hover to read off values; toggle functions with the chips.`,
      mount(el) {
        const on = new Set(RACE.filter((r) => r.on).map((r) => r.id));
        let maxL = 40;
        const chips = div(el, "chips");
        chips.style.marginBottom = "10px";
        chips.innerHTML = RACE.map((r) => `<button type="button" class="chip${on.has(r.id) ? " on" : ""}" data-id="${r.id}">${r.label}</button>`).join("");
        chips.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
          if (on.has(b.dataset.id)) on.delete(b.dataset.id); else on.add(b.dataset.id);
          b.classList.toggle("on");
          draw();
        }));
        const c = chart(el, { height: 300, x: { min: 1, max: maxL }, y: { min: 0, max: 100 }, series: [] });
        const colors = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)", "var(--s6)", "var(--s7)", "var(--s8)"];
        function draw() {
          const active = RACE.filter((r) => on.has(r.id));
          const ymax = 200;
          c.update({
            x: { min: 1, max: maxL, label: "log₂ n", name: "log₂ n" },
            y: { min: 0, max: ymax, label: "log₂ f(n)", tipFmt: (v) => fmt(v, 4) },
            series: active.map((r) => {
              const data = [];
              // stop each curve once it leaves the top of the plot, rather than running along the edge
              for (let L = 1; L <= maxL; L += 0.25) {
                const y = r.f(L);
                data.push([L, y]);
                if (y > ymax) break;
              }
              return { label: r.label, color: colors[RACE.indexOf(r) % colors.length], data };
            }),
          });
        }
        draw();
      },
    },
    thumbs: [
      T`Take logs (twice if needed). Exponents are where the growth lives.`,
      T`Bases of logarithms don't matter inside $\Theta$ ($\log_2 n = \Theta(\ln n)$); bases of exponentials do ($2^n = o(3^n)$).`,
      T`$\log_2 10 \approx 3.32$, $2^{10} \approx 10^3$, $\ln 2 \approx 0.69$, $e^{10} \approx 22{,}000$, $\log_2 e \approx 1.44$: enough for nearly every estimate.`,
      T`"Asymptotically faster" can take a long time to matter: $2^n$ only passes $n^{100}$ near $n = 1000$.`,
    ],
    uses: [
      T`<b>Lower bounds:</b> $\log_2 n! \approx n\log_2 n$ comparisons to sort; $\log_2\binom{n}{k} \approx k\log_2(n/k)$ bits to name a $k$-subset.`,
      T`<b>Union bounds over subsets:</b> $\binom nk \le (en/k)^k$ turns "for every $k$-set" into a $k\log(n/k)$ term in an exponent.`,
      T`<b>Union–find:</b> $O(\alpha(n))$ amortized, where the inverse Ackermann function grows slower than $\log^* n$.`,
      T`<b>Fine-grained complexity:</b> distinguishing $n^2/\log n$ from $n^2/2^{\Omega(\sqrt{\log n})}$ from $n^{2-\eps}$.`,
    ],
  },

  problems: [
    {
      id: "fastest",
      title: "Which grows fastest?",
      level: 1,
      gen: (r) => {
        for (;;) {
          const pick = r.shuffle(POOL).slice(0, 4);
          if (new Set(pick.map((x) => x.rank)).size === 4) return { pick, slow: r() < 0.35 };
        }
      },
      prompt: (p) => T`Which of these functions grows ${p.slow ? "slowest" : "fastest"} as $n \to \infty$?`,
      answer: {
        type: "choice",
        options: (p) => p.pick.map((x) => `$${x.tex}$`),
        correct: (p) => {
          const ranks = p.pick.map((x) => x.rank);
          const target = p.slow ? Math.min(...ranks) : Math.max(...ranks);
          return ranks.indexOf(target);
        },
      },
      hints: [T`Take $\log_2$ of each, writing $L = \log_2 n$.`],
      solution: (p) => {
        const sorted = p.pick.slice().sort((a, b) => a.rank - b.rank);
        return T`In increasing order of growth: $${sorted.map((x) => x.tex).join(" \\ll ")}$.

        Taking $\log_2$ with $L = \log_2 n$ makes the comparisons routine: for instance $\log_2 n^{\log\log n} = L\log_2 L$, $\log_2 2^{\sqrt{\log n}} = \sqrt L$, $\log_2 n^{0.01} = 0.01L$, and $n^{1/\log_2 n} = 2$ is a constant.`;
      },
      takeaway: "Compare logarithms; repeat if the logs still look alike.",
      followups: [
        {
          id: "same-growth",
          title: "Twins",
          teaser: "Which pair grows at exactly the same rate?",
          level: 1,
          prompt: () => T`Which pair consists of two functions that are $\Theta$ of each other?`,
          answer: {
            type: "choice",
            options: () => [T`$n^{\log\log n}$ and $(\log n)^{\log n}$`, T`$2^n$ and $2^{n+\log n}$`, T`$\log(n^2)$ and $\log^2 n$`, T`$n!$ and $n^n$`],
            correct: () => 0,
            why: [null, T`$2^{n + \log n} = n2^n$.`, T`$\log(n^2) = 2\log n$, while $\log^2 n = (\log n)^2$.`, T`$n^n/n! \approx e^n/\sqrt{2\pi n}$.`],
          },
          solution: () => T`$(\log n)^{\log n} = 2^{\log n\cdot\log\log n} = n^{\log\log n}$, using $a^{\log b} = b^{\log a}$. They are the same function.`,
          takeaway: T`$a^{\log_b c} = c^{\log_b a}$.`,
        },
        {
          id: "n-root",
          title: "A constant in disguise",
          teaser: "One of those is a constant.",
          level: 1,
          prompt: () => T`What is $n^{1/\log_2 n}$ for every $n > 1$?`,
          answer: { type: "number", tol: 1e-6, value: () => 2 },
          solution: () => T`$n^{1/\log_2 n} = 2^{\log_2 n/\log_2 n} = 2$. Similarly $n^{1/\ln n} = e$. Exponents of $1/\log n$ undo the $n$ completely, which is why $n^{1/\log\log n}$ still grows: it equals $2^{\log n/\log\log n}$.`,
          takeaway: T`$n^{c/\log n}$ is a constant.`,
        },
      ],
    },

    {
      id: "duel",
      title: "Which algorithm is faster?",
      level: 2,
      gen: (r) => ({ d: r.pick(DUELS), swap: r() < 0.5 }),
      prompt: (p) => {
        const [x, y] = p.swap ? [p.d.b, p.d.a] : [p.d.a, p.d.b];
        return T`Two algorithms for the same problem have running times
        $$\text{A: } ${x} \qquad\qquad \text{B: } ${y}$$
        Which is asymptotically faster?`;
      },
      answer: {
        type: "choice",
        options: () => ["A is asymptotically faster", "B is asymptotically faster", "They are Θ of each other"],
        correct: (p) => (p.d.win === "same" ? 2 : (p.d.win === "A") !== p.swap ? 0 : 1),
      },
      hints: [T`Solve each one first (recursion tree: is the per-level cost growing, shrinking or flat?), then compare logs if needed.`],
      solution: (p) => T`${p.d.why}`,
      takeaway: "Solve each recurrence to a closed form, then compare exponents first and log factors last.",
    },

    {
      id: "counting",
      title: "Counting objects",
      level: 2,
      gen: (r) => {
        const [x, y] = r.shuffle(COUNTS).slice(0, 2);
        return { x, y };
      },
      prompt: (p) => T`For large $n$, which is larger: the number of **${p.x.what}** on $n$ labelled elements, or the number of **${p.y.what}**?`,
      answer: {
        type: "choice",
        options: (p) => [`the ${p.x.what}`, `the ${p.y.what}`],
        correct: (p) => (p.x.rank > p.y.rank ? 0 : 1),
      },
      hints: [T`Estimate $\log_2$ of each count. Is it about $n$, $n\log n$, or $n^2$? Then compare the next term.`],
      solution: (p) => {
        const [big, small] = p.x.rank > p.y.rank ? [p.x, p.y] : [p.y, p.x];
        return T`$$\#\text{${big.what}} = ${big.tex} \qquad \gg \qquad \#\text{${small.what}} = ${small.tex}.$$
        The full ordering of this family, by $\log_2$: balanced strings $\approx n - \tfrac12\log n$ $<$ subsets $n$ $<$ binary trees $\approx 2n$ $<$ set partitions $\approx n\log n - n\log\log n$ $<$ permutations $\approx n\log n - 1.44n$ $<$ labelled trees $n\log n - 2\log n$ $<$ functions $n\log n$ $<$ graphs $\approx n^2/2$.

        Two of these are worth a sentence. Set partitions lose to permutations because every permutation's cycles form a set partition, so $B_n \le n!$; the gap is a factor $(\ln n)^{n}$. Labelled trees beat permutations by about $e^n$ (up to a polynomial factor), even though both are "$n^{n}$-ish".`;
      },
      visual: (el) => {
        const bell = [1];
        for (let n = 0; n < 40; n++) { let s = 0; for (let k = 0; k <= n; k++) s += Math.exp(logChoose(n, k)) * bell[k]; bell.push(s); }
        const L = Math.LOG2E;
        curves(el, {
          x: { min: 2, max: 30, int: true, label: "n" },
          y: { min: 0, max: 160, label: "log₂(count)" },
          fns: [
            { label: "balanced strings", color: "var(--s1)", f: (n) => logChoose(n, Math.floor(n / 2)) * L },
            { label: "subsets", color: "var(--s2)", f: (n) => n },
            { label: "binary trees", color: "var(--s3)", f: (n) => (logChoose(2 * n, n) - Math.log(n + 1)) * L },
            { label: "set partitions", color: "var(--s4)", f: (n) => Math.log2(bell[n]) },
            { label: "permutations", color: "var(--s5)", f: (n) => lfact(n) * L },
            { label: "labelled trees", color: "var(--s6)", f: (n) => (n - 2) * Math.log2(n) },
            { label: "functions", color: "var(--s7)", f: (n) => n * Math.log2(n) },
            { label: "graphs", color: "var(--s8)", f: (n) => (n * (n - 1)) / 2 },
          ],
        });
      },
      takeaway: "Rank counts by the leading term of their logarithm, then by the next term.",
    },

    {
      id: "logfact",
      title: "Is (log n)! polynomial?",
      level: 3,
      prompt: () => T`How does $(\log_2 n)!$ grow?`,
      answer: {
        type: "choice",
        options: () => ["Polylogarithmically", "Polynomially, like n^k for some fixed k", "Faster than every polynomial, but slower than 2^(n^ε)", "Exponentially"],
        correct: () => 2,
        why: [T`Its logarithm is about $\log n\cdot\log\log n$, which is much more than $O(\log\log n)$.`, T`Take $\log_2$: $\log_2((\log n)!) \approx \log n\cdot\log_2\log n$. Compare with $\log_2 n^k = k\log n$.`, null, T`Its logarithm is $\log n\log\log n$, far below $n^{\eps}$.`],
      },
      hints: [T`Stirling: $\log_2 m! \approx m\log_2 m$, with $m = \log_2 n$.`],
      solution: () => T`With $m = \log_2 n$: $\log_2 m! \approx m\log_2 m = \log_2 n\cdot\log_2\log_2 n$, so $(\log n)! = n^{\Theta(\log\log n)}$: superpolynomial, but only barely (quasi-polynomial). By the same reasoning $(\log\log n)! = (\log n)^{\Theta(\log\log\log n)}$ is super-polylogarithmic but subpolynomial. Factorials of logs are a classic trap in "order these functions" exercises.`,
      takeaway: T`$(\log n)! = n^{\Theta(\log\log n)}$: superpolynomial.`,
      followups: [
        {
          id: "logstar",
          title: "The iterated logarithm",
          teaser: "And the slowest-growing function people actually use?",
          level: 1,
          prompt: () => T`$\log^* n$ is the number of times $\log_2$ must be applied to $n$ before the result is at most $1$. What is $\log^*\big(2^{65536}\big)$?`,
          answer: { type: "number", int: true, value: () => 5 },
          solution: () => T`$2^{65536} \to 65536 \to 16 \to 4 \to 2 \to 1$: five applications. Since $2^{65536}$ dwarfs the number of atoms in the universe ($\approx 2^{266}$), $\log^* n \le 5$ for every input you'll ever see. Union–find with path compression runs in $O(\alpha(n))$ amortized, where the inverse Ackermann function $\alpha$ grows even slower than $\log^*$.`,
          takeaway: T`$\log^* n \le 5$ for all practical $n$.`,
        },
      ],
    },

    {
      id: "crossover",
      title: "When does exponential win?",
      level: 2,
      prompt: () => T`$2^n$ grows faster than $n^{100}$, but for moderately large $n$ it is far smaller. Roughly where do they cross (the larger crossing point)? Give an integer; you're allowed to be off by a few.`,
      answer: { type: "number", approx: true, int: true, slack: 3, value: () => { let n = 3; while (2 ** n <= n ** 100 || n < 100) n++; return n; } },
      hints: [T`Take $\log_2$: you need $n = 100\log_2 n$.`, T`Try $n = 1000$: $100\log_2 1000 \approx 997$.`],
      solution: () => T`Taking logs, $2^n > n^{100}$ iff $n > 100\log_2 n$. At $n = 1000$, $100\log_2 1000 \approx 996.6$, so the crossing is just below $1000$, at $n = 997$. Before that, $n^{100}$ is larger by up to a factor of about $2^{573}$ (around $n = 144$).

      For algorithms: an $O(2^n)$ algorithm beats an $O(n^{100})$ one for every $n$ you could ever run, which is why "polynomial = efficient" is a convention about scaling, not a statement about running times.`,
      visual: (el) => curves(el, {
        x: { min: 2, max: 1200, label: "n" },
        y: { min: -650, max: 250, label: "log₂(2ⁿ / n¹⁰⁰) = n − 100 log₂ n" },
        fns: [{ label: "n − 100 log₂ n", color: "var(--s1)", f: (n) => n - 100 * Math.log2(n) }],
        marks: [{ type: "hline", y: 0, color: "var(--ink-3)", width: 1 }, { type: "vline", x: 997, label: "997", color: "var(--s2)" }, { type: "vline", x: 144, label: "n¹⁰⁰ ahead by 2⁵⁷³", color: "var(--ink-3)", width: 1, dy: 16 }],
      }),
      takeaway: T`To find where $f$ overtakes $g$, solve $\log f = \log g$.`,
      followups: [
        {
          id: "crossover-slow",
          title: "A barely exponential function",
          teaser: "Same question with a much gentler exponential.",
          level: 2,
          prompt: () => T`Where (roughly) does $1.01^n$ overtake $n^2$ for good?`,
          answer: { type: "choice", options: () => ["around 15", "around 150", "around 1,500", "around 15,000"], correct: () => 2, why: [T`$1.01^{15} \approx 1.16$, nowhere near $225$.`, T`$1.01^{150} \approx 4.4$ while $150^2 = 22{,}500$.`, null, T`It happens sooner: check $n\ln 1.01 \approx 0.01 n$ against $2\ln n$ at $n = 1500$.`] },
          hints: [T`Take natural logs: $0.00995\,n$ versus $2\ln n$.`],
          solution: () => T`$n\ln 1.01 = 2\ln n$ with $\ln 1.01 \approx 0.00995$: at $n = 1500$, $14.9$ versus $14.6$; at $n = 1400$, $13.9$ versus $14.5$. So the crossing is near $1460$. A base of $1 + \eps$ delays the crossover by roughly a factor $\frac1\eps\log\frac1\eps$.`,
          takeaway: T`$(1+\eps)^n$ beats $n^k$ only once $n \gtrsim \frac{k}{\eps}\log\frac{k}{\eps}$.`,
        },
      ],
    },

    {
      id: "shuffle",
      title: "How many bits in a shuffle?",
      level: 1,
      prompt: () => T`How many bits does it take to specify an ordering of a 52-card deck, i.e. what is $\log_2 52!$? Use Stirling; an answer within a couple of percent is fine.`,
      answer: { type: "number", approx: true, tol: 0.02, value: () => lfact(52) * LOG2E, traps: [{ value: () => 52 * Math.log2(52), say: T`That's $\log_2 52^{52}$: the deck has $52!$ orderings, not $52^{52}$ (the $-n\log_2 e$ term matters).` }] },
      hints: [T`$\log_2 n! \approx n\log_2 n - n\log_2 e$, with $\log_2 52 \approx 5.70$ and $\log_2 e \approx 1.44$.`],
      solution: () => T`$52\log_2 52 - 52\log_2 e \approx 296.4 - 75.0 = 221.4$, and the $\tfrac12\log_2(2\pi\cdot 52) \approx 4.2$ correction gives $225.6$. The exact value is $\log_2 52! = ${N(lfact(52) * LOG2E, 5)}$. So a shuffle carries about 226 bits of entropy, and a 64-bit random seed can reach only a vanishing fraction of all orderings.`,
      takeaway: T`$\log_2 n! \approx n\log_2 n - 1.44n$.`,
      followups: [
        {
          id: "riffles",
          title: "Counting riffle shuffles",
          teaser: "How many riffle shuffles can possibly be enough?",
          level: 2,
          prompt: () => T`A riffle shuffle cuts the deck and interleaves the two halves. Each riffle is determined by the cut and by which half each of the 52 output positions comes from, so it can produce at most $2^{52}$ different results. What is the smallest number of riffles that could possibly reach every ordering of the deck?`,
          answer: { type: "number", int: true, value: () => Math.ceil((lfact(52) * LOG2E) / 52) },
          hints: [T`$k$ riffles produce at most $2^{52k}$ results; you need $2^{52k} \ge 52!$.`],
          solution: () => T`$52k \ge 225.6$ needs $k \ge 4.34$, so at least $5$ riffles. That's a counting lower bound; Bayer and Diaconis showed that about $7$ riffles are needed for the deck to be close to uniform in total variation, with a sharp cutoff at $\tfrac32\log_2 n$.`,
          takeaway: "Counting outcomes gives quick lower bounds on randomization.",
        },
      ],
    },

    {
      id: "central",
      title: "Exactly half heads",
      level: 2,
      gen: (r) => ({ n: r.pick([100, 1000, 1e4]) }),
      prompt: (p) => T`You flip a fair coin $${N(p.n)}$ times. Estimate the probability of getting exactly $${N(p.n / 2)}$ heads. Use $\binom{2m}{m} \approx 4^m/\sqrt{\pi m}$.`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => Math.exp(logChoose(p.n, p.n / 2) - p.n * Math.LN2), traps: [{ value: () => 0.5, say: "Exactly half is a single outcome among many; its probability shrinks with n." }] },
      hints: [(p) => T`With $m = ${N(p.n / 2)}$: $\binom{2m}{m}/4^m \approx 1/\sqrt{\pi m}$.`],
      solution: (p) => T`$\binom{2m}{m}2^{-2m} \approx \frac{1}{\sqrt{\pi m}} = \frac{1}{\sqrt{\pi\cdot ${N(p.n / 2)}}} \approx ${N(1 / Math.sqrt((Math.PI * p.n) / 2), 4)}$ (exact: $${N(Math.exp(logChoose(p.n, p.n / 2) - p.n * Math.LN2), 4)}$). Equivalently, it is the normal density at its peak, $\frac{1}{\sqrt{2\pi}\sigma}$ with $\sigma = \sqrt n/2$: the most likely outcome has probability $\Theta(1/\sqrt n)$ because about $\sqrt n$ outcomes share most of the mass.`,
      visual: (el, p) => {
        const s = Math.sqrt(p.n) / 2, peak = 1 / Math.sqrt((Math.PI * p.n) / 2);
        curves(el, {
          x: { min: Math.round(p.n / 2 - 4 * s), max: Math.round(p.n / 2 + 4 * s), int: true, step: Math.max(1, Math.round(s / 25)), label: "number of heads" },
          y: { min: 0, max: peak * 1.2, label: "probability" },
          fns: [{ label: `Bin(${fmt(p.n)}, 1/2)`, color: "var(--s1)", type: "area", f: (k) => Math.exp(logChoose(p.n, k) - p.n * Math.LN2) }],
          marks: [{ type: "hline", y: peak, label: "1/√(πn/2)", color: "var(--s2)" }],
        });
      },
      takeaway: T`$\Pr[\text{exactly } n/2 \text{ heads}] \approx \sqrt{2/(\pi n)}$.`,
      followups: [
        {
          id: "central-bits",
          title: "How big is the middle binomial?",
          teaser: "In bits: how close is the middle binomial coefficient to 2^n?",
          level: 2,
          prompt: () => T`Estimate $\log_2\binom{1000}{500}$.`,
          answer: { type: "number", approx: true, tol: 0.003, value: () => logChoose(1000, 500) * LOG2E },
          hints: [T`$\binom{1000}{500} \approx 2^{1000}/\sqrt{500\pi}$.`],
          solution: () => T`$1000 - \tfrac12\log_2(500\pi) \approx 1000 - 5.36 = 994.6$. The single largest binomial coefficient holds all but about 5 of the 1000 bits of $2^{1000} = \sum_k\binom{1000}k$: it's a $1/\sqrt n$ fraction of the total, and a $\sqrt n$ factor is only $\tfrac12\log_2 n$ bits.`,
          takeaway: T`$\log_2\binom{n}{n/2} = n - \tfrac12\log_2 n - O(1)$.`,
        },
      ],
    },

    {
      id: "stack",
      title: "Stacking blocks over the edge",
      level: 2,
      gen: (r) => ({ over: r.pick([2, 3]) }),
      prompt: (p) => T`Stacking identical blocks of length $1$ one per level, the best overhang with $n$ blocks is $\frac12 H_n$ (block $k$ from the top sticks out $\frac{1}{2k}$ beyond the one below). How many blocks do you need for an overhang of $${p.over}$ block lengths? Use $H_n \approx \ln n + 0.577$; being off by a couple is fine.`,
      answer: { type: "number", approx: true, int: true, slack: 2, value: (p) => { let n = 0, h = 0; while (h < 2 * p.over) { n++; h += 1 / n; } return n; } },
      hints: [(p) => T`You need $H_n \ge ${2 * p.over}$, i.e. $\ln n \approx ${2 * p.over} - 0.577$.`],
      solution: (p) => {
        let n = 0, h = 0;
        while (h < 2 * p.over) { n++; h += 1 / n; }
        return T`$H_n \ge ${2 * p.over}$ needs $\ln n \ge ${2 * p.over} - 0.577 = ${N(2 * p.over - 0.5772, 4)}$, so $n \approx e^{${N(2 * p.over - 0.5772, 4)}} \approx ${N(Math.exp(2 * p.over - 0.5772), 3)}$; exactly, $n = ${n}$. The overhang grows only like $\tfrac12\ln n$: each extra block length of overhang costs a factor $e^2 \approx 7.4$ more blocks. (Allowing several blocks per level, Paterson and Zwick showed overhang $\Theta(n^{1/3})$ is possible.)`;
      },
      visual: (el, p) => curves(el, {
        x: { min: 1, max: 1e5, log: true, label: "number of blocks n" },
        y: { min: 0, max: 6.5, label: "overhang, in block lengths" },
        fns: [{ label: "H_n / 2", color: "var(--s1)", f: (n) => (Math.log(n) + 0.5772 + 1 / (2 * n)) / 2 }],
        marks: [{ type: "hline", y: p.over, label: `${p.over} block lengths`, color: "var(--s2)" }],
      }),
      takeaway: T`$H_n = \ln n + 0.577$: $H_n \ge c$ needs $n \approx e^{c - 0.577}$.`,
      followups: [
        {
          id: "stack-ten",
          title: "Ten block lengths",
          teaser: "And an overhang of 10 block lengths?",
          level: 1,
          prompt: () => T`With the harmonic stack, roughly how many blocks give an overhang of $10$ block lengths?`,
          answer: { type: "number", approx: true, tol: 0.02, value: () => Math.exp(20 - 0.5772156649) },
          hints: [T`$H_n = 20$ means $\ln n \approx 19.42$.`],
          solution: () => T`$n \approx e^{19.42} \approx 2.7\times 10^8$, over a quarter of a billion blocks. Logarithmic growth means a modest target can require an absurd input.`,
          takeaway: "Logarithmic growth: easy to start, hopeless to push.",
        },
      ],
    },
  ],
};
