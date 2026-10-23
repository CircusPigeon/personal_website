import { h2, entropy, huffmanLengths, lfact, logChoose } from "../num.js?v=bbec36ef6df4";
import { fmtTex as N, fmt } from "../format.js?v=bbec36ef6df4";
import { chart } from "../plot.js?v=bbec36ef6df4";
import { curves, pairedBars } from "../viz/pics.js?v=bbec36ef6df4";
import { controls, stats, div } from "../widgets.js?v=bbec36ef6df4";

const T = String.raw;
const LOG2E = Math.LOG2E;

// canonical Huffman codewords from lengths
function codewords(lengths) {
  const idx = lengths.map((l, i) => [l, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const out = new Array(lengths.length);
  let code = 0, prev = idx[0][0];
  idx.forEach(([l, i], k) => {
    if (k > 0) { code = (code + 1) << (l - prev); prev = l; }
    out[i] = code.toString(2).padStart(l, "0");
  });
  return out;
}

export default {
  id: "info",
  name: "Entropy & information",
  short: "Information",
  area: "four",
  blurb: "Entropy counts bits: it lower-bounds compression, comparisons and weighings, and estimates binomial coefficients.",
  seeAlso: ["fourier", "chernoff", "bayes"],
  learn: {
    intro: T`The entropy of a random variable, $H(X) = \sum_x p(x)\log_2\frac{1}{p(x)}$, is the number of bits needed, on average, to describe it. That one sentence has three faces:

    <ul>
      <li>**Compression**: no prefix code beats $H(X)$ bits per symbol on average, and Huffman coding gets within $1$ bit (less, per symbol, when coding blocks).</li>
      <li>**Lower bounds**: an algorithm that learns $X$ by asking questions with $k$ possible answers needs at least $\log_k(\#\text{possibilities})$ questions in the worst case. Sorting needs $\log_2 n!$ comparisons; finding a fake coin needs $\log_3(\cdot)$ weighings.</li>
      <li>**Counting**: $\binom{n}{\alpha n} = 2^{n h(\alpha) - O(\log n)}$ where $h$ is the binary entropy. Typical sequences of a source number about $2^{nH}$.</li>
    </ul>
    The relative entropy (KL divergence) $\KL(p\|q) = \sum_x p(x)\log\frac{p(x)}{q(x)}$ measures how distinguishable two distributions are, and it is exactly the exponent in Chernoff bounds.`,
    facts: [
      { name: "Entropy", tex: T`$$H(X) = \sum_x p(x)\log_2\frac1{p(x)}, \qquad 0 \le H(X) \le \log_2|\operatorname{supp}X|$$`, when: T`Binary entropy $h(p) = -p\log_2 p - (1-p)\log_2(1-p)$; $h(\tfrac12) = 1$, $h(0.11) \approx \tfrac12$.` },
      { name: "Chain rule and friends", tex: T`$$H(X,Y) = H(X) + H(Y\mid X), \qquad H(Y \mid X) \le H(Y), \qquad I(X;Y) = H(Y) - H(Y\mid X) \ge 0$$`, when: "Conditioning never increases entropy on average; mutual information is symmetric." },
      { name: "Source coding", tex: T`$$H(X) \le \E[\text{length of an optimal prefix code}] < H(X) + 1, \qquad \sum_x 2^{-\ell(x)} \le 1 \ \ (\text{Kraft})$$`, when: "Coding blocks of k symbols brings the overhead down to 1/k bits per symbol." },
      { name: "Counting with entropy", tex: T`$$\frac{2^{nh(\alpha)}}{n+1} \le \binom{n}{\alpha n} \le 2^{nh(\alpha)}, \qquad \sum_{k \le \alpha n}\binom nk \le 2^{nh(\alpha)} \ (\alpha \le \tfrac12)$$`, when: T`More precisely $\binom{n}{\alpha n} \approx 2^{nh(\alpha)}/\sqrt{2\pi n\alpha(1-\alpha)}$.` },
      { name: "Channel capacity", tex: T`$$C_{\text{BSC}(p)} = 1 - h(p), \qquad C_{\text{BEC}(\eps)} = 1 - \eps$$`, when: "Reliable communication is possible exactly at rates below capacity (Shannon)." },
    ],
    sections: [
      {
        title: "The counting argument behind lower bounds",
        body: T`A deterministic algorithm that asks questions with at most $k$ answers each is a $k$-ary decision tree. If it must distinguish $M$ possible inputs, the tree needs $M$ leaves, so depth at least $\lceil\log_k M\rceil$. If inputs are random with entropy $H$, the <i>average</i> depth is at least $H/\log_2 k$. Sorting: $M = n!$, $k = 2$. Twelve coins with one fake that is heavier or lighter: $M = 24$, $k = 3$ (left heavy, right heavy, balance).

        The bound isn't always achievable: the tree might not be able to split the possibilities evenly at every step.`,
      },
    ],
    playground: {
      title: "Huffman codes versus entropy",
      caption: T`Set the weights of five symbols. The table shows each symbol's probability, its "ideal" length $\log_2\frac1p$, and its Huffman codeword. Huffman's average length is within $1$ bit of the entropy, and equal to it exactly when every probability is a power of $\tfrac12$.`,
      mount(el) {
        const w = [8, 4, 2, 1, 1];
        const names = ["A", "B", "C", "D", "E"];
        controls(el, names.map((nm, i) => ({ id: nm, type: "range", label: nm, min: 0, max: 20, value: w[i] })), (v) => { names.forEach((nm, i) => (w[i] = v[nm])); draw(); });
        const row = div(el, "viz-row");
        const left = div(row, ""), right = div(row, "");
        const ch = chart(right, { height: 220, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "H", label: "Entropy H" }, { id: "L", label: "Huffman average length" }, { id: "gap", label: "Overhead" }]);
        function draw() {
          const tot = w.reduce((a, b) => a + b, 0) || 1;
          const live = w.map((x, i) => [x / tot, i]).filter(([p]) => p > 0);
          const ps = live.map(([p]) => p);
          const lens = live.length > 1 ? huffmanLengths(ps) : [1];
          const codes = live.length > 1 ? codewords(lens) : ["0"];
          const H = entropy(ps), L = ps.reduce((s, p, k) => s + p * lens[k], 0);
          left.innerHTML = `<div class="viz-caption">Code</div><div class="table-wrap sec-body"><table><thead><tr><th>symbol</th><th>p</th><th>log₂(1/p)</th><th>codeword</th></tr></thead><tbody>${live.map(([p, i], k) => `<tr><td>${names[i]}</td><td>${fmt(p, 3)}</td><td>${fmt(-Math.log2(p), 3)}</td><td><code>${codes[k]}</code></td></tr>`).join("")}</tbody></table></div>`;
          ch.update({
            x: { min: -0.6, max: live.length - 0.4, ticks: live.map((_, k) => k), fmt: (k) => names[live[Math.round(k)]?.[1]] ?? "", tipFmt: (k) => `symbol ${names[live[Math.round(k)][1]]}` },
            y: { min: 0, max: Math.max(...lens, ...ps.map((p) => -Math.log2(p))) + 0.6, label: "bits" },
            series: [
              { label: "ideal log₂(1/p)", color: "var(--s1)", type: "bars", group: 0, groups: 2, step: 1, data: ps.map((p, k) => [k, -Math.log2(p)]) },
              { label: "Huffman length", color: "var(--s2)", type: "bars", group: 1, groups: 2, step: 1, data: lens.map((l, k) => [k, l]) },
            ],
          });
          st.update({ H: `${fmt(H, 4)} bits`, L: `${fmt(L, 4)} bits`, gap: `${fmt(L - H, 3)} bits` });
        }
        draw();
      },
    },
    thumbs: [
      T`Lower bound for anything that "asks questions": $\log(\#\text{answers you must distinguish}) / \log(\#\text{outcomes per question})$.`,
      T`$\log_2\binom nk \approx k\log_2\frac{n}{k} + 1.44k$ for $k \ll n$, and $\approx nh(k/n)$ in general.`,
      T`A uniform distribution maximizes entropy; any skew is compressible. $H$ of a biased coin with $p = 0.1$ is under half a bit.`,
      T`KL divergence is the price per sample of mistaking $q$ for $p$; it sets the exponent of hypothesis testing (Stein) and of Chernoff bounds.`,
    ],
    uses: [
      T`<b>Comparison lower bounds:</b> sorting, searching, selection, and their average-case versions.`,
      T`<b>Communication complexity:</b> information complexity and the direct-sum theorems behind lower bounds for set disjointness.`,
      T`<b>Data structures and succinctness:</b> storing a $k$-subset of $[n]$ in $\log_2\binom nk + o(\cdot)$ bits.`,
      T`<b>Coding theory:</b> the Gilbert–Varshamov bound, list decoding radii, and capacity-achieving codes (polar codes).`,
    ],
  },

  problems: [
    {
      id: "coins",
      title: "Twelve coins and a balance",
      level: 2,
      gen: (r) => ({ n: r.pick([12, 13, 39]) }),
      prompt: (p) => T`Among $${p.n}$ coins one is fake, either heavier or lighter than the others. With a balance scale (three outcomes per weighing), you must identify the fake <b>and</b> whether it is heavy or light. What lower bound on the number of weighings does counting give?`,
      answer: { type: "number", int: true, value: (p) => Math.ceil(Math.log(2 * p.n) / Math.log(3) - 1e-12) },
      hints: [(p) => T`There are $2\cdot ${p.n} = ${2 * p.n}$ possible answers.`, T`$k$ weighings have at most $3^k$ outcomes.`],
      solution: (p) => T`You must distinguish $${2 * p.n}$ cases, and $k$ weighings produce at most $3^k$ outcome sequences, so $3^k \ge ${2 * p.n}$ and $k \ge \lceil\log_3 ${2 * p.n}\rceil = ${Math.ceil(Math.log(2 * p.n) / Math.log(3) - 1e-12)}$. ${p.n === 12 ? "And three weighings really suffice for 12 coins (a classic puzzle)." : p.n === 13 ? T`For $13$ coins the bound says $3$, but $3$ weighings are <i>not</i> enough: $26 \le 27$ leaves almost no slack, and the first weighing can't split the cases evenly. The counting bound isn't always tight.` : T`For $39$ coins, $4$ weighings do suffice, and $39$ is the most possible: see the follow-up.`}`,
      takeaway: T`$\lceil\log_3(\#\text{cases})\rceil$ weighings at least.`,
      followups: [
        {
          id: "coins-max",
          title: "The most coins for four weighings",
          teaser: "Push the counting bound: how many coins could 4 weighings handle?",
          level: 3,
          prompt: () => T`With $4$ weighings, the counting bound allows at most how many coins (finding the fake and whether it's heavy or light)?`,
          answer: { type: "number", int: true, value: () => 40 },
          hints: [T`$2N \le 3^4$.`],
          solution: () => T`$2N \le 81$ gives $N \le 40$. The truth is $39$. Look at the first weighing, with $k$ coins in each pan: each tipping outcome leaves $2k$ possible cases and balancing leaves $2(N - 2k)$, and each must be at most $3^3 = 27$ for the remaining three weighings. So $k \le 13$ and $N - 2k \le 13$, giving $N \le 39$. The general answer is $\frac{3^k - 3}{2}$: $12$ for $k = 3$, $39$ for $k = 4$. The information bound gets within one of the truth, because outcome classes come in even sizes and can't fill $3^k$ exactly.`,
          takeaway: "Counting bounds are usually close, not always exact.",
        },
      ],
    },

    {
      id: "sorting",
      title: "Comparisons to sort",
      level: 1,
      gen: (r) => ({ n: r.pick([5, 8, 12]) }),
      prompt: (p) => T`What is the information-theoretic lower bound $\lceil\log_2 n!\rceil$ on the worst-case number of comparisons needed to sort $n = ${p.n}$ distinct elements? ($${p.n}! = ${N(Math.round(Math.exp(lfact(p.n))))}$.)`,
      answer: { type: "number", int: true, value: (p) => Math.ceil(lfact(p.n) * LOG2E - 1e-12) },
      hints: [T`$2^{10} = 1024$. Find the smallest power of $2$ above $n!$.`],
      solution: (p) => T`$\log_2 ${p.n}! = ${N(lfact(p.n) * LOG2E, 4)}$, so at least $${Math.ceil(lfact(p.n) * LOG2E - 1e-12)}$ comparisons. Each comparison has two outcomes and the algorithm must distinguish all $${p.n}!$ orderings.`,
      takeaway: T`Sorting needs $\lceil\log_2 n!\rceil \approx n\log_2 n - 1.44n$ comparisons.`,
      followups: [
        {
          id: "sorting-12",
          title: "Is the bound achievable?",
          teaser: "Can you always sort with exactly that many comparisons?",
          level: 2,
          prompt: () => T`For $n = 12$ the bound is $\lceil\log_2 12!\rceil = 29$. Can $12$ elements always be sorted with $29$ comparisons?`,
          answer: { type: "choice", options: () => ["Yes", "No: 30 are needed", "No: 36 are needed", "Unknown"], correct: () => 1, why: ["Exhaustive computer search showed otherwise.", null, T`Merge insertion (Ford–Johnson) uses $30$.`, "It was settled by computer search."] },
          solution: () => T`No. The minimum is $30$, established by exhaustive computer search (Wells, 1965). The bound $\lceil\log_2 n!\rceil$ is achieved for every $n \le 11$, but not for $n = 12$. Ford–Johnson merge insertion is optimal or nearly so for small $n$; asymptotically every good algorithm uses $n\log_2 n - \Theta(n)$ comparisons.`,
          takeaway: "Information lower bounds can be off by one even for tiny inputs.",
        },
      ],
    },

    {
      id: "huffman",
      title: "Entropy of a skewed source",
      level: 2,
      prompt: () => T`A source emits A with probability $\tfrac12$, B with $\tfrac14$, and C, D with $\tfrac18$ each. What is its entropy in bits?`,
      answer: { type: "number", tol: 0.001, value: () => 1.75 },
      hints: [T`$\sum p\log_2\frac1p$ with $\log_2$ of powers of two.`],
      solution: () => T`$\tfrac12\cdot1 + \tfrac14\cdot2 + 2\cdot\tfrac18\cdot3 = 1.75$ bits. The Huffman code A = 0, B = 10, C = 110, D = 111 has average length exactly $1.75$: when every probability is a power of $\tfrac12$, give each symbol $\log_2\frac1p$ bits and the code is perfect.`,
      takeaway: "Dyadic probabilities: Huffman achieves the entropy exactly.",
      followups: [
        {
          id: "huffman-biased",
          title: "A biased coin",
          teaser: "Now a source where Huffman struggles.",
          level: 2,
          prompt: () => T`A coin lands heads with probability $0.9$. What is its entropy in bits per flip? (Any symbol-by-symbol prefix code needs $1$ bit per flip.)`,
          answer: { type: "number", approx: true, tol: 0.005, value: () => h2(0.9) },
          hints: [T`$h(0.1) = 0.1\log_2 10 + 0.9\log_2\frac{1}{0.9}$, with $\log_2 10 \approx 3.32$ and $\log_2\frac1{0.9} \approx 0.152$.`],
          solution: () => T`$h(0.9) = 0.1\cdot 3.32 + 0.9\cdot 0.152 \approx 0.469$ bits. A per-symbol code wastes more than half its bits because each codeword must be at least $1$ bit long.`,
          takeaway: "Per-symbol codes can't beat 1 bit per symbol, however predictable the source.",
        },
        {
          id: "huffman-pairs",
          title: "Coding pairs",
          teaser: "Code two flips at a time.",
          level: 2,
          prompt: () => T`Code pairs of flips instead: HH, HT, TH, TT have probabilities $0.81, 0.09, 0.09, 0.01$, and Huffman gives them lengths $1, 2, 3, 3$. How many bits per flip is that?`,
          answer: { type: "number", tol: 0.003, value: () => (0.81 + 0.18 + 0.27 + 0.03) / 2 },
          solution: () => T`$\frac{0.81\cdot1 + 0.09\cdot2 + 0.09\cdot3 + 0.01\cdot3}{2} = \frac{1.29}{2} = 0.645$ bits per flip, down from $1$. Blocks of $k$ flips get within $\frac1k$ bit per flip of the entropy $0.469$; arithmetic coding gets there without building huge blocks.`,
          takeaway: "Block coding amortizes the 1-bit overhead: H ≤ L/k < H + 1/k.",
        },
      ],
    },

    {
      id: "subset",
      title: "Naming a subset",
      level: 2,
      prompt: () => T`How many bits does it take to specify a $10$-element subset of $\{1, \dots, 1000\}$? That is, estimate $\log_2\binom{1000}{10}$. (Hint: $\binom{n}{k} \approx \frac{n^k}{k!}$ for $k \ll n$, and $10! \approx 3.6\times 10^6 \approx 2^{21.8}$.)`,
      answer: { type: "number", approx: true, tol: 0.01, value: () => logChoose(1000, 10) * LOG2E, traps: [{ value: () => 10 * Math.log2(1000), say: T`That's for an ordered list of $10$ elements (with repetition allowed). A set doesn't record order: subtract $\log_2 10!$.` }] },
      solution: () => T`$\log_2\frac{1000^{10}}{10!} \approx 99.7 - 21.8 = 77.9$; exactly $${N(logChoose(1000, 10) * LOG2E, 4)}$. Listing the elements costs $10\log_2 1000 \approx 99.7$ bits, so forgetting the order saves $\log_2 10! \approx 22$ bits. In general $\log_2\binom nk \approx k\log_2\frac nk + k\log_2 e$.`,
      takeaway: T`$\log_2\binom nk \approx k\log_2(en/k)$ for small $k$.`,
      followups: [
        {
          id: "subset-entropy",
          title: "The entropy estimate",
          teaser: "Compare with the binary-entropy estimate.",
          level: 2,
          prompt: () => T`The estimate $\log_2\binom{n}{k} \approx n\,h(k/n)$ with $h(0.01) \approx 0.0808$ gives what for $n = 1000$, $k = 10$?`,
          answer: { type: "number", approx: true, tol: 0.005, value: () => 1000 * h2(0.01) },
          solution: () => T`$1000\cdot h(0.01) \approx ${N(1000 * h2(0.01), 4)}$ bits, about $3$ more than the truth. The entropy estimate is an upper bound, off by $\tfrac12\log_2(2\pi n\alpha(1-\alpha)) \approx \tfrac12\log_2 62 \approx 3$ bits. Fine for exponents, not for exact bit counts.`,
          takeaway: T`$\binom{n}{\alpha n} = 2^{nh(\alpha)}/\Theta(\sqrt n)$.`,
        },
      ],
    },

    {
      id: "channel",
      title: "A noisy channel",
      level: 2,
      prompt: () => T`A binary symmetric channel flips each transmitted bit independently with probability $0.11$. Its capacity is $1 - h(0.11)$ bits per use, and $h(0.11) \approx 0.5$. About how many channel uses does it take to reliably send $1000$ bits of information?`,
      answer: { type: "number", approx: true, tol: 0.02, value: () => 1000 / (1 - h2(0.11)) },
      solution: () => T`Capacity $\approx 0.5$ bits per use, so about $2000$ uses, i.e. rate $\tfrac12$. Shannon: any rate below capacity is achievable with error probability going to $0$ (with long codes), and no rate above it is. Contrast with repetition codes, whose rate $1/k$ must go to $0$ to drive the error to $0$: good codes get vanishing error at a fixed positive rate.`,
      takeaway: "Capacity 1 − h(p): the best rate for reliable communication.",
      followups: [
        {
          id: "erasure",
          title: "Erasures instead of flips",
          teaser: "What if bits are lost instead of flipped?",
          level: 1,
          prompt: () => T`A binary erasure channel replaces each bit with "?" with probability $0.5$ (the receiver knows which bits were erased). What is its capacity in bits per use?`,
          answer: { type: "number", tol: 0.005, value: () => 0.5 },
          solution: () => T`$1 - \eps = 0.5$: on average half the bits arrive intact and you know which. Erasing half the bits costs the same as flipping $11\%$ of them, because a flip is worse than an erasure: you don't know where it happened.`,
          visual: (el) => curves(el, {
            x: { min: 0, max: 0.5, label: "flip probability p, or erasure probability ε" },
            y: { min: 0, max: 1.02, label: "capacity (bits per use)" },
            fns: [
              { label: "binary symmetric: 1 − h(p)", color: "var(--s1)", f: (x) => 1 - h2(x) },
              { label: "binary erasure: 1 − ε", color: "var(--s2)", f: (x) => 1 - x },
            ],
            marks: [{ type: "point", x: 0.11, y: 1 - h2(0.11), color: "var(--s1)" }, { type: "point", x: 0.5, y: 0.5, color: "var(--s2)" }],
          }),
          takeaway: "Erasures are cheaper than errors: capacity 1 − ε vs 1 − h(p).",
        },
      ],
    },
  ],
};
