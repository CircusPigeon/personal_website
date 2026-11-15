import { harmonic, lfact, logChoose } from "../num.js?v=4e31681f51bf";
import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { curves, pairedBars } from "../viz/pics.js?v=4e31681f51bf";
import { div } from "../widgets.js?v=4e31681f51bf";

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

// Pairs of running times / recurrences: winner is "a", "b" or "same". `why(A, B)` gets the labels
// the prompt shows for a and b (they swap places half the time), and `hint` names them by formula.
const DUELS = [
  { a: T`T(n) = 2T(n/2) + n\log n`, b: T`T(n) = 3T(n/2) + n`, win: "a", hint: T`For $3T(n/2) + n$ the leaves win, since $n^{\log_2 3} \approx n^{1.58}$ is polynomially bigger than $n$. For $2T(n/2) + n\log n$ every level costs about $n\log n$.`, why: (A, B) => T`${A} is $\Theta(n\log^2 n)$, since every level costs about $n\log n$ and there are $\log n$ levels. ${B} is $\Theta(n^{\log_2 3}) = \Theta(n^{1.585})$. Any polynomial gap beats any log factor.` },
  { a: T`T(n) = 4T(n/2) + n^2`, b: T`T(n) = T(n/2) + n^2`, win: "b", hint: T`For $4T(n/2) + n^2$ the leaves, $n^{\log_2 4} = n^2$, match the top-level cost, so all $\log n$ levels cost the same. For $T(n/2) + n^2$ the level costs shrink geometrically.`, why: (A, B) => T`${A} has $\log n$ equal levels, so it is $\Theta(n^2\log n)$. ${B} is dominated by its root and is $\Theta(n^2)$.` },
  { a: T`T(n) = 8T(n/2) + n^2`, b: T`T(n) = 7T(n/2) + n^{2.8}`, win: "b", hint: T`$\log_2 8 = 3$ and $\log_2 7 \approx 2.807$. In each recurrence, compare the leaf exponent with the exponent of the extra work.`, why: (A, B) => T`${A} is $\Theta(n^3)$. In ${B}, $\log_2 7 \approx 2.807 > 2.8$, so the leaves still dominate and it is $\Theta(n^{2.807})$.` },
  { a: T`T(n) = T(n/2) + T(n/4) + n`, b: T`T(n) = 2T(n/2) + 1`, win: "same", hint: T`For $T(n/2) + T(n/4) + n$ the subproblem sizes add up to $\tfrac34 n$, so the level costs shrink geometrically. For $2T(n/2) + 1$, count the nodes of the recursion tree.`, why: (A, B) => T`In ${A} the sizes sum to $\tfrac34 n$, so it is dominated by its root and is $\Theta(n)$. ${B} has a tree with $\Theta(n)$ nodes of constant cost, so it is $\Theta(n)$ too.` },
  { a: T`T(n) = 2T(n/2) + n/\log n`, b: T`T(n) = 2T(n/2) + n`, win: "a", hint: T`Both have $\log n$ levels. Level $i$ of $2T(n/2) + n/\log n$ costs $n/\log(n/2^i) = n/(\log n - i)$, so add that up over $i$.`, why: (A, B) => T`The master theorem doesn't cover ${A}, which falls in the gap between its cases. Level $i$ costs $n/\log(n/2^i) = n/(\log n - i)$, and summing over $i$ gives $n H_{\log n} = \Theta(n\log\log n)$, against ${B}'s $\Theta(n\log n)$.` },
  { a: T`T(n) = T(\sqrt n) + 1`, b: T`\text{binary search, } T(n) = T(n/2) + 1`, win: "a", hint: T`Track $\log n$. Taking a square root halves $\log n$, while halving $n$ only subtracts $1$ from $\log n$.`, why: (A, B) => T`${A} takes $\log\log n$ steps, because each step halves $\log n$. ${B} takes $\log n$.` },
  { a: T`2^{\sqrt{n\log n}}`, b: T`2^{(\log n)^3}`, win: "b", hint: T`Compare the exponents $\sqrt{n\log n}$ and $(\log n)^3$.`, why: (A, B) => T`Compare exponents. $(\log n)^3 \ll \sqrt{n\log n}$, so quasi-polynomial beats subexponential. This is roughly Babai's graph isomorphism algorithm (${B}) against the earlier $2^{O(\sqrt{n\log n})}$ bound (${A}).` },
  { a: T`n^{100}`, b: T`1.0001^n`, win: "a", hint: T`Compare logarithms, $100\ln n$ against $0.0001\,n$. Which one grows faster?`, why: (A, B) => T`The exponential ${B} eventually loses, but only once $0.0001\,n \gtrsim 100\ln n$, near $n \approx 1.7\times 10^7$. Asymptotically ${A} is faster.` },
  { a: T`2^n`, b: T`3^{n/2}`, win: "b", hint: T`Write $3^{n/2}$ as $(\sqrt 3)^n$.`, why: (A, B) => T`${B} is $3^{n/2} = (\sqrt 3)^n \approx 1.732^n$, exponentially smaller than ${A}'s $2^n$.` },
  { a: T`T(n) = 3T(n/3) + n\log n`, b: T`T(n) = 2T(n/2) + n\log n`, win: "same", hint: T`In both, the leaves are $\Theta(n)$ and the top level costs about $n\log n$. How do the level costs behave further down?`, why: (A, B) => T`Both have $\Theta(\log n)$ levels, each costing $\Theta(n\log n)$ near the top, giving $\Theta(n\log^2 n)$ either way.` },
  { a: T`\text{TSP by trying all tours, } n!`, b: T`\text{Held–Karp DP, } n^2 2^n`, win: "b", hint: T`Take $\log_2$. $\log_2 n! \approx n\log_2 n$, while $\log_2(n^2 2^n) = n + 2\log_2 n$.`, why: (A, B) => T`${A} is $n! = 2^{\Theta(n\log n)}$ while ${B} is $n^22^n = 2^{n + O(\log n)}$.` },
  { a: T`n\log n`, b: T`n\,2^{\log^* n}`, win: "b", hint: T`Compare $\log n$ with $2^{\log^* n}$. How big is $2^{\log^* n}$ even for $n = 2^{65536}$?`, why: (A, B) => T`$2^{\log^* n}$ grows slower than any fixed iterate $\log\log\cdots\log n$, so it is $o(\log n)$ and ${B} wins.` },
];

// Counts of combinatorial objects, by growth rank.
const COUNTS = [
  { what: T`balanced binary strings of length $n$, with $n/2$ ones`, short: "balanced strings", tex: T`\binom{n}{n/2} \approx 2^n\sqrt{2/(\pi n)}`, rank: 0, hint: T`A balanced string is a subset of size exactly $n/2$. The middle binomial coefficient is the largest of $n + 1$ terms that add up to $2^n$.` },
  { what: "subsets of an n-element set", short: "subsets", tex: T`2^n`, rank: 1, hint: T`Each element is in or out, so there are $2^n$ subsets, which is $n$ bits.` },
  { what: "binary tree shapes with n nodes", short: "binary trees", tex: T`C_n \approx \frac{4^n}{\sqrt\pi\, n^{3/2}}`, rank: 2, hint: T`A tree shape can be written down with about two bits per node, so there are roughly $4^n$ of them.` },
  { what: "set partitions of n elements", short: "set partitions", tex: T`B_n = \Big(\frac{n}{\ln n}\Big)^{n(1+o(1))}`, rank: 3, hint: T`The cycles of a permutation form a set partition, so there are at most $n!$ partitions, but many permutations give the same one.` },
  { what: "permutations of n elements", short: "permutations", tex: T`n! \approx \Big(\frac ne\Big)^n\sqrt{2\pi n}`, rank: 4, hint: T`$\log_2 n! \approx n\log_2 n - 1.44n$.` },
  { what: "labelled trees on n vertices", short: "labelled trees", tex: T`n^{n-2}`, rank: 5, hint: T`Cayley's formula gives $n^{n-2}$ labelled trees.` },
  { what: "functions from [n] to itself", short: "functions", tex: T`n^n`, rank: 6, hint: T`There are $n$ choices for the image of each of the $n$ elements, so $n^n$.` },
  { what: T`graphs on $n$ labelled vertices`, short: "graphs", tex: T`2^{\binom n2}`, rank: 7, hint: T`One bit for each pair of vertices gives $2^{\binom n2}$, about $n^2/2$ bits.` },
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
  blurb: "Ordering functions, Stirling, binomial coefficients and harmonic numbers. Estimating big quantities in your head.",
  seeAlso: ["sums", "einequalities", "info"],
  learn: {
    intro: T`Most asymptotic comparisons become easy after taking logarithms. To compare $f$ and $g$, compare $\log f$ and $\log g$, and repeat if needed. $n^{\log\log n}$ and $(\log n)^{\log n}$ look different, but both have logarithm $\log n\cdot\log\log n$.

    A few estimates do most of the remaining work. **Stirling** says $n! \approx \sqrt{2\pi n}\,(n/e)^n$, so $\log_2 n! = n\log_2 n - 1.44n + O(\log n)$. For **binomials**, $\binom nk \approx (en/k)^k$ for small $k$, $\binom{n}{n/2} \approx 2^n/\sqrt{\pi n/2}$, and $\binom{n}{\alpha n} = 2^{(h(\alpha) + o(1))n}$. Here $h(\alpha) = -\alpha\log_2\alpha - (1 - \alpha)\log_2(1 - \alpha)$ is the binary entropy, so $\binom{n}{n/4}$ is about $2^{0.81n}$. **Harmonic numbers** satisfy $H_n = \ln n + 0.577 + O(1/n)$.`,
    facts: [
      { name: "The hierarchy", tex: T`$$1 \ll \log^* n \ll \log\log n \ll \log n \ll \log^{k} n \ll 2^{\sqrt{\log n}} \ll n^{\eps} \ll n \ll n\log n \ll n^{k} \ll n^{\log n} \ll 2^{n^{\eps}} \ll 2^n \ll n! \ll n^n$$`, when: T`Here $f \ll g$ means $f = o(g)$, and $k$ and $\eps > 0$ are any fixed constants. $\log^* n$ is the number of times you apply $\log_2$ before reaching $1$. It's at most $5$ for $n \le 2^{65536}$.` },
      { name: "Stirling", tex: T`$$n! = \sqrt{2\pi n}\left(\frac ne\right)^n\big(1 + O(1/n)\big), \qquad \ln n! = n\ln n - n + O(\log n)$$`, when: T`It is accurate to within a factor of $1.01$ already at $n = 10$.` },
      { name: "Binomial coefficients", tex: T`$$\left(\frac nk\right)^k \le \binom nk \le \left(\frac{en}{k}\right)^k, \qquad \binom{2m}{m} \sim \frac{4^m}{\sqrt{\pi m}}$$`, when: T`The first pair is the standard tool for union bounds over $k$-subsets.` },
      { name: "Harmonic numbers", tex: T`$$H_n = \sum_{k=1}^n \frac1k = \ln n + \gamma + \frac{1}{2n} - O(n^{-2}), \qquad \gamma \approx 0.5772$$`, when: T`Also $\sum_{p \le n} 1/p = \ln\ln n + O(1)$ over primes.` },
      { name: "Useful identities", tex: T`$$a^{\log_b c} = c^{\log_b a}, \qquad n^{1/\log_2 n} = 2, \qquad 4^{\log_2 n} = n^2$$`, when: "Most surprising asymptotic equalities are one of these in disguise." },
    ],
    sections: [
      {
        title: T`What the notation is actually saying`,
        body: T`Big-O compares how two functions grow as $n$ gets large, ignoring constant factors and small $n$. The cleanest way to think about it is through the ratio $\frac{f(n)}{g(n)}$.

        <ul>
          <li>If the ratio stays bounded, $f = O(g)$.</li>
          <li>If it tends to $0$, $f = o(g)$, and $f$ is negligible next to $g$.</li>
          <li>If it stays between two positive constants, $f = \Theta(g)$, and they're the same up to a constant.</li>
          <li>The reverse comparisons are $f = \Omega(g)$ when $g = O(f)$, and $f = \omega(g)$ when $g = o(f)$.</li>
        </ul>

        For example, $3n^2 + 5n = \Theta(n^2)$, $n = o(n\log n)$, and $n^2 = \Omega(n\log n)$. Constants are dropped because they depend on the machine, while the growth rate doesn't. The gaps between growth classes are enormous. At $n = 10^6$, a machine doing $10^9$ steps a second takes about $0.02$ seconds for $n\log_2n$ steps, $17$ minutes for $n^2$, $32$ years for $n^3$, and far longer than the age of the universe for $2^{\sqrt n}$. That's why the class matters more than any constant in front of it. To place a new function among the classes, you usually take logarithms, as in the next two sections.`,
      },
      {
        title: "Worked example, ordering five functions",
        body: T`Put $n^{100}$, $(\log_2 n)!$, $n^{\log_2 n}$, $2^{\sqrt n}$ and $1.01^n$ in order of growth.

        Write $L = \log_2 n$ and take $\log_2$ of each.
        <ul>
          <li>$\log_2 n^{100} = 100L$.</li>
          <li>$\log_2 (L!) \approx L\log_2 L$ by Stirling.</li>
          <li>$\log_2 n^{\log_2 n} = L^2$.</li>
          <li>$\log_2 2^{\sqrt n} = \sqrt n = 2^{L/2}$.</li>
          <li>$\log_2 1.01^n = n\log_2 1.01 \approx 0.014\cdot 2^L$.</li>
        </ul>
        As functions of $L$ these are a line, $L\log L$, a parabola, and two exponentials in $L$ with rates $\tfrac12$ and $1$. So the order is $n^{100} \ll (\log n)! \ll n^{\log n} \ll 2^{\sqrt n} \ll 1.01^n$. The constants $100$ and $0.014$ never mattered, because each one was beaten by a different shape of function.`,
      },
      {
        title: "Comparing by logarithms",
        body: T`Write $L = \log_2 n$. The logarithms of the common functions are $kL$ for $n^k$, $L\log L$ for $n^{\log\log n}$, $L^2$ for $n^{\log n}$, $2^{L/2}$ for $2^{\sqrt n}$, $2^L$ for $2^n$, and about $L\,2^L$ for $n!$. Comparing these as functions of $L$ is usually obvious.

        One caution. $f = \Theta(g)$ needs the logarithms to differ by $O(1)$, not just to agree in their leading term. $\log_2 n^2 = 2L$ and $\log_2 n = L$ are both linear in $L$, but $n^2 \ne \Theta(n)$. On the other hand $\log_2 2^{n+1} = \log_2 2^n + 1$, so those two are $\Theta$ of each other.`,
      },
      {
        title: "Where Stirling and the binomial estimates come from",
        body: T`Stirling's main term comes from a sum. $\ln n! = \sum_{k\le n}\ln k$, and since $\ln$ is increasing this is within one term of $\int_1^n\ln x\,dx = n\ln n - n + 1$. So $n! = (n/e)^n$ up to a factor polynomial in $n$, and that's often all you need. The $\sqrt{2\pi n}$ is finer. It comes from writing $n! = \int_0^\infty x^ne^{-x}\,dx$, where the integrand is a bump around $x = n$ of width about $\sqrt n$, so its area is the height $(n/e)^n$ times $\sqrt{2\pi n}$.

        For binomials, $\binom nk = \prod_{i<k}\frac{n - i}{k - i}$, and each ratio is at least $\frac nk$, so $\binom nk \ge \big(\frac nk\big)^k$. In the other direction, $\binom nk \le \frac{n^k}{k!}$ and $k! \ge (k/e)^k$ give $\binom nk \le \big(\frac{en}{k}\big)^k$. So $\log\binom nk = k\log\frac nk + O(k)$, which is behind most of the counting in union bounds.`,
      },
      {
        title: "Slips to avoid",
        body: T`<ul>
          <li><b>Log bases in exponents.</b> Inside $\Theta$ the base of a logarithm doesn't matter, but in an exponent it does. $2^{\log_2 n} = n$ while $2^{\ln n} = n^{0.69}$.</li>
          <li><b>Exponential bases.</b> $3^n$ is not $O(2^n)$, since the ratio $1.5^n$ is unbounded.</li>
          <li><b>Factorials of halves.</b> $(n/2)!$ is not $\Theta(n!)$. It is about $n!/2^{n\log n/2}$.</li>
          <li><b>Constants in front of $n$ in an exponent.</b> $2^{2n} = 4^n$ is a different growth class from $2^n$.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "A race between functions",
      caption: T`$\log_2 f(n)$ against $\log_2 n$. Polynomials are straight lines with slope equal to the degree, exponentials curve upward, and polylogarithms flatten out. Hover to read off values, and toggle functions with the chips.`,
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
      T`Take logs, twice if needed. Exponents are where the growth lives.`,
      T`Bases of logarithms don't matter inside $\Theta$ ($\log_2 n = \Theta(\ln n)$), but bases of exponentials do ($2^n = o(3^n)$).`,
      T`$\log_2 10 \approx 3.32$, $2^{10} \approx 10^3$, $\ln 2 \approx 0.69$, $e^{10} \approx 22{,}000$ and $\log_2 e \approx 1.44$ are enough for nearly every estimate.`,
      T`"Asymptotically faster" can take a long time to matter. $2^n$ only passes $n^{100}$ near $n = 1000$.`,
    ],
    uses: [
      T`<b>Lower bounds.</b> Sorting needs $\log_2 n! \approx n\log_2 n$ comparisons, and naming a $k$-subset takes $\log_2\binom{n}{k} \approx k\log_2(n/k)$ bits.`,
      T`<b>Union bounds over subsets.</b> $\binom nk \le (en/k)^k$ turns "for every $k$-set" into a $k\log(n/k)$ term in an exponent.`,
      T`<b>Union–find.</b> It takes $O(\alpha(n))$ amortized time, where the inverse Ackermann function grows slower than $\log^* n$.`,
      T`<b>Fine-grained complexity.</b> Distinguishing $n^2/\log n$ from $n^2/2^{\Omega(\sqrt{\log n})}$ from $n^{2-\eps}$.`,
    ],
    refs: [
      { title: "Concrete Mathematics", by: "Ronald Graham, Donald Knuth and Oren Patashnik", year: 1994, note: T`Chapter 9 is a full course on asymptotics, from $O$ notation to Stirling's formula and the Euler–Maclaurin formula.` },
      { title: "Introduction to Algorithms", by: "Thomas Cormen, Charles Leiserson, Ronald Rivest and Clifford Stein", year: 2022, note: T`The chapter on characterizing running times defines each notation carefully, with exercises.` },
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
      hints: [
        T`Take $\log_2$ of each, writing $L = \log_2 n$.`,
        T`Some useful logarithms are $kL$ for $n^k$, $L\log_2 L$ for $n^{\log\log n}$, $\sqrt L$ for $2^{\sqrt{\log n}}$, $2^{L/2}$ for $2^{\sqrt n}$, and about $L\cdot 2^L$ for $n!$.`,
      ],
      solution: (p) => {
        const sorted = p.pick.slice().sort((a, b) => a.rank - b.rank);
        return T`In increasing order of growth, $${sorted.map((x) => x.tex).join(" \\ll ")}$.

        Taking $\log_2$ with $L = \log_2 n$ makes the comparisons routine. For instance $\log_2 n^{\log\log n} = L\log_2 L$, $\log_2 2^{\sqrt{\log n}} = \sqrt L$, $\log_2 n^{0.01} = 0.01L$, and $n^{1/\log_2 n} = 2$ is a constant.`;
      },
      takeaway: "Compare logarithms, and repeat if the logs still look alike.",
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
          hints: [
            T`Write each function as $2$ to some power and compare the exponents. For $\Theta$, the exponents must differ by $O(1)$.`,
            T`The identity $a^{\log b} = b^{\log a}$ is useful here.`,
          ],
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
          hints: [T`Write $n = 2^{\log_2 n}$.`],
          solution: () => T`$n^{1/\log_2 n} = 2^{\log_2 n/\log_2 n} = 2$. Similarly $n^{1/\ln n} = e$. Exponents of $1/\log n$ undo the $n$ completely, which is why $n^{1/\log\log n}$ still grows. It equals $2^{\log n/\log\log n}$.`,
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
        options: () => ["A is asymptotically faster", "B is asymptotically faster", T`They are $\Theta$ of each other`],
        correct: (p) => (p.d.win === "same" ? 2 : (p.d.win === "a") !== p.swap ? 0 : 1),
      },
      hints: [
        T`For a recurrence $T(n) = aT(n/b) + f(n)$, compare the number of leaves $n^{\log_b a}$ with the extra work $f(n)$. The bigger one wins, and if they match there is an extra $\log n$ factor. For closed forms, compare logarithms.`,
        (p) => p.d.hint,
      ],
      solution: (p) => (p.swap ? p.d.why("B", "A") : p.d.why("A", "B")),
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
      prompt: (p) => T`For large $n$, which is larger, the number of **${p.x.what}** or the number of **${p.y.what}**?`,
      answer: {
        type: "choice",
        options: (p) => [`the ${p.x.what}`, `the ${p.y.what}`],
        correct: (p) => (p.x.rank > p.y.rank ? 0 : 1),
      },
      hints: [
        T`Estimate $\log_2$ of each count. Is it about $n$, $n\log n$ or $n^2$? If the leading terms tie, compare the next term.`,
        (p) => T`${p.x.hint} ${p.y.hint}`,
      ],
      solution: (p) => {
        const [big, small] = p.x.rank > p.y.rank ? [p.x, p.y] : [p.y, p.x];
        return T`$$\#\text{${big.short}} = ${big.tex} \qquad \gg \qquad \#\text{${small.short}} = ${small.tex}.$$
        Here is the full ordering of this family by $\log_2$. Balanced strings have about $n - \tfrac12\log n$ bits, then subsets $n$, binary trees about $2n$, set partitions about $n\log n - n\log\log n$, permutations about $n\log n - 1.44n$, labelled trees $n\log n - 2\log n$, functions $n\log n$, and graphs about $n^2/2$.

        Two of these are worth a sentence. Set partitions lose to permutations because every permutation's cycles form a set partition, so $B_n \le n!$, and the gap is a factor $(\ln n)^{n}$. Labelled trees beat permutations by about $e^n$ (up to a polynomial factor), even though both are "$n^{n}$-ish".`;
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
      id: "shuffle",
      title: "How many bits in a shuffle?",
      level: 1,
      prompt: () => T`How many bits does it take to specify an ordering of a 52-card deck? That is, what is $\log_2 52!$? Use Stirling. An answer within a couple of percent is fine.`,
      answer: { type: "number", approx: true, tol: 0.02, value: () => lfact(52) * LOG2E, traps: [{ value: () => 52 * Math.log2(52), say: T`That's $\log_2 52^{52}$. The deck has $52!$ orderings, not $52^{52}$, and the $-n\log_2 e$ term matters.` }] },
      hints: [
        T`Stirling gives $\log_2 n! \approx n\log_2 n - n\log_2 e$, with $\log_2 52 \approx 5.70$ and $\log_2 e \approx 1.44$.`,
        T`$52\times 5.70 \approx 296$ and $52\times 1.44 \approx 75$. The next term, $\tfrac12\log_2(2\pi\cdot 52)$, adds about $4$.`,
      ],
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
          hints: [
            T`$k$ riffles produce at most $2^{52k}$ different results, and you need at least $52!$ of them.`,
            T`So you need $52k \ge \log_2 52! \approx 225.6$.`,
          ],
          solution: () => T`$52k \ge 225.6$ needs $k \ge 4.34$, so at least $5$ riffles. That's a counting lower bound. Bayer and Diaconis showed that about $7$ riffles are needed for the deck to be close to uniform in total variation, with a sharp cutoff at $\tfrac32\log_2 n$.`,
          takeaway: "Counting outcomes gives quick lower bounds on randomization.",
        },
      ],
    },

    {
      id: "crossover",
      title: "When does exponential win?",
      level: 2,
      prompt: () => T`$2^n$ grows faster than $n^{100}$, but for moderately large $n$ it is far smaller. Roughly where do they cross (the larger crossing point)? Give an integer. You're allowed to be off by a few.`,
      answer: { type: "number", approx: true, int: true, slack: 3, value: () => { let n = 3; while (2 ** n <= n ** 100 || n < 100) n++; return n; } },
      hints: [
        T`Take $\log_2$ of both. They cross where $n = 100\log_2 n$.`,
        T`Try $n = 1000$, where $100\log_2 1000 \approx 997$.`,
      ],
      solution: () => T`Taking logs, $2^n > n^{100}$ exactly when $n > 100\log_2 n$. At $n = 1000$, $100\log_2 1000 \approx 996.6$, so the crossing is just below $1000$, at $n = 997$. Before that, $n^{100}$ is larger by up to a factor of about $2^{573}$, around $n = 144$.

      For algorithms, an $O(2^n)$ algorithm beats an $O(n^{100})$ one for every $n$ you could ever run. That's why "polynomial = efficient" is a convention about scaling, not a statement about running times.`,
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
          prompt: () => T`Roughly where does $1.01^n$ overtake $n^2$ for good?`,
          answer: { type: "choice", options: () => ["around 15", "around 150", "around 1,500", "around 15,000"], correct: () => 2, why: [T`$1.01^{15} \approx 1.16$, nowhere near $225$.`, T`$1.01^{150} \approx 4.4$ while $150^2 = 22{,}500$.`, null, T`It happens sooner. Check $n\ln 1.01 \approx 0.01 n$ against $2\ln n$ at $n = 1500$.`] },
          hints: [
            T`Take natural logs. You are comparing $0.00995\,n$ with $2\ln n$.`,
            T`Try $n = 1000$ and $n = 2000$.`,
          ],
          solution: () => T`Solve $n\ln 1.01 = 2\ln n$ with $\ln 1.01 \approx 0.00995$. At $n = 1500$ the two sides are $14.9$ and $14.6$, and at $n = 1400$ they are $13.9$ and $14.5$. So the crossing is near $1460$. A base of $1 + \eps$ delays the crossover by roughly a factor $\frac1\eps\log\frac1\eps$.`,
          takeaway: T`$(1+\eps)^n$ beats $n^k$ only once $n \gtrsim \frac{k}{\eps}\log\frac{k}{\eps}$.`,
        },
      ],
    },

    {
      id: "central",
      title: "Exactly half heads",
      level: 2,
      gen: (r) => ({ n: r.pick([100, 1000, 1e4]) }),
      prompt: (p) => T`You flip a fair coin $${N(p.n)}$ times. Estimate the probability of getting exactly $${N(p.n / 2)}$ heads. Use $\binom{2m}{m} \approx 4^m/\sqrt{\pi m}$.`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => Math.exp(logChoose(p.n, p.n / 2) - p.n * Math.LN2), traps: [{ value: () => 0.5, say: T`Exactly half is a single outcome among many, and its probability shrinks with $n$.` }] },
      hints: [
        T`The probability of exactly $m$ heads in $2m$ flips is $\binom{2m}{m}/4^m$.`,
        (p) => T`With $m = ${N(p.n / 2)}$, that is about $1/\sqrt{\pi m}$.`,
      ],
      solution: (p) => T`$\binom{2m}{m}2^{-2m} \approx \frac{1}{\sqrt{\pi m}} = \frac{1}{\sqrt{\pi\cdot ${N(p.n / 2)}}} \approx ${N(1 / Math.sqrt((Math.PI * p.n) / 2), 4)}$, and the exact value is $${N(Math.exp(logChoose(p.n, p.n / 2) - p.n * Math.LN2), 4)}$. Equivalently, it is the normal density at its peak, $\frac{1}{\sqrt{2\pi}\sigma}$ with $\sigma = \sqrt n/2$. The most likely outcome has probability $\Theta(1/\sqrt n)$ because about $\sqrt n$ outcomes share most of the mass.`,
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
          teaser: T`In bits, how close is the middle binomial coefficient to $2^n$?`,
          level: 2,
          prompt: () => T`Estimate $\log_2\binom{1000}{500}$.`,
          answer: { type: "number", approx: true, tol: 0.003, value: () => logChoose(1000, 500) * LOG2E },
          hints: [
            T`$\binom{1000}{500} \approx 2^{1000}/\sqrt{500\pi}$.`,
            T`$\log_2\sqrt{500\pi} = \tfrac12\log_2 1571$, and $2^{10} \approx 1000$.`,
          ],
          solution: () => T`$1000 - \tfrac12\log_2(500\pi) \approx 1000 - 5.36 = 994.6$. The single largest binomial coefficient holds all but about 5 of the 1000 bits of $2^{1000} = \sum_k\binom{1000}k$. It's a $1/\sqrt n$ fraction of the total, and a $\sqrt n$ factor is only $\tfrac12\log_2 n$ bits.`,
          takeaway: T`$\log_2\binom{n}{n/2} = n - \tfrac12\log_2 n - O(1)$.`,
        },
      ],
    },

    {
      id: "stack",
      title: "Stacking blocks over the edge",
      level: 2,
      gen: (r) => ({ over: r.pick([2, 3]) }),
      prompt: (p) => T`Stacking identical blocks of length $1$, one per level, the best overhang with $n$ blocks is $\frac12 H_n$ (block $k$ from the top sticks out $\frac{1}{2k}$ beyond the one below). How many blocks do you need for an overhang of $${p.over}$ block lengths? Use $H_n \approx \ln n + 0.577$. Being off by a couple is fine.`,
      answer: { type: "number", approx: true, int: true, slack: 2, value: (p) => { let n = 0, h = 0; while (h < 2 * p.over) { n++; h += 1 / n; } return n; } },
      hints: [
        (p) => T`You need $H_n \ge ${2 * p.over}$, so $\ln n \approx ${2 * p.over} - 0.577 = ${N(2 * p.over - 0.577, 3)}$.`,
        T`Exponentiate, using $e^3 \approx 20$, $e^5 \approx 148$ and $e^{0.42} \approx 1.5$.`,
      ],
      solution: (p) => {
        let n = 0, h = 0;
        while (h < 2 * p.over) { n++; h += 1 / n; }
        return T`$H_n \ge ${2 * p.over}$ needs $\ln n \ge ${2 * p.over} - 0.577 = ${N(2 * p.over - 0.5772, 4)}$, so $n \approx e^{${N(2 * p.over - 0.5772, 4)}} \approx ${N(Math.exp(2 * p.over - 0.5772), 3)}$, and exactly $n = ${n}$. The overhang grows only like $\tfrac12\ln n$, so each extra block length of overhang costs a factor $e^2 \approx 7.4$ more blocks. (Allowing several blocks per level, Paterson and Zwick showed overhang $\Theta(n^{1/3})$ is possible.)`;
      },
      visual: (el, p) => curves(el, {
        x: { min: 1, max: 1e5, log: true, label: "number of blocks n" },
        y: { min: 0, max: 6.5, label: "overhang, in block lengths" },
        fns: [{ label: "H_n / 2", color: "var(--s1)", f: (n) => (Math.log(n) + 0.5772 + 1 / (2 * n)) / 2 }],
        marks: [{ type: "hline", y: p.over, label: `${p.over} block lengths`, color: "var(--s2)" }],
      }),
      takeaway: T`$H_n = \ln n + 0.577$, so $H_n \ge c$ needs $n \approx e^{c - 0.577}$.`,
      followups: [
        {
          id: "stack-double",
          title: "Twice as many blocks",
          teaser: "What does doubling the stack buy?",
          level: 1,
          prompt: () => T`A harmonic stack already has a large number $n$ of blocks, and you double it to $2n$ blocks. By about how many block lengths does the overhang grow?`,
          answer: { type: "number", approx: true, value: () => Math.LN2 / 2, traps: [{ value: () => Math.LN2, say: T`That's how much $H_n$ grows. The overhang is half of $H_n$.` }] },
          hints: [
            T`The overhang is $\tfrac12 H_n$, so you need $\tfrac12(H_{2n} - H_n)$.`,
            T`$H_{2n} - H_n = \frac1{n+1} + \dots + \frac1{2n}$, which is close to $\int_n^{2n}\frac{dt}{t}$.`,
          ],
          solution: () => T`$H_{2n} - H_n \to \ln 2$, so the overhang grows by $\tfrac12\ln 2 \approx 0.35$ block lengths, whatever $n$ is. Every doubling buys the same third of a block, so an overhang of $10$ block lengths needs about $e^{19.4} \approx 2.7\times 10^8$ blocks. Logarithmic growth means a modest target can require an absurd input.`,
          takeaway: "Under logarithmic growth, every doubling of the input buys the same fixed amount.",
        },
      ],
    },

    {
      id: "logfact",
      title: T`Is $(\log n)!$ polynomial?`,
      level: 2,
      prompt: () => T`How does $(\log_2 n)!$ grow?`,
      answer: {
        type: "choice",
        options: () => ["Polylogarithmically", T`Polynomially, like $n^k$ for some fixed $k$`, T`Faster than every polynomial, but slower than $2^{n^\eps}$`, "Exponentially"],
        correct: () => 2,
        why: [T`Its logarithm is about $\log n\cdot\log\log n$, which is much more than $O(\log\log n)$.`, T`Take $\log_2$. $\log_2((\log n)!) \approx \log n\cdot\log_2\log n$. Compare with $\log_2 n^k = k\log n$.`, null, T`Its logarithm is $\log n\log\log n$, far below $n^{\eps}$.`],
      },
      hints: [
        T`Stirling gives $\log_2 m! \approx m\log_2 m$. Use it with $m = \log_2 n$.`,
        T`So $\log_2\big((\log n)!\big) \approx \log n\cdot\log\log n$. Compare with $\log_2 n^k = k\log n$ and with $\log_2 2^{n^\eps} = n^\eps$.`,
      ],
      solution: () => T`With $m = \log_2 n$, $\log_2 m! \approx m\log_2 m = \log_2 n\cdot\log_2\log_2 n$, so $(\log n)! = n^{\Theta(\log\log n)}$. That is superpolynomial, but only barely (quasi-polynomial). By the same reasoning $(\log\log n)! = (\log n)^{\Theta(\log\log\log n)}$ is super-polylogarithmic but subpolynomial. Factorials of logs are a classic trap in "order these functions" exercises.`,
      takeaway: T`$(\log n)! = n^{\Theta(\log\log n)}$ is superpolynomial.`,
      followups: [
        {
          id: "logstar",
          title: "The iterated logarithm",
          teaser: "And the slowest-growing function people actually use?",
          level: 1,
          prompt: () => T`$\log^* n$ is the number of times $\log_2$ must be applied to $n$ before the result is at most $1$. What is $\log^*\big(2^{65536}\big)$?`,
          answer: { type: "number", int: true, value: () => 5 },
          hints: [T`Apply $\log_2$ repeatedly and count. The first step gives $\log_2 2^{65536} = 65536 = 2^{16}$.`],
          solution: () => T`$2^{65536} \to 65536 \to 16 \to 4 \to 2 \to 1$ takes five applications. Since $2^{65536}$ dwarfs the number of atoms in the universe ($\approx 2^{266}$), $\log^* n \le 5$ for every input you'll ever see. Union–find with path compression runs in $O(\alpha(n))$ amortized, where the inverse Ackermann function $\alpha$ grows even slower than $\log^*$.`,
          takeaway: T`$\log^* n \le 5$ for all practical $n$.`,
        },
      ],
    },
    {
      id: "quasipoly",
      title: "Two quasi-polynomials",
      level: 2,
      prompt: () => T`How do $n^{\log_2\log_2 n}$ and $(\log_2 n)^{\log_2 n}$ compare as $n \to \infty$?`,
      answer: {
        type: "choice",
        options: () => [T`They are equal for every $n$`, "The first grows faster", "The second grows faster", "They differ by a constant factor but aren't equal"],
        correct: () => 0,
        why: [null, T`Take $\log_2$ of both.`, T`Take $\log_2$ of both. The exponents look different but aren't.`, "Check the logarithms exactly. There's no constant left over."],
      },
      hints: [T`$\log_2\big(n^{\log_2\log_2 n}\big) = \log_2\log_2 n\cdot\log_2 n$. What is $\log_2\big((\log_2 n)^{\log_2 n}\big)$?`],
      solution: () => T`Both have logarithm $\log_2 n\cdot\log_2\log_2 n$, so they are the same function, $2^{\log n\log\log n}$. It grows faster than every polynomial and slower than $2^{n^\eps}$ for every $\eps > 0$, which is the quasi-polynomial range where Babai's graph isomorphism algorithm runs.`,
      takeaway: T`Swap base and exponent with $a^{\log b} = b^{\log a}$. It makes many growth rates coincide.`,
    },
    {
      id: "digits",
      title: T`How many digits in $n!$?`,
      level: 3,
      gen: (r) => ({ n: r.pick([100, 1000]) }),
      prompt: (p) => T`How many decimal digits does $${p.n}!$ have? Use Stirling's formula, carefully.`,
      answer: {
        type: "number", int: true,
        value: (p) => { let s = 0; for (let k = 2; k <= p.n; k++) s += Math.log10(k); return Math.floor(s) + 1; },
        traps: [{ value: (p) => Math.floor(p.n * Math.log10(p.n / Math.E)) + 1, say: T`Without the $\sqrt{2\pi n}$ factor Stirling is off by more than a digit here.` }],
      },
      hints: [T`The number of digits is $\lfloor\log_{10}n!\rfloor + 1$, and $\log_{10}n! \approx n\log_{10}\frac ne + \tfrac12\log_{10}(2\pi n)$.`, (p) => T`$\log_{10}\frac{${p.n}}{e} = ${Math.log10(p.n)} - 0.4343$, and $\tfrac12\log_{10}(2\pi\cdot${p.n}) \approx ${(0.5 * Math.log10(2 * Math.PI * p.n)).toFixed(2)}$.`],
      solution: (p) => { let s = 0; for (let k = 2; k <= p.n; k++) s += Math.log10(k); return T`$\log_{10}${p.n}! \approx ${s.toFixed(2)}$, so $${p.n}!$ has $${Math.floor(s) + 1}$ digits. The $\tfrac12\log_{10}(2\pi n)$ term is only about $${(0.5 * Math.log10(2 * Math.PI * p.n)).toFixed(1)}$, but leaving it out changes the digit count. Stirling's relative error $\frac{1}{12n}$ is tiny, so with the full formula the count is exact.`; },
      takeaway: T`$\log n! = n\log\frac ne + \frac12\log(2\pi n) + O(\frac1n)$. Keep the $\frac12\log$ term when you need the exact digit count.`,
    },
  ],
};
