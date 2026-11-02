import { fmtTex as N } from "../format.js?v=69f47122a36d";
import { controls, stats, div } from "../widgets.js?v=69f47122a36d";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";
const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return Math.round(c); };
const sauer = (n, d) => { let s = 0; for (let i = 0; i <= Math.min(n, d); i++) s += choose(n, i); return s; };

const W = 520, Ht = 300;
const inMask = (mask, i) => (mask >> i) & 1;

// Can this range family cut out exactly the points of `mask`? Returns a shape to draw, or null.
function cutRect(pts, mask) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  pts.forEach((p, i) => { if (inMask(mask, i)) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } });
  if (x0 === Infinity) return {};
  for (let i = 0; i < pts.length; i++) if (!inMask(mask, i) && pts[i][0] >= x0 && pts[i][0] <= x1 && pts[i][1] >= y0 && pts[i][1] <= y1) return null;
  return { rect: [x0, y0, x1, y1] };
}
function cutPlane(pts, mask) {
  const full = (1 << pts.length) - 1;
  if (mask === 0) return {};
  if (mask === full) return { all: true };
  for (let k = 0; k < 720; k++) {
    const th = (k * Math.PI) / 360, c = Math.cos(th), s = Math.sin(th);
    let inMax = -Infinity, outMin = Infinity;
    pts.forEach((p, i) => { const v = p[0] * c + p[1] * s; if (inMask(mask, i)) inMax = Math.max(inMax, v); else outMin = Math.min(outMin, v); });
    if (inMax < outMin) return { plane: [c, s, (inMax + outMin) / 2] };
  }
  return null;
}
function cutDisk(pts, mask, scale = 1) {
  const full = (1 << pts.length) - 1;
  if (mask === 0) return {};
  if (mask === full) return { all: true };
  const nx = 40, ny = 30;
  for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
    const cx = ((-1.5 + (4 * a) / (nx - 1)) * W) * scale, cy = ((-1.5 + (4 * b) / (ny - 1)) * Ht) * scale;
    let inMax = -Infinity, outMin = Infinity;
    for (let i = 0; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - cx, pts[i][1] - cy); if (inMask(mask, i)) { if (d > inMax) inMax = d; } else if (d < outMin) outMin = d; if (inMax >= outMin) break; }
    if (inMax < outMin) return { disk: [cx, cy, (inMax + outMin) / 2] };
  }
  return null;
}
const FAM = {
  rect: { name: "Rectangles", d: 4, cut: cutRect },
  plane: { name: "Halfplanes", d: 3, cut: cutPlane },
  disk: { name: "Disks", d: 3, cut: cutDisk },
};
const label = (mask, n) => { let s = ""; for (let i = 0; i < n; i++) if (inMask(mask, i)) s += "ABCDEF"[i]; return s || "∅"; };

export default {
  id: "vcdim",
  name: "VC dimension and incidences",
  short: "VC & incidences",
  area: "geom",
  blurb: "How simple shapes limit what they can cut out, why small samples suffice, and how the crossing lemma bounds point-line incidences.",
  seeAlso: ["compgeom", "mwu", "linearity"],
  learn: {
    intro: T`Geometry limits combinatorics, and this topic is about two ways of measuring that.

    The **VC dimension** of a family of sets is the size of the largest point set it can **shatter**, meaning that the family cuts out every one of its subsets. It's a single number that measures complexity. If it's $d$, then **Sauer–Shelah** says the family cuts out only $O(n^d)$ subsets of any $n$ points, far fewer than $2^n$. So a union bound over the family works, and a random sample of size depending only on $d$ and the accuracy represents every set in the family at once. That's the basis of $\epsilon$-nets in geometry and of PAC learning.

    **Incidences** ask how many times $n$ points can lie on $m$ lines. Two points determine a line, which already limits the count, but the plane gives more. The **crossing lemma** says that a graph with many edges must have many crossings, with a one-line proof from Euler's formula and random sampling. **Szemerédi–Trotter** follows from it in a few lines, and bounds incidences by $O(n^{2/3}m^{2/3} + n + m)$.`,
    facts: [
      { name: "VC dimension", tex: T`$$\begin{gathered} \mathrm{VC}(\mathcal F) = \max\{|S| : \mathcal F \text{ shatters } S\} \\ \text{shatters} \iff \text{every } T \subseteq S \text{ is } S \cap F \text{ for some } F \end{gathered}$$`, when: "A lower bound needs one set that gets shattered. An upper bound must rule out every set of the next size." },
      { name: "Sauer–Shelah", tex: T`$$\begin{gathered} \#\{S \cap F : F \in \mathcal F\} \\ \le \sum_{i \le d}\binom ni \le \Big(\frac{en}{d}\Big)^d \end{gathered}$$`, when: T`For any set $S$ of $n$ points and VC dimension $d$. It's a polynomial in $n$, which is what makes a union bound work.` },
      { name: "Halfspaces and Radon", tex: T`$$\mathrm{VC}(\text{halfspaces in } \R^d) = d + 1$$`, when: T`Radon's theorem says any $d + 2$ points in $\R^d$ split into two parts with intersecting convex hulls, and no halfspace can separate those parts.` },
      { name: T`$\epsilon$-nets`, tex: T`$$\begin{gathered} \text{sample size } O\Big(\frac d\epsilon\log\frac1\epsilon\Big) \\ \implies \text{it hits every range of measure} \ge \epsilon \end{gathered}$$`, when: "Haussler and Welzl. The size doesn't depend on the number of points. It's the combinatorial core of geometric set cover and of learning from samples." },
      { name: "Crossing lemma", tex: T`$$\operatorname{cr}(G) = \Omega\Big(\frac{m^3}{n^2}\Big) \quad \text{for } m \ge 4n$$`, when: T`For any drawing of a graph with $n$ vertices and $m$ edges in the plane. Compare it with Euler's bound of about $m - 3n$.` },
      { name: "Szemerédi–Trotter", tex: T`$$I(P, L) = O\big(|P|^{2/3}|L|^{2/3} + |P| + |L|\big)$$`, when: "Incidences between points and lines in the plane. A grid of points and a suitable family of lines shows that it's tight." },
    ],
    sections: [
      {
        title: "Worked example, shattering with halfplanes",
        body: T`Take halfplanes in the plane, and find their VC dimension.

        <ul>
          <li><b>Lower bound.</b> Take any $3$ points that aren't on a line. Any subset of them can be cut off by a line, including the empty set and all three. So the dimension is at least $3$.</li>
          <li><b>Upper bound, convex position.</b> If $4$ points form a convex quadrilateral, the two diagonals cross. A halfplane containing one diagonal's endpoints contains the crossing point, so it can't avoid the other diagonal entirely. So the subset made of one diagonal's endpoints can't be cut out.</li>
          <li><b>Upper bound, otherwise.</b> If one point lies inside the triangle of the other three, a halfplane containing those three also contains it, because halfplanes are convex.</li>
        </ul>

        So the VC dimension is exactly $3$. Both cases of the upper bound are instances of Radon's theorem, and that's why $d + 2$ points are never shattered in $\R^d$. Sauer–Shelah then says that halfplanes cut out at most $1 + 4 + 6 + 4 = 15$ of the $16$ subsets of $4$ points, and in convex position the true count is $14$.`,
      },
      {
        title: "Why Sauer–Shelah holds",
        body: T`A neat form of the proof is Pajor's lemma, which says that a family of subsets of $S$ shatters at least as many sets as it has members. Since all shattered sets have size at most $d$, there are at most $\sum_{i\le d}\binom ni$ of them, and that's the bound.

        The lemma is by induction on $n$. Pick a point $x$. Split the family into the sets containing $x$, called $\mathcal F_1$, and those without it, called $\mathcal F_0$, and view each as a family on the other $n - 1$ points. By induction, each shatters at least as many sets as it has members. A set shattered by only one of them is still shattered by the whole family. A set $T$ shattered by both gives two sets shattered by the whole family, $T$ and $T \cup \{x\}$. So the counts add, and the family shatters at least $|\mathcal F_0| + |\mathcal F_1|$ sets.`,
      },
      {
        title: T`Why a small random sample is an $\epsilon$-net`,
        body: T`Call a range heavy if it contains at least an $\epsilon$ fraction of the points. You want a sample that hits every heavy range, and the theorem takes three steps to build up.

        <b>Finitely many ranges.</b> A sample of $s$ independent points misses one heavy range with probability at most $(1 - \epsilon)^s \le e^{-\epsilon s}$. With $m$ ranges, a union bound gives failure probability at most $me^{-\epsilon s}$, so $s = \frac1\epsilon\ln\frac m\delta$ points suffice.

        <b>Infinitely many ranges, but few patterns.</b> There are infinitely many disks, but on $n$ points they only cut out distinct subsets, and Sauer–Shelah says there are at most about $n^d$ of those. Using that count as $m$ gives $s = \frac1\epsilon\big(d\ln n + \ln\frac1\delta\big)$. That's already small, but it still grows with $n$.

        <b>Double sampling removes $n$.</b> Draw a second sample $T$ of the same size. If some heavy range misses the first sample $S$, that range very likely gets at least $\frac{\epsilon s}{2}$ points of $T$, by Chebyshev once $\epsilon s \ge 8$. So it's enough to bound the chance that some range has no point of $S$ but at least $\frac{\epsilon s}{2}$ points of $T$.

        Now look only at the $2s$ points of $S \cup T$, and think of the split into $S$ and $T$ as random. The ranges cut out at most $\big(\frac{2es}{d}\big)^d$ patterns on these points. For one pattern with $k \ge \frac{\epsilon s}{2}$ points, a random split puts all $k$ of them in $T$ with probability at most $2^{-k}$. A union bound over the patterns gives failure probability at most $2\big(\frac{2es}{d}\big)^d2^{-\epsilon s/2}$, which is small once $s$ is a large multiple of $\frac d\epsilon\log\frac d\epsilon$. The points outside the two samples never entered the count, and that's why $n$ disappears.

        Replacing the last step with a Chernoff bound gives $\epsilon$-approximations. Those are samples where every range's share of the sample is within $\epsilon$ of its true share, and they need about $\frac1{\epsilon^2}\big(d + \log\frac1\delta\big)$ points, up to constants.`,
      },
      {
        title: T`Worked example, a net for rectangles`,
        body: T`Take axis-aligned rectangles, with $d = 4$, and aim for $\epsilon = 1\%$ on any number of points.

        <ul>
          <li>The Chebyshev step needs $\epsilon s \ge 8$, so $s \ge 800$.</li>
          <li>Try $s = 15000$. On the $30000$ points of the two samples, rectangles cut out at most $\big(\frac{2e\cdot15000}{4}\big)^4 \approx 20400^4 \approx 1.7\times10^{17}$ patterns.</li>
          <li>A pattern with at least $\frac{\epsilon s}{2} = 75$ points lands entirely in $T$ with probability at most $2^{-75} \approx 2.6\times10^{-23}$.</li>
          <li>So the sample fails with probability at most $2\cdot1.7\times10^{17}\cdot2.6\times10^{-23} \approx 10^{-5}$.</li>
        </ul>

        So $15000$ random points hit every rectangle holding $1\%$ of the data, whether there are a million points or a trillion. The constants in this proof are loose, and sharper analyses need fewer points, but the shape $\frac d\epsilon\log\frac1\epsilon$ is right. Halving to $s = 7500$ makes this bound useless, because $2^{-37.5}$ no longer beats the number of patterns.`,
      },
      {
        title: "Crossing lemma and incidences",
        body: T`<b>The crossing lemma.</b> A planar graph has at most $3n - 6$ edges, and deleting one edge per crossing makes any drawing planar, so $\operatorname{cr}(G) \ge m - 3n$. That's weak on its own. The trick is to apply it to a random induced subgraph. Keep each vertex with probability $p$, and take expectations. Vertices scale by $p$, edges by $p^2$ and crossings by $p^4$, since a crossing needs all four endpoints to survive. Choosing $p$ well gives $\operatorname{cr}(G) = \Omega(m^3/n^2)$.

        <b>Szemerédi–Trotter.</b> Make a graph from the points and lines (Székely's proof). The vertices are the points, and consecutive points on a line are joined by an edge. A line with $k$ points gives $k - 1$ edges, so the graph has about $I$ edges. Two lines cross at most once, so there are at most $\binom{|L|}{2}$ crossings. The crossing lemma then gives $\frac{I^3}{|P|^2} \lesssim |L|^2$, and that's $I \lesssim |P|^{2/3}|L|^{2/3}$.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Shattering is existential.</b> The VC dimension is at least $d$ if some set of $d$ points is shattered, not every set. Three points on a line aren't shattered by halfplanes, but the dimension is still $3$.</li>
          <li><b>The upper bound is universal.</b> To show that it's less than $d$, you have to rule out every configuration of $d$ points.</li>
          <li><b>Parameters don't always give VC dimension.</b> It's often close to the number of parameters, but not always. The family of sets $\{x : \sin(tx) > 0\}$ has one parameter and infinite VC dimension.</li>
          <li><b>Szemerédi–Trotter needs the plane's structure.</b> Over finite fields, or with curves that intersect many times, the bound changes. The proof used that two lines meet at most once.</li>
          <li><b>Constants in the crossing lemma.</b> The condition $m \ge 4n$ is needed. For sparse graphs the number of crossings can be zero.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Try to shatter some points",
      caption: T`Drag the points, then pick a family of shapes. Each chip is a subset of the points. A faded chip is one this family can't cut out, and tapping a chip shows the shape that does the cutting when one exists. Rectangles can shatter the diamond of $4$ points, and you'll see that $5$ points are never shattered.`,
      mount(el) {
        let fam = "rect", n = 4, sel = 0b0101, drag = -1, last = 0;
        const start = [[260, 40], [440, 150], [260, 260], [80, 150], [170, 100], [350, 200]];
        let pts = start.slice(0, n).map((p) => p.slice());
        controls(el, [
          { id: "f", type: "seg", label: "shapes", options: [["rect", "Rectangles"], ["plane", "Halfplanes"], ["disk", "Disks"]], value: fam },
          { id: "add", type: "button", label: "Add a point", onClick: () => { if (n < 6) { pts.push(start[n].slice()); n++; sel &= (1 << n) - 1; update(); } } },
          { id: "rem", type: "button", label: "Remove a point", onClick: () => { if (n > 2) { pts.pop(); n--; sel &= (1 << n) - 1; update(); } } },
        ], (v) => { fam = v.f; update(); });
        const box = div(el, "");
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", `0 0 ${W} ${Ht}`);
        svg.setAttribute("class", "pic");
        svg.style.touchAction = "none";
        svg.style.border = "1px solid var(--line)";
        svg.style.borderRadius = "12px";
        box.appendChild(svg);
        const chips = div(el, "");
        chips.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;margin:12px 0";
        const st = stats(el, [{ id: "c", label: "Subsets cut out" }, { id: "s", label: "Shattered?" }, { id: "b", label: "Sauer–Shelah bound" }]);
        let results = [];
        function compute() { results = Array.from({ length: 1 << n }, (_, m) => FAM[fam].cut(pts, m)); }
        function paint() {
          const shape = results[sel];
          let h = "";
          if (shape && shape.rect) { const [a, b, c, d] = shape.rect; h += `<rect x="${a - 14}" y="${b - 14}" width="${c - a + 28}" height="${d - b + 28}" rx="4" style="fill:color-mix(in srgb, var(--s1) 18%, transparent);stroke:var(--s1);stroke-width:2"/>`; }
          if (shape && shape.disk) { const [a, b, c] = shape.disk; h += `<circle cx="${a}" cy="${b}" r="${c}" style="fill:color-mix(in srgb, var(--s1) 18%, transparent);stroke:var(--s1);stroke-width:2"/>`; }
          if (shape && shape.all) h += `<rect x="0" y="0" width="${W}" height="${Ht}" style="fill:color-mix(in srgb, var(--s1) 18%, transparent)"/>`;
          if (shape && shape.plane) {
            const [c, s, t] = shape.plane, px = c * t, py = s * t, far = 3000;
            const a = [px - s * far, py + c * far], b = [px + s * far, py - c * far], a2 = [a[0] - c * far, a[1] - s * far], b2 = [b[0] - c * far, b[1] - s * far];
            h += `<polygon points="${a.join(",")} ${b.join(",")} ${b2.join(",")} ${a2.join(",")}" style="fill:color-mix(in srgb, var(--s1) 18%, transparent);stroke:var(--s1);stroke-width:2"/>`;
          }
          pts.forEach((p, i) => {
            const on = inMask(sel, i);
            h += `<circle cx="${p[0]}" cy="${p[1]}" r="13" style="fill:${on ? "var(--s1)" : "var(--card)"};stroke:var(--ink-2);stroke-width:1.8"/><text x="${p[0]}" y="${p[1] + 5}" text-anchor="middle" style="pointer-events:none;font-weight:700${on ? ";fill:#fff" : ""}">${"ABCDEF"[i]}</text>`;
          });
          svg.innerHTML = h;
          chips.innerHTML = "";
          results.forEach((r, m) => {
            const b = document.createElement("button");
            b.type = "button";
            b.className = `chip${m === sel ? " on" : ""}`;
            b.textContent = label(m, n);
            if (!r) { b.style.opacity = "0.35"; b.style.textDecoration = "line-through"; }
            b.addEventListener("click", () => { sel = m; paint(); });
            chips.appendChild(b);
          });
          const c = results.filter(Boolean).length, all = 1 << n;
          st.update({ c: `${c} of ${all}`, s: c === all ? "Yes" : "No", b: `${sauer(n, FAM[fam].d)} (d = ${FAM[fam].d})` });
        }
        function update() { compute(); paint(); }
        const toSvg = (e) => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
        svg.addEventListener("pointerdown", (e) => {
          const p = toSvg(e);
          let best = -1, bd = 30;
          pts.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = i; } });
          drag = best;
          if (drag >= 0) { try { svg.setPointerCapture(e.pointerId); } catch { /* the drag still works inside the picture */ } }
        });
        svg.addEventListener("pointermove", (e) => {
          if (drag < 0) return;
          const p = toSvg(e);
          pts[drag] = [Math.max(14, Math.min(W - 14, p[0])), Math.max(14, Math.min(Ht - 14, p[1]))];
          const now = Date.now();
          if (now - last > 60) { last = now; update(); } else paint();
        });
        const end = () => { if (drag >= 0) { drag = -1; update(); } };
        svg.addEventListener("pointerup", end);
        svg.addEventListener("pointercancel", end);
        update();
      },
    },
    thumbs: [
      T`To bound a VC dimension from above, split into cases by the shape of the points, and find a subset you can't cut out in each.`,
      T`Once a family has finite VC dimension, a union bound over it costs only a factor polynomial in $n$.`,
      T`To amplify a weak inequality, apply it to a random subgraph and choose the sampling probability at the end.`,
      T`To count incidences or repeated distances, turn them into a graph drawn in the plane and apply the crossing lemma.`,
    ],
    uses: [
      T`<b>Learning theory.</b> A class of VC dimension $d$ can be PAC-learned from about $\frac d\epsilon\log\frac1\epsilon$ examples, and the fundamental theorem of learning says that finite VC dimension is equivalent to learnability.`,
      T`<b>Geometric algorithms.</b> $\epsilon$-nets give constant-factor approximations to geometric hitting set and set cover (Brönnimann and Goodrich).`,
      T`<b>Combinatorics.</b> Szemerédi–Trotter gives bounds on unit distances, on repeated angles and on sum-product problems.`,
      T`<b>Data analysis.</b> Random samples that approximate all ranges at once give small summaries for range counting queries.`,
    ],
  },

  problems: [
    {
      id: "rectvc",
      title: "The VC dimension of rectangles",
      level: 1,
      prompt: () => T`What is the VC dimension of axis-aligned rectangles in the plane?`,
      answer: { type: "number", int: true, value: () => 4, traps: [{ value: () => 3, say: T`Three is what halfplanes get. Try the four corners of a diamond, which rectangles can do better with.` }, { value: () => 5, say: "Check any 5 points. Take the leftmost, rightmost, top and bottom ones, and ask whether a rectangle can contain those and miss the fifth." }] },
      hints: [
        T`For the lower bound, try $4$ points arranged as a diamond, one at each compass direction.`,
        T`For the upper bound, take any $5$ points. A rectangle containing the leftmost, rightmost, topmost and bottommost points contains all of their bounding box.`,
      ],
      solution: () => T`The diamond is shattered, because each subset's bounding box misses the other points. With $5$ points, pick an extreme point in each of the four directions. There's at least one point left over, and it lies in the bounding box of the four. So those four can't be cut out without it. The answer is $4$, one for each side of the rectangle, which matches the number of parameters here.`,
      takeaway: "Rectangles have VC dimension 4. Four extreme points always trap a fifth one.",
      check: (p, r) => {
        const diamond = [[260, 40], [440, 150], [260, 260], [80, 150]];
        for (let m = 0; m < 16; m++) if (!cutRect(diamond, m)) return { value: -1, tol: 0 };
        for (let t = 0; t < 300; t++) {
          const q = Array.from({ length: 5 }, () => [r() * 500, r() * 300]);
          let all = true;
          for (let m = 0; m < 32 && all; m++) if (!cutRect(q, m)) all = false;
          if (all) return { value: 5, tol: 0 };
        }
        return { value: 4, tol: 1e-9 };
      },
    },

    {
      id: "halfspace",
      title: "Halfspaces in high dimension",
      level: 1,
      gen: (r) => ({ d: r.pick([2, 3, 10, 100]) }),
      prompt: (p) => T`What is the VC dimension of halfspaces in $\R^{${p.d}}$?`,
      answer: { type: "number", int: true, value: (p) => p.d + 1, traps: [{ value: (p) => p.d, say: T`That's for halfspaces through the origin. A general halfspace has one more parameter, its offset.` }] },
      hints: [T`The origin and the $d$ standard basis vectors can be shattered. And Radon's theorem rules out $d + 2$ points.`],
      solution: (p) => T`The $${p.d + 1}$ points made of the origin and the basis vectors are shattered. For any subset, a suitable linear function is positive on it and negative on the rest. By Radon's theorem, any $${p.d + 2}$ points split into two parts with intersecting hulls, and no halfspace separates those. So the VC dimension is $${p.d + 1}$, which is the number of parameters of a halfspace up to scaling.`,
      takeaway: T`Halfspaces in $\R^d$ have VC dimension $d + 1$, by Radon's theorem.`,
      followups: [
        {
          id: "homogeneous",
          title: "Only through the origin",
          teaser: "Remove the offset.",
          level: 2,
          gen: (r, parent) => parent,
          prompt: (p) => T`What is the VC dimension of halfspaces in $\R^{${p.d}}$ whose boundary passes through the origin?`,
          answer: { type: "number", int: true, value: (p) => p.d },
          hints: [T`The basis vectors are still shattered. Now take any $d + 1$ points, which are linearly dependent, and look at the signs of the coefficients.`],
          solution: (p) => T`The $${p.d}$ basis vectors are shattered, by the sign pattern of the normal vector. Any $${p.d + 1}$ vectors satisfy $\sum_ic_ix_i = 0$ with some $c_i \ne 0$. Suppose a normal $w$ had $w^\top x_i > 0$ for $c_i > 0$ and $w^\top x_i \le 0$ for $c_i \le 0$. Then $0 = \sum_ic_iw^\top x_i > 0$ whenever some $c_i$ is positive, a contradiction. So that pattern can't be cut out, and the VC dimension is $${p.d}$.`,
          takeaway: T`Homogeneous halfspaces have VC dimension $d$, and linear dependence is the obstruction.`,
        },
      ],
    },

    {
      id: "sauer",
      title: "How many subsets can be cut out?",
      level: 2,
      gen: (r) => r.pick([{ d: 2, n: 10 }, { d: 3, n: 10 }, { d: 2, n: 100 }]),
      prompt: (p) => T`A family of sets has VC dimension $${p.d}$. What is the largest number of different subsets of $${p.n}$ points that it can cut out, according to Sauer–Shelah?`,
      answer: { type: "number", int: true, value: (p) => sauer(p.n, p.d), traps: [{ value: (p) => 2 ** p.n, say: "That's all subsets, which would mean the set is shattered." }, { value: (p) => choose(p.n, p.d), say: "You also need the smaller subset sizes. The sum runs over every size up to d." }] },
      hints: [T`The bound is $\sum_{i\le d}\binom ni$.`],
      solution: (p) => T`$\sum_{i\le${p.d}}\binom{${p.n}}{i} = ${N(sauer(p.n, p.d))}$, compared with $2^{${p.n}}$ subsets in all. Having finite VC dimension doesn't just remove a few subsets, it changes the count from exponential to polynomial. That's what makes a union bound over an infinite family possible.`,
      takeaway: "Finite VC dimension drops the number of cut-out subsets from exponential to polynomial.",
      check: (p) => { let s = 0; for (let m = 0; m < 2 ** Math.min(p.n, 12); m++) { let c = 0, x = m; while (x) { c += x & 1; x >>>= 1; } if (c <= p.d) s++; } return { value: p.n <= 12 ? s : sauer(p.n, p.d), tol: 1e-9 }; },
      followups: [
        {
          id: "intervals",
          title: "Intervals meet the bound",
          teaser: "A family that's exactly tight.",
          level: 1,
          gen: (r) => ({ n: r.pick([10, 20]) }),
          prompt: (p) => T`Intervals on a line have VC dimension $2$. Exactly how many different subsets of $${p.n}$ points on a line can intervals cut out?`,
          answer: { type: "number", int: true, value: (p) => (p.n * (p.n + 1)) / 2 + 1 },
          hints: [T`A nonempty subset that an interval cuts out is a run of consecutive points. Count the runs by choosing the first and last points, then add the empty set.`],
          solution: (p) => T`There are $\binom{${p.n}}{2} + ${p.n}$ runs of consecutive points, plus the empty set, for a total of $${(p.n * (p.n + 1)) / 2 + 1}$. This equals $\binom{${p.n}}{0} + \binom{${p.n}}{1} + \binom{${p.n}}{2}$ exactly, so Sauer–Shelah is tight for intervals.`,
          takeaway: "Intervals meet the Sauer–Shelah bound exactly.",
        },
      ],
    },

    {
      id: "enet",
      title: "Does the sample depend on the data size?",
      level: 2,
      prompt: () => T`You have a huge set of points in the plane, and you want a random sample that contains a point from every disk holding at least $1\%$ of the points. How does the required sample size depend on the number of points?`,
      answer: {
        type: "choice",
        options: () => ["It doesn't. It depends only on the VC dimension and the 1%", "It grows like log n", "It grows like the square root of n", "It's a fixed fraction of n"],
        correct: () => 0,
        why: [null, T`A union bound over all $n$ points would suggest this, but the double-sampling proof removes $n$ entirely.`, "This would be far too many. An epsilon-net of constant size exists.", "Even a fraction as small as 1% of the points is far more than needed for a large data set."],
      },
      hints: [T`The $\epsilon$-net theorem gives $O\big(\frac d\epsilon\log\frac1\epsilon\big)$ points. Which of those parameters depends on $n$?`],
      solution: () => T`The sample size is $O\big(\frac d\epsilon\log\frac1\epsilon\big)$, with $d = 3$ for disks and $\epsilon = 0.01$, whatever $n$ is. So a few thousand points suffice for a billion points or a trillion. It's the same reason a poll's accuracy depends on the sample size rather than on the population.`,
      takeaway: T`An $\epsilon$-net's size depends only on the VC dimension and $\epsilon$, not on the size of the data.`,
    },

    {
      id: "incidencebounds",
      title: "Two bounds on incidences",
      level: 2,
      prompt: () => T`Take $n = 10^6$ points and $n$ lines in the plane. Two points determine one line, and Cauchy–Schwarz turns that into a bound of about $n^{3/2}$ incidences. Szemerédi–Trotter gives about $n^{4/3}$. Ignoring constants, how many times smaller is the second bound?`,
      answer: { type: "number", value: () => 10, traps: [{ value: () => 100, say: T`Check the exponent. The ratio is $n^{3/2 - 4/3} = n^{1/6}$.` }] },
      hints: [T`The ratio is $n^{3/2}/n^{4/3} = n^{1/6}$, and $(10^6)^{1/6} = 10$.`],
      solution: () => T`$n^{3/2 - 4/3} = n^{1/6} = 10$, that is $10^9$ against $10^8$. The first bound holds for any incidence structure with no $2 \times 2$ pattern, and finite projective planes attain it. So it can't be improved without using something special about the real plane, and that's what Szemerédi–Trotter uses.`,
      takeaway: T`Szemerédi–Trotter beats the counting bound by $n^{1/6}$, using more than the fact that two points determine a line.`,
      followups: [
        {
          id: "richlines",
          title: "Lines through many points",
          teaser: "How many lines can be rich?",
          level: 2,
          prompt: () => T`Of the lines through $n = 10^6$ points, how many can contain at least $k = 100$ points? Counting pairs gives at most about $\frac{n^2}{k^2}$. Szemerédi–Trotter gives about $\frac{n^2}{k^3}$ for this range of $k$. Ignoring constants, how many times smaller is that?`,
          answer: { type: "number", value: () => 100 },
          hints: [T`The ratio of the two bounds is $k$.`],
          solution: () => T`$\frac{n^2/k^2}{n^2/k^3} = k = 100$, that is $10^8$ against $10^6$ lines. To derive the second bound, say $L$ lines each have at least $k$ points, so $Lk \lesssim n^{2/3}L^{2/3}$, which rearranges to $L \lesssim \frac{n^2}{k^3}$. The grid shows it's tight, so rich lines really are this rare.`,
          takeaway: T`At most about $\frac{n^2}{k^3}$ lines contain $k$ or more of $n$ points.`,
        },
      ],
    },

    {
      id: "crossing",
      title: "Amplifying Euler's bound",
      level: 3,
      prompt: () => T`A graph with $n = 1000$ vertices and $m = 16000$ edges is drawn in the plane. Euler's formula gives at least $m - 3n = 13000$ crossings. Now apply that same bound to the random subgraph that keeps each vertex with probability $p$, then choose the best $p$ using $p = \frac{4n}{m}$. What lower bound on the crossings do you get, up to rounding?`,
      answer: {
        type: "number", approx: true,
        value: () => (16000 ** 3) / (64 * 1000 ** 2),
        traps: [
          { value: () => 13000, say: "That's the bound before sampling. The point of sampling is that crossings shrink much faster than edges." },
          { value: () => 16000 ** 3 / 1000 ** 2, say: T`You need the constant. The optimum is $\frac{m^3}{64n^2}$, not $\frac{m^3}{n^2}$.` },
        ],
      },
      hints: [
        T`A vertex survives with probability $p$, an edge with $p^2$ and a crossing with $p^4$, since a crossing involves $4$ distinct vertices. Taking expectations in $\operatorname{cr} \ge m - 3n$ gives $p^4c \ge p^2m - 3pn$.`,
        T`So $c \ge \frac{m}{p^2} - \frac{3n}{p^3}$. Substitute $p = \frac{4n}{m} = \frac14$.`,
      ],
      solution: () => T`With $p = \tfrac14$, $c \ge 16\cdot16000 - 64\cdot3000 = 256000 - 192000 = 64000$. In general, $p = \frac{4n}{m}$ gives $c \ge \frac{m^3}{16n^2} - \frac{3m^3}{64n^2} = \frac{m^3}{64n^2}$. So sampling turns a weak bound, $13000$, into a stronger one, $64000$, and for dense graphs the gain is enormous. The inequality didn't change at all, only where it was applied. This proof, by Chazelle, Sharir and Welzl, is one of the best examples of the probabilistic method amplifying a simple bound.`,
      takeaway: T`Sampling amplifies $\operatorname{cr} \ge m - 3n$ to $\operatorname{cr} \ge \frac{m^3}{64n^2}$, because crossings shrink by $p^4$ and edges only by $p^2$.`,
      check: () => { const n = 1000, m = 16000; let best = 0; for (let i = 1; i <= 1000; i++) { const p = i / 1000; best = Math.max(best, m / p ** 2 - (3 * n) / p ** 3); } return { value: best, tol: 0.2 }; },
    },

    {
      id: "disks",
      title: "The VC dimension of disks",
      level: 3,
      prompt: () => T`The lifting map $(x, y) \mapsto (x, y, x^2 + y^2)$ turns disks in the plane into halfspaces in $\R^3$, whose VC dimension is $4$. So disks have VC dimension at most $4$. What is the actual VC dimension of disks in the plane?`,
      answer: {
        type: "number", int: true,
        value: () => 3,
        traps: [{ value: () => 4, say: T`The lift is only an upper bound. Disks are just the halfspaces below a plane, and four points may not reach all the patterns. Try the two diagonals of a convex quadrilateral.` }],
      },
      hints: [
        T`$3$ points in general position can be shattered. For $4$ points, either one lies in the triangle of the others, which a convex shape can't handle, or they're in convex position.`,
        T`In convex position, suppose one disk contains the endpoints of one diagonal and misses the other's, and a second disk does the reverse. Think about how many times the two boundary circles have to cross.`,
      ],
      solution: () => T`Three points are shattered. With $4$ points where one is inside the triangle of the others, convexity rules out the outer three alone. In convex position $ABCD$, suppose disk $D_1$ contains $A, C$ and misses $B, D$, and disk $D_2$ contains $B, D$ and misses $A, C$. Segment $AC$ lies in $D_1$ and segment $BD$ lies in $D_2$, and these segments cross. Following the quadrilateral's boundary, the points alternate between the two disks, which forces the two circles to cross at least $4$ times. Two circles cross at most twice, so this is impossible. So the VC dimension is $3$. The lift gave a true bound that wasn't tight, because only one side of each plane is a disk.`,
      takeaway: "Disks have VC dimension 3. Two circles cross at most twice, which rules out the alternating pattern.",
      check: (p, r) => {
        const tri = [[100, 60], [420, 80], [260, 260]];
        for (let m = 0; m < 8; m++) if (!cutDisk(tri, m)) return { value: -1, tol: 0 };
        for (let t = 0; t < 12; t++) {
          const q = Array.from({ length: 4 }, () => [r() * 500, r() * 300]);
          let all = true;
          for (let m = 0; m < 16 && all; m++) if (!cutDisk(q, m)) all = false;
          if (all) return { value: 4, tol: 0 };
        }
        return { value: 3, tol: 1e-9 };
      },
    },

    {
      id: "sumproduct",
      title: "Sums or products must be large",
      level: 3,
      prompt: () => T`Let $A$ be a set of $n$ positive real numbers. The sets $A + A$ and $A\cdot A$ can't both be small. Elekes used Szemerédi–Trotter to prove that $\max(|A + A|, |A\cdot A|) \gtrsim n^c$. What exponent $c$ does the argument give?`,
      answer: {
        type: "number",
        value: () => 5 / 4,
        traps: [
          { value: () => 1, say: "That's the trivial bound, since each of the two sets already has at least n elements." },
          { value: () => 4 / 3, say: "That's the exponent in the incidence bound for n points and n lines. Here the numbers of points and lines are different." },
          { value: () => 2, say: "That's the conjecture of Erdős and Szemerédi, up to a small loss in the exponent. It's still open." },
        ],
      },
      hints: [
        T`Take the point set $P = (A + A)\times(A\cdot A)$, and the $n^2$ lines $y = a(x - b)$ with $a, b \in A$.`,
        T`Each line contains the $n$ points $(b + c, ac)$ for $c \in A$, so there are at least $n^3$ incidences. Feed $|L| = n^2$ and $I \ge n^3$ into $I \lesssim |P|^{2/3}|L|^{2/3}$.`,
      ],
      solution: () => T`The bound says $n^3 \lesssim |P|^{2/3}n^{4/3}$, so $|P|^{2/3} \gtrsim n^{5/3}$ and $|P| \gtrsim n^{5/2}$. Since $|P| = |A + A|\cdot|A\cdot A|$, the larger of the two is at least $n^{5/4}$. (The other terms in Szemerédi–Trotter only matter when $|P|$ is already larger.) So an arithmetic statement falls to a geometric one, by choosing the right points and lines. The conjecture is that the exponent can be pushed up to nearly $2$.`,
      takeaway: "Elekes's argument turns sums and products into a point-line incidence problem, which gives exponent 5/4.",
      check: () => { const n = 1e6, I = n ** 3, L = n ** 2, P = (I / L ** (2 / 3)) ** 1.5; return { value: Math.log(Math.sqrt(P)) / Math.log(n), tol: 1e-6 }; },
    },

    {
      id: "netcount",
      title: "A hitting set by flipping coins",
      level: 2,
      prompt: () => T`A million points lie in the plane, and you want a small set of them that hits every disk containing at least $1\%$ of the points. Two disks that contain the same points count as the same range, and disks have VC dimension $3$. Count the ranges with Sauer–Shelah and take a union bound over them. How many random sample points make the failure probability at most $1\%$?`,
      answer: {
        type: "number", approx: true,
        value: () => Math.log(sauer(1e6, 3) / 0.01) / 0.01,
        traps: [{ value: () => Math.log(1e6 / 0.01) / 0.01, say: T`That counts one range per point. Disks can cut out about $\frac{n^3}{6}$ different subsets of $n$ points.` }],
      },
      hints: [
        T`A sample of $s$ points misses one heavy range with probability at most $(1 - 0.01)^s \le e^{-0.01s}$.`,
        T`Sauer–Shelah allows at most about $\binom n3 \approx \frac{n^3}{6} \approx 1.7\times10^{17}$ ranges. Solve $1.7\times10^{17}\cdot e^{-0.01s} \le 0.01$.`,
      ],
      solution: () => T`You need $s \ge 100\ln\big(1.7\times10^{19}\big) \approx 100\cdot44.3 \approx 4430$. The sample hits every heavy disk, so it's a hitting set of about $4400$ points, found by flipping coins and with no search at all. The logarithm of the number of ranges is $3\ln n$ plus a constant, which is why this bound still depends on $n$.`,
      takeaway: T`Sauer–Shelah turns infinitely many ranges into about $n^d$ patterns, so a union bound needs $\frac1\epsilon\big(d\ln n + \ln\frac1\delta\big)$ samples.`,
      check: () => ({ value: Math.log(sauer(1e6, 3) / 0.01) / -Math.log(0.99), tol: 0.02 }),
      followups: [
        {
          id: "netcountbig",
          title: "A million times more points",
          teaser: "How does the bound grow with n?",
          level: 2,
          prompt: () => T`Now there are $10^{12}$ points instead of $10^6$, with everything else the same. How many sample points does the same union bound ask for?`,
          answer: { type: "number", approx: true, value: () => Math.log(sauer(1e12, 3) / 0.01) / 0.01 },
          hints: [T`Multiplying $n$ by $10^6$ adds $3\ln10^6 \approx 41.4$ to the logarithm of the number of ranges.`],
          solution: () => T`The logarithm grows from about $44.3$ to about $85.7$, so the sample grows to about $8570$ points. That's slow growth, but it never stops. Double sampling gives a bound that doesn't grow with $n$ at all. Its constants are worse, so it only wins at astronomical sizes, but sharper analyses keep the independence from $n$ with much better constants.`,
          takeaway: T`A union bound over patterns grows like $\log n$, and double sampling removes even that.`,
          check: () => ({ value: Math.log(sauer(1e12, 3) / 0.01) / -Math.log(0.99), tol: 0.02 }),
        },
      ],
    },

    {
      id: "convexnet",
      title: "A smallest net for halfplanes",
      level: 3,
      prompt: () => T`$10^6$ points are in convex position, as the vertices of a convex polygon. What is the size of the smallest set of these points that hits every halfplane containing at least $1\%$ of them?`,
      answer: {
        type: "number", int: true,
        value: () => 100,
        traps: [
          { value: () => 519, say: "That's about how many random points it takes on average. A careful choice does better." },
          { value: () => 4426, say: "That's the union bound for a random sample. Here you can choose the points." },
        ],
      },
      hints: [
        T`Where can a line cut a convex polygon? Look at which vertices end up on one side.`,
        T`A halfplane contains a run of consecutive vertices around the polygon, and any run can be cut off this way. So you need to hit every run of $10^4$ consecutive vertices.`,
      ],
      solution: () => T`Pick every $10^4$-th vertex around the polygon. Every run of $10^4$ consecutive vertices contains one, so $100$ points suffice. Fewer can't work. With $99$ points, some two chosen vertices that are next to each other around the polygon are more than $10^4$ apart, and the run strictly between them is a heavy halfplane that's missed. So the answer is $\frac1\epsilon = 100$, with no logarithm. Matoušek, Seidel and Welzl showed that halfplanes and disks always have $\epsilon$-nets of size $O(\frac1\epsilon)$. The $\log\frac1\epsilon$ in the general theorem is still needed for some families of VC dimension $2$ (Komlós, Pach and Woeginger).`,
      takeaway: T`In convex position, halfplanes cut out runs of consecutive vertices, so every $\frac1\epsilon$-th vertex is an $\epsilon$-net.`,
      check: () => {
        const n = 1000, L = 10;
        // Greedy hitting set for all cyclic windows of length L, and a check that n/L - 1 points always miss one.
        const hits = []; for (let i = L - 1; i < n; i += L) hits.push(i);
        const ok = (pts) => { const set = new Set(pts); for (let s = 0; s < n; s++) { let hit = false; for (let k = 0; k < L && !hit; k++) if (set.has((s + k) % n)) hit = true; if (!hit) return false; } return true; };
        if (!ok(hits) || ok(hits.slice(1))) return { value: -1, tol: 0 };
        return { value: (hits.length * 1e6) / n / (1e6 / n), tol: 1e-9 };
      },
      followups: [
        {
          id: "randomnet",
          title: "What a random sample pays",
          teaser: "Random points need more than 100.",
          level: 2,
          prompt: () => T`Split the same polygon into $100$ runs of $10^4$ consecutive vertices, each a heavy halfplane. You pick vertices uniformly at random, one at a time. On average, how many picks does it take until every one of the $100$ runs has been hit?`,
          answer: { type: "number", approx: true, value: () => { let h = 0; for (let k = 1; k <= 100; k++) h += 1 / k; return 100 * h; }, traps: [{ value: () => 100, say: "That's the best possible chosen set. Random picks hit some runs twice before others once." }] },
          hints: [T`Each pick lands in a uniformly random run. That's the coupon collector problem with $100$ coupons.`],
          solution: () => T`The expected number is $100H_{100} \approx 100(\ln100 + 0.58) \approx 519$. So random sampling pays an extra factor of about $\ln\frac1\epsilon$ just to hit $\frac1\epsilon$ disjoint heavy ranges, even though $100$ chosen points suffice. For random samples the logarithm can't be avoided, and that's the $\log\frac1\epsilon$ in the theorem.`,
          takeaway: T`Disjoint heavy ranges make a random sample a coupon collector, so it needs about $\frac1\epsilon\ln\frac1\epsilon$ points.`,
          check: (p, r) => { let tot = 0; const m = 20000; for (let t = 0; t < m; t++) { const seen = new Uint8Array(100); let c = 0, k = 0; while (c < 100) { const x = Math.floor(r() * 100); k++; if (!seen[x]) { seen[x] = 1; c++; } } tot += k; } return { value: tot / m, tol: 0.02 }; },
        },
      ],
    },
  ],
};
