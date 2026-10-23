import { fmtTex as N, fmt } from "../format.js?v=6062a1f3a54a";
import { chart } from "../plot.js?v=6062a1f3a54a";
import { controls, stats, div } from "../widgets.js?v=6062a1f3a54a";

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
    intro: T`A linear program maximizes a linear function over a polyhedron. Its optimum is attained at a vertex, and, crucially, it comes with a certificate: the **dual LP**. Every feasible dual solution is an upper bound on the primal; strong duality says the best such bound is exactly the optimum. So an LP optimum is always provable in a few lines: "this primal solution achieves $v$, and this nonnegative combination of the constraints shows nothing beats $v$."

    In algorithms, LPs appear mostly as **relaxations**: write an integer program for an NP-hard problem, drop integrality, solve the LP, and round. The **integrality gap** (how far the LP optimum can be from the integer one) limits what any rounding can achieve, and duality turns into primal–dual algorithms, max-flow/min-cut, the minimax theorem, and much more.`,
    facts: [
      { name: "Primal and dual", tex: T`$$\max\ c^\top x \ \text{ s.t. } Ax \le b,\ x \ge 0 \qquad\longleftrightarrow\qquad \min\ b^\top y\ \text{ s.t. } A^\top y \ge c,\ y \ge 0$$`, when: "One dual variable per primal constraint, one dual constraint per primal variable." },
      { name: "Weak and strong duality", tex: T`$$c^\top x \le (A^\top y)^\top x = y^\top Ax \le y^\top b, \qquad \max = \min \text{ when both are feasible}$$`, when: "Weak duality is two lines; strong duality is Farkas' lemma (a separating hyperplane)." },
      { name: "Complementary slackness", tex: T`$$x_j > 0 \Rightarrow (A^\top y)_j = c_j, \qquad y_i > 0 \Rightarrow (Ax)_i = b_i$$`, when: "At optimality, a slack constraint gets dual value 0, and a used variable has a tight dual constraint." },
      { name: "Integrality gap", tex: T`$$\text{gap} = \sup_{\text{instances}}\frac{\text{integer optimum}}{\text{LP optimum}} \quad(\text{for minimization})$$`, when: "Vertex cover: 2. Set cover: Θ(log n). No rounding of that LP can beat its gap." },
      { name: "Integral polytopes", tex: T`$$A \text{ totally unimodular},\ b \text{ integral} \implies \text{every vertex of } \{x : Ax \le b\} \text{ is integral}$$`, when: "Incidence matrices of bipartite graphs and of directed graphs (flows) are TU: max-flow, bipartite matching and shortest paths are LPs with integral optima." },
    ],
    sections: [
      {
        title: "Reading off a dual certificate",
        body: T`At an optimal vertex, some constraints are tight. The objective vector $c$ must be a nonnegative combination of the tight constraints' normals, $c = \sum_i y_ia_i$ (otherwise you could move along the boundary and improve). Those coefficients are the dual solution, and $\sum_i y_ib_i$ equals the optimum. Geometrically: $c$ lies in the cone spanned by the normals of the constraints that meet at the optimal vertex.

        The $y_i$ are also **shadow prices**: increasing $b_i$ by a little raises the optimum by $y_i$ per unit, as long as the same vertex stays optimal.`,
      },
    ],
    playground: {
      title: "A two-variable LP",
      caption: T`Maximize $c^\top x$ over $x + 2y \le b_1$, $x + y \le b_2$, $x \le b_3$, $x, y \ge 0$. The orange line is the level set of $c$ through the optimal vertex. Below: the tight constraints and the dual multipliers that certify optimality, $c = \sum y_i a_i$ with value $\sum y_ib_i$.`,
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
      T`To prove an LP optimum, exhibit a primal solution and a dual solution with the same value. Both checks are mechanical.`,
      T`Dual variables are prices on constraints: how much the optimum would improve per unit of extra slack.`,
      T`An LP relaxation's integrality gap is a hard ceiling for rounding that LP; to beat it you need a stronger relaxation (extra constraints, lift-and-project, an SDP).`,
      T`Look for total unimodularity (bipartite incidence, network matrices, interval matrices): then the LP is the integer program.`,
    ],
    uses: [
      T`<b>Approximation algorithms:</b> LP rounding (vertex cover 2, set cover $\ln n$), primal–dual (Steiner forest), iterative rounding.`,
      T`<b>Combinatorial min–max theorems:</b> max-flow/min-cut, König, Menger, as instances of LP duality with integral polytopes.`,
      T`<b>Game theory:</b> von Neumann's minimax theorem is LP duality; MWU solves it approximately.`,
      T`<b>Complexity:</b> LP is in P (ellipsoid, interior point), and extended formulation lower bounds show some polytopes need exponentially many inequalities.`,
    ],
  },

  problems: [
    {
      id: "small-lp",
      title: "Solve a small LP",
      level: 1,
      prompt: () => T`Maximize $3x + 2y$ subject to $x + 2y \le 6$, $x + y \le 4$, $x \le 3$, $x, y \ge 0$.`,
      answer: { type: "number", tol: 0.001, value: () => 11 },
      hints: [T`The optimum is at a vertex. List the vertices of the feasible region and evaluate.`],
      solution: () => T`Vertices: $(0,0)$, $(3,0)$, $(3,1)$, $(2,2)$, $(0,3)$. The objective gives $0, 9, 11, 10, 6$, so the optimum is $11$ at $(3,1)$, where $x + y \le 4$ and $x \le 3$ are tight.

      A certificate that nothing does better: $3x + 2y = 2(x + y) + 1\cdot x \le 2\cdot 4 + 1\cdot 3 = 11$ for every feasible point. The multipliers $(0, 2, 1)$ are an optimal dual solution.`,
      visual: (el) => drawLP(el, SMALL, [3, 2]),
      takeaway: "An LP optimum comes with a short proof: a nonnegative combination of the constraints.",
      followups: [
        {
          id: "small-dual",
          title: "The dual multiplier",
          teaser: "Read off the dual solution.",
          level: 1,
          prompt: () => T`Find nonnegative multipliers $y_1, y_2, y_3$ for the three constraints with $y_1(x + 2y) + y_2(x + y) + y_3x \ge 3x + 2y$ coefficientwise and total $6y_1 + 4y_2 + 3y_3 = 11$. What is $y_2$?`,
          answer: { type: "number", tol: 0.001, value: () => 2 },
          hints: [T`Complementary slackness: $x + 2y \le 6$ is slack at $(3,1)$ (it gives $5$), so $y_1 = 0$.`, T`Then match coefficients: $y_2 + y_3 = 3$ (for $x$) and $y_2 = 2$ (for $y$).`],
          solution: () => T`$y_1 = 0$ because its constraint is slack at the optimum. Matching coefficients of $y$: $2y_1 + y_2 = 2$, so $y_2 = 2$; of $x$: $y_1 + y_2 + y_3 = 3$, so $y_3 = 1$. Value $4\cdot 2 + 3\cdot 1 = 11$, matching the primal: strong duality.`,
          takeaway: "Complementary slackness pins down which dual variables can be nonzero.",
        },
        {
          id: "small-shadow",
          title: "Shadow prices",
          teaser: "What is a unit of extra capacity worth?",
          level: 2,
          prompt: () => T`Relax the second constraint from $x + y \le 4$ to $x + y \le 4.5$. What is the new optimum?`,
          answer: { type: "number", tol: 0.001, value: () => 12 },
          hints: [T`If the same constraints stay tight, the optimum changes by $y_2\cdot\Delta b_2$.`],
          solution: () => T`$11 + y_2\cdot 0.5 = 12$, at the vertex $(3, 1.5)$ (where $x + 2y = 6$ just becomes tight too, so a further increase wouldn't help as much). Dual variables are exactly these marginal values: in economics, the price you'd pay for one more unit of a scarce resource.`,
          visual: (el) => drawLP(el, [SMALL[0], { a: [1, 1], b: 4.5, name: "x + y ≤ 4.5" }, SMALL[2]], [3, 2]),
          takeaway: T`$\partial\,\text{OPT}/\partial b_i = y_i$ (locally).`,
        },
      ],
    },

    {
      id: "vertex-cover",
      title: "Vertex cover's LP relaxation",
      level: 2,
      gen: (r) => ({ n: r.pick([3, 5, 10]) }),
      prompt: (p) => T`The LP relaxation of vertex cover minimizes $\sum_v x_v$ subject to $x_u + x_v \ge 1$ for every edge and $0 \le x_v \le 1$. What is its optimum on the complete graph $K_{${p.n}}$?`,
      answer: { type: "number", tol: 0.001, value: (p) => p.n / 2, traps: [{ value: (p) => p.n - 1, say: "That's the integer optimum. The LP can use fractions." }] },
      hints: [T`Try $x_v = \tfrac12$ for every vertex. For the lower bound, add up the edge constraints of a perfect (or near-perfect) matching, or all of them.`],
      solution: (p) => T`All $x_v = \tfrac12$ is feasible with value $${p.n}/2$. It's optimal: summing $x_u + x_v \ge 1$ over all $\binom{${p.n}}{2}$ edges counts each $x_v$ exactly $${p.n - 1}$ times, so $${p.n - 1}\sum_v x_v \ge \binom{${p.n}}{2}$, i.e. $\sum_v x_v \ge ${p.n}/2$. (That sum is the dual solution: $1/(n-1)$ on every edge.) The best integer cover needs $${p.n - 1}$ vertices.`,
      takeaway: T`On $K_n$ the LP is $n/2$ but the integer optimum is $n - 1$.`,
      followups: [
        {
          id: "vc-gap",
          title: "The integrality gap",
          teaser: "How bad can the LP be?",
          level: 2,
          prompt: (p) => T`What is the ratio (integer optimum)/(LP optimum) on $K_{${p.n}}$, and what does it tend to as $n \to \infty$? Give the value for $n = ${p.n}$.`,
          answer: { type: "number", tol: 0.001, value: (p) => (p.n - 1) / (p.n / 2) },
          solution: (p) => T`$\frac{${p.n - 1}}{${p.n}/2} = ${N((p.n - 1) / (p.n / 2), 4)}$, tending to $2$. And $2$ is also achievable: every vertex of this LP is half-integral (all $x_v \in \{0, \tfrac12, 1\}$), and rounding up every $x_v \ge \tfrac12$ gives a cover of cost at most $2\cdot\text{LP}$. So the integrality gap of this LP is exactly $2$: no rounding of it can beat a $2$-approximation, and (assuming the Unique Games Conjecture) no polynomial-time algorithm can.`,
          takeaway: "Vertex cover LP: integrality gap 2, matched by threshold rounding.",
        },
      ],
    },

    {
      id: "maxflow",
      title: "Max flow by min cut",
      level: 1,
      prompt: () => T`A network has edges $s\to a$ (capacity $3$), $s \to b$ ($2$), $a \to b$ ($1$), $a \to t$ ($2$), $b \to t$ ($3$). What is the maximum flow from $s$ to $t$?`,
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
      answer: { type: "number", tol: 0.001, value: () => 5 },
      hints: [T`Find a cut: a set $S \ni s$, $t \notin S$, minimizing the total capacity of edges leaving $S$.`],
      solution: () => T`Cuts: $S = \{s\}$ has capacity $3 + 2 = 5$; $\{s, a\}$: $1 + 2 + 2 = 5$; $\{s, b\}$: $3 + 3 = 6$; $\{s, a, b\}$: $2 + 3 = 5$. So the max flow is at most $5$, and $5$ is achievable: send $3$ to $a$ (then $2$ to $t$ and $1$ to $b$) and $2$ to $b$, which forwards $3$ to $t$. Max-flow = min-cut is LP duality: the dual of the flow LP is a fractional cut, and its optimum is attained by an integral cut.`,
      takeaway: "A flow and a cut of equal value certify each other.",
      followups: [
        {
          id: "flow-integral",
          title: "Why the LP is integral",
          teaser: "Why does the flow LP have an integral optimum?",
          level: 2,
          prompt: () => T`With integer capacities, the max-flow LP always has an integral optimal flow. Why?`,
          answer: { type: "choice", options: () => ["Its constraint matrix (a directed incidence matrix) is totally unimodular", "Because the objective has integer coefficients", "Because flows are always integral", "It doesn't: integrality needs a separate rounding step"], correct: () => 0, why: [null, T`Integer objectives don't force integral optima in general (vertex cover has integer costs).`, "Fractional flows exist; the claim is about some optimal one.", "No rounding needed: the vertices themselves are integral."] },
          solution: () => T`The flow conservation constraints form the incidence matrix of a directed graph, which is totally unimodular: every square submatrix has determinant $0$ or $\pm1$. With integral $b$, Cramer's rule makes every vertex of the polytope integral, and an LP optimum is attained at a vertex. The same argument gives integral bipartite matchings (König's theorem) and shortest paths.`,
          takeaway: "Total unimodularity: the LP relaxation is exact.",
        },
      ],
    },

    {
      id: "comp-slack",
      title: "Which dual constraints are tight?",
      level: 2,
      prompt: () => T`An LP $\max\{c^\top x : Ax \le b, x \ge 0\}$ with three variables has an optimal solution with $x_1 = 0$, $x_2 = 4$, $x_3 = 1$. For any optimal dual solution $y$, which dual constraints $(A^\top y)_j \ge c_j$ must hold with equality?`,
      answer: { type: "choice", options: () => [T`Those for $j = 2$ and $j = 3$`, T`Only the one for $j = 1$`, "All three", "None in particular"], correct: () => 0, why: [null, T`It's the other way round: a variable at zero may have a slack dual constraint.`, T`$x_1 = 0$ allows $(A^\top y)_1 > c_1$.`, "Complementary slackness forces some of them."] },
      hints: [T`Complementary slackness: $x_j\big((A^\top y)_j - c_j\big) = 0$ for every $j$.`],
      solution: () => T`Weak duality's chain $c^\top x \le y^\top Ax \le y^\top b$ is tight at optimality, which forces $\sum_j x_j\big((A^\top y)_j - c_j\big) = 0$. Each term is nonnegative, so every term is $0$: whenever $x_j > 0$, the $j$-th dual constraint is tight. Here that's $j = 2, 3$. Symmetrically, any primal constraint with slack at $x$ gets $y_i = 0$. These conditions are how primal–dual algorithms know what to adjust.`,
      takeaway: "Positive primal variable ⇒ tight dual constraint; slack primal constraint ⇒ zero dual variable.",
    },

    {
      id: "game",
      title: "A zero-sum game as an LP",
      level: 2,
      prompt: () => T`In a zero-sum game, Row picks a row and Column a column of $\begin{pmatrix} 3 & -1 \\ -2 & 1\end{pmatrix}$, and Row receives the entry. What is the value of the game (Row's guaranteed expected payoff under optimal play)?`,
      answer: { type: "number", tol: 0.002, value: () => 1 / 7, traps: [{ value: () => 0.25, say: "Check your mixture: Row's expected payoff must be the same against both columns." }] },
      hints: [T`No pure strategy is safe. Let Row play row 1 with probability $p$ and make Column indifferent: $3p - 2(1-p) = -p + (1-p)$.`],
      solution: () => T`Against column 1, Row gets $5p - 2$; against column 2, $1 - 2p$. Equalizing gives $p = 3/7$ and value $1/7$. Column's optimal mix, by the same indifference, puts $2/7$ on column 1 and guarantees Row gets at most $1/7$. That the two guarantees meet is von Neumann's minimax theorem, which is strong LP duality for the LP "maximize $v$ subject to $p^\top A \ge v\one$".`,
      takeaway: "Minimax = LP duality: Row's best guarantee equals Column's best guarantee.",
    },
  ],
};
