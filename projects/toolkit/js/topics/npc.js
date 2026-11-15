import { rng as makeRng } from "../num.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";
import { drawGraph } from "../viz/graphs.js?v=4e31681f51bf";

const T = String.raw;

const SUB = ["₁", "₂", "₃", "₄"];
const litName = (l) => `${l.neg ? "¬" : ""}x${SUB[l.v]}`;
const litTrue = (l, a) => (a[l.v] === 1) !== l.neg;

// A random 3-CNF on 4 variables, each clause on 3 distinct variables.
function randomFormula(r, m) {
  return Array.from({ length: m }, () => {
    const vs = [0, 1, 2, 3];
    for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [vs[i], vs[j]] = [vs[j], vs[i]]; }
    return vs.slice(0, 3).sort().map((v) => ({ v, neg: r() < 0.5 }));
  });
}

export default {
  id: "npc",
  name: "NP-completeness & Cook–Levin",
  short: "NP-completeness",
  area: "cplx",
  blurb: "Short certificates, polynomial-time reductions, why SAT is as hard as anything in NP, and how hardness spreads to graphs and numbers.",
  seeAlso: ["computability", "spacetime", "pcp"],
  learn: {
    intro: T`A language $L$ is in $\cls{NP}$ if membership has short proofs that are quick to check. There is a polynomial-time verifier $V$ and a polynomial $p$ such that $x \in L$ exactly when some certificate $y$ of length at most $p(|x|)$ makes $V(x, y)$ accept. A satisfying assignment certifies that a formula is satisfiable, and a $3$-colouring certifies that a graph is $3$-colourable. Every problem in $\cls{P}$ is in $\cls{NP}$, since the verifier can ignore $y$.

    A **polynomial-time reduction** $A \le_p B$ is a polynomial-time map $f$ with $x \in A \iff f(x) \in B$. It says $B$ is at least as hard as $A$, because a fast algorithm for $B$ would give one for $A$. A problem is **$\cls{NP}$-hard** if every problem in $\cls{NP}$ reduces to it, and **$\cls{NP}$-complete** if it is also in $\cls{NP}$.

    SAT asks whether a Boolean formula has a satisfying assignment. 3SAT restricts it to formulas in conjunctive normal form, an AND of clauses that are each an OR of $3$ literals, like $(x_1 \lor \lnot x_2 \lor x_3) \land (\lnot x_1 \lor x_2 \lor x_4)$. The **Cook–Levin theorem** says SAT is $\cls{NP}$-complete. It is the one reduction done from scratch, by writing a whole computation as a formula. Every other $\cls{NP}$-completeness proof is a chain of reductions starting from SAT, usually through $3$SAT, and each one needs a gadget that translates one problem's constraints into another's.`,
    facts: [
      { name: "NP by verifiers", tex: T`$$x \in L \iff \exists\, y,\ |y| \le p(|x|),\ V(x, y) = 1$$`, when: T`$L$ is in $\cls{NP}$ when some polynomial-time $V$ and polynomial $p$ make this hold for every $x$. The certificate $y$ is the guess a nondeterministic machine would make.` },
      { name: "Reductions compose", tex: T`$$A \le_p B \text{ and } B \le_p C \implies A \le_p C, \qquad A \le_p B,\ B \in \cls{P} \implies A \in \cls{P}$$`, when: "A polynomial applied to a polynomial is still a polynomial. So one NP-complete problem in P would put all of NP in P." },
      { name: "Cook–Levin", tex: T`$$\mathrm{SAT} \text{ and } 3\mathrm{SAT} \text{ are } \cls{NP}\text{-complete}$$`, when: T`A machine running for $t$ steps becomes a formula of size $O(t^2)$ that is satisfiable exactly when some run accepts.` },
      { name: "Independent set, cover and clique", tex: T`$$S \text{ independent in } G \iff V \setminus S \text{ covers } G \iff S \text{ is a clique in } \bar G$$`, when: T`Here $\bar G$ is the complement graph, with an edge wherever $G$ has none. So a graph on $N$ vertices has an independent set of size $k$ exactly when it has a vertex cover of size $N - k$. All three problems are $\cls{NP}$-complete.` },
      { name: "Search reduces to decision", tex: T`$$\text{SAT decidable in time } T(n) \implies \text{a satisfying assignment can be found in time } O(n\,T(n))$$`, when: "Fix the variables one at a time, keeping each value that leaves the formula satisfiable." },
    ],
    sections: [
      {
        title: "The Cook–Levin proof, step by step",
        body: T`Take any $L \in \cls{NP}$, decided by a nondeterministic machine $N$ that runs for $t = n^k$ steps. A run of $N$ on input $w$ can be written as a $t \times t$ table, the **tableau**, whose row $i$ is the configuration after $i$ steps (the tape contents, with the state written next to the head). Make a Boolean variable $x_{i,j,s}$ for "cell $(i, j)$ holds symbol $s$". The formula is the AND of four parts.
        <ul>
          <li><b>Cells.</b> Every cell holds exactly one symbol.</li>
          <li><b>Start.</b> Row $1$ is the start configuration on $w$.</li>
          <li><b>Accept.</b> Some cell holds the accept state.</li>
          <li><b>Moves.</b> Every $2 \times 3$ window of adjacent cells is consistent with a legal move.</li>
        </ul>
        The last part works because Turing machines are local. One step only changes the cells next to the head, so the whole table is a legal run exactly when every small window is legal. There are $O(t^2)$ windows and each one is checked by a constant-size formula, so the formula has polynomial size and can be written down in polynomial time. It is satisfiable exactly when some run of $N$ accepts $w$. Rewriting each clause with $3$ literals per clause gives $3$SAT.`,
      },
      {
        title: "Worked example, 3SAT to independent set",
        body: T`Take $\varphi = (x_1 \lor x_2 \lor \lnot x_3) \land (\lnot x_1 \lor x_2 \lor x_3) \land (x_1 \lor \lnot x_2 \lor \lnot x_3)$, with $m = 3$ clauses. Build a graph with one vertex per literal occurrence, so $9$ vertices. Join the three vertices of each clause into a triangle, and join every $x_i$ to every $\lnot x_i$. Ask for an independent set of size $k = m = 3$.
        <ul>
          <li><b>Satisfiable gives an independent set.</b> Take $x_1 = x_2 = \text{True}$, $x_3 = \text{False}$. Pick one true literal from each clause, say $x_1$, $x_2$ and $x_1$. These are in different triangles, and two true literals are never complementary, so no edge joins them.</li>
          <li><b>An independent set gives an assignment.</b> An independent set of size $3$ has exactly one vertex per triangle. It never holds both $x_i$ and $\lnot x_i$, so setting its literals true is consistent, and it satisfies every clause.</li>
        </ul>
        The triangles force one choice per clause, and the edges between complementary literals keep the choices consistent. That pattern, one gadget per constraint and edges for consistency, is how most reductions are built. The playground below draws this graph for a random formula.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>The direction of the reduction.</b> To show $X$ is hard, reduce a known hard problem <i>to</i> $X$. A reduction from $X$ to SAT only shows $X \in \cls{NP}$.</li>
          <li><b>Both directions of the equivalence.</b> A reduction needs $x \in A \Rightarrow f(x) \in B$ and also $f(x) \in B \Rightarrow x \in A$. The second half is the one people forget.</li>
          <li><b>NP does not mean "not polynomial".</b> It stands for nondeterministic polynomial time, and $\cls{P} \subseteq \cls{NP}$.</li>
          <li><b>Numbers are written in binary.</b> An $O(nW)$ algorithm for Subset Sum is exponential in the input length, because $W$ takes only $\log_2 W$ bits.</li>
          <li><b>Small changes matter.</b> $2$SAT and $2$-colouring are in $\cls{P}$, while $3$SAT and $3$-colouring are $\cls{NP}$-complete.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "3SAT to independent set",
      caption: T`Each clause is a triangle, and dashed edges join complementary literals. Set the variables. True literals are tinted green, and in each satisfied clause the first true literal is picked and filled in solid green. The picked vertices always form an independent set, one per satisfied clause. The graph has an independent set of size $m$ exactly when the formula is satisfiable. More generally, its largest independent set has the size of the most clauses any assignment satisfies.`,
      mount(el) {
        const r = makeRng();
        let m = 4, phi = randomFormula(r, m);
        const a = [1, 1, 1, 1];
        const ui = controls(el, [
          { id: "m", type: "range", label: "clauses m", min: 3, max: 8, value: m },
          ...[0, 1, 2, 3].map((v) => ({ id: `x${v}`, type: "seg", label: `x${SUB[v]}`, options: [[1, "T"], [0, "F"]], value: 1 })),
          { id: "new", type: "button", label: "New formula", onClick: () => { phi = randomFormula(r, m); build(); } },
          { id: "solve", type: "button", label: "Best assignment", primary: true, onClick: () => solve() },
        ], (v, id) => {
          if (id === "m") { m = v.m; phi = randomFormula(r, m); build(); return; }
          a[+id.slice(1)] = +v[id];
          paint();
        });
        const formula = div(el, "viz-caption");
        const host = div(el, "");
        const st = stats(el, [{ id: "sat", label: "Satisfied clauses" }, { id: "is", label: "Independent set size" }, { id: "best", label: "Best possible" }]);
        let g, note = "";
        function build() {
          note = "";
          host.innerHTML = "";
          formula.innerHTML = phi.map((c) => `(${c.map(litName).join(" ∨ ")})`).join(" ∧ ");
          const narrow = (host.clientWidth || el.clientWidth || 600) < 480, per = narrow ? 2 : 4;
          const cols = Math.min(m, per), rows = Math.ceil(m / per);
          const pos = [], edges = [];
          phi.forEach((c, k) => {
            const cx = ((k % per) + 0.5) / cols, cy = (Math.floor(k / per) + 0.5) / rows;
            const dx = 0.3 / cols, dy = 0.32 / rows;
            pos.push([cx, cy - dy], [cx - dx, cy + 0.8 * dy], [cx + dx, cy + 0.8 * dy]);
            edges.push([3 * k, 3 * k + 1], [3 * k + 1, 3 * k + 2], [3 * k, 3 * k + 2]);
          });
          const tri = edges.length;
          for (let u = 0; u < 3 * m; u++) for (let w = u + 1; w < 3 * m; w++) {
            const lu = phi[Math.floor(u / 3)][u % 3], lw = phi[Math.floor(w / 3)][w % 3];
            if (lu.v === lw.v && lu.neg !== lw.neg) edges.push([u, w]);
          }
          g = drawGraph(host, { n: 3 * m, edges, pos }, { width: narrow ? 340 : 520, height: rows * (narrow ? 150 : 165), r: 15, labels: (i) => litName(phi[Math.floor(i / 3)][i % 3]) });
          g.svg.querySelectorAll("line.edge").forEach((l, k) => { if (k >= tri) { l.style.strokeDasharray = "5 4"; l.style.opacity = "0.7"; } });
          paint();
        }
        const count = (asg) => phi.filter((c) => c.some((l) => litTrue(l, asg))).length;
        function bestCount() {
          let best = 0, arg = [1, 1, 1, 1];
          for (let b = 0; b < 16; b++) {
            const asg = [0, 1, 2, 3].map((i) => ((b >> i) & 1 ? 0 : 1));
            const c = count(asg);
            if (c > best) { best = c; arg = asg; }
          }
          return { best, arg };
        }
        function paint() {
          const pick = new Set();
          phi.forEach((c, k) => { const j = c.findIndex((l) => litTrue(l, a)); if (j >= 0) pick.add(3 * k + j); });
          g.color((i) => {
            const l = phi[Math.floor(i / 3)][i % 3];
            if (pick.has(i)) return "color-mix(in srgb, var(--good) 70%, var(--card))";
            return litTrue(l, a) ? "color-mix(in srgb, var(--good) 22%, var(--card))" : "";
          });
          const { best } = bestCount();
          st.update({
            sat: `${pick.size} of ${m}`,
            is: { value: String(pick.size) },
            best: { value: `${best}${note}` },
          });
        }
        function solve() {
          const { best, arg } = bestCount();
          arg.forEach((v, i) => { a[i] = v; ui.set(`x${i}`, v); });
          note = best < m ? " (not satisfiable)" : "";
          paint();
        }
        build();
      },
    },
    thumbs: [
      T`To prove $X$ is $\cls{NP}$-complete, show $X \in \cls{NP}$ by naming a certificate and a fast check, then reduce a known $\cls{NP}$-complete problem to $X$.`,
      T`Most reductions have a gadget per variable that encodes a choice, a gadget per clause that encodes a constraint, and connections that keep the choices consistent.`,
      T`When a problem involves numbers, ask whether it stays hard with the numbers written in unary. If not, a pseudo-polynomial algorithm may be practical.`,
      T`$\cls{NP}$-hardness is about the worst case. Typical or structured instances can be easy, which is why SAT solvers handle millions of variables.`,
    ],
    uses: [
      T`<b>Knowing when to stop looking.</b> Once a problem is $\cls{NP}$-hard, the sensible moves are approximation, heuristics, restricting the inputs, or fixed-parameter algorithms.`,
      T`<b>SAT solvers as a universal tool.</b> Hardware verification, planning and scheduling problems are reduced to SAT and handed to a solver, the Cook–Levin idea run in reverse.`,
      T`<b>Hardness of approximation.</b> Reductions that preserve gaps, built on the PCP theorem, show that many problems can't even be approximated well.`,
      T`<b>Cryptography.</b> Security needs problems that are hard on average, which is more than $\cls{NP}$-hardness gives, but the language of reductions is the same.`,
    ],
    refs: [
      { title: "Introduction to the Theory of Computation", by: "Michael Sipser", year: 2012, note: T`Chapter 7 defines P and NP, proves Cook–Levin with the tableau and works through classic reductions.` },
      { title: "Computers and Intractability", by: "Michael Garey and David Johnson", year: 1979, note: T`The classic guide to proving NP-completeness, with a catalogue of hundreds of problems.` },
      { title: "Computational Complexity, A Modern Approach", by: "Sanjeev Arora and Boaz Barak", year: 2009, url: "https://theory.cs.princeton.edu/complexity/", note: T`Chapter 2 covers NP, reductions and Cook–Levin, with the verifier definition used here.` },
    ],
  },

  problems: [
    {
      id: "tableau",
      title: "How big is the tableau?",
      level: 1,
      gen: (r) => ({ n: r.pick([10, 20, 30]) }),
      prompt: (p) => T`In the Cook–Levin proof, a machine that runs for $t$ steps gives a $t \times t$ tableau, one row per step and one column per tape cell. A machine runs for $n^2$ steps on inputs of length $n$. How many cells does its tableau have when $n = ${p.n}$?`,
      answer: {
        type: "number", int: true, value: (p) => p.n ** 4,
        traps: [{ value: (p) => p.n ** 2, say: T`That's the number of steps $t$, which is one side of the table. The table is $t \times t$.` }],
      },
      hints: [
        (p) => T`First find $t = n^2 = ${p.n ** 2}$.`,
        T`The tableau has $t$ rows and $t$ columns.`,
      ],
      solution: (p) => T`$t = ${p.n}^2 = ${p.n ** 2}$, so the tableau has $t^2 = ${(p.n ** 4).toLocaleString("en-US").replace(/,/g, "{,}")}$ cells. The machine can't move its head more than $t$ cells in $t$ steps, which is why $t$ columns are enough.`,
      takeaway: T`A run of $t$ steps fits in a $t \times t$ table, so the formula has size polynomial in $t$.`,
      followups: [
        {
          id: "tableau-double",
          title: "Double the running time",
          teaser: "How does the formula grow?",
          level: 1,
          prompt: () => T`The formula has a constant number of variables and clauses for each cell. If the machine's running time $t$ doubles, by what factor does the formula's size grow?`,
          answer: { type: "number", int: true, value: () => 4, traps: [{ value: () => 2, say: "Both the number of rows and the number of columns double." }] },
          hints: [T`Both the number of rows and the number of columns are $t$.`],
          solution: () => T`The formula has size proportional to $t^2$, so doubling $t$ multiplies it by $4$. What matters is that $t^2$ is a polynomial in $n$ whenever $t$ is.`,
          takeaway: T`The Cook–Levin formula has size $O(t^2)$.`,
        },
        {
          id: "tableau-local",
          title: "Why small windows are enough",
          teaser: "The reason the whole proof works.",
          level: 2,
          prompt: () => T`The formula only checks $2 \times 3$ windows of adjacent cells. Why is that enough to guarantee the whole table is a legal run?`,
          answer: {
            type: "choice",
            options: () => ["One step of a Turing machine only changes the cells right next to the head", "Every machine can be converted to one with three states", "The certificate is only three bits long", "The windows overlap, so any error appears in at least half of them"],
            correct: () => 0,
            why: [null, "The number of states doesn't matter, and it can be any constant.", "The certificate is a whole guessed computation, polynomially long.", "One bad cell only appears in a few windows. The point is that every window gets checked."],
          },
          hints: [T`What can change between row $i$ and row $i + 1$ of the tableau?`],
          solution: () => T`Between consecutive rows, only the cells at and next to the head can change. So a row follows legally from the previous one exactly when every small window is consistent with the machine's transition function. This locality is what lets one fixed-size check, repeated $O(t^2)$ times, verify the whole run.`,
          takeaway: "Computation is local, so checking every small window checks the whole run.",
        },
      ],
    },

    {
      id: "isgadget",
      title: "Clauses into triangles",
      level: 1,
      gen: (r) => ({ m: r.pick([5, 6, 8, 10]), nv: r.pick([4, 5]) }),
      prompt: (p) => T`A $3$-CNF formula has $${p.m}$ clauses on $${p.nv}$ variables. The reduction to independent set makes a triangle for each clause and joins complementary literals. The formula is satisfiable exactly when the graph has an independent set of size $k$. What is $k$?`,
      answer: {
        type: "number", int: true, value: (p) => p.m,
        traps: [
          { value: (p) => 3 * p.m, say: "That's the number of vertices. An independent set can take at most one vertex per triangle." },
          { value: (p) => p.nv, say: "The set picks one literal per clause, not one per variable." },
        ],
      },
      hints: [T`How many vertices of a triangle can an independent set contain?`],
      solution: (p) => T`$k = ${p.m}$, one vertex per triangle. An independent set of that size picks one literal in every clause, and it never picks both $x_i$ and $\lnot x_i$, so making the picked literals true is a satisfying assignment. Conversely, a satisfying assignment lets you pick one true literal per clause.`,
      takeaway: "Each triangle forces exactly one choice per clause.",
      followups: [
        {
          id: "isgadget-vc",
          title: "Now a vertex cover",
          teaser: "The same graph, a different question.",
          level: 1,
          prompt: (p) => T`The graph has $${3 * p.m}$ vertices. For which size $c$ does it have a vertex cover of size $c$ exactly when it has an independent set of size $${p.m}$?`,
          answer: { type: "number", int: true, value: (p) => 2 * p.m, traps: [{ value: (p) => p.m, say: "The cover is the complement of the independent set, not the set itself." }] },
          hints: [T`$S$ is independent exactly when every edge has an endpoint outside $S$.`],
          solution: (p) => T`The complement of an independent set is a vertex cover, so $c = ${3 * p.m} - ${p.m} = ${2 * p.m}$. That one line shows vertex cover is $\cls{NP}$-complete too.`,
          takeaway: T`Independent set of size $k$ and vertex cover of size $N - k$ are the same question.`,
        },
        {
          id: "isgadget-max",
          title: "When the formula isn't satisfiable",
          teaser: "The reduction keeps more than yes or no.",
          level: 2,
          prompt: (p) => T`Suppose no assignment satisfies all $${p.m}$ clauses, and the best one satisfies $${p.m - 1}$. What is the size of the largest independent set in the graph?`,
          answer: { type: "number", int: true, value: (p) => p.m - 1, traps: [{ value: (p) => p.m, say: "That would give an assignment satisfying every clause." }] },
          hints: [T`An independent set with $s$ vertices gives an assignment satisfying at least $s$ clauses, and the other way around.`],
          solution: (p) => T`$${p.m - 1}$. Both directions of the proof work clause by clause. An assignment satisfying $s$ clauses gives an independent set of size $s$, and an independent set of size $s$ gives an assignment satisfying at least $s$ clauses. So the largest independent set equals the most clauses any assignment satisfies. Reductions that keep the optimum like this are the starting point for hardness of approximation.`,
          takeaway: "This reduction maps the MAX-3SAT optimum to the maximum independent set exactly.",
        },
      ],
    },

    {
      id: "direction",
      title: "Which way does the reduction go?",
      level: 1,
      prompt: () => T`You want to prove a new problem $X$ is $\cls{NP}$-hard. Which do you need?`,
      answer: {
        type: "choice",
        options: () => [T`A polynomial-time reduction from $3$SAT to $X$`, T`A polynomial-time reduction from $X$ to $3$SAT`, T`An algorithm for $X$ that takes exponential time`, T`A proof that $X$ is not in $\cls{P}$`],
        correct: () => 0,
        why: [null, T`That shows $X$ is no harder than $3$SAT, which puts $X$ in $\cls{NP}$.`, T`Many easy problems also have slow algorithms. An upper bound says nothing about hardness.`, T`That would prove $\cls{P} \ne \cls{NP}$ if $X \in \cls{NP}$. Hardness proofs don't need it.`],
      },
      hints: [T`$A \le_p B$ means a fast algorithm for $B$ gives a fast algorithm for $A$. Which problem should play $B$?`],
      solution: () => T`Reduce $3$SAT to $X$. Then a polynomial-time algorithm for $X$ would solve $3$SAT, and through Cook–Levin, everything in $\cls{NP}$. Arrows point toward the harder problem.`,
      takeaway: "Reduce from the known hard problem to the new one.",
      followups: [
        {
          id: "direction-np",
          title: "The other direction",
          teaser: "What a reduction to SAT tells you.",
          level: 1,
          prompt: () => T`Someone shows $X \le_p \mathrm{SAT}$. What does that tell you about $X$?`,
          answer: {
            type: "choice",
            options: () => [T`$X \in \cls{NP}$`, T`$X$ is $\cls{NP}$-hard`, T`$X$ is $\cls{NP}$-complete`, "Nothing at all"],
            correct: () => 0,
            why: [null, "That needs a reduction in the other direction.", T`Being in $\cls{NP}$ is only half of $\cls{NP}$-completeness.`, T`It does say something. The reduction and a SAT certificate together certify membership in $X$.`],
          },
          hints: [T`Given $x$, map it to $f(x)$. What certifies that $f(x) \in \mathrm{SAT}$?`],
          solution: () => T`$X \in \cls{NP}$. To certify $x \in X$, give a satisfying assignment of the formula $f(x)$. The verifier computes $f(x)$ in polynomial time and checks the assignment. So $X$ is no harder than SAT, but it might be much easier.`,
          takeaway: T`A reduction to SAT is an upper bound, $X \in \cls{NP}$.`,
        },
        {
          id: "direction-p",
          title: "If it were easy",
          teaser: "One fast algorithm, big consequences.",
          level: 1,
          prompt: () => T`Suppose $3\mathrm{SAT} \le_p X$, and someone finds a polynomial-time algorithm for $X$. What follows?`,
          answer: {
            type: "choice",
            options: () => [T`$\cls{P} = \cls{NP}$`, T`$3$SAT is in $\cls{P}$ but other $\cls{NP}$ problems might not be`, T`$X$ is $\cls{NP}$-complete`, T`Nothing, unless $X$ is in NP`],
            correct: () => 0,
            why: [null, T`Every $\cls{NP}$ problem reduces to $3$SAT, and reductions compose.`, T`$X$ is $\cls{NP}$-hard but might not be in $\cls{NP}$.`, T`$X$ doesn't need to be in $\cls{NP}$ for this. Its algorithm still solves $3$SAT.`],
          },
          hints: [T`Reductions compose. Where does every $\cls{NP}$ problem reduce to?`],
          solution: () => T`$\cls{P} = \cls{NP}$. Every $L \in \cls{NP}$ reduces to $3$SAT by Cook–Levin, which reduces to $X$, which is in $\cls{P}$. Composing polynomial-time maps gives a polynomial-time algorithm for $L$.`,
          takeaway: "A fast algorithm for any NP-hard problem collapses NP to P.",
        },
      ],
    },

    {
      id: "binsearch",
      title: "From decision to optimization",
      level: 2,
      gen: (r) => ({ n: r.pick([60, 100, 500, 1000]) }),
      prompt: (p) => T`A box answers yes or no to "does $G$ have a clique of size at least $k$?" for any $G$ and $k$. Your graph has $${p.n}$ vertices. Using binary search on $k$, how many questions do you need in the worst case to find the size of the largest clique?`,
      answer: {
        type: "number", int: true, value: (p) => Math.ceil(Math.log2(p.n)),
        traps: [{ value: (p) => p.n, say: "That's trying every $k$ in turn. Binary search halves the range with each question." }],
      },
      hints: [
        (p) => T`The answer is somewhere between $1$ and $${p.n}$.`,
        T`Each question halves the range of possible answers. How many halvings until one value is left?`,
      ],
      solution: (p) => T`The largest clique has size between $1$ and $${p.n}$. Each question halves the range, and $2^{${Math.ceil(Math.log2(p.n))}} = ${2 ** Math.ceil(Math.log2(p.n))} \ge ${p.n}$, so $${Math.ceil(Math.log2(p.n))}$ questions suffice, and fewer can't separate all $${p.n}$ possibilities. A decision algorithm gives the optimum with only a logarithmic number of calls.`,
      takeaway: T`Binary search turns a yes or no oracle into the optimal value with about $\log_2 n$ questions.`,
      followups: [
        {
          id: "binsearch-find",
          title: "Finding the clique itself",
          teaser: "Knowing the size is not the same as having the clique.",
          level: 2,
          prompt: () => T`Now you know the largest clique has size $k^*$. How can the same box find an actual clique of that size with polynomially many questions?`,
          answer: {
            type: "choice",
            options: () => [T`Delete vertices one at a time, keeping each deletion that leaves a clique of size $k^*$`, T`Ask about every subset of $k^*$ vertices`, "It can't, finding is harder than deciding", T`Binary search on the vertex labels`],
            correct: () => 0,
            why: [null, T`There are $\binom{n}{k^*}$ subsets, which can be exponential.`, T`For $\cls{NP}$-complete problems, finding reduces to deciding.`, "The labels have nothing to do with which vertices form the clique."],
          },
          hints: [T`Try removing a vertex. If a clique of size $k^*$ survives, you didn't need it.`],
          solution: () => T`Go through the vertices once. Delete each vertex, and ask whether the graph still has a clique of size $k^*$. If yes, leave it deleted, and if no, put it back, since every remaining clique of that size uses it. After $n$ questions the graph that's left is exactly a clique of size $k^*$. This is **self-reducibility**, and the same trick finds satisfying assignments with a SAT decider.`,
          takeaway: "For NP-complete problems, a decision algorithm gives a search algorithm with about $n$ times the calls.",
        },
      ],
    },

    {
      id: "inp",
      title: "Which one is easy?",
      level: 1,
      prompt: () => T`Exactly one of these is known to be in $\cls{P}$. Which?`,
      answer: {
        type: "choice",
        options: () => [T`$2$SAT, satisfiability with $2$ literals per clause`, T`$3$SAT`, T`Is a graph $3$-colourable?`, T`Does a graph on $n$ vertices have a clique of size $n/2$?`],
        correct: () => 0,
        why: [null, T`$3$SAT is $\cls{NP}$-complete by Cook–Levin.`, T`$3$-colouring is $\cls{NP}$-complete. Only $2$-colouring is easy.`, T`With $k = n/2$ growing with $n$, this is still $\cls{NP}$-complete.`],
      },
      hints: [T`A $2$-literal clause $a \lor b$ is the same as the implications $\lnot a \Rightarrow b$ and $\lnot b \Rightarrow a$.`],
      solution: () => T`$2$SAT is in $\cls{P}$, in fact solvable in linear time. Each clause $a \lor b$ becomes two implications, and the formula is unsatisfiable exactly when some $x$ and $\lnot x$ imply each other, which strongly connected components detect. Going from $2$ to $3$ literals per clause jumps to $\cls{NP}$-complete.`,
      takeaway: "2SAT and 2-colouring are easy. 3SAT and 3-colouring are NP-complete.",
      followups: [
        {
          id: "inp-fixed",
          title: "A fixed clique size",
          teaser: T`What if $k$ doesn't grow with $n$?`,
          level: 1,
          prompt: () => T`Is "does $G$ have a clique of size $5$?" in $\cls{P}$?`,
          answer: {
            type: "choice",
            options: () => [T`Yes, check all $\binom{n}{5} \le n^5$ sets of $5$ vertices`, T`No, Clique is $\cls{NP}$-complete`, T`Only if $\cls{P} = \cls{NP}$`, "Only for planar graphs"],
            correct: () => 0,
            why: [null, T`Clique is $\cls{NP}$-complete when $k$ is part of the input. Here $k = 5$ is a constant.`, T`Brute force already runs in polynomial time.`, T`Brute force works for every graph.`],
          },
          hints: [T`How many sets of $5$ vertices are there?`],
          solution: () => T`Yes. There are $\binom{n}{5} \le n^5$ sets of five vertices, and each takes constant time to check, so the brute force is polynomial. The hardness of Clique comes from $k$ growing with the input. (Whether it can be done in $f(k)\,n^{O(1)}$ time is a different question, and the answer is believed to be no.)`,
          takeaway: T`Clique for a constant $k$ is polynomial. The hard version has $k$ as part of the input.`,
        },
      ],
    },

    {
      id: "subsetsum",
      title: "A polynomial-looking algorithm",
      level: 2,
      prompt: () => T`Subset Sum asks whether some of $n$ given numbers add up exactly to a target $W$. Dynamic programming solves it in $O(nW)$ time, yet Subset Sum is $\cls{NP}$-complete. Why is there no contradiction?`,
      answer: {
        type: "choice",
        options: () => [T`The input takes about $n\log_2 W$ bits, and $W$ is exponential in $\log_2 W$`, T`The dynamic program is wrong on some inputs`, T`$O(nW)$ hides an exponential constant`, T`$\cls{NP}$-completeness only rules out algorithms faster than $O(nW)$`],
        correct: () => 0,
        why: [null, "The dynamic program is correct.", "The constant is small. The issue is how $W$ compares with the input length.", "NP-completeness is about polynomial time in the length of the input."],
      },
      hints: [T`How many bits does it take to write down the number $W = 10^{18}$?`],
      solution: () => T`Running times are measured in the length of the input, and numbers are written in binary. A target like $W = 10^{18}$ takes only $60$ bits, but the table has $10^{18}$ columns. So $O(nW)$ is exponential in the input length. Such algorithms are called **pseudo-polynomial**, and they are fast exactly when the numbers are small.`,
      takeaway: "Polynomial in the value of a number is exponential in its number of digits.",
      followups: [
        {
          id: "subsetsum-unary",
          title: "Numbers in unary",
          teaser: "Change the encoding, change the answer.",
          level: 2,
          prompt: () => T`Suppose the numbers were written in unary, so $W$ is a string of $W$ ones. Then the $O(nW)$ algorithm runs in time`,
          answer: {
            type: "choice",
            options: () => ["polynomial in the input length", "exponential in the input length", "logarithmic in the input length", T`it depends on $n$`],
            correct: () => 0,
            why: [null, T`The input now has length at least $W$.`, "It still has to read the input.", T`In unary both $n$ and $W$ are at most the input length.`],
          },
          hints: [T`How long is the input now?`],
          solution: () => T`Polynomial. In unary the input has length at least $W$ (and at least $n$), so $nW$ is at most the square of the input length. That's why Subset Sum is only **weakly** $\cls{NP}$-hard. Problems like $3$-Partition and Bin Packing stay hard even in unary, which is called **strong** $\cls{NP}$-hardness.`,
          takeaway: "Weakly NP-hard problems become easy when the numbers are small.",
        },
      ],
    },

    {
      id: "conp",
      title: "Certificates of unsatisfiability",
      level: 2,
      prompt: () => T`UNSAT, the set of unsatisfiable formulas, is in $\cls{coNP}$. Suppose someone proved that every unsatisfiable formula has a polynomial-size certificate that can be checked in polynomial time. What would follow?`,
      answer: {
        type: "choice",
        options: () => [T`$\cls{NP} = \cls{coNP}$`, T`$\cls{P} = \cls{NP}$`, T`$\cls{P} \ne \cls{NP}$`, "Nothing much, UNSAT is just one problem"],
        correct: () => 0,
        why: [null, "Short certificates don't make them easy to find. This gives NP = coNP, which is weaker than P = NP.", "It wouldn't separate anything. It would collapse two classes.", "UNSAT is coNP-complete, so it speaks for every coNP problem."],
      },
      hints: [T`UNSAT is $\cls{coNP}$-complete, so every problem in $\cls{coNP}$ reduces to it.`],
      solution: () => T`UNSAT is $\cls{coNP}$-complete, so short certificates for it give short certificates for every $\cls{coNP}$ problem, putting $\cls{coNP} \subseteq \cls{NP}$, and by taking complements $\cls{NP} = \cls{coNP}$. Most people believe this is false, which is the same as believing that some unsatisfiable formulas have no short proofs in any proof system.`,
      takeaway: "Short proofs of unsatisfiability for every formula would mean NP = coNP.",
      followups: [
        {
          id: "conp-both",
          title: "Certificates both ways",
          teaser: "A problem in NP and in coNP.",
          level: 2,
          prompt: () => T`Which problem has short certificates for both yes and no answers, so it lies in $\cls{NP} \cap \cls{coNP}$, but is not known to be in $\cls{P}$?`,
          answer: {
            type: "choice",
            options: () => [T`Does $N$ have a prime factor less than $k$?`, T`Is $N$ prime?`, T`Is a formula satisfiable?`, T`Is a graph $3$-colourable?`],
            correct: () => 0,
            why: [null, T`Primality is in $\cls{NP} \cap \cls{coNP}$, but it is also in $\cls{P}$ by the algorithm of Agrawal, Kayal and Saxena.`, T`SAT is $\cls{NP}$-complete, and a no certificate would give $\cls{NP} = \cls{coNP}$.`, T`$3$-colouring is $\cls{NP}$-complete.`],
          },
          hints: [T`For a yes answer, give the factor. For a no answer, what lists every prime factor of $N$ at once?`],
          solution: () => T`The factoring question. For yes, the certificate is a prime factor below $k$. For no, it is the full prime factorization of $N$, with each prime certified prime (primality is in $\cls{P}$), and every factor at least $k$. Because it is in $\cls{NP} \cap \cls{coNP}$, factoring is unlikely to be $\cls{NP}$-complete, but no polynomial-time algorithm is known.`,
          takeaway: T`Problems in $\cls{NP} \cap \cls{coNP}$ are unlikely to be $\cls{NP}$-complete. Factoring is the famous example.`,
        },
      ],
    },
    {
      id: "branching",
      title: "Branching on a vertex",
      level: 2,
      prompt: () => T`A branching algorithm for maximum independent set picks a vertex $v$ of degree at least $3$ and recurses on both cases, $v$ left out of the set or $v$ put in it. When every vertex has degree at most $2$, the graph is a union of paths and cycles, solved directly in polynomial time. The running time is $O(c^n)$ on $n$ vertices. What is the smallest such $c$ this analysis gives, to two decimal places?`,
      answer: {
        type: "number", tol: 0.005,
        value: () => { let lo = 1, hi = 2; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (m ** 4 - m ** 3 - 1 > 0) hi = m; else lo = m; } return lo; },
        traps: [
          { value: () => 2, say: "That's brute force over all subsets." },
          { value: () => (1 + Math.sqrt(5)) / 2, say: T`That's the root for $T(n - 1) + T(n - 2)$, branching on a vertex of degree $1$.` },
        ],
      },
      hints: [
        T`Leaving $v$ out removes one vertex. Putting $v$ in means none of its neighbours can join, so they go too. How many vertices does that remove at least?`,
        T`So $T(n) \le T(n - 1) + T(n - 4)$. Plug in $T(n) = c^n$, which gives $c^4 = c^3 + 1$.`,
        T`$c$ is between $1.3$ and $1.4$. At $1.38$, $c^4 \approx 3.63$ and $c^3 + 1 \approx 3.63$.`,
      ],
      solution: () => T`$c \approx 1.380$, so the algorithm runs in $O(1.381^n)$ time instead of $2^n$. Careful case analysis, called measure and conquer, gets maximum independent set down to about $1.2^n$. For years the exponential time hypothesis (ETH), that 3SAT needs $2^{\Omega(n)}$ time, was the reason to think only the base could improve, since by sparsification it would apply to independent set too. OpenAI announced a refutation of ETH in October 2026, still being checked, and even if it holds it doesn't directly give faster algorithms for independent set.`,
      takeaway: T`A branching recurrence $T(n) = \sum_iT(n - a_i)$ runs in $c^n$, where $c$ is the largest root of $1 = \sum_ix^{-a_i}$.`,
    },
    {
      id: "schoning",
      title: "Schöning's random walk for 3SAT",
      level: 3,
      gen: (r) => ({ n: r.pick([20, 30, 40]) }),
      prompt: (p) => T`Schöning's algorithm for 3SAT starts from a uniformly random assignment to $n$ variables and then runs a short random walk. Fix a satisfying assignment, and suppose the walk reaches it with probability $2^{-j}$ when the starting assignment differs from it in $j$ variables. For $n = ${p.n}$, what is the overall success probability of one try?`,
      answer: {
        type: "number", approx: true,
        value: (p) => 0.75 ** p.n,
        traps: [{ value: (p) => 2 ** (-p.n / 2), say: T`That's $2^{-\E[j]}$. The average of $2^{-j}$ is pulled up by the lucky starts close to the solution, so by Jensen it is larger.` }],
      },
      hints: [
        T`$j$ counts the variables where a uniform assignment disagrees with the fixed one, so $j$ is a sum of $n$ independent fair bits.`,
        T`For a sum of independent bits $b_i$, $\E[t^{j}] = \prod_i\E[t^{b_i}] = \big(\tfrac{1 + t}{2}\big)^n$. Take $t = \tfrac12$.`,
      ],
      solution: (p) => T`$\E[2^{-j}] = \big(\tfrac{1 + 1/2}{2}\big)^{${p.n}} = (3/4)^{${p.n}} \approx ${(0.75 ** p.n).toPrecision(3)}$. Repeating about $(4/3)^n$ times finds a solution with constant probability, so the algorithm runs in $O(1.334^n)$ time up to polynomial factors, against $2^n$ for brute force. Generating functions like $\E[t^j]$ are the clean way to average an exponential.`,
      takeaway: T`Averaging $2^{-j}$ over a binomial $j$ gives $(3/4)^n$, so Schöning's algorithm runs in about $(4/3)^n$.`,
      check: (p) => { let s = 0, c = 1; for (let j = 0; j <= p.n; j++) { s += c * 2 ** -p.n * 2 ** -j; c = (c * (p.n - j)) / (j + 1); } return { value: s, tol: 1e-9 }; },
    },
  ],
};
