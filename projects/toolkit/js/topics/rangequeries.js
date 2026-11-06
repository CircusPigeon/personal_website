import { rng as makeRng } from "../num.js?v=4bde1b1e29d3";
import { fmtTex as N } from "../format.js?v=4bde1b1e29d3";
import { controls, stats, div } from "../widgets.js?v=4bde1b1e29d3";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";
const popcount = (x) => { let c = 0; while (x) { c += x & 1; x >>>= 1; } return c; };
const low = (i) => i & -i;

// The fewest segment tree blocks covering [i, j] in a tree over 1..n, n a power of 2.
function blocks(lo, hi, i, j) {
  if (j < lo || hi < i) return 0;
  if (i <= lo && hi <= j) return 1;
  const mid = (lo + hi) >> 1;
  return blocks(lo, mid, i, j) + blocks(mid + 1, hi, i, j);
}
const maxBlocks = new Map();
function mostBlocks(n) {
  if (!maxBlocks.has(n)) {
    let best = 0;
    for (let i = 1; i <= n; i++) for (let j = i; j <= n; j++) best = Math.max(best, blocks(1, n, i, j));
    maxBlocks.set(n, best);
  }
  return maxBlocks.get(n);
}
const ARR = [4, 7, 2, 9, 5, 8, 1, 6];
const minCount = (v) => { let c = 0; for (let i = 0; i < ARR.length; i++) for (let j = i; j < ARR.length; j++) if (Math.min(...ARR.slice(i, j + 1)) === v) c++; return c; };

export default {
  id: "rangequeries",
  name: "Range queries",
  short: "Range queries",
  area: "ds",
  blurb: "Prefix sums, sparse tables, Fenwick trees and segment trees, monotonic stacks, and the Cartesian tree that turns range minimum into lowest common ancestor.",
  seeAlso: ["searchtrees", "strings", "structures"],
  learn: {
    intro: T`Take an array of numbers $a_1, \dots, a_n$. A **range query** asks about a contiguous stretch $a_i, \dots, a_j$, such as its sum or its minimum. For example, in the array $5, 2, 7, 1, 3$, the range from position $2$ to position $4$ has sum $10$ and minimum $1$. A range query structure does some work up front so that every later query is faster than scanning.

    Two properties of the operation decide which structures work. A sum can be undone, so a range sum is the difference of two **prefix sums**, where the prefix sum $S_j$ is $a_1 + \cdots + a_j$. A minimum can't be undone, but it doesn't mind overlap, since counting an entry twice doesn't change it. So prefix sums answer range sums in $O(1)$ time, and **sparse tables** answer range minimums in $O(1)$ time by covering the range with two overlapping blocks.

    When the array changes, **Fenwick trees** and **segment trees** take over. They store the sums or minimums of at most $2n$ blocks, chosen so that every range is a union of $O(\log n)$ blocks and every position lies in $O(\log n)$ blocks. Then queries and updates both take $O(\log n)$ time.`,
    facts: [
      { name: "Prefix sums", tex: T`$$a_i + \cdots + a_j = S_j - S_{i-1}$$`, when: T`Here $S_j = a_1 + \cdots + a_j$ and $S_0 = 0$, all computed in one pass. The same works for any operation that can be undone, such as XOR.` },
      { name: "Sparse tables", tex: T`$$\min_{i \le k \le j}a_k = \min\big(M_r(i),\ M_r(j - 2^r + 1)\big)$$`, when: T`$M_r(i)$ is the minimum of the $2^r$ entries starting at position $i$, stored for every $i$ and every $r \le \log_2n$, and $r = \lfloor\log_2(j - i + 1)\rfloor$. That's $O(n\log n)$ space and $O(1)$ time per query.` },
      { name: "Fenwick trees", tex: T`$$F(i) = a_{i - \operatorname{low}(i) + 1} + \cdots + a_i$$`, when: T`Here $\operatorname{low}(i)$ is the largest power of $2$ dividing $i$, so $\operatorname{low}(12) = 4$ since $12 = 1100_2$. A prefix sum adds $F$ at $j$, $j - \operatorname{low}(j)$, and so on down to $0$. An update changes $F$ at $i$, $i + \operatorname{low}(i)$, and so on up to $n$. Both take $O(\log n)$ steps.` },
      { name: "Segment trees", tex: T`$$\text{blocks per query} \le 2\lceil\log_2n\rceil$$`, when: T`The root's block is the whole array, and each node's two children split its block in half. With lazy updates, adding a number to every entry of a range also takes $O(\log n)$ time.` },
      { name: "Monotonic stacks", tex: T`$$\text{pushes} + \text{pops} \le 2n$$`, when: T`Scan the array with a stack of positions whose values increase, popping the larger ones before each push. The entry left below a new position is its nearest smaller value to the left.` },
      { name: "Range minimum is lowest common ancestor", tex: T`$$\operatorname{RMQ}(i, j) = \operatorname{LCA}(i, j)$$`, when: T`$\operatorname{RMQ}(i, j)$ is the position of the minimum of $a_i, \dots, a_j$. The Cartesian tree of the array has the position of the minimum at its root, and the Cartesian trees of the two sides as its subtrees. Both problems take $O(n)$ preprocessing and $O(1)$ time per query.` },
    ],
    sections: [
      {
        title: "Worked example, a segment tree on eight entries",
        body: T`Take $a = 5, 2, 7, 1, 3, 6, 4, 8$. The root covers positions $1$ to $8$, its children cover $1$ to $4$ and $5$ to $8$, the next level covers pairs, and the leaves are single entries. Every node stores the sum and the minimum of its block. For example, the block of positions $5$ to $8$ has sum $21$ and minimum $3$.

        To answer the range from $2$ to $7$, start at the root and split.
        <ul>
          <li>The root's block sticks out on both sides, so visit both children.</li>
          <li>On the left, $1$ to $4$ sticks out, so go down. The pair $1$ to $2$ sticks out too, and the leaf $2$ fits. The pair $3$ to $4$ fits entirely, so stop there.</li>
          <li>On the right, the pair $5$ to $6$ fits, and of the pair $7$ to $8$ only the leaf $7$ fits.</li>
        </ul>
        The range is the union of the blocks $\{2\}$, $\{3, 4\}$, $\{5, 6\}$ and $\{7\}$. The sum is $2 + 8 + 9 + 4 = 23$ and the minimum is $\min(2, 1, 3, 4) = 1$, each read off four stored values. Changing $a_4$ changes the four blocks that contain position $4$, one on each level, which are $\{4\}$, $\{3, 4\}$, $1$ to $4$, and the root.`,
      },
      {
        title: "Prefix sums and sparse tables",
        body: T`Prefix sums extend to grids. Let $S(x, y)$ be the sum of the entries in rows $1$ to $x$ and columns $1$ to $y$. Then any rectangle's sum takes four of these, by inclusion and exclusion.

        A **sparse table** stores, for each power of two $2^r$ up to $n$, the minimum of every block of length $2^r$. A range of length $L$ is covered by two blocks of length $2^r$, the largest power of two at most $L$, one starting at the left end and one ending at the right end. For example, a range of length $13$ is covered by two blocks of length $8$ that overlap in $3$ entries. Overlap doesn't matter for a minimum, so a query takes two lookups. Operations like this, where combining a value with itself changes nothing, are called **idempotent**.`,
      },
      {
        title: "Fenwick trees",
        body: T`A Fenwick tree is an array $F(1), \dots, F(n)$ in which $F(i)$ stores the sum of the $\operatorname{low}(i)$ entries ending at position $i$. For example, $F(12)$ is $a_9 + a_{10} + a_{11} + a_{12}$, and $F(13)$ is just $a_{13}$, since $13$ is odd.

        To compute $S_{13}$, add $F(13)$, subtract the lowest power of two to get to $12$, add $F(12)$, go on to $8$, add $F(8)$, and stop at $0$. The blocks $a_{13}$, then $a_9$ to $a_{12}$, then $a_1$ to $a_8$ cover the prefix exactly, one for each $1$ bit of $13$. To add to $a_5$, go the other way, adding the lowest power of two each time, and change $F(5)$, $F(6)$, $F(8)$ and $F(16)$, which are exactly the nodes whose blocks contain position $5$. In code, $\operatorname{low}(i)$ is the bitwise AND of $i$ and $-i$, so the whole structure is a few lines long.`,
      },
      {
        title: "Segment trees and lazy updates",
        body: T`On each level of a segment tree, a range can only partly overlap the blocks at its two ends. The blocks in between are used whole, and two whole blocks that share a parent would be replaced by the parent. So a query uses at most two blocks per level. Segment trees work for any operation that combines two halves, such as sums, minimums, counts or products of matrices, while Fenwick trees need an operation that can be undone, because they subtract prefixes.

        Range updates use **lazy propagation**. To add $x$ to every entry from $i$ to $j$, mark the $O(\log n)$ covering blocks with a pending addition of $x$, fix their stored values, and only pass the addition down to a block's children when a later operation has to look inside it.`,
      },
      {
        title: "Monotonic stacks and the Cartesian tree",
        body: T`To find the nearest smaller value to the left of every position, scan left to right with a stack. When a new value arrives, pop every larger value off the stack. Those can never be the answer again, since the new value is both smaller and closer. What's left on top is the answer, and then the new value is pushed. For the array $6, 3, 8, 5, 9$, the value $5$ pops the $8$ and finds the $3$. Each position is pushed once and popped at most once, so the scan takes $O(n)$ time.

        The **Cartesian tree** of an array puts the position of the minimum at the root, with the Cartesian trees of the parts on either side as its subtrees. For $6, 3, 8, 5, 9$ the root is the $3$, its left child is the $6$, and its right subtree has the $5$ on top with children $8$ and $9$. The minimum of a range sits at the lowest common ancestor of its two ends, the deepest node with both of them in its subtree. The same stack scan builds the tree in linear time, and lowest common ancestors take $O(1)$ time after $O(n)$ preprocessing, so range minimums do too.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Off by one.</b> A range sum is $S_j - S_{i-1}$, not $S_j - S_i$, which drops $a_i$.</li>
          <li><b>Overlap counts twice.</b> A sparse table gives wrong sums, products and XORs, because the shared entries are combined twice.</li>
          <li><b>Fenwick trees start at $1$.</b> Since $\operatorname{low}(0) = 0$, a loop that reaches index $0$ never moves.</li>
          <li><b>Push pending updates first.</b> In a lazy segment tree, an operation that goes below a marked block must pass the mark down before it reads the children.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "How a segment tree covers a range",
      caption: T`Each bar is a block of the tree, with its sum or minimum written on it, and the bottom row is the array itself. Pick a range, and the highlighted blocks are the ones the query uses. The lighter ones are visited on the way down but stick out of the range. However the range is chosen, no level ever uses more than two blocks.`,
      mount(el) {
        const r = makeRng(9), n = 16;
        let a, i = 2, j = 13, op = "sum";
        const fresh = () => { a = Array.from({ length: n }, () => r.int(1, 9)); };
        controls(el, [
          { id: "i", type: "range", label: "from", min: 1, max: n, step: 1, value: i, fmt: (v) => `${v}` },
          { id: "j", type: "range", label: "to", min: 1, max: n, step: 1, value: j, fmt: (v) => `${v}` },
          { id: "op", type: "seg", label: "store", options: [["sum", "sum"], ["min", "minimum"]], value: op },
          { id: "new", type: "button", label: "New values", onClick: () => { fresh(); draw(); } },
        ], (v) => { i = v.i; j = v.j; op = v.op; draw(); });
        const box = div(el, "");
        const st = stats(el, [{ id: "b", label: "Blocks used" }, { id: "v", label: "Nodes visited" }, { id: "ans", label: "Answer" }]);
        function draw() {
          const lo = Math.min(i, j), hi = Math.max(i, j);
          const f = op === "sum" ? (x, y) => x + y : Math.min;
          const val = (s, e) => a.slice(s - 1, e).reduce(f);
          const used = [], seen = [];
          const walk = (s, e, d) => {
            if (e < lo || hi < s) return;
            if (lo <= s && e <= hi) { used.push([s, e, d]); return; }
            seen.push([s, e, d]);
            const m = (s + e) >> 1;
            walk(s, m, d + 1);
            walk(m + 1, e, d + 1);
          };
          walk(1, n, 0);
          const W = 360, rowH = 26, gap = 6, top = 4;
          const key = (s, e) => `${s},${e}`;
          const U = new Set(used.map(([s, e]) => key(s, e))), V = new Set(seen.map(([s, e]) => key(s, e)));
          let h = "";
          for (let d = 0; d <= 4; d++) {
            const len = n >> d;
            for (let s = 1; s <= n; s += len) {
              const e = s + len - 1, x = ((s - 1) / n) * W, w = (len / n) * W, y = top + d * (rowH + gap);
              const k = key(s, e), on = U.has(k), vis = V.has(k);
              const fill = on ? "var(--accent)" : vis ? "color-mix(in srgb, var(--accent) 32%, var(--card))" : "var(--card)";
              h += `<rect x="${x + 1}" y="${y}" width="${w - 2}" height="${rowH}" rx="5" style="fill:${fill};stroke:${on ? "var(--accent)" : "var(--line)"}"/>`;
              h += `<text x="${x + w / 2}" y="${y + 17}" text-anchor="middle" style="font-size:${d === 4 ? 11 : 12}px;fill:${on ? "#fff" : "var(--ink)"}">${val(s, e)}</text>`;
            }
          }
          const ly = top + 5 * (rowH + gap) + 6;
          for (let s = 1; s <= n; s++) h += `<text x="${((s - 0.5) / n) * W}" y="${ly}" text-anchor="middle" class="muted-text" style="font-size:9px">${s}</text>`;
          box.innerHTML = "";
          const svg = document.createElementNS(NS, "svg");
          svg.setAttribute("viewBox", `0 0 ${W} ${ly + 4}`);
          svg.setAttribute("class", "pic");
          svg.innerHTML = h;
          box.appendChild(svg);
          st.update({ b: `${used.length}`, v: `${used.length + seen.length}`, ans: `${val(lo, hi)}` });
        }
        fresh();
        draw();
      },
    },
    thumbs: [
      T`If the operation can be undone, reduce a range to two prefixes. If it's idempotent, cover the range with two overlapping blocks.`,
      T`For updates as well as queries, store a family of blocks such that every range is a few blocks and every position is in a few blocks.`,
      T`When an element can never matter again once a later one arrives, pop it from a stack. Each element is then handled a constant number of times.`,
      T`Answers that depend only on the relative order of a block's values depend only on its Cartesian tree, and there are few of those.`,
    ],
    uses: [
      T`<b>Counting and ranking.</b> A Fenwick tree over values counts inversions in $O(n\log n)$ time and keeps running ranks and medians of a stream.`,
      T`<b>Strings.</b> The longest common prefix of any two suffixes of a text is a range minimum over the LCP array of its suffix array.`,
      T`<b>Graphs and trees.</b> Lowest common ancestor queries, through range minimum on an Euler tour, are a basic step in tree algorithms and network routing.`,
      T`<b>Images and databases.</b> Summed-area tables, which are two-dimensional prefix sums, give constant-time box filters in graphics and in the Viola–Jones face detector, and data cubes in databases use the same idea.`,
    ],
    refs: [
      { title: "A new data structure for cumulative frequency tables", by: "Peter Fenwick", year: 1994, note: T`The paper that introduced Fenwick trees, written for adaptive data compression.` },
      { title: "The LCA problem revisited", by: "Michael Bender and Martín Farach-Colton", year: 2000, note: T`A short paper giving the simple $O(n)$ and $O(1)$ reduction between range minimum and lowest common ancestor.` },
      { title: "Advanced Data Structures, MIT 6.851", by: "Erik Demaine", year: 2012, url: "https://courses.csail.mit.edu/6.851/", note: T`The lecture on static trees covers range minimum, lowest common ancestors and the Cartesian tree reduction.` },
    ],
  },

  problems: [
    {
      id: "rect2d",
      title: "A rectangle from four prefix sums",
      level: 1,
      gen: (r) => ({ s: r.int(8, 15), a: r.int(15, 25), b: r.int(20, 30), c: r.int(30, 50) }),
      prompt: (p) => T`In a grid of numbers, $S(x, y)$ is the sum of the entries in rows $1$ to $x$ and columns $1$ to $y$. You know $S(7, 9) = ${p.s + p.a + p.b + p.c}$, $S(2, 9) = ${p.s + p.a}$, $S(7, 3) = ${p.s + p.b}$ and $S(2, 3) = ${p.s}$. What is the sum of the entries in rows $3$ to $7$ and columns $4$ to $9$?`,
      answer: { type: "number", int: true, value: (p) => p.c, traps: [{ value: (p) => p.c - p.s, say: T`That subtracts the block in rows $1$ to $2$ and columns $1$ to $3$ twice. Add it back once.` }] },
      hints: [T`Start from $S(7, 9)$ and remove the rows above the rectangle and the columns to its left. Which part did you remove twice?`],
      solution: (p) => T`Subtracting $S(2, 9)$ from $S(7, 9)$ removes rows $1$ to $2$, and subtracting $S(7, 3)$ removes columns $1$ to $3$. The corner in rows $1$ to $2$ and columns $1$ to $3$ has then been removed twice, so adding $S(2, 3)$ back gives $${p.s + p.a + p.b + p.c} - ${p.s + p.a} - ${p.s + p.b} + ${p.s} = ${p.c}$. Any rectangle takes four lookups, however big it is.`,
      takeaway: "In two dimensions a rectangle is four prefix sums, combined by inclusion and exclusion.",
    },

    {
      id: "idempotent",
      title: "When can blocks overlap?",
      level: 1,
      prompt: () => T`A sparse table answers a range query by combining the stored values of two blocks of the same length, which together cover the range and usually overlap. For which of these operations does that give the right answer?`,
      answer: {
        type: "choice",
        options: () => ["sum", "product", "XOR", "greatest common divisor"],
        correct: () => 3,
        why: [T`The entries in the overlap are counted twice.`, T`The entries in the overlap are multiplied in twice.`, T`The overlap cancels itself out, since $x \oplus x = 0$.`, null],
      },
      hints: [T`Which operation gives back the same answer when an entry is included twice?`],
      solution: () => T`Including an entry twice doesn't change a greatest common divisor, since $\gcd(x, x) = x$, so overlapping blocks are fine. Minimum, maximum, bitwise AND and OR behave the same way. Sums, products and XORs all change when entries are counted twice. Operations like gcd, where combining a value with itself gives it back, are called idempotent.`,
      takeaway: "Two overlapping blocks work exactly when the operation is idempotent, like min, max or gcd.",
      followups: [
        {
          id: "disjointblocks",
          title: "Sums without overlap",
          teaser: "Blocks end to end.",
          level: 2,
          gen: (r) => ({ L: r.pick([100, 45, 63, 200]) }),
          prompt: (p) => T`For sums, the table's blocks have to be placed end to end without overlapping. Every block has a power of two as its length. What is the fewest blocks that exactly cover a range of length $${p.L}$?`,
          answer: { type: "number", int: true, value: (p) => popcount(p.L), traps: [{ value: () => 2, say: T`Two blocks would have to overlap, unless the length is the sum of two powers of $2$.` }] },
          hints: [T`If two blocks have the same length, could one block of twice the length replace them?`, (p) => T`So the lengths are distinct powers of $2$ adding up to $${p.L}$. Write $${p.L}$ in binary.`],
          solution: (p) => T`Two blocks of the same length can be merged into one twice as long, so the fewest blocks have distinct lengths, which is the binary expansion. $${p.L} = ${p.L.toString(2)}_2$ has $${popcount(p.L)}$ ones, so $${popcount(p.L)}$ blocks. A sum query then takes $O(\log n)$ lookups instead of two, which is the Fenwick tree idea.`,
          takeaway: T`Covering without overlap takes one block per $1$ bit of the length, so $O(\log n)$ blocks.`,
          check: (p) => { const f = [0]; for (let x = 1; x <= p.L; x++) { let b = Infinity; for (let q = 1; q <= x; q *= 2) b = Math.min(b, f[x - q] + 1); f.push(b); } return { value: f[p.L], tol: 1e-9 }; },
        },
      ],
    },

    {
      id: "fenwicknode",
      title: "What a Fenwick node covers",
      level: 1,
      gen: (r) => ({ i: r.pick([40, 12, 48, 36, 80]) }),
      prompt: (p) => T`In a Fenwick tree, node $i$ stores the sum of the $\operatorname{low}(i)$ entries ending at position $i$, where $\operatorname{low}(i)$ is the largest power of $2$ dividing $i$. What is the first position that node $${p.i}$ covers?`,
      answer: { type: "number", int: true, value: (p) => p.i - low(p.i) + 1, traps: [{ value: (p) => p.i - low(p.i), say: T`That's one position too far left. The block ends at $i$ and has $\operatorname{low}(i)$ entries.` }] },
      hints: [(p) => T`Write $${p.i}$ in binary and find its lowest $1$ bit.`],
      solution: (p) => T`$${p.i} = ${p.i.toString(2)}_2$, so $\operatorname{low}(${p.i}) = ${low(p.i)}$, and the node covers the $${low(p.i)}$ positions from $${p.i - low(p.i) + 1}$ to $${p.i}$. Odd positions cover just themselves, and powers of $2$ cover the whole prefix.`,
      takeaway: T`Node $i$ covers positions $i - \operatorname{low}(i) + 1$ to $i$, a block whose length is the lowest bit of $i$.`,
      followups: [
        {
          id: "fenwickquery",
          title: "Nodes in a prefix sum",
          teaser: "Count the bits.",
          level: 1,
          gen: (r, parent) => ({ ...parent, j: r.pick([45, 63, 100, 31]) }),
          prompt: (p) => T`A prefix sum $S_j$ adds up the nodes $j$, $j - \operatorname{low}(j)$, and so on until it reaches $0$. How many nodes does $S_{${p.j}}$ add up?`,
          answer: { type: "number", int: true, value: (p) => popcount(p.j), traps: [{ value: (p) => Math.floor(Math.log2(p.j)) + 1, say: T`That's the number of bits. Only the $1$ bits cost a step.` }] },
          hints: [T`Subtracting $\operatorname{low}(j)$ clears the lowest $1$ bit of $j$.`],
          solution: (p) => { const path = []; for (let x = p.j; x > 0; x -= low(x)) path.push(x); return T`Each step clears one $1$ bit, and $${p.j} = ${p.j.toString(2)}_2$ has $${popcount(p.j)}$ of them. The nodes are $${path.join(", ")}$, and their blocks tile positions $1$ to $${p.j}$ exactly.`; },
          takeaway: T`A Fenwick prefix sum uses one node per $1$ bit of the index, at most $\log_2n + 1$.`,
          check: (p) => { let c = 0; for (let x = p.j; x > 0; x -= low(x)) c++; return { value: c, tol: 1e-9 }; },
        },
      ],
    },

    {
      id: "segmax",
      title: "The worst range for a segment tree",
      level: 2,
      gen: (r) => ({ n: r.pick([16, 256, 1024]) }),
      prompt: (p) => T`A segment tree on positions $1$ to $${p.n}$ has a root covering every position, and each node's two children cover the two halves of its block. A query uses the fewest blocks whose union is exactly the range. What is the most blocks any range can need?`,
      answer: {
        type: "number", int: true,
        value: (p) => 2 * Math.log2(p.n) - 2,
        traps: [{ value: (p) => 2 * Math.log2(p.n), say: "Close, but the top two levels can't each give two blocks." }],
      },
      hints: [
        T`On a given level, which blocks can a range use? Two whole blocks with the same parent would be replaced by the parent.`,
        T`The root only counts for the whole array. What about the two blocks on the level below it?`,
        (p) => T`Try the range from position $2$ to position $${p.n - 1}$.`,
      ],
      solution: (p) => { const k = Math.log2(p.n); return T`On each level a range uses at most two blocks, one at each end, since any two blocks between them that share a parent would be replaced by the parent. The root is used only by the whole array, and a range that uses one of the two blocks below the root gets at most one block on each lower level. So the most is two blocks on each of the levels with blocks of size $${p.n / 4}$ down to $1$, which is $2(${k} - 1) = ${2 * k - 2}$. The range from $2$ to $${p.n - 1}$ needs exactly that many, with one block of each size on each side.`; },
      takeaway: T`A segment tree query uses at most two blocks per level, $2\log_2n - 2$ in all.`,
      check: (p) => ({ value: mostBlocks(p.n), tol: 1e-9 }),
    },

    {
      id: "subarraymin",
      title: "Subarrays with a given minimum",
      level: 2,
      gen: (r) => ({ v: r.pick([2, 5, 1]) }),
      prompt: (p) => T`In the array $4, 7, 2, 9, 5, 8, 1, 6$, how many contiguous subarrays have minimum $${p.v}$?`,
      answer: { type: "number", int: true, value: (p) => minCount(p.v), traps: [{ value: () => 1, say: "Many subarrays can share the same minimum." }] },
      hints: [
        (p) => T`A subarray has minimum $${p.v}$ exactly when it contains the $${p.v}$ and no smaller value. How far can it stretch on each side?`,
        T`Find the nearest smaller value to the left and to the right. The start and the end can then be chosen independently.`,
      ],
      solution: (p) => {
        const k = ARR.indexOf(p.v);
        let L = k - 1; while (L >= 0 && ARR[L] > p.v) L--;
        let R = k + 1; while (R < ARR.length && ARR[R] > p.v) R++;
        const left = L < 0 ? T`Nothing to the left is smaller, so a subarray can start at any of positions $1$ to $${k + 1}$` : T`The nearest smaller value on the left is the $${ARR[L]}$ at position $${L + 1}$, so a subarray can start at positions $${L + 2}$ to $${k + 1}$`;
        const right = R >= ARR.length ? T`nothing to the right is smaller, so it can end at positions $${k + 1}$ to $8$` : T`the nearest smaller value on the right is the $${ARR[R]}$ at position $${R + 1}$, so it can end at positions $${k + 1}$ to $${R}$`;
        return T`${left}, which is $${k - L}$ choices, and ${right}, which is $${R - k}$ choices. That gives $${k - L} \cdot ${R - k} = ${minCount(p.v)}$ subarrays. A monotonic stack finds the nearest smaller value on both sides of every position in $O(n)$ total, so the same count for every value, and the sum of all subarray minimums, takes linear time.`;
      },
      takeaway: "A value is the minimum of every subarray that stays between its nearest smaller neighbours, so count the choices of start and end separately.",
      check: (p) => ({ value: minCount(p.v), tol: 1e-9 }),
      followups: [
        {
          id: "stackops",
          title: "The cost of the stack",
          teaser: "Many pops at once, few overall.",
          level: 1,
          prompt: () => T`A monotonic stack scans $10^6$ values once. For each new value it pops every position with a larger value, then pushes the new position. At most how many pushes and pops are there in total?`,
          answer: { type: "number", value: () => 2e6, traps: [{ value: () => 1e12, say: "That pops the whole stack at every step. Each position can only be popped once." }] },
          hints: [T`Follow one position. How many times can it be pushed, and how many times popped?`],
          solution: () => T`Each position is pushed once and popped at most once, so there are at most $2 \cdot 10^6$ operations. One step can pop many positions, but those positions are gone for good. It's the same charging argument as a queue built from two stacks.`,
          takeaway: "Charge each pop to the position it removes. Each position is removed at most once.",
        },
      ],
    },

    {
      id: "catalanblocks",
      title: "How many block tables?",
      level: 3,
      prompt: () => T`The fastest range minimum structures cut the array into short blocks and precompute, for every block, the position of the minimum of every range inside it. Two blocks can share one table if every range inside them has its minimum at the same position. Among all blocks of length $4$ with distinct values, how many different tables are needed?`,
      answer: {
        type: "number", int: true,
        value: () => 14,
        traps: [
          { value: () => 24, say: T`Different orderings of the values can give the same answer to every query, such as $1, 3, 2, 4$ and $1, 4, 2, 3$.` },
          { value: () => 4, say: "That's just the possible positions of the overall minimum. The smaller ranges inside matter too." },
        ],
      },
      hints: [
        T`The answers depend only on comparisons between the values. Which structure records exactly the comparisons that matter for range minimums?`,
        T`Two blocks have the same answers exactly when they have the same Cartesian tree shape. The answer for the whole block is the root, and the answers on each side of it give the subtrees.`,
        T`Count binary tree shapes with $4$ nodes. The root takes one of the $4$ positions, and each side is a smaller shape.`,
      ],
      solution: () => T`The minimum of positions $i$ to $j$ is the lowest common ancestor of $i$ and $j$ in the Cartesian tree, so the tree's shape determines every answer. The answers also determine the shape, since the whole block's answer is the root, and the answers on the two sides build the subtrees. So the tables match the binary tree shapes with $4$ nodes. Writing $C_k$ for the number of shapes with $k$ nodes, $C_4 = C_0C_3 + C_1C_2 + C_2C_1 + C_3C_0 = 5 + 2 + 2 + 5 = 14$, the fourth Catalan number. Catalan numbers are below $4^k$, so blocks of length $\frac14\log_2n$ need at most $\sqrt n$ tables in all, each tiny. That's how range minimum gets $O(n)$ preprocessing and $O(1)$ queries.`,
      takeaway: "Blocks with the same Cartesian tree shape answer every range minimum the same way, and there are only Catalan-many shapes.",
      check: () => {
        const tables = new Set();
        const perm = (arr, k) => {
          if (k === arr.length) {
            const ans = [];
            for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) { let m = i; for (let q = i; q <= j; q++) if (arr[q] < arr[m]) m = q; ans.push(m); }
            tables.add(ans.join(","));
            return;
          }
          for (let i = k; i < arr.length; i++) { [arr[k], arr[i]] = [arr[i], arr[k]]; perm(arr, k + 1); [arr[k], arr[i]] = [arr[i], arr[k]]; }
        };
        perm([1, 2, 3, 4], 0);
        return { value: tables.size, tol: 1e-9 };
      },
    },

    {
      id: "fenwickavg",
      title: "The average cost of a Fenwick update",
      level: 3,
      prompt: () => T`A Fenwick tree on positions $1$ to $1024$ handles an update at position $i$ by changing the nodes $i$, $i + \operatorname{low}(i)$, and so on while they're at most $1024$. Averaged over all $1024$ positions, how many nodes does an update change?`,
      answer: {
        type: "number", approx: true,
        value: () => 6,
        traps: [
          { value: () => 11, say: T`That's the worst case, an update at position $1$. Most positions do much better.` },
          { value: () => 5, say: "That's the average for a prefix query. Updates climb the other way and pass one more node." },
        ],
      },
      hints: [
        T`An update at $i$ changes node $m$ exactly when $m$'s block contains $i$. So the total over all positions is the total size of all the blocks.`,
        T`Node $m$'s block has $\operatorname{low}(m)$ entries. How many $m$ from $1$ to $1024$ have $\operatorname{low}(m) = 1$, how many have $\operatorname{low}(m) = 2$, and so on?`,
      ],
      solution: () => T`Counting the pairs of a position and a node containing it two ways, the total over all updates is $\sum_m\operatorname{low}(m)$. There are $512$ values of $m$ with $\operatorname{low}(m) = 1$, $256$ with $\operatorname{low}(m) = 2$, and in general $2^{9-r}$ with $\operatorname{low}(m) = 2^r$ for $r$ up to $9$, so each of those ten groups adds up to $512$. With $\operatorname{low}(1024) = 1024$ the total is $10 \cdot 512 + 1024 = 6144$, and the average is $\frac{6144}{1024} = 6$, which is $\frac12\log_2n + 1$. So the typical update is about half the worst case.`,
      takeaway: "Double counting turns an average over positions into a sum over nodes, here the total size of all the blocks.",
      check: () => { let s = 0; for (let i = 1; i <= 1024; i++) for (let m = i; m <= 1024; m += low(m)) s++; return { value: s / 1024, tol: 1e-9 }; },
      followups: [
        {
          id: "fenwickqavg",
          title: "And the average query",
          teaser: "Bits again.",
          level: 1,
          prompt: () => T`A prefix sum $S_j$ adds up one node per $1$ bit of $j$. Averaged over $j$ from $1$ to $1024$, about how many nodes is that?`,
          answer: { type: "number", approx: true, value: () => 5121 / 1024, traps: [{ value: () => 10, say: T`That's the number of bits. On average only half of them are $1$.` }] },
          hints: [T`Over the numbers $0$ to $1023$, each of the ten bits is $1$ exactly half the time.`],
          solution: () => T`Over $0$ to $1023$ each of the ten bits is $1$ half the time, which is $5$ bits on average. Swapping $0$ for $1024$, which has a single $1$ bit, changes almost nothing, so the average is $\frac{5121}{1024} \approx 5$. Queries average $\frac12\log_2n$ and updates $\frac12\log_2n + 1$.`,
          takeaway: T`A Fenwick prefix sum uses about $\frac12\log_2n$ nodes on average.`,
          check: () => { let s = 0; for (let j = 1; j <= 1024; j++) s += popcount(j); return { value: s / 1024, tol: 1e-9 }; },
        },
      ],
    },
  ],
};
