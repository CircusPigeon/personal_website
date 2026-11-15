import { popcount } from "../num.js?v=4e31681f51bf";
import { fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;

// Distributions on {0,1}^4 as counts over bitmasks x (bit i is x_{i+1}).
const NB = 4, NP = 1 << NB;
const bit = (x, i) => (x >> i) & 1;
const PRESETS = {
  pairwise: { label: "x₃ = x₁ ⊕ x₂", has: (x) => (bit(x, 2) === (bit(x, 0) ^ bit(x, 1))) },
  even: { label: "even weight, x₄ = x₁ ⊕ x₂ ⊕ x₃", has: (x) => popcount(x) % 2 === 0 },
  uniform: { label: "uniform", has: () => true },
  light: { label: "at most one 1", has: (x) => popcount(x) <= 1 },
  random: { label: "m random points", has: null },
};
function setLabel(S) {
  const parts = [];
  for (let i = 0; i < NB; i++) if (S & (1 << i)) parts.push(i + 1);
  return `{${parts.join(",")}}`;
}
const TESTS = Array.from({ length: NP - 1 }, (_, i) => i + 1).sort((a, b) => popcount(a) - popcount(b) || a - b);

export default {
  id: "smallbias",
  name: "Characters & small-bias spaces",
  short: "Small bias",
  area: "four",
  blurb: T`Fourier analysis over bits as a tool for pseudorandomness. Parities test uniformity, $k$-wise independence from short seeds, and $\epsilon$-biased sets.`,
  seeAlso: ["fourier", "dft", "bins"],
  learn: {
    intro: T`Fourier analysis on $\{0,1\}^n$ gives a clean way to measure how random a distribution looks. For $S \subseteq [n]$ let $\chi_S(x) = (-1)^{\sum_{i\in S}x_i}$, the parity of the bits in $S$ written as $\pm1$. The **bias** of a distribution $D$ on test $S$ is
    $$\E_{x\sim D}\big[\chi_S(x)\big] = \Pr_D\big[\text{the bits in } S \text{ have even parity}\big] - \Pr_D\big[\text{odd parity}\big].$$
    Up to a factor of $2^n$, these biases are exactly the Fourier coefficients of $D$ viewed as a function on the cube. So $D$ is uniform exactly when every nonempty test has bias $0$, and $D$ is **$k$-wise independent**, meaning every $k$ of its bits are uniform, exactly when every test with $1 \le |S| \le k$ has bias $0$.

    Asking for exact zeros is expensive, so we relax. $D$ is **$\eps$-biased** if every nonempty test has bias at most $\eps$ in absolute value. Random sets of $O(n/\eps^2)$ points are $\eps$-biased, and explicit constructions come close. So about $\log n + 2\log(1/\eps)$ random seed bits produce $n$ bits that fool every parity test. The XOR lemma turns small bias into closeness to uniform on any few coordinates.

    The same numbers show up as eigenvalues. A set $S$ of vectors in $\F_2^n$ is $\eps$-biased exactly when the Cayley graph that joins $x$ to $x + s$ for each $s \in S$ is an expander with every nontrivial eigenvalue at most $\eps$ in absolute value.`,
    facts: [
      { name: "Parities detect independence", tex: T`$$D \text{ is } k\text{-wise independent} \iff \E_D[\chi_S] = 0 \text{ for all } 1 \le |S| \le k$$`, when: T`With $k = n$ this says $D$ is uniform. The marginal of $D$ on a set $K$ of coordinates has the biases of the subsets of $K$ as its Fourier coefficients.` },
      { name: "Vazirani's XOR lemma", tex: T`$$\TV(D, U) \le \frac12\Big(\sum_{S \ne \emptyset}\E_D[\chi_S]^2\Big)^{1/2} \le \frac12\,2^{n/2}\,\eps$$`, when: T`Here $U$ is the uniform distribution and $\TV$ the total variation distance, the most that one event's probability can differ between them. The bound is for $\eps$-biased $D$ on $n$ bits. Applied to any $k$ coordinates it gives distance at most $\tfrac12 2^{k/2}\eps$ there.` },
      { name: "Pairwise independence from a short seed", tex: T`$$x_T = \sum_{i\in T}s_i \bmod 2 \ \text{ for all nonempty } T \subseteq [m]$$`, when: T`From $m$ uniform seed bits $s$ this gives $2^m - 1$ pairwise independent bits, the Hadamard code. They are not $3$-wise independent, since $x_T \oplus x_{T'} = x_{T \triangle T'}$.` },
      { name: "Small-bias sets exist", tex: T`$$m = O\!\left(\frac{n}{\eps^2}\right) \text{ random points of } \{0,1\}^n \text{ are } \eps\text{-biased with high probability}$$`, when: T`Hoeffding for each test and a union bound over the $2^n - 1$ tests. Explicit constructions reach $\poly(n/\eps)$, and Ta-Shma's come close to $n/\eps^2$.` },
      { name: "Cayley graphs", tex: T`$$\lambda_T = \E_{s\in S}\big[\chi_T(s)\big] \text{ is the eigenvalue of } \chi_T \text{ on } \mathrm{Cay}(\F_2^n, S)$$`, when: T`The characters are the eigenvectors of every Cayley graph on the cube, so $S$ is $\eps$-biased exactly when every eigenvalue other than $\lambda_\emptyset = 1$ is at most $\eps$ in absolute value.` },
    ],
    sections: [
      {
        title: "Worked example, three bits from two",
        body: T`Flip two fair bits $a, b$ and output $(a, b, a \oplus b)$. The four equally likely outputs are $000$, $011$, $101$ and $110$. Check the seven tests.
        <ul>
          <li>Each single bit is uniform, so $\{1\}$, $\{2\}$, $\{3\}$ have bias $0$.</li>
          <li>$x_1 \oplus x_2 = a \oplus b$, $x_1 \oplus x_3 = b$ and $x_2 \oplus x_3 = a$ are uniform, so all pairs have bias $0$.</li>
          <li>$x_1 \oplus x_2 \oplus x_3 = 0$ always, so $\{1, 2, 3\}$ has bias $1$.</li>
        </ul>
        So the bits are pairwise independent but not $3$-wise independent. The distance from uniform is $\tfrac12$, since half of $\{0,1\}^3$ is never output, and the XOR lemma gives $\tfrac12\sqrt{1^2} = \tfrac12$, exactly right in this case.`,
      },
      {
        title: "Where the XOR lemma comes from",
        body: T`Write $D(x) = 2^{-n}\sum_S b_S\,\chi_S(x)$ with $b_S = \E_D[\chi_S]$. The $S = \emptyset$ term, $b_\emptyset = 1$, is the uniform distribution, and the other terms are the deviation $D - U$. Then
        <ul>
          <li>by Parseval, $\sum_x\big(D(x) - U(x)\big)^2 = 2^{-n}\sum_{S\ne\emptyset}b_S^2$, and</li>
          <li>by Cauchy–Schwarz over the $2^n$ points, $\sum_x|D(x) - U(x)| \le \sqrt{2^n}\cdot\sqrt{2^{-n}\sum_{S\ne\emptyset}b_S^2} = \Big(\sum_{S\ne\emptyset}b_S^2\Big)^{1/2}$.</li>
        </ul>
        Half of that is the total variation distance. Each $b_S^2 \le \eps^2$ and there are fewer than $2^n$ of them, which gives $\tfrac12 2^{n/2}\eps$. The $2^{n/2}$ hurts for all $n$ bits at once, but for $k$ coordinates it is only $2^{k/2}$, so an $\eps$-biased distribution with $\eps = 2^{-k}$ is close to $k$-wise independent.`,
      },
      {
        title: T`Building small-bias sets from codes`,
        body: T`An $\epsilon$-biased set over $n$ bits is a multiset $S$ of strings on which every nontrivial parity nearly averages to $0$, meaning $\big|\E_{x\in S}[\chi_T(x)]\big| \le \epsilon$ for each nonempty $T$. Write the strings of $S$ as the columns of a matrix with $n$ rows and $|S|$ columns. For a nonempty $T$, the sum of the rows in $T$ is a vector whose entries are the parities of $T$ on $S$. Those vectors are exactly the codewords of the code generated by the rows.

        So the parity's average is $1 - \frac{2w}{|S|}$, where $w$ is that codeword's weight. The set is $\epsilon$-biased exactly when every nonzero codeword has weight between $\frac{1 - \epsilon}{2}|S|$ and $\frac{1 + \epsilon}{2}|S|$. A small-bias set is the same object as a linear code whose codewords are all nearly balanced.

        A random $S$ of size about $\frac{2n}{\epsilon^2}$ works, by Chernoff and a union bound over the $2^n$ parities. So good sets exist with about $\log_2n + 2\log_2\frac1\epsilon$ seed bits, and explicit constructions come close. That seed length is the whole point, because it's logarithmic in $n$, while full randomness takes $n$ bits.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Bias is a difference of probabilities.</b> A test that is even with probability $0.6$ has bias $0.2$, not $0.6$.</li>
          <li><b>Pairwise is not full independence.</b> Pairwise independent bits can satisfy a fixed parity with certainty, as in the example above.</li>
          <li><b>Small bias doesn't fool every test.</b> "Is $x$ in the sample space?" is a test that an $\eps$-biased set of size $m \ll 2^n$ fails badly. It only fools parities, and through the XOR lemma, functions of few bits.</li>
          <li><b>Mind the $2^{n/2}$.</b> The XOR lemma only says something useful about all $n$ bits at once when $\eps < 2^{-n/2}$.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Test a distribution against every parity",
      caption: T`Pick which points of $\{0,1\}^4$ are in the sample space (click a cell to toggle it), or load a preset. The distribution is uniform over the chosen points, counting repeats. The bars are the biases of all $15$ nonempty tests, grouped by $|S|$. The space is $k$-wise independent when the first $k$ groups are all zero. A random sample of $m$ points has biases of size about $1/\sqrt m$.`,
      mount(el) {
        let cnt = new Array(NP).fill(0), m = 16;
        const load = (key) => {
          if (key === "random") { cnt.fill(0); for (let i = 0; i < m; i++) cnt[Math.floor(Math.random() * NP)]++; return; }
          cnt = Array.from({ length: NP }, (_, x) => (PRESETS[key].has(x) ? 1 : 0));
        };
        load("pairwise");
        const ui = controls(el, [
          { id: "preset", type: "select", label: "sample space", options: Object.entries(PRESETS).map(([k, v]) => [k, v.label]), value: "pairwise" },
          { id: "m", type: "range", label: "m", min: 4, max: 400, log: true, int: true, value: m, fmt: (v) => String(Math.round(v)) },
          { id: "draw", type: "button", label: "Draw m points", onClick: () => { ui.set("preset", "random"); load("random"); draw(); } },
        ], (v, id) => {
          m = Math.round(v.m);
          if (id === "preset" || (id === "m" && v.preset === "random")) load(v.preset);
          draw();
        });
        const row = div(el, "viz-row");
        const left = div(row, ""), right = div(row, "");
        div(left, "viz-caption", "Points x₁x₂x₃x₄ and how often each is chosen");
        const grid = div(left, "truth-table");
        grid.style.gridTemplateColumns = "1fr 1fr";
        div(right, "viz-caption", "Bias of each test S");
        const ch = chart(right, { height: 230, x: { min: -0.6, max: 14.6 }, y: { min: -1.05, max: 1.05 }, series: [] });
        const st = stats(el, [{ id: "pts", label: "Points" }, { id: "max", label: "Largest |bias|" }, { id: "kw", label: "k-wise independent for k =" }, { id: "tv", label: "Distance from uniform" }, { id: "xor", label: "XOR lemma bound" }]);
        function draw() {
          const tot = cnt.reduce((s, c) => s + c, 0);
          grid.innerHTML = cnt.map((c, x) => {
            const bits = Array.from({ length: NB }, (_, i) => bit(x, i)).join("");
            return `<button type="button" class="tt-cell" data-x="${x}"><span>${bits}</span><span class="out ${c ? "p" : ""}" style="${c ? "" : "background:var(--track);color:var(--ink-3)"}">${c}</span></button>`;
          }).join("");
          grid.querySelectorAll(".tt-cell").forEach((b) => b.addEventListener("click", () => { const x = +b.dataset.x; cnt[x] = cnt[x] ? 0 : 1; draw(); }));
          if (!tot) { st.update({ pts: "0", max: "–", kw: "–", tv: "–", xor: "–" }); ch.update({ series: [] }); return; }
          const bias = (S) => cnt.reduce((s, c, x) => s + c * (popcount(x & S) % 2 ? -1 : 1), 0) / tot;
          const bs = TESTS.map(bias);
          const levelColor = ["", "var(--s1)", "var(--s3)", "var(--s7)", "var(--s2)"];
          let kw = 0;
          for (let k = 1; k <= NB; k++) { if (TESTS.every((S, i) => popcount(S) !== k || Math.abs(bs[i]) < 1e-9)) kw = k; else break; }
          const tv = cnt.reduce((s, c) => s + Math.abs(c / tot - 1 / NP), 0) / 2;
          ch.update({
            x: { min: -0.6, max: 14.6, ticks: TESTS.map((_, i) => i).filter((i) => popcount(TESTS[i]) === 1 || popcount(TESTS[i]) === NB), fmt: (i) => setLabel(TESTS[Math.round(i)] ?? 1), tipFmt: (i) => `S = ${setLabel(TESTS[Math.round(i)])}` },
            series: [1, 2, 3, 4].map((l) => ({ label: `|S| = ${l}`, color: levelColor[l], type: "bars", step: 1, data: TESTS.map((S, i) => [i, popcount(S) === l ? bs[i] : NaN]).filter((d) => Number.isFinite(d[1])) })),
          });
          st.update({
            pts: String(tot),
            max: fmt(Math.max(...bs.map(Math.abs)), 3),
            kw: kw === NB ? "4, uniform" : String(kw),
            tv: fmt(tv, 3),
            xor: fmt(0.5 * Math.sqrt(bs.reduce((s, b) => s + b * b, 0)), 3),
          });
        }
        draw();
      },
    },
    thumbs: [
      T`To check whether bits are uniform, check every parity. To check $k$-wise independence, check the parities of at most $k$ bits.`,
      T`Pairwise independence is enough for any argument that only uses second moments, like Chebyshev's inequality or the random cut that gets half the edges.`,
      T`If an argument only uses a few bits at a time, or only parities, a short seed and an $\eps$-biased or $k$-wise independent space can replace full randomness.`,
      T`Small-bias sets, expanding Cayley graphs on the cube, and binary codes with all distances near $\tfrac12$ are three views of one object.`,
    ],
    uses: [
      T`<b>Derandomization.</b> An algorithm that only needs pairwise independence can try all $2^m$ seeds of the Hadamard construction, which is polynomially many.`,
      T`<b>Codes.</b> $S$ is $\eps$-biased exactly when the code whose codewords are $(\chi_T(s))_{s\in S}$ has every nonzero codeword with relative weight in $\big[\tfrac{1-\eps}2, \tfrac{1+\eps}2\big]$.`,
      T`<b>Pseudorandom generators.</b> Small-bias spaces are building blocks for generators that fool small-space algorithms, and polylog-wise independence fools constant-depth circuits (Braverman).`,
      T`<b>Hashing.</b> $k$-wise independent hash families, from random polynomials of degree $k - 1$, give the guarantees used in load balancing and streaming.`,
    ],
    refs: [
      { title: "Analysis of Boolean Functions", by: "Ryan O'Donnell", year: 2014, url: "https://www.cs.cmu.edu/~odonnell/boolean-analysis/", note: T`Chapter 6 covers pseudorandomness for parities, small-bias spaces and their constructions.` },
      { title: "Small-Bias Probability Spaces, Efficient Constructions and Applications", by: "Joseph Naor and Moni Naor", year: 1993, note: T`The paper that introduced small-bias spaces, in the SIAM Journal on Computing.` },
      { title: "Simple Constructions of Almost k-wise Independent Random Variables", by: "Noga Alon, Oded Goldreich, Johan Håstad and René Peralta", year: 1992, note: T`Three short constructions of small-bias sets from polynomials and characters.` },
    ],
  },

  problems: [
    {
      id: "xor3",
      title: "Three bits from two",
      level: 1,
      prompt: () => T`Flip two fair bits $a, b$ and output $x = (a, b, a \oplus b)$. What is $\E\big[(-1)^{x_1 + x_2 + x_3}\big]$?`,
      answer: { type: "number", value: () => 1, traps: [{ value: () => 0, say: T`Check the parity directly. What is $a \oplus b \oplus (a \oplus b)$?` }] },
      hints: [T`What is $x_1 \oplus x_2 \oplus x_3$?`],
      solution: () => T`$x_1 \oplus x_2 \oplus x_3 = a \oplus b \oplus a \oplus b = 0$ always, so $(-1)^{x_1 + x_2 + x_3} = 1$ and the bias is $1$. This test sees right through the distribution.`,
      takeaway: "A parity that is fixed by construction has bias 1.",
      followups: [
        {
          id: "xor3-pair",
          title: "Any two bits",
          teaser: "Is the distribution pairwise independent?",
          level: 1,
          prompt: () => T`Are $x_1, x_2, x_3$ pairwise independent?`,
          answer: {
            type: "choice",
            options: () => [T`Yes, every pair is uniform on $\{0,1\}^2$`, T`No, because $x_3$ depends on $x_1$`, "No, because the three bits are not independent", T`Only $x_1$ and $x_2$ are`],
            correct: () => 0,
            why: [null, T`$x_3$ depends on $x_1$ and $x_2$ together, but not on $x_1$ alone.`, "Pairwise independence is weaker than full independence.", T`$(x_1, x_3) = (a, a \oplus b)$ is uniform too, and so is $(x_2, x_3)$.`],
          },
          hints: [T`Check that $x_1 \oplus x_3$ and $x_2 \oplus x_3$ are uniform, or list the pairs directly.`],
          solution: () => T`Yes. The tests $\{1\}$, $\{2\}$, $\{3\}$, $\{1,2\}$, $\{1,3\}$ and $\{2,3\}$ all have bias $0$, since $x_1 \oplus x_3 = b$ and $x_2 \oplus x_3 = a$ are uniform. So every pair of bits is uniform on $\{0,1\}^2$, even though the triple is far from uniform.`,
          takeaway: "Pairwise independent bits can still satisfy a fixed parity.",
        },
        {
          id: "xor3-tv",
          title: "How far from uniform?",
          teaser: "Total variation distance to the uniform distribution on 3 bits.",
          level: 1,
          prompt: () => T`What is the total variation distance between $x$ and the uniform distribution on $\{0,1\}^3$?`,
          answer: { type: "number", value: () => 0.5 },
          hints: [T`$x$ takes $4$ of the $8$ values, each with probability $\tfrac14$.`],
          solution: () => T`$\TV = \tfrac12\sum_y|D(y) - \tfrac18| = \tfrac12\big(4\cdot\tfrac18 + 4\cdot\tfrac18\big) = \tfrac12$. The XOR lemma bound is $\tfrac12\sqrt{1^2} = \tfrac12$, which is tight here because only one test is biased.`,
          takeaway: "A single bias-1 test means distance 1/2 from uniform.",
        },
      ],
    },

    {
      id: "hadamard",
      title: "Many pairwise independent bits",
      level: 1,
      gen: (r) => ({ m: r.pick([5, 10, 20]) }),
      prompt: (p) => T`From $m = ${p.m}$ uniform seed bits $s_1, \dots, s_m$, output one bit $x_T = \bigoplus_{i\in T}s_i$ for every nonempty $T \subseteq [m]$. These bits are pairwise independent. How many are there?`,
      answer: { type: "number", int: true, value: (p) => 2 ** p.m - 1, traps: [{ value: (p) => 2 ** p.m, say: "The empty set gives the constant 0, which isn't uniform." }] },
      hints: [T`How many nonempty subsets does $[m]$ have?`],
      solution: (p) => T`There are $2^{${p.m}} - 1 = ${(2 ** p.m - 1).toLocaleString("en-US").replace(/,/g, "{,}")}$ nonempty subsets. Any two distinct $x_T, x_{T'}$ are independent and uniform, because $x_T$, $x_{T'}$ and $x_T \oplus x_{T'} = x_{T \triangle T'}$ are all nonzero parities of the seed. So $m$ truly random bits stretch to exponentially many pairwise independent ones.`,
      takeaway: T`$m$ seed bits give $2^m - 1$ pairwise independent bits.`,
      followups: [
        {
          id: "hadamard-three",
          title: "Three at a time",
          teaser: "Where the construction stops working.",
          level: 1,
          prompt: () => T`Are the bits $x_T$ $3$-wise independent?`,
          answer: {
            type: "choice",
            options: () => [T`No, $x_T \oplus x_{T'} \oplus x_{T \triangle T'} = 0$ for any $T \ne T'$`, "Yes, every triple is uniform", T`Only when $m$ is large enough`, "Yes, but not 4-wise"],
            correct: () => 0,
            why: [null, T`The triple $x_T, x_{T'}, x_{T \triangle T'}$ always has even parity.`, T`The relation holds for every $m$.`, T`It already fails for triples like $x_{\{1\}}, x_{\{2\}}, x_{\{1,2\}}$.`],
          },
          hints: [T`Take $T = \{1\}$, $T' = \{2\}$ and look at $x_{\{1,2\}}$.`],
          solution: () => T`No. $x_{\{1\}} \oplus x_{\{2\}} = s_1 \oplus s_2 = x_{\{1,2\}}$, so that triple always has even parity, a test with bias $1$. For $k$-wise independence you need more seed. A random polynomial of degree $k - 1$ uses about $k\log_2 n$ bits for $n$ outputs, and the duals of BCH codes (Bose, Chaudhuri and Hocquenghem) get it down to about $\tfrac k2\log_2 n$.`,
          takeaway: "Linear constructions satisfy linear relations, which caps their independence.",
        },
        {
          id: "hadamard-cut",
          title: "A deterministic half cut",
          teaser: "Use the seed to derandomize max cut.",
          level: 2,
          prompt: () => T`To cut at least half the edges of a graph, it's enough that the vertices' sides are pairwise independent fair bits, because each edge then crosses with probability $\tfrac12$. The graph has $1000$ vertices. Using the construction above with the fewest seed bits that give at least $1000$ outputs, how many seeds do you try to be sure of finding a good cut?`,
          answer: { type: "number", int: true, value: () => 1024, traps: [{ value: () => 10, say: "That's the number of seed bits. Every seed value gets tried." }, { value: () => 2 ** 1000, say: "That's what fully independent bits would need." }] },
          hints: [T`The smallest $m$ with $2^m - 1 \ge 1000$ is $10$.`],
          solution: () => T`$2^{10} - 1 = 1023 \ge 1000$, so $m = 10$ seed bits suffice, and there are $2^{10} = 1024$ seeds. The expected cut over a random seed is half the edges, so some seed achieves at least that, and trying all $1024$ finds it. Pairwise independence is all the analysis used, so this turns the randomized algorithm into a deterministic one at the cost of a factor of $n$ or so.`,
          takeaway: "If the analysis only uses pairwise independence, try every seed.",
        },
      ],
    },

    {
      id: "samples",
      title: "How many random points?",
      level: 2,
      gen: (r) => r.pick([{ n: 100, inv: 10 }, { n: 50, inv: 10 }, { n: 200, inv: 10 }, { n: 100, inv: 20 }]),
      prompt: (p) => T`Draw $m$ uniform random points of $\{0,1\}^{${p.n}}$. For each fixed nonempty $S$, Hoeffding's inequality says the sample's bias exceeds $\eps$ in absolute value with probability at most $2e^{-\eps^2m/2}$. With $\eps = ${fmt(1 / p.inv, 3)}$, roughly how large must $m$ be for a union bound over all $2^{${p.n}} - 1$ tests to show the sample is $\eps$-biased with positive probability?`,
      answer: {
        type: "number", approx: true, value: (p) => (2 * (p.n + 1) * Math.LN2) * p.inv ** 2,
        traps: [{ value: (p) => p.inv ** 2, say: T`That handles one test. The union bound over $2^n$ tests adds a factor of about $n\ln 2$.` }],
      },
      hints: [T`You need $2^{n} \cdot 2e^{-\eps^2 m/2} < 1$.`, T`Take logarithms, $\eps^2 m/2 > (n + 1)\ln 2$.`],
      solution: (p) => T`The union bound needs $2^{${p.n}} \cdot 2e^{-\eps^2m/2} < 1$, that is $\eps^2 m / 2 > ${p.n + 1}\ln 2$, so $m > 2 \cdot ${p.n + 1} \cdot 0.693 \cdot ${p.inv ** 2} \approx ${fmt(2 * (p.n + 1) * Math.LN2 * p.inv ** 2, 3)}$. The pattern is $m = O(n/\eps^2)$, tiny compared with the $2^{${p.n}}$ points of the cube.`,
      takeaway: T`$O(n/\eps^2)$ random points are $\eps$-biased, by Hoeffding and a union bound.`,
      followups: [
        {
          id: "samples-seed",
          title: "How long is the seed?",
          teaser: "Indexing into the sample.",
          level: 1,
          prompt: (p) => T`To sample from this sample space you pick one of its $m \approx ${fmt(2 * (p.n + 1) * Math.LN2 * p.inv ** 2, 3).replace(/,/g, "{,}")}$ points uniformly. How many random bits does that take, rounded up?`,
          answer: { type: "number", int: true, value: (p) => Math.ceil(Math.log2(2 * (p.n + 1) * Math.LN2 * p.inv ** 2)) },
          hints: [T`$\lceil\log_2 m\rceil$ bits index $m$ points. Use $2^{10} \approx 1000$.`],
          solution: (p) => T`$\log_2 ${fmt(2 * (p.n + 1) * Math.LN2 * p.inv ** 2, 3)} \approx ${fmt(Math.log2(2 * (p.n + 1) * Math.LN2 * p.inv ** 2), 3)}$, so $${Math.ceil(Math.log2(2 * (p.n + 1) * Math.LN2 * p.inv ** 2))}$ bits, instead of the $${p.n}$ a uniform point needs. In general it is $\log_2 n + 2\log_2(1/\eps) + O(1)$.`,
          takeaway: T`An $\eps$-biased space needs only about $\log n + 2\log(1/\eps)$ seed bits.`,
        },
      ],
    },

    {
      id: "xorbias",
      title: "Adding two biased sources",
      level: 2,
      gen: (r) => r.pick([{ a: 8, b: 16 }, { a: 4, b: 32 }, { a: 16, b: 16 }, { a: 8, b: 8 }]),
      prompt: (p) => T`$x$ is drawn from a $\tfrac1{${p.a}}$-biased distribution on $\{0,1\}^n$ and $y$, independently, from a $\tfrac1{${p.b}}$-biased one. At most how large can the bias of $x \oplus y$ be, against any nonempty parity?`,
      answer: {
        type: "number", value: (p) => 1 / (p.a * p.b),
        traps: [{ value: (p) => Math.min(1 / p.a, 1 / p.b), say: "XORing in an independent source helps more than that." }, { value: (p) => 1 / p.a + 1 / p.b, say: "Biases don't add. Look at what XOR does to a character." }],
      },
      hints: [T`For a character, $\chi_S(x \oplus y) = \chi_S(x)\,\chi_S(y)$.`, T`For independent $x$ and $y$, the expectation of a product is the product of the expectations.`],
      solution: (p) => T`$\E\big[\chi_S(x \oplus y)\big] = \E\big[\chi_S(x)\big]\,\E\big[\chi_S(y)\big]$, so the bias against $S$ is the product of the two biases, at most $\tfrac1{${p.a}} \cdot \tfrac1{${p.b}} = \tfrac1{${p.a * p.b}}$. It is reached when both sources have their largest bias on the same $S$, as two product distributions would. In Fourier terms, XOR is convolution on $\F_2^n$, and the transform turns convolution into a product.`,
      takeaway: "XORing independent sources multiplies their biases.",
      followups: [
        {
          id: "xorbias-distance",
          title: "From bias to distance",
          teaser: "How many sources until you're close in every sense?",
          level: 2,
          prompt: () => T`You XOR $k$ independent samples, each from a $\tfrac14$-biased distribution on $\{0,1\}^{20}$. What is the smallest $k$ for which the XOR lemma guarantees that the result is within total variation $0.01$ of uniform?`,
          answer: {
            type: "number", int: true, value: () => 8,
            traps: [{ value: () => 13, say: T`The lemma has $2^{n/2}$, the square root of the number of tests, not $2^n$.` }],
          },
          hints: [T`By the last part, the XOR of $k$ samples is $4^{-k}$-biased.`, T`The XOR lemma says an $\eps$-biased distribution on $n$ bits is within $\tfrac12\,2^{n/2}\eps$ of uniform. Here $2^{n/2} = 1024$.`],
          solution: () => T`The XOR is $4^{-k}$-biased, so the lemma gives distance at most $\tfrac12 \cdot 1024 \cdot 4^{-k} = 512 \cdot 4^{-k}$. That is at most $0.01$ once $4^k \ge 51{,}200$. Since $4^7 = 16{,}384$ and $4^8 = 65{,}536$, you need $k = 8$. The square root in $2^{n/2}$ comes from Cauchy–Schwarz, which turns the $\ell_2$ size of the deviation, controlled by Parseval, into an $\ell_1$ size.`,
          takeaway: T`Bias $\eps$ on $n$ bits gives distance at most $\tfrac12\cdot 2^{n/2}\eps$ from uniform.`,
        },
        {
          id: "vazirani-local",
          title: "Looking at a few bits",
          teaser: T`Small bias gives almost $k$-wise independence.`,
          level: 2,
          prompt: () => T`A distribution on $1000$ bits is $\tfrac1{64}$-biased. What is the best upper bound the XOR lemma gives on the distance from uniform of any $6$ of its bits?`,
          answer: { type: "number", value: () => 1 / 16, traps: [{ value: () => 0.5 * 2 ** 500 / 64, say: T`That's the lemma on all $1000$ bits, which says nothing. Apply it to the $6$ bits.` }] },
          hints: [T`A parity of some of the $6$ bits is also a parity of the $1000$ bits. So how biased are the $6$ bits?`, T`Use the lemma with $n = 6$.`],
          solution: () => T`Every parity of the $6$ chosen bits is a parity of the full string, so the $6$ bits on their own are $\tfrac1{64}$-biased too. The lemma with $n = 6$ gives $\tfrac12\cdot 2^3\cdot\tfrac1{64} = \tfrac1{16}$. So an $\eps$-biased distribution is almost $k$-wise independent, with error $\tfrac12 2^{k/2}\eps$ on every $k$ bits.`,
          takeaway: T`Small bias on $n$ bits gives almost $k$-wise independence on every $k$ of them.`,
        },
      ],
    },

    {
      id: "kwise",
      title: "What 4-wise independence buys",
      level: 2,
      prompt: () => T`$x_1, \dots, x_n$ are $4$-wise independent uniform $\pm1$ bits. Which of these is guaranteed to equal its value for fully independent bits?`,
      answer: {
        type: "choice",
        options: () => [T`$\E\big[(x_1 + \dots + x_n)^4\big]$`, T`$\Pr[\text{all } n \text{ bits equal } 1]$`, T`$\E[x_1x_2\cdots x_n]$`, T`$\Pr\big[x_1 + \dots + x_n > 0\big]$`],
        correct: () => 0,
        why: [null, T`That involves all $n$ bits at once. For $n > 4$ it can be far from $2^{-n}$.`, T`That's a parity of all $n$ bits, which only $n$-wise independence controls.`, "The sign of the sum depends on all the bits jointly."],
      },
      hints: [T`Expand the fourth power. How many distinct bits appear in each term?`],
      solution: () => T`Each term of $\big(\sum x_i\big)^4$ is a product of at most $4$ distinct bits, and its expectation only depends on the joint distribution of those $4$. So the fourth moment is $3n^2 - 2n$, just as for independent bits, and the fourth-moment tail bound $\Pr\big[|\sum x_i| \ge t\big] \le \frac{3n^2}{t^4}$ holds. That's why $4$-wise independent hash functions are enough for many streaming estimates.`,
      takeaway: T`$k$-wise independence preserves every moment up to the $k$-th.`,
      followups: [
        {
          id: "kwise-seed",
          title: "A seed from a polynomial",
          teaser: "How many random bits for 4-wise independence?",
          level: 1,
          prompt: () => T`Pick a random polynomial $q(t) = c_0 + c_1t + c_2t^2 + c_3t^3$ over $\F_p$ with $p = 2^{31} - 1$. Its values $q(0), q(1), \dots, q(p - 1)$ are $4$-wise independent and uniform on $\F_p$. About how many random bits does the choice of $q$ take?`,
          answer: { type: "number", int: true, slack: 1, value: () => 124, traps: [{ value: () => 31, say: "There are four coefficients, each a uniform element of the field." }] },
          hints: [T`There are $4$ coefficients, each uniform in $\F_p$, about $31$ bits each.`],
          solution: () => T`Four coefficients of about $31$ bits each make $124$ bits, and they produce about two billion $4$-wise independent values. Any $4$ values at distinct points determine the polynomial, by interpolation, which is why they are independent. In general degree $k - 1$ gives $k$-wise independence from $k\log_2 p$ bits.`,
          takeaway: T`A random polynomial of degree $k - 1$ gives $k$-wise independence from $k$ field elements.`,
        },
      ],
    },

    {
      id: "cayley",
      title: "The hypercube as a Cayley graph",
      level: 2,
      gen: (r) => ({ n: r.pick([4, 5, 10, 20]) }),
      prompt: (p) => T`The $${p.n}$-dimensional hypercube is the Cayley graph on $\F_2^{${p.n}}$ with generators $e_1, \dots, e_{${p.n}}$, the standard basis vectors. Its normalized adjacency matrix has eigenvalue $\lambda_T = \E_{i}\big[\chi_T(e_i)\big]$ for each $T \subseteq [${p.n}]$. What is the largest eigenvalue other than $\lambda_\emptyset = 1$?`,
      answer: { type: "number", value: (p) => 1 - 2 / p.n, traps: [{ value: () => 1, say: T`That's $\lambda$ for $T = \emptyset$, the constant eigenvector.` }] },
      hints: [T`$\chi_T(e_i) = -1$ if $i \in T$ and $+1$ otherwise.`, (p) => T`So $\lambda_T = 1 - \tfrac{2|T|}{${p.n}}$. Which nonempty $T$ maximizes it?`],
      solution: (p) => T`$\lambda_T = \tfrac1{${p.n}}\big(${p.n} - 2|T|\big) = 1 - \tfrac{2|T|}{${p.n}}$, which is largest for $|T| = 1$, giving $1 - \tfrac2{${p.n}} = ${fmt(1 - 2 / p.n, 3)}$. The gap $\tfrac2n$ shrinks with the dimension, so the hypercube is a weak expander.`,
      takeaway: T`The hypercube's eigenvalues are $1 - 2|T|/n$, so its spectral gap is $2/n$.`,
      followups: [
        {
          id: "cayley-bias",
          title: "How biased is the standard basis?",
          teaser: "Bias and eigenvalues are the same numbers.",
          level: 2,
          prompt: (p) => T`As a sample space, pick one of $e_1, \dots, e_{${p.n}}$ uniformly. What is the largest bias $|\E[\chi_T]|$ over nonempty $T$?`,
          answer: { type: "number", value: () => 1, traps: [{ value: (p) => 1 - 2 / p.n, say: T`Look at $|\lambda_T|$ for every $T$, including the most negative one.` }] },
          hints: [T`The bias on $T$ is $\lambda_T$. Try $T = [n]$.`],
          solution: (p) => T`For $T = [${p.n}]$, every $e_i$ has exactly one $1$ inside $T$, so $\chi_T(e_i) = -1$ and the bias is $-1$. The basis vectors all have odd weight, and the parity of all bits gives them away. In graph terms, $\lambda = -1$ means the hypercube is bipartite. An $\eps$-biased set must avoid both extremes.`,
          takeaway: T`Large bias in absolute value means an eigenvalue near $1$ or $-1$.`,
        },
      ],
    },
    {
      id: "aghp",
      title: "Small bias from powers",
      level: 3,
      prompt: () => T`The powering construction picks $x, y$ uniformly from the field $\F_{2^m}$ and outputs the bits $b_i = \langle x^i, y\rangle$ for $i = 0, 1, \dots, n - 1$, the inner product of the two field elements written as $m$-bit vectors. You want $n = 1000$ bits that are $0.01$-biased. How many random seed bits, $2m$, does the construction need?`,
      answer: { type: "number", int: true, value: () => 34, traps: [{ value: () => 20, say: T`The bias is about $n/2^m$, so $2^m$ must be about $100{,}000$, not $1000$.` }] },
      hints: [
        T`For a test $S$, the parity of the bits in $S$ is $\langle p_S(x), y\rangle$ with $p_S(z) = \sum_{i\in S}z^i$. If $p_S(x) \ne 0$, this is a fair coin, because $y$ is uniform.`,
        T`So the bias is at most $\Pr[p_S(x) = 0]$, and $p_S$ is a nonzero polynomial of degree at most $n - 1$.`,
      ],
      solution: () => T`The bias is at most $\frac{n - 1}{2^m} = \frac{999}{2^m}$, which is at most $0.01$ once $2^m \ge 99{,}900$, so $m = 17$ and the seed has $34$ bits. In general this needs $2\log_2\frac n\eps$ seed bits, against $n$ for truly random bits. Alon, Goldreich, Håstad and Peralta gave this construction, and it has the same root-counting core as Schwartz–Zippel.`,
      takeaway: T`The powering construction gives $\epsilon$-bias from $2\log(n/\epsilon)$ seed bits, by counting roots.`,
    },
  ],
};
