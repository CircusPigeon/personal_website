import { rng as makeRng } from "../num.js?v=4bde1b1e29d3";
import { stats, controls, div } from "../widgets.js?v=4bde1b1e29d3";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

// One Cole–Vishkin step: the lowest bit position where c and its successor's colour s differ,
// doubled, plus c's own bit there.
function cv(c, s) {
  let i = 0;
  while (((c >> i) & 1) === ((s >> i) & 1)) i++;
  return 2 * i + ((c >> i) & 1);
}
const bits = (x) => Math.max(1, Math.ceil(Math.log2(x + 1)));
// Leader election by forwarding: each identifier travels clockwise until it meets a larger one.
function lcrMessages(ids) {
  const n = ids.length;
  let m = 0;
  for (let i = 0; i < n; i++) { let j = (i + 1) % n; m++; while (ids[j] < ids[i]) { j = (j + 1) % n; m++; } }
  return m;
}

export default {
  id: "distributed",
  name: "Distributed algorithms",
  short: "Distributed",
  area: "models",
  blurb: T`The LOCAL and CONGEST models, symmetry breaking, colouring a cycle in $\log^*n$ rounds, Luby's maximal independent set, and what a few rounds can and can't see.`,
  seeAlso: ["parallel", "commcx", "walks"],
  learn: {
    intro: T`In a **distributed algorithm** the input is a network, and each of its nodes is a computer that knows only its own part of it. A node starts out knowing its own identifier and who its neighbours are. The nodes communicate in synchronous **rounds**. In each round every node sends a message to each neighbour, receives theirs, and computes. The cost of an algorithm is its number of rounds, and computation inside a node is free. In the **LOCAL** model messages can be any size, and in the **CONGEST** model each message has $O(\log n)$ bits, enough for a few identifiers.

    The LOCAL model has a clean meaning. In $r$ rounds information travels at most $r$ hops, so what a node outputs after $r$ rounds can depend only on its **$r$-neighbourhood**, the part of the network within distance $r$ of it. For example, after $2$ rounds on a long cycle, a node knows the identifiers of the two nodes on each side of it, five in all, and nothing else.

    The basic difficulty is **symmetry breaking**. On a cycle where every node looks the same, deterministic nodes would all do the same thing, so no two neighbours could pick different colours. Unique identifiers or random bits break the tie, and the question is how quickly.`,
    facts: [
      { name: "Locality", tex: T`$$\text{output}(v) = f\big(B_r(v)\big)$$`, when: T`$B_r(v)$ is the $r$-neighbourhood of node $v$, with the identifiers and inputs in it. Every $r$-round LOCAL algorithm computes its outputs this way, and no problem needs more rounds than the diameter of the network.` },
      { name: "Cole–Vishkin colour reduction", tex: T`$$\text{new colour} = 2i + \text{bit } i \text{ of the old colour}$$`, when: T`On a directed cycle, $i$ is the lowest bit position where a node's colour differs from its successor's, counting from $0$. Neighbours stay differently coloured, and $\log^*n + O(1)$ rounds bring $n$ colours down to $3$.` },
      { name: "Linial's lower bound", tex: T`$$\text{3-colouring a cycle needs at least } \tfrac12\log^*n - 1 \text{ rounds}$$`, when: T`This holds even with unique identifiers and unlimited messages, so Cole–Vishkin is optimal up to a constant factor.` },
      { name: "Luby's algorithm", tex: T`$$\text{maximal independent set in } O(\log n) \text{ rounds}$$`, when: T`Every remaining node picks a random number and joins if its number beats all its neighbours'. Joined nodes and their neighbours drop out. In expectation at least half the remaining edges disappear each round, so $O(\log n)$ rounds suffice with probability at least $1 - n^{-c}$ for any constant $c$.` },
      { name: "Leader election on a ring", tex: T`$$\Theta(n) \text{ rounds}, \qquad \Theta(n\log n) \text{ messages}$$`, when: T`Electing one node of a ring of $n$ nodes with unique identifiers needs about $\frac n2$ rounds, since a node has to see the whole ring. Simply forwarding identifiers can send $\Theta(n^2)$ messages.` },
    ],
    sections: [
      {
        title: "Worked example, one round of Cole–Vishkin",
        body: T`On a directed cycle every node has one successor. The identifiers form a proper colouring to start with, since they're all different, and Cole–Vishkin shrinks the colours while keeping neighbours different.

        <ul>
          <li>A node with colour $22 = 10110_2$ and successor colour $19 = 10011_2$ compares bits from the right. They differ already at position $0$, where the node has a $0$, so its new colour is $2 \cdot 0 + 0 = 0$.</li>
          <li>The node with colour $19$, whose successor has colour $25 = 11001_2$, agrees with it at position $0$ and differs at position $1$, where it has a $1$. Its new colour is $2 \cdot 1 + 1 = 3$.</li>
        </ul>

        Why do neighbours stay different? Take three consecutive nodes $u \to v \to w$. The new colour of $v$ records a position $i$ where $v$ and $w$ differ, together with $v$'s bit there. The new colour of $u$ records a position $j$ where $u$ and $v$ differ, with $u$'s bit there. If $i \ne j$ the new colours differ. If $i = j$, then $u$ and $v$ have different bits at that position, so the new colours differ again. Colours of $L$ bits become numbers below $2L$, which take only about $\log_2L + 1$ bits, so the length of the colours collapses like a repeated logarithm.`,
      },
      {
        title: T`From six colours to three, and why $\log^*n$`,
        body: T`Cole–Vishkin stops helping once the colours are below $6$, since $3$-bit colours become numbers below $6$ again. Three more rounds finish the job. For $c = 5$, then $4$, then $3$, every node of colour $c$ switches to the smallest colour in $\{0, 1, 2\}$ that neither neighbour has. Nodes of the same colour aren't adjacent, so they can all switch at once.

        The iterated logarithm $\log^*n$ counts how many times $\log_2$ must be applied to bring $n$ down to at most $1$. For example, $\log^*65536 = 4$, since $65536 \to 16 \to 4 \to 2 \to 1$, and $\log^*n \le 5$ for any $n$ up to $2^{65536}$. Linial showed that no algorithm $3$-colours a cycle in fewer than $\frac12\log^*n - 1$ rounds. His proof looks at all the possible $r$-neighbourhoods at once and shows that colouring them consistently needs many colours unless $r$ is about $\frac12\log^*n$.`,
      },
      {
        title: "Luby's maximal independent set",
        body: T`An **independent set** is a set of nodes with no edge between any two of them, and it's **maximal** if every other node has a neighbour in it, so nothing more can be added. For example, on the path $1 - 2 - 3 - 4 - 5$, both $\{1, 3, 5\}$ and $\{2, 4\}$ are maximal independent sets. A single sweep finds one sequentially, but in a network the nodes must decide together.

        Luby's algorithm works in rounds. Every remaining node picks a uniformly random number, and a node whose number is larger than all its remaining neighbours' joins the set. The nodes that joined and their neighbours are removed, along with their edges, and the rest repeat. Two neighbours can't both be local maxima, so the set stays independent, and it's maximal when every node is gone. Counting removed edges carefully shows that at least half of the remaining edges disappear in expectation each round, so $O(\log n)$ rounds suffice with high probability. Randomness is doing real work here. With identifiers instead of random numbers, a path whose identifiers increase along it lets only one node join per round, which takes about $\frac n2$ rounds.`,
      },
      {
        title: "Locality, bandwidth and lower bounds",
        body: T`Some problems are global. Electing a leader, counting the nodes, or $2$-colouring an even cycle all force some node to learn about the whole network, so they take about as many rounds as the diameter. Others are local, like colouring with $\Delta + 1$ colours, where $\Delta$ is the largest degree, or finding a maximal independent set, and take a number of rounds that grows very slowly with $n$, or not at all.

        In CONGEST, bandwidth matters too. If a few edges separate two parts of the network, all the information that must cross between them has to squeeze through those edges, $O(\log n)$ bits per edge per round. Lower bounds in CONGEST mostly come from two-party communication complexity this way. For example, computing the diameter of a network takes about $n$ rounds, even when the diameter itself is small, by a reduction from set disjointness.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Rounds aren't messages.</b> An algorithm can be fast in rounds and still send many messages, and the two are measured separately.</li>
          <li><b>LOCAL ignores computation and message size.</b> Its lower bounds are about information, not effort, which makes them strong but its upper bounds optimistic.</li>
          <li><b>Anonymous networks need randomness.</b> Without identifiers, a deterministic algorithm can't even elect a leader on a ring, since every node sees the same thing.</li>
          <li><b>$\log^*n$ is tiny but not constant.</b> It's at most $5$ in practice, yet Linial's bound shows that $3$-colouring a cycle can't be done in $O(1)$ rounds.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Cole–Vishkin on a ring of twelve",
      caption: T`Every node starts with a random $16$-bit identifier as its colour, and the arrows show each node's successor. Each press runs one round. The first rounds are Cole–Vishkin, which shrinks the colours to numbers below $6$, and the last three remove colours $5$, $4$ and $3$. Neighbours never share a colour along the way.`,
      mount(el) {
        const r = makeRng(31), n = 12, PAL = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)", "var(--s7)"];
        let col, round, phase, btn;
        function fresh() {
          const ids = new Set();
          while (ids.size < n) ids.add(r.int(1, 65535));
          col = [...ids];
          round = 0;
          phase = "cv";
        }
        function step() {
          if (phase === "done") return;
          if (phase === "cv") {
            if (Math.max(...col) <= 5) phase = 5;
            else { col = col.map((c, i) => cv(c, col[(i + 1) % n])); round++; return; }
          }
          const c = phase, next = col.slice();
          col.forEach((x, i) => { if (x === c) { const used = new Set([col[(i + n - 1) % n], col[(i + 1) % n]]); next[i] = [0, 1, 2].find((k) => !used.has(k)); } });
          col = next;
          round++;
          phase = c === 3 ? "done" : c - 1;
        }
        const ctl = controls(el, [
          { id: "step", type: "button", label: "Next round", primary: true, onClick: () => { step(); draw(); } },
          { id: "new", type: "button", label: "New identifiers", onClick: () => { fresh(); draw(); } },
        ]);
        btn = ctl;
        const box = div(el, "");
        const st = stats(el, [{ id: "r", label: "Rounds" }, { id: "k", label: "Colours in use" }, { id: "m", label: "Largest colour" }, { id: "s", label: "Stage" }]);
        function draw() {
          const W = 360, cx = 180, cy = 150, R = 118, rad = 20;
          const P = (i) => [cx + R * Math.sin((2 * Math.PI * i) / n), cy - R * Math.cos((2 * Math.PI * i) / n)];
          let h = `<defs><marker id="cvarrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--chart-axis)"/></marker></defs>`;
          for (let i = 0; i < n; i++) {
            const [x1, y1] = P(i), [x2, y2] = P((i + 1) % n), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
            h += `<line class="edge" x1="${x1 + (dx / L) * rad}" y1="${y1 + (dy / L) * rad}" x2="${x2 - (dx / L) * (rad + 2)}" y2="${y2 - (dy / L) * (rad + 2)}" marker-end="url(#cvarrow)"/>`;
          }
          for (let i = 0; i < n; i++) {
            const [x, y] = P(i), c = col[i], small = Math.max(...col) <= 5;
            h += `<circle cx="${x}" cy="${y}" r="${rad}" style="fill:${small ? PAL[c] : "var(--card)"};stroke:${small ? PAL[c] : "var(--ink-3)"};stroke-width:1.6"/>`;
            h += `<text x="${x}" y="${y + 4}" text-anchor="middle" style="font-size:${c > 9999 ? 9.5 : 11}px;fill:${small ? "#fff" : "var(--ink)"};font-weight:600">${c}</text>`;
          }
          box.innerHTML = "";
          const svg = document.createElementNS(NS, "svg");
          svg.setAttribute("viewBox", `0 0 ${W} 300`);
          svg.setAttribute("class", "pic");
          svg.innerHTML = h;
          box.appendChild(svg);
          const stage = phase === "cv" ? (Math.max(...col) <= 5 ? "next, remove colour 5" : "Cole–Vishkin") : phase === "done" ? "done, 3 colours" : `next, remove colour ${phase}`;
          st.update({ r: `${round}`, k: `${new Set(col).size}`, m: `${Math.max(...col)}`, s: stage });
          btn.set("step", phase === "done" ? "Done" : "Next round");
        }
        fresh();
        draw();
      },
    },
    thumbs: [
      T`To bound what $r$ rounds can do, ask what a node can see in its $r$-neighbourhood. Two nodes with the same view must give the same output.`,
      T`Symmetry breaking needs identifiers or randomness. With identifiers, compare them bit by bit to shrink them quickly.`,
      T`A global problem takes about diameter-many rounds. A local one should take a number of rounds that barely depends on $n$.`,
      T`In CONGEST, find a sparse cut that a lot of information has to cross, and divide.`,
    ],
    uses: [
      T`<b>Wireless and sensor networks.</b> Colouring and independent sets assign radio frequencies and time slots so that neighbouring devices don't interfere.`,
      T`<b>Data centres.</b> Leader election and consensus protocols such as Paxos and Raft coordinate replicated databases and lock services.`,
      T`<b>Parallel graph algorithms.</b> Luby's algorithm and its relatives are standard steps in parallel and distributed graph processing, for matching, colouring and clustering.`,
      T`<b>Sublinear algorithms.</b> A LOCAL algorithm with few rounds lets one node's output be computed by exploring only its neighbourhood, which gives fast local computation algorithms.`,
    ],
    refs: [
      { title: "Distributed Computing, a Locality-Sensitive Approach", by: "David Peleg", year: 2000, note: T`The standard book on the LOCAL and CONGEST models, with colouring, independent sets and lower bounds.` },
      { title: "Locality in distributed graph algorithms", by: "Nathan Linial", year: 1992, note: T`The paper that defined the LOCAL model and proved the $\log^*n$ lower bound for colouring a cycle.` },
      { title: "A simple parallel algorithm for the maximal independent set problem", by: "Michael Luby", year: 1986, note: T`The randomized algorithm, with its analysis for both parallel and distributed settings.` },
    ],
  },

  problems: [
    {
      id: "view",
      title: "What a node can see",
      level: 1,
      gen: (r) => ({ k: r.pick([5, 7, 10]) }),
      prompt: (p) => T`On a cycle of $1000$ nodes in the LOCAL model, how many nodes' identifiers can a node know after $${p.k}$ rounds, counting its own?`,
      answer: { type: "number", int: true, value: (p) => 2 * p.k + 1, traps: [{ value: (p) => p.k + 1, say: "Information arrives from both directions around the cycle." }] },
      hints: [T`In $r$ rounds, information travels $r$ hops. How many nodes are within distance $r$ on a cycle?`],
      solution: (p) => T`The nodes within distance $${p.k}$ are $${p.k}$ on each side plus the node itself, $${2 * p.k + 1}$ in all. Whatever the algorithm, its output after $${p.k}$ rounds is a function of those identifiers alone.`,
      takeaway: T`After $r$ rounds a node on a cycle knows only the $2r + 1$ nearest nodes.`,
      followups: [
        {
          id: "leader",
          title: "Electing a leader",
          teaser: "A global problem.",
          level: 2,
          prompt: () => T`Every node of the cycle of $1000$ nodes must output the largest identifier in the network. At least how many rounds does that take?`,
          answer: { type: "number", int: true, value: () => 500, traps: [{ value: () => 999, say: "Information spreads in both directions, so a node sees the whole cycle sooner than that." }, { value: () => 10, say: "Finding the maximum needs the whole cycle, not just a logarithmic neighbourhood." }] },
          hints: [T`If a node's view leaves out even one node, could that node hold the largest identifier?`],
          solution: () => T`After $r$ rounds a node sees $2r + 1$ nodes. If $2r + 1 < 1000$, some node is out of sight, and it might hold the largest identifier, so the output could be wrong. So $2r + 1 \ge 1000$, which means $r \ge 500$, and $500$ rounds are enough for every node to see everything. Global problems like this take about half the diameter or more, while local ones like $3$-colouring take $O(\log^*n)$.`,
          takeaway: "Any problem whose answer depends on the whole network needs about the diameter in rounds.",
        },
      ],
    },

    {
      id: "cvstep",
      title: "One Cole–Vishkin step",
      level: 1,
      gen: (r) => r.pick([{ c: 45, s: 61 }, { c: 52, s: 36 }, { c: 90, s: 83 }, { c: 100, s: 108 }]),
      prompt: (p) => T`On a directed cycle, a node has colour $${p.c} = ${p.c.toString(2)}_2$ and its successor has colour $${p.s} = ${p.s.toString(2)}_2$. In Cole–Vishkin, the node finds the lowest bit position $i$ where the two colours differ, counting from $0$ on the right, and its new colour is $2i$ plus its own bit at position $i$. What is its new colour?`,
      answer: { type: "number", int: true, value: (p) => cv(p.c, p.s) },
      hints: [T`Line the two numbers up in binary and compare from the right.`],
      solution: (p) => { let i = 0; while (((p.c >> i) & 1) === ((p.s >> i) & 1)) i++; const b = (p.c >> i) & 1; return T`The colours first differ at position $${i}$, where the node has a $${b}$. Its new colour is $2 \cdot ${i} + ${b} = ${2 * i + b}$. A colour of $${bits(Math.max(p.c, p.s))}$ bits has become a number below $${2 * bits(Math.max(p.c, p.s))}$.`; },
      takeaway: T`One Cole–Vishkin step turns a colour of $L$ bits into a number below $2L$, while keeping neighbours different.`,
      check: (p) => { let i = 0; while ((p.c ^ p.s) >> i & 1 ? false : true) i++; return { value: 2 * i + ((p.c >> i) & 1), tol: 1e-9 }; },
      followups: [
        {
          id: "cvrounds",
          title: "How many rounds to six colours?",
          teaser: "Iterated logarithms in action.",
          level: 2,
          prompt: () => T`The identifiers are absurdly long, $65536$ bits each. How many rounds of Cole–Vishkin does it take until every colour is below $6$?`,
          answer: { type: "number", int: true, value: () => 5, traps: [{ value: () => 16, say: "That's halving the number of bits each round. Each round takes roughly the logarithm of the number of bits." }] },
          hints: [T`Colours of $L$ bits become numbers below $2L$. How many bits do those need?`, T`Follow the number of bits round by round, starting from $65536$.`],
          solution: () => T`Colours of $L$ bits become numbers below $2L$, which need $\lceil\log_2(2L)\rceil$ bits. So the bit counts go $65536 \to 17 \to 6 \to 4 \to 3$ over four rounds, and a fifth round turns $3$-bit colours into numbers below $6$. That's $5$ rounds for identifiers far longer than any real network needs, which is $\log^*$ at work.`,
          takeaway: "The number of bits drops like a logarithm each round, so even enormous identifiers take only a handful of rounds.",
          check: () => { let L = 65536, r = 0; while (true) { const m = 2 * L; r++; if (m <= 6) break; L = Math.ceil(Math.log2(m)); } return { value: r, tol: 1e-9 }; },
        },
      ],
    },

    {
      id: "twocolour",
      title: "Two colours or three?",
      level: 2,
      prompt: () => T`On a cycle with an even number $n$ of nodes and unique identifiers, in the LOCAL model, which of these needs a number of rounds that grows linearly with $n$?`,
      answer: {
        type: "choice",
        options: () => ["3-colouring the nodes", "2-colouring the nodes", "a maximal independent set", "a maximal matching"],
        correct: () => 1,
        why: [
          T`Cole–Vishkin does it in $O(\log^*n)$ rounds.`,
          null,
          T`Take a $3$-colouring and let the colour classes join in turn, in $O(\log^*n)$ rounds.`,
          T`That also follows from a colouring in $O(\log^*n)$ rounds.`,
        ],
      },
      hints: [T`In a $2$-colouring of a cycle, the colours alternate. What does one node's colour say about the colour of a node far away?`],
      solution: () => T`In a $2$-colouring of a cycle, colours alternate, so one node's colour fixes the colour of every other node, by the parity of its distance. A node that sees only a short stretch can't know how its colour must relate to nodes far away. Changing identifiers outside two nodes' views can shift their parity without changing what either sees, so some node outputs the wrong colour unless $r$ is about $\frac n2$. With a third colour, the constraints become local again, and $O(\log^*n)$ rounds suffice.`,
      takeaway: "A third colour turns a global problem into a local one.",
    },

    {
      id: "congestcut",
      title: "Squeezing bits through a cut",
      level: 1,
      prompt: () => T`Two halves of a network are joined by just $4$ edges. A node in one half holds a $1000$-bit string, and a node in the other half must learn it. In CONGEST, where each message carries $10$ bits, at least how many rounds does that take?`,
      answer: { type: "number", int: true, value: () => 25, traps: [{ value: () => 100, say: "All four edges can carry bits in the same round." }] },
      hints: [T`How many bits can cross from one half to the other in a round?`],
      solution: () => T`At most $4 \cdot 10 = 40$ bits cross per round, so $1000$ bits need at least $25$ rounds, however short the distances are. This is how CONGEST lower bounds are proved. A two-party communication problem is embedded so that its inputs sit on opposite sides of a sparse cut, and a lower bound on the bits exchanged becomes a lower bound on rounds.`,
      takeaway: "In CONGEST, rounds are at least the bits that must cross a cut, divided by the cut's capacity per round.",
    },

    {
      id: "lcr",
      title: "Messages in leader election",
      level: 2,
      prompt: () => T`A ring of $100$ nodes with distinct identifiers elects a leader by forwarding. Each node sends its identifier clockwise, a node passes an identifier on only if it's larger than its own, and the node that gets its own identifier back is the leader. What is the largest possible total number of messages, counting each hop?`,
      answer: { type: "number", int: true, value: () => 5050, traps: [{ value: () => 10000, say: "Not every identifier can travel all the way round. Only the largest does." }] },
      hints: [
        T`Each identifier travels until it reaches a node with a larger one. Which arrangement makes the identifiers travel furthest?`,
        T`Try identifiers that decrease as you go clockwise.`,
      ],
      solution: () => T`If the identifiers decrease clockwise from $100$, the identifier $k$ passes all the smaller ones and stops when it reaches $100$, which takes $k$ hops, while $100$ goes all the way round in $100$ hops. That's $1 + 2 + \cdots + 100 = 5050$ messages. No arrangement does worse, since identifier $k$ is only passed on by nodes with smaller identifiers, of which there are $k - 1$, so it makes at most $k$ hops. Cleverer algorithms that compare identifiers in growing neighbourhoods use $O(n\log n)$ messages.`,
      takeaway: T`Plain forwarding can send $\Theta(n^2)$ messages, when the identifiers decrease in the direction of travel.`,
      check: () => ({ value: lcrMessages(Array.from({ length: 100 }, (_, i) => 100 - i)), tol: 1e-9 }),
      followups: [
        {
          id: "lcrbest",
          title: "The best arrangement",
          teaser: "Stop every message at once.",
          level: 1,
          prompt: () => T`What is the fewest messages the same algorithm can send on a ring of $100$ nodes?`,
          answer: { type: "number", int: true, value: () => 199 },
          hints: [T`Every identifier makes at least one hop, and the largest makes $100$.`],
          solution: () => T`Every identifier makes at least one hop, and the largest goes all the way round. If the identifiers increase clockwise, every other identifier stops at its first hop, giving $99 + 100 = 199$ messages.`,
          takeaway: T`Forwarding sends anywhere from about $2n$ to about $\frac{n^2}2$ messages, depending only on the arrangement.`,
          check: () => ({ value: lcrMessages(Array.from({ length: 100 }, (_, i) => i + 1)), tol: 1e-9 }),
        },
      ],
    },

    {
      id: "lubystar",
      title: "Luby's algorithm on a star",
      level: 3,
      prompt: () => T`A star has a centre joined to $9$ leaves. In one round of Luby's algorithm, every node picks an independent uniform random number, a node joins the independent set if its number is larger than all its neighbours', and the nodes that joined and their neighbours are removed. What is the probability that no node is left after the first round?`,
      answer: {
        type: "number",
        value: () => 0.2,
        traps: [
          { value: () => 0.1, say: "That's the chance the centre joins. There's another way for every node to be removed." },
          { value: () => 1, say: "Some leaves can be left over. Which ones?" },
        ],
      },
      hints: [
        T`The centre joins exactly when its number is the largest of all $10$. What happens otherwise?`,
        T`If the centre doesn't join, each leaf with a larger number than the centre joins, and the centre is removed. What about a leaf with a smaller number?`,
      ],
      solution: () => T`If the centre has the largest number, which has probability $\frac1{10}$, it joins and every leaf is removed. Otherwise some leaf beats it, so the leaves with numbers above the centre's join and the centre is removed. A leaf below the centre doesn't join, and its only neighbour, the centre, didn't join either, so it survives, alone, and joins in the next round. So no node is left exactly when the centre is the largest or the smallest of the $10$ numbers, with probability $\frac2{10} = \frac15$.`,
      takeaway: "A node is removed only by joining or by a neighbour joining, so nodes that lose to a neighbour who also loses survive the round.",
      check: (p, r) => {
        let ok = 0; const m = 100000;
        for (let t = 0; t < m; t++) { const c = r(); let above = 0, below = 0; for (let k = 0; k < 9; k++) { if (r() > c) above++; else below++; } if (above === 0 || below === 0) ok++; }
        return { value: ok / m, tol: 0.03 };
      },
    },

    {
      id: "lubycycle",
      title: "Which edges survive a round?",
      level: 3,
      prompt: () => T`Run one round of Luby's algorithm on a long cycle. Every node picks an independent uniform random number and joins if its number is larger than both neighbours'. The nodes that joined and their neighbours are removed, with all their edges. What is the probability that a given edge survives the round?`,
      answer: {
        type: "number",
        value: () => 2 / 45,
        traps: [{ value: () => 4 / 9, say: "That's the chance that neither endpoint joins. An endpoint is also removed when its other neighbour joins." }],
      },
      hints: [
        T`Label six consecutive nodes $x, a, u, v, b, y$, where the edge is $uv$. The edge survives exactly when none of $a$, $u$, $v$ and $b$ joins. Why those four?`,
        T`So among the six numbers, none of the middle four may be a local maximum. What do such sequences look like?`,
        T`A sequence with no peak inside it must go down and then up. How many orderings of six numbers do that?`,
      ],
      solution: () => T`The edge $uv$ disappears when $u$ or $v$ is removed, which happens when $u$, $v$, or a neighbour of either joins, so when one of $a, u, v, b$ joins. Each of those joins exactly when it's a peak among its two neighbours, so the edge survives when none of the middle four of $x, a, u, v, b, y$ is a peak. A sequence with no interior peak decreases to its minimum and then increases. Each of the five other numbers goes either left or right of the minimum, in a forced order, which gives $2^5 = 32$ of the $720$ orderings. So the edge survives with probability $\frac{32}{720} = \frac2{45}$, much less than the half that Luby's general analysis promises.`,
      takeaway: T`On a cycle an edge survives a Luby round only if its four nearest nodes all fail to be local maxima, and counting valley-shaped orderings gives $\frac2{45}$.`,
      check: (p, r) => {
        let surv = 0; const m = 200000;
        for (let t = 0; t < m; t++) { const z = [r(), r(), r(), r(), r(), r()]; let any = false; for (let i = 1; i <= 4; i++) if (z[i] > z[i - 1] && z[i] > z[i + 1]) any = true; if (!any) surv++; }
        return { value: surv / m, tol: 0.05 };
      },
    },
  ],
};
