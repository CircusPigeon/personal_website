import { rng as makeRng } from "../num.js?v=4e31681f51bf";
import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";
const H = (n) => { let s = 0; for (let k = 1; k <= n; k++) s += 1 / k; return s; };

// A treap on keys 0..n-1: each key's parent and depth, given its priority.
function treap(pri) {
  const n = pri.length, parent = new Array(n).fill(-1), depth = new Array(n).fill(0);
  const rec = (lo, hi, d, par) => {
    if (lo > hi) return;
    let m = lo;
    for (let i = lo; i <= hi; i++) if (pri[i] > pri[m]) m = i;
    parent[m] = par;
    depth[m] = d;
    rec(lo, m - 1, d + 1, m);
    rec(m + 1, hi, d + 1, m);
  };
  rec(0, n - 1, 0, -1);
  return { parent, depth };
}

export default {
  id: "structures",
  name: "Amortized & randomized structures",
  short: "Amortized & randomized",
  area: "ds",
  blurb: "Potential functions, treaps, union-find, van Emde Boas trees and move-to-front, the ideas behind structures that beat their worst case.",
  seeAlso: ["searchtrees", "heaps", "hashing", "sums"],
  learn: {
    intro: T`A data structure spends work now to save work later, and its analysis usually comes down to one of three ideas.

    **Amortization.** Some operations are expensive but rare, because cheap ones have to set them up first. A **potential function** $\Phi$ makes this precise. It assigns a number to each state of the structure, like credit saved up, and an operation's amortized cost is its real cost plus the change in $\Phi$. For a binary counter with $\Phi$ the number of $1$ bits, every increment costs exactly $2$ amortized, even one that flips many bits. The resulting cost per operation is a guarantee over any sequence, with no probability involved.

    **Randomization.** Give the structure random choices that the input can't see. A treap gives each key a random priority, which makes its shape the same as a binary search tree built in random order, whatever order the keys actually arrived in. So every key has expected depth $O(\log n)$.

    **Using the word.** Comparison-based search needs $\log_2n$ steps, but that lower bound says nothing about machines that can look at the bits of a key. A van Emde Boas tree searches a universe of size $u$ in $O(\log\log u)$ steps by recursing on the high and low halves of the bits.`,
    facts: [
      { name: "Potential method", tex: T`$$\begin{aligned} \hat c_i &= c_i + \Phi_i - \Phi_{i-1} \\ \sum_ic_i &\le \sum_i\hat c_i \quad (\Phi_n \ge \Phi_0) \end{aligned}$$`, when: T`Here $c_i$ is the real cost of operation $i$, $\Phi_i$ is the potential after it and $\hat c_i$ is its amortized cost. Choose the potential so that an expensive operation is paid for by a large drop in it.` },
      { name: "Treaps", tex: T`$$\begin{aligned} \Pr[i \text{ is an ancestor of } j] &= \frac{1}{|i - j| + 1} \\ \E[\operatorname{depth}(k)] &= H_k + H_{n-k+1} - 2 \end{aligned}$$`, when: T`Keys are ranked $1, \dots, n$. Key $i$ is an ancestor of $j$ exactly when it has the highest priority among all the keys from $i$ to $j$.` },
      { name: "Union-find", tex: T`$$\begin{aligned} \text{by size, depth} &\le \log_2n \\ \text{with compression, cost} &= O(\alpha(n)) \end{aligned}$$`, when: T`Union-find keeps disjoint sets of elements under merging two sets and asking which set an element is in. $\alpha$ is the inverse Ackermann function, at most $4$ for any $n$ you will ever store. Tarjan proved this bound, and Fredman and Saks showed it can't be beaten.` },
      { name: "van Emde Boas trees", tex: T`$$T(u) = T(\sqrt u) + O(1) = O(\log\log u)$$`, when: T`Here $u = 2^w$ is the number of possible $w$-bit keys, so predecessor search takes $O(\log w)$ steps. Halving the bits at each level is what gives the double log.` },
      { name: "Self-adjusting structures", tex: T`$$\begin{aligned} \text{splay trees} &\to O(\log n) \text{ amortized} \\ \text{move-to-front} &\to 2\text{-competitive} \end{aligned}$$`, when: T`A splay tree rotates each accessed key to the root, and move-to-front moves each accessed item to the front of a list. Being $2$-competitive means costing at most twice as much as the best algorithm that knows the requests in advance. Neither stores balance information. Whether splay trees are dynamically optimal is a famous open problem.` },
    ],
    sections: [
      {
        title: "Worked example, the depth of a treap node",
        body: T`Take five keys with independent random priorities, and find the expected depth of the middle key, $3$. The depth of a node is the number of its proper ancestors, so by linearity it's a sum of probabilities.

        <ul>
          <li>The treap's root is the key with the highest priority, and each side then recurses. Key $i$ becomes an ancestor of $j$ exactly when, among the keys from $i$ to $j$, it's chosen first.</li>
          <li>Those keys are equally likely to have the highest priority, so $\Pr[i \text{ is an ancestor of } j] = \frac{1}{|i - j| + 1}$.</li>
          <li>For key $3$, keys $2$ and $4$ each have probability $\tfrac12$, and keys $1$ and $5$ each have $\tfrac13$.</li>
        </ul>

        So the expected depth is $2\big(\tfrac12 + \tfrac13\big) = \tfrac53$. In general a middle key has expected depth about $2\ln\frac n2$. Quicksort's comparison count is the same calculation, since quicksort's recursion tree is a treap with the pivots as the priorities.`,
      },
      {
        title: "Potential functions, from counters to splay trees",
        body: T`Amortization is a matter of finding the right potential. For a binary counter, let $\Phi$ be the number of $1$ bits. An increment that clears $t$ trailing ones costs $t + 1$ flips and changes $\Phi$ by $1 - t$, so every increment costs exactly $2$ amortized, however many bits it touches.

        For move-to-front, let $\Phi$ be the number of pairs of items that are in a different order from the optimal list. Moving an item to the front removes about as many inversions as the real cost, which is how Sleator and Tarjan proved that move-to-front is within a factor of $2$ of any offline algorithm. For splay trees, $\Phi = \sum_x\log_2\operatorname{size}(x)$, and a long access path has to shrink the sizes along it, which pays for the walk.`,
      },
      {
        title: "Why union-find is so shallow",
        body: T`With union by size, the smaller tree is linked under the root of the larger. An element's depth grows only when its tree is the smaller one, and then the tree it belongs to at least doubles. A tree can double at most $\log_2n$ times, so no element is ever deeper than that.

        Path compression then points everything on a find path straight at the root. The first analysis, by Hopcroft and Ullman, gives $O(\log^*n)$ per operation by grouping ranks into towers of exponentials. Tarjan's sharper count gives the inverse Ackermann function $\alpha(n)$. The surprise is that this isn't an artifact, because $\alpha(n)$ is the true cost of the problem in the cell-probe model, which counts only memory accesses.`,
      },
      {
        title: "Why a square root gives a double log",
        body: T`Split a $w$-bit key into its high and low $\frac w2$ bits. Keep one smaller structure for each high part that occurs, called its cluster, plus a summary structure recording which clusters are nonempty.

        To find the successor of $x$, first check whether $x$ has a successor inside its own cluster. If it does, recurse there. If not, ask the summary for the next nonempty cluster and read off its minimum, which is stored separately in $O(1)$ time. Either way there's only one recursive call, so $T(w) = T(\frac w2) + O(1)$, which is $O(\log w) = O(\log\log u)$. Storing each cluster's minimum is the key step, because it removes what would otherwise be a second recursive call. Stored naively the structure takes $\Theta(u)$ space, and hashing the clusters brings it down to $O(n)$.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Amortized isn't average.</b> An amortized bound holds for every sequence of operations, with no randomness and no typical case. Single operations can still be slow.</li>
          <li><b>Expected isn't amortized either.</b> A treap's bounds hold in expectation over its own coins against any fixed input, but they assume that the input doesn't depend on the priorities.</li>
          <li><b>Check the potential's start and end.</b> The sum telescopes to $\Phi_n - \Phi_0$, so $\Phi_n$ must not fall below $\Phi_0$. Otherwise you have to charge the difference.</li>
          <li><b>Lower bounds have assumptions.</b> The $\log_2n$ bound applies to comparisons. Van Emde Boas trees and hashing avoid it by reading the bits of a key.</li>
          <li><b>Mixed operations can break amortization.</b> Increments alone are cheap on a counter, but adding decrements lets an adversary repeat the most expensive step.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "A treap under different coin flips",
      caption: T`Keys sit in sorted order from left to right, and their depth comes from random priorities. Tap a key to highlight its ancestors, then press the button a few times. The tree changes a lot, but the depths stay close to what the formula predicts.`,
      mount(el) {
        const r = makeRng(11);
        let n = 15, pri, sel = 7, svg;
        controls(el, [
          { id: "n", type: "range", label: "keys", min: 3, max: 31, step: 2, value: n, fmt: (v) => `${v}` },
          { id: "new", type: "button", label: "New priorities", primary: true, onClick: () => { roll(); draw(); } },
        ], (v) => { n = v.n; sel = Math.floor(n / 2); roll(); draw(); });
        const box = div(el, "");
        const st = stats(el, [{ id: "d", label: "Depth of this key" }, { id: "e", label: "Expected depth of this key" }, { id: "avg", label: "Average depth" }, { id: "eavg", label: "Expected average depth" }, { id: "h", label: "Height" }]);
        const roll = () => { pri = Array.from({ length: n }, () => r()); };
        function draw() {
          const { parent, depth } = treap(pri);
          const maxD = Math.max(...depth), W = 520, top = 20, dy = Math.min(46, 220 / Math.max(1, maxD));
          const X = (k) => 12 + ((k + 0.5) / n) * (W - 24), Y = (k) => top + depth[k] * dy;
          const rad = n <= 15 ? 13 : 8;
          const anc = new Set();
          for (let k = sel; k >= 0; k = parent[k]) anc.add(k);
          let h = "";
          for (let k = 0; k < n; k++) if (parent[k] >= 0) h += `<line class="edge${anc.has(k) ? " hot" : ""}" x1="${X(k)}" y1="${Y(k)}" x2="${X(parent[k])}" y2="${Y(parent[k])}"/>`;
          for (let k = 0; k < n; k++) {
            h += `<circle class="node${anc.has(k) ? " hot" : ""}" cx="${X(k)}" cy="${Y(k)}" r="${rad}"/>`;
            if (n <= 15) h += `<text x="${X(k)}" y="${Y(k) + 4}" text-anchor="middle" style="pointer-events:none${anc.has(k) ? ";fill:#fff" : ""}">${k + 1}</text>`;
          }
          box.innerHTML = "";
          svg = document.createElementNS(NS, "svg");
          svg.setAttribute("viewBox", `0 0 ${W} ${top * 2 + maxD * dy}`);
          svg.setAttribute("class", "pic");
          svg.innerHTML = h;
          svg.addEventListener("click", (e) => {
            const pt = svg.createSVGPoint();
            pt.x = e.clientX; pt.y = e.clientY;
            const p = pt.matrixTransform(svg.getScreenCTM().inverse());
            let best = sel, bd = Infinity;
            for (let k = 0; k < n; k++) { const dd = (X(k) - p.x) ** 2 + (Y(k) - p.y) ** 2; if (dd < bd) { bd = dd; best = k; } }
            sel = best;
            draw();
          });
          box.appendChild(svg);
          const avg = depth.reduce((a, b) => a + b, 0) / n;
          st.update({ d: `${depth[sel]}`, e: fmt(H(sel + 1) + H(n - sel) - 2, 3), avg: fmt(avg, 3), eavg: fmt(2 * (1 + 1 / n) * H(n) - 4, 3), h: `${maxD}` });
        }
        roll();
        draw();
      },
    },
    thumbs: [
      T`When some operations are expensive but can't happen often, look for a potential that those operations decrease.`,
      T`To analyse a randomized tree, write depth as a sum of indicators over the other keys, and find when each key becomes an ancestor.`,
      T`A recurrence on the number of bits, like $T(w) = T(\frac w2) + O(1)$, is how $\log\log u$ appears.`,
      T`To compare against an offline optimum, track the pairs that are in a different order from the optimum's list.`,
    ],
    uses: [
      T`<b>Graph algorithms.</b> Union-find is the engine of Kruskal's algorithm and of offline connectivity.`,
      T`<b>Compression.</b> Move-to-front is a stage of the Burrows–Wheeler compressors such as bzip2.`,
      T`<b>Fast shortest paths and sorting.</b> Integer priority queues built on van Emde Boas trees speed up Dijkstra's algorithm and sort integers faster than comparisons allow.`,
      T`<b>External memory.</b> B-trees take $\log_Bn$ page reads for blocks of size $B$, the same search-tree idea tuned to disks.`,
    ],
    refs: [
      { title: "Introduction to Algorithms, third edition", by: "Thomas Cormen, Charles Leiserson, Ronald Rivest and Clifford Stein", year: 2009, note: T`The chapters on amortized analysis, disjoint sets and van Emde Boas trees prove these bounds in full. The fourth edition dropped the van Emde Boas chapter.` },
      { title: "Advanced Data Structures, MIT 6.851", by: "Erik Demaine", year: 2012, url: "https://courses.csail.mit.edu/6.851/", note: T`Lecture videos and notes on predecessor structures, splay trees, dynamic optimality and cell-probe lower bounds.` },
      { title: "Data Structures and Network Algorithms", by: "Robert Tarjan", year: 1983, note: T`A short classic by the author of the union-find and splay tree analyses.` },
    ],
  },

  problems: [
    {
      id: "unionsize",
      title: "How deep can union by size get?",
      level: 1,
      gen: (r) => ({ k: r.pick([10, 16, 20]) }),
      prompt: (p) => T`Union-find with union by size always links the root of the smaller tree under the root of the larger, with no path compression. With $2^{${p.k}}$ elements, what is the largest possible depth of any element?`,
      answer: { type: "number", int: true, value: (p) => p.k, traps: [{ value: (p) => 2 ** p.k - 1, say: "That's the depth of a tree built without union by size, a single long path." }] },
      hints: [
        T`An element's depth grows by one only when its tree is the smaller of the two being merged.`,
        T`When that happens, the size of the tree containing that element at least doubles. How many times can that occur?`,
      ],
      solution: (p) => T`The tree containing an element at least doubles each time its depth grows, and it can double at most $${p.k}$ times, so the depth is at most $${p.k}$. Merging equal-size trees in rounds reaches this, since each round adds one to the deepest element's depth, and $${p.k}$ rounds use all the elements.`,
      takeaway: T`Union by size keeps the depth at most $\log_2n$, because an element gets deeper only when its tree doubles.`,
      followups: [
        {
          id: "compress",
          title: "One find with path compression",
          teaser: "How much does a single find flatten?",
          level: 1,
          prompt: (p) => T`Take the deepest tree from the last part, with $2^{${p.k}}$ elements. Now run one find on a deepest element, with path compression, which points every node on the find path straight at the root. How many elements get a new parent?`,
          answer: { type: "number", int: true, value: (p) => p.k - 1, traps: [{ value: (p) => p.k, say: "The node just below the root already points at the root." }, { value: (p) => p.k + 1, say: "Count only the nodes whose parent actually changes. The root has no parent." }] },
          hints: [(p) => T`The find path from a deepest element to the root has $${p.k}$ edges, so $${p.k + 1}$ nodes including the root.`, T`Which nodes on the path already have the root as their parent?`],
          solution: (p) => T`The path has $${p.k + 1}$ nodes. The root keeps no parent and its child on the path already points at it, so the other $${p.k - 1}$ nodes get the root as their new parent, and a later find on any of them takes one step. Each find pays for its path once and flattens it for good. With union by size as well, a sequence of $m$ operations costs $O(m\,\alpha(n))$, where Tarjan's inverse Ackermann function $\alpha(n)$ is at most $4$ for any $n$ that fits in the universe.`,
          takeaway: "Path compression flattens the whole find path at once, so repeated finds become almost free.",
        },
      ],
    },

    {
      id: "veb",
      title: "Levels of a van Emde Boas tree",
      level: 1,
      gen: (r) => ({ w: r.pick([16, 32, 64]) }),
      prompt: (p) => T`A van Emde Boas tree on $${p.w}$-bit keys recurses on key halves of $${p.w / 2}$ bits, then $${p.w / 4}$ bits, and so on. How many levels of recursion does a search go through before it reaches $1$-bit keys?`,
      answer: { type: "number", int: true, value: (p) => Math.log2(p.w), traps: [{ value: (p) => p.w, say: T`That's a binary trie, which reads one bit per step. Here the number of bits halves at each step.` }] },
      hints: [T`The bit length goes from $w$ to $\frac w2$ to $\frac w4$. How many halvings take $w$ down to $1$?`],
      solution: (p) => T`$${p.w} \to ${p.w / 2} \to \cdots \to 1$ takes $\log_2${p.w} = ${Math.log2(p.w)}$ halvings. Each level does $O(1)$ work, so a search takes $O(\log w) = O(\log\log u)$ steps with $u = 2^{${p.w}}$. A balanced search tree on a million keys takes about $20$ comparisons, whatever the key length.`,
      takeaway: T`Halving the number of bits at each level gives $O(\log\log u)$ search time.`,
    },

    {
      id: "counter",
      title: "Flips of a binary counter",
      level: 1,
      gen: (r) => ({ k: r.pick([6, 8, 10]) }),
      prompt: (p) => T`A binary counter starts at $0$ and is incremented $${N(2 ** p.k)}$ times. How many bit flips happen in total?`,
      answer: { type: "number", int: true, value: (p) => 2 ** (p.k + 1) - 1, traps: [{ value: (p) => 2 ** p.k * (p.k + 1), say: "That charges every increment for the longest possible carry. Most increments flip very few bits." }] },
      hints: [
        T`Bit $0$ flips on every increment, bit $1$ on every second one, and bit $i$ on every $2^i$-th one.`,
        T`Add up $n + \frac n2 + \frac n4 + \cdots$ with $n$ a power of $2$.`,
      ],
      solution: (p) => T`Bit $i$ flips $\frac{n}{2^i}$ times, so the total is $n + \frac n2 + \cdots + 1 = 2n - 1 = ${N(2 ** (p.k + 1) - 1)}$. The potential argument gives the same answer more generally. With $\Phi$ the number of $1$ bits, every increment costs $2$ amortized, starting from any counter state.`,
      takeaway: "A carry that touches many bits has to be set up by many cheap increments, so the average is 2 flips.",
      check: (p) => { let f = 0, x = 0; for (let i = 0; i < 2 ** p.k; i++) { const y = x + 1; let d = x ^ y; while (d) { f += d & 1; d >>>= 1; } x = y; } return { value: f, tol: 1e-9 }; },
      followups: [
        {
          id: "decrement",
          title: "Allow decrements too",
          teaser: "Why does the amortized bound break?",
          level: 2,
          prompt: () => T`Now the counter can also be decremented. It starts at $1023$, and you alternate increment and decrement for $1000$ operations in total. How many bit flips happen?`,
          answer: { type: "number", int: true, value: () => 11000, traps: [{ value: () => 2000, say: "That's the amortized cost for increments only. The potential argument fails when decrements can undo the setup." }] },
          hints: [T`$1023$ is ten $1$ bits. What does adding $1$ do to them, and what does subtracting $1$ then do?`],
          solution: () => T`$1023 \to 1024$ turns ten $1$s into $0$s and sets bit $10$, which is $11$ flips, and the decrement undoes all of them for another $11$. So every operation costs $11$, and $1000$ operations cost $11000$. An amortized bound is only as strong as its set of operations. Redundant number systems, with digits $0$, $1$ and $2$, restore the constant.`,
          takeaway: "Amortized bounds depend on the allowed operations. A decrement lets an adversary repeat the most expensive step forever.",
        },
      ],
    },

    {
      id: "treapanc",
      title: "Who is an ancestor in a treap?",
      level: 1,
      gen: (r) => { const i = r.int(1, 4); return { i, j: i + r.pick([2, 3, 4, 6, 9]) }; },
      prompt: (p) => T`A treap on keys $1, 2, \ldots, 20$ gives each key an independent random priority, and the highest priority is the root of each subtree. What is the probability that key $${p.i}$ is an ancestor of key $${p.j}$?`,
      answer: { type: "number", value: (p) => 1 / (p.j - p.i + 1), traps: [{ value: () => 1 / 20, say: "Only the keys between the two matter. The other keys can't separate them." }] },
      hints: [
        (p) => T`Consider the keys from $${p.i}$ to $${p.j}$. As long as the current subtree's root lies outside that range, all of them stay in one subtree.`,
        (p) => T`So whichever key in the range has the highest priority decides things. If it's strictly between them, they're split, and neither is an ancestor of the other. If it's $${p.i}$, then $${p.i}$ is an ancestor of $${p.j}$.`,
      ],
      solution: (p) => T`Key $${p.i}$ is an ancestor of key $${p.j}$ exactly when it has the highest priority among the $${p.j - p.i + 1}$ keys from $${p.i}$ to $${p.j}$. By symmetry that probability is $\frac1{${p.j - p.i + 1}}$. It doesn't depend on the other keys at all.`,
      takeaway: "Only the keys between $i$ and $j$ matter, and each is equally likely to have the top priority.",
      check: (p, r) => { let c = 0; const m = 100000; for (let t = 0; t < m; t++) { let best = -1, arg = -1; for (let k = p.i; k <= p.j; k++) { const v = r(); if (v > best) { best = v; arg = k; } } if (arg === p.i) c++; } return { value: c / m, tol: 0.05 }; },
      followups: [
        {
          id: "treapdepth",
          title: "The expected depth of the middle key",
          teaser: "Sum those probabilities.",
          level: 2,
          gen: (r) => ({ n: r.pick([7, 15]) }),
          prompt: (p) => T`What is the expected depth of the middle key of a treap on $${p.n}$ keys, where the root has depth $0$?`,
          answer: { type: "number", value: (p) => 2 * (H((p.n + 1) / 2) - 1), traps: [{ value: (p) => Math.log2(p.n + 1) - 1, say: "That's the height of a perfectly balanced tree. A treap's middle key is deeper than that on average." }] },
          hints: [
            T`The depth of a key is the number of its proper ancestors, so by linearity it's the sum of the ancestor probabilities over all other keys.`,
            (p) => T`Keys at distance $d$ from the middle have probability $\frac1{d + 1}$, and there are two of them for each $d$ from $1$ to $${(p.n - 1) / 2}$.`,
          ],
          solution: (p) => { const m = (p.n - 1) / 2, v = 2 * (H(m + 1) - 1); return T`The expected depth is $2\big(\tfrac12 + \tfrac13 + \cdots + \tfrac1{${m + 1}}\big) = 2(H_{${m + 1}} - 1) \approx ${N(v, 3)}$. The formula $H_k + H_{n-k+1} - 2$ gives the same value. In a balanced tree the middle key would be the root, but a treap's root is a random key, so the middle key is the deepest on average.`; },
          takeaway: T`Expected depth is a sum over the other keys, which gives about $2\ln n$ in general.`,
          check: (p, r) => { let s = 0; const m = 30000; for (let t = 0; t < m; t++) { const pri = Array.from({ length: p.n }, () => r()); s += treap(pri).depth[(p.n - 1) / 2]; } return { value: s / m, tol: 0.03 }; },
        },
      ],
    },

    {
      id: "twostack",
      title: "A queue from two stacks",
      level: 2,
      gen: (r) => ({ n: r.pick([100, 500, 1000]) }),
      prompt: (p) => T`A queue is built from two stacks. Enqueue pushes onto stack $A$. Dequeue pops from stack $B$, and if $B$ is empty it first moves everything from $A$ to $B$, one pop and one push per element. Over $${N(p.n)}$ enqueues and $${N(p.n)}$ dequeues, in any valid order, how many stack operations are there in total?`,
      answer: { type: "number", int: true, value: (p) => 4 * p.n, traps: [{ value: (p) => 2 * p.n, say: "That counts only the enqueues and dequeues themselves. Each element also makes a trip from one stack to the other." }] },
      hints: [T`Follow one element from arrival to departure, and count the stack operations it goes through. Does it depend on when the moves happen?`],
      solution: (p) => T`Each element is pushed onto $A$, popped from $A$, pushed onto $B$ and popped from $B$, exactly once each. That's $4$ operations per element, so $${N(4 * p.n)}$ in total, in any order. A single dequeue can cost $${N(2 * p.n + 1)}$ operations, but the total never changes. Charging each element for its own journey is the simplest kind of amortization, and it gives a queue with $O(1)$ amortized time and no extra machinery.`,
      takeaway: "Charge the work to the items rather than the operations. Each element makes one trip, so a queue from two stacks costs 4 per element.",
      check: (p, r) => {
        let a = 0, b = 0, ops = 0, inQ = 0, deq = 0, enq = 0;
        while (deq < p.n) {
          if (enq < p.n && (inQ === 0 || r() < 0.5)) { a++; ops++; enq++; inQ++; }
          else { if (!b) { ops += 2 * a; b = a; a = 0; } b--; ops++; deq++; inQ--; }
        }
        return { value: ops, tol: 1e-9 };
      },
    },

    {
      id: "goldengrowth",
      title: "Can a growing array reuse its old memory?",
      level: 3,
      prompt: () => T`A dynamic array grows by a factor $k > 1$. It allocates a new block $k$ times the size of the current one, copies everything over, then frees the old block. The blocks sit next to each other in memory, and freed neighbours merge into one free space. The current block must stay in place during the copy. Below what value of $k$ will a new block eventually fit in the space freed by earlier blocks?`,
      answer: {
        type: "number", approx: true,
        value: () => (1 + Math.sqrt(5)) / 2,
        traps: [
          { value: () => 2, say: T`With $k = 2$, the earlier blocks add up to $1 + 2 + \cdots + 2^{n-1} = 2^n - 1$, which is always too small for the next block of size $2^{n+1}$.` },
          { value: () => 1.5, say: "That's a common choice in real libraries, and it does work, but larger factors work too." },
        ],
      },
      hints: [
        T`Blocks have sizes $1, k, k^2, \ldots$. While the block of size $k^n$ is being copied, the free space is at most $1 + k + \cdots + k^{n-1}$, and the new block needs $k^{n+1}$.`,
        T`For large $n$ the free space is about $\frac{k^n}{k - 1}$. So when does $k^{n+1} \le \frac{k^n}{k - 1}$ hold?`,
      ],
      solution: () => T`The condition $k^{n+1} \le \frac{k^n}{k - 1}$ simplifies to $k(k - 1) \le 1$, so $k \le \frac{1 + \sqrt5}{2} \approx 1.618$, the golden ratio. Below it, the free space eventually catches up with the next block. At $k = 2$ or above it never does, so a doubling array can never reuse its own freed memory. That's why some libraries grow by $1.5$. Growing more slowly costs more copying, about $\frac{1}{k - 1}$ copies per insertion, so it's a real tradeoff between time and memory.`,
      takeaway: "Growth factors below the golden ratio can reuse freed memory, and doubling never can.",
      check: () => {
        const fits = (k) => { let freed = 0, cur = 1; for (let i = 0; i < 4000; i++) { const next = cur * k; if (next <= freed) return true; freed += cur; cur = next; if (cur > 1e280) return false; } return false; };
        let lo = 1.1, hi = 2;
        for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; }
        return { value: lo, tol: 0.01 };
      },
    },

    {
      id: "smalltolarge",
      title: "Merging small into large",
      level: 3,
      prompt: () => T`$1024$ elements start in separate sets. You repeatedly merge two sets by moving each element of the smaller set into the larger, at a cost of one move per element, until one set remains. An adversary chooses which sets to merge. What is the largest possible total number of moves?`,
      answer: {
        type: "number", int: true,
        value: () => 5120,
        traps: [{ value: () => 10240, say: T`That's the easy bound, $\log_2n$ moves per element. It's valid but not tight, because not every element can move in every round.` }],
      },
      hints: [
        T`Let $f(n) = \max_{a + b = n,\ a \le b}\big(f(a) + f(b) + a\big)$. Work out $f(2)$, $f(4)$ and $f(8)$, and guess the pattern.`,
        T`Try to prove $f(n) \le \frac n2\log_2n$ by induction. The inductive step needs $n\,h\big(\frac an\big) \ge 2a$, where $h$ is the binary entropy. Why is that true?`,
      ],
      solution: () => T`Balanced merges give $f(2) = 1$, $f(4) = 4$ and $f(8) = 12$, which suggests $f(2^k) = k2^{k-1}$. For the upper bound, assume $f(a) \le \frac a2\log_2a$ and the same for $b$. Then the induction needs $\frac a2\log_2a + \frac b2\log_2b + a \le \frac n2\log_2n$, which rearranges to $h\big(\frac an\big) \ge \frac{2a}{n}$. That's true because $h$ is concave, with $h(0) = 0$ and $h(\tfrac12) = 1$, so it lies above the chord $2x$ on $[0, \tfrac12]$. So $f(1024) = 5\cdot1024 = 5120$. In a balanced merge only half the elements move each round, and every unbalanced merge wastes more.`,
      takeaway: T`Small-to-large merging costs at most $\frac n2\log_2n$ moves, and concavity of entropy proves it.`,
      check: () => {
        const n = 1024, f = new Array(n + 1).fill(0);
        for (let m = 2; m <= n; m++) { let best = 0; for (let a = 1; a <= m / 2; a++) best = Math.max(best, f[a] + f[m - a] + a); f[m] = best; }
        return { value: f[n], tol: 1e-9 };
      },
    },

    {
      id: "mtf",
      title: "The long-run cost of move-to-front",
      level: 3,
      prompt: () => T`Three items are requested independently, with probabilities $\tfrac12$, $\tfrac14$ and $\tfrac14$. They sit in a list, and accessing the item in position $i$ costs $i$. After each access, the item moves to the front. What is the long-run average cost per request?`,
      answer: {
        type: "number",
        value: () => 23 / 12,
        traps: [{ value: () => 7 / 4, say: "That's the best fixed order, with the most likely item first. Move-to-front doesn't know the probabilities, so it pays a little more." }, { value: () => 2, say: "That's a list in random order. Move-to-front does better, because likely items tend to be near the front." }],
      },
      hints: [
        T`The cost of accessing $i$ is $1$ plus the number of items ahead of it, so use linearity over pairs of items.`,
        T`Item $j$ is ahead of item $i$ exactly when $j$ was requested more recently than $i$. Requests to anything else don't affect that. What's that probability?`,
      ],
      solution: () => T`Looking only at requests to $i$ or $j$, the last of them is $j$ with probability $\frac{p_j}{p_i + p_j}$. So the average cost is $1 + \sum_ip_i\sum_{j\ne i}\frac{p_j}{p_i + p_j} = 1 + 2\sum_{i<j}\frac{p_ip_j}{p_i + p_j}$. Here the pairs give $\frac{1/8}{3/4} = \tfrac16$ twice and $\frac{1/16}{1/2} = \tfrac18$ once, so the cost is $1 + 2\big(\tfrac16 + \tfrac16 + \tfrac18\big) = \tfrac{23}{12}$. The best fixed order costs $\tfrac{21}{12}$. Chung, Hajela and Seymour showed that the ratio is at most $\frac\pi2$ for any distribution, without move-to-front ever learning the probabilities.`,
      takeaway: T`Reduce list costs to pairs. Item $j$ is ahead of $i$ with probability $\frac{p_j}{p_i + p_j}$.`,
      check: (p, r) => {
        let list = [0, 1, 2], s = 0; const m = 400000;
        for (let t = 0; t < m; t++) { const u = r(), x = u < 0.5 ? 0 : u < 0.75 ? 1 : 2, pos = list.indexOf(x); s += pos + 1; list.splice(pos, 1); list.unshift(x); }
        return { value: s / m, tol: 0.01 };
      },
    },
  ],
};
