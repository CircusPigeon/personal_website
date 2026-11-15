import { rng as makeRng } from "../num.js?v=4e31681f51bf";
import { fmtTex as N } from "../format.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";
const popcount = (x) => { let c = 0; while (x) { c += x & 1; x >>>= 1; } return c; };
const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return Math.round(c); };

// Min-heaps in 0-indexed arrays (position i here is position i + 1 on the page).
// Each returns the positions it touched and the number of swaps.
function siftUp(a, i) {
  const path = [i];
  let swaps = 0;
  while (i > 0) {
    const p = (i - 1) >> 1;
    if (a[p] <= a[i]) break;
    [a[p], a[i]] = [a[i], a[p]];
    i = p;
    path.push(i);
    swaps++;
  }
  return { path, swaps };
}
function siftDown(a, i, n = a.length) {
  const path = [i];
  let swaps = 0;
  for (;;) {
    const l = 2 * i + 1, r = l + 1;
    let m = i;
    if (l < n && a[l] < a[m]) m = l;
    if (r < n && a[r] < a[m]) m = r;
    if (m === i) break;
    [a[m], a[i]] = [a[i], a[m]];
    i = m;
    path.push(i);
    swaps++;
  }
  return { path, swaps };
}
const buildSwaps = (keys) => { const a = keys.slice(); let s = 0; for (let i = (a.length >> 1) - 1; i >= 0; i--) s += siftDown(a, i).swaps; return s; };
const insertSwaps = (keys) => { const a = []; let s = 0; for (const k of keys) { a.push(k); s += siftUp(a, a.length - 1).swaps; } return s; };
// Number of heaps on n distinct keys, by splitting the keys between the two subtrees of the root.
function heapCount(n) {
  if (n <= 1) return 1;
  let h = 0;
  while (2 ** (h + 1) - 1 <= n) h++;
  const last = n - (2 ** h - 1), half = 2 ** (h - 1);
  const left = 2 ** (h - 1) - 1 + Math.min(last, half), right = n - 1 - left;
  return choose(n - 1, left) * heapCount(left) * heapCount(right);
}

export default {
  id: "heaps",
  name: "Heaps & priority queues",
  short: "Heaps",
  area: "ds",
  blurb: T`Binary heaps stored in arrays, building one in linear time, $d$-ary heaps for Dijkstra's algorithm, binomial and Fibonacci heaps, and the sorting bound behind them all.`,
  seeAlso: ["searchtrees", "structures", "sums"],
  learn: {
    intro: T`A **priority queue** holds a set of keys and supports two main operations. Insert adds a key, and delete-min removes and returns the smallest one. Many also support decrease-key, which lowers a key that's already inside. Dijkstra's algorithm is the standard example. It keeps every unfinished vertex in a priority queue keyed by its tentative distance, repeatedly removes the closest one, and lowers its neighbours' keys when it finds shorter paths to them.

    A **binary heap** is the usual way to build one. It's a binary tree in which every level is full except possibly the last, which fills from the left, and it satisfies the **heap order**, meaning that every key is at most the keys of its children. So the smallest key is at the root. For example, the keys $1, 3, 2, 7, 4$, read level by level, form a heap, since $1$ is at most $3$ and $2$, and $3$ is at most $7$ and $4$.

    The shape is fixed, so the tree needs no pointers. Store the keys level by level in positions $1$ to $n$ of an array. Then position $i$ has its children at $2i$ and $2i + 1$, and its parent at $\lfloor i/2\rfloor$. Insert puts the new key at position $n + 1$ and swaps it with its parent while it's smaller, which is called sifting up. Delete-min moves the last key to the root and sifts it down, swapping it with its smaller child while it's larger. A heap has $\lfloor\log_2n\rfloor + 1$ levels, so both take $O(\log n)$ time. The rest of the page is about beating that.`,
    facts: [
      { name: "Array layout", tex: T`$$\operatorname{parent}(i) = \Big\lfloor\frac i2\Big\rfloor, \qquad \operatorname{children}(i) = 2i,\ 2i + 1$$`, when: T`Positions run from $1$ to $n$, level by level and left to right. Position $i$ is a leaf exactly when $2i > n$, so about half of every heap is leaves.` },
      { name: "Building a heap", tex: T`$$\sum_{h \ge 0}h\Big\lceil\frac{n}{2^{h+1}}\Big\rceil = O(n)$$`, when: T`The height of a position is the number of levels below it. Sifting down positions $\lfloor n/2\rfloor$ back to $1$ builds a heap. At most $\lceil n/2^{h+1}\rceil$ positions have height $h$, and each one falls at most $h$ levels. So building takes $O(n)$ time, while $n$ inserts can take $\Theta(n\log n)$.` },
      { name: T`$d$-ary heaps`, tex: T`$$\begin{aligned} \text{insert, decrease-key} &= O(\log_dn) \\ \text{delete-min} &= O(d\log_dn) \end{aligned}$$`, when: T`Here every node has $d$ children, so there are about $\log_dn$ levels. Sifting up compares once per level, but sifting down compares all $d$ children.` },
      { name: "Fibonacci heaps", tex: T`$$\begin{aligned} \text{insert, meld, decrease-key} &= O(1) \\ \text{delete-min} &= O(\log n) \end{aligned}$$`, when: T`These bounds are amortized, meaning averaged over any sequence of operations. Meld merges two heaps into one. They give Dijkstra's algorithm $O(m + n\log n)$ time on $n$ vertices and $m$ edges.` },
      { name: "The sorting bound", tex: T`$$\log_2n! \approx n\log_2n - 1.44\,n$$`, when: T`Inserting $n$ keys and then deleting the minimum $n$ times sorts them, and sorting by comparisons needs $\log_2n!$ comparisons. So no priority queue that only compares keys can make both insert and delete-min cost $o(\log n)$.` },
    ],
    sections: [
      {
        title: "Worked example, building a heap bottom up",
        body: T`Start from the array $9, 4, 7, 1, 8, 2, 6$ in positions $1$ to $7$. Positions $4$ to $7$ are leaves, so each of them is already a heap of one key. Sift down the other positions, from last to first.

        <ul>
          <li><b>Position $3$</b> holds $7$, with children $2$ and $6$. Swap it with the smaller child, $2$. The array is $9, 4, 2, 1, 8, 7, 6$.</li>
          <li><b>Position $2$</b> holds $4$, with children $1$ and $8$. Swap it with $1$, giving $9, 1, 2, 4, 8, 7, 6$.</li>
          <li><b>Position $1$</b> holds $9$, with children $1$ and $2$. Swap it with $1$, and $9$ lands at position $2$, whose children are $4$ and $8$. Swap it with $4$, giving $1, 4, 2, 9, 8, 7, 6$.</li>
        </ul>

        That's $4$ swaps, and the result is a heap, since $1 \le 4, 2$ and $4 \le 9, 8$ and $2 \le 7, 6$. Seven keys are too few to beat inserting them one at a time, which here also takes $4$ swaps, but the reason for the difference at scale is already visible. Four of the seven keys are leaves and never sift down. Two can fall one level, and only the root can fall two.`,
      },
      {
        title: "Why building is linear but inserting isn't",
        body: T`In the bottom-up build, a key at height $h$ falls at most $h$ levels. Half the positions have height $0$, a quarter have height $1$, an eighth have height $2$, and so on. So the total is at most about $n\big(\tfrac14 + \tfrac28 + \tfrac3{16} + \cdots\big) = n\sum_{h \ge 1}\frac{h}{2^{h+1}} = n$ swaps.

        Inserting the keys one at a time is different, because each new key rises toward the root, and most positions are far from the root. If the keys arrive in decreasing order, every key rises all the way, and the total is about $n\log_2n$ swaps. Sifting down costs a key its height and sifting up costs its depth, and a tree has many more deep positions than tall ones. Heapsort builds its heap in linear time, and then its $n$ delete-mins take the $O(n\log n)$ that the sorting bound says is unavoidable.`,
      },
      {
        title: T`$d$-ary heaps and Dijkstra's algorithm`,
        body: T`On a graph with $n$ vertices and $m$ edges, Dijkstra's algorithm does $n$ delete-mins and up to $m$ decrease-keys. With a binary heap each costs $O(\log n)$, for $O(m\log n)$ in all. But decrease-keys can be far more frequent, and they only sift up, which is cheap in a wide, shallow tree.

        A $d$-ary heap has about $\log_dn$ levels. Decrease-key costs $\log_dn$, and delete-min costs $d\log_dn$, since sifting down has to find the smallest of $d$ children on every level. So the total is about $(m + nd)\log_dn$, and the best $d$ balances the two terms. The resulting time is $O(m\log_{m/n}n)$, which is linear once $m \ge n^{1+\epsilon}$ for a constant $\epsilon > 0$.`,
      },
      {
        title: "Melding, laziness and Fibonacci heaps",
        body: T`A binary heap can't merge two heaps quickly, but a **binomial heap** can. It's a collection of heap-ordered trees whose sizes are distinct powers of $2$. A tree of size $2^k$ is made from two of size $2^{k-1}$ by **linking**, which makes the root with the larger key a child of the other root. For example, a heap of $13 = 1101_2$ keys has trees of sizes $8$, $4$ and $1$. Melding two binomial heaps is binary addition with each carry a link, so it takes $O(\log n)$ time.

        A **Fibonacci heap** is a lazy binomial heap. Insert and meld just add trees to a list of roots, and delete-min cleans up by linking roots with equal numbers of children until no two are alike. Decrease-key cuts the node away from its parent and makes it a root, and a parent that loses a second child is cut as well. These cascading cuts keep every tree bushy. A node with $k$ children has at least $F_{k+2}$ nodes in its subtree, where $F_j$ is the $j$th Fibonacci number, with $F_1 = F_2 = 1$. That grows like $\varphi^k$, with $\varphi = \frac{1 + \sqrt5}{2}$ the golden ratio, so no node has more than $\log_\varphi n \approx 1.44\log_2n$ children. Their constant factors are large, so pairing heaps or plain binary heaps are usually faster in practice.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>A heap isn't sorted.</b> Only the root is known. The largest key can be at any leaf, and searching for a given key takes linear time.</li>
          <li><b>Decrease-key needs to know where the key is.</b> Keep a table from items to positions and update it on every swap. Or insert a new copy and skip stale copies as they come out, which still gives Dijkstra's algorithm $O(m\log n)$ time, since $\log m \le 2\log n$.</li>
          <li><b>Sift down to the smaller child.</b> Swapping with the larger child breaks the heap order between the two children.</li>
          <li><b>Amortized isn't worst-case.</b> A single delete-min in a Fibonacci heap can take linear time, which matters in real-time systems.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "A binary heap, as a tree and as an array",
      caption: T`Insert keys and delete the minimum, and watch the path each key travels. The row underneath is the same heap, stored level by level. Rebuild shuffles new keys and builds a heap bottom up, and the count compares its swaps with inserting the same keys one at a time.`,
      mount(el) {
        const r = makeRng(5), MAX = 15;
        let a = [], path = [], last = "";
        const fresh = () => { let k; do k = r.int(1, 99); while (a.includes(k)); return k; };
        controls(el, [
          { id: "ins", type: "button", label: "Insert", primary: true, onClick: () => {
            if (a.length >= MAX) { last = "full, delete first"; path = []; draw(); return; }
            const k = fresh();
            a.push(k);
            const res = siftUp(a, a.length - 1);
            path = res.path;
            last = `insert ${k}, ${res.swaps} swap${res.swaps === 1 ? "" : "s"}`;
            draw();
          } },
          { id: "del", type: "button", label: "Delete min", onClick: () => {
            if (!a.length) return;
            const m = a[0], x = a.pop();
            if (a.length) { a[0] = x; const res = siftDown(a, 0); path = res.path; last = `removed ${m}, ${res.swaps} swap${res.swaps === 1 ? "" : "s"}`; }
            else { path = []; last = `removed ${m}`; }
            draw();
          } },
          { id: "re", type: "button", label: "Rebuild", onClick: () => rebuild() },
        ]);
        const box = div(el, "");
        const st = stats(el, [{ id: "n", label: "Keys" }, { id: "lv", label: "Levels" }, { id: "last", label: "Last step" }]);
        function rebuild() {
          const keys = [];
          while (keys.length < MAX) { const k = r.int(1, 99); if (!keys.includes(k)) keys.push(k); }
          a = keys.slice();
          let s = 0;
          for (let i = (a.length >> 1) - 1; i >= 0; i--) s += siftDown(a, i).swaps;
          path = [];
          last = `built with ${s} swaps, one at a time takes ${insertSwaps(keys)}`;
          draw();
        }
        function draw() {
          const W = 360, R = 14, dy = 50, top = 20;
          const depth = (i) => Math.floor(Math.log2(i + 1));
          const X = (i) => { const d = depth(i), j = i - (2 ** d - 1); return ((j + 0.5) * W) / 2 ** d; };
          const Y = (i) => top + depth(i) * dy;
          const hot = new Set(path);
          let h = "";
          for (let i = 1; i < a.length; i++) {
            const p = (i - 1) >> 1;
            h += `<line class="edge${hot.has(i) && hot.has(p) ? " hot" : ""}" x1="${X(i)}" y1="${Y(i)}" x2="${X(p)}" y2="${Y(p)}"/>`;
          }
          for (let i = 0; i < a.length; i++) {
            h += `<circle class="node${hot.has(i) ? " hot" : ""}" cx="${X(i)}" cy="${Y(i)}" r="${R}"/>`;
            h += `<text x="${X(i)}" y="${Y(i) + 4.5}" text-anchor="middle" style="font-size:13px${hot.has(i) ? ";fill:#fff" : ";fill:var(--ink)"}">${a[i]}</text>`;
          }
          // the array, one cell per position
          const cw = W / MAX, ay = top + 3 * dy + 36;
          for (let i = 0; i < MAX; i++) {
            const x = i * cw;
            h += `<rect x="${x + 1}" y="${ay}" width="${cw - 2}" height="24" rx="4" style="fill:${hot.has(i) && i < a.length ? "var(--accent)" : "var(--card)"};stroke:var(--line)"/>`;
            if (i < a.length) h += `<text x="${x + cw / 2}" y="${ay + 16}" text-anchor="middle" style="font-size:11px${hot.has(i) ? ";fill:#fff" : ";fill:var(--ink)"}">${a[i]}</text>`;
            h += `<text x="${x + cw / 2}" y="${ay - 5}" text-anchor="middle" class="muted-text" style="font-size:9px">${i + 1}</text>`;
          }
          box.innerHTML = "";
          const svg = document.createElementNS(NS, "svg");
          svg.setAttribute("viewBox", `0 0 ${W} ${ay + 28}`);
          svg.setAttribute("class", "pic");
          svg.innerHTML = h;
          box.appendChild(svg);
          st.update({ n: `${a.length}`, lv: a.length ? `${Math.floor(Math.log2(a.length)) + 1}` : "0", last: last || "–" });
        }
        rebuild();
      },
    },
    thumbs: [
      T`Work that moves keys down is cheap in a tree, because most keys are near the bottom. Work that moves them up is expensive for the same reason.`,
      T`Count the cost of a heap operation in levels, then ask how many levels there are. Wider trees trade cheaper sift-ups for dearer sift-downs.`,
      T`If a priority queue looks too fast, check whether it would sort faster than $\log_2n!$ comparisons allow.`,
      T`Laziness pays when the cleanup can be charged to the operations that made the mess, the way a Fibonacci heap's delete-min pays for earlier inserts.`,
    ],
    uses: [
      T`<b>Shortest paths and spanning trees.</b> Dijkstra's and Prim's algorithms are priority queues around a graph search, and their running times are exactly the heap's costs.`,
      T`<b>Scheduling and simulation.</b> Operating system schedulers, timers and discrete-event simulations keep pending events in a heap keyed by time.`,
      T`<b>Merging and selection.</b> Merging $k$ sorted lists takes $O(N\log k)$ time with a heap of the $k$ current heads, where $N$ is the total length, and the $k$ largest items of a stream fit in a heap of size $k$.`,
      T`<b>Sorting.</b> Heapsort sorts in place in $O(n\log n)$ worst-case time, and the introsort in most C++ standard libraries falls back on it when quicksort goes badly.`,
    ],
    refs: [
      { title: "Introduction to Algorithms, third edition", by: "Thomas Cormen, Charles Leiserson, Ronald Rivest and Clifford Stein", year: 2009, note: T`The heapsort chapter proves the linear-time build, and the Fibonacci heap chapter gives the full amortized analysis.` },
      { title: "Fibonacci heaps and their uses in improved network optimization algorithms", by: "Michael Fredman and Robert Tarjan", year: 1987, note: T`The paper that introduced Fibonacci heaps, with the applications to shortest paths and spanning trees.` },
      { title: "Algorithms, fourth edition", by: "Robert Sedgewick and Kevin Wayne", year: 2011, url: "https://algs4.cs.princeton.edu/24pq/", note: T`The priority queue section of the book's website, with code and pictures of binary heaps and heapsort.` },
    ],
  },

  problems: [
    {
      id: "leaves",
      title: "How much of a heap is leaves?",
      level: 1,
      gen: (r) => ({ n: r.pick([1000, 1001, 255, 100]) }),
      prompt: (p) => T`A binary heap stores $${N(p.n)}$ keys in positions $1$ to $${N(p.n)}$, with the children of position $i$ at positions $2i$ and $2i + 1$. How many of its positions are leaves?`,
      answer: { type: "number", int: true, value: (p) => p.n - Math.floor(p.n / 2) },
      hints: [T`Position $i$ is a leaf exactly when its first child, $2i$, would be past the end.`],
      solution: (p) => T`Position $i$ has a child exactly when $2i \le ${p.n}$, which means $i \le ${Math.floor(p.n / 2)}$. So positions $${Math.floor(p.n / 2) + 1}$ to $${p.n}$ are leaves, and there are $${p.n - Math.floor(p.n / 2)}$ of them. Every heap is about half leaves, which is why building one bottom up starts at position $\lfloor n/2\rfloor$.`,
      takeaway: T`The positions after $\lfloor n/2\rfloor$ are the leaves, about half the heap.`,
      check: (p) => { let c = 0; for (let i = 1; i <= p.n; i++) if (2 * i > p.n) c++; return { value: c, tol: 1e-9 }; },
      followups: [
        {
          id: "maxinheap",
          title: "The largest key in a min-heap",
          teaser: "Where can it hide?",
          level: 2,
          prompt: (p) => T`The heap holds $${N(p.n)}$ distinct keys, with the smallest at the root. How many comparisons does it take, in the worst case, to find the largest key?`,
          answer: { type: "number", int: true, value: (p) => p.n - Math.floor(p.n / 2) - 1, traps: [{ value: (p) => p.n - 1, say: "That scans the whole heap. Some positions can't possibly hold the largest key." }] },
          hints: [
            T`Can the largest key have a child?`,
            T`Can the largest key be at any leaf, in some valid heap? If so, how many comparisons does finding the largest of the leaves take?`,
          ],
          solution: (p) => { const L = p.n - Math.floor(p.n / 2); return T`A child must be larger than its parent, so the largest key has no children and sits at a leaf. Any leaf is possible. Put the largest key there and the others in sorted order, level by level, in the remaining positions, and every parent is still smaller than its children. So the answer is the largest of the $${L}$ leaves, which takes $${L - 1}$ comparisons, since every other leaf has to lose at least once. The heap order helps with the minimum and hardly at all with the maximum.`; },
          takeaway: T`A min-heap knows almost nothing about its maximum, which could be at any of the $\lceil n/2\rceil$ leaves.`,
        },
      ],
    },

    {
      id: "buildheap",
      title: "The most swaps a bottom-up build can make",
      level: 2,
      gen: (r) => ({ k: r.pick([10, 8]) }),
      prompt: (p) => T`Building a heap bottom up sifts down positions $\lfloor n/2\rfloor$, $\lfloor n/2\rfloor - 1$, and so on back to $1$. With $n = ${N(2 ** p.k - 1)}$ keys, which fill exactly $${p.k}$ levels, what is the largest total number of swaps it can make?`,
      answer: {
        type: "number", int: true,
        value: (p) => 2 ** p.k - 1 - p.k,
        traps: [{ value: (p) => (2 ** p.k - 1) * (p.k - 1), say: "That charges every key for the full height of the tree. Most keys start near the bottom, and keys only move down." }],
      },
      hints: [
        T`A key that starts at height $h$, meaning $h$ levels above the leaves, swaps at most $h$ times, and keys in decreasing order do that.`,
        (p) => T`Instead of adding up height times count, count each position once for every level it can fall. How many positions have height at least $1$, at least $2$, and so on up to $${p.k - 1}$?`,
      ],
      solution: (p) => { const n = 2 ** p.k - 1; return T`A key at height $h$ swaps at most $h$ times, and keys that start in decreasing order reach that. Counting each position once for every level it can fall, the total is the number of positions of height at least $1$, plus those of height at least $2$, and so on. The positions of height at least $h$ are the top $${p.k} - h$ levels, and there are $2^{${p.k} - h} - 1$ of them. So the total is $(2^{${p.k - 1}} - 1) + (2^{${p.k - 2}} - 1) + \cdots + (2^1 - 1) = ${2 ** p.k - 2} - ${p.k - 1} = ${N(n - p.k)}$, less than one swap per key. In general it's $n - \log_2(n + 1)$ for a full heap.`; },
      takeaway: T`A bottom-up build makes fewer swaps than there are keys, because a key can only fall as far as its height.`,
      check: (p) => { const n = 2 ** p.k - 1; return { value: buildSwaps(Array.from({ length: n }, (_, i) => n - i)), tol: 1e-9 }; },
      followups: [
        {
          id: "insertone",
          title: "One at a time instead",
          teaser: "Same keys, other direction.",
          level: 2,
          prompt: (p) => T`Now build the heap by inserting the same $${N(2 ** p.k - 1)}$ keys one at a time, each sifting up. What is the largest total number of swaps?`,
          answer: {
            type: "number", int: true,
            value: (p) => (p.k - 2) * 2 ** p.k + 2,
            traps: [{ value: (p) => 2 ** p.k - 1 - p.k, say: "That's the bottom-up build, where keys fall by their height. Sifting up costs a key its depth instead." }],
          },
          hints: [
            T`The key inserted at position $i$ can rise $\lfloor\log_2i\rfloor$ levels, all the way to the root, and keys arriving in decreasing order do that every time.`,
            (p) => T`Level $d$ has $2^d$ positions. Add up $d\,2^d$ for $d$ from $0$ to $${p.k - 1}$, using $\sum_{d=0}^{K}d\,2^d = (K - 1)2^{K+1} + 2$.`,
          ],
          solution: (p) => { const v = (p.k - 2) * 2 ** p.k + 2, b = 2 ** p.k - 1 - p.k; return T`Each key rises to the root, so the total is $\sum_{d=0}^{${p.k - 1}}d\,2^d = ${p.k - 2}\cdot2^{${p.k}} + 2 = ${N(v)}$, about $${Math.round(v / b)}$ times the bottom-up build's $${N(b)}$. Sifting up costs a key its depth and sifting down costs its height. Half the positions have depth $${p.k - 1}$ and height $0$, so the direction of travel is the whole difference.`; },
          takeaway: T`Inserting keys one at a time can take $\Theta(n\log n)$ swaps, because most positions are deep.`,
          check: (p) => { const n = 2 ** p.k - 1; return { value: insertSwaps(Array.from({ length: n }, (_, i) => n - i)), tol: 1e-9 }; },
        },
      ],
    },

    {
      id: "binomial",
      title: "Trees in a binomial heap",
      level: 1,
      gen: (r) => ({ n: r.pick([1000, 100, 255, 77]) }),
      prompt: (p) => T`A binomial heap is a collection of heap-ordered trees whose sizes are distinct powers of $2$. How many trees does a binomial heap with $${N(p.n)}$ keys have?`,
      answer: { type: "number", int: true, value: (p) => popcount(p.n), traps: [{ value: (p) => Math.floor(Math.log2(p.n)) + 1, say: T`That's the number of powers of $2$ up to $n$. Only some of them are tree sizes here.` }] },
      hints: [T`The sizes are distinct powers of $2$ that add up to $n$. In how many ways can that happen?`, T`Write $n$ in binary.`],
      solution: (p) => T`A sum of distinct powers of $2$ is a binary expansion, and it's unique. $${p.n} = ${p.n.toString(2)}_2$ has $${popcount(p.n)}$ ones, so the heap has $${popcount(p.n)}$ trees, of sizes ${[...p.n.toString(2)].reverse().map((b, i) => (b === "1" ? 2 ** i : 0)).filter(Boolean).reverse().map((s) => `$${s}$`).join(", ")}.`,
      takeaway: T`A binomial heap has one tree for each $1$ bit of $n$, so at most $\lfloor\log_2n\rfloor + 1$ trees.`,
      followups: [
        {
          id: "binomiallinks",
          title: "Links over many inserts",
          teaser: "Carries, again.",
          level: 2,
          prompt: (p) => T`Inserting a key adds a tree of size $1$. Whenever two trees have the same size, they're linked into one tree twice as big, like a carry in binary addition. Starting from an empty heap, how many links do $${N(p.n)}$ inserts make in total?`,
          answer: {
            type: "number", int: true,
            value: (p) => p.n - popcount(p.n),
            traps: [{ value: (p) => p.n * Math.floor(Math.log2(p.n)), say: "That charges every insert for the longest possible chain of carries. Long chains are rare." }],
          },
          hints: [T`Each link turns two trees into one. How many trees are created in total, and how many are left at the end?`],
          solution: (p) => T`The inserts create $${N(p.n)}$ trees, and at the end there are $${popcount(p.n)}$, one per $1$ bit. Each link reduces the number of trees by one, so there were $${N(p.n)} - ${popcount(p.n)} = ${N(p.n - popcount(p.n))}$ links, fewer than one per insert. This is the binary counter argument with the number of trees as the potential. A single insert can link $\log_2n$ times, but the average is below $1$.`,
          takeaway: "Counting what's left at the end bounds the total work. Each link removes one tree, so links never outnumber inserts.",
          check: (p) => { const size = []; let links = 0; for (let i = 0; i < p.n; i++) { let k = 0; while (size[k]) { size[k] = 0; k++; links++; } size[k] = 1; } return { value: links, tol: 1e-9 }; },
        },
      ],
    },

    {
      id: "dary",
      title: T`Choosing $d$ for Dijkstra's algorithm`,
      level: 2,
      gen: (r) => r.pick([{ n: 1e4, m: 1e6 }, { n: 1e5, m: 1e6 }, { n: 1e3, m: 1e6 }]),
      prompt: (p) => T`Dijkstra's algorithm on a graph with $n$ vertices and $m$ edges does $n$ delete-mins and up to $m$ decrease-keys. You keep the vertices in a $d$-ary heap, where every node has up to $d$ children. With $n = ${N(p.n)}$ and $m = ${N(p.m)}$, which $d$ makes the total work of the decrease-keys about equal to that of the delete-mins?`,
      answer: { type: "number", value: (p) => p.m / p.n, traps: [{ value: () => 2, say: "That's a binary heap. It makes delete-min cheap, but here decrease-keys are far more frequent." }] },
      hints: [
        T`A decrease-key sifts up, comparing with one parent per level. A delete-min sifts down, comparing with all $d$ children per level to find the smallest.`,
        T`With about $\log_dn$ levels, they cost about $\log_dn$ and $d\log_dn$.`,
        T`Set the totals $m\log_dn$ and $nd\log_dn$ equal.`,
      ],
      solution: (p) => { const d = p.m / p.n, L = Math.round(Math.log(p.n) / Math.log(d)); return T`Setting $m\log_dn = nd\log_dn$ gives $d = m/n = ${N(d)}$. Then $\log_{${N(d)}}${N(p.n)} = ${L}$, so a decrease-key costs about $${L}$ steps and a delete-min about $${N(d * L)}$, for about $${N(2 * p.m * L)}$ in total. A binary heap would take about $m\log_2n \approx ${N(p.m * Math.log2(p.n), 2)}$. In general the choice $d = m/n$ gives $O(m\log_{m/n}n)$ time, which is linear once $m \ge n^{1+\epsilon}$.`; },
      takeaway: T`Make the heap $m/n$ wide, so that the frequent operation, decrease-key, gets cheap.`,
      followups: [
        {
          id: "darywide",
          title: "Why not wider still?",
          teaser: "A flat heap has its own cost.",
          level: 1,
          prompt: () => T`A wider heap is shallower, so decrease-keys get cheaper as $d$ grows. What goes wrong if you take $d = n$, so the heap is just a root and its children?`,
          answer: {
            type: "choice",
            options: () => [T`Each delete-min must scan up to $n$ children to find the new minimum, so the $n$ delete-mins cost about $n^2$`, "The heap property can no longer be maintained", T`Decrease-keys become slow, since a key can rise $n$ levels`, "Inserting a vertex needs a new level every time"],
            correct: () => 0,
            why: [null, "It can. The root is the minimum and every child is at least the root.", "With one level below the root, a key rises at most once.", T`With $d = n$, every vertex fits directly under the root.`],
          },
          hints: [T`A delete-min replaces the root and sifts down. At each level it looks at all $d$ children.`],
          solution: () => T`With $d = n$, a decrease-key costs $O(1)$, but each delete-min has to scan up to $n$ children, so the total is about $m + n^2$. That is the array implementation of Dijkstra, good for dense graphs and bad for sparse ones. The choice $d = m/n$ balances the two kinds of operation and gives $O(m\log_{m/n}n)$, which is linear once $m \ge n^{1+\epsilon}$.`,
          takeaway: T`Widening a heap moves cost from decrease-key to delete-min, and $d = m/n$ balances them.`,
        },
      ],
    },

    {
      id: "kthpos",
      title: T`Where can the $k$th smallest key be?`,
      level: 2,
      gen: (r) => ({ k: r.pick([4, 5, 6]) }),
      prompt: (p) => T`A min-heap holds $1000$ distinct keys in positions $1$ to $1000$. How many different positions could hold its ${["", "", "", "", "4th", "5th", "6th"][p.k]} smallest key?`,
      answer: {
        type: "number", int: true,
        value: (p) => 2 ** p.k - 2,
        traps: [
          { value: (p) => 2 ** p.k - 1, say: "The root always holds the smallest key." },
          { value: (p) => 2 ** (p.k - 1), say: "That's only the deepest level it can reach. It can be higher up too." },
        ],
      },
      hints: [
        (p) => T`Every ancestor of a key is smaller than it. So how deep can the key with only $${p.k - 1}$ smaller keys be?`,
        T`Check that every position at the depths you allow really is possible. Where would you put the smaller keys that aren't on its path?`,
      ],
      solution: (p) => T`All ancestors of a key are smaller, and only $${p.k - 1}$ keys are smaller than this one, so its depth is at most $${p.k - 1}$. It can't be the root, which holds the smallest key. Every position at depth $1$ to $${p.k - 1}$ is possible. Put smaller keys on the path down to it, put any remaining smaller keys in the root's other subtree, and fill everything else with larger keys. Depths $1$ to $${p.k - 1}$ have $2 + 4 + \cdots + ${2 ** (p.k - 1)} = ${2 ** p.k - 2}$ positions. So the $k$ smallest keys of a heap all sit in its top $k$ levels, which is why they can be listed in $O(k\log k)$ time without touching the rest.`,
      takeaway: T`The $k$th smallest key of a heap is at depth at most $k - 1$, because all its ancestors are smaller.`,
    },

    {
      id: "secondsmallest",
      title: "The smallest and the runner-up",
      level: 3,
      prompt: () => T`What is the smallest number of comparisons that always suffices to find both the smallest and the second smallest of $1024$ distinct keys?`,
      answer: {
        type: "number", int: true,
        value: () => 1032,
        traps: [
          { value: () => 2045, say: T`That finds the smallest, then scans the other $1023$ keys again. The second search can reuse what the first one learned.` },
          { value: () => 1023, say: "That's enough for the smallest alone. The second smallest still has to be found." },
        ],
      },
      hints: [
        T`Find the smallest with a knockout tournament. Pair the keys up, keep the smaller of each pair, and repeat. A tournament is a heap built out of matches.`,
        T`The second smallest beats every key except the smallest. So which match did it lose?`,
        T`The keys the smallest beat directly are the only candidates. How many matches did the smallest play?`,
      ],
      solution: () => T`The tournament takes $1023$ comparisons, one for each key it eliminates. The second smallest only loses to the smallest, so it was knocked out by the smallest directly. The smallest played one match per round, $\log_21024 = 10$ in all, so the second smallest is the smallest of those $10$ opponents, which takes $9$ more comparisons. That's $1023 + 9 = 1032$. No method does better in the worst case. Every key but the smallest must lose a comparison, an adversary can make the smallest key win about $\log_2n$ of them, and every key it beat except the runner-up must then lose a second time. In general it's $n + \lceil\log_2n\rceil - 2$.`,
      takeaway: T`Finding the runner-up costs only $\log_2n$ extra comparisons, because it must have lost to the winner directly.`,
      check: (p, r) => {
        const n = 1024;
        let worst = 0;
        for (let t = 0; t < 20; t++) {
          const keys = r.shuffle(Array.from({ length: n }, (_, i) => i));
          let c = 0, round = keys.map((k) => ({ k, beat: [] }));
          while (round.length > 1) {
            const next = [];
            for (let i = 0; i < round.length; i += 2) { c++; const [w, l] = round[i].k < round[i + 1].k ? [round[i], round[i + 1]] : [round[i + 1], round[i]]; w.beat.push(l.k); next.push(w); }
            round = next;
          }
          const cand = round[0].beat;
          let best = cand[0];
          for (let i = 1; i < cand.length; i++) { c++; if (cand[i] < best) best = cand[i]; }
          if (best !== 1) return { value: -1, tol: 0 };
          worst = Math.max(worst, c);
        }
        return { value: worst, tol: 1e-9 };
      },
    },

    {
      id: "countheaps",
      title: "How many heaps are there?",
      level: 3,
      prompt: () => T`In how many ways can the keys $1, 2, \ldots, 7$ be placed in positions $1$ to $7$ so that they form a heap, with every key smaller than its children?`,
      answer: {
        type: "number", int: true,
        value: () => 80,
        traps: [
          { value: () => 720, say: T`The root has to be $1$, but the other six keys can't go anywhere. Each subtree must be a heap too.` },
          { value: () => 8, say: "That counts the heaps each subtree can form once its keys are chosen, but not the ways of choosing which keys go left." },
        ],
      },
      hints: [
        T`The root must be $1$. The other six keys split between the two subtrees, three on each side.`,
        T`Which three keys go to the left subtree can be chosen freely. Why?`,
        T`Three keys form a heap in how many ways?`,
      ],
      solution: () => T`The root is $1$. Any three of the other six keys can go to the left subtree, since the two subtrees don't constrain each other, which gives $\binom63 = 20$ choices. A subtree of three keys has its smallest key on top and the other two in either order, so $2$ heaps each. That's $20 \cdot 2 \cdot 2 = 80$ heaps, out of $5040$ arrangements. Heaps are rare, but not as rare as sorted arrays, which is why building one is cheaper than sorting.`,
      takeaway: "Count heaps recursively. The root is forced, the keys split freely between the subtrees, and each subtree is a smaller heap.",
      check: () => {
        let c = 0;
        const perm = (arr, k) => {
          if (k === arr.length) { if (arr.every((v, i) => i === 0 || arr[(i - 1) >> 1] < v)) c++; return; }
          for (let i = k; i < arr.length; i++) { [arr[k], arr[i]] = [arr[i], arr[k]]; perm(arr, k + 1); [arr[k], arr[i]] = [arr[i], arr[k]]; }
        };
        perm([1, 2, 3, 4, 5, 6, 7], 0);
        return { value: c, tol: 1e-9 };
      },
      followups: [
        {
          id: "heapprob",
          title: "A random array that's already a heap",
          teaser: "Every subtree must be won by its root.",
          level: 2,
          prompt: () => T`The keys $1$ to $15$ are placed in positions $1$ to $15$ in uniformly random order. What is the probability that they form a heap?`,
          answer: { type: "number", value: () => 1 / 59535, traps: [{ value: () => 1 / 15, say: "That's the chance that the root is right. Every subtree needs its smallest key on top as well." }] },
          hints: [
            T`The arrangement is a heap exactly when every position holds the smallest key of its own subtree.`,
            T`The root's subtree has $15$ keys, so the root is right with probability $\frac1{15}$. Given that, the two subtrees of $7$ are random arrangements of their own keys, independently of each other.`,
          ],
          solution: () => T`A position holds the smallest key of its subtree with probability $\frac1{\text{subtree size}}$, and these events are independent, so the probability is the product of $\frac1{\text{size}}$ over all positions. The sizes are $15$ once, $7$ twice, $3$ four times and $1$ eight times, so the probability is $\frac1{15 \cdot 7^2 \cdot 3^4} = \frac1{59535}$. The same product gives the $80$ heaps on $7$ keys, as $\frac{7!}{7 \cdot 3 \cdot 3}$. It also counts the insertion orders that build a perfectly balanced binary search tree, for the same reason.`,
          takeaway: T`A random arrangement is a heap with probability $\prod_v\frac1{\operatorname{size}(v)}$, one factor for each subtree.`,
          check: () => ({ value: heapCount(15) / Array.from({ length: 15 }, (_, i) => i + 1).reduce((x, y) => x * y, 1), tol: 1e-6 }),
        },
      ],
    },
  ],
};
