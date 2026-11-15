import { fmtTex as N } from "../format.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const pop = (x) => { let c = 0; while (x) { c += x & 1; x >>= 1; } return c; };

// Boolean functions on 6 bits, as truth tables
const FUNCS = {
  or: { name: "OR", f: (x) => +(x !== 0) },
  and: { name: "AND", f: (x) => +(x === 63) },
  parity: { name: "parity", f: (x) => pop(x) & 1 },
  thr: { name: "at least 3 ones", f: (x) => +(pop(x) >= 3) },
  addr: { name: "address (2 + 4 bits)", f: (x) => (x >> (2 + (x & 3))) & 1 },
  andor: { name: "AND of two ORs of 3", f: (x) => +((x & 7) !== 0 && (x >> 3) !== 0) },
  orand: { name: "OR of two ANDs of 3", f: (x) => +((x & 7) === 7 || (x >> 3) === 7) },
};

// Exact complexity measures of f : {0,1}^n -> {0,1} by brute force (n up to about 8).
export function measures(f, n) {
  const N2 = 1 << n, tt = Array.from({ length: N2 }, (_, x) => f(x));
  let s = 0, sx = 0;
  for (let x = 0; x < N2; x++) { let c = 0; for (let i = 0; i < n; i++) if (tt[x] !== tt[x ^ (1 << i)]) c++; if (c > s) { s = c; sx = x; } }
  // certificate complexity
  const masks = Array.from({ length: N2 }, (_, m) => m).sort((a, b) => pop(a) - pop(b));
  let C = 0;
  for (let x = 0; x < N2; x++) {
    for (const S of masks) {
      let ok = true;
      for (let y = 0; y < N2 && ok; y++) if ((y & S) === (x & S) && tt[y] !== tt[x]) ok = false;
      if (ok) { C = Math.max(C, pop(S)); break; }
    }
  }
  // block sensitivity: most disjoint minimal sensitive blocks
  let bs = 0;
  for (let x = 0; x < N2; x++) {
    const blocks = [];
    for (const B of masks) if (B && tt[x ^ B] !== tt[x] && !blocks.some((A) => (A & B) === A)) blocks.push(B);
    const best = (i, used) => { if (i === blocks.length) return 0; let b = best(i + 1, used); if (!(blocks[i] & used)) b = Math.max(b, 1 + best(i + 1, used | blocks[i])); return b; };
    bs = Math.max(bs, best(0, 0));
  }
  // decision tree depth over subcubes (fixed-variable mask, values)
  const memo = new Map();
  const D = (mask, vals) => {
    const key = mask * N2 + vals;
    if (memo.has(key)) return memo.get(key);
    let first = -1, constant = true;
    for (let y = 0; y < N2 && constant; y++) if ((y & mask) === vals) { if (first < 0) first = tt[y]; else if (tt[y] !== first) constant = false; }
    let d = 0;
    if (!constant) {
      d = Infinity;
      for (let i = 0; i < n; i++) if (!(mask & (1 << i))) d = Math.min(d, 1 + Math.max(D(mask | (1 << i), vals), D(mask | (1 << i), vals | (1 << i))));
    }
    memo.set(key, d);
    return d;
  };
  // degree, from the Möbius transform
  const a = tt.slice();
  for (let i = 0; i < n; i++) for (let x = 0; x < N2; x++) if (x & (1 << i)) a[x] -= a[x ^ (1 << i)];
  let deg = 0;
  for (let x = 0; x < N2; x++) if (a[x] !== 0) deg = Math.max(deg, pop(x));
  return { s, bs, C, D: D(0, 0), deg, sx, tt };
}

export default {
  id: "query",
  name: "Query complexity & decision trees",
  short: "Query complexity",
  area: "lower",
  blurb: "Decision trees and the measures that bound them, sensitivity, block sensitivity, certificates and polynomial degree, with Huang's sensitivity theorem, the polynomial method and evasive graph properties.",
  seeAlso: ["qalgorithms", "commcx", "hyper"],
  learn: {
    intro: T`In the **query model** an algorithm learns its input $x \in \{0,1\}^n$ only by asking for bits, and the cost is the number of questions. A deterministic algorithm is a **decision tree**, and $D(f)$ is the depth of the best one for $f$. $R(f)$ and $Q(f)$ are the costs for randomized and quantum algorithms that may err with probability $\tfrac13$. For example, a deterministic algorithm for the OR of $n$ bits can't stop early on the all-zero input, since any unread bit could be a $1$, so $D(\mathrm{OR}_n) = n$. Query complexity is where lower bounds are actually provable, and it is the model behind Grover's and Simon's algorithms.

    The lower bounds come from simpler measures. The **sensitivity** $s(f)$ is the most bits of a single input whose flip changes $f$. The all-zero input is sensitive to every bit of OR, so $s(\mathrm{OR}_n) = n$. **Block sensitivity** $bs(f)$ is the most disjoint blocks of bits of one input such that flipping any one block changes $f$. **Certificate complexity** $C(f)$ is the most bits you need to see to be sure of the answer, over all inputs. For OR, a single $1$ certifies a $1$-input, but the all-zero input needs all $n$ bits, so $C(\mathrm{OR}_n) = n$. Finally $\deg(f)$ is the degree of the unique multilinear polynomial that equals $f$ on $\{0,1\}^n$. The AND of two bits is $x_1x_2$, of degree $2$. They satisfy
    $$s(f) \le bs(f) \le C(f) \le D(f) \le n,$$
    and every one of them, along with $R$ and $Q$, is polynomially related to the others. The last link, $\deg(f) \le s(f)^2$, was the sensitivity conjecture for almost thirty years until Huang proved it in 2019 with a short spectral argument.

    Two lower-bound methods carry over to quantum algorithms. The **polynomial method** uses the fact that after $T$ queries the acceptance probability is a polynomial of degree at most $2T$, and the **adversary method** tracks how much a query can tell apart inputs with different answers. Both give $\Omega(\sqrt n)$ for search, matching Grover.`,
    facts: [
      { name: "The chain of measures", tex: T`$$s(f) \le bs(f) \le C(f) \le D(f) \le n, \qquad \deg(f) \le D(f)$$`, when: T`A decision tree's path is a certificate, and a certificate must touch every sensitive block. All of these are within polynomial factors of each other.` },
      { name: "Polynomial relations", tex: T`$$D(f) \le C(f)\,bs(f) \le bs(f)^3, \qquad bs(f) \le 2\deg(f)^2, \qquad \deg(f) \le s(f)^2$$`, when: T`The last is Huang's sensitivity theorem. Together they give $bs(f) \le 2s(f)^4$, so sensitivity is polynomially related to everything else.` },
      { name: "Randomized and quantum", tex: T`$$D(f) = O\big(R(f)^3\big), \qquad D(f) = O\big(Q(f)^6\big), \qquad Q(f) \ge \tfrac12\widetilde{\deg}(f)$$`, when: T`For total functions, randomness and quantumness help only polynomially. $\widetilde{\deg}$ is the approximate degree, the least degree of a polynomial within $\tfrac13$ of $f$ everywhere. Exponential quantum speedups need a promise on the input, as in Simon's problem.` },
      { name: "Search", tex: T`$$D(\mathrm{OR}_n) = n, \qquad R(\mathrm{OR}_n) = \Theta(n), \qquad Q(\mathrm{OR}_n) = \Theta(\sqrt n), \qquad \widetilde{\deg}(\mathrm{OR}_n) = \Theta(\sqrt n)$$`, when: T`Grover's algorithm gives the upper bound, and the polynomial and adversary methods give matching lower bounds.` },
      { name: "Evasive graph properties", tex: T`$$\text{every nontrivial monotone graph property needs } \Omega(n^2) \text{ edge queries}$$`, when: T`A monotone graph property is one that adding edges can't destroy, like being connected. Rivest and Vuillemin proved the bound. Kahn, Saks and Sturtevant showed all $\binom n2$ are needed when $n$ is a prime power, and Karp's conjecture says always. Connectivity and planarity are known to be evasive.` },
    ],
    sections: [
      {
        title: "Worked example, an AND of ORs",
        body: T`Take $k$ blocks of $k$ bits and let $f$ be the AND of the ORs of the blocks, with $n = k^2$.
        <ul>
          <li><b>Certificates.</b> A $1$-input is certified by one $1$ in each block, $k$ bits. A $0$-input is certified by one all-zero block, also $k$ bits. So $C(f) = k = \sqrt n$.</li>
          <li><b>Decision trees.</b> An adversary answers $0$ in a block until its last unread bit, then answers $1$. No block's OR is known until it has been read completely, so $D(f) = k^2 = n$.</li>
          <li><b>Sensitivity.</b> On an input with exactly one $1$ per block, flipping any of those $k$ ones changes $f$, and no input does better, so $s(f) = bs(f) = k$.</li>
        </ul>
        So $D(f) = C(f)^2$, showing the bound $D \le C\cdot bs$ is tight. Quantumly, $Q(f) = \Theta(\sqrt n)$ by nesting Grover searches.`,
      },
      {
        title: "Huang's proof of the sensitivity theorem",
        body: T`Gotsman and Linial reduced the conjecture to a statement about the hypercube. It is enough to show that any set $S$ of $2^{n-1} + 1$ vertices of the $n$-cube induces a subgraph with a vertex of degree at least $\sqrt n$.

        Huang signed the cube's edges to get a symmetric matrix $A_n$ with $A_n^2 = nI$, so its eigenvalues are $\pm\sqrt n$, each with multiplicity $2^{n-1}$. Restrict $A_n$ to the rows and columns in $S$. By Cauchy interlacing, the restricted matrix has largest eigenvalue at least the $(2^{n-1}+1)$-th largest eigenvalue of $A_n$, which is $\sqrt n$. And the largest eigenvalue of a matrix with entries in $\{0, \pm1\}$ is at most its largest row's number of nonzeros, the maximum degree in $S$. So some vertex of $S$ has at least $\sqrt n$ neighbours in $S$, and that gives $\deg(f) \le s(f)^2$.`,
      },
      {
        title: "The polynomial method",
        body: T`After $T$ queries, every amplitude of a quantum algorithm is a polynomial of degree at most $T$ in the input bits, so the acceptance probability is a polynomial of degree at most $2T$. If the algorithm computes $f$ with error $\tfrac13$, that polynomial approximates $f$, so $Q(f) \ge \tfrac12\widetilde{\deg}(f)$.

        For $\mathrm{OR}_n$, average the polynomial over permutations of the bits. That gives a one-variable polynomial $q(k)$ of the same degree, where $k = |x|$, with $q(0) \le \tfrac13$ and $q(k) \ge \tfrac23$ for $k \ge 1$. A polynomial that jumps by $\tfrac13$ between $0$ and $1$ while staying bounded on $[0, n]$ has a large derivative, and Markov's inequality for polynomials, $|q'| \le \frac{d^2}{n}\max|q|$ on $[0, n]$, forces $d = \Omega(\sqrt n)$.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Promises change everything.</b> For total functions quantum gives at most a polynomial speedup. Exponential ones, like Simon's, need inputs promised to have special structure.</li>
          <li><b>Certificates for 0 and 1 differ.</b> $C(f)$ is the larger of the two. For OR, a $1$ is certified by one bit, a $0$ needs all $n$.</li>
          <li><b>Degree is over the reals.</b> Over $\F_2$, parity has degree $1$. Over the reals it has degree $n$, and that is the degree that bounds decision trees.</li>
          <li><b>Randomized lower bounds need a distribution.</b> By Yao's principle, a randomized lower bound is a hard input distribution against which every deterministic tree fails.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Measuring small functions",
      caption: T`Each cell is one of the $64$ inputs on $6$ bits, coloured by $f(x)$. Rows are the top three bits and columns the bottom three. The ringed cell is an input with the most sensitive bits. The measures underneath are computed exactly by brute force, including the best decision tree. Compare the address function, where $D$ is $3$ out of $6$, with parity, where everything is $6$, and with the AND of ORs, where $D$ exceeds $C$.`,
      mount(el) {
        let key = "andor";
        controls(el, [{ id: "f", type: "select", label: "function", options: Object.entries(FUNCS).map(([k, v]) => [k, v.name]), value: key }], (v) => { key = v.f; draw(); });
        const host = div(el, "");
        const st = stats(el, [{ id: "s", label: "s(f)" }, { id: "bs", label: "bs(f)" }, { id: "C", label: "C(f)" }, { id: "D", label: "D(f)" }, { id: "deg", label: "deg(f)" }]);
        function draw() {
          const m = measures(FUNCS[key].f, 6), W = 264, cell = 30, off = 12;
          let h = "";
          for (let x = 0; x < 64; x++) {
            const r = x >> 3, c = x & 7, X = off + c * cell, Y = off + r * cell;
            h += `<rect x="${X}" y="${Y}" width="${cell - 3}" height="${cell - 3}" rx="4" style="fill:${m.tt[x] ? "var(--s1)" : "var(--track)"}"/>`;
            if (x === m.sx) h += `<rect x="${X - 2}" y="${Y - 2}" width="${cell + 1}" height="${cell + 1}" rx="6" style="fill:none;stroke:var(--s2);stroke-width:3"/>`;
          }
          host.innerHTML = `<svg class="pic" viewBox="0 0 ${W} ${W}" style="max-width:280px;margin:0 auto;display:block">${h}</svg>`;
          st.update({ s: String(m.s), bs: String(m.bs), C: String(m.C), D: String(m.D), deg: String(m.deg) });
        }
        draw();
      },
    },
    thumbs: [
      T`To lower-bound a deterministic algorithm, play an adversary who answers so as to keep both outcomes possible for as long as it can.`,
      T`To lower-bound a randomized algorithm, pick a hard distribution on inputs and show every deterministic tree errs on it (Yao).`,
      T`To lower-bound a quantum algorithm, find the approximate degree, or use the adversary method's "how much can one query tell these inputs apart".`,
      T`Sensitivity is easy to compute, and since Huang it bounds everything else polynomially.`,
    ],
    uses: [
      T`<b>Quantum algorithms.</b> Query complexity is where Grover, Simon and the collision algorithm live, and where their optimality is proved.`,
      T`<b>Lifting theorems.</b> Composing a function with a small gadget turns query lower bounds into communication lower bounds, which is how many recent communication results are proved.`,
      T`<b>Property testing.</b> A tester's cost is its number of queries, and lower bounds come from adversaries and Yao's principle.`,
      T`<b>Circuit and proof complexity.</b> Polynomial degree and certificate complexity reappear in lower bounds for $\mathrm{AC}^0$ and for proof systems.`,
    ],
    refs: [
      { title: "Complexity Measures and Decision Tree Complexity, a Survey", by: "Harry Buhrman and Ronald de Wolf", year: 2002, url: "https://homepages.cwi.nl/~rdewolf/publ/qc/dectree.pdf", note: T`Defines every measure here and proves the polynomial relations between them, including the quantum ones.` },
      { title: "Computational Complexity, A Modern Approach", by: "Sanjeev Arora and Boaz Barak", year: 2009, url: "https://theory.cs.princeton.edu/complexity/", note: T`Chapter 12 covers decision trees, certificate complexity and lower bounds by adversaries.` },
      { title: "Induced Subgraphs of Hypercubes and a Proof of the Sensitivity Conjecture", by: "Hao Huang", year: 2019, url: "https://arxiv.org/abs/1907.00847", note: T`The six-page proof, readable with only linear algebra.` },
    ],
  },

  problems: [
    {
      id: "findone",
      title: "Finding the one",
      level: 1,
      gen: (r) => ({ n: r.pick([300, 600, 900]) }),
      prompt: (p) => T`An array of $n = ${p.n}$ bits has at most one $1$. A randomized algorithm queries distinct positions chosen uniformly at random and must find the $1$, when there is one, with probability at least $\tfrac23$. If the $1$ is in a uniformly random position, how many queries must it make?`,
      answer: { type: "number", int: true, value: (p) => (2 * p.n) / 3, traps: [{ value: (p) => p.n, say: T`It may give up early and miss with probability $\tfrac13$.` }] },
      hints: [T`$q$ distinct random queries hit a uniformly placed $1$ with probability $\frac qn$.`],
      solution: (p) => T`You need $\frac{q}{${p.n}} \ge \tfrac23$, so $q = ${(2 * p.n) / 3}$. Against a uniformly random position every deterministic strategy also finds the $1$ with probability $\frac qn$, so by Yao's principle no randomized algorithm does better, and $R(\mathrm{OR}_n) = \Theta(n)$. Grover needs only about $\frac\pi4\sqrt{${p.n}} \approx ${N((Math.PI / 4) * Math.sqrt(p.n), 2)}$ queries.`,
      takeaway: T`Randomized search needs $\Theta(n)$ queries, and Grover needs $\Theta(\sqrt n)$.`,
    },

    {
      id: "andor",
      title: "An AND of ORs",
      level: 2,
      prompt: () => T`$f$ on $100$ bits, arranged in $10$ blocks of $10$, is the AND of the ORs of the blocks. In the worst case, how many bits must a deterministic decision tree read?`,
      answer: {
        type: "number", int: true,
        value: () => 100,
        traps: [{ value: () => 10, say: "That's how many bits certify the answer once you know it, not how many you must read to find it." }, { value: () => 19, say: "An adversary can keep every block undecided until its last bit." }],
      },
      hints: [T`An adversary answers $0$ in each block until the block's last unread bit, then answers $1$.`],
      solution: () => T`Against that adversary, no block's OR is known until all of its bits are read, and the AND isn't known until every block is, so all $100$ bits must be read and $D(f) = 100$.`,
      takeaway: "Adversaries that keep the answer open force decision trees to read everything.",
      check: () => {
        // the same adversary structure with 3 blocks of 2 needs all 6 bits, checked by brute force
        const m = measures(FUNCS.andor.f, 6);
        return { value: m.D === 6 ? 100 : -1, tol: 1e-9 };
      },
      followups: [
        {
          id: "andor-cert",
          title: "How much proves the answer?",
          teaser: "Certificates are much shorter.",
          level: 2,
          prompt: () => T`What is the certificate complexity $C(f)$, the most bits needed to prove the value of $f$ on any input?`,
          answer: { type: "number", int: true, value: () => 10, traps: [{ value: () => 100, say: "A certificate only has to prove the answer, not find it." }] },
          hints: [T`A $1$-input is proved by one $1$ in each block. How is a $0$-input proved?`],
          solution: () => T`A $1$-input needs one $1$ per block, $10$ bits, and a $0$-input needs one all-zero block, also $10$ bits, so $C(f) = 10 = \sqrt n$ while $D(f) = n$. Since $D \le C\cdot bs$ and here $bs = 10$, this example shows that bound is tight.`,
          takeaway: T`$D(f)$ can be the square of $C(f)$, as for an AND of ORs.`,
        },
      ],
    },

    {
      id: "address",
      title: "Reading an address",
      level: 2,
      gen: (r) => ({ k: r.pick([10, 20]) }),
      prompt: (p) => T`The address function has $k = ${p.k}$ address bits and $2^{${p.k}}$ data bits. It outputs the data bit whose index is written in the address bits. What is $D(f)$, the depth of the best decision tree?`,
      answer: {
        type: "number", int: true,
        value: (p) => p.k + 1,
        traps: [{ value: (p) => p.k + 2 ** p.k, say: "You never need most of the data bits. Read the address first." }, { value: (p) => p.k, say: "After the address you still need the data bit itself." }],
      },
      hints: [T`Read the address bits, then read one data bit.`, T`For the lower bound, find an input where all $k + 1$ of those bits are sensitive.`],
      solution: (p) => T`Reading the $${p.k}$ address bits and then the addressed data bit takes $${p.k + 1}$ queries. It can't be done with fewer, since on an input where the addressed bit differs from every other data bit, flipping any address bit or the addressed bit changes the output, so $s(f) = ${p.k + 1}$ and $D(f) \ge s(f)$. With $n = ${p.k} + 2^{${p.k}}$ total bits, $D(f)$ is about $\log_2 n$, far below $n$.`,
      takeaway: T`The address function has $D = s \approx \log n$, far below the number of bits.`,
    },

    {
      id: "majsens",
      title: "Sensitivity of majority",
      level: 2,
      gen: (r) => ({ n: r.pick([101, 1001]) }),
      prompt: (p) => T`What is the sensitivity of majority on $n = ${p.n}$ bits, the largest number, over all inputs, of single bits whose flip changes the output?`,
      answer: { type: "number", int: true, value: (p) => (p.n + 1) / 2, traps: [{ value: (p) => p.n, say: "Most flips don't move the count of ones across the threshold." }] },
      hints: [T`A flip changes the output only when it moves the number of ones across the threshold.`, (p) => T`Look at an input with exactly $${(p.n + 1) / 2}$ ones.`],
      solution: (p) => T`With exactly $${(p.n + 1) / 2}$ ones, flipping any of them makes the majority $0$, so $s(f) = ${(p.n + 1) / 2}$, and no input has more sensitive bits. Majority has $s = bs = C \approx \frac n2$ while $D = n$.`,
      takeaway: T`Majority on $n$ bits has sensitivity $\frac{n+1}{2}$, attained at the threshold.`,
      followups: [
        {
          id: "majsens-huang",
          title: "Huang's theorem",
          teaser: "Sensitivity bounds degree.",
          level: 2,
          prompt: () => T`Huang proved $\deg(f) \le s(f)^2$ for every Boolean function. Let $f$ be the OR of $10$ ANDs, each on its own block of $10$ bits, so $n = 100$ and $\deg(f) = 100$. What is its sensitivity $s(f)$?`,
          answer: { type: "number", int: true, value: () => 10, traps: [{ value: () => 100, say: "That's the degree. Most single flips leave the output alone." }, { value: () => 1, say: T`Try an input where the output is $0$ but every AND is one bit short.` }] },
          hints: [
            T`If $f(x) = 1$, a flip can change the output only inside a satisfied AND, and only if no other AND is satisfied. How many bits is that at most?`,
            T`If $f(x) = 0$, a flip changes the output only by completing an AND that is one bit short. How many ANDs can be one bit short at once?`,
          ],
          solution: () => T`With output $1$, at most the $10$ bits of the only satisfied AND are sensitive. With output $0$, at most one bit per AND is sensitive, and every AND can have exactly $9$ ones, giving $10$. So $s(f) = 10$, while $\deg(f) = 100 = s(f)^2$. Huang's bound is exactly tight for this function. Before 2019 nobody could rule out functions with tiny sensitivity and huge degree. Combined with $bs \le 2\deg^2$, Huang gives $bs(f) \le 2s(f)^4$, and the best known separation is $bs = \Theta(s^2)$ (Rubinstein's function), so the right exponent there is between $2$ and $4$.`,
          takeaway: T`$\deg(f) \le s(f)^2$, and an OR of ANDs on $\sqrt n$ blocks shows the square is needed.`,
        },
      ],
    },

    {
      id: "ordegree",
      title: "The degree of OR",
      level: 2,
      prompt: () => T`Write $\mathrm{OR}_{20}$ exactly as a real multilinear polynomial in $x_1, \dots, x_{20} \in \{0, 1\}$. What is its degree?`,
      answer: { type: "number", int: true, value: () => 20, traps: [{ value: () => 1, say: T`$x_1 + \dots + x_{20}$ agrees with OR only when at most one bit is $1$.` }] },
      hints: [T`$\mathrm{OR}(x) = 1 - \prod_i(1 - x_i)$.`],
      solution: () => T`Expanding $1 - \prod_i(1 - x_i)$ gives the term $\pm x_1x_2\cdots x_{20}$, and the multilinear representation is unique, so the degree is $20$. A $T$-query quantum algorithm computing OR exactly would give a polynomial of degree $2T$, so exact quantum search needs $n/2$ queries. Only allowing error brings it down to $\sqrt n$.`,
      takeaway: T`OR has full degree $n$, but approximate degree only $\Theta(\sqrt n)$.`,
      followups: [
        {
          id: "ordegree-approx",
          title: "The polynomial method",
          teaser: "Why Grover can't be beaten.",
          level: 2,
          prompt: () => T`Now approximate. After averaging over permutations of the bits, a quantum algorithm for $\mathrm{OR}_n$ with error $\tfrac13$ gives a one-variable polynomial $q$ of degree $d$ with $q(0) \le \tfrac13$ and $q(1) \ge \tfrac23$. Assume $0 \le q \le 1$ on all of $[0, n]$, so that Markov's inequality for polynomials gives $|q'(t)| \le \frac{d^2}{n}$ there. For $n = 300$, what lower bound on $d$ follows?`,
          answer: { type: "number", int: true, value: () => 10 },
          hints: [T`By the mean value theorem, $q'(t) \ge \tfrac13$ somewhere in $[0, 1]$.`, T`So $\frac{d^2}{n} \ge \tfrac13$.`],
          solution: () => T`$d^2 \ge \frac n3 = 100$, so $d \ge 10$, and in general $d = \Omega(\sqrt n)$. Since $d \le 2T$, the algorithm makes $\Omega(\sqrt n)$ queries, matching Grover. The rigorous version has to handle $q$ being bounded only at integers, which costs only constants (Ehlich and Zeller, and Paturi).`,
          takeaway: T`Symmetrize, then use Markov's inequality on the derivative to get $\sqrt n$ lower bounds.`,
        },
      ],
    },

    {
      id: "evasive",
      title: "Is connectivity evasive?",
      level: 3,
      prompt: () => T`An algorithm decides whether a graph on $10$ vertices is connected by asking about one possible edge at a time. In the worst case, how many of the $45$ possible edges must a deterministic algorithm ask about?`,
      answer: {
        type: "choice",
        options: () => ["All 45", "9, the size of a spanning tree", T`About $10\log_2 10 \approx 33$`, "36, all but the edges of a spanning tree"],
        correct: () => 0,
        why: [null, "Nine edges certify connectivity once you know which ones to look at, but an adversary decides the answers as you ask.", "There is an adversary that keeps the answer open until the very last edge.", "An adversary can make the last unasked edge decide the answer."],
      },
      hints: [T`Play the adversary. Answer "absent" to each edge unless that would leave the graph certainly disconnected, counting every unasked edge as possibly present.`, T`Show that under this strategy the answer depends on the last edge asked.`],
      solution: () => T`All $45$. The adversary answers "absent" unless removing the edge would disconnect the graph made of present and unasked edges, and then answers "present". The present edges always form a forest, and until the last query the present edges alone don't connect the graph while present plus unasked edges do, so the last edge decides. Properties with this behaviour are called evasive. Karp conjectured that every nontrivial monotone graph property is evasive, and it's proved when $n$ is a prime power (Kahn, Saks and Sturtevant, using topology).`,
      takeaway: "Connectivity is evasive. Every edge has to be checked in the worst case.",
    },
  ],
};
