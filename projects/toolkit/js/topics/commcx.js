import { fmtTex as N } from "../format.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const pop = (x) => { let c = 0; while (x) { c += x & 1; x >>= 1; } return c; };

const FUNCS = {
  eq: { name: "equality", f: (x, y) => +(x === y) },
  gt: { name: "greater than", f: (x, y) => +(x > y) },
  disj: { name: "disjointness", f: (x, y) => +((x & y) === 0) },
  ip: { name: "inner product mod 2", f: (x, y) => pop(x & y) & 1 },
};

// rank over the reals, by Gaussian elimination
function rank(M) {
  const A = M.map((r) => r.slice()), n = A.length, m = A[0].length;
  let rk = 0;
  for (let c = 0; c < m && rk < n; c++) {
    let piv = -1, best = 1e-9;
    for (let r = rk; r < n; r++) if (Math.abs(A[r][c]) > best) { best = Math.abs(A[r][c]); piv = r; }
    if (piv < 0) continue;
    [A[rk], A[piv]] = [A[piv], A[rk]];
    for (let r = 0; r < n; r++) if (r !== rk) { const f = A[r][c] / A[rk][c]; if (f) for (let k = c; k < m; k++) A[r][k] -= f * A[rk][k]; }
    rk++;
  }
  return rk;
}
// largest monochromatic rectangle (area) with value v, over row subsets
function biggestRect(M, v) {
  const n = M.length, m = M[0].length;
  let best = 0;
  for (let S = 1; S < 1 << n; S++) {
    let cols = 0;
    for (let c = 0; c < m; c++) { let ok = true; for (let r = 0; r < n && ok; r++) if (S >> r & 1 && M[r][c] !== v) ok = false; if (ok) cols++; }
    best = Math.max(best, pop(S) * cols);
  }
  return best;
}

export default {
  id: "commcx",
  name: "Communication complexity",
  short: "Communication",
  area: "lower",
  blurb: "Two parties, split inputs, and the bits they must exchange. Rectangles, fooling sets and the rank bound, randomized equality, disjointness and inner product, and how these give lower bounds for streaming and data structures.",
  seeAlso: ["query", "polys", "sketching", "finegrained"],
  learn: {
    intro: T`Alice holds $x \in \{0,1\}^n$, Bob holds $y \in \{0,1\}^n$, and they want $f(x, y)$. **Communication complexity** counts the bits they must exchange, with unlimited computation on each side. $D(f)$ is the deterministic cost, and $R(f)$ the cost when they may use shared random bits and err with probability $\tfrac13$. The trivial protocol sends $x$ for $n + 1$ bits, so the question is when they can do better.

    The key structure is the **communication matrix** $M_f$, with rows indexed by $x$ and columns by $y$. Every protocol, after any sequence of messages, has narrowed the inputs to a **combinatorial rectangle** $A\times B$, so a $c$-bit protocol partitions $M_f$ into at most $2^c$ rectangles on which $f$ is constant. Lower bounds come from showing that no large rectangle is monochromatic. **Fooling sets** find many inputs that can't share a rectangle, the **rank bound** gives $D(f) \ge \log_2\operatorname{rank}M_f$, and **discrepancy** handles randomized protocols.

    Randomness can help a great deal. **Equality** needs $n + 1$ bits deterministically but only $O(1)$ with shared randomness, by comparing a few random parities. Other functions stay hard. **Disjointness**, whether two sets intersect, needs $\Omega(n)$ bits even with randomness, and **inner product** mod $2$ needs $\Omega(n)$ too. Because a streaming algorithm or a data structure can be turned into a protocol, these are the source of most lower bounds for them.`,
    facts: [
      { name: "Rectangles", tex: T`$$c\text{-bit protocol} \implies M_f \text{ is partitioned into at most } 2^c \text{ monochromatic rectangles}$$`, when: T`A rectangle is a set $A\times B$, and the inputs consistent with any transcript form one. So $D(f) \ge \log_2$ of the fewest monochromatic rectangles that partition $M_f$.` },
      { name: "Fooling sets", tex: T`$$f(x_i, y_i) = z, \ \ f(x_i, y_j) \ne z \text{ or } f(x_j, y_i) \ne z \text{ for } i \ne j \implies D(f) \ge \log_2|S|$$`, when: T`Here $S = \{(x_i, y_i)\}$ is the fooling set, and no two of its pairs can lie in one monochromatic rectangle. For equality the diagonal $\{(x, x)\}$ is a fooling set of size $2^n$.` },
      { name: "The rank bound", tex: T`$$D(f) \ge \log_2\operatorname{rank}(M_f)$$`, when: T`Each monochromatic $1$-rectangle has rank one. The log-rank conjecture says $D(f) \le \polylog(\operatorname{rank}M_f)$, some fixed power of $\log\operatorname{rank}M_f$, and the best known bound is $O(\sqrt{\operatorname{rank}})$ (Lovett).` },
      { name: "Randomized equality", tex: T`$$R^{\text{pub}}(\mathrm{EQ}) = O(1), \qquad R^{\text{priv}}(\mathrm{EQ}) = \Theta(\log n), \qquad D(\mathrm{EQ}) = n + 1$$`, when: T`The labels pub and priv mean shared and private random bits. With shared randomness, compare $k$ random parities for error $2^{-k}$. Newman's theorem says private coins cost at most $O(\log n)$ extra bits.` },
      { name: "Hard functions", tex: T`$$R(\mathrm{DISJ}_n) = \Theta(n), \qquad R(\mathrm{IP}_n) = \Theta(n)$$`, when: T`Disjointness is by Kalyanasundaram and Schnitger, and Razborov. Inner product mod $2$ follows from Lindsey's lemma, which says the Hadamard matrix has no large biased rectangle.` },
      { name: "Streaming lower bounds", tex: T`$$p\text{-pass, } s\text{-bit streaming algorithm} \implies \text{protocol with } (2p - 1)s \text{ bits}$$`, when: T`Alice runs the algorithm on her half of the stream and sends the memory to Bob, back and forth once per pass. So exact distinct counting or detecting a repeated element needs $\Omega(n/p)$ memory, by disjointness.` },
    ],
    sections: [
      {
        title: "Worked example, equality three ways",
        body: T`Alice and Bob hold $n$-bit strings and want to know whether they are equal.
        <ul>
          <li><b>Deterministically.</b> The pairs $(x, x)$ form a fooling set of size $2^n$, since any rectangle containing $(x, x)$ and $(y, y)$ also contains $(x, y)$, where the answer is "unequal". So any protocol needs $2^n$ rectangles just for the "equal" answers, and $D(\mathrm{EQ}) \ge n$. The rank bound agrees, since $M_{\mathrm{EQ}}$ is the identity, with rank $2^n$.</li>
          <li><b>With shared randomness.</b> Use shared random strings $r_1, \dots, r_k$, and have Alice send $\langle x, r_i\rangle \bmod 2$ for each $i$. If $x \ne y$, each parity differs with probability $\tfrac12$, so $k$ bits give error $2^{-k}$.</li>
          <li><b>With private randomness.</b> Alice picks a random prime $p$ below $n^2$ and sends $p$ and $x \bmod p$, about $4\log_2 n$ bits. If $x \ne y$, then $x - y$ has fewer than $n$ prime factors, so a random prime among the $\Omega(n^2/\log n)$ available rarely divides it.</li>
        </ul>`,
      },
      {
        title: "Why inner product is hard, Lindsey's lemma",
        body: T`Write the inner product function as the $\pm1$ matrix $H_{xy} = (-1)^{x\cdot y}$, a Hadamard matrix with $HH^\top = 2^nI$, so every singular value is $2^{n/2}$. For any rectangle $A\times B$,
        $$\begin{aligned}\Big|\sum_{x\in A,\,y\in B}H_{xy}\Big| &= \big|\one_A^\top H\one_B\big|\\ &\le \|\one_A\|\,\|H\|\,\|\one_B\|\\ &= \sqrt{|A||B|\,2^n}.\end{aligned}$$
        A monochromatic rectangle has $|\sum H_{xy}| = |A||B|$, so $|A||B| \le 2^n$, a $2^{-n}$ fraction of the matrix. Covering the $2^{2n}$ entries then takes at least $2^n$ rectangles, so $D(\mathrm{IP}) \ge n$. The same bound on how far any rectangle is from balanced, the discrepancy, also defeats randomized protocols.`,
      },
      {
        title: "From protocols to streaming",
        body: T`Suppose a one-pass streaming algorithm uses $s$ bits of memory to decide whether a stream of numbers from $[n] = \{1, \dots, n\}$ contains a repeat. Alice, holding a set $X$, runs the algorithm on the elements of $X$ and sends the memory contents, $s$ bits, to Bob. Bob continues the run on the elements of his set $Y$ and reads off whether some element appeared twice, which happens exactly when $X$ and $Y$ intersect. So $s \ge R(\mathrm{DISJ}_n) = \Omega(n)$. With $p$ passes the memory goes back and forth $2p - 1$ times, so $s = \Omega(n/p)$. The same reduction from disjointness shows that computing the maximum frequency $F_\infty$, or the number of distinct elements exactly, needs linear memory.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Public and private coins differ.</b> Equality costs $O(1)$ with shared randomness and $\Theta(\log n)$ without. Newman's theorem bounds the gap by $O(\log n)$.</li>
          <li><b>The rank is over the reals.</b> Over $\F_2$ the inner-product matrix has rank only $n$, which gives a useless bound. The real rank is $2^n$.</li>
          <li><b>Fooling sets bound deterministic protocols.</b> Equality has a fooling set of size $2^n$ and a randomized protocol with $O(1)$ bits.</li>
          <li><b>Communication ignores computation.</b> Lower bounds hold even for parties with unlimited power, which is what makes them unconditional.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Communication matrices",
      caption: T`The $16\times16$ matrix of a function on $4$-bit inputs, rows for Alice's $x$ and columns for Bob's $y$, with $1$ entries coloured. The rank bound and the largest monochromatic rectangles show why some functions are hard. Equality is the identity, of full rank. Greater-than is triangular, also of nearly full rank. Inner product is a Hadamard pattern with no large rectangle of either colour.`,
      mount(el) {
        let key = "ip";
        controls(el, [{ id: "f", type: "select", label: "function", options: Object.entries(FUNCS).map(([k, v]) => [k, v.name]), value: key }], (v) => { key = v.f; draw(); });
        const host = div(el, "");
        const st = stats(el, [{ id: "rk", label: "Rank (over the reals)" }, { id: "bound", label: "So D(f) is at least" }, { id: "r1", label: "Largest 1-rectangle" }, { id: "r0", label: "Largest 0-rectangle" }]);
        function draw() {
          const n = 4, Nn = 16, f = FUNCS[key].f, M = Array.from({ length: Nn }, (_, x) => Array.from({ length: Nn }, (_, y) => f(x, y)));
          const cell = 17, W = cell * Nn + 4;
          let h = "";
          for (let x = 0; x < Nn; x++) for (let y = 0; y < Nn; y++) h += `<rect x="${2 + y * cell}" y="${2 + x * cell}" width="${cell - 2}" height="${cell - 2}" rx="2" style="fill:${M[x][y] ? "var(--s1)" : "var(--track)"}"/>`;
          host.innerHTML = `<svg class="pic" viewBox="0 0 ${W} ${W}" style="max-width:300px;margin:0 auto;display:block">${h}</svg>`;
          const rk = rank(M);
          st.update({ rk: String(rk), bound: `${N(Math.log2(rk), 3)} bits`, r1: String(biggestRect(M, 1)), r0: String(biggestRect(M, 0)) });
          void n;
        }
        draw();
      },
    },
    thumbs: [
      T`To prove a deterministic lower bound, find a fooling set or compute the rank. Both count how many rectangles any protocol must use.`,
      T`To prove a randomized lower bound, show every large rectangle is nearly balanced under some distribution. That's discrepancy, or for disjointness, information complexity.`,
      T`For a streaming or data-structure lower bound, split the input between Alice and Bob and let the memory or the cell probes be the messages.`,
      T`When equality is the bottleneck, use hashing or fingerprints, which make it cheap.`,
    ],
    uses: [
      T`<b>Streaming.</b> Lower bounds for frequency moments, distinct elements and graph problems come from disjointness and its variants.`,
      T`<b>Circuit depth.</b> Karchmer–Wigderson games show that the depth of a circuit for $f$ equals the communication complexity of a related search problem.`,
      T`<b>Extended formulations.</b> The size of an LP describing a polytope is bounded below by the nonnegative rank of a slack matrix, which is how Fiorini et al. showed the travelling salesman polytope needs exponential size.`,
      T`<b>Data structures.</b> Cell-probe lower bounds simulate a query as a conversation between the querier and the memory.`,
    ],
    refs: [
      { title: "Communication Complexity", by: "Eyal Kushilevitz and Noam Nisan", year: 1997, note: T`The classic text on rectangles, fooling sets, rank and randomized protocols.` },
      { title: "Communication Complexity and Applications", by: "Anup Rao and Amir Yehudayoff", year: 2020, note: T`A modern textbook with full proofs for disjointness and the applications to streaming and data structures.` },
      { title: "Communication Complexity (for Algorithm Designers)", by: "Tim Roughgarden", year: 2015, url: "https://arxiv.org/abs/1509.06257", note: T`Lecture notes focused on using communication lower bounds for streaming and other algorithms.` },
    ],
  },

  problems: [
    {
      id: "eqdet",
      title: "Equality, deterministically",
      level: 1,
      gen: (r) => ({ n: r.pick([32, 64, 128]) }),
      prompt: (p) => T`Alice and Bob hold $${p.n}$-bit strings $x$ and $y$ and want to know whether $x = y$. The pairs $(x, x)$ form a fooling set. What lower bound on the number of bits does it give for deterministic protocols?`,
      answer: { type: "number", int: true, slack: 1, value: (p) => p.n, traps: [{ value: (p) => Math.log2(p.n), say: T`There are $2^n$ pairs in the fooling set, and the bound is the log of that.` }] },
      hints: [T`No monochromatic rectangle contains two pairs $(x, x)$ and $(y, y)$ with $x \ne y$, since it would also contain $(x, y)$.`, (p) => T`So a protocol needs at least $2^{${p.n}}$ rectangles, and a $c$-bit protocol has at most $2^c$.`],
      solution: (p) => T`$c \ge \log_2 2^{${p.n}} = ${p.n}$. Sending $x$ and getting a one-bit answer back costs $${p.n + 1}$, so deterministic equality is as hard as it could be, $n + 1$ bits once the final answer bit is counted.`,
      takeaway: T`Equality needs $n$ bits deterministically, by a fooling set of size $2^n$.`,
    },

    {
      id: "eqrand",
      title: "Equality with shared randomness",
      level: 2,
      gen: (r) => ({ e: r.pick([6, 9, 12]) }),
      prompt: (p) => T`Alice and Bob hold $n$-bit strings $x$ and $y$ and share random strings $r_1, r_2, \dots \in \{0,1\}^n$. To test whether $x = y$, Alice sends the parities $\langle x, r_i\rangle \bmod 2$ for $i = 1, \dots, k$. Bob says "equal" if they all match his own. How many bits make the error at most $10^{-${p.e}}$, however long $x$ is?`,
      answer: { type: "number", int: true, value: (p) => Math.ceil(p.e * Math.log2(10)), traps: [{ value: (p) => p.e, say: (p) => T`Each parity halves the error, so you need $2^{-k} \le 10^{-${p.e}}$, not $10^{-k}$.` }] },
      hints: [T`If $x \ne y$, then $\langle x, r\rangle \ne \langle y, r\rangle$ exactly when $\langle x \oplus y, r\rangle = 1$, which has probability $\tfrac12$.`, (p) => T`You need $2^{-k} \le 10^{-${p.e}}$, and $\log_2 10 \approx 3.32$.`],
      solution: (p) => T`$k \ge ${p.e}\log_2 10 \approx ${N(p.e * Math.log2(10), 3)}$, so $k = ${Math.ceil(p.e * Math.log2(10))}$ bits, independent of $n$. Equal strings always agree, so the error is one-sided. This exponential gap between $D(\mathrm{EQ}) = n + 1$ and $R(\mathrm{EQ}) = O(1)$ is the largest possible.`,
      takeaway: "With shared randomness, equality costs $O(1)$ bits for constant error.",
      followups: [
        {
          id: "eqrand-private",
          title: "Without shared randomness",
          teaser: "Private coins cost a log.",
          level: 2,
          prompt: () => T`Without shared randomness, Alice picks a uniformly random prime $p$ below $n^2$ and sends $p$ and $x \bmod p$, reading $x$ as an $n$-bit number. Bob compares it with $y \bmod p$. For $n = 10^6$ and $x \ne y$, at most about what is the chance that Bob is fooled?`,
          answer: { type: "number", approx: true, tol: 0.1, value: () => Math.log(1e12) / 1e6, traps: [{ value: () => 1e-12, say: T`That's the chance of hitting one particular number below $n^2$. Here $p$ only has to be one of the prime factors of $x - y$.` }] },
          hints: [
            T`Bob is fooled exactly when $p$ divides $x - y$, a nonzero number below $2^n$. How many different primes can divide it?`,
            T`Fewer than $n$, since each is at least $2$. By the prime number theorem there are about $n^2/\ln(n^2)$ primes below $n^2$.`,
          ],
          solution: () => T`$x - y$ is nonzero and below $2^{10^6}$, so it has fewer than $10^6$ distinct prime factors. There are about $10^{12}/\ln 10^{12} \approx 3.6\times10^{10}$ primes below $n^2$, so a random one divides $x - y$ with probability at most about $\frac{10^6}{3.6\times10^{10}} \approx ${N(Math.log(1e12) / 1e6, 2)}$. Alice sends two numbers below $10^{12}$, about $80$ bits. Newman's theorem says $O(\log n)$ extra bits always suffice to replace shared randomness with private.`,
          takeaway: T`Private-coin equality costs $\Theta(\log n)$ bits.`,
        },
      ],
    },

    {
      id: "gtrank",
      title: "The rank of greater-than",
      level: 2,
      gen: (r) => ({ n: r.pick([3, 8, 16]) }),
      prompt: (p) => T`Alice and Bob hold $${p.n}$-bit numbers $x, y$ and want to know whether $x > y$. What is the rank over the reals of the $2^{${p.n}}\times2^{${p.n}}$ matrix $M_{xy} = [x > y]$?`,
      answer: { type: "number", int: true, value: (p) => 2 ** p.n - 1, traps: [{ value: (p) => 2 ** p.n, say: T`The row for $x = 0$ is all zeros.` }] },
      hints: [T`Order rows and columns by value. The matrix is strictly lower triangular, with every entry below the diagonal equal to $1$.`, T`Rows $x = 1, 2, \dots$ each have one more $1$ than the previous row.`],
      solution: (p) => T`Rows $1$ through $2^{${p.n}} - 1$ are $1$s up to position $x - 1$, a staircase of independent rows, and row $0$ is zero, so the rank is $2^{${p.n}} - 1$ and $D(\mathrm{GT}) \ge \log_2(2^n - 1) \approx n$. With randomness, binary search for the first bit where $x$ and $y$ differ, comparing prefixes by hashing, costs only $O(\log n)$ bits, or $O(\log n\log\log n)$ for very small error.`,
      takeaway: T`Greater-than has nearly full rank, so it needs about $n$ bits deterministically, and $O(\log n)$ with randomness.`,
      check: (p) => p.n > 8 ? { value: 2 ** p.n - 1, tol: 1e-9 } : { value: rank(Array.from({ length: 2 ** p.n }, (_, x) => Array.from({ length: 2 ** p.n }, (_, y) => +(x > y)))), tol: 1e-9 },
    },

    {
      id: "iprect",
      title: "No big rectangles in inner product",
      level: 2,
      prompt: () => T`For inner product mod $2$ on $n = 20$ bits, Lindsey's lemma says every rectangle $A\times B$ has $\big|\sum_{x\in A, y\in B}(-1)^{x\cdot y}\big| \le \sqrt{|A||B|\,2^{n}}$. What lower bound on deterministic communication does it give?`,
      answer: { type: "number", int: true, slack: 1, value: () => 20, traps: [{ value: () => 10, say: T`A monochromatic rectangle has area at most $2^{20}$, but there are $2^{40}$ entries to cover.` }, { value: () => 40, say: T`Each monochromatic rectangle can have area up to $2^{20}$, not $1$.` }] },
      hints: [T`In a monochromatic rectangle every term is $+1$ or every term is $-1$, so the sum is $\pm|A||B|$.`, T`So $|A||B| \le 2^{20}$, while the matrix has $2^{40}$ entries.`],
      solution: () => T`A monochromatic rectangle has $|A||B| \le \sqrt{|A||B|\,2^{20}}$, so area at most $2^{20}$. Covering $2^{40}$ entries needs at least $2^{20}$ rectangles, so $D(\mathrm{IP}) \ge 20 = n$. Since every rectangle, monochromatic or not, is within $\sqrt{|A||B|2^n}$ of balanced, the same argument gives $R(\mathrm{IP}) = \Omega(n)$, which is the discrepancy method.`,
      takeaway: T`Inner product has no large nearly-monochromatic rectangles, so it needs $\Omega(n)$ bits even with randomness.`,
    },

    {
      id: "streaming",
      title: "Memory for a repeated element",
      level: 2,
      prompt: () => T`A streaming algorithm makes $p$ passes over a stream of numbers from $\{1, \dots, n\}$ and decides whether any number appears twice. Disjointness needs $\Omega(n)$ bits of randomized communication. What does that say about the algorithm's memory $s$?`,
      answer: {
        type: "choice",
        options: () => [T`$s = \Omega(n/p)$`, T`$s = \Omega(n)$, whatever $p$ is`, T`$s = \Omega(\log n)$`, T`$s = \Omega(n/2^p)$`],
        correct: () => 0,
        why: [null, T`More passes let the memory cross between Alice and Bob more often, so the bound weakens with $p$.`, T`Disjointness gives much more than a log.`, T`Each pass costs only a constant number of memory transfers, so the loss is linear in $p$.`],
      },
      hints: [T`Alice's set goes first in the stream and Bob's second. A repeat exists exactly when the sets intersect.`, T`Each pass, Alice hands the memory to Bob in the middle, and Bob hands it back at the end for the next pass.`],
      solution: () => T`Alice simulates the algorithm on her half and sends the memory, $s$ bits, to Bob, who continues. Each pass costs one transfer each way, except the last needs only one, so $p$ passes give a protocol with $(2p - 1)s$ bits. Disjointness then forces $(2p - 1)s = \Omega(n)$, so $s = \Omega(n/p)$. Sorting-based algorithms show this is tight up to log factors.`,
      takeaway: T`A $p$-pass streaming algorithm with $s$ bits of memory gives a protocol with $(2p - 1)s$ bits, so disjointness forces $s = \Omega(n/p)$.`,
    },
    {
      id: "disjrank",
      title: "The rank of disjointness",
      level: 3,
      gen: (r) => ({ n: r.pick([6, 10]) }),
      prompt: (p) => T`The disjointness matrix for $${p.n}$-bit inputs has $M_{xy} = 1$ when $x$ and $y$ have no position where both are $1$, and $0$ otherwise. What is its rank over the reals?`,
      answer: { type: "number", int: true, value: (p) => 2 ** p.n, traps: [{ value: (p) => p.n + 1, say: "The matrix has a product structure, one factor per coordinate." }] },
      hints: [T`Disjointness is an AND over coordinates of "not both $1$". For one coordinate the matrix is $D = \begin{pmatrix}1 & 1\\ 1 & 0\end{pmatrix}$.`, T`So $M = D^{\otimes n}$, and the rank of a tensor product is the product of the ranks.`],
      solution: (p) => T`$D$ has rank $2$, so $M = D^{\otimes ${p.n}}$ has rank $2^{${p.n}}$, full rank, and the rank bound gives $D(\mathrm{DISJ}_n) \ge n$. The same structure shows the fooling set $\{(x, \bar x)\}$ works. The randomized lower bound $\Omega(n)$ is much harder and needs information complexity or Razborov's corruption bound.`,
      takeaway: "Disjointness is a tensor power of a 2×2 matrix of rank 2, so it has full rank.",
      check: (p) => {
        if (p.n > 6) return { value: 2 ** p.n, tol: 1e-9 };
        const n = 2 ** p.n, A = Array.from({ length: n }, (_, x) => Array.from({ length: n }, (_, y) => +((x & y) === 0)));
        let rk = 0;
        for (let c = 0; c < n && rk < n; c++) {
          let piv = -1;
          for (let r2 = rk; r2 < n; r2++) if (Math.abs(A[r2][c]) > 1e-9) { piv = r2; break; }
          if (piv < 0) continue;
          [A[rk], A[piv]] = [A[piv], A[rk]];
          for (let r2 = 0; r2 < n; r2++) if (r2 !== rk && A[r2][c]) { const f = A[r2][c] / A[rk][c]; for (let k = c; k < n; k++) A[r2][k] -= f * A[rk][k]; }
          rk++;
        }
        return { value: rk, tol: 1e-9 };
      },
    },

    {
      id: "neq",
      title: "Certifying that two strings differ",
      level: 3,
      prompt: () => T`The nondeterministic complexity of $f$ is $\log_2$ of the fewest rectangles, each containing only $1$s of $M_f$, that together cover every $1$ of $M_f$. For non-equality on $64$-bit strings, $f(x, y) = 1$ when $x \ne y$, what is it, rounded up to a whole number of bits?`,
      answer: { type: "number", int: true, value: () => 7, traps: [{ value: () => 64, say: "That's equality. A certificate that two strings differ can be much shorter than one that they agree." }, { value: () => 6, say: T`$64$ rectangles aren't enough. The sets of rectangles that contain each $x$ must form an antichain.` }] },
      hints: [
        T`A certificate can name a position $i$ where the strings differ, and the bit $x_i$. That gives the $128$ rectangles $\{x : x_i = b\}\times\{y : y_i \ne b\}$.`,
        T`For the lower bound, let $S(x)$ be the set of rectangles whose row set contains $x$. Covering $(x, y)$ but never $(x, x)$ forces $S(x) \not\subseteq S(y)$ for $x \ne y$, so the $S(x)$ form an antichain of $2^{64}$ sets, and Sperner's theorem needs $\binom{k}{k/2} \ge 2^{64}$.`,
      ],
      solution: () => T`The position-and-bit cover uses $128 = 2^7$ rectangles. Sperner's theorem says at least $68$ are needed, since $\binom{66}{33} < 2^{64} \le \binom{68}{34}$, and $68$ is achievable by giving each string its own half-size subset of $[68]$. Either way the answer rounds up to $7$ bits, against $64$ for certifying equality. So nondeterministic communication can be exponentially smaller for a function than for its complement, and $D(f) = O(N^0(f)\,N^1(f))$ shows the two sides together pin down deterministic complexity.`,
      takeaway: T`Inequality has short certificates, of about $\log n$ bits. Equality doesn't, and needs about $n$.`,
      check: () => {
        const lc = (k) => { let s = 0; for (let i = 1; i <= k; i++) s += Math.log2(i); return s; };
        let k = 1;
        while (lc(k) - lc(Math.floor(k / 2)) - lc(k - Math.floor(k / 2)) < 64) k++;
        return { value: Math.ceil(Math.log2(k)), tol: 1e-9 };
      },
    },
  ],
};
