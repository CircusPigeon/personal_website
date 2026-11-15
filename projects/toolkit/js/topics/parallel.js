import { rng as makeRng } from "../num.js?v=4e31681f51bf";
import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

// Two scans of an array, as a list of rounds. Each round is the array after it and the
// positions it changed. Hillis–Steele does n log n work in log n rounds, and the in-place
// up-sweep and down-sweep does about 2n work in about 2 log n rounds.
function hillisSteele(a) {
  const rounds = [];
  let x = a.slice();
  for (let d = 1; d < x.length; d *= 2) {
    const y = x.slice(), changed = [];
    for (let i = d; i < x.length; i++) { y[i] = x[i] + x[i - d]; changed.push(i); }
    x = y;
    rounds.push({ x: x.slice(), changed });
  }
  return rounds;
}
function sweeps(a) {
  const rounds = [], x = a.slice(), n = x.length;
  for (let d = 1; d < n; d *= 2) {
    const changed = [];
    for (let i = 2 * d - 1; i < n; i += 2 * d) { x[i] += x[i - d]; changed.push(i); }
    rounds.push({ x: x.slice(), changed });
  }
  for (let d = n / 4; d >= 1; d /= 2) {
    const changed = [];
    for (let i = 3 * d - 1; i < n; i += 2 * d) { x[i] += x[i - d]; changed.push(i); }
    if (changed.length) rounds.push({ x: x.slice(), changed });
  }
  return rounds;
}
// time with p processors when each round's operations are shared out evenly
const timeOn = (rounds, p) => rounds.reduce((t, r) => t + Math.ceil(r.changed.length / p), 0);

export default {
  id: "parallel",
  name: "Parallel algorithms",
  short: "Parallel",
  area: "models",
  blurb: "Work and span, Brent's bound, parallel prefix sums, list ranking by pointer jumping, and why the longest chain of dependencies limits every speedup.",
  seeAlso: ["distributed", "sums", "spacetime"],
  learn: {
    intro: T`A parallel algorithm shares its operations among many processors at once. The simplest way to reason about one is to forget the processors and draw the computation as a **dependency graph**, whose nodes are unit-time operations and whose edges say which results each operation needs. Two numbers summarize it. The **work** $W$ is the number of operations, which is the time on one processor. The **span** $D$, also called the depth, is the number of operations on the longest path, which is the time on unboundedly many processors, since the operations along a path have to happen one after another. For example, adding up $n$ numbers one at a time has work $n - 1$ and span $n - 1$, while adding them in pairs, then pairs of pairs, has the same work and span $\lceil\log_2n\rceil$.

    Write $T_p$ for the time on $p$ processors. It's at least $\frac Wp$, since only $p$ operations happen per step, and at least $D$. Brent's theorem says that a greedy schedule, which never leaves a processor idle while some operation is ready, gets within a factor of $2$ of both, with $T_p \le \frac Wp + D$. So a good parallel algorithm keeps $W$ close to the best sequential time and makes $D$ small, typically a power of $\log n$. The ratio $\frac WD$, called the **parallelism**, is about the number of processors it can keep busy.`,
    facts: [
      { name: "Work and span", tex: T`$$\max\Big(\frac Wp,\ D\Big) \le T_p \le \frac Wp + D$$`, when: T`$W$ is the work, $D$ the span and $T_p$ the time on $p$ processors. The upper bound holds for any greedy schedule, which never idles a processor while an operation is ready.` },
      { name: "Parallelism", tex: T`$$\frac{W}{T_p} \approx p \quad \text{as long as } p \ll \frac WD$$`, when: T`The speedup is $W/T_p$. Past about $\frac WD$ processors the span dominates, and extra processors barely help.` },
      { name: "Amdahl's law", tex: T`$$\text{speedup} \le \frac{1}{f + (1 - f)/p}$$`, when: T`$f$ is the fraction of the one-processor running time that can't be parallelized. As $p$ grows the bound tends to $\frac1f$.` },
      { name: "Parallel prefix sums", tex: T`$$W = O(n), \qquad D = O(\log n)$$`, when: T`Add neighbouring pairs, find the prefix sums of the $\frac n2$ pair sums recursively, then fill in the remaining positions with one more addition each. A prefix sum, or scan, is a building block for sorting, filtering and much else.` },
      { name: "Pointer jumping", tex: T`$$\operatorname{next}(v) \leftarrow \operatorname{next}(\operatorname{next}(v))$$`, when: T`Every node of a linked list replaces its pointer with its successor's, all at the same time, so each pointer skips twice as far each round. Adding up the distances skipped ranks the list in $O(\log n)$ rounds, though with $O(n\log n)$ work.` },
    ],
    sections: [
      {
        title: "Worked example, prefix sums in parallel",
        body: T`Take $a = 3, 1, 4, 1, 5, 9, 2, 6$. The prefix sums are $S_j = a_1 + \cdots + a_j$, and sequentially they take $7$ additions in a row.

        <ul>
          <li><b>Pair up.</b> In one parallel step, add neighbouring pairs to get $4, 5, 14, 8$.</li>
          <li><b>Recurse.</b> The prefix sums of the pairs are $4, 9, 23, 31$, computed the same way in two more levels. They are exactly $S_2, S_4, S_6, S_8$.</li>
          <li><b>Fill in.</b> In one more parallel step, each odd position adds its own entry to the even prefix before it. $S_1 = 3$, $S_3 = S_2 + a_3 = 8$, $S_5 = S_4 + a_5 = 14$ and $S_7 = S_6 + a_7 = 25$.</li>
        </ul>

        The result is $3, 4, 8, 9, 14, 23, 25, 31$. Each level halves the problem with $O(n)$ additions done in $O(1)$ parallel steps, so $W(n) = W(\frac n2) + O(n) = O(n)$ and $D(n) = D(\frac n2) + O(1) = O(\log n)$. The work is about $2n$, twice the sequential count, and that factor of $2$ comes back in one of the problems.`,
      },
      {
        title: "Brent's theorem and the critical path",
        body: T`Why does a greedy schedule finish within $\frac Wp + D$ steps? Call a step complete if all $p$ processors are busy, and incomplete otherwise. There are at most $\frac Wp$ complete steps, since each does $p$ of the $W$ operations. In an incomplete step, every ready operation runs, including the first remaining operation on every longest path, so the longest remaining path gets shorter by one. That can happen at most $D$ times.

        For example, with $W = 10^6$, $D = 10^3$ and $p = 100$, any greedy schedule finishes within $10^4 + 10^3$ steps, a speedup of over $90$. With $p = 10^4$ the bound is $100 + 1000$ steps, and the span has taken over. The longest path is called the **critical path**, and shortening it is usually the whole game in designing a parallel algorithm.`,
      },
      {
        title: "Work efficiency",
        body: T`An algorithm is **work-efficient** if its work is within a constant factor of the best sequential time. That matters because real machines have far fewer processors than the parallelism of most algorithms, so $T_p \approx \frac Wp$, and wasted work is lost speedup.

        The simplest parallel scan, due to Hillis and Steele, has every position add the value $d$ places to its left, for $d = 1, 2, 4, \ldots$. It takes only $\log_2n$ rounds but does about $n\log_2n$ additions, so it beats the work-efficient scan only when the processors number close to $n$. List ranking has the same problem. Pointer jumping does $n$ updates in each of $\log_2n$ rounds. The work-efficient version uses coin flips to choose nodes that can be spliced out of the list at once without any two being neighbours, shrinks the list by a constant fraction each round, ranks the small list, and puts the removed nodes back.`,
      },
      {
        title: "PRAMs and NC",
        body: T`The classical model is the **PRAM**, a set of processors sharing one memory in lockstep. Its variants differ on simultaneous access to a cell. EREW allows neither concurrent reads nor concurrent writes, CREW allows concurrent reads, and CRCW allows both, with some rule for conflicting writes. The rule matters. On a CRCW PRAM, $n$ processors compute the OR of $n$ bits in one step, since every processor holding a $1$ writes $1$ to the same cell, while with exclusive writes it takes $\Theta(\log n)$ steps.

        Problems with polynomial work and span $O(\log^cn)$ for a constant $c$ form the class $\cls{NC}$, the problems that parallelize well. Sorting, matrix multiplication, connectivity and matching in bipartite graphs with random bits are in it. Problems that are $\cls{P}$-complete under suitable reductions, such as evaluating a circuit or finding a maximum flow, are believed not to be. If they were, every polynomial-time problem would have a polylogarithmic-span algorithm.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Span is about dependencies, not processors.</b> It's a property of the algorithm, and no machine runs it faster than $D$ steps.</li>
          <li><b>Parallelism caps the speedup.</b> Past $\frac WD$ processors, more hardware buys almost nothing.</li>
          <li><b>Work-efficiency comes first.</b> An algorithm with $\log n$ times the work needs $\log n$ times as many processors just to break even.</li>
          <li><b>The model ignores communication.</b> Work and span count operations, not data movement, and on real machines memory traffic and synchronization often dominate.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Two ways to scan sixteen numbers",
      caption: T`Each row is the array after one parallel round, and the highlighted cells are the additions done in that round. Hillis–Steele uses fewer rounds but many more additions. The time on $p$ processors shares each round's additions among the processors, and the work-efficient scan wins until $p$ gets close to the number of entries.`,
      mount(el) {
        const r = makeRng(23), n = 16;
        let a, method = "sweep", p = 4;
        const fresh = () => { a = Array.from({ length: n }, () => r.int(1, 9)); };
        controls(el, [
          { id: "m", type: "seg", label: "scan", options: [["sweep", "work-efficient"], ["hs", "Hillis–Steele"]], value: method },
          { id: "p", type: "range", label: "processors", min: 1, max: 16, step: 1, value: p, fmt: (v) => `${v}` },
          { id: "new", type: "button", label: "New numbers", onClick: () => { fresh(); draw(); } },
        ], (v) => { method = v.m; p = v.p; draw(); });
        const box = div(el, "");
        const st = stats(el, [{ id: "w", label: "Work, additions" }, { id: "d", label: "Span, rounds" }, { id: "t", label: "Time with these processors" }, { id: "o", label: "Other scan, same processors" }]);
        function draw() {
          const rounds = method === "hs" ? hillisSteele(a) : sweeps(a), other = method === "hs" ? sweeps(a) : hillisSteele(a);
          const W = 360, cw = W / n, rh = 20, gap = 4, top = 2;
          let h = "";
          const row = (vals, changed, y) => {
            const ch = new Set(changed);
            vals.forEach((v, i) => {
              h += `<rect x="${i * cw + 1}" y="${y}" width="${cw - 2}" height="${rh}" rx="3" style="fill:${ch.has(i) ? "var(--accent)" : "var(--card)"};stroke:${ch.has(i) ? "var(--accent)" : "var(--line)"}"/>`;
              h += `<text x="${(i + 0.5) * cw}" y="${y + 14}" text-anchor="middle" style="font-size:${v >= 100 ? 8.5 : 10}px;fill:${ch.has(i) ? "#fff" : "var(--ink)"}">${v}</text>`;
            });
          };
          row(a, [], top);
          rounds.forEach((rd, j) => row(rd.x, rd.changed, top + (j + 1) * (rh + gap) + 6));
          const H = top + (rounds.length + 1) * (rh + gap) + 8;
          box.innerHTML = "";
          const svg = document.createElementNS(NS, "svg");
          svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
          svg.setAttribute("class", "pic");
          svg.innerHTML = h;
          box.appendChild(svg);
          const work = rounds.reduce((s, rd) => s + rd.changed.length, 0);
          st.update({ w: `${work}`, d: `${rounds.length}`, t: `${timeOn(rounds, p)} steps`, o: `${timeOn(other, p)} steps` });
        }
        fresh();
        draw();
      },
    },
    thumbs: [
      T`Compute work and span separately. Work adds over everything, and span adds only along the longest chain of dependent steps.`,
      T`For divide and conquer, work adds across the subproblems at a level, while span takes the maximum over them and adds over the levels.`,
      T`Make an algorithm work-efficient first, then shorten its span. Real machines have few processors compared with $\frac WD$.`,
      T`To remove many items from a list or graph at once, pick an independent set at random, so that no two chosen items interfere.`,
    ],
    uses: [
      T`<b>GPUs.</b> Scans, reductions and sorts are the core primitives of GPU programming, and their work-efficient forms are what libraries ship.`,
      T`<b>Multicore runtimes.</b> Cilk, OpenMP tasks and Java's fork-join pool use work-stealing schedulers, whose running time is $\frac Wp + O(D)$ in expectation.`,
      T`<b>Big data.</b> MapReduce and Spark pipelines are parallel algorithms whose span is the number of rounds of communication between machines.`,
      T`<b>Hardware.</b> Carry-lookahead adders compute all the carries of an addition with a parallel prefix circuit of logarithmic depth.`,
    ],
    refs: [
      { title: "An Introduction to Parallel Algorithms", by: "Joseph JáJá", year: 1992, note: T`The classic PRAM textbook, covering prefix sums, list ranking, trees, graphs and sorting.` },
      { title: "Introduction to Algorithms", by: "Thomas Cormen, Charles Leiserson, Ronald Rivest and Clifford Stein", year: 2022, note: T`The chapter on parallel algorithms covers work, span, greedy scheduling and parallel merge sort.` },
      { title: "Prefix sums and their applications", by: "Guy Blelloch", year: 1990, note: T`A short, readable account of the work-efficient scan and the many algorithms built on it.` },
    ],
  },

  problems: [
    {
      id: "parallelism",
      title: "How many processors are worth using?",
      level: 1,
      prompt: () => T`An algorithm has work $W = 10^9$ and span $D = 10^5$. Roughly how many processors can it keep busy before extra processors stop helping much?`,
      answer: { type: "number", approx: true, value: () => 1e4, traps: [{ value: () => 1e9, say: "That's the work. The span limits how many operations can run at once on average." }] },
      hints: [T`The time is at least $D$ however many processors there are. When does $\frac Wp$ fall to $D$?`],
      solution: () => T`The parallelism is $\frac WD = \frac{10^9}{10^5} = 10^4$. Below that many processors the time is close to $\frac Wp$ and the speedup is close to $p$. Above it, the time can't drop below $D = 10^5$, so the speedup can't pass $10^4$.`,
      takeaway: T`The parallelism $\frac WD$ is the most speedup an algorithm can give.`,
      followups: [
        {
          id: "brent",
          title: "Brent's bound at the crossover",
          teaser: "Plug in.",
          level: 1,
          prompt: () => T`With $p = 10^4$ processors and a greedy scheduler, at most how many steps does Brent's theorem allow?`,
          answer: { type: "number", approx: true, value: () => 2e5, traps: [{ value: () => 1e5, say: "That's the lower bound. Brent's theorem adds the two terms." }] },
          hints: [T`$T_p \le \frac Wp + D$.`],
          solution: () => T`$\frac{10^9}{10^4} + 10^5 = 2 \cdot 10^5$ steps, while the lower bound is $\max(10^5, 10^5) = 10^5$. At $p = \frac WD$ the greedy schedule might be off by its full factor of $2$, a speedup of $5000$ instead of $10^4$.`,
          takeaway: T`At $p = \frac WD$ processors the two terms of Brent's bound are equal, and the speedup is at least about $\frac p2$.`,
        },
      ],
    },

    {
      id: "amdahl",
      title: "Amdahl's law",
      level: 1,
      prompt: () => T`$5\%$ of a program's running time can't be parallelized, and the rest parallelizes perfectly. With unlimited processors, what is the largest possible speedup?`,
      answer: { type: "number", value: () => 20, traps: [{ value: () => 95, say: T`That treats $95\%$ as the speedup. The $5\%$ that stays sequential sets the limit.` }] },
      hints: [T`With unlimited processors the parallel part takes no time at all. How long does the rest take?`],
      solution: () => T`The sequential $5\%$ still takes $0.05$ of the original time, so the speedup is at most $\frac1{0.05} = 20$, however many processors there are.`,
      takeaway: T`A sequential fraction $f$ caps the speedup at $\frac1f$.`,
      followups: [
        {
          id: "amdahlp",
          title: "Half the limit",
          teaser: "Diminishing returns.",
          level: 2,
          prompt: () => T`How many processors give a speedup of $10$, half the limit?`,
          answer: { type: "number", value: () => 19, traps: [{ value: () => 10, say: T`With $10$ processors the sequential part drags the speedup well below $10$.` }] },
          hints: [T`Solve $\frac1{0.05 + 0.95/p} = 10$.`],
          solution: () => T`The time is $0.05 + \frac{0.95}p$ of the original, and a speedup of $10$ needs that to be $0.1$. So $\frac{0.95}p = 0.05$ and $p = 19$. Half the possible speedup needs $19$ processors, and the other half needs infinitely many more.`,
          takeaway: T`Reaching half of Amdahl's limit takes about $\frac1f$ processors, and the rest of the limit is never reached.`,
        },
      ],
    },

    {
      id: "treesum",
      title: "Adding a million numbers",
      level: 2,
      prompt: () => T`$2^{20}$ numbers are to be added up with $2^{10}$ processors. Each processor first adds the $2^{10}$ numbers in its own block, one at a time. Then the $2^{10}$ partial sums are combined in pairs, then pairs of pairs, and so on. How many steps does it take?`,
      answer: { type: "number", int: true, value: () => 1033, traps: [{ value: () => 20, say: T`That's the span with a million processors. Here each processor has a block of $1024$ numbers to get through first.` }] },
      hints: [T`Adding $1024$ numbers one at a time takes $1023$ steps. How many rounds of pairing does it take to combine $1024$ partial sums?`],
      solution: () => T`The blocks take $2^{10} - 1 = 1023$ steps, all processors working at once, and combining $2^{10}$ partial sums in pairs takes $10$ more rounds. That's $1033$ steps, against $2^{20} - 1$ for one processor, a speedup of about $1015$ with $1024$ processors. Blocking keeps the work at $n - 1$, so almost nothing is wasted.`,
      takeaway: T`With $p$ processors and $n \gg p$ items, work sequentially on blocks of $\frac np$ and combine the results in a tree, for time $\frac np + \log_2p$.`,
      check: () => { const n = 2 ** 20, p = 2 ** 10; return { value: n / p - 1 + Math.log2(p), tol: 1e-9 }; },
    },

    {
      id: "pointerjump",
      title: "Rounds of pointer jumping",
      level: 1,
      prompt: () => T`A linked list has $1000$ nodes, and the last node points to itself. In each round, every node at once replaces its pointer with its successor's pointer. After how many rounds does every node point to the last node?`,
      answer: { type: "number", int: true, value: () => 10, traps: [{ value: () => 999, say: "That's walking the list one step at a time. Pointer jumping doubles each pointer's reach every round." }] },
      hints: [T`After $r$ rounds, how far along the list does each pointer reach?`],
      solution: () => T`After $r$ rounds each node points $2^r$ places ahead, or to the last node if that's closer. The first node is $999$ places from the end, and $2^{10} = 1024 \ge 999 > 2^9$, so $10$ rounds are needed.`,
      takeaway: T`Pointer jumping doubles every pointer's reach each round, so $\lceil\log_2n\rceil$ rounds reach the end.`,
      check: () => { const n = 1000; let nx = Array.from({ length: n }, (_, i) => Math.min(i + 1, n - 1)), r = 0; while (nx.some((v) => v !== n - 1)) { nx = nx.map((v) => nx[v]); r++; } return { value: r, tol: 1e-9 }; },
      followups: [
        {
          id: "randommate",
          title: "Splicing out nodes at random",
          teaser: "A work-efficient alternative.",
          level: 2,
          prompt: () => T`To save work, each node instead flips a fair coin, and a node is spliced out of the list if it flipped heads and its successor flipped tails. What fraction of the nodes is spliced out in a round, on average?`,
          answer: { type: "number", value: () => 0.25, traps: [{ value: () => 0.5, say: "Heads alone isn't enough. The successor has to flip tails, so that two neighbours are never removed together." }] },
          hints: [T`Two independent fair coins have to come out heads and tails.`],
          solution: () => T`A node is removed with probability $\frac12 \cdot \frac12 = \frac14$. No two removed nodes are neighbours, because a removed node's successor flipped tails and so stays, which means all the removals can be spliced at once. The list shrinks to about $\frac34$ of its length each round, so the total work is $n(1 + \frac34 + (\frac34)^2 + \cdots) = 4n = O(n)$, and about $\log_{4/3}n$ rounds suffice.`,
          takeaway: "Random coin flips pick an independent set of about a quarter of the nodes, which shrinks the list geometrically with linear total work.",
          check: (p, r) => { let c = 0; const m = 200000; for (let t = 0; t < m; t++) if (r() < 0.5 && r() >= 0.5) c++; return { value: c / m, tol: 0.03 }; },
        },
      ],
    },

    {
      id: "mergespan",
      title: "The span of parallel merge sort",
      level: 2,
      prompt: () => T`Merge sort sorts the two halves of the array in parallel and then merges them. Merging two sorted lists of length $m$ is done in parallel, with each element finding its place in the other list by binary search, which takes span $\log_2m + 1$. What is the span of sorting $2^{20}$ numbers this way, counting a merge of two single elements as $1$?`,
      answer: { type: "number", int: true, value: () => 210, traps: [{ value: () => 20, say: "That's only the last merge. The merges at different levels happen one after another." }, { value: () => 400, say: "The merges lower down are shorter, so their spans are smaller." }] },
      hints: [
        T`The two recursive sorts run at the same time, so the span is the span of one of them plus the span of the merge.`,
        T`The top merge combines lists of length $2^{19}$, the next level lists of length $2^{18}$, and so on down to length $1$.`,
      ],
      solution: () => T`Spans add along the recursion, since each level's merge waits for the level below, and take the maximum across the parallel subproblems. The merges have spans $20, 19, \ldots, 1$ from the top level down, which add to $\frac{20 \cdot 21}2 = 210$. That's $\Theta(\log^2n)$. Cole's merge sort reaches $O(\log n)$ by pipelining the levels.`,
      takeaway: T`For parallel divide and conquer, span adds over the levels of the recursion, so a merge of span $\log m$ gives merge sort span $\Theta(\log^2n)$.`,
      check: () => { let s = 0; for (let j = 0; j < 20; j++) s += Math.log2(2 ** j) + 1; return { value: s, tol: 1e-9 }; },
    },

    {
      id: "greedyschedule",
      title: "How bad can a greedy schedule be?",
      level: 3,
      prompt: () => T`A computation has a chain of $100$ unit-time tasks that must run one after another, plus $1000$ independent unit-time tasks. It runs on $10$ processors with a greedy scheduler, which never leaves a processor idle while some task is ready but may choose any of the ready tasks. What is the longest it can take?`,
      answer: {
        type: "number", int: true,
        value: () => 200,
        traps: [
          { value: () => 110, say: "That's the best schedule. A greedy scheduler doesn't have to find it." },
          { value: () => 210, say: "That's Brent's bound. Check whether a greedy schedule can actually reach it." },
        ],
      },
      hints: [
        T`Can the scheduler keep all $10$ processors busy with independent tasks while ignoring the chain?`,
        T`Once the independent tasks run out, only one chain task is ever ready at a time.`,
      ],
      solution: () => T`The scheduler can spend the first $100$ steps on the independent tasks, $10$ at a time, without breaking the greedy rule, since all processors are busy. Then only the chain is left, and it takes $100$ steps with $9$ processors idle. That's $200$ steps. It can't do worse, because every step either keeps all processors busy or advances the chain, and those two kinds of step trade off against each other. Brent's bound is $\frac{1100}{10} + 100 = 210$, so it's nearly tight, while the best schedule, which runs the chain from the start, takes $110$.`,
      takeaway: T`A greedy schedule can starve the critical path and take almost twice the optimum, which is exactly Brent's factor of $2$.`,
      followups: [
        {
          id: "bestschedule",
          title: "The best schedule",
          teaser: "Critical path first.",
          level: 1,
          prompt: () => T`What is the fewest steps any schedule can take?`,
          answer: { type: "number", int: true, value: () => 110 },
          hints: [T`It's at least $\frac Wp$ and at least $D$. Can a schedule reach the larger one?`],
          solution: () => T`The bound $\max\big(\frac{1100}{10}, 100\big) = 110$ is reached by running the next chain task in every step, with the other $9$ processors on independent tasks. After $100$ steps the chain is done and $100$ independent tasks are left, which take $10$ more steps. Schedulers that favour the critical path get close to $\max\big(\frac Wp, D\big)$ in practice.`,
          takeaway: T`Running the critical path first meets the lower bound $\max\big(\frac Wp, D\big)$ here.`,
        },
      ],
    },

    {
      id: "scanspeedup",
      title: "The best speedup for a scan",
      level: 3,
      prompt: () => T`Prefix sums of $2^{20}$ numbers take $2^{20} - 1$ additions on one processor. With $2^{10}$ processors and any parallel method you like, about what is the largest speedup you can get?`,
      answer: {
        type: "number", approx: true,
        value: () => 512,
        traps: [
          { value: () => 1024, say: "That would need a scan with no extra work. Any parallel scan does about twice as many additions." },
          { value: () => 2 ** 20 / 20, say: "That's the speedup with a million processors. Here the work, not the span, is the limit." },
        ],
      },
      hints: [
        T`With $n \gg p$, split the array into $p$ blocks. What does each processor compute in its block, and what has to be combined across blocks?`,
        T`One way is three phases. Sum each block, scan the $p$ block sums, then scan each block again starting from its offset. How many steps is that?`,
        T`Could anything beat it? A circuit computing all prefix sums with additions has size plus depth at least $2n - 2$.`,
      ],
      solution: () => T`Each processor sums its block of $1024$ numbers in $1023$ steps, the $1024$ block sums are scanned in about $20$ parallel steps, and each processor then scans its own block starting from its offset in $1024$ more. That's about $2067$ steps, a speedup of about $507$, close to $\frac p2 = 512$. The factor of $2$ is unavoidable. Snir showed that any prefix circuit has size plus depth at least $2n - 2$, so with $p \ll n$ processors the time is at least about $\frac{2n}{p}$. Scans with fewer processors than entries cost about twice the work of the sequential loop.`,
      takeaway: T`A parallel scan does about twice the work of the sequential loop, so $p$ processors give a speedup of about $\frac p2$.`,
      check: () => { const n = 2 ** 20, p = 2 ** 10; const t = (n / p - 1) + (2 * Math.log2(p) - 1) + n / p; return { value: (n - 1) / t, tol: 0.03 }; },
    },
  ],
};
