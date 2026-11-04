import { rng as makeRng } from "../num.js?v=86184b1e253d";
import { fmtTex as N, fmt } from "../format.js?v=86184b1e253d";
import { controls, stats, div } from "../widgets.js?v=86184b1e253d";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

// Binary search trees as { k, l, r, h }, with h the height (a leaf has 0, an empty tree -1).
const ht = (t) => (t ? t.h : -1);
const fix = (t) => { t.h = 1 + Math.max(ht(t.l), ht(t.r)); return t; };
function insertPlain(t, k) {
  if (!t) return { k, l: null, r: null, h: 0 };
  if (k < t.k) t.l = insertPlain(t.l, k); else t.r = insertPlain(t.r, k);
  return fix(t);
}
function insertAVL(t, k, count) {
  if (!t) return { k, l: null, r: null, h: 0 };
  if (k < t.k) t.l = insertAVL(t.l, k, count); else t.r = insertAVL(t.r, k, count);
  fix(t);
  const rotR = (x) => { const y = x.l; x.l = y.r; y.r = x; fix(x); count.n++; return fix(y); };
  const rotL = (x) => { const y = x.r; x.r = y.l; y.l = x; fix(x); count.n++; return fix(y); };
  const b = ht(t.l) - ht(t.r);
  if (b > 1) { if (ht(t.l.l) < ht(t.l.r)) t.l = rotL(t.l); return rotR(t); }
  if (b < -1) { if (ht(t.r.r) < ht(t.r.l)) t.r = rotR(t.r); return rotL(t); }
  return t;
}
const depths = (t, d = 0, out = new Map()) => { if (t) { out.set(t.k, d); depths(t.l, d + 1, out); depths(t.r, d + 1, out); } return out; };
const avlMin = (h) => { const f = [0, 1]; while (f.length < h + 4) f.push(f[f.length - 1] + f[f.length - 2]); return f[h + 3] - 1; };

export default {
  id: "searchtrees",
  name: "Balanced search trees",
  short: "Search trees",
  area: "ds",
  blurb: "Binary search trees and rotations, AVL and red-black trees, B-trees for disks, skip lists, and trees that store subtree sizes to answer rank queries.",
  seeAlso: ["structures", "heaps", "rangequeries"],
  learn: {
    intro: T`A **binary search tree** stores one key in each node, so that every key in a node's left subtree is smaller than the node's key and every key in its right subtree is larger. For example, inserting $1$ to $7$ in the order $4, 2, 6, 1, 3, 5, 7$ gives a perfectly balanced tree, with $4$ at the root, $2$ and $6$ below it, and the odd keys as leaves. Reading the tree in order, the left subtree, then the node, then the right subtree, lists the keys sorted.

    Search, insert and delete each walk one path down from the root, so they cost $O(h)$, where the **height** $h$ is the number of edges on the longest path from the root to a leaf. Inserting keys in sorted order builds a path of height $n - 1$. A random order gives every key expected depth about $2\ln n$, but the order isn't up to the tree.

    A **balanced** search tree keeps its height $O(\log n)$ for every insertion order, by restructuring itself with rotations. A **rotation** at a node $x$ with left child $y$ makes $y$ the parent of $x$, and the right subtree of $y$, whose keys lie between $y$ and $x$, becomes the left subtree of $x$. For example, if $2$ is the left child of $3$ and $1$ is the left child of $2$, rotating at $3$ puts $2$ on top with children $1$ and $3$. A rotation keeps the sorted order, so the tree still searches correctly, and its mirror image works the same way for a right child. Each kind of balanced tree has an invariant that rotations restore after every update, and the invariant caps the height.`,
    facts: [
      { name: "AVL trees", tex: T`$$h \le 1.44\log_2(n + 2)$$`, when: T`An AVL tree keeps the heights of the two subtrees of every node within $1$ of each other. The fewest nodes it can have at a given height grow like the Fibonacci numbers, so it's at most $44\%$ taller than a perfect tree.` },
      { name: "Red-black trees", tex: T`$$h \le 2\log_2(n + 1)$$`, when: T`Every node is red or black, a red node has no red child, and every path from a node down to a missing child passes the same number of black nodes. The black nodes alone are balanced, and the reds can at most double the height.` },
      { name: "B-trees", tex: T`$$h \le \log_t\frac{n + 1}{2}$$`, when: T`Every node except the root holds between $t - 1$ and $2t - 1$ keys and has one more child than keys, and all leaves are at the same depth. With $t$ in the hundreds, any of a billion keys is a few block reads away.` },
      { name: "Skip lists", tex: T`$$\begin{aligned} \E[\text{levels}] &\approx \log_2n \\ \E[\text{nodes}] &= 2n \end{aligned}$$`, when: T`Every key is in the bottom list, and each copy is promoted to the list above with probability $\frac12$. A search starts at the top and moves right or down, taking $O(\log n)$ steps in expectation.` },
      { name: "Subtree sizes", tex: T`$$\operatorname{size}(v) = \operatorname{size}(v_L) + \operatorname{size}(v_R) + 1$$`, when: T`Here $v_L$ and $v_R$ are the children of $v$, and an empty subtree has size $0$. With sizes stored, the $k$th smallest key takes $O(h)$ time to find. For example, if the root's left subtree has $5$ keys, the $8$th smallest key is the $2$nd smallest on the right. A rotation only has to fix the sizes of the two nodes it moves.` },
    ],
    sections: [
      {
        title: "Worked example, sorted inserts into an AVL tree",
        body: T`A node's **balance** is the height of its left subtree minus the height of its right subtree, where an empty subtree has height $-1$. In an AVL tree every balance is $-1$, $0$ or $1$. After an insertion, the first node on the way back up with balance $\pm2$ is fixed with one rotation, or two when the new key went in on the inside. Insert $1$ to $7$ in sorted order.

        <ul>
          <li><b>$1, 2, 3$.</b> The tree is a path going right, and the root has balance $-2$. A rotation at the root puts $2$ on top, with children $1$ and $3$.</li>
          <li><b>$4, 5$.</b> $4$ goes below $3$, and then $5$ below $4$ gives node $3$ balance $-2$. A rotation there makes $4$ the parent of $3$ and $5$.</li>
          <li><b>$6$.</b> It goes below $5$. Now the root $2$ has a left subtree of height $0$ and a right subtree of height $2$. A rotation at the root puts $4$ on top, with $2$ on its left holding $1$ and $3$, and $5$ on its right holding $6$.</li>
          <li><b>$7$.</b> It goes below $6$, giving $5$ balance $-2$, and a rotation makes $6$ the parent of $5$ and $7$.</li>
        </ul>

        Four rotations later the tree is perfect, with height $2$. Without balancing, the same insertions would build a path of height $6$.`,
      },
      {
        title: T`Red-black trees are $2$-$3$-$4$ trees`,
        body: T`A $2$-$3$-$4$ **tree** is a search tree whose nodes hold $1$, $2$ or $3$ keys and have one more child than keys, with all leaves at the same depth. For example, a node holding $3$ and $7$ has three children, for the keys below $3$, between $3$ and $7$, and above $7$. A leaf that would get a fourth key splits in two and passes its middle key up, so the tree grows only at the root and the leaves stay level.

        A red-black tree draws each of these nodes as a small binary tree, a black node with up to two red children holding its other keys. The red-black rules say exactly this. No red has a red child, because reds only live inside a node, and every path meets the same number of blacks, because the leaves of the $2$-$3$-$4$ tree are level. So the black nodes alone are perfectly balanced, and the reds at most double the length of a path. An insertion recolours some nodes and does at most two rotations, one reason red-black trees are the usual choice in standard libraries.`,
      },
      {
        title: "B-trees and the memory hierarchy",
        body: T`Reading a block from a disk takes from a tenth of a millisecond to several milliseconds, thousands to millions of times longer than a comparison. So for data on disk, the cost that matters is the number of blocks read. A **B-tree** fills each block with one node of hundreds of keys. It's a $2$-$3$-$4$ tree with wider nodes, where every node except the root holds between $t - 1$ and $2t - 1$ keys, and a full node splits and passes its middle key up just as before. Searching inside a node costs no further reads. Databases and file systems mostly use **B+ trees**, which keep every key in the leaves and link the leaves in order, so that a range of keys can be read by walking along the bottom.`,
      },
      {
        title: "Skip lists",
        body: T`A **skip list** gets balance from coin flips instead of rotations. All keys sit in a sorted linked list. Each key also appears in the list above with probability $\frac12$, each of those appears in the list above that with probability $\frac12$, and so on. With $16$ keys, the second list holds about $8$, the third about $4$, and the top list one or two.

        A search starts at the left end of the top list, moves right while the next key isn't past the target, then drops down a list and repeats. Insertion flips coins for the height of the new key's tower and links it in, with no restructuring at all. That simplicity makes skip lists easy to share between threads, which is why Java's concurrent sorted maps use them. The search time is easiest to analyse backwards, and one of the problems does it.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Balanced isn't perfect.</b> AVL and red-black trees can be up to $1.44$ and $2$ times taller than a perfect tree. The guarantee is $O(\log n)$, not the smallest possible height.</li>
          <li><b>The $\log n$ bound is for comparisons.</b> Hashing and van Emde Boas trees beat it by computing with the keys' bits.</li>
          <li><b>Rotations keep the order, not the shape.</b> Anything stored about subtrees, like their sizes, has to be updated after each rotation.</li>
          <li><b>Skip list bounds are in expectation.</b> They hold for every insertion order, but a run of bad coin flips can make one search slow.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Insertion order and balance",
      caption: T`Keys sit in sorted order from left to right, at the depth the tree puts them. Insert them in sorted order without balancing to get a path, then turn on AVL balancing and watch the same insertions stay shallow. Random orders do well on their own, but not as well as a balanced tree.`,
      mount(el) {
        const r = makeRng(3);
        let n = 15, order = "sorted", avl = false, perm;
        const shuffle = () => { perm = r.shuffle(Array.from({ length: n }, (_, i) => i + 1)); };
        controls(el, [
          { id: "n", type: "range", label: "keys", min: 3, max: 31, step: 1, value: n, fmt: (v) => `${v}` },
          { id: "o", type: "seg", label: "order", options: [["sorted", "sorted"], ["random", "random"]], value: order },
          { id: "avl", type: "toggle", label: "AVL balancing", value: avl },
          { id: "new", type: "button", label: "New random order", onClick: () => { shuffle(); draw(); } },
        ], (v, id) => { n = v.n; order = v.o; avl = v.avl; if (id === "n") shuffle(); draw(); });
        const box = div(el, "");
        const st = stats(el, [{ id: "h", label: "Height" }, { id: "avg", label: "Average depth" }, { id: "rot", label: "Rotations" }, { id: "best", label: "Best possible height" }]);
        function draw() {
          const keys = order === "sorted" ? Array.from({ length: n }, (_, i) => i + 1) : perm;
          const count = { n: 0 };
          let t = null;
          for (const k of keys) t = avl ? insertAVL(t, k, count) : insertPlain(t, k);
          const d = depths(t), maxD = Math.max(...d.values());
          const W = 360, top = 16, dy = Math.min(44, 240 / Math.max(1, maxD)), R = n <= 15 ? 12 : 7;
          const X = (k) => 12 + ((k - 0.5) / n) * (W - 24), Y = (k) => top + d.get(k) * dy;
          let h = "";
          const edges = (u) => { if (!u) return; for (const c of [u.l, u.r]) if (c) { h += `<line class="edge" x1="${X(u.k)}" y1="${Y(u.k)}" x2="${X(c.k)}" y2="${Y(c.k)}"/>`; edges(c); } };
          edges(t);
          for (const [k] of d) {
            h += `<circle class="node" cx="${X(k)}" cy="${Y(k)}" r="${R}"/>`;
            if (n <= 15) h += `<text x="${X(k)}" y="${Y(k) + 4}" text-anchor="middle" style="font-size:12px;fill:var(--ink)">${k}</text>`;
          }
          box.innerHTML = "";
          const svg = document.createElementNS(NS, "svg");
          svg.setAttribute("viewBox", `0 0 ${W} ${top * 2 + maxD * dy}`);
          svg.setAttribute("class", "pic");
          svg.innerHTML = h;
          box.appendChild(svg);
          const avg = [...d.values()].reduce((a, b) => a + b, 0) / n;
          st.update({ h: `${maxD}`, avg: fmt(avg, 3), rot: avl ? `${count.n}` : "none", best: `${Math.floor(Math.log2(n))}` });
        }
        shuffle();
        draw();
      },
    },
    thumbs: [
      T`To bound the height of a balanced tree, find the fewest nodes it can have at height $h$. The height is the inverse of that function.`,
      T`A rotation is a local change that keeps the sorted order. Balancing schemes differ only in when they rotate.`,
      T`For memory or disk, count block transfers, not comparisons, and make each node fill a block.`,
      T`If each node's extra information can be recomputed from its children, rotations and updates can maintain it, and the tree can answer new kinds of query.`,
    ],
    uses: [
      T`<b>Standard libraries.</b> C++'s map and set, Java's TreeMap and the Linux kernel's process scheduler are red-black trees.`,
      T`<b>Databases and file systems.</b> Almost every relational database index, and file systems such as NTFS, Btrfs and APFS, are built on B-trees or B+ trees.`,
      T`<b>Concurrent and in-memory stores.</b> Redis sorted sets, LevelDB's in-memory table and Java's ConcurrentSkipListMap are skip lists.`,
      T`<b>Order statistics and geometry.</b> Rank queries, interval trees and sweep-line algorithms in computational geometry all keep a balanced tree of the current objects.`,
    ],
    refs: [
      { title: "Introduction to Algorithms", by: "Thomas Cormen, Charles Leiserson, Ronald Rivest and Clifford Stein", year: 2022, note: T`The chapters on red-black trees, augmenting data structures and B-trees, with full proofs of the height bounds.` },
      { title: "Left-leaning red-black trees", by: "Robert Sedgewick", year: 2008, note: T`A short paper that makes the correspondence with $2$-$3$-$4$ trees concrete and gives the shortest known balanced-tree code.` },
      { title: "Skip lists: a probabilistic alternative to balanced trees", by: "William Pugh", year: 1990, note: T`The paper that introduced skip lists, with the analysis of their search cost and a comparison against balanced trees.` },
      { title: "The Art of Computer Programming, Volume 3, Sorting and Searching", by: "Donald Knuth", year: 1998, note: T`The classic treatment of search trees, including the exact analysis of AVL trees and random binary search trees.` },
    ],
  },

  problems: [
    {
      id: "rotatepath",
      title: "From one path to the other",
      level: 1,
      gen: (r) => ({ n: r.pick([8, 10, 16]) }),
      prompt: (p) => T`A binary search tree on the keys $1$ to $${p.n}$ is a path going right, with $1$ at the root and each key the right child of the one before. What is the fewest rotations that turn it into the path going left, with $${p.n}$ at the root and each key the left child of the one before?`,
      answer: { type: "number", int: true, value: (p) => p.n - 1, traps: [{ value: (p) => (p.n * (p.n - 1)) / 2, say: "That's the number of pairs of keys. A rotation moves whole subtrees at once, so it can do more than swap two keys." }] },
      hints: [
        T`The right spine is the path from the root that always goes to the right child. How many nodes does it have at the start, and at the end?`,
        T`How much can one rotation change the number of nodes on the right spine?`,
      ],
      solution: (p) => T`The right spine has $${p.n}$ nodes at the start and $1$ at the end. A rotation at a node on the right spine moves that node off it or another node onto it, and a rotation anywhere else leaves it alone, so each rotation changes the spine by at most one node. That means at least $${p.n - 1}$ rotations, and rotating at the root $${p.n - 1}$ times does it, since each one moves the current root down into the growing left path. Any two search trees on $n$ keys are at most $2n - 6$ rotations apart once $n \ge 11$, as Sleator, Tarjan and Thurston proved.`,
      takeaway: T`A rotation changes the right spine by at most one node, so turning a right path into a left path takes $n - 1$ rotations.`,
    },

    {
      id: "avlmin",
      title: "The thinnest AVL tree",
      level: 2,
      gen: (r) => ({ h: r.pick([4, 5, 6]) }),
      prompt: (p) => T`In an AVL tree, the heights of the two subtrees of every node differ by at most $1$, where a single node has height $0$ and an empty subtree has height $-1$. What is the fewest nodes an AVL tree of height $${p.h}$ can have?`,
      answer: {
        type: "number", int: true,
        value: (p) => avlMin(p.h),
        traps: [
          { value: (p) => 2 ** (p.h + 1) - 1, say: "That's a perfect tree, the most nodes this height allows." },
          { value: (p) => p.h + 1, say: "A path isn't balanced. Every node on it has an empty subtree on one side." },
        ],
      },
      hints: [
        T`A thinnest AVL tree of height $h$ has one subtree of height $h - 1$, and the other as short as the rule allows. Both subtrees are thinnest trees themselves.`,
        T`So the fewest nodes $N(h)$ satisfy $N(h) = N(h - 1) + N(h - 2) + 1$, with $N(0) = 1$ and $N(1) = 2$.`,
      ],
      solution: (p) => { const s = [0, 1, 2, 3, 4, 5, 6].slice(0, p.h + 1).map(avlMin); return T`The recurrence $N(h) = N(h - 1) + N(h - 2) + 1$ gives $${s.join(", ")}$ for heights $0$ to $${p.h}$, so the answer is $${avlMin(p.h)}$. Adding $1$ turns these into Fibonacci numbers, $N(h) = F_{h+3} - 1$, so they grow like $\varphi^h$ with $\varphi \approx 1.618$, and an AVL tree with $n$ nodes has height at most about $\log_\varphi n \approx 1.44\log_2n$.`; },
      takeaway: T`The fewest nodes at height $h$ follow a Fibonacci recurrence, so AVL trees are at most about $1.44$ times taller than perfect ones.`,
      check: (p) => {
        // fewest nodes of height h, by trying every pair of allowed subtree heights
        const m = [1, 2];
        for (let h = 2; h <= p.h; h++) { let best = Infinity; for (const a of [h - 1]) for (const b of [h - 1, h - 2]) best = Math.min(best, m[a] + m[b] + 1); m.push(best); }
        return { value: m[p.h], tol: 1e-9 };
      },
      followups: [
        {
          id: "avltall",
          title: "How tall can it get?",
          teaser: "Invert the count.",
          level: 2,
          gen: (r, parent) => ({ ...parent, n: r.pick([50, 100, 30]) }),
          prompt: (p) => T`An AVL tree holds $${p.n}$ keys. What is the largest height it can have?`,
          answer: {
            type: "number", int: true,
            value: (p) => { let h = 0; while (avlMin(h + 1) <= p.n) h++; return h; },
            traps: [{ value: (p) => Math.floor(Math.log2(p.n)), say: "That's the height of the most balanced tree with this many keys. AVL trees can be a little taller." }],
          },
          hints: [T`A tree of height $h$ needs at least $N(h)$ nodes. Find the largest $h$ with $N(h)$ at most the number of keys.`],
          solution: (p) => { let h = 0; while (avlMin(h + 1) <= p.n) h++; return T`The sequence continues $${[4, 5, 6, 7, 8, 9].map(avlMin).join(", ")}$ for heights $4$ to $9$. The largest with $N(h) \le ${p.n}$ is $N(${h}) = ${avlMin(h)}$, so the height is at most $${h}$. AVL trees of height $${h}$ exist with every number of nodes from $${avlMin(h)}$ up to $${2 ** (h + 1) - 1}$, so this height is reached. A perfectly balanced tree would have height $${Math.floor(Math.log2(p.n))}$.`; },
          takeaway: T`The worst-case height of an AVL tree is the largest $h$ whose thinnest tree fits in $n$ nodes.`,
        },
      ],
    },

    {
      id: "rbmax",
      title: "How full can a red-black tree be?",
      level: 2,
      gen: (r) => ({ b: r.pick([3, 4, 5]) }),
      prompt: (p) => T`In a red-black tree, every node is red or black, the root is black, no red node has a red child, and every path from the root down to a missing child passes through exactly $${p.b}$ black nodes. What is the most keys the tree can hold?`,
      answer: {
        type: "number", int: true,
        value: (p) => 2 ** (2 * p.b) - 1,
        traps: [
          { value: (p) => 2 ** p.b - 1, say: "That's the fewest, with every node black." },
          { value: (p) => 2 ** (2 * p.b + 1) - 1, say: "That allows a red root. The root is black, so a path has at most two nodes per black node." },
        ],
      },
      hints: [
        (p) => T`A path down from the root has $${p.b}$ black nodes and no two reds in a row, and it starts with a black node. How many nodes can it have?`,
        T`A tree in which every path has that many nodes, filled completely, has how many nodes? Can you colour it so that the rules hold?`,
      ],
      solution: (p) => T`A path starts at the black root and can't have two reds in a row, so with $${p.b}$ blacks it has at most $${2 * p.b}$ nodes, alternating black and red. So the height is at most $${2 * p.b - 1}$ and there are at most $2^{${2 * p.b}} - 1 = ${N(2 ** (2 * p.b) - 1)}$ nodes. The perfect tree of that height, with its levels coloured black, red, black, red and so on, reaches it. As a $2$-$3$-$4$ tree, every node is full, with three keys.`,
      takeaway: T`Reds at most double a path, so a red-black tree is at most twice as tall as its black nodes alone.`,
      followups: [
        {
          id: "rbfewest",
          title: "And how empty?",
          teaser: "No reds at all.",
          level: 1,
          prompt: (p) => T`What is the fewest keys a red-black tree with exactly $${p.b}$ black nodes on every path can hold?`,
          answer: { type: "number", int: true, value: (p) => 2 ** p.b - 1 },
          hints: [(p) => T`Every path from the root to a missing child has at least $${p.b}$ nodes. What does that say about the top $${p.b}$ levels?`],
          solution: (p) => T`A path to a missing child has at least $${p.b}$ nodes, so no node in the top $${p.b}$ levels is missing a child, and those levels are full. That's $2^{${p.b}} - 1 = ${2 ** p.b - 1}$ nodes, and an all-black perfect tree has exactly that. So $n \ge 2^b - 1$, which means $b \le \log_2(n + 1)$, and with the previous problem the height is at most $2\log_2(n + 1)$.`,
          takeaway: T`A red-black tree with black height $b$ has at least $2^b - 1$ nodes, which with the doubling gives $h \le 2\log_2(n + 1)$.`,
        },
      ],
    },

    {
      id: "btreemin",
      title: "The emptiest B-tree",
      level: 2,
      prompt: () => T`In a B-tree, every node except the root holds between $499$ and $999$ keys, the root holds at least $1$, a node with $k$ keys has $k + 1$ children, and all leaves are at the same depth. What is the fewest keys a B-tree with its leaves at depth $2$ can hold?`,
      answer: {
        type: "number", int: true,
        value: () => 499999,
        traps: [{ value: () => 499 * (1 + 500 + 250000), say: T`That gives the root $499$ keys too. The root may hold just one.` }],
      },
      hints: [
        T`Make every node as small as allowed. The root holds $1$ key and so has $2$ children.`,
        T`How many nodes are at depth $1$, and how many at depth $2$? Each of them holds at least $499$ keys.`,
      ],
      solution: () => T`The root holds $1$ key and has $2$ children. Each of those holds $499$ keys and has $500$ children, so there are $1000$ leaves at depth $2$, each with $499$ keys. The total is $1 + 2\cdot499 + 1000\cdot499 = 499{,}999$. With $t = 500$ this is $2t^2 - 1$, and in general a B-tree of height $h$ holds at least $2t^h - 1$ keys, which is where $h \le \log_t\frac{n + 1}{2}$ comes from.`,
      takeaway: T`A B-tree of height $h$ holds at least $2t^h - 1$ keys, so its height is at most $\log_t\frac{n+1}{2}$.`,
      followups: [
        {
          id: "btreemax",
          title: "The fullest B-tree",
          teaser: "Now fill every node.",
          level: 1,
          prompt: () => T`What is the most keys the same kind of B-tree, with leaves at depth $2$, can hold?`,
          answer: { type: "number", int: true, value: () => 999999999, traps: [{ value: () => 999 * 1000 * 1000, say: "That counts only the leaves. The root and the middle level hold keys too." }] },
          hints: [T`Every node holds $999$ keys and has $1000$ children.`],
          solution: () => T`There are $1 + 1000 + 1000^2$ nodes, each with $999$ keys, which is $999 \cdot 1{,}001{,}001 = 999{,}999{,}999$, one less than $1000^3$. So three block reads reach any of a billion keys, against about $30$ levels for a balanced binary tree.`,
          takeaway: "Wide nodes make B-trees very shallow. A few block reads reach a billion keys.",
        },
      ],
    },

    {
      id: "pathorders",
      title: "Which orders build a path?",
      level: 2,
      gen: (r) => ({ n: r.pick([5, 6]) }),
      prompt: (p) => T`Insert the keys $1$ to $${p.n}$ into an empty binary search tree, without any balancing, in each of the $${p.n}! = ${N([1, 2, 3, 4, 5, 6].slice(0, p.n).reduce((a, b) => a * b, 1))}$ possible orders. How many orders give a tree of height $${p.n - 1}$, a single path?`,
      answer: {
        type: "number", int: true,
        value: (p) => 2 ** (p.n - 1),
        traps: [{ value: () => 2, say: "Sorted and reverse sorted orders give paths, but they aren't the only ones." }],
      },
      hints: [
        T`The first key inserted becomes the root. If the tree is a path, which keys can the root be?`,
        T`After the root, all the other keys go to one side, and the same question repeats there.`,
      ],
      solution: (p) => T`The root must be the smallest or the largest key, or both of its subtrees would get keys. Then the next key must be the smallest or largest of those left, and so on, until the last key, which is forced. That's $2^{${p.n - 1}} = ${2 ** (p.n - 1)}$ orders, a fraction $\frac{${2 ** (p.n - 1)}}{${[1, 2, 3, 4, 5, 6].slice(0, p.n).reduce((a, b) => a * b, 1)}}$ of them. Each builds a different path, and every path of keys comes from exactly one order.`,
      takeaway: T`A path needs each key to be the smallest or largest remaining, so $2^{n-1}$ insertion orders build one.`,
      check: (p) => {
        let c = 0;
        const perm = (arr, k) => {
          if (k === arr.length) { let t = null; for (const x of arr) t = insertPlain(t, x); if (t.h === arr.length - 1) c++; return; }
          for (let i = k; i < arr.length; i++) { [arr[k], arr[i]] = [arr[i], arr[k]]; perm(arr, k + 1); [arr[k], arr[i]] = [arr[i], arr[k]]; }
        };
        perm(Array.from({ length: p.n }, (_, i) => i + 1), 0);
        return { value: c, tol: 1e-9 };
      },
    },

    {
      id: "btreesplits",
      title: "How often does a B-tree split?",
      level: 3,
      prompt: () => T`In a B-tree, every node except the root holds between $100$ and $200$ keys. A node that reaches $201$ keys splits into two nodes of $100$ keys and sends its middle key up to its parent, which may then split as well, and a root that splits gets a new root above it. Starting from an empty tree, at most about how many splits can $10^6$ insertions cause, with no deletions?`,
      answer: {
        type: "number", approx: true,
        value: () => 1e4,
        traps: [
          { value: () => 3e6, say: "That lets every insertion split a node on every level. Splits like that can't happen often." },
          { value: () => 5e3, say: "That counts nodes as if they were full. They can be as little as half full." },
        ],
      },
      hints: [
        T`Don't count splits per insertion. What does each split add to the tree?`,
        T`Each split creates one new node, or two for the root, and with no deletions no node ever disappears. So how many nodes can a tree of $10^6$ keys have?`,
      ],
      solution: () => T`Every split adds at least one node, and nodes are never removed, so there are fewer splits than nodes at the end. Every node except the root holds at least $100$ keys, so a tree of $10^6$ keys has at most about $10^6/100 = 10^4$ nodes, and there are at most about $10^4$ splits, one per hundred insertions. Inserting the keys in increasing order comes close, since every split leaves behind a node of $100$ keys that's never touched again. A single insertion can split a node on every level, but most cause no split at all, so splitting costs $O(1/t)$ amortized per insertion when nodes hold at least $t$ keys.`,
      takeaway: "Count splits by the nodes they leave behind. Each node holds many keys, so splits are rare.",
      check: () => {
        // increasing insertions only ever touch the rightmost node on each level
        const cnt = [0];
        let splits = 0;
        for (let i = 0; i < 1e6; i++) {
          cnt[0]++;
          for (let l = 0; cnt[l] === 201; l++) {
            splits++;
            cnt[l] = 100;
            if (l + 1 === cnt.length) cnt.push(0);
            cnt[l + 1]++;
          }
        }
        return { value: splits, tol: 0.03 };
      },
    },

    {
      id: "skipp",
      title: "The best promotion probability",
      level: 3,
      prompt: () => T`A skip list keeps all $n$ keys in a bottom list, and each copy of a key is promoted to the list above with probability $p$, independently. A search starts at the left of the top list and moves right while the next key isn't past the target, and down otherwise. For large $n$, which $p$ minimizes the expected number of steps?`,
      answer: {
        type: "number", approx: true,
        value: () => 1 / Math.E,
        traps: [{ value: () => 0.5, say: "That's the usual choice, and it's close to the best, but not quite the best." }],
      },
      hints: [
        T`Trace a search path backwards, from where it ends in the bottom list. At each node it visited, did it arrive from above or from the left?`,
        T`It arrived from above exactly when that key was promoted, which has probability $p$. So how many backward steps does climbing one list take, on average?`,
        T`There are about $\log_{1/p}n$ lists, so the cost is about $\frac1p\log_{1/p}n = \frac{\ln n}{p\ln(1/p)}$. Maximize $p\ln(1/p)$.`,
      ],
      solution: () => T`Backwards, each step goes up with probability $p$ and left otherwise, so climbing a list takes $\frac1p$ steps on average, and there are about $\log_{1/p}n$ lists. The cost is about $\frac{\ln n}{p\ln(1/p)}$, and $p\ln(1/p)$ is largest where its derivative $\ln(1/p) - 1$ is zero, at $p = \frac1e \approx 0.37$. The cost there is $e\ln n \approx 1.88\log_2n$, against $2\log_2n$ at $p = \frac12$, and also $2\log_2n$ at $p = \frac14$. So the choice hardly matters for time, and a smaller $p$ saves space, which is why some implementations use $\frac14$.`,
      takeaway: T`Backward analysis turns a search path into coin flips, about $1/p$ steps per level.`,
      check: () => { let best = 0, arg = 0; for (let q = 0.01; q < 1; q += 0.0005) { const v = q * Math.log(1 / q); if (v > best) { best = v; arg = q; } } return { value: arg, tol: 0.01 }; },
      followups: [
        {
          id: "skipspace",
          title: "The space it saves",
          teaser: "Count all the copies.",
          level: 1,
          prompt: () => T`With $p = \frac14$ and $1200$ keys, what is the expected total number of nodes, over all the lists?`,
          answer: { type: "number", value: () => 1600, traps: [{ value: () => 2400, say: T`That's for $p = \frac12$.` }] },
          hints: [T`Each key has a tower of copies. It has a second copy with probability $\frac14$, a third with probability $\frac1{16}$, and so on.`],
          solution: () => T`A tower has $1 + \frac14 + \frac1{16} + \cdots = \frac43$ copies on average, so there are $1200 \cdot \frac43 = 1600$ nodes, against $2400$ for $p = \frac12$. The search costs about the same, $2\log_2n$ steps, for both.`,
          takeaway: T`A skip list with promotion probability $p$ has $\frac{n}{1 - p}$ nodes on average.`,
        },
      ],
    },
  ],
};
