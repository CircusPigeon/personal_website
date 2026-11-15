import { controls, stats, div, animate } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;

const LOG = { 256: 8, 1024: 10, 4096: 12, 1048576: 20 };
const NAME = { 256: T`2^8 = 256`, 1024: T`2^{10} = 1024`, 4096: T`2^{12} = 4096`, 1048576: T`2^{20}`};

export default {
  id: "spacetime",
  name: "Space, time & oracles",
  short: "Space & oracles",
  area: "cplx",
  blurb: "Savitch's theorem, counting configurations, the hierarchy theorems, NL = coNL, PSPACE-completeness, and why oracles block easy proofs of P ≠ NP.",
  seeAlso: ["npc", "computability", "pcp"],
  learn: {
    intro: T`Space behaves differently from time because it can be reused. $\cls{TIME}(t)$ and $\cls{SPACE}(s)$ are the languages decidable in $O(t(n))$ steps or with $O(s(n))$ cells of work tape, and the versions with an N are for nondeterministic machines. $\cls{L}$ and $\cls{NL}$ are logarithmic space, $\cls{PSPACE}$ is polynomial space and $\cls{EXP}$ is time $2^{\mathrm{poly}(n)}$. A machine that uses $s$ cells of work tape has at most $2^{O(s)}$ configurations, the snapshots of its state, head positions and tape, so it either halts within that many steps or loops forever. That gives $\cls{SPACE}(s) \subseteq \cls{TIME}(2^{O(s)})$ and the chain
    $$\cls{L} \subseteq \cls{NL} \subseteq \cls{P} \subseteq \cls{NP} \subseteq \cls{PSPACE} \subseteq \cls{EXP}.$$

    For space, nondeterminism is cheap. **Savitch's theorem** says $\cls{NSPACE}(s) \subseteq \cls{SPACE}(s^2)$, so $\cls{NPSPACE} = \cls{PSPACE}$, and the **Immerman–Szelepcsényi theorem** says $\cls{NL} = \cls{coNL}$, where $\cls{coNL}$ holds the complements of languages in $\cls{NL}$. The analogous questions for time, $\cls{P}$ versus $\cls{NP}$ and $\cls{NP}$ versus $\cls{coNP}$, are wide open.

    The **hierarchy theorems** prove that more of the same resource buys more power, by diagonalizing with a clock or a space budget. They give $\cls{P} \ne \cls{EXP}$ and $\cls{L} \ne \cls{PSPACE}$. But diagonalization can't settle $\cls{P}$ versus $\cls{NP}$. An **oracle** machine can ask questions about a fixed language $A$ in one step, and there are oracles relative to which $\cls{P} = \cls{NP}$ and others relative to which they differ. Any argument that works the same way with every oracle attached is too weak.`,
    facts: [
      { name: "Savitch", tex: T`$$\cls{NSPACE}(s) \subseteq \cls{SPACE}(s^2) \quad (s \ge \log n), \qquad \cls{NPSPACE} = \cls{PSPACE}$$`, when: T`Recursively check for a path of length $L$ by trying every midpoint and checking both halves. The recursion has depth $O(s)$ and each frame stores $O(s)$ bits.` },
      { name: "Counting configurations", tex: T`$$\#\text{configs} \le |Q| \cdot n \cdot s \cdot |\Gamma|^{s} = 2^{O(s)} \implies \cls{NSPACE}(s) \subseteq \cls{TIME}\big(2^{O(s)}\big)$$`, when: T`For $s \ge \log n$, with $Q$ the set of states and $\Gamma$ the tape alphabet. The factors are the state, the input head, the work head and the work tape. With $s = O(\log n)$ this gives $\cls{NL} \subseteq \cls{P}$.` },
      { name: "Hierarchy theorems", tex: T`$$\cls{SPACE}(o(s)) \subsetneq \cls{SPACE}(s), \qquad \cls{TIME}(t) \subsetneq \cls{TIME}(t\log^2 t)$$`, when: T`For space-constructible $s$ and time-constructible $t$, meaning a machine can compute them within that much space or time. Every function you'd normally write down qualifies. So $\cls{L} \ne \cls{PSPACE}$ and $\cls{P} \ne \cls{EXP}$.` },
      { name: "Immerman–Szelepcsényi", tex: T`$$\cls{NSPACE}(s) = \cls{coNSPACE}(s) \quad (s \ge \log n), \qquad \cls{NL} = \cls{coNL}$$`, when: "Non-reachability has short certificates that a log-space machine can check, by counting the vertices reachable in $i$ steps for each $i$." },
      { name: "Baker–Gill–Solovay", tex: T`$$\exists A:\ \cls{P}^A = \cls{NP}^A, \qquad \exists B:\ \cls{P}^B \ne \cls{NP}^B$$`, when: "Any proof that relativizes, meaning it still works with an oracle attached, can't resolve P versus NP." },
    ],
    sections: [
      {
        title: "Savitch's theorem, step by step",
        body: T`Let $N$ be a nondeterministic machine using space $s$. Its **configuration graph** has a vertex for each configuration and an edge for each legal move. It has $C = 2^{O(s)}$ vertices, and $N$ accepts exactly when an accepting configuration is reachable from the start, by a path of length at most $C$.

        Define $\mathrm{REACH}(a, b, L)$, "is there a path from $a$ to $b$ of length at most $L$?". For $L = 1$, check directly. Otherwise try every configuration $m$ as a midpoint, and accept if $\mathrm{REACH}(a, m, L/2)$ and $\mathrm{REACH}(m, b, L/2)$ both hold. The two halves run one after the other and reuse the same space.

        <ul>
          <li>The recursion depth is $\log_2 C = O(s)$.</li>
          <li>Each frame stores $a$, $b$, $m$ and $L$, which is $O(s)$ bits.</li>
          <li>So the total space is $O(s) \cdot O(s) = O(s^2)$.</li>
        </ul>
        The time is terrible, about $C^{O(\log C)} = 2^{O(s^2)}$, because every level tries all $C$ midpoints. That's why the same idea says nothing about $\cls{P}$ versus $\cls{NP}$. The playground below steps through the calls.`,
      },
      {
        title: "Worked example, counting configurations",
        body: T`A machine has $8$ states and uses $16$ cells of a binary tape (ignore the input). A configuration is a state, a head position and the tape contents, so there are at most
        $$8 \cdot 16 \cdot 2^{16} = 2^3 \cdot 2^4 \cdot 2^{16} = 2^{23} \approx 8.4 \text{ million}$$
        configurations. A deterministic machine that runs longer than that must repeat a configuration, and from then on it repeats forever. So if it hasn't halted after $2^{23}$ steps it never will. The $\log_2$ of the count is $23$, linear in the $16$ tape cells, which is the $2^{O(s)}$ in the facts.`,
      },
      {
        title: "Oracles and relativization",
        body: T`An oracle machine $M^A$ can write a string $q$ on a special tape and learn whether $q \in A$ in one step. $\cls{P}^A$ is everything a polynomial-time machine can decide with oracle $A$, and $\cls{NP}^A$ is defined the same way.

        Diagonalization only uses the ability to simulate other machines, and a simulator with oracle $A$ can simulate other machines with oracle $A$. So the hierarchy theorems hold relative to every oracle. Baker, Gill and Solovay found an oracle $A$, any $\cls{PSPACE}$-complete language such as TQBF, the true quantified Boolean formulas, with $\cls{P}^A = \cls{NP}^A = \cls{PSPACE}$, and built another oracle $B$ with $\cls{P}^B \ne \cls{NP}^B$. A proof that relativizes would give the same answer for both, so no such proof can settle the question.

        Some theorems really don't relativize. $\cls{IP} = \cls{PSPACE}$, which says that interactive proofs with a randomized verifier capture polynomial space, is proved by arithmetization, turning formulas into polynomials, and it fails relative to some oracles. Later barriers, natural proofs and algebrization, rule out further families of techniques.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Savitch is about space.</b> It gives $\cls{NPSPACE} = \cls{PSPACE}$, not $\cls{NP} = \cls{P}$. The simulation squares the space and blows up the time.</li>
          <li><b>Strict somewhere, but where?</b> $\cls{L} \ne \cls{PSPACE}$ means one of $\cls{L} \subseteq \cls{NL} \subseteq \cls{P} \subseteq \cls{NP} \subseteq \cls{PSPACE}$ is strict, but nobody knows which.</li>
          <li><b>Sublinear space.</b> For classes like $\cls{L}$, the input sits on a read-only tape and only the work tape counts.</li>
          <li><b>Oracle results are not evidence.</b> $\cls{P}^B \ne \cls{NP}^B$ doesn't suggest $\cls{P} \ne \cls{NP}$. It only rules out a kind of proof.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Step through Savitch's recursion",
      caption: T`Each box is one call $\mathrm{REACH}(a, b, L)$, labelled with the stretch of the path it covers (on a narrow screen the smallest boxes show only where they start), for one choice of midpoints. Step through the calls. The live frames, highlighted, always form a single chain from the root, so at most $\log_2 L + 1$ frames exist at once, even though there are $2L - 1$ calls in all. The real algorithm also loops over every possible midpoint inside each call, which costs time but no extra frames.`,
      mount(el) {
        let k = 3, step = 0, stop = null, last = 0;
        const halt = () => { if (stop) stop(); stop = null; ui.set("run", "Run"); };
        const ui = controls(el, [
          { id: "k", type: "seg", label: "path length L", options: [[2, "4"], [3, "8"], [4, "16"]], value: 3 },
          { id: "step", type: "button", label: "Step", onClick: () => { halt(); advance(); } },
          { id: "run", type: "button", label: "Run", primary: true, onClick: () => {
            if (stop) { halt(); return; }
            if (step >= order().length - 1) step = 0;
            ui.set("run", "Pause");
            stop = animate(el, (t) => {
              if (t - last < 420) return true;
              last = t;
              advance();
              if (step >= order().length - 1) { stop = null; ui.set("run", "Run"); return false; }
              return true;
            });
          } },
          { id: "reset", type: "button", label: "Reset", onClick: () => { halt(); step = 0; draw(); } },
        ], (v) => { halt(); k = +v.k; step = 0; draw(); });
        const host = div(el, "");
        const st = stats(el, [{ id: "call", label: "Current call" }, { id: "stack", label: "Frames on the stack" }, { id: "most", label: "Most frames at once" }, { id: "calls", label: "Calls so far" }]);
        const level = (id) => Math.floor(Math.log2(id));
        const seg = (id) => { const d = level(id), len = 2 ** (k - d), j = id - 2 ** d; return [j * len, (j + 1) * len]; };
        function order() {
          const out = [];
          const go = (id) => { out.push(id); if (level(id) < k) { go(2 * id); go(2 * id + 1); } };
          go(1);
          return out;
        }
        function advance() { if (step < order().length - 1) step++; draw(); }
        function draw() {
          const ord = order(), cur = ord[step];
          const stack = new Set();
          for (let id = cur; id >= 1; id >>= 1) stack.add(id);
          const seen = new Set(ord.slice(0, step + 1));
          // draw at the real width so labels stay readable on phones
          const W = Math.max(300, Math.min(560, host.clientWidth || 560)), gap = W < 420 ? 46 : 54, H = gap * (k + 1) + 10, pad = 6;
          const pos = (id) => { const d = level(id), j = id - 2 ** d; return [pad + ((j + 0.5) * (W - 2 * pad)) / 2 ** d, 24 + gap * d]; };
          let lines = "", boxes = "";
          for (let id = 1; id < 2 ** (k + 1); id++) {
            const [x, y] = pos(id);
            if (id > 1) { const [px, py] = pos(id >> 1); lines += `<line x1="${px}" y1="${py + 11}" x2="${x}" y2="${y - 11}" style="stroke:var(--chart-axis);stroke-width:1.4"/>`; }
            const slot = (W - 2 * pad) / 2 ** level(id);
            const w = Math.min(72, slot - 4), [a, b] = seg(id);
            const on = stack.has(id), now = id === cur, done = seen.has(id) && !on;
            const fill = now ? "var(--accent)" : on ? "color-mix(in srgb, var(--accent) 28%, var(--card))" : done ? "var(--card-2)" : "var(--card)";
            const ink = now ? "#fff" : done ? "var(--ink-3)" : "var(--ink)";
            boxes += `<rect x="${x - w / 2}" y="${y - 11}" width="${w}" height="22" rx="6" style="fill:${fill};stroke:${now || on ? "var(--accent)" : "var(--line)"};stroke-width:1.4"/>`;
            const tight = slot < 34;
            boxes += `<text x="${x}" y="${y + 4}" text-anchor="middle" style="fill:${ink};font-size:${slot < 44 ? 9.5 : 11.5}px">${tight ? a : `${a}–${b}`}</text>`;
          }
          host.innerHTML = `<svg class="pic" viewBox="0 0 ${W} ${H}" style="max-height:${H}px">${lines}${boxes}</svg>`;
          const [a, b] = seg(cur);
          const most = Math.max(...ord.slice(0, step + 1).map((id) => level(id) + 1));
          st.update({ call: `REACH(${a}, ${b}, ${b - a})`, stack: String(stack.size), most: `${most} (at most ${k + 1})`, calls: `${step + 1} of ${ord.length}` });
        }
        draw();
      },
    },
    thumbs: [
      T`To bound the time of a space-$s$ machine, count configurations. There are $2^{O(s)}$, and a halting run never repeats one.`,
      T`Space can be reused, so recursion with a small stack is the main tool. Savitch is reachability with a depth-$\log$ recursion.`,
      T`Two-player games with polynomially many moves are usually $\cls{PSPACE}$-complete, because "I have a move such that for every reply..." is a quantified formula.`,
      T`If an argument only simulates machines and does the opposite, it relativizes, and it can't separate $\cls{P}$ from $\cls{NP}$.`,
    ],
    uses: [
      T`<b>Reachability in small memory.</b> Undirected reachability is in $\cls{L}$ (Reingold), and directed reachability is $\cls{NL}$-complete, so it can be solved in $O(\log^2 n)$ space.`,
      T`<b>Games and planning.</b> Generalized geography, Hex and many puzzle and planning problems are $\cls{PSPACE}$-complete. Chess and Go on $n \times n$ boards are $\cls{EXP}$-complete under some rules.`,
      T`<b>Streaming and memory-bounded algorithms.</b> Lower bounds there are space lower bounds, often proved by counting configurations or communication.`,
      T`<b>Knowing what not to try.</b> Relativization, natural proofs and algebrization explain why decades of standard techniques haven't resolved P versus NP.`,
    ],
    refs: [
      { title: "Introduction to the Theory of Computation", by: "Michael Sipser", year: 2012, note: T`Chapter 8 covers Savitch, PSPACE, L, NL and NL = coNL, and chapter 9 covers the hierarchy theorems and relativization.` },
      { title: "Computational Complexity, A Modern Approach", by: "Sanjeev Arora and Boaz Barak", year: 2009, url: "https://theory.cs.princeton.edu/complexity/", note: T`Chapter 3 is diagonalization and Baker–Gill–Solovay, and chapter 4 is space complexity.` },
    ],
  },

  problems: [
    {
      id: "savitch",
      title: "How deep is Savitch's recursion?",
      level: 1,
      gen: (r) => ({ N: r.pick([256, 1024, 4096, 1048576]) }),
      prompt: (p) => T`Savitch's algorithm decides reachability in a directed graph with $N = ${NAME[p.N]}$ vertices. $\mathrm{REACH}(u, v, L)$ asks for a path of length at most $L$ and calls itself on both halves with $L/2$. Starting from $L = N$, how many levels of halving happen before reaching $L = 1$?`,
      answer: {
        type: "number", int: true, value: (p) => LOG[p.N],
        traps: [{ value: (p) => p.N / 2, say: "Each level halves L, so the depth is a logarithm." }],
      },
      hints: [T`How many times can you halve $N$ before you reach $1$?`],
      solution: (p) => T`Each level halves $L$, so the depth is $\log_2 N = ${LOG[p.N]}$. Only one chain of calls is alive at a time, so only $${LOG[p.N]}$ or so frames are on the stack at once.`,
      takeaway: T`Savitch's recursion has depth $\log_2$ of the path length.`,
      followups: [
        {
          id: "savitch-machines",
          title: "From graphs to machines",
          teaser: "Run Savitch on a configuration graph.",
          level: 1,
          prompt: () => T`Run Savitch's algorithm on the configuration graph of a nondeterministic machine that uses space $s(n) \ge \log n$, asking whether the start configuration reaches an accepting one. Which inclusion does that prove?`,
          answer: {
            type: "choice",
            options: () => [T`$\cls{NSPACE}(s) \subseteq \cls{SPACE}(s^2)$`, T`$\cls{NSPACE}(s) \subseteq \cls{SPACE}(s)$`, T`$\cls{NSPACE}(s) \subseteq \cls{SPACE}(\log^2 s)$`, T`$\cls{NSPACE}(s) \subseteq \cls{SPACE}(2^s)$`],
            correct: () => 0,
            why: [null, "Whether nondeterminism saves space is open. Savitch loses a square.", T`The graph has $2^{O(s)}$ vertices, not $s$, so $\log^2$ of its size is $s^2$.`, "That's true but far weaker. Savitch never writes down the whole graph."],
          },
          hints: [T`A configuration (state, head positions, tape contents) takes $O(s)$ bits to write down, so the graph has $N = 2^{O(s)}$ vertices.`, T`Savitch's algorithm on $N$ vertices uses $O(\log^2 N)$ space, and the edges can be computed on the fly.`],
          solution: () => T`The configuration graph has $N = 2^{O(s)}$ vertices, and Savitch's algorithm on it needs $\log N$ levels of recursion with $O(\log N)$ bits per frame, so $O(\log^2 N) = O(s^2)$ space. The graph is never stored, since whether one configuration leads to another can be checked directly. So $\cls{NSPACE}(s) \subseteq \cls{SPACE}(s^2)$, and in particular $\cls{NPSPACE} = \cls{PSPACE}$. The condition $s \ge \log n$ is needed to write down the head position on the input.`,
          takeaway: T`Savitch on the configuration graph gives $\cls{NSPACE}(s) \subseteq \cls{SPACE}(s^2)$.`,
        },
        {
          id: "savitch-time",
          title: "And how much time?",
          teaser: "Space is reused, time isn't.",
          level: 2,
          prompt: () => T`Each call tries all $N$ possible midpoints and makes two recursive calls for each. Roughly how long does Savitch's algorithm take?`,
          answer: {
            type: "choice",
            options: () => [T`$N^{O(\log N)}$`, T`$O(N^2)$`, T`$O(N \log N)$`, T`$2^{\Theta(N)}$`],
            correct: () => 0,
            why: [null, "That's breadth-first search, which uses linear space.", "Each level multiplies the work by about 2N.", T`It's not that bad. The depth is only $\log_2 N$.`],
          },
          hints: [T`Write $T(L) = 2N \cdot T(L/2)$. How many levels are there?`],
          solution: () => T`$T(L) = 2N \cdot T(L/2)$ with $\log_2 N$ levels gives $(2N)^{\log_2 N} = N^{O(\log N)}$, which is quasi-polynomial and not polynomial. Breadth-first search takes linear time but linear space. Savitch trades time for space, and no algorithm is known that gets polynomial time and $O(\log^2 N)$ space together.`,
          takeaway: T`Savitch saves space by recomputing, and pays $N^{O(\log N)}$ time for it.`,
        },
      ],
    },

    {
      id: "configs",
      title: "Counting configurations",
      level: 1,
      prompt: () => T`A configuration of a machine is its state, its head position and its tape contents. A machine with $8$ states uses $16$ cells of a tape over $\{0, 1\}$. How many configurations can it have?`,
      answer: {
        type: "number", int: true, value: () => 8 * 16 * 2 ** 16,
        traps: [
          { value: () => 2 ** 16, say: "That counts only the tape contents. Multiply by the states and head positions." },
          { value: () => 8 * 2 ** 16, say: "Don't forget the 16 possible head positions." },
        ],
      },
      hints: [T`Multiply the number of states, head positions and tape contents.`, T`$8 = 2^3$ and $16 = 2^4$.`],
      solution: () => T`$8 \cdot 16 \cdot 2^{16} = 2^{3 + 4 + 16} = 2^{23} = 8{,}388{,}608$. The tape contents dominate, which is why the count is $2^{O(s)}$ for space $s$.`,
      takeaway: T`Space $s$ allows $2^{O(s)}$ configurations.`,
      followups: [
        {
          id: "configs-loop",
          title: "Running too long",
          teaser: "What a long run tells you.",
          level: 1,
          prompt: () => T`This machine is deterministic and has run for $2^{23} + 1$ steps without halting. What can you conclude?`,
          answer: {
            type: "choice",
            options: () => ["It will never halt", T`It will halt within another $2^{23}$ steps`, "Nothing, it might still halt", "It has used more than 16 tape cells"],
            correct: () => 0,
            why: [null, "Once a configuration repeats, the run cycles forever.", "Some configuration has repeated, and a deterministic machine then repeats forever.", "It was assumed to stay within 16 cells, and that is consistent with looping."],
          },
          hints: [T`$2^{23} + 1$ steps visit $2^{23} + 2$ configurations, counting the start. How many distinct ones are there?`],
          solution: () => T`By the pigeonhole principle some configuration has appeared twice. The machine is deterministic, so whatever happened between the two visits happens again, forever. So it never halts. This argument is why $\cls{SPACE}(s) \subseteq \cls{TIME}(2^{O(s)})$ and $\cls{L} \subseteq \cls{P}$.`,
          takeaway: T`A deterministic space-$s$ machine that runs past $2^{O(s)}$ steps loops forever.`,
        },
      ],
    },

    {
      id: "hierarchy",
      title: "What's actually known?",
      level: 1,
      prompt: () => T`Which of these separations is proved?`,
      answer: {
        type: "choice",
        options: () => [T`$\cls{L} \ne \cls{PSPACE}$`, T`$\cls{P} \ne \cls{NP}$`, T`$\cls{NL} \ne \cls{P}$`, T`$\cls{P} \ne \cls{PSPACE}$`],
        correct: () => 0,
        why: [null, "That's the famous open problem.", T`Open. It isn't even known that $\cls{L} \ne \cls{P}$.`, "Open. The time and space hierarchy theorems compare a resource with itself."],
      },
      hints: [T`The space hierarchy theorem compares $\cls{SPACE}(\log n)$ with $\cls{SPACE}(n^k)$.`],
      solution: () => T`The space hierarchy theorem gives $\cls{SPACE}(\log n) \subsetneq \cls{SPACE}(n)$, so $\cls{L} \ne \cls{PSPACE}$. The other three are open. Hierarchy theorems compare time with time or space with space. Separating time from space, or deterministic from nondeterministic, needs something more.`,
      takeaway: T`The hierarchy theorems give $\cls{L} \ne \cls{PSPACE}$ and $\cls{P} \ne \cls{EXP}$, and little else.`,
      followups: [
        {
          id: "hierarchy-where",
          title: "Somewhere strict",
          teaser: "A chain with a known gap.",
          level: 1,
          prompt: () => T`We know $\cls{L} \subseteq \cls{NL} \subseteq \cls{P} \subseteq \cls{NP} \subseteq \cls{PSPACE}$ and $\cls{L} \ne \cls{PSPACE}$. What follows?`,
          answer: {
            type: "choice",
            options: () => ["At least one of the four inclusions is strict, but nobody knows which", T`$\cls{P} \ne \cls{NP}$`, "All four inclusions are strict", "Nothing follows"],
            correct: () => 0,
            why: [null, "The strict one might be somewhere else in the chain.", "That's believed, but not proved.", "If every inclusion were an equality, L would equal PSPACE."],
          },
          hints: [T`If all four were equalities, what would that say about $\cls{L}$ and $\cls{PSPACE}$?`],
          solution: () => T`If all four inclusions were equalities, $\cls{L}$ would equal $\cls{PSPACE}$. So at least one is strict. Most people believe all four are, but each one alone is a major open problem. Similarly $\cls{P} \subseteq \cls{NP} \subseteq \cls{PSPACE} \subseteq \cls{EXP}$ with $\cls{P} \ne \cls{EXP}$ means one of those three is strict.`,
          takeaway: "A known separation at the ends of a chain proves some link is strict without saying which.",
        },
      ],
    },

    {
      id: "nlconl",
      title: "Certifying that there is no path",
      level: 2,
      prompt: () => T`Directed reachability is $\cls{NL}$-complete, since a nondeterministic log-space machine can guess a path one step at a time. Is non-reachability, "there is no path from $s$ to $t$", also in $\cls{NL}$?`,
      answer: {
        type: "choice",
        options: () => [T`Yes, because $\cls{NL} = \cls{coNL}$`, T`No, because $\cls{NL} \ne \cls{coNL}$`, "Only for undirected graphs", "It's an open problem"],
        correct: () => 0,
        why: [null, T`Immerman and Szelepcsényi proved the opposite in 1987.`, "It holds for directed graphs too, which is the hard case.", "It was settled in 1987."],
      },
      hints: [T`This is exactly the Immerman–Szelepcsényi theorem, the space analogue of $\cls{NP}$ versus $\cls{coNP}$.`],
      solution: () => T`Yes. Immerman and Szelepcsényi showed $\cls{NL} = \cls{coNL}$ by **inductive counting**. The machine computes $c_i$, the number of vertices reachable from $s$ within $i$ steps, for $i = 0, 1, \dots, n$, guessing and checking paths to certify each count. Once it knows $c_n$, it can guess $c_n$ distinct reachable vertices with their paths, and if $t$ isn't among them, $t$ is unreachable. The surprise is that the analogous question for time, $\cls{NP}$ versus $\cls{coNP}$, is open.`,
      takeaway: "NL = coNL, by counting the reachable vertices instead of finding a path.",
      followups: [
        {
          id: "nlconl-count",
          title: "Why counting helps",
          teaser: "The idea behind inductive counting.",
          level: 2,
          prompt: () => T`A nondeterministic machine knows that exactly $c$ vertices are reachable from $s$. It guesses $c$ distinct vertices and verifies a path to each. None of them is $t$. Why does this prove $t$ is unreachable?`,
          answer: {
            type: "choice",
            options: () => [T`Exactly $c$ vertices are reachable, and it found all $c$ of them`, T`It checked every path to $t$`, T`$t$ has no incoming edges`, T`It doesn't, a different guess might reach $t$`],
            correct: () => 0,
            why: [null, "There can be exponentially many paths, and it never looks at paths to $t$.", "That isn't assumed.", T`The $c$ verified vertices are all the reachable ones, so there is no room for $t$.`],
          },
          hints: [T`If $t$ were reachable, how many reachable vertices would there be, counting the ones it found?`],
          solution: () => T`The $c$ vertices it verified are reachable and distinct, and exactly $c$ vertices are reachable, so those are all of them. If $t$ were reachable it would be one more, contradiction. The hard part of the proof is computing $c$ itself in log space, which is done one step count at a time.`,
          takeaway: "Knowing how many vertices are reachable lets you certify that a vertex isn't.",
        },
      ],
    },

    {
      id: "tqbf",
      title: "Evaluating a quantified formula",
      level: 2,
      prompt: () => T`TQBF asks whether a formula $\exists x_1 \forall x_2 \exists x_3 \cdots \varphi$ with $n$ quantified variables is true. A recursive algorithm tries $x_1 = 0$ and $x_1 = 1$, recurses on the rest, and combines the answers with OR for $\exists$ and AND for $\forall$. How much space does it need?`,
      answer: {
        type: "choice",
        options: () => [T`$O(n + |\varphi|)$, since the two branches reuse the same space`, T`$O(2^n)$, one cell per assignment`, T`$O(n^2)$, as in Savitch`, T`$O(|\varphi|)$, independent of $n$`],
        correct: () => 0,
        why: [null, "The branches run one after the other, and the first one's space is freed.", "Each level only remembers one bit of its own, plus the current assignment.", "It needs to remember the current partial assignment, which is $n$ bits."],
      },
      hints: [T`At any moment the recursion is at some depth $i$. What does it need to remember?`],
      solution: () => T`The recursion has depth $n$, and each level only remembers which value it's trying and whether the first branch succeeded, so the stack is $O(n)$, plus space to evaluate $\varphi$. The time is $2^n$, but the space is polynomial, so TQBF $\in \cls{PSPACE}$. It is also $\cls{PSPACE}$-complete, by a Savitch-style construction that uses quantifiers to express "there is a midpoint such that for both halves...".`,
      takeaway: "Recursion that reuses space puts TQBF in PSPACE, and it is PSPACE-complete.",
      followups: [
        {
          id: "tqbf-games",
          title: "Why games are PSPACE-hard",
          teaser: "Quantifiers are moves.",
          level: 2,
          prompt: () => T`Two-player games where each game lasts polynomially many moves, like generalized geography, tend to be $\cls{PSPACE}$-complete rather than $\cls{NP}$-complete. Why?`,
          answer: {
            type: "choice",
            options: () => ["\"There is a move for me so that for every reply there is a move for me...\" is a quantified formula with alternating quantifiers", "Games have exponentially many positions", "Checking whether a move is legal takes polynomial space", "Games can last forever"],
            correct: () => 0,
            why: [null, "So do many NP problems. The alternation is what matters.", "Checking a move is usually easy.", "The games here end after polynomially many moves."],
          },
          hints: [T`Compare "I have a winning strategy" with $\exists x_1 \forall x_2 \exists x_3 \cdots$.`],
          solution: () => T`A winning strategy for the first player is a statement of the form "there is a first move such that for every reply there is a second move such that ... I win". That is a quantified Boolean formula with alternating quantifiers, and conversely TQBF is the game where the players pick values of $x_1, x_2, \dots$ in turn. $\cls{NP}$ only has the $\exists$ quantifier, which matches one-player puzzles.`,
          takeaway: "One player gives NP. Two alternating players give PSPACE.",
        },
      ],
    },

    {
      id: "oracle",
      title: "What oracles show",
      level: 2,
      prompt: () => T`There is an oracle $A$ with $\cls{P}^A = \cls{NP}^A$ and an oracle $B$ with $\cls{P}^B \ne \cls{NP}^B$. What does that tell us?`,
      answer: {
        type: "choice",
        options: () => [T`No proof that relativizes can settle $\cls{P}$ versus $\cls{NP}$`, T`$\cls{P}$ versus $\cls{NP}$ is independent of the axioms of set theory`, T`$\cls{P} \ne \cls{NP}$ is probably true, since $B$ exists`, T`$\cls{P}$ versus $\cls{NP}$ depends on the model of computation`],
        correct: () => 0,
        why: [null, "It's a statement about proof techniques, not about provability in general.", "Oracle worlds say nothing about which way the real answer goes.", "P and NP are robust across reasonable models."],
      },
      hints: [T`A proof relativizes if it still works when every machine is given the same oracle. What would such a proof say about $A$ and $B$?`],
      solution: () => T`A relativizing proof of $\cls{P} \ne \cls{NP}$ would also prove $\cls{P}^A \ne \cls{NP}^A$, which is false, and a relativizing proof of $\cls{P} = \cls{NP}$ would prove $\cls{P}^B = \cls{NP}^B$, also false. Diagonalization and simulation arguments relativize, so they can't settle the question by themselves.`,
      takeaway: "Contradictory oracles rule out every proof that works the same with any oracle attached.",
      followups: [
        {
          id: "oracle-collapse",
          title: "An oracle that collapses everything",
          teaser: "Which oracle makes P equal NP?",
          level: 2,
          prompt: () => T`Which oracle $A$ gives $\cls{P}^A = \cls{NP}^A$?`,
          answer: {
            type: "choice",
            options: () => [T`TQBF, or any $\cls{PSPACE}$-complete language`, T`SAT`, T`The empty language`, T`A random language`],
            correct: () => 0,
            why: [null, T`With a SAT oracle, $\cls{NP}^{\mathrm{SAT}}$ is $\Sigma_2$, which is believed larger than $\cls{P}^{\mathrm{SAT}}$.`, "That's no oracle at all, and the question is as open as ever.", T`Relative to a random oracle, $\cls{P} \ne \cls{NP}$ with probability $1$.`],
          },
          hints: [T`Try to make both classes equal $\cls{PSPACE}$.`],
          solution: () => T`With a TQBF oracle, $\cls{PSPACE} \subseteq \cls{P}^{\mathrm{TQBF}}$, since one query answers any $\cls{PSPACE}$ question. And $\cls{NP}^{\mathrm{TQBF}} \subseteq \cls{NPSPACE} = \cls{PSPACE}$, since a polynomial-space machine can answer the queries itself, and Savitch removes the nondeterminism. So both classes equal $\cls{PSPACE}$.`,
          takeaway: "A PSPACE-complete oracle makes P and NP both equal to PSPACE.",
        },
        {
          id: "oracle-ip",
          title: "A result that doesn't relativize",
          teaser: "Proofs that get past the barrier.",
          level: 2,
          prompt: () => T`Which of these theorems does <i>not</i> relativize, meaning it fails relative to some oracle?`,
          answer: {
            type: "choice",
            options: () => [T`$\cls{IP} = \cls{PSPACE}$`, "The time hierarchy theorem", "Savitch's theorem", "The undecidability of the halting problem"],
            correct: () => 0,
            why: [null, "It's proved by diagonalizing with a clock, which works with any oracle.", "Its proof only simulates the machine, which works with any oracle.", "The diagonal argument works for oracle machines too."],
          },
          hints: [T`Which proof turns Boolean formulas into polynomials over a field?`],
          solution: () => T`$\cls{IP} = \cls{PSPACE}$ is proved by **arithmetization**, which replaces a formula with a low-degree polynomial and uses its algebraic structure. An oracle is an arbitrary set with no such structure, and there are oracles relative to which $\cls{IP} \ne \cls{PSPACE}$. That's evidence that non-relativizing techniques exist. The algebrization barrier shows that arithmetization alone still can't settle $\cls{P}$ versus $\cls{NP}$.`,
          takeaway: "Arithmetization gets past relativization, which is how IP = PSPACE was proved.",
        },
      ],
    },
    {
      id: "padding",
      title: "Padding a collapse upward",
      level: 2,
      prompt: () => T`Suppose $\cls{NTIME}(n) \subseteq \cls{TIME}(n^2)$. Padding inputs of length $n$ to length $n^3$ then shows $\cls{NTIME}(n^3) \subseteq \cls{TIME}(n^k)$. What is $k$?`,
      answer: {
        type: "number", int: true,
        value: () => 6,
        traps: [{ value: () => 5, say: T`The padded input has length $m = n^3$, and the assumption gives time $m^2$.` }, { value: () => 3, say: "Padding doesn't come for free. The deterministic simulation is quadratic in the padded length." }],
      },
      hints: [
        T`For $L \in \cls{NTIME}(n^3)$, let $L' = \{x\#1^{|x|^3} : x \in L\}$. On inputs of length $m \approx n^3$, $L'$ is in $\cls{NTIME}(m)$.`,
        T`So $L' \in \cls{TIME}(m^2)$, and to decide $x$ you pad it and run that algorithm.`,
      ],
      solution: () => T`$L'$ is in $\cls{NTIME}(m)$, hence in $\cls{TIME}(m^2)$, and deciding $x \in L$ by padding takes time $(n^3)^2 = n^6$, so $k = 6$. Padding pushes collapses upward. If two classes coincide at a small resource bound they coincide at larger ones, which is why $\cls P = \cls{NP}$ would give $\cls{EXP} = \cls{NEXP}$. It can't push collapses downward.`,
      takeaway: "Padding transfers inclusions upward, e.g. P = NP implies EXP = NEXP.",
    },
    {
      id: "savitchtime",
      title: "How slow is Savitch's algorithm?",
      level: 2,
      gen: (r) => ({ k: r.pick([8, 10, 16]) }),
      prompt: (p) => T`Savitch's algorithm decides whether there is a path of length at most $L$ from $u$ to $v$ in a graph with $N$ vertices by trying every vertex $w$ as a midpoint and recursing on both halves with $L/2$. Let $T(L)$ be the number of single-edge checks it makes in the worst case, with $T(1) = 1$. For $N = 2^{${p.k}}$ and $L = N$, $T(N) = 2^e$. What is $e$?`,
      answer: {
        type: "number", int: true,
        value: (p) => (p.k + 1) * p.k,
        traps: [
          { value: (p) => p.k * p.k, say: (p) => T`Each level multiplies by $2N = 2^{${p.k + 1}}$, not $N$. Both halves are recursed on.` },
          { value: (p) => 2 * p.k, say: "That's the space, in units of vertex names. The time multiplies at every level." },
        ],
      },
      hints: [T`Each call tries $N$ midpoints, each with two recursive calls on half the length, so $T(L) = 2N\,T(L/2)$.`, (p) => T`There are $\log_2 N = ${p.k}$ levels of halving.`],
      solution: (p) => T`$T(N) = (2N)^{\log_2 N} = (2^{${p.k + 1}})^{${p.k}} = 2^{${(p.k + 1) * p.k}}$. So Savitch's algorithm, which uses only $O(\log^2 N)$ bits of space, takes $N^{O(\log N)}$ time, quasi-polynomial. Breadth-first search takes polynomial time but linear space, and whether one algorithm can have polynomial time and polylog space at once is open. The best known, by Barnes, Buss, Ruzzo and Schieber, uses polynomial time and space $N/2^{\Theta(\sqrt{\log N})}$.`,
      takeaway: T`Savitch trades time for space. Its $O(\log^2N)$ space costs $N^{O(\log N)}$ time.`,
    },
    {
      id: "sqrtspace",
      title: "Square-root space and a time lower bound",
      level: 3,
      prompt: () => T`In 2025 Ryan Williams showed that a multitape Turing machine running in time $t$ can be simulated in space $O(\sqrt{t\log t})$. Combine this with the space hierarchy theorem. What is the largest exponent $c$ for which it follows that, for every $\epsilon > 0$, some problem solvable in linear space can't be solved in time $n^{c - \epsilon}$?`,
      answer: {
        type: "number",
        value: () => 2,
        traps: [{ value: () => 1, say: T`That's what the older simulation in space $t/\log t$ gives, a lower bound of about $n\log n$. A square root does much better.` }],
      },
      hints: [
        T`Suppose every problem in $\cls{SPACE}(n)$ were in $\cls{TIME}(n^{2 - \epsilon})$. Williams' simulation would put them in space $O\big(\sqrt{n^{2 - \epsilon}\log n}\big)$.`,
        T`That's $n^{1 - \epsilon/2}$ up to a log factor, which is $o(n)$. What does the space hierarchy theorem say about that?`,
      ],
      solution: () => T`The space hierarchy theorem gives a language in $\cls{SPACE}(n)$ that isn't in $\cls{SPACE}(n^{1 - \epsilon/2}\sqrt{\log n})$. If it were in $\cls{TIME}(n^{2 - \epsilon})$, Williams' simulation would put it there, which is a contradiction. So $c = 2$. The best simulation before 2025, Hopcroft, Paul and Valiant's space $t/\log t$, gave only a lower bound of about $n\log n$. The pattern is general, and any better simulation of time by space turns into a time lower bound for problems in small space.`,
      takeaway: "Through the space hierarchy theorem, a better simulation of time by space becomes a time lower bound.",
    },
  ],
};
