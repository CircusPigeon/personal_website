import { fmt } from "../format.js?v=b7d6d1450694";
import { controls, stats, div } from "../widgets.js?v=b7d6d1450694";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

// Feasible polygon of { x >= 0, y >= 0, a_i . (x, y) <= b_i } inside a big box (Sutherland–Hodgman).
function polygon(cons, box = 12) {
  let poly = [[0, 0], [box, 0], [box, box], [0, box]];
  for (const { a, b } of cons) {
    const inside = (p) => a[0] * p[0] + a[1] * p[1] <= b + 1e-9;
    const cross = (p, q) => {
      const fp = a[0] * p[0] + a[1] * p[1] - b, fq = a[0] * q[0] + a[1] * q[1] - b;
      const t = fp / (fp - fq);
      return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
    };
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      if (inside(p)) { out.push(p); if (!inside(q)) out.push(cross(p, q)); }
      else if (inside(q)) out.push(cross(p, q));
    }
    poly = out;
  }
  return poly;
}

// Optimal vertex of max c.x and a dual certificate from the (two) tight constraints.
function solveLP(cons, c) {
  const poly = polygon(cons);
  let best = poly[0];
  for (const v of poly) if (c[0] * v[0] + c[1] * v[1] > c[0] * best[0] + c[1] * best[1] + 1e-12) best = v;
  const all = [...cons, { a: [-1, 0], b: 0, name: "x ≥ 0" }, { a: [0, -1], b: 0, name: "y ≥ 0" }];
  const tight = all.filter(({ a, b }) => Math.abs(a[0] * best[0] + a[1] * best[1] - b) < 1e-7);
  let dual = null;
  for (let i = 0; i < tight.length && !dual; i++) {
    for (let j = i + 1; j < tight.length && !dual; j++) {
      const A = tight[i].a, B = tight[j].a, det = A[0] * B[1] - A[1] * B[0];
      if (Math.abs(det) < 1e-12) continue;
      const y1 = (c[0] * B[1] - c[1] * B[0]) / det, y2 = (A[0] * c[1] - A[1] * c[0]) / det;
      if (y1 >= -1e-9 && y2 >= -1e-9) dual = [[tight[i], y1], [tight[j], y2]];
    }
  }
  return { poly, best, value: c[0] * best[0] + c[1] * best[1], dual };
}

const SMALL = [
  { a: [1, 2], b: 6, name: "x + 2y ≤ 6" },
  { a: [1, 1], b: 4, name: "x + y ≤ 4" },
  { a: [1, 0], b: 3, name: "x ≤ 3" },
];

// Draw an LP picture; returns nothing.
function drawLP(host, cons, c, size = 320) {
  const { poly, best, value } = solveLP(cons, c);
  const M = 7, k = (size - 40) / M, ox = 28, oy = size - 24;
  const P = ([x, y]) => [ox + k * x, oy - k * y];
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
  svg.setAttribute("class", "pic");
  svg.style.maxWidth = `${size + 40}px`;
  svg.style.margin = "0 auto";
  let h = "";
  for (let g = 0; g <= M; g++) {
    const [x0, y0] = P([g, 0]), [x1, y1] = P([g, M]), [x2, y2] = P([0, g]), [x3, y3] = P([M, g]);
    h += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="var(--chart-grid)"/><line x1="${x2}" y1="${y2}" x2="${x3}" y2="${y3}" stroke="var(--chart-grid)"/>`;
    h += `<text x="${x0}" y="${oy + 16}" text-anchor="middle" class="muted-text" style="font-size:10px">${g}</text><text x="${ox - 8}" y="${y2 + 4}" text-anchor="end" class="muted-text" style="font-size:10px">${g}</text>`;
  }
  h += `<polygon points="${poly.map((p) => P(p).join(",")).join(" ")}" fill="color-mix(in srgb, var(--s1) 18%, transparent)" stroke="var(--s1)" stroke-width="2"/>`;
  // constraint lines
  cons.forEach(({ a, b }) => {
    const pts = [];
    if (Math.abs(a[1]) > 1e-12) { pts.push([0, b / a[1]], [M, (b - a[0] * M) / a[1]]); } else pts.push([b / a[0], 0], [b / a[0], M]);
    const [p1, p2] = pts.map(P);
    h += `<line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" stroke="var(--ink-3)" stroke-dasharray="4 4" stroke-width="1.2"/>`;
  });
  // objective level line through the optimum, and the direction c
  const len = Math.hypot(c[0], c[1]), d = [-c[1] / len, c[0] / len];
  const l1 = P([best[0] - 9 * d[0], best[1] - 9 * d[1]]), l2 = P([best[0] + 9 * d[0], best[1] + 9 * d[1]]);
  h += `<line x1="${l1[0]}" y1="${l1[1]}" x2="${l2[0]}" y2="${l2[1]}" stroke="var(--s2)" stroke-width="2"/>`;
  const [bx, by] = P(best), tip = P([best[0] + (0.9 * c[0]) / len, best[1] + (0.9 * c[1]) / len]);
  h += `<line x1="${bx}" y1="${by}" x2="${tip[0]}" y2="${tip[1]}" stroke="var(--s2)" stroke-width="2.5"/><circle cx="${tip[0]}" cy="${tip[1]}" r="3.5" fill="var(--s2)"/>`;
  h += `<circle cx="${bx}" cy="${by}" r="6" fill="var(--s2)" stroke="var(--card)" stroke-width="2"/>`;
  h += `<text x="${bx + 9}" y="${by - 9}" class="ink" style="font-weight:600">optimum ${fmt(value, 4)}</text>`;
  svg.innerHTML = h;
  host.appendChild(svg);
}

export default {
  id: "lp",
  name: "Linear programming & duality",
  short: "LP & duality",
  area: "opt",
  blurb: "Every LP comes with a dual that certifies its optimum. Duality, complementary slackness, integrality gaps and rounding.",
  seeAlso: ["convex", "mwu", "norms"],
  learn: {
    intro: T`A linear program maximizes a linear function over a polyhedron, the region cut out by finitely many linear inequalities. Its optimum is attained at a vertex, and it always comes with a certificate, the **dual LP**. Every feasible dual solution gives an upper bound on the primal, and strong duality says the best such bound equals the optimum. So an LP optimum can always be proved in a few lines. This solution achieves $v$, and this nonnegative combination of the constraints shows nothing beats $v$.

    In algorithms, LPs mostly appear as **relaxations**. Write an integer program for a hard problem, drop the integrality constraints, solve the LP, and round. The **integrality gap**, how far the LP optimum can be from the integer optimum, limits what any rounding of that LP can achieve. For vertex cover on a triangle, the LP puts $\frac12$ on each vertex for a value of $\frac32$, while every actual cover needs $2$ vertices. Duality also gives primal–dual algorithms, max-flow min-cut, the minimax theorem and much more.`,
    facts: [
      { name: "Primal and dual", tex: T`$$\max\ c^\top x \ \text{ s.t. } Ax \le b,\ x \ge 0 \qquad\longleftrightarrow\qquad \min\ b^\top y\ \text{ s.t. } A^\top y \ge c,\ y \ge 0$$`, when: "There is one dual variable per primal constraint, and one dual constraint per primal variable." },
      { name: "Weak and strong duality", tex: T`$$c^\top x \le (A^\top y)^\top x = y^\top Ax \le y^\top b, \qquad \max = \min \text{ when both are feasible}$$`, when: "Weak duality is this one line. Strong duality takes Farkas' lemma, which is a separating hyperplane argument." },
      { name: "Complementary slackness", tex: T`$$x_j > 0 \Rightarrow (A^\top y)_j = c_j, \qquad y_i > 0 \Rightarrow (Ax)_i = b_i$$`, when: "At an optimum, a constraint with slack gets dual value 0, and a variable in use has a tight dual constraint." },
      { name: "Integrality gap", tex: T`$$\text{gap} = \sup_{\text{instances}}\frac{\text{integer optimum}}{\text{LP optimum}} \quad(\text{for minimization})$$`, when: T`It is $2$ for the vertex cover LP and $\Theta(\log n)$ for the set cover LP. No rounding of an LP can beat its gap.` },
      { name: "Integral polytopes", tex: T`$$A \text{ totally unimodular},\ b \text{ integral} \implies \text{every vertex of } \{x : Ax \le b\} \text{ is integral}$$`, when: T`A matrix is totally unimodular when every square submatrix has determinant $0$, $1$ or $-1$. Incidence matrices of bipartite graphs and of directed graphs are totally unimodular, so max flow, bipartite matching and shortest paths are LPs with integral optima.` },
    ],
    sections: [
      {
        title: "Worked example, a certificate in one line",
        body: T`Maximize $3x + 2y$ subject to $x + 2y \le 6$, $x + y \le 4$, $x \le 3$ and $x, y \ge 0$.
        <ul>
          <li><b>The vertices.</b> The feasible region has corners $(0,0)$, $(3,0)$, $(3,1)$, $(2,2)$ and $(0,3)$, where the objective is $0, 9, 11, 10, 6$. So the optimum is $11$ at $(3, 1)$.</li>
          <li><b>The certificate.</b> For any feasible point, $3x + 2y = 2(x + y) + 1\cdot x \le 2 \cdot 4 + 1 \cdot 3 = 11$. The multipliers $(0, 2, 1)$ on the three constraints are a dual solution with value $11$.</li>
          <li><b>Complementary slackness.</b> The first constraint is slack at $(3, 1)$, since $3 + 2 = 5 < 6$, and its multiplier is $0$. Both variables are positive, and both dual constraints are tight.</li>
        </ul>
        Anyone can check both halves without knowing how the LP was solved, which is what makes duality so useful.`,
      },
      {
        title: "Reading off a dual certificate",
        body: T`At an optimal vertex some constraints are tight. The objective vector $c$ must be a nonnegative combination of their normals, $c = \sum_i y_ia_i$, since otherwise you could slide along the boundary and improve. Those coefficients are the dual solution, and $\sum_i y_ib_i$ equals the optimum. Geometrically, $c$ lies in the cone spanned by the normals of the constraints that meet at the optimal vertex.

        The $y_i$ are also **shadow prices**. Increasing $b_i$ a little raises the optimum by $y_i$ per unit, as long as the same vertex stays optimal.`,
      },
      {
        title: "How to write a dual without memorizing rules",
        body: T`Take a maximization with constraints $a_i^\top x \le b_i$ and $x \ge 0$. Any nonnegative combination of the constraints is a valid inequality, so for multipliers $y \ge 0$,
        $$\sum_iy_i(a_i^\top x) \le \sum_iy_ib_i.$$
        If the combination dominates the objective coordinate by coordinate, meaning $\sum_iy_ia_{ij} \ge c_j$ for every $j$, then $c^\top x \le y^\top Ax \le y^\top b$ for every feasible $x$. The dual asks for the best such bound, which is to minimize $b^\top y$ subject to $A^\top y \ge c$ and $y \ge 0$. That's weak duality, derived from nothing.

        The same reasoning handles the variants. An equality constraint can be multiplied by a number of either sign, so its $y_i$ is free. A free variable $x_j$ has no sign to exploit, so its dual constraint becomes an equality. And reading $c^\top x \le y^\top Ax \le y^\top b$ at an optimum, where both are equalities, gives complementary slackness. A positive $y_i$ forces constraint $i$ to be tight, and a positive $x_j$ forces dual constraint $j$ to be tight.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Signs in the dual.</b> A maximization with $\le$ constraints and $x \ge 0$ has a minimization dual with $\ge$ constraints and $y \ge 0$. Other forms change the signs, so convert to this form first.</li>
          <li><b>Degenerate vertices.</b> When more constraints are tight than there are variables, the dual solution may not be unique, and shadow prices are only one-sided.</li>
          <li><b>The LP optimum is a bound, not an answer.</b> For a relaxation, rounding loses something, and the integrality gap says how much you must lose in the worst case.</li>
          <li><b>Integer programs are not LPs.</b> Adding integrality makes the problem $\cls{NP}$-hard in general, unless the polytope happens to be integral.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "A two-variable LP",
      caption: T`Maximize $c^\top x$ subject to $x + 2y \le b_1$, $x + y \le b_2$, $x \le b_3$ and $x, y \ge 0$. The orange line is the level set of $c$ through the optimal vertex. Below the picture are the tight constraints and the dual multipliers that certify optimality, with $c = \sum y_i a_i$ and value $\sum y_ib_i$.`,
      mount(el) {
        let th = 34, b1 = 6, b2 = 4, b3 = 3;
        controls(el, [
          { id: "th", type: "range", label: "direction of c", min: 0, max: 90, step: 1, value: th, fmt: (v) => `${v}°` },
          { id: "b1", type: "range", label: "b₁", min: 2, max: 12, step: 0.5, value: b1, fmt: (v) => v.toFixed(1) },
          { id: "b2", type: "range", label: "b₂", min: 1, max: 7, step: 0.5, value: b2, fmt: (v) => v.toFixed(1) },
          { id: "b3", type: "range", label: "b₃", min: 0.5, max: 6, step: 0.5, value: b3, fmt: (v) => v.toFixed(1) },
        ], (v) => { th = v.th; b1 = v.b1; b2 = v.b2; b3 = v.b3; draw(); });
        const box = div(el, "");
        const st = stats(el, [{ id: "opt", label: "Optimum" }, { id: "x", label: "Optimal vertex" }, { id: "dual", label: "Dual certificate" }]);
        function draw() {
          const t = (th * Math.PI) / 180, c = [+Math.cos(t).toFixed(4), +Math.sin(t).toFixed(4)];
          const cons = [{ a: [1, 2], b: b1, name: "x + 2y ≤ b₁" }, { a: [1, 1], b: b2, name: "x + y ≤ b₂" }, { a: [1, 0], b: b3, name: "x ≤ b₃" }];
          box.innerHTML = "";
          drawLP(box, cons, c);
          const s = solveLP(cons, c);
          st.update({
            opt: fmt(s.value, 4),
            x: `(${fmt(s.best[0], 3)}, ${fmt(s.best[1], 3)})`,
            dual: s.dual ? s.dual.filter(([, y]) => y > 1e-9).map(([con, y]) => `${fmt(y, 3)} × [${con.name}]`).join(" + ") || "0" : "degenerate vertex",
          });
        }
        draw();
      },
    },
    thumbs: [
      T`To prove an LP optimum, give a primal solution and a dual solution with the same value. Checking both is mechanical.`,
      T`Dual variables are prices on constraints, how much the optimum would improve per unit of extra room.`,
      T`An LP relaxation's integrality gap is a hard ceiling for rounding that LP. To beat it you need a stronger relaxation, with extra constraints, lift-and-project or a semidefinite program.`,
      T`Look for total unimodularity, as in bipartite incidence matrices, network matrices and interval matrices. Then the LP already solves the integer program.`,
    ],
    uses: [
      T`<b>Approximation algorithms.</b> LP rounding gives $2$ for vertex cover and $\ln n$ for set cover, and primal–dual methods and iterative rounding handle network design.`,
      T`<b>Combinatorial min-max theorems.</b> Max-flow min-cut, König's theorem and Menger's theorem are all LP duality on integral polytopes.`,
      T`<b>Game theory.</b> Von Neumann's minimax theorem is LP duality, and multiplicative weights solves it approximately.`,
      T`<b>Complexity.</b> LP is in $\cls{P}$, by the ellipsoid and interior point methods, and extended formulation lower bounds show some polytopes need exponentially many inequalities.`,
    ],
    refs: [
      { title: "Understanding and Using Linear Programming", by: "Jiří Matoušek and Bernd Gärtner", year: 2007, note: T`A short, friendly book on modelling, duality and the simplex method, with applications in combinatorics.` },
      { title: "The Design of Approximation Algorithms", by: "David Williamson and David Shmoys", year: 2011, url: "https://www.designofapproxalgs.com/", note: T`Chapter 1 introduces LP relaxations and rounding through set cover, and later chapters use duality throughout.` },
      { title: "Theory of Linear and Integer Programming", by: "Alexander Schrijver", year: 1998, note: T`The reference for polyhedra, duality and total unimodularity.` },
    ],
  },

  problems: [
    {
      id: "small-lp",
      title: "Solve a small LP",
      level: 1,
      prompt: () => T`Maximize $3x + 2y$ subject to $x + 2y \le 6$, $x + y \le 4$, $x \le 3$ and $x, y \ge 0$.`,
      answer: { type: "number", value: () => 11, traps: [{ value: () => 10, say: "That's the value at (2, 2). Check the corner (3, 1)." }] },
      hints: [T`The optimum is at a vertex. List the corners of the feasible region and evaluate the objective at each.`],
      solution: () => T`The corners are $(0,0)$, $(3,0)$, $(3,1)$, $(2,2)$ and $(0,3)$, with objective values $0, 9, 11, 10, 6$. So the optimum is $11$ at $(3,1)$, where $x + y \le 4$ and $x \le 3$ are tight.

      To certify that nothing does better, note $3x + 2y = 2(x + y) + 1\cdot x \le 2\cdot 4 + 1\cdot 3 = 11$ for every feasible point. The multipliers $(0, 2, 1)$ are an optimal dual solution.`,
      visual: (el) => drawLP(el, SMALL, [3, 2]),
      takeaway: "An LP optimum comes with a short proof, a nonnegative combination of the constraints.",
      followups: [
        {
          id: "small-dual",
          title: "The dual multiplier",
          teaser: "Read off the dual solution.",
          level: 1,
          prompt: () => T`Find nonnegative multipliers $y_1, y_2, y_3$ for the three constraints with $y_1(x + 2y) + y_2(x + y) + y_3x \ge 3x + 2y$ coefficient by coefficient, and total $6y_1 + 4y_2 + 3y_3 = 11$. What is $y_2$?`,
          answer: { type: "number", value: () => 2 },
          hints: [T`By complementary slackness, $x + 2y \le 6$ is slack at $(3,1)$, since there it equals $5$, so $y_1 = 0$.`, T`Then match coefficients, $y_2 + y_3 = 3$ for $x$ and $y_2 = 2$ for $y$.`],
          solution: () => T`$y_1 = 0$ because its constraint is slack at the optimum. Matching the coefficients of $y$ gives $2y_1 + y_2 = 2$, so $y_2 = 2$, and matching those of $x$ gives $y_1 + y_2 + y_3 = 3$, so $y_3 = 1$. The dual value is $4\cdot 2 + 3\cdot 1 = 11$, equal to the primal, as strong duality promises.`,
          takeaway: "Complementary slackness pins down which dual variables can be nonzero.",
        },
        {
          id: "small-shadow",
          title: "Shadow prices",
          teaser: "What is a unit of extra capacity worth?",
          level: 2,
          prompt: () => T`Relax the second constraint from $x + y \le 4$ to $x + y \le 4.5$. What is the new optimum?`,
          answer: { type: "number", value: () => 12, traps: [{ value: () => 11.5, say: T`The extra half unit is worth $y_2 = 2$ per unit.` }] },
          hints: [T`If the same constraints stay tight, the optimum changes by $y_2\cdot\Delta b_2$.`],
          solution: () => T`$11 + y_2\cdot 0.5 = 12$, at the vertex $(3, 1.5)$. There $x + 2y = 6$ has just become tight too, so relaxing further would help less. Dual variables are exactly these marginal values, the price you'd pay for one more unit of a scarce resource.`,
          visual: (el) => drawLP(el, [SMALL[0], { a: [1, 1], b: 4.5, name: "x + y ≤ 4.5" }, SMALL[2]], [3, 2]),
          takeaway: T`Locally, the optimum changes by $y_i$ per unit change in $b_i$.`,
        },
      ],
    },

    {
      id: "vertex-cover",
      title: "Vertex cover's LP relaxation",
      level: 2,
      gen: (r) => ({ n: r.pick([3, 5, 10]) }),
      prompt: (p) => T`The LP relaxation of vertex cover minimizes $\sum_v x_v$ subject to $x_u + x_v \ge 1$ for every edge and $0 \le x_v \le 1$. What is its optimum on the complete graph $K_{${p.n}}$?`,
      answer: { type: "number", value: (p) => p.n / 2, traps: [{ value: (p) => p.n - 1, say: "That's the integer optimum. The LP can use fractions." }] },
      hints: [T`Try $x_v = \tfrac12$ for every vertex.`, T`For the lower bound, add up all the edge constraints. How many times does each $x_v$ appear?`],
      solution: (p) => T`Setting every $x_v = \tfrac12$ is feasible with value $${p.n}/2$. It's optimal, since adding $x_u + x_v \ge 1$ over all $\binom{${p.n}}{2}$ edges counts each $x_v$ exactly $${p.n - 1}$ times, so $${p.n - 1}\sum_v x_v \ge \binom{${p.n}}{2}$, which means $\sum_v x_v \ge ${p.n}/2$. That sum is the dual solution, $\tfrac1{n-1}$ on every edge. The best integer cover needs $${p.n - 1}$ vertices.`,
      takeaway: T`On $K_n$ the LP optimum is $n/2$ but the integer optimum is $n - 1$.`,
      followups: [
        {
          id: "vc-gap",
          title: "The integrality gap",
          teaser: "How bad can the LP be?",
          level: 2,
          prompt: (p) => T`What is the ratio of the integer optimum to the LP optimum on $K_{${p.n}}$?`,
          answer: { type: "number", value: (p) => (p.n - 1) / (p.n / 2) },
          hints: [(p) => T`Divide $${p.n - 1}$ by $${p.n}/2$.`],
          solution: (p) => T`$\frac{${p.n - 1}}{${p.n}/2} = ${fmt((p.n - 1) / (p.n / 2), 4)}$, which tends to $2$ as $n$ grows. And $2$ is also achievable. Every vertex of this LP has all $x_v \in \{0, \tfrac12, 1\}$, and rounding up every $x_v \ge \tfrac12$ gives a cover of cost at most $2\cdot\text{LP}$. So the integrality gap of this LP is exactly $2$. No rounding of it can beat a $2$-approximation, and under the Unique Games Conjecture no polynomial-time algorithm can.`,
          takeaway: "The vertex cover LP has integrality gap 2, matched by threshold rounding.",
        },
      ],
    },

    {
      id: "maxflow",
      title: "Max flow by min cut",
      level: 1,
      prompt: () => T`A network has edges $s\to a$ with capacity $3$, $s \to b$ with $2$, $a \to b$ with $1$, $a \to t$ with $2$ and $b \to t$ with $3$. What is the maximum flow from $s$ to $t$?`,
      figure: (el) => {
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", "0 0 360 170");
        svg.setAttribute("class", "pic");
        svg.style.maxWidth = "380px";
        const pos = { s: [40, 85], a: [180, 30], b: [180, 140], t: [320, 85] };
        const edges = [["s", "a", 3], ["s", "b", 2], ["a", "b", 1], ["a", "t", 2], ["b", "t", 3]];
        let h = '<defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="var(--ink-3)"/></marker></defs>';
        for (const [u, v, c] of edges) {
          const [x1, y1] = pos[u], [x2, y2] = pos[v];
          const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy);
          const ax = x1 + (dx * 16) / L, ay = y1 + (dy * 16) / L, bx = x2 - (dx * 18) / L, by = y2 - (dy * 18) / L;
          h += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" class="edge" marker-end="url(#arr)"/>`;
          h += `<text x="${(x1 + x2) / 2 + (u === "a" && v === "b" ? 10 : 0)}" y="${(y1 + y2) / 2 - 6}" text-anchor="middle" class="ink" style="font-weight:700">${c}</text>`;
        }
        for (const [k, [x, y]] of Object.entries(pos)) h += `<circle cx="${x}" cy="${y}" r="15" class="node"/><text x="${x}" y="${y + 4}" text-anchor="middle" class="ink">${k}</text>`;
        svg.innerHTML = h;
        el.appendChild(svg);
      },
      answer: { type: "number", value: () => 5 },
      hints: [T`Find a cut, a set $S$ containing $s$ but not $t$, that minimizes the total capacity of edges leaving $S$.`],
      solution: () => T`The cuts are $\{s\}$ with capacity $3 + 2 = 5$, $\{s, a\}$ with $1 + 2 + 2 = 5$, $\{s, b\}$ with $3 + 3 = 6$ and $\{s, a, b\}$ with $2 + 3 = 5$. So the maximum flow is at most $5$, and $5$ is achievable. Send $3$ to $a$, which passes $2$ to $t$ and $1$ to $b$, and send $2$ to $b$, which forwards $3$ to $t$. Max-flow min-cut is LP duality, since the dual of the flow LP is a fractional cut, and its optimum is attained by an integral cut.`,
      takeaway: "A flow and a cut of equal value certify each other.",
      followups: [
        {
          id: "flow-integral",
          title: "Why the LP is integral",
          teaser: "Why does the flow LP have an integral optimum?",
          level: 2,
          prompt: () => T`With integer capacities, the max-flow LP always has an integral optimal flow. Why?`,
          answer: { type: "choice", options: () => ["Its constraint matrix, a directed incidence matrix, is totally unimodular", "The objective has integer coefficients", "Every flow is integral", "It doesn't, integrality needs a separate rounding step"], correct: () => 0, why: [null, T`Integer objectives don't force integral optima in general. Vertex cover has integer costs.`, "Fractional flows exist. The claim is about some optimal flow.", "No rounding is needed, because the vertices themselves are integral."] },
          hints: [T`Where are LP optima attained, and what does Cramer's rule say about those points?`],
          solution: () => T`The flow constraints form the incidence matrix of a directed graph, which is totally unimodular, meaning every square submatrix has determinant $0$ or $\pm1$. With integral capacities, Cramer's rule makes every vertex of the polytope integral, and an LP optimum is attained at a vertex. The same argument gives integral bipartite matchings, which is König's theorem, and shortest paths.`,
          takeaway: "With a totally unimodular matrix, the LP relaxation is exact.",
        },
      ],
    },

    {
      id: "comp-slack",
      title: "Which dual constraints are tight?",
      level: 2,
      prompt: () => T`An LP $\max\{c^\top x : Ax \le b, x \ge 0\}$ with three variables has an optimal solution with $x_1 = 0$, $x_2 = 4$ and $x_3 = 1$. For any optimal dual solution $y$, which dual constraints $(A^\top y)_j \ge c_j$ must hold with equality?`,
      answer: { type: "choice", options: () => [T`Those for $j = 2$ and $j = 3$`, T`Only the one for $j = 1$`, "All three", "None in particular"], correct: () => 0, why: [null, T`It's the other way round. A variable at zero may have a slack dual constraint.`, T`$x_1 = 0$ allows $(A^\top y)_1 > c_1$.`, "Complementary slackness forces some of them."] },
      hints: [T`Complementary slackness says $x_j\big((A^\top y)_j - c_j\big) = 0$ for every $j$.`],
      solution: () => T`The weak duality chain $c^\top x \le y^\top Ax \le y^\top b$ is tight at optimality, which forces $\sum_j x_j\big((A^\top y)_j - c_j\big) = 0$. Each term is nonnegative, so every term is $0$, and whenever $x_j > 0$ the $j$-th dual constraint is tight. Here that's $j = 2$ and $j = 3$. In the same way, any primal constraint with slack gets $y_i = 0$. These conditions are how primal–dual algorithms decide what to adjust.`,
      takeaway: "A positive primal variable means a tight dual constraint, and a slack primal constraint means a zero dual variable.",
    },

    {
      id: "game",
      title: "A zero-sum game as an LP",
      level: 2,
      prompt: () => T`In a zero-sum game, Row picks a row and Column a column of $\begin{pmatrix} 3 & -1 \\ -2 & 1\end{pmatrix}$, and Row receives the entry. What is the value of the game, Row's guaranteed expected payoff under optimal play?`,
      answer: { type: "number", value: () => 1 / 7, traps: [{ value: () => 0.25, say: "Check the mix. Row's expected payoff must be the same against both columns." }] },
      hints: [T`No pure strategy is safe. Let Row play row 1 with probability $p$ and make Column indifferent, $3p - 2(1-p) = -p + (1-p)$.`],
      solution: () => T`Against column 1, Row gets $5p - 2$, and against column 2, $1 - 2p$. Setting them equal gives $p = 3/7$ and value $1/7$. Column's best mix, found the same way, puts $2/7$ on column 1 and holds Row to at most $1/7$. That the two guarantees meet is von Neumann's minimax theorem, which is strong duality for the LP "maximize $v$ subject to $p^\top A \ge v\one$".`,
      takeaway: "Minimax is LP duality. Row's best guarantee equals Column's best guarantee.",
    },
    {
      id: "oddcycle",
      title: "Fractional matchings on an odd cycle",
      level: 2,
      gen: (r) => ({ n: r.pick([5, 7, 9]) }),
      prompt: (p) => T`The matching LP maximizes $\sum_ex_e$ subject to $\sum_{e\ni v}x_e \le 1$ at every vertex $v$ and $x \ge 0$. What is its optimum on the cycle $C_{${p.n}}$?`,
      answer: {
        type: "number",
        value: (p) => p.n / 2,
        traps: [{ value: (p) => (p.n - 1) / 2, say: "That's the largest actual matching. The LP can use halves." }],
      },
      hints: [T`Each vertex is in two edges. Try $x_e = \tfrac12$ on every edge.`, T`Adding up all the vertex constraints counts each edge twice, so $2\sum_ex_e \le n$.`],
      solution: (p) => T`$x_e = \tfrac12$ everywhere is feasible with value $\frac{${p.n}}{2}$, and summing the vertex constraints shows nothing does better. The largest matching has only $${(p.n - 1) / 2}$ edges, so the LP has a fractional optimum. Edmonds' blossom inequalities $\sum_{e\subseteq S}x_e \le \frac{|S| - 1}{2}$ for odd sets $S$ cut off exactly these points, and with them the matching LP has integral optima. For bipartite graphs, which have no odd cycles, the plain LP is already integral.`,
      takeaway: "Odd cycles are what make the plain matching LP fractional.",
    },
    {
      id: "fracchrom",
      title: "Colouring an odd cycle fractionally",
      level: 2,
      gen: (r) => ({ n: r.pick([5, 7, 9]) }),
      prompt: (p) => T`The fractional chromatic number of a graph is the optimum of the LP that puts weight $x_I \ge 0$ on each independent set $I$, requires $\sum_{I\ni v}x_I \ge 1$ at every vertex $v$, and minimizes $\sum_Ix_I$. What is it for the cycle $C_{${p.n}}$?`,
      answer: {
        type: "number",
        value: (p) => (2 * p.n) / (p.n - 1),
        traps: [{ value: () => 3, say: "That's the chromatic number. The LP can split colours." }, { value: () => 2, say: "An odd cycle can't be covered by two independent sets, even fractionally." }],
      },
      hints: [
        (p) => T`Every independent set of $C_{${p.n}}$ has at most $${(p.n - 1) / 2}$ vertices. Summing the vertex constraints gives $\sum_Ix_I|I| \ge ${p.n}$.`,
        T`For the matching upper bound, put equal weight on the largest independent sets. By symmetry each vertex is in the same number of them.`,
      ],
      solution: (p) => T`The lower bound is $\sum_Ix_I \ge \frac{${p.n}}{(n - 1)/2} = \frac{${2 * p.n}}{${p.n - 1}}$. There are $${p.n}$ independent sets of size $${(p.n - 1) / 2}$, each vertex lies in $${(p.n - 1) / 2}$ of them, and weight $\frac{2}{${p.n - 1}}$ on each covers every vertex exactly, so the optimum is $\frac{${2 * p.n}}{${p.n - 1}} \approx ${((2 * p.n) / (p.n - 1)).toFixed(3)}$. The dual LP is the fractional clique number, and for vertex-transitive graphs like cycles the answer is always $n/\alpha$.`,
      takeaway: T`An odd cycle $C_n$ has fractional chromatic number $\frac{2n}{n - 1}$, strictly between $2$ and $3$.`,
    },
    {
      id: "birkhoff",
      title: "How many permutations?",
      level: 3,
      prompt: () => T`By the Birkhoff–von Neumann theorem, every $4 \times 4$ doubly stochastic matrix is a convex combination of permutation matrices. What is the smallest $k$ such that every one of them is a convex combination of at most $k$ permutation matrices?`,
      answer: {
        type: "number", int: true,
        value: () => 10,
        traps: [
          { value: () => 17, say: T`Carathéodory in all of $\mathbb R^{16}$ gives $17$, but the doubly stochastic matrices lie in a much smaller affine subspace.` },
          { value: () => 24, say: T`Using all $4! = 24$ permutations is never necessary.` },
          { value: () => 4, say: T`That's enough for some matrices, such as the one with every entry $\tfrac14$, but not for all of them.` },
        ],
      },
      hints: [
        T`Carathéodory's theorem says a point of a polytope of dimension $D$ is a convex combination of at most $D + 1$ vertices. What is $D$ here?`,
        T`All $8$ row and column sums are fixed at $1$. How many of those conditions are independent? For the other direction, the hull of $D$ or fewer vertices has dimension below $D$.`,
      ],
      solution: () => T`The $8$ conditions have one dependency, since the row sums and the column sums both add up to the total. So the polytope lies in an affine space of dimension $16 - 7 = 9$, and it fills it, because a matrix with all entries near $\tfrac14$ stays doubly stochastic under small perturbations. Carathéodory gives at most $10$. Fewer can't always work, since the hull of $9$ permutation matrices has dimension at most $8$, and finitely many such pieces can't cover a $9$-dimensional body. For $n \times n$ the answer is $(n - 1)^2 + 1$, a bound due to Marcus and Ree. Both directions are just dimension counting.`,
      takeaway: T`Count dimensions first. The Birkhoff polytope has dimension $(n - 1)^2$, so $(n - 1)^2 + 1$ permutations suffice and are sometimes needed.`,
      check: () => {
        const perms = [];
        const rec = (a, used) => { if (a.length === 4) { perms.push(a.slice()); return; } for (let i = 0; i < 4; i++) if (!used[i]) { used[i] = 1; a.push(i); rec(a, used); a.pop(); used[i] = 0; } };
        rec([], [0, 0, 0, 0]);
        const vec = (pm) => { const v = new Array(16).fill(0); pm.forEach((j, i) => { v[4 * i + j] = 1; }); return v; };
        const v0 = vec(perms[0]); const M = perms.slice(1).map((pm) => vec(pm).map((x, i) => x - v0[i]));
        let rank = 0;
        for (let c = 0; c < 16 && rank < M.length; c++) {
          let piv = -1; for (let i = rank; i < M.length; i++) if (Math.abs(M[i][c]) > 1e-9) { piv = i; break; }
          if (piv < 0) continue;
          [M[rank], M[piv]] = [M[piv], M[rank]];
          for (let i = 0; i < M.length; i++) if (i !== rank) { const f = M[i][c] / M[rank][c]; for (let j = 0; j < 16; j++) M[i][j] -= f * M[rank][j]; }
          rank++;
        }
        return { value: rank + 1, tol: 1e-9 };
      },
    },
  ],
};
