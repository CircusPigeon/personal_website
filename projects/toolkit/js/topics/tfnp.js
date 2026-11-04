import { rng as makeRng } from "../num.js?v=86184b1e253d";
import { controls, stats, div } from "../widgets.js?v=86184b1e253d";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

// Weighted local max-cut. side[v] is 0 or 1, and flipping v changes the cut by gain(v).
function cutWeight(edges, side) { let c = 0; for (const [u, v, w] of edges) if (side[u] !== side[v]) c += w; return c; }
function gain(edges, side, x) { let g = 0; for (const [u, v, w] of edges) if (u === x || v === x) g += side[u] === side[v] ? w : -w; return g; }
function maxCut(n, edges) { let best = 0; for (let m = 0; m < 1 << (n - 1); m++) { const side = Array.from({ length: n }, (_, i) => (m >> i) & 1); best = Math.max(best, cutWeight(edges, side)); } return best; }

export default {
  id: "tfnp",
  name: "Total search problems",
  short: "TFNP",
  area: "beyond",
  blurb: "Problems where a solution always exists, sorted by the argument that proves it. PPAD and fixed points, PLS and local search, PPA, PPP and CLS.",
  seeAlso: ["games", "npc", "counting", "convex"],
  learn: {
    intro: T`Most search problems in NP can have no solution, and then the hard part is deciding whether one exists. $\cls{TFNP}$, total function NP, holds the search problems where a solution always exists and is easy to check. Given $x$, find any $y$ with $R(x, y)$, where $R$ can be checked in polynomial time and every $x$ has at least one such $y$ of polynomial length. Factoring a number into primes is an example, and so is finding a Nash equilibrium, which exists by Nash's theorem.

    These problems are unlikely to be NP-hard, because that would make $\cls{NP} = \cls{coNP}$ (Megiddo and Papadimitriou). So $\cls{TFNP}$ is organized differently, by the argument that guarantees a solution exists. Each argument gives a class, made of everything that reduces to the problem the argument is about.
    <ul>
      <li>$\cls{PPAD}$, the directed parity argument. In a directed graph where every vertex has at most one edge in and one edge out, a vertex where a path starts has another end somewhere. Finding a Nash equilibrium or a Brouwer fixed point is $\cls{PPAD}$-complete.</li>
      <li>$\cls{PLS}$, polynomial local search. A function on a finite set has a local minimum. Finding a cut that no single vertex move improves is $\cls{PLS}$-complete.</li>
      <li>$\cls{PPA}$, the undirected parity argument. Every graph has an even number of odd-degree vertices, so knowing one means another exists.</li>
      <li>$\cls{PPP}$, the pigeonhole principle. A function from a set to a smaller set has two inputs with the same output.</li>
      <li>$\cls{CLS}$, continuous local search, which captures finding a point where gradient descent stops making progress. It equals $\cls{PPAD} \cap \cls{PLS}$.</li>
    </ul>

    What makes these hard is size. The graphs and functions are exponentially large and given by small circuits that compute a vertex's neighbours or a function's value. Following a path from the known start can take exponentially many steps, even though the end is guaranteed.`,
    facts: [
      { name: T`$\cls{TFNP}$`, tex: T`$$\begin{gathered} \forall x\ \exists y:\ R(x, y) \\ R \text{ checkable in } \poly(|x|) \text{ time} \\ |y| \le \poly(|x|) \end{gathered}$$`, when: T`If a problem in $\cls{TFNP}$ were NP-hard, then $\cls{NP} = \cls{coNP}$, because a solution to the instance built from an unsatisfiable formula would certify that it's unsatisfiable.` },
      { name: "END-OF-LINE", tex: T`$$\begin{gathered} \text{given circuits for successor} \\ \text{and predecessor on } \{0,1\}^n \\ \text{and a source } 0^n\text{, find} \\ \text{another source or a sink} \end{gathered}$$`, when: T`The $\cls{PPAD}$-complete problem. Two-player Nash, Brouwer and two-dimensional Sperner are $\cls{PPAD}$-complete (Chen, Deng and Teng, and Daskalakis, Goldberg and Papadimitriou).` },
      { name: "Local search", tex: T`$$\begin{gathered} \cls{PLS}: \text{ find } x \text{ with } f(x) \le f(x') \\ \text{for every neighbour } x' \text{ of } x \end{gathered}$$`, when: T`Local max-cut under single-vertex moves is $\cls{PLS}$-complete (Schäffer and Yannakakis), and so are pure equilibria of congestion games (Fabrikant, Papadimitriou and Talwar).` },
      { name: "Pigeons and parity", tex: T`$$\begin{gathered} \cls{PPP}: \ C : \{0,1\}^n \to \{0,1\}^n \\ \text{find } C(x) = 0^n \\ \text{or } C(x) = C(y) \text{ with } x \ne y \end{gathered}$$`, when: T`For $\cls{PPA}$, given a vertex of odd degree, find another. Necklace splitting is $\cls{PPA}$-complete (Filos-Ratsikas and Goldberg). $\cls{PPAD}$ lies inside both $\cls{PPA}$ and $\cls{PPP}$.` },
      { name: "Continuous local search", tex: T`$$\cls{CLS} = \cls{PPAD} \cap \cls{PLS}$$`, when: "Fearnley, Goldberg, Hollender and Savani, 2021. Finding a point where projected gradient descent can't make progress, for a smooth function on a box, is complete for it." },
      { name: "Sperner's lemma", tex: T`$$\begin{gathered} \text{every Sperner colouring has} \\ \text{an odd number of} \\ \text{rainbow triangles} \end{gathered}$$`, when: T`The combinatorial core of Brouwer's fixed point theorem. Walking from door to door through the triangulation is an END-OF-LINE path, which puts Sperner in $\cls{PPAD}$.` },
    ],
    sections: [
      {
        title: "Worked example, Sperner on a path",
        body: T`Colour the vertices of a path red or blue, with the first vertex red and the last one blue. Then the number of edges with one red and one blue end is odd. Walking along the path, the colour changes at exactly those edges, and starting red and ending blue takes an odd number of changes. For example, the path R B B R B has changes at three edges.

        So a two-coloured edge always exists, and it's easy to find. Check the middle vertex. Whichever colour it has, one half still has ends of different colours, so recurse into it. A path of $n$ edges needs about $\log_2n$ checks.

        In two dimensions the same idea is Sperner's lemma, but finding the rainbow triangle is $\cls{PPAD}$-complete. Binary search no longer works, and the proof walks through the triangulation from one triangle to the next, which can take exponentially long when the triangulation is given by a circuit.`,
      },
      {
        title: "Why total problems aren't NP-hard",
        body: T`Suppose SAT reduced to a total problem $Q$. The reduction turns a formula $\varphi$ into an instance of $Q$, and turns any solution $y$ of that instance back into the right answer for $\varphi$. Since $Q$ is total, every instance has a solution.

        Then an unsatisfiable formula has a short proof of unsatisfiability. Run the reduction, guess a solution $y$, check it, and check that it maps back to "unsatisfiable". That puts unsatisfiability in $\cls{NP}$, so $\cls{coNP} \subseteq \cls{NP}$, which almost nobody believes. That's why hardness in $\cls{TFNP}$ is measured by completeness for its subclasses instead.`,
      },
      {
        title: "PPAD and END-OF-LINE",
        body: T`An END-OF-LINE instance is a directed graph on $\{0,1\}^n$ in which every vertex has at most one predecessor and at most one successor, given by circuits. The vertex $0^n$ has no predecessor. Follow successors from it and you must reach a vertex with no successor, since a path can't repeat a vertex. That vertex, or any other vertex that is the end or start of a path, is a solution.

        Sperner's lemma reduces to it. The vertices of the graph are the small triangles, and each $1$–$2$ edge is a door, the edge you cross from one triangle to the next. Starting from outside and walking through doors traces a path, and its other end is a rainbow triangle. Brouwer's theorem reduces to Sperner by triangulating finely, and Nash equilibria reduce to Brouwer fixed points. The surprise was the converse, that finding a Nash equilibrium is as hard as END-OF-LINE, even for two players.`,
      },
      {
        title: "PLS and local search",
        body: T`A $\cls{PLS}$ problem has a set of candidate solutions, a cost that's easy to compute, and a neighbourhood for each candidate. A local optimum always exists, since the best candidate overall is one, and checking a candidate is easy. Finding one by walking downhill might take exponentially many steps.

        The standard example is **local max-cut**. Split the vertices of a weighted graph into two sides, and move any vertex whose move would increase the total weight of the edges between the sides. The cut weight rises with every move, so the process stops at a cut that no single move improves. With all weights $1$ that happens within $m$ moves for $m$ edges, but with large weights some graphs force exponentially many, and local max-cut is $\cls{PLS}$-complete.`,
      },
      {
        title: "PPA, PPP and CLS",
        body: T`<b>$\cls{PPA}$</b> drops the directions. In any graph the odd-degree vertices come in pairs, so given one of them, find another. Necklace splitting is complete for it. Two thieves can divide a necklace with $k$ kinds of beads fairly with at most $k$ cuts, and finding the cuts is $\cls{PPA}$-complete.

        <b>$\cls{PPP}$</b> is the pigeonhole principle for a function given by a circuit from $\{0,1\}^n$ to itself. Either some input maps to $0^n$, or two inputs collide. Finding collisions in hash functions belongs here, and so do some lattice problems used in cryptography.

        <b>$\cls{CLS}$</b> was defined for problems with both a potential and a fixed-point flavour, like gradient descent on a smooth function. It was shown in 2021 to equal $\cls{PPAD} \cap \cls{PLS}$, so these problems are exactly the ones that are both kinds of total.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Total isn't easy.</b> A solution always exists, but finding one can still take exponential time.</li>
          <li><b>NP-hardness is the wrong yardstick.</b> Total problems are measured by completeness for $\cls{PPAD}$, $\cls{PLS}$ and the rest.</li>
          <li><b>A local optimum isn't a global one.</b> A local max-cut can be far from the maximum, though it always gets at least half of the total weight.</li>
          <li><b>The input is a circuit.</b> If the graph were written out explicitly, following the path would be polynomial in its size.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Local search for a big cut",
      caption: T`The vertices are split into two sides, shown by colour, and thicker edges have more weight. Each step moves the vertex whose move raises the weight of the cut edges the most. The cut grows every step, so the search must stop, at a cut that no single move improves. That's a $\cls{PLS}$ solution, and it can be noticeably smaller than the best cut, which is found here by trying all of them.`,
      mount(el) {
        const n = 10;
        let seed = 1, edges, side, moves, last = -1, timer = 0;
        controls(el, [
          { id: "step", type: "button", label: "Step", primary: true, onClick: () => { stop(); step(); paint(); } },
          { id: "run", type: "button", label: "Run", onClick: () => run() },
          { id: "start", type: "button", label: "New start", onClick: () => { seed++; restart(); } },
          { id: "graph", type: "button", label: "New graph", onClick: () => { seed++; build(); } },
        ]);
        const box = div(el, "");
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", "0 0 520 300");
        svg.setAttribute("class", "pic");
        box.appendChild(svg);
        const st = stats(el, [{ id: "c", label: "Cut weight" }, { id: "b", label: "Best possible cut" }, { id: "m", label: "Moves" }, { id: "l", label: "Local optimum?" }]);
        const pos = Array.from({ length: n }, (_, i) => [260 + 125 * Math.cos((2 * Math.PI * i) / n - Math.PI / 2), 150 + 125 * Math.sin((2 * Math.PI * i) / n - Math.PI / 2)]);
        let best = 0;
        function build() {
          const r = makeRng(seed * 104729);
          edges = [];
          for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) if (r() < 0.42) edges.push([u, v, 1 + Math.floor(r() * 9)]);
          best = maxCut(n, edges);
          restart();
        }
        function restart() { stop(); const r = makeRng(seed * 7919); side = Array.from({ length: n }, () => (r() < 0.5 ? 0 : 1)); moves = 0; last = -1; paint(); }
        function step() {
          let bx = -1, bg = 0;
          for (let x = 0; x < n; x++) { const g = gain(edges, side, x); if (g > bg) { bg = g; bx = x; } }
          if (bx < 0) return false;
          side[bx] ^= 1; moves++; last = bx;
          return true;
        }
        function run() { stop(); const tick = () => { if (step()) { paint(); timer = setTimeout(tick, 450); } else paint(); }; tick(); }
        function stop() { clearTimeout(timer); }
        function paint() {
          let h = "";
          for (const [u, v, w] of edges) {
            const cut = side[u] !== side[v];
            h += `<line x1="${pos[u][0].toFixed(1)}" y1="${pos[u][1].toFixed(1)}" x2="${pos[v][0].toFixed(1)}" y2="${pos[v][1].toFixed(1)}" style="stroke:${cut ? "var(--ink-2)" : "var(--line)"};stroke-width:${(0.6 + w * 0.45).toFixed(2)};${cut ? "" : "stroke-dasharray:4 4"}"/>`;
          }
          pos.forEach(([x, y], i) => {
            h += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i === last ? 15 : 12}" style="fill:${side[i] ? "var(--s2)" : "var(--s1)"};stroke:${i === last ? "var(--ink)" : "var(--card)"};stroke-width:${i === last ? 3 : 2}"/>`;
          });
          svg.innerHTML = h;
          const c = cutWeight(edges, side);
          let local = true;
          for (let x = 0; x < n; x++) if (gain(edges, side, x) > 0) local = false;
          st.update({ c: String(c), b: String(best), m: String(moves), l: local ? `yes, ${Math.round((100 * c) / best)}% of best` : "not yet" });
        }
        build();
      },
    },
    thumbs: [
      "To place a total problem, ask why a solution must exist. A parity argument on paths suggests PPAD, a potential function PLS, and a counting argument PPP.",
      "Following the existence proof gives an algorithm, but often an exponentially slow one.",
      "Don't try to prove a total problem NP-hard. Look for completeness in its subclass instead.",
      "A potential that rises with every improving move guarantees termination, and bounds the number of moves by its range.",
    ],
    uses: [
      T`<b>Game theory and economics.</b> Nash equilibria and market equilibria are $\cls{PPAD}$-complete, which explains why no efficient general algorithm has been found.`,
      T`<b>Optimization.</b> Local search heuristics and gradient descent find local optima, and $\cls{PLS}$ and $\cls{CLS}$ describe how hard that can be.`,
      T`<b>Cryptography.</b> Collision resistance lives in $\cls{PPP}$, and some cryptographic assumptions imply that $\cls{PPAD}$ is hard on average.`,
      T`<b>Fair division.</b> Envy-free cake cutting and necklace splitting rest on Sperner-type arguments, which places them in $\cls{PPAD}$ or $\cls{PPA}$.`,
    ],
    refs: [
      { title: "Twenty Lectures on Algorithmic Game Theory", by: "Tim Roughgarden", year: 2016, url: "https://timroughgarden.org/f13/f13.html", note: T`The last lectures cover $\cls{TFNP}$, $\cls{PLS}$ and $\cls{PPAD}$, and why computing equilibria is hard.` },
      { title: "Algorithmic Game Theory", by: "Noam Nisan, Tim Roughgarden, Éva Tardos and Vijay Vazirani", year: 2007, url: "https://www.cs.cmu.edu/~sandholm/cs15-892F13/algorithmic-game-theory.pdf", note: T`Chapter 2, by Papadimitriou, introduces $\cls{PPAD}$, END-OF-LINE and the complexity of finding equilibria.` },
      { title: "On the Complexity of the Parity Argument and Other Inefficient Proofs of Existence", by: "Christos Papadimitriou", year: 1994, note: T`The paper that defined $\cls{PPAD}$, $\cls{PPA}$ and $\cls{PPP}$, in the Journal of Computer and System Sciences.` },
    ],
  },

  problems: [
    {
      id: "sperner1d",
      title: "Colour changes on a path",
      level: 1,
      prompt: () => T`The vertices of a path are coloured R R B R B B R B B B in order. How many edges join a red vertex to a blue one?`,
      answer: { type: "number", int: true, value: () => 5 },
      hints: ["Walk along the path and count the places where the colour changes."],
      solution: () => T`The colour changes between the 2nd and 3rd vertices, the 3rd and 4th, the 4th and 5th, the 6th and 7th, and the 7th and 8th, so there are $5$. Starting red and ending blue always takes an odd number of changes, so at least one exists. That's Sperner's lemma in one dimension.`,
      takeaway: "A path from red to blue changes colour an odd number of times.",
      check: () => { const s = "RRBRBBRBBB"; let c = 0; for (let i = 1; i < s.length; i++) if (s[i] !== s[i - 1]) c++; return { value: c, tol: 1e-9 }; },
      followups: [
        {
          id: "sperner-search",
          title: "Finding a change quickly",
          teaser: "Binary search on a path.",
          level: 2,
          prompt: () => T`A path has $2^{20} + 1$ vertices, the first red and the last blue, and you can ask for the colour of any vertex. How many questions always suffice to find an edge with ends of different colours?`,
          answer: { type: "number", int: true, value: () => 20, traps: [{ value: () => 2 ** 20, say: "That's a linear scan. Use the parity argument to discard half the path at a time." }] },
          hints: ["Ask about the middle vertex. Whatever its colour, one half still starts red and ends blue."],
          solution: () => T`Each question halves the stretch whose ends have different colours, from $2^{20}$ edges down to $1$, in $20$ questions. In two dimensions no such shortcut exists, and finding a rainbow triangle can take a number of questions polynomial in the side length rather than logarithmic.`,
          takeaway: "In one dimension the parity argument gives binary search. In two it doesn't.",
        },
      ],
    },

    {
      id: "classify",
      title: "Which argument guarantees it?",
      level: 1,
      prompt: () => T`You're given a circuit from $64$-bit strings to $64$-bit strings that never outputs all zeros, and you must find two inputs with the same output. Which class does this problem naturally belong to?`,
      answer: {
        type: "choice",
        options: () => [T`$\cls{PPAD}$`, T`$\cls{PLS}$`, T`$\cls{PPA}$`, T`$\cls{PPP}$`],
        correct: () => 3,
        why: ["There's no path to follow here, only counting.", "There's no cost to improve.", "There's no graph with an odd-degree vertex.", null],
      },
      hints: [T`$2^{64}$ inputs map into $2^{64} - 1$ possible outputs.`],
      solution: () => T`There are $2^{64}$ inputs and only $2^{64} - 1$ possible outputs, so two inputs must collide. That's the pigeonhole principle, which defines $\cls{PPP}$. Finding collisions in a compressing hash function is the same kind of problem.`,
      takeaway: "Pigeonhole existence arguments define PPP.",
      followups: [
        {
          id: "classify-ppa",
          title: "Another odd vertex",
          teaser: "A parity argument without directions.",
          level: 1,
          prompt: () => T`An enormous graph is given by a circuit that lists any vertex's neighbours, and you're given a vertex of odd degree. You must find another vertex of odd degree. Which class?`,
          answer: {
            type: "choice",
            options: () => [T`$\cls{PPAD}$`, T`$\cls{PLS}$`, T`$\cls{PPA}$`, T`$\cls{PPP}$`],
            correct: () => 2,
            why: ["The edges have no directions here.", "There's no cost to improve.", null, "Nothing is being compressed."],
          },
          hints: ["Why must another odd-degree vertex exist?"],
          solution: () => T`The degrees add up to twice the number of edges, so the number of odd-degree vertices is even, and one implies another. That's the undirected parity argument, which defines $\cls{PPA}$.`,
          takeaway: "Undirected parity arguments define PPA.",
        },
      ],
    },

    {
      id: "localcut",
      title: "How good is a local max-cut?",
      level: 2,
      prompt: () => T`A graph has $30$ edges, all of weight $1$. A cut is locally maximal if moving any single vertex to the other side doesn't increase the number of edges across the cut. At least how many edges must such a cut contain?`,
      answer: { type: "number", int: true, value: () => 15, traps: [{ value: () => 1, say: "Local optimality is a strong condition. Look at each vertex's edges." }] },
      hints: [
        "At a local optimum, moving a vertex $v$ doesn't help. What does that say about the edges at $v$ that cross the cut, compared with those that don't?",
        "So at least half of each vertex's edges cross the cut. Add this up over all vertices.",
      ],
      solution: () => T`Moving $v$ would turn its uncut edges into cut ones and vice versa, so at a local optimum at least half of $v$'s edges are cut. Adding over all vertices counts each edge twice, so at least half of all edges are cut, which is $15$. So any local max-cut is a $\frac12$-approximation, even though finding a local optimum can take exponentially long with weights.`,
      takeaway: "Every local max-cut contains at least half of the total edge weight.",
      followups: [
        {
          id: "localcut-moves",
          title: "How long can it take?",
          teaser: "A potential bounds the number of moves.",
          level: 2,
          prompt: () => T`With the same $30$ edges of weight $1$, local search moves one vertex at a time, and only when that increases the cut. Starting from any cut, at most how many moves can it make?`,
          answer: { type: "number", int: true, value: () => 30 },
          hints: ["Each move increases the number of cut edges by at least one. What range can that number take?"],
          solution: () => T`The cut has between $0$ and $30$ edges, and each move raises it by at least $1$, so there are at most $30$ moves. With weights the same argument only bounds the moves by the total weight, which can be exponential in the input size, and some weighted graphs really do force exponentially many.`,
          takeaway: "A potential that rises with each move bounds the number of moves by its range.",
        },
      ],
    },

    {
      id: "ppadppa",
      title: "Forgetting the directions",
      level: 2,
      prompt: () => T`Why is every problem in $\cls{PPAD}$ also in $\cls{PPA}$?`,
      answer: {
        type: "choice",
        options: () => ["Ignoring directions turns an END-OF-LINE graph into one of degree at most 2 whose odd-degree vertices are exactly its sources and sinks", "Every directed graph has a vertex of odd degree", "PPA problems can follow directed paths faster", "Because both are subsets of PLS"],
        correct: () => 0,
        why: [null, "A directed cycle has all degrees even.", "Neither class is about speed of following paths.", "Neither is contained in PLS, as far as anyone knows."],
      },
      hints: ["In END-OF-LINE every vertex has at most one edge in and one out. What's the undirected degree of a source or a sink?"],
      solution: () => T`Drop the directions. A vertex in the middle of a path has degree $2$, an isolated one $0$, and a source or sink has degree $1$. So the odd-degree vertices are exactly the ends of paths, and the known source $0^n$ is one of them. Finding another odd-degree vertex finds another end, which solves END-OF-LINE. So $\cls{PPAD} \subseteq \cls{PPA}$.`,
      takeaway: T`Forgetting directions turns a $\cls{PPAD}$ instance into a $\cls{PPA}$ instance, so $\cls{PPAD} \subseteq \cls{PPA}$.`,
    },

    {
      id: "doors",
      title: "Counting doors",
      level: 3,
      prompt: () => T`A large triangle with corners coloured $1$, $2$ and $3$ is cut into small triangles, and every vertex is coloured following Sperner's rule. Call an edge coloured $1$ and $2$ a door. There are $5$ doors on the boundary, all on the side between corners $1$ and $2$, and $7$ doors inside. Exactly $4$ small triangles have two doors. How many small triangles are coloured $1$, $2$, $3$?`,
      answer: { type: "number", int: true, value: () => 11, traps: [{ value: () => 1, say: "Sperner's lemma guarantees at least one, but these counts pin the number down exactly." }] },
      hints: [
        "Count pairs of a small triangle and a door on its boundary, in two ways.",
        "A triangle coloured 1, 2, 3 has exactly one door, one coloured 1, 1, 2 or 1, 2, 2 has two, and any other has none.",
        "An inside door lies on two small triangles and a boundary door on one.",
      ],
      solution: () => T`Counting by triangles, the pairs number $R + 2\cdot4$, where $R$ is the number of rainbow triangles. Counting by doors, they number $2\cdot7 + 5 = 19$. So $R = 19 - 8 = 11$. In general $R \equiv B \pmod 2$, where $B$ is the number of boundary doors, and $B$ is odd because the side from corner $1$ to corner $2$ changes colour an odd number of times. So $R$ is odd, and at least one rainbow triangle exists. That's the proof of Sperner's lemma.`,
      takeaway: "Double counting doors shows the number of rainbow triangles has the parity of the boundary doors, which is odd.",
    },
  ],
};
