import { h2, entropy, huffmanLengths, lfact, logChoose } from "../num.js?v=4e31681f51bf";
import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { curves, pairedBars } from "../viz/pics.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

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
  area: "stat",
  blurb: "Entropy counts bits. It lower-bounds compression, comparisons and weighings, and estimates binomial coefficients.",
  seeAlso: ["fourier", "chernoff", "bayes"],
  learn: {
    intro: T`The entropy of a random variable, $H(X) = \sum_x p(x)\log_2\frac{1}{p(x)}$, is the number of bits needed, on average, to describe it. A fair coin has $H = 1$ bit, and a uniform choice among $8$ values has $H = 3$. That one sentence has three faces.

    <ul>
      <li>**Compression.** A **prefix code** gives each symbol a codeword so that no codeword is the start of another, like $0$, $10$ and $11$, which lets a stream of codewords be read back without separators. No prefix code beats $H(X)$ bits per symbol on average, and Huffman coding gets within $1$ bit, or less per symbol when it codes blocks.</li>
      <li>**Lower bounds.** An algorithm that learns $X$ by asking questions with $k$ possible answers needs at least $\log_k(\#\text{possibilities})$ questions in the worst case. Sorting needs $\log_2 n!$ comparisons, and finding a fake coin needs $\log_3(\cdot)$ weighings.</li>
      <li>**Counting.** $\binom{n}{\alpha n} = 2^{n h(\alpha) - O(\log n)}$, where $h(\alpha) = -\alpha\log_2\alpha - (1 - \alpha)\log_2(1 - \alpha)$ is the binary entropy. A source has about $2^{nH}$ typical sequences of length $n$.</li>
    </ul>
    The relative entropy (KL divergence) $\KL(p\|q) = \sum_x p(x)\log\frac{p(x)}{q(x)}$ measures how distinguishable two distributions are, and it is exactly the exponent in Chernoff bounds. A fair coin against a coin with heads probability $\frac14$ has $\KL = \frac12\log_2 2 + \frac12\log_2\frac23 \approx 0.21$ bits.`,
    facts: [
      { name: "Entropy", tex: T`$$H(X) = \sum_x p(x)\log_2\frac1{p(x)}, \qquad 0 \le H(X) \le \log_2|\operatorname{supp}X|$$`, when: T`Here $\operatorname{supp}X$ is the set of values $X$ takes with positive probability. The binary entropy is $h(p) = -p\log_2 p - (1-p)\log_2(1-p)$, with $h(\tfrac12) = 1$ and $h(0.11) \approx \tfrac12$.` },
      { name: "Chain rule and friends", tex: T`$$H(X,Y) = H(X) + H(Y\mid X), \qquad H(Y \mid X) \le H(Y), \qquad I(X;Y) = H(Y) - H(Y\mid X) \ge 0$$`, when: T`$H(Y \mid X)$ is the entropy of $Y$ once $X$ is known, averaged over $X$, and the mutual information $I(X; Y)$ is how much knowing $X$ reduces the uncertainty about $Y$. Conditioning never increases entropy on average, and mutual information is symmetric.` },
      { name: "Source coding", tex: T`$$H(X) \le \E[\text{length of an optimal prefix code}] < H(X) + 1, \qquad \sum_x 2^{-\ell(x)} \le 1 \ \ (\text{Kraft})$$`, when: T`Here $\ell(x)$ is the length of the codeword for $x$. Coding blocks of $k$ symbols brings the overhead down to $\frac1k$ bits per symbol.` },
      { name: "Counting with entropy", tex: T`$$\frac{2^{nh(\alpha)}}{n+1} \le \binom{n}{\alpha n} \le 2^{nh(\alpha)}, \qquad \sum_{k \le \alpha n}\binom nk \le 2^{nh(\alpha)} \ (\alpha \le \tfrac12)$$`, when: T`More precisely, $\binom{n}{\alpha n} \approx 2^{nh(\alpha)}/\sqrt{2\pi n\alpha(1-\alpha)}$.` },
      { name: "Channel capacity", tex: T`$$C_{\text{BSC}(p)} = 1 - h(p), \qquad C_{\text{BEC}(\eps)} = 1 - \eps$$`, when: T`$\text{BSC}(p)$ flips each bit with probability $p$, and $\text{BEC}(\eps)$ erases each bit with probability $\eps$. Reliable communication is possible exactly at rates below capacity (Shannon).` },
    ],
    sections: [
      {
        title: "Worked example, twenty questions",
        body: T`Someone picks a number from $1$ to $10^6$ and you ask yes/no questions.

        <ul>
          <li><b>Uniform choice.</b> There are $10^6 \approx 2^{19.9}$ possibilities, so you need at least $20$ questions in the worst case, and binary search uses exactly $20$.</li>
          <li><b>A skewed choice.</b> Suppose half the time the number is in $1..1000$, and otherwise it is uniform on the rest. The entropy is about $1 + \tfrac12\log_2 1000 + \tfrac12\log_2 999{,}000 \approx 1 + 5 + 10 = 16$ bits.</li>
          <li><b>A strategy that matches it.</b> First ask "is it at most $1000$?", then binary search the right range. That takes $1 + 10$ or $1 + 20$ questions, $16$ on average.</li>
        </ul>

        The worst case is still about $21$ questions. Entropy is the average-case cost, and $\log_2(\#\text{possibilities})$ is the worst-case cost. Skew lowers the first and not the second.`,
      },
      {
        title: T`What entropy measures, from scratch`,
        body: T`Start with how surprising one outcome is. An outcome of probability $p$ carries $\log_2\frac1p$ bits of surprise. A fair coin flip is $1$ bit, a one-in-a-million event is about $20$ bits, and a certain event is $0$. The logarithm is there so that surprise adds up over independent events, whose probabilities multiply.

        Entropy is the average surprise, $H(X) = \sum_xp(x)\log_2\frac1{p(x)}$. A fair coin has $H = 1$. A coin with $p = 0.9$ has $H \approx 0.47$, because it's usually unsurprising. A uniform choice among $n$ values has $H = \log_2n$, the largest possible.

        Why should this equal a description length? Give each outcome a codeword of length about $\log_2\frac1{p(x)}$, so that common outcomes get short words. Kraft's inequality says such lengths fit in a prefix code, since $\sum_x2^{-\log_2(1/p(x))} = \sum_xp(x) = 1$. The average length is then $H(X)$, up to rounding. So $0.47$ bits per flip really is achievable for the biased coin if you code long blocks at once, and a million flips compress to about $470000$ bits.`,
      },
      {
        title: "The counting argument behind lower bounds",
        body: T`A deterministic algorithm that asks questions with at most $k$ answers each is a $k$-ary decision tree. If it must distinguish $M$ possible inputs, the tree needs $M$ leaves, so its depth is at least $\lceil\log_k M\rceil$. If inputs are random with entropy $H$, the <i>average</i> depth is at least $H/\log_2 k$. For sorting, $M = n!$ and $k = 2$. For twelve coins with one fake that is heavier or lighter, $M = 24$ and $k = 3$ (left heavy, right heavy, or balance).

        The bound isn't always achievable, because the tree might not be able to split the possibilities evenly at every step.`,
      },
      {
        title: "Why KL is nonnegative, and what follows",
        body: T`Since $\log$ is concave, Jensen gives $-\KL(p\|q) = \sum_xp(x)\log\frac{q(x)}{p(x)} \le \log\sum_xq(x) \le 0$, summing over the support of $p$. So $\KL(p\|q) \ge 0$, with equality only when $p = q$. Three staples follow in a line each.

        <ul>
          <li><b>Uniform maximizes entropy.</b> With $u$ uniform on $n$ values, $\KL(p\|u) = \log_2n - H(p) \ge 0$.</li>
          <li><b>Conditioning reduces entropy.</b> $I(X; Y) = H(X) - H(X\mid Y)$ is the KL divergence between the joint distribution and the product of its marginals, so it's nonnegative.</li>
          <li><b>Entropy is subadditive.</b> $H(X, Y) = H(X) + H(Y\mid X) \le H(X) + H(Y)$, with equality exactly when $X$ and $Y$ are independent.</li>
        </ul>

        Those cover most of what's used in entropy-based counting and in communication lower bounds.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Bits or nats.</b> $\log_2$ gives bits and $\ln$ gives nats, and $1$ nat is $1.44$ bits. KL divergences in Chernoff bounds are usually in nats.</li>
          <li><b>Entropy depends on probabilities, not values.</b> Relabelling the outcomes doesn't change $H$.</li>
          <li><b>Worst case versus average.</b> $\log_2 M$ bounds the worst case, and $H$ bounds the average.</li>
          <li><b>KL is not symmetric.</b> $\KL(p\|q)$ and $\KL(q\|p)$ differ, and either can be infinite when the other isn't.</li>
        </ul>`,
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
      T`Anything that "asks questions" needs at least $\log M / \log k$ of them, where $M$ is the number of answers it must tell apart and $k$ is the number of outcomes per question.`,
      T`$\log_2\binom nk \approx k\log_2\frac{n}{k} + 1.44k$ for $k \ll n$, and about $nh(k/n)$ in general.`,
      T`A uniform distribution maximizes entropy, and any skew is compressible. A biased coin with $p = 0.1$ has under half a bit of entropy.`,
      T`KL divergence is the price per sample of mistaking $q$ for $p$. It sets the exponent of hypothesis testing (Stein) and of Chernoff bounds.`,
    ],
    uses: [
      T`<b>Comparison lower bounds.</b> Sorting, searching, selection, and their average-case versions.`,
      T`<b>Communication complexity.</b> Information complexity and the direct-sum theorems behind lower bounds for set disjointness.`,
      T`<b>Data structures and succinctness.</b> Storing a $k$-subset of $[n]$ in $\log_2\binom nk + o(\cdot)$ bits.`,
      T`<b>Coding theory.</b> The Gilbert–Varshamov bound, list decoding radii, and capacity-achieving codes such as polar codes.`,
    ],
    refs: [
      { title: "Elements of Information Theory", by: "Thomas Cover and Joy Thomas", year: 2006, note: T`Chapter 2 covers entropy, relative entropy and mutual information, and chapter 5 covers prefix codes, Kraft and Huffman.` },
      { title: "Information Theory, Inference, and Learning Algorithms", by: "David MacKay", year: 2003, url: "https://www.inference.org.uk/itila/book.html", note: T`Chapters 4 and 5 explain the source coding theorem and symbol codes with many worked examples and puzzles.` },
      { title: "Information Theory, From Coding to Learning", by: "Yury Polyanskiy and Yihong Wu", year: 2025, url: "https://people.lids.mit.edu/yp/homepage/data/itbook-export.pdf", note: T`A modern graduate text that connects entropy and divergence to statistics and learning.` },
    ],
  },

  problems: [
    {
      id: "sorting",
      title: "Comparisons to sort",
      level: 1,
      gen: (r) => ({ n: r.pick([5, 8, 12]) }),
      prompt: (p) => T`What is the information-theoretic lower bound $\lceil\log_2 n!\rceil$ on the worst-case number of comparisons needed to sort $n = ${p.n}$ distinct elements? Here $${p.n}! = ${N(Math.round(Math.exp(lfact(p.n))))}$.`,
      answer: { type: "number", int: true, value: (p) => Math.ceil(lfact(p.n) * LOG2E - 1e-12) },
      hints: [
        T`A comparison tree with $k$ comparisons has at most $2^k$ leaves, and it needs a different leaf for each of the $n!$ orderings.`,
        T`So find the smallest power of $2$ that is at least $n!$, using $2^{10} = 1024$.`,
      ],
      solution: (p) => T`$\log_2 ${p.n}! = ${N(lfact(p.n) * LOG2E, 4)}$, so at least $${Math.ceil(lfact(p.n) * LOG2E - 1e-12)}$ comparisons are needed. Each comparison has two outcomes, and the algorithm must distinguish all $${p.n}!$ orderings.`,
      takeaway: T`Sorting needs $\lceil\log_2 n!\rceil \approx n\log_2 n - 1.44n$ comparisons.`,
      followups: [
        {
          id: "sorting-12",
          title: "Is the bound achievable?",
          teaser: "Can you always sort with exactly that many comparisons?",
          level: 2,
          prompt: () => T`For $n = 12$ the bound is $\lceil\log_2 12!\rceil = 29$. Can $12$ elements always be sorted with $29$ comparisons?`,
          answer: { type: "choice", options: () => ["Yes", "No, 30 are needed", "No, 36 are needed", "Unknown"], correct: () => 1, why: ["Exhaustive computer search showed otherwise.", null, T`Merge insertion (Ford–Johnson) uses $30$.`, "It was settled by computer search."] },
          hints: [
            T`The counting bound assumes every comparison splits the remaining orderings exactly in half, which isn't always possible.`,
            T`This case was settled by an exhaustive computer search, and merge insertion uses $30$.`,
          ],
          solution: () => T`No. The minimum is $30$, established by exhaustive computer search (Wells, 1965). The bound $\lceil\log_2 n!\rceil$ is achieved for every $n \le 11$, but not for $n = 12$. Ford–Johnson merge insertion is optimal or nearly so for small $n$, and asymptotically every good algorithm uses $n\log_2 n - \Theta(n)$ comparisons.`,
          takeaway: "Information lower bounds can be off by one even for tiny inputs.",
        },
      ],
    },

    {
      id: "huffman",
      title: "Entropy of a skewed source",
      level: 1,
      prompt: () => T`A source emits A with probability $\tfrac12$, B with $\tfrac14$, and C, D with $\tfrac18$ each. What is its entropy in bits?`,
      answer: { type: "number", tol: 0.001, value: () => 1.75 },
      hints: [
        T`Compute $\sum p\log_2\frac1p$.`,
        T`$\log_2\frac1p$ is $1$ for A, $2$ for B, and $3$ for C and D.`,
      ],
      solution: () => T`$\tfrac12\cdot1 + \tfrac14\cdot2 + 2\cdot\tfrac18\cdot3 = 1.75$ bits. The Huffman code A = 0, B = 10, C = 110, D = 111 has average length exactly $1.75$. When every probability is a power of $\tfrac12$, giving each symbol $\log_2\frac1p$ bits makes the code perfect.`,
      takeaway: "For powers-of-two probabilities, Huffman achieves the entropy exactly.",
      followups: [
        {
          id: "huffman-biased",
          title: "A biased coin",
          teaser: "Now a source where Huffman struggles.",
          level: 2,
          prompt: () => T`A coin lands heads with probability $0.9$. What is its entropy in bits per flip? Any symbol-by-symbol prefix code needs $1$ bit per flip.`,
          answer: { type: "number", approx: true, tol: 0.005, value: () => h2(0.9) },
          hints: [
            T`$h(0.9) = 0.1\log_2\frac{1}{0.1} + 0.9\log_2\frac{1}{0.9}$.`,
            T`Use $\log_2 10 \approx 3.32$ and $\log_2\frac1{0.9} \approx 0.152$.`,
          ],
          solution: () => T`$h(0.9) = 0.1\cdot 3.32 + 0.9\cdot 0.152 \approx 0.469$ bits. A per-symbol code wastes more than half its bits, because each codeword must be at least $1$ bit long.`,
          takeaway: "Per-symbol codes can't beat 1 bit per symbol, however predictable the source.",
        },
        {
          id: "huffman-pairs",
          title: "Coding pairs",
          teaser: "Code two flips at a time.",
          level: 2,
          prompt: () => T`Code pairs of flips instead. HH, HT, TH and TT have probabilities $0.81, 0.09, 0.09, 0.01$, and Huffman gives them lengths $1, 2, 3, 3$. How many bits per flip is that?`,
          answer: { type: "number", tol: 0.003, value: () => (0.81 + 0.18 + 0.27 + 0.03) / 2 },
          hints: [
            T`The expected codeword length per pair is $\sum_i p_i\ell_i$.`,
            T`Each codeword covers two flips, so divide by $2$.`,
          ],
          solution: () => T`$\frac{0.81\cdot1 + 0.09\cdot2 + 0.09\cdot3 + 0.01\cdot3}{2} = \frac{1.29}{2} = 0.645$ bits per flip, down from $1$. Blocks of $k$ flips get within $\frac1k$ bit per flip of the entropy $0.469$, and arithmetic coding gets there without building huge blocks.`,
          takeaway: T`Block coding amortizes the 1-bit overhead, since $H \le L/k < H + 1/k$.`,
        },
      ],
    },

    {
      id: "coins",
      title: "Twelve coins and a balance",
      level: 2,
      gen: (r) => ({ n: r.pick([12, 13, 39]) }),
      prompt: (p) => T`Among $${p.n}$ coins one is fake, either heavier or lighter than the others. With a balance scale (three outcomes per weighing), you must identify the fake <b>and</b> whether it is heavy or light. What lower bound on the number of weighings does counting give?`,
      answer: { type: "number", int: true, value: (p) => Math.ceil(Math.log(2 * p.n) / Math.log(3) - 1e-12) },
      hints: [
        (p) => T`There are $2\cdot ${p.n} = ${2 * p.n}$ possible answers, since each coin could be heavy or light.`,
        T`$k$ weighings have at most $3^k$ outcome sequences. Find the smallest $k$ with $3^k$ at least the number of answers.`,
      ],
      solution: (p) => T`You must distinguish $${2 * p.n}$ cases, and $k$ weighings produce at most $3^k$ outcome sequences, so $3^k \ge ${2 * p.n}$ and $k \ge \lceil\log_3 ${2 * p.n}\rceil = ${Math.ceil(Math.log(2 * p.n) / Math.log(3) - 1e-12)}$. ${p.n === 12 ? "Three weighings really do suffice for 12 coins, which is a classic puzzle." : p.n === 13 ? T`For $13$ coins the bound says $3$, but $3$ weighings are <i>not</i> enough. $26 \le 27$ leaves almost no slack, and the first weighing can't split the cases evenly. The counting bound isn't always tight.` : T`For $39$ coins, $4$ weighings do suffice, and $39$ is the most possible, as the follow-up shows.`}`,
      takeaway: T`At least $\lceil\log_3(\#\text{cases})\rceil$ weighings are needed.`,
      followups: [
        {
          id: "coins-max",
          title: "The most coins for four weighings",
          teaser: "Push the counting bound. How many coins could 4 weighings handle?",
          level: 2,
          prompt: () => T`With $4$ weighings, the counting bound allows at most how many coins, if you must find the fake and whether it's heavy or light?`,
          answer: { type: "number", int: true, value: () => 40 },
          hints: [T`Each coin can be the fake in two ways, so there are $2N$ cases, and $4$ weighings give at most $3^4 = 81$ outcomes.`],
          solution: () => T`$2N \le 81$ gives $N \le 40$. The truth is $39$. Look at the first weighing, with $k$ coins in each pan. Each tipping outcome leaves $2k$ possible cases and balancing leaves $2(N - 2k)$, and each must be at most $3^3 = 27$ for the remaining three weighings. So $k \le 13$ and $N - 2k \le 13$, giving $N \le 39$. The general answer is $\frac{3^k - 3}{2}$, which is $12$ for $k = 3$ and $39$ for $k = 4$. The information bound gets within one of the truth, because outcome classes come in even sizes and can't fill $3^k$ exactly.`,
          takeaway: "Counting bounds are usually close, not always exact.",
        },
      ],
    },

    {
      id: "subset",
      title: "Naming a subset",
      level: 2,
      prompt: () => T`How many bits does it take to specify a $10$-element subset of $\{1, \dots, 1000\}$? That is, estimate $\log_2\binom{1000}{10}$.`,
      answer: { type: "number", approx: true, tol: 0.01, value: () => logChoose(1000, 10) * LOG2E, traps: [{ value: () => 10 * Math.log2(1000), say: T`That's for an ordered list of $10$ elements (with repetition allowed). A set doesn't record order, so subtract $\log_2 10!$.` }] },
      hints: [
        T`For $k \ll n$, $\binom{n}{k} \approx \frac{n^k}{k!}$.`,
        T`$\log_2 1000^{10} = 10\log_2 1000 \approx 99.7$, and $10! \approx 3.6\times 10^6 \approx 2^{21.8}$.`,
      ],
      solution: () => T`$\log_2\frac{1000^{10}}{10!} \approx 99.7 - 21.8 = 77.9$, and the exact value is $${N(logChoose(1000, 10) * LOG2E, 4)}$. Listing the elements costs $10\log_2 1000 \approx 99.7$ bits, so forgetting the order saves $\log_2 10! \approx 22$ bits. In general $\log_2\binom nk \approx k\log_2\frac nk + k\log_2 e$.`,
      takeaway: T`$\log_2\binom nk \approx k\log_2(en/k)$ for small $k$.`,
      followups: [
        {
          id: "subset-source",
          title: "Not knowing the count",
          teaser: T`A random string with about ten $1$s.`,
          level: 2,
          prompt: () => T`A source emits $1000$ independent bits, each $1$ with probability $0.01$, so about ten of them are $1$s. How many bits per block of $1000$ does the best compressor need, on average?`,
          answer: { type: "number", approx: true, tol: 0.01, value: () => 1000 * h2(0.01), traps: [{ value: () => logChoose(1000, 10) * LOG2E, say: T`That's for exactly ten $1$s. Here the number of $1$s varies too.` }] },
          hints: [
            T`The answer is the entropy of the block, $1000\,h(0.01)$, where $h(p) = p\log_2\frac1p + (1-p)\log_2\frac1{1-p}$.`,
            T`$0.01\log_2 100 \approx 0.0664$ and $0.99\log_2\frac1{0.99} \approx 0.0144$.`,
          ],
          solution: () => T`The entropy is $1000\,h(0.01) \approx 1000(0.0664 + 0.0144) \approx ${N(1000 * h2(0.01), 3)}$ bits, about $3$ more than naming a $10$-element subset. Those extra bits pay for the number of $1$s, which is no longer fixed at $10$ but spread out like a $\Poi(10)$ count. Read the other way, $\log_2\binom{n}{k} \approx n\,h(k/n)$ is off by about $\tfrac12\log_2(2\pi n\alpha(1-\alpha)) \approx 3$ bits here. It is fine for exponents but not for exact bit counts.`,
          takeaway: T`$\binom{n}{\alpha n} = 2^{nh(\alpha)}/\Theta(\sqrt n)$, and the missing bits are the cost of the count.`,
        },
      ],
    },

    {
      id: "channel",
      title: "A noisy channel",
      level: 2,
      prompt: () => T`A binary symmetric channel flips each transmitted bit independently with probability $0.11$. With the best possible long codes, about how many channel uses does it take to reliably send $1000$ bits of information?`,
      answer: { type: "number", approx: true, tol: 0.02, value: () => 1000 / (1 - h2(0.11)), traps: [{ value: () => 1000 / 0.89, say: T`Losing $11\%$ of the bits would cost that much if you knew which ones. Flips hide where they happened, which costs more.` }] },
      hints: [
        T`Each use can carry at most the capacity, $1 - h(0.11)$ bits, where $h$ is the binary entropy.`,
        T`$h(0.11) = 0.11\log_2\frac1{0.11} + 0.89\log_2\frac1{0.89} \approx 0.35 + 0.15$.`,
      ],
      solution: () => T`The capacity is about $0.5$ bits per use, so it takes about $2000$ uses, a rate of $\tfrac12$. Shannon's theorem says any rate below capacity is achievable with error probability going to $0$ (using long codes), and no rate above it is. Contrast this with repetition codes, whose rate $1/k$ must go to $0$ to drive the error to $0$. Good codes get vanishing error at a fixed positive rate.`,
      takeaway: T`Capacity $1 - h(p)$ is the best rate for reliable communication.`,
      followups: [
        {
          id: "erasure",
          title: "Erasures instead of flips",
          teaser: "What if bits are lost instead of flipped?",
          level: 1,
          prompt: () => T`A binary erasure channel replaces each bit with "?" with probability $0.5$, and the receiver knows which bits were erased. What is its capacity in bits per use?`,
          answer: { type: "number", tol: 0.005, value: () => 0.5 },
          hints: [
            T`Each use delivers the bit intact with probability $\tfrac12$, and otherwise delivers a known blank.`,
            T`The capacity is the fraction of bits that get through, $1 - \eps$.`,
          ],
          solution: () => T`$1 - \eps = 0.5$, since on average half the bits arrive intact and you know which. Erasing half the bits costs the same as flipping $11\%$ of them. A flip is worse than an erasure because you don't know where it happened.`,
          visual: (el) => curves(el, {
            x: { min: 0, max: 0.5, label: "flip probability p, or erasure probability ε" },
            y: { min: 0, max: 1.02, label: "capacity (bits per use)" },
            fns: [
              { label: "binary symmetric, 1 − h(p)", color: "var(--s1)", f: (x) => 1 - h2(x) },
              { label: "binary erasure, 1 − ε", color: "var(--s2)", f: (x) => 1 - x },
            ],
            marks: [{ type: "point", x: 0.11, y: 1 - h2(0.11), color: "var(--s1)" }, { type: "point", x: 0.5, y: 0.5, color: "var(--s2)" }],
          }),
          takeaway: T`Erasures are cheaper than errors, with capacity $1 - \eps$ against $1 - h(p)$.`,
        },
      ],
    },
    {
      id: "cascade",
      title: "Two noisy channels in a row",
      level: 2,
      prompt: () => T`A bit passes through two independent binary symmetric channels in a row, each flipping it with probability $0.1$. What is the capacity of the combined channel, in bits per use?`,
      answer: {
        type: "number",
        value: () => 1 - h2(0.18),
        traps: [
          { value: () => (1 - h2(0.1)) ** 2, say: "Capacities don't multiply. Find the combined channel's flip probability." },
          { value: () => 1 - h2(0.2), say: "Flip probabilities don't add. Two flips cancel each other." },
        ],
      },
      hints: [T`The combined channel flips the bit when exactly one of the two channels flips it.`, T`That's a binary symmetric channel with $p = 2\cdot0.1\cdot0.9 = 0.18$, and $h(0.18) \approx 0.68$.`],
      solution: () => T`The combined channel is a BSC with crossover $0.18$, so its capacity is $1 - h(0.18) \approx ${N(1 - h2(0.18), 3)}$ bits per use, well below the $1 - h(0.1) \approx 0.53$ of either channel alone. That's the data processing inequality at work, since post-processing can't add information. Relays that decode and re-encode, rather than forward the noisy bit, avoid this loss.`,
      takeaway: T`Cascading channels composes their noise, here flip probability $2p(1 - p)$.`,
    },
    {
      id: "fano",
      title: "How much information to guess right?",
      level: 3,
      prompt: () => T`A secret $X$ is uniform over $1024$ values. From an observation $Y$ you must guess $X$ correctly with probability at least $0.9$. At least how many bits of mutual information $I(X; Y)$ must $Y$ carry?`,
      answer: {
        type: "number", approx: true, tol: 0.01,
        value: () => 10 - h2(0.1) - 0.1 * Math.log2(1023),
        traps: [{ value: () => 9, say: "Information isn't proportional to the success probability. Use Fano's inequality." }, { value: () => 10, say: "You may err 10% of the time, which saves more than nothing." }],
      },
      hints: [T`Fano's inequality says any guess with error probability $P_e$ has $H(X\mid Y) \le h(P_e) + P_e\log_2(M - 1)$, for $M$ possible values.`, T`And $I(X; Y) = H(X) - H(X\mid Y) = 10 - H(X\mid Y)$, with $h(0.1) \approx 0.469$.`],
      solution: () => T`$I(X; Y) \ge 10 - h(0.1) - 0.1\log_2 1023 \approx 10 - 0.469 - 1.000 = 8.53$ bits. Fano is how information theory proves lower bounds for estimation, learning and communication. Show that the observations carry too little information, and no algorithm can succeed with high probability.`,
      takeaway: T`By Fano, succeeding with probability $1 - P_e$ among $M$ values needs about $(1 - P_e)\log M$ bits.`,
    },
  ],
};
