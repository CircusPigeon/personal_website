import { rng as makeRng } from "../num.js?v=4bde1b1e29d3";
import { fmtTex as N } from "../format.js?v=4bde1b1e29d3";
import { controls, stats, div } from "../widgets.js?v=4bde1b1e29d3";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

function hull(pts) {
  const id = pts.map((_, i) => i).sort((a, b) => pts[a][0] - pts[b][0] || pts[a][1] - pts[b][1]);
  const cross = (o, a, b) => (pts[a][0] - pts[o][0]) * (pts[b][1] - pts[o][1]) - (pts[a][1] - pts[o][1]) * (pts[b][0] - pts[o][0]);
  const half = (order) => { const s = []; for (const i of order) { while (s.length >= 2 && cross(s[s.length - 2], s[s.length - 1], i) <= 0) s.pop(); s.push(i); } s.pop(); return s; };
  return [...half(id), ...half(id.slice().reverse())];
}
function circum(a, b, c) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  if (Math.abs(d) < 1e-9) return null;
  const sa = a[0] * a[0] + a[1] * a[1], sb = b[0] * b[0] + b[1] * b[1], sc = c[0] * c[0] + c[1] * c[1];
  const x = (sa * (b[1] - c[1]) + sb * (c[1] - a[1]) + sc * (a[1] - b[1])) / d, y = (sa * (c[0] - b[0]) + sb * (a[0] - c[0]) + sc * (b[0] - a[0])) / d;
  return { x, y, r: Math.hypot(a[0] - x, a[1] - y) };
}
// Delaunay triangles by the empty circle test, which is fast enough for a couple of dozen points.
function delaunay(pts) {
  const tris = [], n = pts.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const c = circum(pts[i], pts[j], pts[k]);
    if (!c) continue;
    let empty = true;
    for (let m = 0; m < n && empty; m++) if (m !== i && m !== j && m !== k && Math.hypot(pts[m][0] - c.x, pts[m][1] - c.y) < c.r - 1e-9) empty = false;
    if (empty) tris.push({ v: [i, j, k], c });
  }
  return tris;
}
const inTri = (p, a, b, c) => {
  const s = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
  const d1 = s(a, b, p), d2 = s(b, c, p), d3 = s(c, a, p);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
};

export default {
  id: "compgeom",
  name: "Computational geometry",
  short: "Comp. geometry",
  area: "geom",
  blurb: "Euler's formula, hulls, Voronoi diagrams and Delaunay triangulations, duality, and the backwards analysis behind randomized incremental algorithms.",
  seeAlso: ["highdim", "vcdim", "lp", "linearity"],
  learn: {
    intro: T`Geometry in the plane is unusually well behaved, and a few facts explain why. First, some objects built from a set of $n$ points.

    <ul>
      <li>The **convex hull** is the smallest convex polygon containing the points. Its corners are some of the points.</li>
      <li>A **triangulation** splits the hull into triangles whose corners are exactly the points.</li>
      <li>The **Voronoi diagram** splits the plane into $n$ cells, one per point, each holding the locations closer to that point than to any other.</li>
      <li>The **Delaunay triangulation** is the triangulation in which no point lies inside the circle through any triangle's corners. Its edges join the points whose Voronoi cells share a side.</li>
    </ul>

    For three points the hull and the triangulation are one triangle, and the Voronoi diagram is three rays meeting at the centre of the circle through them.

    **Euler's formula** says that a connected planar graph with $V$ vertices, $E$ edges and $F$ faces, counting the outer one, has $V - E + F = 2$. A triangle has $3 - 3 + 2 = 2$. It forces every planar graph to have at most $3V - 6$ edges, so structures built from $n$ points, like Voronoi diagrams and triangulations, have size $O(n)$ rather than $n^2$.

    **Transformations** turn one problem into another. Duality swaps points and lines, so a question about lines through points becomes a question about points on lines. The lifting map sends the plane onto a paraboloid, where circles become planes, so a Delaunay triangulation is just a convex hull one dimension up.

    **Random insertion order** gives simple and fast algorithms. Add the input one piece at a time in random order and update the answer. **Backwards analysis** bounds the cost by asking what the last piece inserted could have changed. Since only a few pieces define the current answer, it rarely changed anything.`,
    facts: [
      { name: "Euler's formula", tex: T`$$V - E + F = 2, \qquad E \le 3V - 6, \qquad F \le 2V - 4$$`, when: "For a connected planar graph. The inequalities use that each face has at least 3 edges and each edge borders at most 2 faces." },
      { name: "Triangulations", tex: T`$$\text{triangles} = 2n - h - 2, \qquad \text{edges} = 3n - h - 3$$`, when: T`For $n$ points in general position, meaning no three on a line and no four on a circle, with $h$ of them on the convex hull. Every triangulation of the same points has the same counts.` },
      { name: "Voronoi and Delaunay", tex: T`$$\begin{gathered} \text{Delaunay edge } uv \\ \iff \text{the cells of } u, v \text{ share a side} \end{gathered}$$`, when: T`A triangle is Delaunay exactly when its circumcircle contains no other point. Its circumcentre is a vertex of the Voronoi diagram. The Delaunay triangulation contains the minimum spanning tree and maximizes the smallest angle.` },
      { name: "Convex hulls", tex: T`$$\begin{gathered} \Omega(n\log n) \text{ in general} \\ O(n\log h) \text{ with } h \text{ hull vertices} \end{gathered}$$`, when: T`$n$ random points have about $3.4n^{1/3}$ hull vertices in a disk, and about $\frac{2k}{3}\ln n$ in a convex $k$-gon.` },
      { name: "Arrangements and duality", tex: T`$$\begin{gathered} \binom n2 + n + 1 \text{ regions for } n \text{ lines} \\ (a, b) \leftrightarrow y = ax - b \end{gathered}$$`, when: "The duality keeps incidence and reverses above and below, so collinear points become lines through a common point." },
      { name: "Backwards analysis", tex: T`$$\Pr[\text{step } i \text{ changes the answer}] \le \frac di$$`, when: T`When the answer on any set is defined by at most $d$ of its elements, and insertion order is random. For a $2$-dimensional LP, $d = 2$, which gives Seidel's expected $O(n)$ time.` },
    ],
    sections: [
      {
        title: "Worked example, counting a triangulation",
        body: T`Take $10$ points in general position with $4$ on the hull, and count by angles rather than by drawing.

        <ul>
          <li>Each of the $6$ interior points is surrounded by angles adding up to $360^\circ$.</li>
          <li>The hull is a quadrilateral, whose interior angles add up to $360^\circ$.</li>
          <li>All the triangle angles together are $6\cdot360^\circ + 360^\circ = 2520^\circ$, which is $14$ triangles at $180^\circ$ each.</li>
        </ul>

        In general that's $2n - h - 2$ triangles. Each triangle has $3$ sides, every interior edge is shared by two triangles, and the $4$ hull edges are in one triangle each. So $3\cdot14 = 2E - 4$ and $E = 23$, matching $3n - h - 3$. The Voronoi diagram of these points has one vertex per triangle, so $14$ vertices. The counts don't depend on where the points are.`,
      },
      {
        title: "Why a random order makes updates rare",
        body: T`Take a linear program in the plane with its constraints in random order. Insert them one at a time and keep the current optimum. If the new constraint is satisfied by the optimum, nothing changes. If not, the new optimum lies on the new constraint's line, and finding it is a $1$-dimensional LP taking $O(i)$ time.

        Running forwards, the chance of an update looks hard to compute. So run backwards. After step $i$ the set of $i$ constraints has a fixed optimum, determined by the $2$ tight constraints. Since the order is random, each of the $i$ constraints is equally likely to have come last, and removing it changes the optimum only if it's one of those $2$. So the chance is at most $\frac2i$, and the expected cost of step $i$ is $\frac2i\cdot O(i) = O(1)$. In total that's $O(n)$.

        Nothing about the proof is specific to LPs. The same reasoning gives expected linear time for closest pair and for smallest enclosing circle, and $O(n\log n)$ for Delaunay triangulations.`,
      },
      {
        title: "Duality and lifting",
        body: T`<b>Point-line duality.</b> Send the point $(a, b)$ to the line $y = ax - b$, and the line $y = mx + c$ to the point $(m, -c)$. A point lies on a line exactly when its dual line passes through the line's dual point, and above becomes below. So three collinear points become three lines through one point, and the upper hull of a set of points corresponds to the lower envelope of its dual lines.

        <b>The lifting map.</b> Send $(x, y)$ to $(x, y, x^2 + y^2)$, on a paraboloid. The circle with centre $(a, b)$ and radius $r$ lifts to a curve lying in one plane, and a point of the plane is inside the circle exactly when its lift is below that plane. So "this circle contains no other point" means "this plane has every other lifted point above it", which says that the lifted triangle is a face of the lower hull. So computing a Delaunay triangulation is the same as computing a 3D hull.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>General position.</b> The counts assume no three points on a line and no four on a circle. Four points on a circle have two valid Delaunay triangulations.</li>
          <li><b>Bounded versus all regions.</b> $n$ lines cut the plane into $\binom n2 + n + 1$ regions, but only $\binom{n - 1}{2}$ of those are bounded.</li>
          <li><b>Dimension changes everything.</b> In 3D, Voronoi diagrams and Delaunay triangulations can have size $\Theta(n^2)$. The linear bounds come from Euler's formula, which is special to the plane.</li>
          <li><b>Delaunay isn't minimum weight.</b> It maximizes the smallest angle and contains the minimum spanning tree, but it needn't minimize total edge length.</li>
          <li><b>Random order must be independent of the input.</b> Backwards analysis uses a random order that you choose. A sorted or adversarial order can make every step an update.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Hull, Delaunay and Voronoi",
      caption: T`Drag a point, or tap an empty spot to add one. The counts under the picture always match the formulas, wherever the points go. The Voronoi diagram is drawn from the circumcentres of the Delaunay triangles.`,
      mount(el) {
        const r = makeRng(29), W = 520, Hh = 320;
        let pts, show = { hull: true, del: true, vor: false }, n = 10, drag = -1;
        const fresh = () => { pts = Array.from({ length: n }, () => [30 + r() * (W - 60), 30 + r() * (Hh - 60)]); };
        controls(el, [
          { id: "n", type: "range", label: "points", min: 3, max: 24, value: n, fmt: (v) => `${v}` },
          { id: "new", type: "button", label: "New points", onClick: () => { fresh(); draw(); } },
          { id: "hull", type: "toggle", label: "Hull", value: true },
          { id: "del", type: "toggle", label: "Delaunay", value: true },
          { id: "vor", type: "toggle", label: "Voronoi", value: false },
        ], (v, id) => {
          show = { hull: v.hull, del: v.del, vor: v.vor };
          if (id === "n") { n = v.n; fresh(); }
          draw();
        });
        const box = div(el, "");
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", `0 0 ${W} ${Hh}`);
        svg.setAttribute("class", "pic");
        svg.style.touchAction = "none";
        svg.style.border = "1px solid var(--line)";
        svg.style.borderRadius = "12px";
        box.appendChild(svg);
        const st = stats(el, [{ id: "n", label: "Points" }, { id: "h", label: "On the hull" }, { id: "t", label: "Triangles, 2n − h − 2" }, { id: "e", label: "Edges, 3n − h − 3" }]);
        const toSvg = (e) => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
        svg.addEventListener("pointerdown", (e) => {
          const p = toSvg(e);
          let best = -1, bd = 26;
          pts.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = i; } });
          if (best < 0 && pts.length < 24) { pts.push(p); best = pts.length - 1; }
          drag = best;
          if (drag >= 0) { try { svg.setPointerCapture(e.pointerId); } catch { /* the drag still works inside the picture */ } }
          draw();
        });
        svg.addEventListener("pointermove", (e) => {
          if (drag < 0) return;
          const p = toSvg(e);
          pts[drag] = [Math.max(6, Math.min(W - 6, p[0])), Math.max(6, Math.min(Hh - 6, p[1]))];
          draw();
        });
        const end = () => { drag = -1; };
        svg.addEventListener("pointerup", end);
        svg.addEventListener("pointercancel", end);
        function draw() {
          const tris = delaunay(pts), H = pts.length >= 3 ? hull(pts) : [], edgeTris = new Map();
          tris.forEach((t, ti) => { const [a, b, c] = t.v; for (const [u, v] of [[a, b], [b, c], [a, c]]) { const key = `${u},${v}`; if (!edgeTris.has(key)) edgeTris.set(key, []); edgeTris.get(key).push(ti); } });
          let h = "";
          if (show.vor) {
            for (const [key, ts] of edgeTris) {
              const [u, v] = key.split(",").map(Number);
              if (ts.length === 2) {
                const a = tris[ts[0]].c, b = tris[ts[1]].c;
                h += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" style="stroke:var(--s3);stroke-width:1.8"/>`;
              } else if (ts.length === 1) {
                const t = tris[ts[0]], w = t.v.find((x) => x !== u && x !== v);
                let nx = pts[v][1] - pts[u][1], ny = pts[u][0] - pts[v][0];
                const mx = (pts[u][0] + pts[v][0]) / 2, my = (pts[u][1] + pts[v][1]) / 2;
                if (nx * (pts[w][0] - mx) + ny * (pts[w][1] - my) > 0) { nx = -nx; ny = -ny; }
                const L = Math.hypot(nx, ny) || 1;
                h += `<line x1="${t.c.x}" y1="${t.c.y}" x2="${t.c.x + (nx / L) * 2000}" y2="${t.c.y + (ny / L) * 2000}" style="stroke:var(--s3);stroke-width:1.8"/>`;
              }
            }
          }
          if (show.del) for (const key of edgeTris.keys()) { const [u, v] = key.split(",").map(Number); h += `<line x1="${pts[u][0]}" y1="${pts[u][1]}" x2="${pts[v][0]}" y2="${pts[v][1]}" style="stroke:var(--s1);stroke-width:1.6"/>`; }
          if (show.hull && H.length) h += `<polygon points="${H.map((i) => pts[i].join(",")).join(" ")}" style="fill:none;stroke:var(--s2);stroke-width:3;stroke-linejoin:round"/>`;
          const onHull = new Set(H);
          pts.forEach((p, i) => { h += `<circle cx="${p[0]}" cy="${p[1]}" r="6.5" style="fill:${onHull.has(i) && show.hull ? "var(--s2)" : "var(--card)"};stroke:var(--ink-2);stroke-width:1.8"/>`; });
          svg.innerHTML = h;
          const nn = pts.length, hh = H.length;
          st.update({ n: `${nn}`, h: `${hh}`, t: `${tris.length} = ${2 * nn - hh - 2}`, e: `${edgeTris.size} = ${3 * nn - hh - 3}` });
        }
        fresh();
        draw();
      },
    },
    thumbs: [
      T`To count anything planar, start from Euler's formula, or add up angles.`,
      T`When a problem talks about lines through points, try the dual. When it talks about circles, try the lifting map.`,
      T`To analyse a randomized incremental algorithm, look backwards at step $i$ and count how many elements define the answer.`,
      T`For a lower bound on a geometric problem, try to encode sorting in it.`,
    ],
    uses: [
      T`<b>Meshes.</b> Delaunay triangulations are the standard meshes for finite element simulation and terrain models.`,
      T`<b>Nearest neighbours.</b> Voronoi diagrams answer nearest-point queries in the plane, and in high dimensions the same goal leads to locality-sensitive hashing.`,
      T`<b>Low-dimensional optimization.</b> Seidel's algorithm solves LPs in fixed dimension $d$ in $O(d!\,n)$ expected time.`,
      T`<b>Robotics and graphics.</b> Motion planning, visibility and collision detection are built on hulls and arrangements.`,
    ],
    refs: [
      { title: "Computational Geometry, Algorithms and Applications", by: "Mark de Berg, Otfried Cheong, Marc van Kreveld and Mark Overmars", year: 2008, note: T`The standard textbook, with chapters on convex hulls, linear programming, Voronoi diagrams, Delaunay triangulations and duality.` },
      { title: "CMSC 754 Lecture Notes", by: "David Mount", year: 2020, url: "https://www.cs.umd.edu/class/spring2020/cmsc754/Lects/cmsc754-spring2020-lects.pdf", note: T`Free lecture notes covering the same ground, with randomized incremental algorithms and backwards analysis.` },
      { title: "Computational Geometry in C", by: "Joseph O'Rourke", year: 1998, note: T`Gentle and concrete, with working code for hulls, triangulations and Voronoi diagrams.` },
    ],
  },

  problems: [
    {
      id: "delaunaycount",
      title: "Counting a triangulation",
      level: 1,
      gen: (r) => r.pick([{ n: 100, h: 10 }, { n: 50, h: 6 }, { n: 1000, h: 20 }]),
      prompt: (p) => T`$${N(p.n)}$ points in general position have $${p.h}$ on their convex hull. How many triangles are in any triangulation of them?`,
      answer: { type: "number", int: true, value: (p) => 2 * p.n - p.h - 2, traps: [{ value: (p) => 2 * p.n, say: T`That's the leading term. The hull points have fewer triangles around them, so subtract $h + 2$.` }] },
      hints: [
        T`Add up the angles of all the triangles. An interior point contributes $360^\circ$.`,
        T`The hull is an $h$-gon, whose angles add up to $(h - 2)180^\circ$. Each triangle has $180^\circ$.`,
      ],
      solution: (p) => T`The total angle is $(n - h)360^\circ + (h - 2)180^\circ$, and dividing by $180^\circ$ gives $2n - h - 2 = ${N(2 * p.n - p.h - 2)}$. The count doesn't depend on which triangulation you pick, or on where the points are. Euler's formula gives the same answer.`,
      takeaway: T`Every triangulation of $n$ points with $h$ on the hull has exactly $2n - h - 2$ triangles.`,
      check: (p, r) => {
        const pts = Array.from({ length: 14 }, () => [r(), r()]), hh = hull(pts).length;
        if (delaunay(pts).length !== 2 * 14 - hh - 2) return { value: -1, tol: 0 };
        return { value: 2 * p.n - p.h - 2, tol: 1e-9 };
      },
      followups: [
        {
          id: "delaunayedges",
          title: "And the edges?",
          teaser: "From triangles to edges.",
          level: 1,
          gen: (r, parent) => parent,
          prompt: (p) => T`How many edges does that triangulation of $${N(p.n)}$ points have, with $${p.h}$ on the hull?`,
          answer: { type: "number", int: true, value: (p) => 3 * p.n - p.h - 3 },
          hints: [T`Each triangle has $3$ sides. Interior edges are shared by two triangles, and hull edges by only one. So $3T = 2E - h$.`],
          solution: (p) => T`$E = \frac{3T + h}{2} = \frac{3(2n - h - 2) + h}{2} = 3n - h - 3 = ${N(3 * p.n - p.h - 3)}$. So the number of edges is below $3n$, a linear size from a problem that seemed to allow $\binom n2$ edges.`,
          takeaway: T`A triangulation has $3n - h - 3$ edges, and planarity is what keeps it linear.`,
        },
      ],
    },

    {
      id: "arrangement",
      title: "Regions cut by lines",
      level: 1,
      gen: (r) => ({ n: r.pick([5, 10, 20]) }),
      prompt: (p) => T`$${p.n}$ lines in general position, so no two parallel and no three through a point, cut the plane into how many regions?`,
      answer: { type: "number", int: true, value: (p) => (p.n * (p.n - 1)) / 2 + p.n + 1, traps: [{ value: (p) => 2 ** p.n, say: "That would be true for hyperplanes in high dimension. In the plane, a new line can't split every region." }] },
      hints: [T`Add the lines one at a time. The $k$-th line crosses the earlier $k - 1$ lines, so it's divided into $k$ pieces. Each piece splits one region in two.`],
      solution: (p) => T`The $k$-th line adds $k$ regions, so the total is $1 + (1 + 2 + \cdots + ${p.n}) = 1 + ${(p.n * (p.n + 1)) / 2} = ${(p.n * (p.n - 1)) / 2 + p.n + 1}$. In the same way, $n$ lines have $\binom n2$ crossing points and $n^2$ edges, which is why arrangements can be built in $O(n^2)$ time.`,
      takeaway: T`$n$ lines make $\binom n2 + n + 1$ regions, and each new line adds as many regions as it has pieces.`,
      check: (p) => { let s = 1; for (let k = 1; k <= p.n; k++) s += k; return { value: s, tol: 1e-9 }; },
      followups: [
        {
          id: "arrangementbounded",
          title: "Only the bounded regions",
          teaser: "How many have finite area?",
          level: 2,
          gen: (r, parent) => parent,
          prompt: (p) => T`How many of those regions from $${p.n}$ lines are bounded?`,
          answer: { type: "number", int: true, value: (p) => ((p.n - 1) * (p.n - 2)) / 2 },
          hints: [T`Look at a huge circle around all the crossing points. Each line crosses it twice, and each arc of the circle belongs to one unbounded region.`],
          solution: (p) => T`A huge circle meets each line twice, which gives $${2 * p.n}$ arcs and so $${2 * p.n}$ unbounded regions. The bounded ones number $\binom n2 + n + 1 - 2n = \binom{n - 1}{2} = ${((p.n - 1) * (p.n - 2)) / 2}$.`,
          takeaway: T`$\binom{n - 1}{2}$ regions are bounded, because exactly $2n$ of them reach infinity.`,
        },
      ],
    },

    {
      id: "hullsize",
      title: "How many hull vertices?",
      level: 1,
      prompt: () => T`Random points uniform in a disk have about $3.4n^{1/3}$ vertices on their convex hull. If $n$ goes from $10^6$ to $10^9$, by what factor does the number of hull vertices grow?`,
      answer: { type: "number", value: () => 10, traps: [{ value: () => 1000, say: "The number of points grows by that factor, but the hull only grows as the cube root." }] },
      hints: [T`The ratio is $\big(\frac{10^9}{10^6}\big)^{1/3}$.`],
      solution: () => T`$(10^3)^{1/3} = 10$, from about $340$ vertices to about $3400$. Most points lie inside, so an output-sensitive algorithm running in $O(n\log h)$ time beats $O(n\log n)$ here.`,
      takeaway: T`A random point set has very few hull vertices, about $n^{1/3}$ in a disk.`,
      followups: [
        {
          id: "hullsquare",
          title: "In a square instead",
          teaser: "Corners change the answer completely.",
          level: 2,
          prompt: () => T`In a convex $k$-gon the expected number of hull vertices grows like $\frac{2k}{3}\ln n$. For a square, how many extra vertices do you expect when $n$ goes from $10^6$ to $10^9$?`,
          answer: { type: "number", approx: true, value: () => (8 / 3) * Math.log(1000), traps: [{ value: () => 10, say: "That's the factor for a disk. In a polygon the growth is logarithmic, so the increase is additive." }] },
          hints: [T`The increase is $\frac83\big(\ln10^9 - \ln10^6\big) = \frac83\ln1000$, and $\ln1000 \approx 6.9$.`],
          solution: () => T`$\frac83\cdot6.9 \approx 18.4$ extra vertices, from about $37$ to about $55$. The hull hugs the corners of a polygon, where few points are near the boundary, and a smooth boundary lets many more points stick out. So the shape of the region changes the growth from a power of $n$ to a logarithm.`,
          takeaway: T`The hull of $n$ random points has about $\log n$ vertices in a polygon, but a power of $n$ in a disk.`,
        },
      ],
    },

    {
      id: "voronoiavg",
      title: "Sides of an average Voronoi cell",
      level: 2,
      prompt: () => T`In the Voronoi diagram of a million random points in a square, about how many sides does an average cell have?`,
      answer: { type: "number", value: () => 6, traps: [{ value: () => 4, say: "That's a square grid, which is a degenerate case with four cells meeting at each corner. In general position, three cells meet at each vertex." }, { value: () => 3, say: "Three cells meet at each Voronoi vertex, but a cell has more sides than that." }] },
      hints: [
        T`The sides of the cell of $u$ correspond to the Delaunay edges at $u$. So you want the average degree in the Delaunay triangulation.`,
        T`The average degree is $\frac{2E}{n}$ with $E = 3n - h - 3$, and $h$ is tiny compared with $n$.`,
      ],
      solution: () => T`The average number of sides is $\frac{2(3n - h - 3)}{n} \approx 6$. Honeycombs have this for a reason. It's forced by Euler's formula, whatever the points are, and only a few cells near the boundary can pull the average down.`,
      takeaway: "Euler's formula forces the average Voronoi cell to have about 6 sides, whatever the points are.",
    },

    {
      id: "guards",
      title: "Guarding a gallery",
      level: 2,
      gen: (r) => ({ n: r.pick([12, 30, 100]) }),
      prompt: (p) => T`An art gallery is a simple polygon with $${p.n}$ vertices, and a guard at a point sees everything reachable by a straight line inside the polygon. How many guards are always enough, whatever the shape?`,
      answer: { type: "number", int: true, value: (p) => Math.floor(p.n / 3), traps: [{ value: (p) => p.n - 2, say: "That's one guard per triangle of a triangulation, which is far from what's needed. Guards at vertices cover many triangles at once." }] },
      hints: [
        T`Triangulate the polygon. A guard at a vertex sees every triangle at that vertex.`,
        T`The vertices of a triangulated polygon can be $3$-coloured so that every triangle has all three colours. What does that say about the smallest colour class?`,
      ],
      solution: (p) => T`Every triangle has a vertex of each colour, so the vertices of any one colour see the whole polygon. The smallest colour class has at most $\lfloor\frac n3\rfloor = ${Math.floor(p.n / 3)}$ vertices. This is Fisk's proof of Chvátal's theorem, and comb-shaped polygons show that $\lfloor\frac n3\rfloor$ guards are sometimes needed.`,
      takeaway: "Triangulate, 3-colour, and take the smallest colour class. That's a one-paragraph proof of the art gallery theorem.",
    },

    {
      id: "hullsort",
      title: T`Why convex hulls need $n\log n$`,
      level: 2,
      prompt: () => T`To show that convex hulls take $\Omega(n\log n)$ time in the worst case, you reduce sorting to it. Each number $x$ becomes a point, so that the order along the hull gives the sorted order. Which map works?`,
      answer: {
        type: "choice",
        options: () => [T`$x \mapsto (x, x^2)$`, T`$x \mapsto (x, x)$`, T`$x \mapsto (x, |x|)$`, T`$x \mapsto (x, \sin x)$`],
        correct: () => 0,
        why: [null, "These points are all on one line, so the hull has only two vertices.", "These points lie on two lines, so at most three of them are hull vertices.", "Points on the sine curve can be inside the hull of the others, so they would be missing from the output."],
      },
      hints: [T`You need every point to be a hull vertex, so put them on a strictly convex curve. Which of these curves is strictly convex?`],
      solution: () => T`The parabola is strictly convex, so every point $(x, x^2)$ is a hull vertex, and reading the hull in order gives the numbers sorted. So any hull algorithm that outputs vertices in order can sort, and in the comparison-style model of algebraic decision trees that needs $\Omega(n\log n)$ time. The bound depends on the output size, though. Chan's algorithm takes $O(n\log h)$ time, which is better when the hull is small.`,
      takeaway: "Put the numbers on a parabola, and a convex hull algorithm becomes a sorting algorithm.",
    },

    {
      id: "lifting",
      title: "The lifting map, by the numbers",
      level: 2,
      gen: (r) => r.pick([{ a: 1, b: 2, c: 3, x: 4, y: 6 }, { a: 0, b: 0, c: 5, x: 1, y: 2 }, { a: 2, b: -1, c: 2, x: 2, y: 2 }]),
      prompt: (p) => T`The circle with centre $(${p.a}, ${p.b})$ and radius $${p.c}$ lifts onto the plane $z = ${2 * p.a}x + ${2 * p.b}y + ${p.c * p.c - p.a * p.a - p.b * p.b}$. The point $(${p.x}, ${p.y})$ lifts to $(${p.x}, ${p.y}, ${p.x * p.x + p.y * p.y})$. How far is its lift above the plane, vertically? Give a negative number if it's below.`,
      answer: { type: "number", value: (p) => (p.x - p.a) ** 2 + (p.y - p.b) ** 2 - p.c ** 2 },
      hints: [
        T`Compute the plane's height at $(x, y)$, and subtract it from $x^2 + y^2$.`,
        T`In general the difference is $(x - a)^2 + (y - b)^2 - r^2$, by completing the square. Is the sign what you'd expect?`,
      ],
      solution: (p) => { const v = (p.x - p.a) ** 2 + (p.y - p.b) ** 2 - p.c ** 2; return T`The height above the plane is $(x - a)^2 + (y - b)^2 - r^2 = ${v}$, the squared distance to the centre minus the squared radius. So the point is ${v < 0 ? "inside" : "outside"} the circle exactly because its lift is ${v < 0 ? "below" : "above"} the plane. That's the whole trick. An empty circle corresponds to a plane with every lifted point above it, so Delaunay triangles are the faces of a lower convex hull in 3D.`; },
      takeaway: "Height above the lifted plane equals squared distance to the centre minus squared radius, so circle tests become plane tests.",
      check: (p) => ({ value: p.x * p.x + p.y * p.y - (2 * p.a * p.x + 2 * p.b * p.y + p.c * p.c - p.a * p.a - p.b * p.b), tol: 1e-9 }),
    },

    {
      id: "closestpair",
      title: "Random order and the closest pair",
      level: 2,
      gen: (r) => ({ n: r.pick([1000, 100000]) }),
      prompt: (p) => T`To find the closest pair of $${N(p.n)}$ points, insert them in random order and keep a grid with cells of side equal to the current smallest distance. A new point is checked in $O(1)$ time. If it makes a new closest pair, the whole grid is rebuilt, costing $i$ operations at step $i$. About what is the expected total rebuilding cost?`,
      answer: { type: "number", approx: true, value: (p) => 2 * p.n, traps: [{ value: (p) => p.n * p.n, say: "That's if every step rebuilt. Random order makes rebuilds rare." }, { value: (p) => 2 * p.n * Math.log(p.n), say: T`That would be right if each step cost $\log n$, but the factor $i$ in the cost cancels with the $\frac2i$ chance.` }] },
      hints: [
        T`Look backwards at step $i$. Among the first $i$ points there's one closest pair. Which point, if inserted last, would have caused a rebuild?`,
        T`Only the two points of that pair, so the chance is at most $\frac2i$. Multiply by the cost $i$.`,
      ],
      solution: (p) => T`Step $i$ rebuilds with probability at most $\frac2i$ and then costs $i$, so its expected cost is at most $2$. Summing over the steps gives about $2n = ${N(2 * p.n)}$. So random order gives a linear-time closest pair algorithm, beating the $\Omega(n\log n)$ bound for comparison-based models because it can use a grid.`,
      takeaway: T`Backwards analysis cancels the cost $i$ of an update against its probability $\frac di$.`,
      check: (p, r) => {
        const n = 300; let total = 0; const R = 60;
        for (let t = 0; t < R; t++) {
          const pts = Array.from({ length: n }, () => [r(), r()]); let best = Infinity;
          for (let i = 1; i < n; i++) { let d = Infinity; for (let j = 0; j < i; j++) d = Math.min(d, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1])); if (d < best) { best = d; total += i + 1; } }
        }
        return { value: (total / R / n) * p.n, tol: 0.2 };
      },
    },

    {
      id: "sylvester",
      title: "Four random points in a triangle",
      level: 3,
      prompt: () => T`Pick $4$ independent uniform points in a triangle. A random triangle formed by $3$ such points has expected area $\frac1{12}$ of the whole triangle. What is the probability that the $4$ points are in convex position, so that all of them are hull vertices?`,
      answer: {
        type: "number",
        value: () => 2 / 3,
        traps: [
          { value: () => 11 / 12, say: T`That's the chance that a particular point is outside the triangle of the other three. Any of the four could be the one inside.` },
          { value: () => 25 / 36, say: "That's the answer for a square, where a random triangle has expected area 11/144." },
        ],
      },
      hints: [
        T`The points fail to be in convex position exactly when one of them lies inside the triangle formed by the other three.`,
        T`Those four events are disjoint and have equal probability. For the fourth point, the chance of landing inside triangle $ABC$ is its area as a fraction of the whole.`,
      ],
      solution: () => T`Given $A, B, C$, the point $D$ lands inside triangle $ABC$ with probability equal to its area fraction, so the overall chance is the expected fraction, $\frac1{12}$. Any one of the four can be the inside point, and these events are disjoint, so the failure probability is $4\cdot\frac1{12} = \frac13$. The answer is $\frac23$. This is Sylvester's four-point problem. Among convex shapes, triangles give the smallest probability and disks give the largest, $1 - \frac{35}{12\pi^2} \approx 0.70$.`,
      takeaway: "Linearity turns convex position into an expected area, which is the key step in Sylvester's four-point problem.",
      check: (p, r) => {
        const pick = () => { let x = r(), y = r(); if (x + y > 1) { x = 1 - x; y = 1 - y; } return [x, y]; };
        let ok = 0; const m = 100000;
        for (let t = 0; t < m; t++) {
          const q = [pick(), pick(), pick(), pick()];
          let inside = false;
          for (let i = 0; i < 4 && !inside; i++) { const o = q.filter((_, j) => j !== i); if (inTri(q[i], o[0], o[1], o[2])) inside = true; }
          if (!inside) ok++;
        }
        return { value: ok / m, tol: 0.02 };
      },
    },

    {
      id: "enclosing",
      title: "How often does the enclosing circle change?",
      level: 3,
      prompt: () => T`You insert $1000$ points in random order and keep the smallest circle enclosing the points so far. At most $3$ points determine that circle. After the first $3$ points are in, at most how many times do you expect the circle to change?`,
      answer: {
        type: "number", approx: true,
        value: () => { let s = 0; for (let i = 4; i <= 1000; i++) s += 3 / i; return s; },
        traps: [
          { value: () => 12, say: T`That's the count with $\frac2i$, for a planar LP or a closest pair. Here $3$ points define the answer.` },
          { value: () => 3, say: "That's the number of points that define the final circle. The circle changes many times on the way there." },
        ],
      },
      hints: [
        T`Run step $i$ backwards. The first $i$ points have one smallest circle, determined by at most $3$ of them. When did adding the $i$-th point change the circle?`,
        T`So the chance is at most $\frac3i$. Sum from $i = 4$ to $1000$, using $H_{1000} \approx 7.49$ and $H_3 \approx 1.83$.`,
      ],
      solution: () => T`The $i$-th point changed the circle only if removing it would change the circle, which needs it to be one of the at most $3$ that determine it. By symmetry the chance is at most $\frac3i$. The expected number of changes is at most $3(H_{1000} - H_3) \approx 3(7.49 - 1.83) \approx 17$. A thousand points, and the answer changes about $17$ times. Each change costs $O(i)$ to fix, so the total is linear, which is Welzl's algorithm.`,
      takeaway: T`Backwards analysis says updates happen with probability at most $d/i$, so only about $d\ln n$ of them happen in total.`,
    },
  ],
};
