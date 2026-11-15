import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { controls, stats } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
// dimension at which N random vectors per side (each coordinate 1 with probability 1/2) expect one orthogonal pair
const ovThreshold = (logN) => (2 * logN * Math.LN2) / Math.log(4 / 3);

export default {
  id: "finegrained",
  name: "Fine-grained complexity",
  short: "Fine-grained",
  area: "lower",
  blurb: "Conditional lower bounds for problems already in P, built on the orthogonal vectors hypothesis. Why edit distance and longest common subsequence are quadratic, how reductions keep track of exponents, and what the 2026 algorithms for 3SUM and APSP changed.",
  seeAlso: ["npc", "commcx", "growth"],
  learn: {
    intro: T`NP-hardness separates polynomial from exponential, but says nothing about whether a quadratic algorithm can be made linear. **Fine-grained complexity** asks for exact exponents. Since unconditional lower bounds above $n\log n$ are out of reach for natural problems, it works like NP-completeness, from a believed hypothesis and reductions that keep track of the exponent.

    The hypothesis behind most quadratic lower bounds is **orthogonal vectors** (OV). Given $N$ vectors $a_i$ and $N$ vectors $b_j$ in $\{0,1\}^d$, is some pair orthogonal, $\langle a_i, b_j\rangle = 0$? Brute force takes $N^2d$ time, and the OV hypothesis says that once $d = c\log N$ for a large enough constant $c$, no algorithm runs in $N^{2-\eps}$ time. OV reduces to edit distance, longest common subsequence (LCS), Fréchet distance, dynamic time warping (DTW) and many other problems, so their classic quadratic algorithms are optimal up to $n^{o(1)}$ factors unless OV fails.

    Hypotheses can fall. For a decade the field also leaned on the exponential time hypothesis (ETH), that $3$-SAT on $n$ variables needs $2^{\delta n}$ time for some $\delta > 0$. Its strong version (SETH) says that for every $\eps > 0$ some $k$ makes $k$-SAT need $2^{(1 - \eps)n}$ time, and it implies OV. The field also used the **3SUM** and **APSP** hypotheses, that $3$SUM needs $n^{2-o(1)}$ time and all-pairs shortest paths needs $n^{3-o(1)}$. In October 2026 all four were reported broken. Alman and Vassilevska Williams gave a $3$SUM algorithm running in about $n^{1.9992}$ time and APSP in about $n^{2.9995}$, with the core algorithm found by Claude, and OpenAI announced a refutation of the exponential time hypothesis, which SETH implies, with a proof checked in Lean. Both are new and still being checked by experts. OV doesn't depend on either result, so the lower bounds that go through OV still stand.`,
    facts: [
      { name: "The OV hypothesis", tex: T`$$\forall\eps > 0\ \exists c:\ \text{OV with } N \text{ vectors in } d = c\log N \text{ dimensions has no } O\big(N^{2-\eps}\big) \text{ algorithm}$$`, when: T`Brute force takes $N^2d$. The best algorithms, by Abboud, Williams and Yu and by Chan and Williams, run in $N^{2 - 1/O(\log c)}$, which gets closer to $N^2$ as $c$ grows.` },
      { name: "Quadratic lower bounds", tex: T`$$\text{OV hypothesis} \implies \text{edit distance, LCS, Fréchet distance, DTW need } n^{2 - o(1)}$$`, when: T`Backurs and Indyk for edit distance, Abboud, Backurs and Vassilevska Williams for LCS, Bringmann for Fréchet. Savings of polylog factors, like Masek and Paterson's $O(n^2/\log^2 n)$, are still allowed.` },
      { name: "From SAT to OV", tex: T`$$k\text{-SAT on } n \text{ variables} \ \to\ \text{OV with } N = 2^{n/2} \text{ vectors in } O(n) \text{ dimensions}$$`, when: T`Williams. So a fast OV algorithm would give a fast SAT algorithm, which is why SETH implied OV. The reverse doesn't hold, so faster SAT algorithms leave OV untouched.` },
      { name: "3SUM and APSP, broken", tex: T`$$3\text{SUM in } O\big(n^{1.9992}\big), \qquad \text{APSP in } O\big(n^{2.9995}\big)$$`, when: T`Alman and Vassilevska Williams, October 2026, for integer inputs of polynomial size. The savings are tiny, but they refute hypotheses that had supported conditional lower bounds since Gajentaan and Overmars in 1995.` },
      { name: "Exponent bookkeeping", tex: T`$$A \text{ of size } n \to B \text{ of size } n^c,\ \ B \in \mathrm{TIME}(m^{b}) \implies A \in \mathrm{TIME}(n^{cb})$$`, when: T`Plus the cost of building the instance. A lower bound for $A$ transfers to $B$ by contraposition, so the blowup $c$ has to be small for the bound to say anything.` },
    ],
    sections: [
      {
        title: "Worked example, from SAT to orthogonal vectors",
        body: T`Take a CNF formula with $n$ variables and $m$ clauses, and split the variables into halves $V_1$ and $V_2$.
        <ul>
          <li>For each of the $2^{n/2}$ assignments $\alpha$ to $V_1$, make a vector $a_\alpha \in \{0,1\}^m$ with $a_\alpha[j] = 1$ when $\alpha$ satisfies no literal of clause $j$. Make $b_\beta$ the same way for assignments $\beta$ to $V_2$.</li>
          <li>$\langle a_\alpha, b_\beta\rangle = 0$ means no clause is left unsatisfied by both halves, so $(\alpha, \beta)$ satisfies the formula.</li>
          <li>So OV on $N = 2^{n/2}$ vectors in $d = m$ dimensions decides satisfiability, and the sparsification lemma lets you assume $m = O(n) = O(\log N)$.</li>
        </ul>
        An $N^{2-\eps}$ algorithm for OV would therefore solve $k$-SAT in $2^{(1-\eps/2)n}$ time. That is how SETH used to support OV. Even with SETH reported false, this reduction says OV is the harder problem of the two. A faster algorithm for SAT gives nothing for OV, while a faster algorithm for OV gives a faster one for SAT.`,
      },
      {
        title: "Why edit distance is quadratic",
        body: T`The edit distance between two strings is the fewest insertions, deletions and substitutions that turn one into the other. From kitten to sitting it's $3$, two substitutions and an insertion. Backurs and Indyk turn an OV instance into two strings of length $n = O(Nd)$. Each vector becomes a gadget string, built so that the edit distance between the gadgets for $a$ and $b$ is smaller by a fixed amount when $\langle a, b\rangle = 0$. The gadgets are then concatenated with padding that lets an optimal alignment match any one gadget of the first string against any one of the second, while the rest pay a fixed price. So the edit distance falls below a threshold exactly when some pair is orthogonal.

        An $n^{2-\eps}$ algorithm for edit distance would then solve OV in $(Nd)^{2-\eps}$, which is $N^{2-\eps}\polylog N$ when $d = O(\log N)$. The same template, a vector gadget plus a selection gadget, works for LCS, dynamic time warping and Fréchet distance. Approximation escapes it. Edit distance can be approximated within a constant factor in near-linear time (Andoni and Nosatzki).`,
      },
      {
        title: "3SUM and APSP after 2026",
        body: T`3SUM asks whether $n$ integers contain $a + b + c = 0$, and its reductions often turn additive structure into geometry. Send each number $a$ to the point $(a, a^3)$. The slope between the points for $a$ and $b$ is $a^2 + ab + b^2$, and equal slopes from $a$ to $b$ and from $a$ to $c$ give $(c - b)(a + b + c) = 0$. So three points on the cubic are collinear exactly when $a + b + c = 0$, and deciding whether $n$ points have three on a line is at least as hard as 3SUM.

        For thirty years that was evidence that collinearity needs quadratic time. The 2026 algorithms run 3SUM in $n^{1.9992}$ and APSP, along with everything known to be subcubically equivalent to it such as negative triangle and min-plus product, in $n^{2.9995}$. Reductions in this direction now give no lower bound at all, so many geometric and graph lower bounds are open again, while the reductions themselves remain true statements about how the problems relate.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>These are conditional, and hypotheses fail.</b> 3SUM, APSP and, by an announced proof, ETH and SETH all fell in 2026. A conditional lower bound is only as good as its hypothesis.</li>
          <li><b>Log factors aren't ruled out.</b> $n^{2-o(1)}$ allows $n^2/\log^{100}n$. Four-Russians tricks and polynomial methods give such savings.</li>
          <li><b>Reductions have a direction.</b> A reduction from $A$ to $B$ transfers a lower bound from $A$ to $B$ and an algorithm from $B$ to $A$, never the other way.</li>
          <li><b>Random instances are easy.</b> Random OV instances with $d$ much larger than $\log N$ have no orthogonal pair at all. Hardness lives in structured instances near the threshold.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "When random orthogonal vectors appear",
      caption: T`$N$ random vectors on each side, each coordinate $1$ with probability $\tfrac12$. A given pair is orthogonal with probability $(3/4)^d$, so there are about $N^2(3/4)^d$ orthogonal pairs, and the curve is the chance that at least one exists. Below the threshold $d \approx 2\log_{4/3}N$ they're everywhere and easy to find, and above it there are none. Hard instances must be structured, like the ones the SAT reduction builds with $d = \Theta(\log N)$.`,
      mount(el) {
        let lg = 20;
        controls(el, [{ id: "lg", type: "range", label: "vectors N", min: 6, max: 40, step: 1, value: lg, fmt: (v) => `2^${v}` }], (v) => { lg = v.lg; draw(); });
        const c = chart(el, { height: 240, x: { min: 0, max: 200 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "th", label: "Threshold dimension" }, { id: "brute", label: "Brute-force pairs" }]);
        function draw() {
          const th = ovThreshold(lg), dmax = Math.ceil(th * 2), data = [];
          for (let d = 0; d <= dmax; d++) {
            const lnE = 2 * lg * Math.LN2 - Math.LN2 + d * Math.log(0.75);
            data.push([d, 1 - Math.exp(-Math.exp(lnE))]);
          }
          c.update({
            x: { min: 0, max: dmax, label: "dimension d", name: "d", int: true },
            y: { min: 0, max: 1.02, label: "Pr[some pair is orthogonal]", fmt: (v) => fmt(v) },
            series: [{ label: "random instance", color: "var(--s1)", width: 2.5, data }],
            marks: [{ type: "vline", x: th, label: `d ≈ ${Math.round(th)}`, color: "var(--ink-2)", width: 1 }],
          });
          st.update({ th: String(Math.round(th)), brute: `2^${2 * lg}` });
        }
        draw();
      },
    },
    thumbs: [
      T`When a natural quadratic algorithm resists improvement, look for a reduction from orthogonal vectors. Pairs of objects that must be compared are the tell.`,
      T`Track exponents through every reduction, including the time to build the instance and its size.`,
      T`Check what a conditional lower bound rests on. After 2026, bounds from 3SUM, APSP or SETH alone need a second look.`,
      T`A conditional lower bound also says what to give up. Approximation, special inputs or log-factor savings are often still possible.`,
    ],
    uses: [
      T`<b>Sequence problems.</b> OV-based lower bounds for edit distance, LCS and DTW explain why bioinformatics relies on heuristics and approximations.`,
      T`<b>Graph problems.</b> Diameter and radius approximations in sparse graphs have tight trade-offs from OV.`,
      T`<b>Similarity search.</b> Exact nearest neighbours and closest pair in high dimensions are OV-hard, which is why approximate methods like locality-sensitive hashing dominate.`,
      T`<b>Algorithm discovery.</b> Broken hypotheses point to new techniques. The 2026 3SUM and APSP algorithms came from fast products of thin matrices.`,
    ],
    refs: [
      { title: "On Some Fine-Grained Questions in Algorithms and Complexity", by: "Virginia Vassilevska Williams", year: 2018, url: "https://people.csail.mit.edu/virgi/eccentri.pdf", note: T`A survey of the hypotheses and the reductions between them, written before the 2026 algorithms.` },
      { title: "Edit Distance Cannot Be Computed in Strongly Subquadratic Time (Unless SETH Is False)", by: "Arturs Backurs and Piotr Indyk", year: 2015, note: T`The original gadget reduction for edit distance.` },
    ],
  },

  problems: [
    {
      id: "sethov",
      title: "From SAT to orthogonal vectors",
      level: 2,
      gen: (r) => ({ b: r.pick([1.9, 1.99, 1.5]) }),
      prompt: (p) => T`The standard reduction from $k$-SAT with $n$ variables and $m$ clauses to orthogonal vectors splits the variables into two halves. If OV could be solved in time $N^{${p.b}}\poly(d)$ for $N$ vectors per side in dimension $d$, then $k$-SAT could be solved in time $2^{cn}\poly(n)$. What is $c$?`,
      answer: { type: "number", value: (p) => p.b / 2, traps: [{ value: (p) => p.b, say: T`There are $2^{n/2}$ assignments to half of the variables, not $2^n$.` }] },
      hints: [
        T`Each side gets one vector for every assignment to its half of the variables, with one coordinate per clause, equal to $0$ when that partial assignment already satisfies the clause.`,
        T`Two vectors are orthogonal exactly when their halves together satisfy every clause. So $N = 2^{n/2}$ and $d = m$.`,
        (p) => T`Substitute $N = 2^{n/2}$ into $N^{${p.b}}$.`,
      ],
      solution: (p) => T`$N^{${p.b}} = 2^{${p.b}n/2} = 2^{${p.b / 2}n}$, so $c = ${p.b / 2}$. Since that is below $1$ for every $k$, a truly subquadratic OV algorithm would give SAT algorithms beating $2^n$ by an exponential factor, contradicting SETH. The implication only runs this way, so the 2026 claims against SETH don't make OV any easier.`,
      takeaway: T`An $N^{2-\epsilon}$ algorithm for orthogonal vectors would give $2^{(1-\epsilon/2)n}$ for SAT.`,
    },

    {
      id: "masek",
      title: "Does a faster edit distance break OV?",
      level: 2,
      prompt: () => T`Masek and Paterson compute edit distance in $O(n^2/\log^2 n)$ time with the Four-Russians technique. Does this contradict the OV-based lower bound for edit distance?`,
      answer: {
        type: "choice",
        options: () => [T`No. The lower bound rules out $n^{2-\eps}$ for constant $\eps > 0$, and log factors are allowed`, "Yes, so the OV hypothesis must be false", "No, because their algorithm only works for binary strings", "Yes, but only for approximate edit distance"],
        correct: () => 0,
        why: [null, T`$n^2/\log^2 n$ is still $n^{2 - o(1)}$.`, "Four-Russians works for any constant-size alphabet, and the question is about exponents.", "The lower bound is about computing edit distance exactly."],
      },
      hints: [T`Compare $n^2/\log^2 n$ with $n^{2-\eps}$ for a fixed $\eps$, say $0.01$.`],
      solution: () => T`$n^2/\log^2 n = n^{2 - 2\log\log n/\log n}$, and the saving in the exponent goes to $0$. The hypothesis only forbids saving a constant $\eps$ in the exponent. Abboud, Hansen, Vassilevska Williams and Williams showed that shaving much more than polylog factors would also imply new circuit lower bounds, so polylog savings are about what anyone should expect.`,
      takeaway: "Fine-grained lower bounds forbid polynomial savings, not log factors.",
    },

    {
      id: "collinear",
      title: "Three points on a cubic",
      level: 2,
      gen: (r) => r.pick([{ a: 1, b: 2 }, { a: 2, b: 3 }, { a: -1, b: 4 }]),
      prompt: (p) => T`The points $(a, a^3)$, $(b, b^3)$ and $(c, c^3)$ lie on the cubic $y = x^3$. With $a = ${p.a}$ and $b = ${p.b}$, which value $c \ne a, b$ makes the three points collinear?`,
      answer: { type: "number", int: true, value: (p) => -(p.a + p.b) },
      hints: [T`The slope between $(a, a^3)$ and $(b, b^3)$ is $\frac{b^3 - a^3}{b - a} = a^2 + ab + b^2$.`, T`Setting the slopes from $a$ to $b$ and from $a$ to $c$ equal gives $(c - b)(a + b + c) = 0$.`],
      solution: (p) => T`$c = -(a + b) = ${-(p.a + p.b)}$. Three distinct points on the cubic are collinear exactly when $a + b + c = 0$, so 3SUM reduces to finding three collinear points. That was long taken as evidence that collinearity needs quadratic time. Since 3SUM itself fell below $n^2$ in 2026, the reduction no longer gives a lower bound, though it still shows collinearity is at least as hard as 3SUM.`,
      takeaway: T`Mapping $a \mapsto (a, a^3)$ turns 3SUM into a collinearity question.`,
      check: (p) => {
        for (let c = -20; c <= 20; c++) {
          if (c === p.a || c === p.b) continue;
          const area = (p.b - p.a) * (c ** 3 - p.a ** 3) - (c - p.a) * (p.b ** 3 - p.a ** 3);
          if (area === 0) return { value: c, tol: 1e-9 };
        }
        return { value: NaN };
      },
    },

    {
      id: "ovrandom",
      title: "Random instances are easy",
      level: 2,
      gen: (r) => ({ lg: r.pick([20, 30]) }),
      prompt: (p) => T`Take $N = 2^{${p.lg}}$ random vectors on each side, each coordinate $1$ with probability $\tfrac12$. At about what dimension $d$ is the expected number of orthogonal pairs equal to $1$?`,
      answer: { type: "number", approx: true, value: (p) => Math.log((2 ** p.lg * (2 ** p.lg - 1)) / 2) / Math.log(4 / 3) },
      hints: [T`A coordinate breaks orthogonality only if both vectors have a $1$ there, probability $\tfrac14$. So a pair is orthogonal with probability $(3/4)^d$.`, (p) => T`There are about $N^2/2 = 2^{${2 * p.lg - 1}}$ pairs, and $\log_2\frac43 \approx 0.415$.`],
      solution: (p) => T`$2^{${2 * p.lg - 1}}(3/4)^d = 1$ gives $d = \frac{${2 * p.lg - 1}}{\log_2(4/3)} \approx ${N(Math.log((2 ** p.lg * (2 ** p.lg - 1)) / 2) / Math.log(4 / 3), 3)}$. Far below that, orthogonal pairs are plentiful and sampling finds one fast, and far above it there are none. So hard OV instances are structured ones with $d = \Theta(\log N)$, not random ones.`,
      takeaway: T`Random OV has a sharp threshold near $d = 2\log_{4/3}N$, and is easy away from it.`,
    },

    {
      id: "clique",
      title: "Finding a 6-clique",
      level: 2,
      prompt: () => T`Fast matrix multiplication finds a triangle in an $m$-vertex graph in $m^\omega$ time, with $\omega \approx 2.37$. Reduce finding a $6$-clique in an $n$-vertex graph to finding a triangle in a larger graph. What exponent of $n$ do you get?`,
      answer: { type: "number", approx: true, value: () => 2 * 2.37, traps: [{ value: () => 2.37, say: T`The new graph has up to $n^2$ vertices, so $m^\omega = n^{2\omega}$.` }, { value: () => 6, say: T`That's brute force over all $6$-tuples.` }, { value: () => 3 * 2.37, say: T`Splitting into three groups of two needs only pairs as vertices, about $n^2$ of them, not $n^3$.` }] },
      hints: [
        T`Split a $6$-clique into three pairs of vertices. Make each edge of the original graph a vertex of the new graph.`,
        T`Join two new vertices when their four endpoints are distinct and form a $4$-clique. Then a triangle in the new graph is a $6$-clique in the original, and the new graph has at most $n^2$ vertices.`,
      ],
      solution: () => T`$m^\omega \le (n^2)^\omega = n^{2\omega} \approx n^{4.74}$, against $n^6$ for brute force. In general a $3t$-clique takes $n^{t\omega}$ time, and no better exponent is known. The $k$-clique hypothesis says none exists. The 2026 paper on 3SUM and APSP refuted a different, zero-weight version of $k$-clique, not this one.`,
      takeaway: T`$k$-clique reduces to triangle detection on $n^{k/3}$ vertices, giving $n^{\omega k/3}$.`,
    },
    {
      id: "lowdim",
      title: "Small dimension is easy",
      level: 2,
      gen: (r) => ({ lg: r.pick([20, 30]) }),
      prompt: (p) => T`Orthogonal vectors is only conjectured to be hard when $d$ is at least about $c\log N$. Take $N = 2^{${p.lg}}$ vectors per side. If you first remove duplicate vectors and then compare every remaining pair, what is the largest dimension $d$ for which the number of pairs you compare is guaranteed to be at most $N^{1.5}$?`,
      answer: { type: "number", int: true, value: (p) => Math.floor(0.75 * p.lg), traps: [{ value: (p) => Math.floor(1.5 * p.lg), say: T`Count distinct pairs. Each side has at most $2^d$ distinct vectors, so there are up to $4^d$ pairs, not $2^d$.` }] },
      hints: [T`In $d$ dimensions there are only $2^d$ distinct $0/1$ vectors, so each side has at most $2^d$ after removing duplicates.`, (p) => T`So at most $4^d$ pairs remain. You need $4^d \le N^{1.5} = 2^{${1.5 * p.lg}}$.`],
      solution: (p) => T`$4^d = 2^{2d} \le 2^{${1.5 * p.lg}}$ means $d \le ${0.75 * p.lg}$, so the largest is $d = ${Math.floor(0.75 * p.lg)}$. With a subset-sum table over all $2^d$ masks you can do even better, $O(N d + 2^dd)$ time, which is near-linear when $d \le \log_2 N$. That's why the hypothesis needs $d = c\log N$ with $c$ large. The best known algorithms then run in $N^{2 - 1/O(\log c)}$, slowly approaching quadratic as $c$ grows.`,
      takeaway: T`OV is easy when $d$ is below about $\log N$, so its hardness lives at $d = c\log N$.`,
    },
    {
      id: "diameter",
      title: "Approximating the diameter",
      level: 3,
      prompt: () => T`Breadth-first search from every vertex finds the diameter of a sparse graph in about $m^2$ time, and a single search from any vertex gives a factor-$2$ approximation in linear time. Under the OV hypothesis, what is the largest $\alpha$ such that approximating the diameter within any factor below $\alpha$ needs $m^{2 - o(1)}$ time?`,
      answer: {
        type: "number",
        value: () => 1.5,
        traps: [{ value: () => 2, say: "A single breadth-first search already gives a factor 2 in linear time, so no hypothesis can make that hard." }],
      },
      hints: [
        T`From an OV instance, aim for a graph with $\tilde O(n)$ edges whose diameter is $2$ when no pair of vectors is orthogonal and $3$ when some pair is.`,
        T`Make a vertex for each vector and each coordinate, joining a vector to the coordinates where it has a $1$. Add a hub joined to all of $A$ and all coordinates, a second hub joined to all of $B$ and all coordinates, and an edge between the hubs.`,
      ],
      solution: () => T`In that graph $a \in A$ and $b \in B$ are at distance $2$ exactly when some coordinate is $1$ in both, and otherwise at distance $3$ through the hubs. Every other pair is within distance $2$ through a hub. The graph has $O(nd) = \tilde O(n)$ edges. Any approximation within a factor below $\tfrac32$ separates diameter $2$ from $3$, so doing it in $m^{2 - \epsilon}$ time would solve OV in $n^{2 - \epsilon}$ times a polylog. Roditty and Vassilevska Williams gave an almost-$\tfrac32$ approximation in $\tilde O(m^{3/2})$ time, so $\tfrac32$ is exactly where subquadratic algorithms start.`,
      takeaway: "OV makes diameter 2 versus 3 hard in sparse graphs, so beating a 3/2 approximation takes quadratic time.",
    },
  ],
};
