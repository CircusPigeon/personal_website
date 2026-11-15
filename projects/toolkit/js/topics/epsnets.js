import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";
import { fmtTex as N } from "../format.js?v=4e31681f51bf";
import { rng } from "../num.js?v=4e31681f51bf";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";
const choose = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i; return Math.round(c); };
const sauer = (n, d) => { let s = 0; for (let i = 0; i <= Math.min(n, d); i++) s += choose(n, i); return s; };

const W = 520, Ht = 300, NPTS = 400;

function makeData(kind, r) {
  const pts = [];
  const clampX = (x) => Math.max(16, Math.min(W - 16, x)), clampY = (y) => Math.max(16, Math.min(Ht - 16, y));
  const centres = [[140, 95], [385, 115], [255, 215]];
  for (let i = 0; i < NPTS; i++) {
    if (kind === "square") pts.push([16 + r() * (W - 32), 16 + r() * (Ht - 32)]);
    else if (kind === "clusters") { const c = centres[i % 3]; pts.push([clampX(c[0] + 38 * r.normal()), clampY(c[1] + 30 * r.normal())]); }
    else { const a = 2 * Math.PI * r(); pts.push([W / 2 + 235 * Math.cos(a), Ht / 2 + 128 * Math.sin(a)]); }
  }
  return pts;
}

// The heaviest halfplane with no sample point in it, over 720 directions.
// For direction v the best such halfplane is everything beyond the sample's extreme point.
function worstHalfplane(pts, sample) {
  let best = { count: -1 };
  for (let k = 0; k < 720; k++) {
    const th = (k * Math.PI) / 360, c = Math.cos(th), s = Math.sin(th);
    let m = -Infinity;
    for (const i of sample) m = Math.max(m, pts[i][0] * c + pts[i][1] * s);
    let count = 0;
    for (const p of pts) if (p[0] * c + p[1] * s > m + 1e-9) count++;
    if (count > best.count) best = { count, c, s, m };
  }
  return best;
}

function hull(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.slice().reverse()) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

export default {
  id: "epsnets",
  name: T`$\epsilon$-nets and sampling`,
  short: T`$\epsilon$-nets`,
  area: "geom",
  blurb: "Why a random sample of fixed size hits, or fairly represents, every simple range at once, however many points there are.",
  seeAlso: ["vcdim", "chernoff", "compgeom"],
  learn: {
    intro: T`A poll of a thousand voters predicts an election, whatever the size of the country. This topic is about when the same holds for every question you could ask of one sample at once.

    Start with a set $X$ of $n$ points and a family $\mathcal R$ of subsets of $X$, called **ranges**. The pair is called a **range space**. For example, $X$ could be points in the plane, with one range for each set of points that some disk contains. Two disks that contain the same points give the same range. Fix a fraction $\epsilon$ between $0$ and $1$, and call a range **heavy** if it contains at least $\epsilon n$ points.

    An **$\epsilon$-net** is a set $N \subseteq X$ that contains a point of every heavy range. For example, let $X = \{1, 2, \dots, 100\}$ with the intervals of consecutive numbers as ranges, and take $\epsilon = 10\%$. A heavy interval holds at least $10$ consecutive numbers, so it contains a multiple of $10$. So $N = \{10, 20, \dots, 100\}$ is a $10\%$-net with $10$ points. No smaller net exists, because the intervals $\{1, \dots, 10\}$, $\{11, \dots, 20\}$ and so on are disjoint and each needs its own point.

    An **$\epsilon$-approximation** asks for more. It's a set $A \subseteq X$ in which every range has about its true share, meaning $\Big|\frac{|R \cap A|}{|A|} - \frac{|R|}{n}\Big| \le \epsilon$ for every range $R$. In the same example, the multiples of $10$ also form a $10\%$-approximation. An interval of $k$ numbers contains either $\lfloor k/10 \rfloor$ or $\lceil k/10 \rceil$ of them, so its share of $A$ is within $\frac1{10}$ of its true share $\frac k{100}$.

    Whether small nets exist depends on how complicated the ranges are, and the measure for that is the **VC dimension**. It's the size of the largest set of points that the ranges **shatter**, meaning they cut out every one of its subsets. Intervals have VC dimension $2$. They cut out every subset of two points, but no interval contains the outer two of three points without the middle one. The main theorem says that when the VC dimension is $d$, a random sample of $O\big(\frac d\epsilon\log\frac1\epsilon\big)$ points is an $\epsilon$-net with good probability, and $O\big(\frac d{\epsilon^2}\big)$ points give an $\epsilon$-approximation. Neither bound depends on $n$.`,
    facts: [
      { name: T`$\epsilon$-net`, tex: T`$$\begin{gathered} N \cap R \ne \emptyset \text{ for every} \\ R \in \mathcal R \text{ with } |R| \ge \epsilon n \end{gathered}$$`, when: "A net only has to hit each heavy range once. It says nothing about how many of its points a range gets." },
      { name: T`$\epsilon$-net theorem`, tex: T`$$s = O\Big(\frac d\epsilon\log\frac1\epsilon + \frac1\epsilon\log\frac1\delta\Big)$$`, when: T`Haussler and Welzl. That many independent random points form an $\epsilon$-net with probability at least $1 - \delta$, for VC dimension $d$ and any number of points.` },
      { name: T`$\epsilon$-approximation`, tex: T`$$\begin{gathered} \Big|\frac{|R \cap A|}{|A|} - \frac{|R|}{n}\Big| \le \epsilon \\ \text{for every } R \in \mathcal R \end{gathered}$$`, when: T`An $\epsilon$-approximation is also a $2\epsilon$-net, because a range with a share of at least $2\epsilon$ keeps a share of at least $\epsilon$ in $A$.` },
      { name: "Sample size for approximations", tex: T`$$s = O\Big(\frac{d + \log(1/\delta)}{\epsilon^2}\Big)$$`, when: T`It's the Chernoff bound for estimating one proportion, paid once and shared by all ranges. Vapnik and Chervonenkis proved it with an extra $\log\frac1\epsilon$, which later work removed.` },
      { name: "Smaller nets", tex: T`$$\begin{gathered} \text{halfplanes, disks: } O\Big(\frac1\epsilon\Big) \\ \text{some } d = 2 \text{ families: } \Omega\Big(\frac1\epsilon\log\frac1\epsilon\Big) \end{gathered}$$`, when: "Matoušek, Seidel and Welzl for the upper bound, and Komlós, Pach and Woeginger for the lower one. So the logarithm sometimes comes from the ranges, not only from random sampling." },
    ],
    sections: [
      {
        title: "Worked example, random nets for intervals",
        body: T`Before the general proof, here is why a random sample works for intervals on $X = \{1, \dots, n\}$, and why its size doesn't depend on $n$.

        Cut $X$ into $\frac2\epsilon$ blocks of $\frac{\epsilon n}{2}$ consecutive numbers. Every heavy interval has at least $\epsilon n$ numbers, so it contains a whole block. So any sample that hits every block is an $\epsilon$-net.

        Draw $s$ points independently and uniformly from $X$. Each one lands in a fixed block with probability $\frac\epsilon2$, so the sample misses that block with probability $(1 - \frac\epsilon2)^s \le e^{-\epsilon s/2}$. A union bound over the $\frac2\epsilon$ blocks gives failure probability at most $\frac2\epsilon e^{-\epsilon s/2}$. Let $\delta$ be the failure probability you're willing to accept. The bound is at most $\delta$ once $s = \frac2\epsilon\ln\frac2{\epsilon\delta}$.

        <ul>
          <li>For $\epsilon = 1\%$ and $\delta = 1\%$, that's $s = 200\ln 20000 \approx 200 \cdot 9.9 \approx 2000$ points.</li>
          <li>The number $n$ never appeared. The same $2000$ points work for a thousand numbers or a trillion.</li>
          <li>The $\ln\frac1\epsilon$ is real for random samples. Hitting $\frac1\epsilon$ disjoint blocks is the coupon collector problem, which takes about $\frac1\epsilon\ln\frac1\epsilon$ draws. A chosen net needs only $\frac1\epsilon$ points.</li>
        </ul>`,
      },
      {
        title: T`Why a small random sample is an $\epsilon$-net`,
        body: T`For general ranges there are no blocks to hit, so the proof needs another idea. Draw $s$ points of $X$ independently and uniformly, and let $\delta$ again be the failure probability you accept. The theorem takes three steps to build up.

        <b>Finitely many ranges.</b> Each sample point lands in a fixed heavy range with probability at least $\epsilon$. So the sample misses that range with probability at most $(1 - \epsilon)^s \le e^{-\epsilon s}$. With $m$ ranges, a union bound gives failure probability at most $me^{-\epsilon s}$, so $s = \frac1\epsilon\ln\frac m\delta$ points suffice.

        <b>Few ranges, by Sauer–Shelah.</b> The family of all disks is infinite, but on $n$ points it cuts out only finitely many ranges. Sauer–Shelah says there are at most about $n^d$ of them when the VC dimension is $d$, far fewer than the $2^n$ subsets. Using $n^d$ as $m$ gives $s = \frac1\epsilon\big(d\ln n + \ln\frac1\delta\big)$. That's already small, but it still grows with $n$.

        <b>Double sampling removes $n$.</b> Draw a second sample $T$ of $s$ points, and call the first one $S$. Suppose some heavy range $R$ misses $S$. Its number of points in $T$ has some mean $\mu \ge \epsilon s$ and variance at most $\mu$. By Chebyshev it falls below $\frac\mu2$ with probability at most $\frac4\mu \le \frac4{\epsilon s}$, and that's at most $\frac12$ once $\epsilon s \ge 8$. So the chance that $S$ fails is at most twice the chance that some range has no point of $S$ but at least $\frac{\epsilon s}{2}$ points of $T$.

        To bound that event, look only at the $2s$ points of $S \cup T$. Each range cuts out a subset of them, called its **trace**. For example, two disks that contain different data points but the same sample points have the same trace. Sauer–Shelah applies to the $2s$ sample points, so there are at most $\big(\frac{2es}{d}\big)^d$ traces, whatever $n$ is.

        Now think of drawing the $2s$ points first and then choosing at random which $s$ of them form $S$. A trace with $k \ge \frac{\epsilon s}{2}$ points lands entirely in $T$ with probability at most $2^{-k}$. A union bound over the traces gives failure probability at most $2\big(\frac{2es}{d}\big)^d2^{-\epsilon s/2}$. It's small once $s$ is a large multiple of $\frac d\epsilon\log\frac d\epsilon$. The points outside the two samples never entered the count, and that's why $n$ disappears.`,
      },
      {
        title: T`Worked example, a net for rectangles`,
        body: T`Take axis-aligned rectangles, which have VC dimension $d = 4$, and aim for $\epsilon = 1\%$ on any number of points.

        <ul>
          <li>The Chebyshev step needs $\epsilon s \ge 8$, so $s \ge 800$.</li>
          <li>Try $s = 15000$. On the $30000$ points of the two samples, rectangles have at most $\big(\frac{2e\cdot15000}{4}\big)^4 \approx 20400^4 \approx 1.7\times10^{17}$ traces.</li>
          <li>A trace with at least $\frac{\epsilon s}{2} = 75$ points lands entirely in $T$ with probability at most $2^{-75} \approx 2.6\times10^{-23}$.</li>
          <li>So the sample fails with probability at most $2\cdot1.7\times10^{17}\cdot2.6\times10^{-23} \approx 10^{-5}$.</li>
        </ul>

        So $15000$ random points hit every rectangle holding $1\%$ of the data, whether there are a million points or a trillion. The constants in this proof are loose, and sharper analyses need fewer points, but the shape $\frac d\epsilon\log\frac1\epsilon$ is right. Halving to $s = 7500$ makes this bound useless, because $2^{-37.5}$ no longer beats the number of traces.`,
      },
      {
        title: T`Approximations cost $\frac1{\epsilon^2}$`,
        body: T`To estimate one range's share to within $\epsilon$, you need about $\frac1{\epsilon^2}$ sample points. That's the Chernoff bound, and it's why a poll of $1000$ people has a margin of error of about $3\%$, since $\frac1{\sqrt{1000}} \approx 0.03$.

        An $\epsilon$-approximation asks for that accuracy in every range at once. The double-sampling argument still works with a Chernoff bound in the last step, and it gives $O\big(\frac{d + \log(1/\delta)}{\epsilon^2}\big)$ points, again with no dependence on $n$.

        A net is much cheaper, because it only needs to see one point of each heavy range. A range with share $\epsilon$ gets its first sample point after about $\frac1\epsilon$ draws, not $\frac1{\epsilon^2}$. With the constants set aside, disks at $\epsilon = 1\%$ need about $\frac3{0.01}\ln100 \approx 1400$ points for a net, and about $\frac3{0.0001} = 30000$ points for an approximation.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>A net isn't a fair sample.</b> An $\epsilon$-net hits every heavy range, but a range can hold half the data and only one net point. To estimate shares you need an $\epsilon$-approximation.</li>
          <li><b>The theorem needs finite VC dimension.</b> Convex sets shatter any set of points on a circle, so their VC dimension is infinite, and then no fixed sample size works for all $n$.</li>
          <li><b>$\epsilon$ is a fraction, not a count.</b> A heavy range holds at least $\epsilon n$ points. Halving $\epsilon$ roughly doubles the net, while doubling $n$ changes nothing.</li>
          <li><b>For moderate $n$ the simple bound can win.</b> Double sampling has large constants, so the union bound over about $n^d$ ranges often asks for fewer points in practice.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "What a sample misses",
      caption: T`The grey dots are $400$ data points and the filled dots are a random sample of them. The shaded halfplane is the heaviest one with no sample point in it. So the sample is an $\epsilon$-net for halfplanes exactly when that halfplane holds less than an $\epsilon$ fraction of the data. Any halfplane that misses the sample lies outside the sample's convex hull, drawn as an outline. On a curve the worst halfplane cuts off the biggest gap between sample points, which is the coupon collector problem again.`,
      mount(el) {
        let kind = "square", s = 30, seed = 1;
        let pts = [], sample = [];
        controls(el, [
          { id: "k", type: "seg", label: "data", options: [["square", "Spread out"], ["clusters", "Clusters"], ["curve", "On a curve"]], value: kind },
          { id: "s", type: "range", label: "sample size", min: 3, max: 200, log: true, int: true, value: s, fmt: (v) => String(Math.round(v)) },
          { id: "go", type: "button", label: "New sample", onClick: () => { seed++; draw(); paint(); } },
        ], (v) => { const changed = v.k !== kind; kind = v.k; s = Math.round(v.s); if (changed) data(); draw(); paint(); });
        const box = div(el, "");
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", `0 0 ${W} ${Ht}`);
        svg.setAttribute("class", "pic");
        svg.style.border = "1px solid var(--line)";
        svg.style.borderRadius = "12px";
        box.appendChild(svg);
        const st = stats(el, [{ id: "m", label: "Heaviest halfplane it misses" }, { id: "e", label: "A 5% net?" }, { id: "t", label: "A 2% net?" }]);
        function data() { pts = makeData(kind, rng(1000 + ["square", "clusters", "curve"].indexOf(kind))); }
        function draw() { const r = rng(seed * 7919); sample = r.shuffle([...pts.keys()]).slice(0, s); }
        function paint() {
          const w = worstHalfplane(pts, sample);
          let h = "";
          if (w.count > 0) {
            const { c, s: sn, m } = w, px = c * m, py = sn * m, far = 3000;
            const a = [px - sn * far, py + c * far], b = [px + sn * far, py - c * far], a2 = [a[0] + c * far, a[1] + sn * far], b2 = [b[0] + c * far, b[1] + sn * far];
            h += `<polygon points="${a.join(",")} ${b.join(",")} ${b2.join(",")} ${a2.join(",")}" style="fill:color-mix(in srgb, var(--s2) 20%, transparent);stroke:var(--s2);stroke-width:2"/>`;
          }
          const hp = hull(sample.map((i) => pts[i]));
          if (hp.length > 2) h += `<polygon points="${hp.map((p) => p.join(",")).join(" ")}" style="fill:none;stroke:var(--s1);stroke-width:1.5;stroke-dasharray:5 4"/>`;
          const inS = new Set(sample);
          pts.forEach((p, i) => { if (!inS.has(i)) h += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6" style="fill:var(--ink-3)"/>`; });
          sample.forEach((i) => { h += `<circle cx="${pts[i][0].toFixed(1)}" cy="${pts[i][1].toFixed(1)}" r="5" style="fill:var(--s1);stroke:var(--card);stroke-width:1.5"/>`; });
          svg.innerHTML = h;
          const pct = (100 * w.count) / NPTS;
          st.update({ m: `${w.count} points, ${pct.toFixed(1)}%`, e: w.count < 0.05 * NPTS ? "Yes" : "No", t: w.count < 0.02 * NPTS ? "Yes" : "No" });
        }
        data(); draw(); paint();
      },
    },
    thumbs: [
      T`To hit every heavy range, sample about $\frac d\epsilon\log\frac1\epsilon$ points. To estimate the share of every range, sample about $\frac d{\epsilon^2}$.`,
      "When there are infinitely many shapes, union-bound over what they cut out of the sample, not over the shapes.",
      "When the ranges have structure, a chosen net can beat a random one by the logarithm.",
    ],
    uses: [
      T`<b>Geometric algorithms.</b> $\epsilon$-nets give constant-factor approximations to geometric hitting set and set cover (Brönnimann and Goodrich).`,
      T`<b>Learning theory.</b> A hypothesis that agrees with $O\big(\frac d\epsilon\log\frac1\epsilon\big)$ random labelled examples has error below $\epsilon$. The examples form an $\epsilon$-net for the regions where two hypotheses disagree, so every hypothesis with error $\epsilon$ or more gets one of them wrong.`,
      T`<b>Data analysis.</b> Random samples that approximate all ranges at once give small summaries for range counting queries.`,
      T`<b>Derandomization.</b> Deterministic $\epsilon$-approximations come from halving the points again and again with a balanced colouring, which is the starting point of discrepancy theory.`,
    ],
    refs: [
      { title: "Lectures on Discrete Geometry", by: "Jiří Matoušek", year: 2002, note: T`Chapter 10 proves the $\epsilon$-net theorem by double sampling, along with transversal theorems for convex sets.` },
      { title: "Epsilon-approximations and epsilon-nets", by: "Nabil Mustafa and Kasturi Varadarajan", year: 2017, url: "https://arxiv.org/abs/1702.03676", note: "A survey chapter of the Handbook of Discrete and Computational Geometry, with the known bounds for each family of shapes." },
      { title: "Understanding Machine Learning", by: "Shai Shalev-Shwartz and Shai Ben-David", year: 2014, url: "https://www.cs.huji.ac.il/~shais/UnderstandingMachineLearning/", note: "Chapters 6 and 28 give the same argument in the language of learning from examples." },
    ],
  },

  problems: [
    {
      id: "intervalnet",
      title: "A net for intervals",
      level: 1,
      gen: (r) => r.pick([{ n: 1000, m: 20 }, { n: 2000, m: 50 }, { n: 10000, m: 25 }, { n: 5000, m: 100 }]),
      prompt: (p) => T`The points are the numbers $1, 2, \dots, ${p.n}$, and the ranges are intervals of consecutive numbers. What is the smallest number of points that hits every interval containing at least $${100 / p.m}\%$ of them?`,
      answer: { type: "number", int: true, value: (p) => p.m, traps: [{ value: (p) => p.n / p.m, say: "That's the length of a heavy interval. Count how many of them fit side by side." }] },
      hints: [
        (p) => T`A heavy interval has at least $${p.n / p.m}$ consecutive numbers.`,
        T`Every run of $k$ consecutive numbers contains a multiple of $k$. And disjoint heavy intervals each need their own point.`,
      ],
      solution: (p) => T`A heavy interval has at least $${p.n / p.m}$ consecutive numbers, so it contains a multiple of $${p.n / p.m}$. The $${p.m}$ multiples of $${p.n / p.m}$ up to $${p.n}$ hit every heavy interval. Fewer can't work, since the $${p.m}$ blocks $\{1, \dots, ${p.n / p.m}\}$, $\{${p.n / p.m + 1}, \dots, ${(2 * p.n) / p.m}\}$ and so on are disjoint heavy intervals. So the answer is $\frac1\epsilon = ${p.m}$, and it doesn't depend on the number of points.`,
      takeaway: T`For intervals the smallest $\epsilon$-net has $\frac1\epsilon$ points, however many points there are.`,
      followups: [
        {
          id: "convexsets",
          title: "Convex sets need almost everything",
          teaser: "What infinite VC dimension does to nets.",
          level: 2,
          prompt: (p) => T`Now put the $${p.n}$ points at the corners of a convex polygon, and let the ranges be the sets cut out by convex sets. What is the smallest number of points that hits every range containing at least $${100 / p.m}\%$ of them?`,
          answer: { type: "number", int: true, value: (p) => p.n - p.n / p.m + 1, traps: [{ value: (p) => p.m, say: "That works for intervals. Here any set of corners can be cut out." }, { value: (p) => p.n - p.n / p.m, say: "Then exactly enough corners are left out to form a heavy range with none of your points." }] },
          hints: [
            "Which sets of corners can a convex set cut out? Look at the convex hull of a few corners.",
            (p) => T`If your set leaves out $${p.n / p.m}$ or more corners, take the convex hull of the ones it leaves out.`,
          ],
          solution: (p) => T`The convex hull of any set of corners contains no other corner, so convex sets cut out every subset and the VC dimension is infinite. A set that leaves out $${p.n / p.m}$ corners misses the hull of those corners, which is a heavy range. A set that leaves out only $${p.n / p.m - 1}$ meets every range of $${p.n / p.m}$ or more corners. So the smallest net has $${p.n} - ${p.n / p.m} + 1 = ${p.n - p.n / p.m + 1}$ points, almost all of them.`,
          takeaway: T`Without finite VC dimension, an $\epsilon$-net can be nearly as large as the data.`,
        },
      ],
    },

    {
      id: "enet",
      title: "Does the sample depend on the data size?",
      level: 2,
      prompt: () => T`You have a huge set of points in the plane, and you want a random sample that contains a point from every disk holding at least $1\%$ of the points. How does the required sample size depend on the number $n$ of points?`,
      answer: {
        type: "choice",
        options: () => ["It doesn't. It depends only on the VC dimension and the 1%", T`It grows like $\log n$`, T`It grows like $\sqrt n$`, T`It's a fixed fraction of $n$`],
        correct: () => 0,
        why: [null, T`A union bound over all $n$ points would suggest this, but the double-sampling proof removes $n$ entirely.`, "This would be far too many. An epsilon-net of constant size exists.", "Even a fraction as small as 1% of the points is far more than needed for a large data set."],
      },
      hints: [T`The $\epsilon$-net theorem gives $O\big(\frac d\epsilon\log\frac1\epsilon\big)$ points. Which of those parameters depends on $n$?`],
      solution: () => T`The sample size is $O\big(\frac d\epsilon\log\frac1\epsilon\big)$, with $d = 3$ for disks and $\epsilon = 0.01$, whatever $n$ is. So a few thousand points suffice for a billion points or a trillion. It's the same reason a poll's accuracy depends on the sample size rather than on the population.`,
      takeaway: T`An $\epsilon$-net's size depends only on the VC dimension and $\epsilon$, not on the size of the data.`,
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
          teaser: T`How does the bound grow with the number of points?`,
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

    {
      id: "chebstep",
      title: "The Chebyshev step",
      level: 1,
      gen: (r) => r.pick([{ eps: 2, s: 1000 }, { eps: 1, s: 2000 }, { eps: 5, s: 200 }]),
      prompt: (p) => T`In the double-sampling proof, a heavy range holds a share $\epsilon = ${p.eps}\%$ of the points, and a second sample of $s = ${p.s}$ independent points puts on average $\mu = \epsilon s$ of them in it. Use Chebyshev's inequality to bound the chance that the range gets fewer than $\frac\mu2$ sample points.`,
      answer: { type: "number", approx: true, tol: 0.06, value: (p) => (4 * (1 - p.eps / 100)) / ((p.eps / 100) * p.s), traps: [{ value: () => 0.5, say: T`That's the most the proof can tolerate. Here $\mu$ is larger, so the bound is smaller.` }] },
      hints: [
        T`The count is a sum of $s$ independent indicators, each $1$ with probability $\epsilon$, so its variance is $s\epsilon(1 - \epsilon) \le \mu$.`,
        (p) => T`Falling below $\frac\mu2$ is a deviation of at least $\frac\mu2$, so Chebyshev gives at most $\frac{\Var}{(\mu/2)^2} \le \frac4\mu$, with $\mu = ${(p.eps / 100) * p.s}$.`,
      ],
      solution: (p) => T`The count has mean $\mu = ${(p.eps / 100) * p.s}$ and variance at most $\mu$, so Chebyshev gives $\Pr\big[X < \tfrac\mu2\big] \le \frac{\mu}{(\mu/2)^2} = \frac4\mu = ${4 / ((p.eps / 100) * p.s)}$, or a shade less using the exact variance $\mu(1 - \epsilon)$. The proof needs it to be at most $\frac12$, which holds once $\epsilon s \ge 8$. Then a heavy range that misses the first sample is caught by the second at least half the time, and that's where the factor $2$ in the final bound comes from.`,
      takeaway: T`The double-sampling proof only needs $\epsilon s \ge 8$, so that Chebyshev gives a second sample a fair chance.`,
    },

    {
      id: "approxintervals",
      title: "Estimating every interval at once",
      level: 2,
      prompt: () => T`A million points lie on a line, and you want a random sample in which every interval's share of the sample is within $1\%$ of its share of the points, with failure probability at most $1\%$. There are about $\frac{n^2}{2} = 5\times10^{11}$ different intervals. Using Hoeffding's bound $2e^{-2s\epsilon^2}$ for one interval and a union bound over all of them, how many sample points $s$ are enough?`,
      answer: {
        type: "number", approx: true, value: () => Math.log((2 * 5e11) / 0.01) / (2 * 1e-4),
        traps: [{ value: () => Math.log(2 / 0.01) / (2 * 1e-4), say: "That's enough for one interval. Every interval has to be right at once." }],
      },
      hints: [
        T`One interval's share is off by more than $\epsilon$ with probability at most $2e^{-2s\epsilon^2}$, with $\epsilon = 0.01$.`,
        T`Solve $5\times10^{11}\cdot2e^{-2s(0.01)^2} = 0.01$, which is $s = \frac{\ln10^{14}}{2\cdot10^{-4}}$.`,
      ],
      solution: () => T`$s = \frac{\ln10^{14}}{2\cdot10^{-4}} \approx \frac{32.2}{0.0002} \approx ${N(Math.log(1e14) / 2e-4, 3)}$. A $1\%$-net for intervals needs only about $2000$ random points, as the worked example on intervals showed. The approximation costs $\frac1{\epsilon^2}$ where the net costs $\frac1\epsilon$, which is about $80$ times more here. Double sampling would also remove the dependence on $n$ hidden in the $\ln(5\times10^{11})$.`,
      takeaway: T`Estimating every range to within $\epsilon$ costs about $\frac1{\epsilon^2}$ samples, against $\frac1\epsilon$ for just hitting them.`,
    },

    {
      id: "hittingset",
      title: "From nets to small hitting sets",
      level: 3,
      prompt: () => T`There are $10^4$ points in the plane, and some $k = 10$ of them hit every disk in a given family, though you don't know which. Start with weight $1$ on every point and repeat the following. Take an $\epsilon$-net for the weighted points with $\epsilon = \frac1{2k} = \frac1{20}$, a set that hits every disk carrying at least $\frac1{20}$ of the total weight. If it hits every disk, stop. Otherwise pick a disk it misses and double the weight of every point in that disk. At most how many doubling rounds can there be?`,
      answer: { type: "number", approx: true, value: () => (10 * Math.log(1000)) / (Math.log(2) - 0.5) },
      hints: [
        T`A missed disk carries less than $\frac1{20}$ of the total weight $W$, so doubling it multiplies $W$ by at most $1 + \frac1{20}$. After $t$ rounds, $W \le 10^4e^{t/20}$.`,
        T`Every missed disk contains one of the $10$ good points, so each round doubles at least one of them. If they were doubled $c_1, \dots, c_{10}$ times, with $\sum_ic_i \ge t$, then AM–GM gives them total weight at least $10\cdot2^{t/10}$.`,
        T`Their weight can't exceed $W$. Solve $10\cdot2^{t/10} \le 10^4e^{t/20}$ for $t$.`,
      ],
      solution: () => T`Taking logs, $\ln10 + \frac{t}{10}\ln2 \le \ln10^4 + \frac{t}{20}$, so $\frac{t}{10}\big(\ln2 - \frac12\big) \le \ln1000$ and $t \le \frac{10\ln1000}{0.193} \approx ${N((10 * Math.log(1000)) / (Math.log(2) - 0.5), 3)}$. So after at most a few hundred rounds the net hits every disk. Disks have $\epsilon$-nets of size $O(\frac1\epsilon) = O(k)$, so this finds a hitting set within a constant factor of the best one, in polynomial time. This is the method of Brönnimann and Goodrich, and it turns any bound on net sizes into an approximation algorithm for hitting sets and set cover.`,
      takeaway: T`Reweighting the points that a net keeps missing finds a hitting set of size about the net size for $\epsilon = \frac1{2k}$, within $O\big(k\log\frac nk\big)$ rounds.`,
    },
  ],
};
