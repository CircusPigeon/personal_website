import { rng as makeRng } from "../num.js?v=e758dfa0b900";
import { fmtTex as N } from "../format.js?v=e758dfa0b900";
import { controls, stats, div } from "../widgets.js?v=e758dfa0b900";

const T = String.raw;

// The permanent by dynamic programming over the set of columns used by the first rows.
function permanent(A) {
  const n = A.length, f = new Array(1 << n).fill(0);
  f[0] = 1;
  for (let mask = 0; mask < 1 << n; mask++) {
    if (!f[mask]) continue;
    let row = 0; for (let m = mask; m; m &= m - 1) row++;
    if (row === n) continue;
    for (let c = 0; c < n; c++) if (!(mask >> c & 1) && A[row][c]) f[mask | (1 << c)] += f[mask];
  }
  return f[(1 << n) - 1];
}
// The determinant by fraction-free (Bareiss) elimination, exact for integer matrices.
function determinant(M) {
  const a = M.map((r) => r.slice()), n = a.length;
  let sign = 1, prev = 1;
  for (let k = 0; k < n - 1; k++) {
    if (a[k][k] === 0) {
      let s = k + 1;
      while (s < n && a[s][k] === 0) s++;
      if (s === n) return 0;
      [a[k], a[s]] = [a[s], a[k]];
      sign = -sign;
    }
    for (let i = k + 1; i < n; i++) for (let j = k + 1; j < n; j++) a[i][j] = (a[i][j] * a[k][k] - a[i][k] * a[k][j]) / prev;
    prev = a[k][k];
  }
  return sign * a[n - 1][n - 1];
}
// Count assignments of n bits satisfying every clause (x_i or x_j) in the list.
function count2sat(n, clauses) {
  let c = 0;
  for (let x = 0; x < 1 << n; x++) if (clauses.every(([i, j]) => (x >> i & 1) || (x >> j & 1))) c++;
  return c;
}
const chain = (n) => Array.from({ length: n - 1 }, (_, i) => [i, i + 1]);

export default {
  id: "counting",
  name: "Counting and #P",
  short: "Counting",
  area: "beyond",
  blurb: "Counting solutions instead of finding one. The permanent and why it's hard while the determinant is easy, Toda's theorem, and approximate counting by sampling.",
  seeAlso: ["randomness", "npc", "couplings", "linalg"],
  learn: {
    intro: T`Many problems ask whether a solution exists. Their counting versions ask how many there are. The class $\#\cls{P}$, read "sharp P", contains the functions that count the certificates of an NP verifier, $f(x) = \#\{y : V(x, y) = 1\}$. For example, **#SAT** counts the satisfying assignments of a formula, so $x_1 \lor x_2$ has $3$ of them, and a formula is satisfiable exactly when its count is positive.

    Counting can be much harder than deciding. Whether a bipartite graph has a perfect matching can be decided in polynomial time with max flow, but counting its perfect matchings is $\#\cls{P}$-complete (Valiant). That count is the **permanent** of the graph's biadjacency matrix $A$, which has $A_{ij} = 1$ when left vertex $i$ is joined to right vertex $j$. The permanent is
    $$\operatorname{perm}A = \sum_\sigma\prod_iA_{i\sigma(i)},$$
    where the sum is over all permutations $\sigma$ of $\{1, \dots, n\}$. Each permutation with all its entries equal to $1$ is a perfect matching. The formula looks just like the **determinant**, $\det A = \sum_\sigma\operatorname{sgn}(\sigma)\prod_iA_{i\sigma(i)}$, where $\operatorname{sgn}(\sigma)$ is $+1$ or $-1$ according to whether $\sigma$ is a product of an even or odd number of swaps. Gaussian elimination computes the determinant in $O(n^3)$ time, and the signs are what make that possible. For the all-ones $2 \times 2$ matrix the permanent is $2$, for the two perfect matchings of a square, while the determinant is $1 - 1 = 0$.

    Exact counting is far harder than deciding. **Toda's theorem** says that one call to a $\#\cls{P}$ function solves any problem in the polynomial hierarchy. Approximate counting is a different story. For many problems, counting to within a factor $1 + \epsilon$ is as easy as sampling an almost uniformly random solution, and random walks give such samplers.`,
    facts: [
      { name: T`$\#\cls{P}$`, tex: T`$$\begin{gathered} f \in \#\cls{P} \iff \\ f(x) = \#\{y : V(x, y) = 1\} \end{gathered}$$`, when: T`For a polynomial-time verifier $V$ that only accepts certificates $y$ of length at most $p(|x|)$, for a polynomial $p$. A function is $\#\cls{P}$-complete if every function in $\#\cls{P}$ can be computed in polynomial time with calls to it.` },
      { name: "Permanent and determinant", tex: T`$$\begin{gathered} \operatorname{perm}A = \sum_\sigma\prod_iA_{i\sigma(i)} \\ \det A = \sum_\sigma\operatorname{sgn}(\sigma)\prod_iA_{i\sigma(i)} \end{gathered}$$`, when: T`For a $0/1$ matrix the permanent counts perfect matchings. The determinant takes $O(n^3)$ time, while the permanent is $\#\cls{P}$-complete even for $0/1$ matrices. They agree mod $2$, since $-1 \equiv 1$.` },
      { name: "Ryser's formula", tex: T`$$\begin{aligned} \operatorname{perm}A = (-1)^n&\sum_{S \subseteq [n]}(-1)^{|S|} \\ &\cdot\prod_{i=1}^n\sum_{j \in S}A_{ij} \end{aligned}$$`, when: T`Inclusion–exclusion over the set $S$ of columns allowed, with $[n] = \{1, \dots, n\}$. It takes about $2^nn$ steps instead of the $n!$ terms of the definition, and nothing much faster is known.` },
      { name: "Easy to decide, hard to count", tex: T`$$\begin{gathered} \text{matchings, 2SAT, DNF} \\ \text{deciding is in } \cls{P} \\ \text{counting is } \#\cls{P}\text{-complete} \end{gathered}$$`, when: T`Valiant. A DNF is an OR of ANDs of literals, so deciding whether one is satisfiable is easy. So $\#\cls{P}$-hardness doesn't need the decision problem to be NP-hard.` },
      { name: "Toda's theorem", tex: T`$$\cls{PH} \subseteq \cls{P}^{\#\cls{P}}$$`, when: T`Every problem in the polynomial hierarchy can be solved in polynomial time with a single call to a $\#\cls{P}$ function.` },
      { name: "Approximate counting", tex: T`$$\begin{gathered} \text{FPRAS: within } 1 \pm \epsilon \\ \text{with probability } \tfrac34 \\ \text{in time } \poly(n, \tfrac1\epsilon) \end{gathered}$$`, when: "A fully polynomial randomized approximation scheme. For self-reducible problems it's equivalent to almost uniform sampling (Jerrum, Valiant and Vazirani). The permanent of a nonnegative matrix has one (Jerrum, Sinclair and Vigoda), and so does counting DNF solutions (Karp and Luby)." },
    ],
    sections: [
      {
        title: "Worked example, where the signs cancel",
        body: T`Take the all-ones $3 \times 3$ matrix, the biadjacency matrix of the complete bipartite graph $K_{3,3}$. All $3! = 6$ permutations have every entry equal to $1$, so the permanent is $6$, one for each perfect matching.

        For the determinant, the identity and the two $3$-cycles are even permutations and the three swaps are odd, so it's $3 - 3 = 0$. The rows are equal, so the determinant has to vanish, but the permanent still counts every matching. Both are even, as they must be, since the two agree mod $2$.

        That cancellation is the whole difference. Gaussian elimination works because subtracting a multiple of one row from another keeps the determinant the same, and nothing like that holds for the permanent.`,
      },
      {
        title: "Why counting can be harder than deciding",
        body: T`To decide whether a bipartite graph has a perfect matching, an algorithm can grow a matching one augmenting path at a time and never look at most of the matchings. Counting them can't take such a shortcut, since every matching contributes.

        Hardness of counting is shown with reductions that keep track of numbers. A **parsimonious** reduction preserves the number of solutions exactly, and the Cook–Levin construction is one, so #SAT is $\#\cls{P}$-complete. Valiant's proof for the permanent is cleverer. It builds a matrix whose permanent is a known multiple of the number of satisfying assignments, using gadgets with negative and fractional weights, and then removes the weights with interpolation and arithmetic modulo small primes.

        Some counting problems are easy because of structure. Spanning trees are counted by a determinant, the matrix-tree theorem, and perfect matchings of planar graphs by the determinant of a cleverly signed matrix (Kasteleyn). Even #2SAT can be easy on special formulas, as one of the problems shows, though it's $\#\cls{P}$-complete in general.`,
      },
      {
        title: "Toda's theorem in a few lines",
        body: T`Toda's proof has two steps. First, randomness reduces the whole hierarchy to parity. Valiant and Vazirani showed that hashing a satisfiable formula with random linear constraints leaves exactly one solution with probability at least $\frac1{8n}$, so asking whether the number of solutions is odd detects satisfiability. Repeating this inside each quantifier turns any $\cls{PH}$ problem into a question about the parity of a number of solutions, correct with high probability.

        Second, counting removes the randomness. A polynomial applied to the count can turn "odd" and "even" into numbers that are $-1$ and $0$ modulo a large power of $2$, so that a sum over all random choices, which is one $\#\cls{P}$ count, reads off the majority answer. So a single exact count does the work of every alternation of quantifiers at once.`,
      },
      {
        title: "Approximate counting by sampling",
        body: T`Exact counting is hard, but approximate counting is often easy, and the tool is sampling. Write the count as a product of ratios. For matchings in a graph, remove the edges one at a time,
        $$\begin{aligned} |M(G)| &= \frac{|M(G_0)|}{|M(G_1)|}\cdot\frac{|M(G_1)|}{|M(G_2)|} \\ &\quad\cdots\frac{|M(G_{m-1})|}{|M(G_m)|}, \end{aligned}$$
        where $G_0 = G$, each $G_i$ has one fewer edge, and $G_m$ has none, so $|M(G_m)| = 1$. Each ratio is between $1$ and $2$, because the matchings that use the removed edge map one-to-one into those that don't. So each ratio can be estimated well from a modest number of random matchings, and multiplying $m$ estimates that are each within $1 \pm \frac\epsilon{2m}$ gives the count within $1 \pm \epsilon$.

        The random matchings come from a Markov chain, and the hard part is proving it mixes quickly, which is what the couplings topic is about. Naive sampling fails instead when the solutions are rare. If only a $10^{-30}$ fraction of assignments satisfy a formula, random assignments essentially never find one.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>$\#\cls{P}$ contains functions, not languages.</b> Comparisons like $\cls{PH} \subseteq \cls{P}^{\#\cls{P}}$ use it as an oracle.</li>
          <li><b>Signs matter.</b> The determinant is easy and the permanent hard, though the formulas differ only in the signs.</li>
          <li><b>Easy decision doesn't mean easy counting.</b> Perfect matchings, 2SAT and DNF are all examples.</li>
          <li><b>Relative error, not additive.</b> An FPRAS gets within a factor $1 \pm \epsilon$, which matters when the count is tiny compared with the number of candidates.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Permanent against determinant",
      caption: T`Click entries to switch them between $0$ and $1$. The matrix is the biadjacency matrix of a bipartite graph, with rows for the left vertices and columns for the right ones. The permanent counts the perfect matchings, and the determinant adds the same terms with signs. They always agree mod $2$, but the determinant can be $0$ or negative when there are plenty of matchings.`,
      mount(el) {
        let n = 4, A;
        const r = makeRng();
        controls(el, [
          { id: "n", type: "seg", label: "size", options: [["3", "3"], ["4", "4"], ["5", "5"], ["6", "6"]], value: String(n) },
          { id: "rand", type: "button", label: "Random", primary: true, onClick: () => { A = A.map((row) => row.map(() => (r() < 0.55 ? 1 : 0))); draw(); } },
          { id: "ones", type: "button", label: "All ones", onClick: () => { A = A.map((row) => row.map(() => 1)); draw(); } },
          { id: "id", type: "button", label: "Identity", onClick: () => { A = A.map((row, i) => row.map((_, j) => (i === j ? 1 : 0))); draw(); } },
        ], (v) => { n = +v.n; reset(); });
        const grid = div(el, "");
        grid.style.cssText = "display:grid;gap:6px;justify-content:center;margin:10px 0";
        const st = stats(el, [{ id: "p", label: "Permanent, perfect matchings" }, { id: "d", label: "Determinant" }, { id: "m", label: "Agree mod 2?" }]);
        function reset() { A = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (j === i || j === (i + 1) % n ? 1 : 0))); draw(); }
        function draw() {
          grid.style.gridTemplateColumns = `repeat(${n}, 42px)`;
          grid.innerHTML = "";
          A.forEach((row, i) => row.forEach((v, j) => {
            const b = document.createElement("button");
            b.type = "button";
            b.textContent = String(v);
            b.style.cssText = `width:42px;height:42px;border-radius:9px;font:700 1rem var(--display);cursor:pointer;color:var(--ink);border:1px solid var(--line);background:${v ? "color-mix(in srgb, var(--s1) 32%, var(--card))" : "var(--card-2)"}`;
            b.addEventListener("click", () => { A[i][j] ^= 1; draw(); });
            grid.appendChild(b);
          }));
          const p = permanent(A), d = determinant(A);
          st.update({ p: String(p), d: String(d), m: (p - d) % 2 === 0 ? "yes" : "no" });
        }
        reset();
      },
    },
    thumbs: [
      "To show counting is hard, look for a reduction that preserves the number of solutions, or one that changes it by a known factor.",
      "If a count is a determinant, it's easy. Spanning trees and planar perfect matchings are, and general perfect matchings aren't.",
      "To count approximately, write the count as a product of ratios that are each easy to estimate by sampling.",
      "Uniform sampling and approximate counting usually stand or fall together.",
    ],
    uses: [
      T`<b>Statistical physics.</b> Partition functions of the Ising model and of dimer coverings are counting problems, and Kasteleyn's determinant method came from physics.`,
      T`<b>Probabilistic inference.</b> Computing a probability in a Bayesian network, or the reliability of a network, is $\#\cls{P}$-hard, which is why approximate inference by sampling is standard.`,
      T`<b>Quantum supremacy.</b> Boson sampling and random circuit sampling are hard to simulate classically because their output probabilities are permanents and other $\#\cls{P}$-hard quantities.`,
      T`<b>Complexity.</b> Toda's theorem and the hardness of the permanent are the backbone of results on the power of counting, and of Valiant's algebraic version of P versus NP.`,
    ],
    refs: [
      { title: "Computational Complexity, A Modern Approach", by: "Sanjeev Arora and Boaz Barak", year: 2009, url: "https://theory.cs.princeton.edu/complexity/", note: T`Chapter 17 covers $\#\cls{P}$, the permanent and Toda's theorem.` },
      { title: "Counting, Sampling and Integrating, Algorithms and Complexity", by: "Mark Jerrum", year: 2003, note: T`Short lecture notes on the equivalence of counting and sampling, Markov chains and the hardness of exact counting.` },
      { title: "The Complexity of Computing the Permanent", by: "Leslie Valiant", year: 1979, note: "The paper that introduced #P and proved the permanent complete, in Theoretical Computer Science." },
    ],
  },

  problems: [
    {
      id: "perm3",
      title: "Counting perfect matchings",
      level: 1,
      prompt: () => T`How many perfect matchings does the bipartite graph with this biadjacency matrix have?
      $$A = \begin{pmatrix} 1 & 1 & 0 \\ 1 & 1 & 1 \\ 0 & 1 & 1 \end{pmatrix}$$`,
      answer: { type: "number", int: true, value: () => 3, traps: [{ value: () => 1, say: "That's the size of the determinant. The permanent adds every term with a plus sign." }] },
      hints: [T`List the permutations $\sigma$ with $A_{1\sigma(1)} = A_{2\sigma(2)} = A_{3\sigma(3)} = 1$. Row $1$ can use column $1$ or $2$.`],
      solution: () => T`Row $1$ uses column $1$ or $2$. With column $1$, rows $2$ and $3$ can take columns $2, 3$ or $3, 2$, both allowed. With column $2$, row $3$ must take column $3$ and row $2$ column $1$. That's $3$ perfect matchings, so $\operatorname{perm}A = 3$.`,
      takeaway: "The permanent of a 0/1 matrix counts the perfect matchings of its bipartite graph.",
      check: () => ({ value: permanent([[1, 1, 0], [1, 1, 1], [0, 1, 1]]), tol: 1e-9 }),
      followups: [
        {
          id: "det3",
          title: "The determinant",
          teaser: "Same terms, with signs.",
          level: 1,
          prompt: () => T`What is $\det A$ for the same matrix?`,
          answer: { type: "number", int: true, value: () => -1, traps: [{ value: () => 3, say: "That's the permanent. The determinant gives odd permutations a minus sign." }] },
          hints: [T`Of the three matchings, which are swaps of two columns and which is the identity?`],
          solution: () => T`The identity contributes $+1$, and the two matchings that swap a pair of columns contribute $-1$ each, so $\det A = 1 - 1 - 1 = -1$. It agrees with the permanent $3$ mod $2$, but the signs make it smaller, and in general they let it be computed fast.`,
          takeaway: "The determinant counts the same matchings with signs, which is what makes it easy.",
          check: () => ({ value: determinant([[1, 1, 0], [1, 1, 1], [0, 1, 1]]), tol: 1e-9 }),
        },
      ],
    },

    {
      id: "chain",
      title: "Counting along a chain",
      level: 2,
      prompt: () => T`How many of the $2^{10}$ assignments satisfy $(x_1 \lor x_2) \land (x_2 \lor x_3) \land \dots \land (x_9 \lor x_{10})$?`,
      answer: { type: "number", int: true, value: () => 144, traps: [{ value: () => 512, say: T`The clauses aren't independent, since neighbouring ones share a variable.` }] },
      hints: [
        T`An assignment satisfies the formula exactly when no two neighbouring variables are both $0$.`,
        T`Let $a_n$ count the good strings of length $n$. A good string ends in $1$, after any good string of length $n - 1$, or in $01$, after any good string of length $n - 2$.`,
      ],
      solution: () => T`The formula says no two neighbouring bits are both $0$. Good strings of length $n$ satisfy $a_n = a_{n-1} + a_{n-2}$, with $a_1 = 2$ and $a_2 = 3$, so they're Fibonacci numbers, $3, 5, 8, 13, 21, 34, 55, 89, 144$, giving $a_{10} = 144$. #2SAT is $\#\cls{P}$-complete in general, but a formula shaped like a path is counted by a simple recursion.`,
      takeaway: "Structure can make counting easy even when the general problem is #P-complete.",
      check: () => ({ value: count2sat(10, chain(10)), tol: 1e-9 }),
    },

    {
      id: "cycle",
      title: "Closing the chain into a cycle",
      level: 3,
      prompt: () => T`Add the clause $(x_{10} \lor x_1)$ to the previous formula, so the clauses go around a cycle. How many of the $2^{10}$ assignments satisfy it now?`,
      answer: { type: "number", int: true, value: () => 123, traps: [{ value: () => 144, say: T`That ignores the new clause, which rules out $x_{10} = x_1 = 0$.` }, { value: () => 89, say: "That forces one of the end bits to be 1 in a particular way. Split into cases on x1." }] },
      hints: [
        T`Split on $x_1$. If $x_1 = 1$, the clauses touching $x_1$ are satisfied, and what's left is a chain.`,
        T`If $x_1 = 0$, then $x_2 = x_{10} = 1$, and what's left is a chain on $x_3, \dots, x_9$.`,
        T`A chain of $k$ variables has $F_{k+2}$ good assignments, where $F_1 = F_2 = 1$.`,
      ],
      solution: () => T`If $x_1 = 1$, the remaining variables $x_2, \dots, x_{10}$ form a chain of $9$, with $89$ good assignments. If $x_1 = 0$, the clauses force $x_2 = x_{10} = 1$, and $x_3, \dots, x_9$ form a chain of $7$, with $34$. The total is $89 + 34 = 123$, the Lucas number $L_{10}$. Conditioning on one variable cut the cycle into chains, the same idea that counts colourings of a cycle or evaluates a ring of spins in physics.`,
      takeaway: "To count around a cycle, condition on one variable to cut it into chains.",
      check: () => ({ value: count2sat(10, [...chain(10), [9, 0]]), tol: 1e-9 }),
    },

    {
      id: "dnf",
      title: "Counting a DNF",
      level: 2,
      prompt: () => T`Over $10$ Boolean variables, how many assignments satisfy $x_1x_2 \lor x_3x_4 \lor x_5x_6$, where $x_1x_2$ means $x_1 \land x_2$?`,
      answer: { type: "number", int: true, value: () => 592, traps: [{ value: () => 768, say: "That counts each term's solutions separately, so assignments satisfying two terms are counted twice." }] },
      hints: [T`Count the complement. An assignment fails exactly when it fails all three terms.`, T`Each term fails with probability $\frac34$, independently, since the terms use different variables.`],
      solution: () => T`An assignment fails all three terms with probability $\big(\frac34\big)^3 = \frac{27}{64}$, so $1024\cdot\frac{37}{64} = 592$ satisfy it. Counting DNF solutions is $\#\cls{P}$-complete in general, even though deciding satisfiability of a DNF is trivial.`,
      takeaway: "Counting DNF solutions is #P-complete, though deciding is trivial.",
      check: () => { let c = 0; for (let x = 0; x < 1024; x++) if ((x & 3) === 3 || (x >> 2 & 3) === 3 || (x >> 4 & 3) === 3) c++; return { value: c, tol: 1e-9 }; },
      followups: [
        {
          id: "karpluby",
          title: "Karp and Luby's sampler",
          teaser: "How often a smart sample counts.",
          level: 2,
          prompt: () => T`Karp and Luby sample a pair, a term $i$ with probability proportional to its number of satisfying assignments and then a uniform assignment satisfying term $i$. The pair counts if term $i$ is the first term the assignment satisfies. What fraction of pairs count?`,
          answer: { type: "number", value: () => 592 / 768 },
          hints: [T`There are $3\cdot2^8 = 768$ pairs in all. How many of them count?`, "Each satisfying assignment gives exactly one counting pair, with its first satisfied term."],
          solution: () => T`Each of the $592$ satisfying assignments gives exactly one counting pair, out of $768$ pairs, so the fraction is $\frac{592}{768} \approx 0.771$. In general it's at least $\frac1m$ for $m$ terms, because each assignment appears in at most $m$ pairs. So $O(\frac m{\epsilon^2})$ samples estimate the fraction within $1 \pm \epsilon$, and multiplying by the known number of pairs estimates the count, an FPRAS for DNF counting.`,
          takeaway: T`Sampling from a cleverly chosen larger set keeps the target fraction at least $\frac1m$, which makes approximate counting easy.`,
        },
      ],
    },

    {
      id: "rare",
      title: "Why naive sampling fails",
      level: 2,
      prompt: () => T`A fraction $p = 10^{-6}$ of assignments satisfy a formula. You estimate $p$ by the fraction of $s$ uniform random assignments that satisfy it. How large must $s$ be for the standard deviation of the estimate to be $10\%$ of $p$?`,
      answer: { type: "number", approx: true, value: () => 1e8, traps: [{ value: () => 100, say: T`That would give a standard deviation of $10\%$ in absolute terms, not $10\%$ of $p$.` }] },
      hints: [T`The estimate has variance $\frac{p(1 - p)}{s} \approx \frac ps$.`, T`Solve $\sqrt{p/s} = 0.1p$.`],
      solution: () => T`The standard deviation is about $\sqrt{p/s}$, and setting it to $0.1p$ gives $s = \frac{100}p = 10^8$. Relative accuracy needs about $\frac1{\epsilon^2p}$ samples, which is hopeless when $p$ is exponentially small. That's why approximate counting writes the count as a product of ratios that are each at least a constant.`,
      takeaway: T`Estimating a fraction $p$ to relative error $\epsilon$ takes about $\frac1{\epsilon^2p}$ samples.`,
    },
  ],
};
