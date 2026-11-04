import { rng as makeRng } from "../num.js?v=86184b1e253d";
import { fmtTex as N, fmt } from "../format.js?v=86184b1e253d";
import { chart } from "../plot.js?v=86184b1e253d";
import { controls, stats, div } from "../widgets.js?v=86184b1e253d";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

const harmonic = (n) => { let h = 0; for (let i = 1; i <= n; i++) h += 1 / i; return h; };
const lnBinomHalf = (n, k) => { let s = 0; for (let i = 1; i <= k; i++) s += Math.log((n - k + i) / i); return s - n * Math.LN2; };

// The lazy walk on {0,1}^n from all zeros, tracked by its number of 1s (the Ehrenfest urn).
// Within each weight class both the walk and the uniform distribution are uniform, so the
// distance of the weights is the distance of the walk. Also returns the coupon collector's
// tail Pr[some coordinate not yet chosen], which bounds the coupling's meeting time.
function hypercubeCurves(n, T) {
  const pi = Array.from({ length: n + 1 }, (_, k) => Math.exp(lnBinomHalf(n, k)));
  let w = new Float64Array(n + 1), c = new Float64Array(n + 1);
  w[0] = 1; c[0] = 1;
  const dist = [[0, 1]], tail = [[0, 1]];
  for (let t = 1; t <= T; t++) {
    const w2 = new Float64Array(n + 1), c2 = new Float64Array(n + 1);
    for (let k = 0; k <= n; k++) {
      if (!w[k]) continue;
      w2[k] += w[k] / 2;
      if (k > 0) w2[k - 1] += (w[k] * k) / (2 * n);
      if (k < n) w2[k + 1] += (w[k] * (n - k)) / (2 * n);
    }
    for (let j = 0; j <= n; j++) {
      c2[j] += (c[j] * j) / n;
      if (j < n) c2[j + 1] += (c[j] * (n - j)) / n;
    }
    w = w2; c = c2;
    let tv = 0;
    for (let k = 0; k <= n; k++) tv += Math.abs(w[k] - pi[k]);
    dist.push([t, tv / 2]);
    tail.push([t, 1 - c[n]]);
  }
  return { dist, tail };
}

export default {
  id: "couplings",
  name: "Couplings and mixing times",
  short: "Couplings",
  area: "graph",
  blurb: "Run two random processes on shared randomness to compare them, and use the moment they meet to bound how fast a Markov chain mixes.",
  seeAlso: ["tv", "walks", "spectral", "bins"],
  learn: {
    intro: T`A **coupling** of two distributions $P$ and $Q$ is a pair of random variables $(X, Y)$ on one probability space with $X \sim P$ and $Y \sim Q$. Each has the right distribution on its own, and you choose how they depend on each other. For example, draw one uniform $U$ in $[0, 1]$ and set $X = \one[U < 0.3]$ and $Y = \one[U < 0.5]$. These two coins disagree only when $0.3 \le U < 0.5$, with probability $0.2$, while independent coins would disagree with probability $0.3\cdot0.5 + 0.7\cdot0.5 = 0.5$.

    The reason to build couplings is the **coupling inequality**, $\TV(P, Q) \le \Pr[X \ne Y]$ for every coupling. Here $\TV(P, Q) = \max_A|P(A) - Q(A)|$ is the total variation distance, the most that any event's probability differs between $P$ and $Q$. So a good coupling proves that two distributions are close without computing either of them.

    The main use is for Markov chains. A **Markov chain** moves from state $x$ to state $y$ with probability $P(x, y)$, depending only on where it is now. Write $P^t(x, \cdot)$ for its distribution after $t$ steps from $x$, and $\pi$ for its **stationary distribution**, the one with $\pi P = \pi$. The **mixing time** $t_{\text{mix}}$ is the first $t$ at which $P^t(x, \cdot)$ is within total variation $\frac14$ of $\pi$ from every start $x$. For example, the **lazy walk on the hypercube** $\{0,1\}^n$ replaces a uniformly random coordinate with a fresh random bit, and its stationary distribution is uniform. To bound a mixing time, run two copies of the chain from different starts, arrange for them to meet quickly, and let them move together afterwards.`,
    facts: [
      { name: "Coupling inequality", tex: T`$$\begin{gathered} \TV(P, Q) \le \Pr[X \ne Y] \text{ always} \\ \TV(P, Q) = \min_{(X,Y)}\Pr[X \ne Y] \end{gathered}$$`, when: T`The maximal coupling makes $X = Y$ with probability $\sum_x\min(P(x), Q(x)) = 1 - \TV(P, Q)$, so the minimum is attained.` },
      { name: "Couplings of Markov chains", tex: T`$$\max_x\TV\big(P^t(x, \cdot), \pi\big) \le \max_{x, y}\Pr_{x,y}[\tau > t]$$`, when: T`Here $\tau$ is the first time the two copies meet, started at $x$ and $y$, for a coupling in which they stay together after meeting. The mixing time $t_{\text{mix}}$ is the first $t$ at which the left side is at most $\frac14$, so it is at most any $t$ with $\Pr[\tau > t] \le \frac14$ for every pair of starts.` },
      { name: "Boosting the accuracy", tex: T`$$t_{\text{mix}}(\eps) \le \Big\lceil\log_2\frac1\eps\Big\rceil\,t_{\text{mix}}$$`, when: T`Here $t_{\text{mix}}(\eps)$ is the time to get within $\eps$. Every further $t_{\text{mix}}$ steps at least halves the distance, so accuracy is cheap.` },
      { name: "Two classic bounds", tex: T`$$\begin{gathered} \text{hypercube: } n\ln(4n) \\ \text{shuffling } n \text{ cards: } n\ln(4n) \end{gathered}$$`, when: T`Both couplings finish when every coordinate or card has been chosen once, so both are coupon collectors with $\Pr[\tau > t] \le ne^{-t/n}$. The hypercube's true mixing time is about half its bound.` },
      { name: "Path coupling", tex: T`$$\begin{gathered} \E\big[\rho(X_1, Y_1)\big] \le (1 - \alpha)\,\rho(x, y) \\ \text{for neighbours } x, y \text{ gives} \\ t_{\text{mix}}(\eps) \le \frac{\ln D + \ln(1/\eps)}{\alpha} \end{gathered}$$`, when: T`Bubley and Dyer. Here $\rho$ is a distance that counts steps between neighbouring states, $D$ is the largest distance, and $X_1$, $Y_1$ are the copies after one step. Coupling neighbouring states is enough.` },
      { name: "Earth-mover distance", tex: T`$$\begin{gathered} W_d(P, Q) = \min_{(X,Y)}\E[d(X, Y)] \\ W_d = \TV \text{ if } d(x, y) = \one[x \ne y] \end{gathered}$$`, when: T`Transport plans are couplings. If distinct points are between $\delta$ and $D$ apart, then $\delta\,\TV \le W_d \le D\,\TV$.` },
    ],
    sections: [
      {
        title: "The coupling inequality, and why it's tight",
        body: T`Take any coupling of $X \sim P$ and $Y \sim Q$, and any event $A$. Outcomes with $X = Y$ count the same way for both, so
        $$\begin{aligned} P(A) - Q(A) &= \Pr[X \in A,\, X \ne Y] \\ &\quad - \Pr[Y \in A,\, X \ne Y] \\ &\le \Pr[X \ne Y]. \end{aligned}$$
        The same holds with $P$ and $Q$ swapped, and taking the best $A$ gives $\TV(P, Q) \le \Pr[X \ne Y]$.

        The **maximal coupling** shows this can be an equality. With probability $\sum_x\min(P(x), Q(x)) = 1 - \TV(P, Q)$, draw one value from the overlap $\min(P, Q)$, normalized, and give it to both $X$ and $Y$. Otherwise draw $X$ from what's left of $P$ and $Y$ from what's left of $Q$. Those leftovers sit on different points, so $\Pr[X \ne Y] = \TV(P, Q)$ exactly.`,
      },
      {
        title: "Couplings as transport plans",
        body: T`Think of $P$ as a pile of sand and $Q$ as the shape you want, where moving one unit from $x$ to $y$ costs $d(x, y)$. A **transport plan** $\pi(x, y)$ says how much sand goes from $x$ to $y$. Its row sums must be $P$ and its column sums $Q$, which makes it a coupling, and it costs $\E[d(X, Y)]$. The cheapest plan is the **earth-mover distance** $W_d(P, Q)$. When every move costs $1$ the cost is $\Pr[X \ne Y]$, so $W_d = \TV$ by the coupling inequality.

        With real distances the two can differ a lot. Point masses at $0$ and at $\eps$ have $\TV = 1$, since one sample tells them apart, but $W_d = \eps$. Total variation ignores geometry, and earth-mover distance measures it.`,
      },
      {
        title: "From meeting times to mixing times",
        body: T`Run copies $X_t$ and $Y_t$ of the chain from $x$ and $y$. Each must be a faithful copy, moving exactly like the chain, but they may share randomness, and once they meet they move together. Let $\tau$ be the meeting time. Then $(X_t, Y_t)$ couples $P^t(x, \cdot)$ with $P^t(y, \cdot)$, and the copies differ exactly when $\tau > t$, so the coupling inequality bounds the distance between those two distributions by $\Pr[\tau > t]$.

        Since $\pi = \sum_y\pi(y)P^t(y, \cdot)$, the distance from $P^t(x, \cdot)$ to $\pi$ is at most the largest of these distances, which gives the fact above. Couplings only give upper bounds. To show a chain mixes slowly you need a test that still tells it from $\pi$, and one of the problems builds one for the hypercube.`,
      },
      {
        title: "Worked example, the lazy walk on a cycle",
        body: T`The lazy walk on the cycle $\Z_n$ stays put with probability $\frac12$ and otherwise steps to a random neighbour. Couple two copies like this.
        <ul>
          <li><b>The coupling.</b> Flip a fair coin to choose which copy moves. The chosen copy steps left or right with probability $\frac12$ each, and the other stays put. Each copy on its own moves with probability $\frac12$, in a random direction, so the coupling is faithful.</li>
          <li><b>The gap is a random walk.</b> The clockwise distance from one copy to the other changes by $\pm1$ at every step, with equal chances, until it hits $0$ or $n$, when the copies meet.</li>
          <li><b>Its expected length.</b> By gambler's ruin, a fair walk started at $k$ takes $k(n - k) \le \frac{n^2}{4}$ steps on average to reach $0$ or $n$.</li>
          <li><b>The bound.</b> Markov's inequality gives $\Pr[\tau > t] \le \frac{n^2}{4t}$, which is $\frac14$ at $t = n^2$.</li>
        </ul>

        So $t_{\text{mix}} \le n^2$, which is the right order, since a walk needs about $n^2$ steps to travel distance $n$. The constant is loose. For $n = 100$ the exact distance from uniform drops below $\frac14$ after $949$ steps, about $0.095n^2$.`,
      },
      {
        title: "Path coupling",
        body: T`Often it's hard to couple two arbitrary states but easy to couple two that differ in one place. **Path coupling** says that's enough. Measure distance $\rho$ by the number of single changes needed to get from one state to another, and suppose one coupled step takes any two neighbouring states to expected distance at most $1 - \alpha$. Two states at distance $k$ are joined by $k$ neighbouring pairs. Couple each pair, and the triangle inequality bounds the expected distance after one step by $(1 - \alpha)k$, and after $t$ steps by $De^{-\alpha t}$, where $D$ is the largest distance.

        For example, on the hypercube two strings that differ in one coordinate agree after one step exactly when that coordinate is chosen, with probability $\frac1n$, using the same coordinate and the same fresh bit in both. So $\alpha = \frac1n$ and $D = n$, and the walk is within $\frac14$ of uniform after $n\ln(4n)$ steps. One of the problems uses path coupling for graph colourings, where coupling two arbitrary states directly is much harder.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Each copy must be faithful.</b> The copies can share randomness however you like, but each one on its own has to move exactly like the chain. Steering them toward each other usually breaks this.</li>
          <li><b>Meeting isn't enough on its own.</b> The copies have to stay together after they meet, or you have to bound $\Pr[X_t \ne Y_t]$ directly.</li>
          <li><b>Laziness matters.</b> The walk that always flips a random coordinate of the hypercube alternates between even and odd numbers of $1$s, so it never mixes. The lazy walk fixes that.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Two walkers on the hypercube",
      caption: T`Two copies of the lazy walk on $\{0,1\}^n$ use the same coordinate and the same fresh bit at every step. The top row starts at all zeros and the bottom row at random bits, and highlighted columns are where they still differ. The chart shows the exact distance from uniform after $t$ steps, the chance that the coupling hasn't finished, and the union bound $ne^{-t/n}$. The copies meet long after the walk is mixed.`,
      mount(el) {
        let n = 32, running = false, timer = 0;
        let x, y, t, metAt, r = makeRng();
        let curves = null;
        controls(el, [
          { id: "n", type: "range", label: "coordinates n", min: 4, max: 64, step: 4, value: n, fmt: (v) => String(v) },
          { id: "run", type: "button", label: "Run", primary: true, onClick: () => toggle() },
          { id: "reset", type: "button", label: "Reset", onClick: () => { reset(); paint(); } },
        ], (v) => { n = v.n; build(); });
        const box = div(el, "");
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("class", "pic");
        box.appendChild(svg);
        const st = stats(el, [{ id: "t", label: "Steps" }, { id: "d", label: "Coordinates that differ" }, { id: "m", label: "Met at step" }]);
        const c = chart(el, { height: 230, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [] });
        const horizon = () => Math.ceil(1.6 * n * Math.log(4 * n));
        function reset() {
          stop();
          x = new Uint8Array(n);
          y = Uint8Array.from({ length: n }, () => (r() < 0.5 ? 1 : 0));
          t = 0; metAt = null;
        }
        function build() { curves = hypercubeCurves(n, horizon()); reset(); paint(); }
        function step() {
          const i = Math.floor(r() * n), b = r() < 0.5 ? 1 : 0;
          x[i] = b; y[i] = b; t++;
          if (metAt === null && x.every((v, j) => v === y[j])) metAt = t;
        }
        function paint() {
          const W = 520, cw = W / n, h = 26;
          let s = "";
          for (let j = 0; j < n; j++) {
            const diff = x[j] !== y[j];
            if (diff) s += `<rect x="${j * cw}" y="0" width="${cw}" height="${2 * h + 14}" rx="2" style="fill:color-mix(in srgb, var(--s2) 22%, transparent)"/>`;
            for (const [row, v] of [[0, x[j]], [1, y[j]]]) {
              s += `<rect x="${j * cw + 1}" y="${4 + row * (h + 6)}" width="${Math.max(1, cw - 2)}" height="${h - 2}" rx="2" style="fill:${v ? "var(--s1)" : "var(--card)"};stroke:var(--line)"/>`;
            }
          }
          svg.setAttribute("viewBox", `0 0 ${W} ${2 * h + 14}`);
          svg.innerHTML = s;
          let d = 0;
          for (let j = 0; j < n; j++) if (x[j] !== y[j]) d++;
          st.update({ t: String(t), d: String(d), m: metAt === null ? "not yet" : String(metAt) });
          const H = horizon(), every = Math.max(1, Math.floor(H / 200));
          const thin = (arr) => arr.filter((_, k) => k % every === 0);
          c.update({
            x: { min: 0, max: H, label: "steps t", name: "t", int: true },
            y: { min: 0, max: 1.02, label: "distance or probability" },
            series: [
              { label: "distance from uniform", color: "var(--s1)", data: thin(curves.dist) },
              { label: "coupling not finished", color: "var(--s2)", data: thin(curves.tail) },
              { label: "union bound", color: "var(--ink-3)", dash: "5 4", data: thin(curves.dist.map(([k]) => [k, Math.min(1, n * Math.exp(-k / n))])) },
            ],
            marks: [
              { type: "vline", x: (n / 2) * Math.log(n), label: "½ n ln n", color: "var(--ink-3)", width: 1 },
              { type: "vline", x: Math.min(t, H), label: "now", color: "var(--s2)", width: 1 },
            ],
          });
        }
        function frame() {
          for (let k = 0; k < Math.max(1, Math.round(n / 16)); k++) step();
          paint();
          if (running && t < horizon()) timer = setTimeout(frame, 60);
          else stop();
        }
        function toggle() { if (running) stop(); else { if (t >= horizon()) reset(); running = true; frame(); } }
        function stop() { running = false; clearTimeout(timer); }
        build();
      },
    },
    thumbs: [
      "To show two distributions are close, build them on shared randomness so they usually agree, and bound how often they don't.",
      "To bound a mixing time, couple two copies so that every step has a decent chance of making them agree on something that then stays agreed.",
      T`When every coordinate or card must be touched once, the answer is a coupon collector, about $n\ln n$.`,
      "When coupling two arbitrary states is hard, couple neighbouring states and let path coupling chain them together.",
    ],
    uses: [
      T`<b>Sampling and counting.</b> Rapid mixing of Markov chains is how one samples colourings, matchings and contingency tables, and by Jerrum, Valiant and Vazirani how one approximately counts them.`,
      T`<b>The Poisson approximation.</b> Coupling each coin with a Poisson variable gives Le Cam's bound $\sum_ip_i^2$ on the distance between a sum of coins and a Poisson.`,
      T`<b>Optimal transport.</b> Earth-mover distance compares images, distributions of data and generative models, and its dual is the basis of Wasserstein generative adversarial networks.`,
      T`<b>Card shuffling.</b> The same questions for riffle shuffles have exact answers. A deck of $n$ cards needs about $\frac32\log_2n$ riffle shuffles, and $7$ get a $52$-card deck most of the way to random (Bayer and Diaconis).`,
    ],
    refs: [
      { title: "Markov Chains and Mixing Times", by: "David Levin, Yuval Peres and Elizabeth Wilmer", year: 2017, url: "https://pages.uoregon.edu/dlevin/MARKOV/", note: T`Chapter 4 defines mixing time, chapter 5 bounds it by coupling, with the hypercube and card shuffles, and chapter 14 covers path coupling and colourings.` },
      { title: "Probability and Computing", by: "Michael Mitzenmacher and Eli Upfal", year: 2017, note: T`Chapter 12 is on coupling of Markov chains, with shuffling, the hypercube, path coupling and sampling colourings.` },
      { title: "Reversible Markov Chains and Random Walks on Graphs", by: "David Aldous and James Fill", year: 2014, url: "https://www.stat.berkeley.edu/~aldous/RWG/book.html", note: T`A free book-length treatment of mixing, with many coupling arguments for walks on graphs.` },
    ],
  },

  problems: [
    {
      id: "coupling",
      title: "The best coupling",
      level: 1,
      gen: (r) => r.pick([[0.3, 0.5], [0.1, 0.4], [0.25, 0.75]].map(([a, b]) => ({ a, b }))),
      prompt: (p) => T`$X \sim \Ber(${p.a})$ and $Y \sim \Ber(${p.b})$ can be jointly distributed however you like. What is the smallest possible $\Pr[X \ne Y]$?`,
      answer: { type: "number", tol: 0.002, value: (p) => p.b - p.a, traps: [{ value: (p) => p.a * (1 - p.b) + p.b * (1 - p.a), say: "That's for independent $X$ and $Y$. You may correlate them." }] },
      hints: [
        (p) => T`Try a shared source of randomness. Draw $U$ uniform on $[0,1]$ and set $X = \one[U < ${p.a}]$ and $Y = \one[U < ${p.b}]$.`,
        (p) => T`With that coupling, $X \ne Y$ exactly when $${p.a} \le U < ${p.b}$. No coupling can do better than $|\Pr[X = 1] - \Pr[Y = 1]|$.`,
      ],
      solution: (p) => T`With a shared uniform $U$, $X \ne Y$ exactly when $${p.a} \le U < ${p.b}$, which has probability $${N(p.b - p.a, 3)}$. No coupling does better, by the coupling inequality with $A = \{1\}$, which gives $\Pr[X \ne Y] \ge |\Pr[X = 1] - \Pr[Y = 1]| = ${N(p.b - p.a, 3)}$. In general $\min\Pr[X \ne Y] = \TV(P, Q)$, and the optimal coupling agrees on the overlap $\min(P(x), Q(x))$.`,
      takeaway: "TV is the smallest disagreement probability over all couplings.",
      followups: [
        {
          id: "coupling-poisson",
          title: "Coupling a coin with a Poisson",
          teaser: "The coupling behind the Poisson approximation.",
          level: 2,
          gen: (r, p) => ({ ...p, q: r.pick([0.1, 0.05]) }),
          prompt: (p) => T`What is $\TV(\Ber(${p.q}), \Poi(${p.q}))$? Le Cam's bound for sums of Bernoullis comes from adding these up.`,
          answer: { type: "number", approx: true, tol: 0.01, value: (p) => p.q * (1 - Math.exp(-p.q)) },
          hints: [
            T`Compare the two pmfs at $0$, at $1$, and on $\{2, 3, \dots\}$.`,
            T`TV is the total amount by which one pmf exceeds the other. The Bernoulli exceeds the Poisson only at $1$, by $p - pe^{-p}$.`,
          ],
          solution: (p) => T`At $0$ the values are $1 - p$ and $e^{-p}$, and the Poisson is larger by $e^{-p} - 1 + p$. At $1$ they are $p$ and $pe^{-p}$, and the Bernoulli is larger by $p(1 - e^{-p})$. Beyond that the Poisson has $1 - e^{-p} - pe^{-p}$ and the Bernoulli $0$. The total excess of the Bernoulli is $p(1 - e^{-p}) = ${N(p.q * (1 - Math.exp(-p.q)), 3)} \le p^2$. Couple each $\Ber(p_i)$ with a $\Poi(p_i)$ so that they disagree with probability at most $p_i^2$. Then the sums disagree with probability at most $\sum_i p_i^2$, which is Le Cam's theorem.`,
          takeaway: T`Couple coordinate by coordinate, then union bound, to get $\TV(\sum\Ber(p_i), \Poi(\sum p_i)) \le \sum p_i^2$.`,
        },
      ],
    },

    {
      id: "sand",
      title: "Moving sand along a line",
      level: 1,
      gen: (r) => ({ k: r.pick([4, 5, 6]) }),
      prompt: (p) => T`A distribution puts probability $\frac1{${p.k}}$ on each of the points $0, 1, \dots, ${p.k - 1}$ of a line. Another puts everything at $0$. Moving probability $m$ a distance $\ell$ costs $m\ell$. What is the earth-mover distance between them?`,
      answer: {
        type: "number", value: (p) => (p.k - 1) / 2,
        traps: [
          { value: (p) => (p.k - 1) / p.k, say: "That's the total variation distance, which charges every move the same. Here a move costs its length." },
          { value: (p) => (p.k * (p.k - 1)) / 2, say: (p) => T`That moves a whole unit from each point. Each point only holds $\frac1{${p.k}}$.` },
        ],
      },
      hints: [
        T`Everything has to end up at $0$, so there's only one transport plan.`,
        (p) => T`The mass at point $j$ travels distance $j$, so the cost is $\frac1{${p.k}}(0 + 1 + \dots + ${p.k - 1})$.`,
      ],
      solution: (p) => T`All the sand must go to $0$, so the only plan moves the $\frac1{${p.k}}$ at each point $j$ a distance $j$. The cost is $\frac1{${p.k}}\cdot\frac{${p.k - 1}\cdot${p.k}}{2} = ${N((p.k - 1) / 2, 3)}$, the mean distance from $0$. Total variation is $1 - \frac1{${p.k}} = ${N((p.k - 1) / p.k, 3)}$, the mass that has to move at all, and the earth-mover distance also charges for how far it goes.`,
      takeaway: "Earth-mover distance charges for how far probability moves, and total variation only for how much moves.",
    },

    {
      id: "hypercube",
      title: "Two walkers on opposite corners",
      level: 2,
      gen: (r) => ({ n: r.pick([50, 100, 200]) }),
      prompt: (p) => T`Two copies of the lazy walk on $\{0,1\}^{${p.n}}$ start at opposite corners, all zeros and all ones. At each step both use the same random coordinate and the same fresh random bit. On average, how many steps until the two copies are equal?`,
      answer: {
        type: "number", approx: true, value: (p) => p.n * harmonic(p.n),
        traps: [
          { value: (p) => p.n * Math.log(4 * p.n), say: T`That's when the union bound pushes $\Pr[\tau > t]$ below $\frac14$. The question asks for the mean.` },
          { value: (p) => p.n * Math.log(p.n), say: T`That's $n\ln n$, which leaves out the $\gamma n$ term of the coupon collector's mean.` },
        ],
      },
      hints: [
        "After a coordinate has been chosen, do the two copies agree there? Can they agree there before it has been chosen?",
        (p) => T`They differ everywhere at the start, so they're equal exactly when all $${p.n}$ coordinates have been chosen. That's the coupon collector.`,
      ],
      solution: (p) => T`A chosen coordinate gets the same fresh bit in both copies and agrees from then on, while an unchosen one still holds $0$ in one copy and $1$ in the other. So the copies are equal exactly when every coordinate has been chosen, and the coupon collector takes $${p.n}H_{${p.n}} \approx ${N(p.n * harmonic(p.n), 4)}$ steps on average. The tail is what the mixing bound needs, $\Pr[\tau > t] \le ${p.n}e^{-t/${p.n}}$, which is $\frac14$ at $${p.n}\ln${4 * p.n} \approx ${N(p.n * Math.log(4 * p.n), 3)}$ steps.`,
      takeaway: T`The hypercube coupling is a coupon collector, so the copies meet after about $n\ln n$ steps.`,
      check: (p, r) => { let tot = 0; const m = 4000; for (let k = 0; k < m; k++) { const seen = new Uint8Array(p.n); let c = 0, s = 0; while (c < p.n) { const i = Math.floor(r() * p.n); s++; if (!seen[i]) { seen[i] = 1; c++; } } tot += s; } return { value: tot / m, tol: 0.03 }; },
      followups: [
        {
          id: "hypercubelower",
          title: "A test that sees the start",
          teaser: "How long does the starting point stay visible?",
          level: 2,
          prompt: (p) => T`The same walk on $\{0,1\}^{${p.n}}$ starts at all zeros. Count its $1$s, and write $n = ${p.n}$. Under the uniform distribution the count is $\frac n2$ give or take $\frac{\sqrt n}{2}$. Using $(1 - \frac1n)^t \approx e^{-t/n}$, at what time $t$ has the walk's expected shortfall of $1$s below $\frac n2$ shrunk to $\frac{\sqrt n}{2}$?`,
          answer: {
            type: "number", approx: true, value: (p) => (p.n / 2) * Math.log(p.n),
            traps: [{ value: (p) => p.n * Math.log(p.n), say: T`That makes the shortfall $\frac12$, far below the uniform count's own spread of $\frac{\sqrt n}{2}$.` }],
          },
          hints: [
            "A coordinate that has never been chosen is still 0. One that has been chosen is a fair bit.",
            (p) => T`So the expected number of $1$s is $\frac n2\big(1 - (1 - \frac1n)^t\big)$, a shortfall of about $\frac n2e^{-t/n}$. Set that equal to $\frac{\sqrt n}{2}$.`,
          ],
          solution: (p) => T`Each coordinate is untouched with probability about $e^{-t/n}$ and otherwise a fair bit, so the expected count of $1$s falls short of $\frac n2$ by about $\frac n2e^{-t/n}$. That equals $\frac{\sqrt n}{2}$ when $e^{-t/n} = n^{-1/2}$, at $t = \frac n2\ln n \approx ${N((p.n / 2) * Math.log(p.n), 3)}$. Before then, counting $1$s tells the walk from uniform with a good advantage, so it hasn't mixed. The coupling bound $n\ln(4n)$ is about twice the truth. The walk mixes abruptly near $\frac n2\ln n$, which is called a cutoff.`,
          takeaway: T`Counting $1$s shows the hypercube walk hasn't mixed before about $\frac n2\ln n$ steps, half the coupling bound.`,
          check: (p) => ({ value: Math.log(Math.sqrt(p.n)) / -Math.log(1 - 1 / p.n), tol: 0.03 }),
        },
      ],
    },

    {
      id: "shuffle",
      title: "Two decks that meet",
      level: 2,
      prompt: () => T`The random-to-top shuffle moves a uniformly random card to the top. Two decks of $52$ cards in different orders are coupled by moving the card with the same name in both. The coupling argument says the decks agree once every card has been moved at least once. On average, how many moves does that take?`,
      answer: {
        type: "number", approx: true, tol: 0.02, value: () => 52 * harmonic(52),
        traps: [
          { value: () => 52 * Math.log(52), say: T`That's $n\ln n$, which leaves out the $\gamma n$ term of the coupon collector's mean $nH_n$.` },
          { value: () => 52 * (harmonic(52) - 1), say: "That's the time until all but one card has been moved. The question asks for every card." },
        ],
      },
      hints: [
        "First check the claim. Once a card has been moved, where is it in each deck, compared with the other cards that have been moved?",
        T`The moved cards sit on top of both decks in the same order. Waiting for all $52$ to be moved is a coupon collector.`,
      ],
      solution: () => T`The cards moved so far sit at the top of both decks in the same order, most recent first, and the unmoved cards sit below them. Moving any card keeps that true, so the decks agree once all $52$ cards have been moved. That takes $52H_{52} \approx ${N(52 * harmonic(52), 4)}$ moves on average. The decks actually agree a little sooner, as soon as only one card is left unmoved, since it's then at the bottom of both. That saves the wait for the last card, $52$ moves on average, and the argument doesn't need it.`,
      takeaway: T`Coupling by card name turns random-to-top into a coupon collector, about $n\ln n$ moves.`,
      check: (p, r) => { let tot = 0; const m = 20000; for (let k = 0; k < m; k++) { const seen = new Uint8Array(52); let c = 0, s = 0; while (c < 52) { const i = Math.floor(r() * 52); s++; if (!seen[i]) { seen[i] = 1; c++; } } tot += s; } return { value: tot / m, tol: 0.02 }; },
      followups: [
        {
          id: "shuffleposition",
          title: "Coupling by position",
          teaser: "A coupling that looks just as good.",
          level: 2,
          prompt: () => T`Now couple the two decks differently. At each step pick a uniformly random position $i$, and move the card at position $i$ to the top of both decks. Each deck still moves a uniformly random card. When do two decks that start in different orders first agree?`,
          answer: {
            type: "choice",
            options: () => ["Never", T`After about $52H_{52}$ moves, as before`, T`After about $52^2$ moves`, "After about 26 moves"],
            correct: () => 0,
            why: [null, "Choosing a position doesn't make the cards line up. Look at which card sits where in each deck.", "No amount of time helps. Look at what stays the same from step to step.", "No amount of time helps. Look at what stays the same from step to step."],
          },
          hints: [
            "Both decks have the same rearrangement of positions applied to them at every step.",
            "Label each card of the first deck by the card at the same position in the second deck. Does a step change that matching?",
          ],
          solution: () => T`Moving the card at position $i$ to the top is the same rearrangement of positions in both decks. So the card at any given position in one deck is always matched with the card at that position in the other, by the same pairing of names it started with. If the decks start in different orders, that pairing isn't the identity, and they never agree. The coupling is faithful but useless, which is why the good coupling follows names rather than positions.`,
          takeaway: "A faithful coupling can still never meet. It has to make the copies agree on something that then stays agreed.",
        },
      ],
    },

    {
      id: "colourings",
      title: "Colourings by path coupling",
      level: 3,
      gen: (r) => ({ d: r.pick([3, 4, 10]) }),
      prompt: (p) => T`Glauber dynamics on colourings of a graph with $n$ vertices and maximum degree $${p.d}$ picks a uniformly random vertex $w$ and a uniformly random colour $c$ out of $q$, and gives $w$ colour $c$ if no neighbour of $w$ has it. Couple two colourings $X$ and $Y$ that differ only at vertex $v$. Use the same $w$, and the same $c$, except that when $w$ is a neighbour of $v$ the colours $X(v)$ and $Y(v)$ are swapped between the copies. What is the smallest $q$ for which the expected number of vertices where they differ goes down after one step, for every such graph and pair?`,
      answer: {
        type: "number", int: true, value: (p) => 2 * p.d + 1,
        traps: [
          { value: (p) => p.d + 2, say: T`That many colours keep the chain connected, but the copies can still drift apart. Compare the chances of a step that removes the disagreement and one that adds one.` },
          { value: (p) => 2 * p.d, say: T`At $q = 2\Delta$ the two chances can balance exactly, so the distance needn't go down.` },
        ],
      },
      hints: [
        T`The disagreement can only disappear when $w = v$. For which colours $c$ do both copies recolour $v$ to the same colour?`,
        T`It can only spread when $w$ is a neighbour of $v$. With the swap, check what happens for $c = X(v)$ and for $c = Y(v)$. One of them is blocked in both copies.`,
        T`So the distance drops with probability at least $\frac{q - \Delta}{qn}$ and rises with probability at most $\frac{\Delta}{qn}$, where $\Delta$ is the maximum degree.`,
      ],
      solution: (p) => T`Write $a = X(v)$ and $b = Y(v)$, and $\Delta = ${p.d}$.
        <ul>
          <li><b>$w = v$, probability $\frac1n$.</b> The neighbours of $v$ look the same in both copies, so the same $c$ is allowed in both or blocked in both. At most $\Delta$ colours are blocked, so with probability at least $\frac{q - \Delta}{q}$ both copies give $v$ the same colour and the disagreement disappears.</li>
          <li><b>$w$ a neighbour of $v$, at most $\Delta$ choices.</b> If $c$ isn't $a$ or $b$, it's allowed in both or neither. If $X$ draws $c = a$, then $Y$ uses $b$, and both are blocked by $v$'s own colour. Only $c = b$ in $X$, paired with $a$ in $Y$, can recolour $w$ differently in the two copies. That has probability $\frac1q$ for each neighbour.</li>
          <li><b>Any other $w$.</b> Both copies do the same thing.</li>
        </ul>
        So the expected change in distance is at most $\frac{\Delta - (q - \Delta)}{qn} = -\frac{q - 2\Delta}{qn}$, which is negative exactly when $q > 2\Delta$. A star with $v$ at the centre and leaves of different colours makes both bounds exact, so at $q = 2\Delta$ the distance needn't shrink. The answer is $q = ${2 * p.d + 1}$. Path coupling then gives mixing in $O(n\log n)$ steps, which is Jerrum's theorem, proved this way by Bubley and Dyer.`,
      takeaway: T`With the swap coupling, path coupling contracts when $q > 2\Delta$, so Glauber dynamics samples colourings in $O(n\log n)$ steps.`,
      followups: [
        {
          id: "colourcycle",
          title: "Colouring a cycle",
          teaser: "Turn the contraction into a number of steps.",
          level: 2,
          gen: (r) => ({ q: r.pick([5, 6]) }),
          prompt: (p) => T`Run the same chain on the cycle $C_{100}$ with $q = ${p.q}$ colours. Two colourings differ in at most $100$ vertices. If each step shrinks the expected distance by a factor $1 - \alpha$, then $\Pr[X_t \ne Y_t] \le 100e^{-\alpha t}$. About how many steps make the distance from stationary at most $\frac14$?`,
          answer: { type: "number", approx: true, value: (p) => (Math.log(400) * p.q * 100) / (p.q - 4) },
          hints: [
            T`On a cycle $\Delta = 2$, so one step shrinks the expected distance by a factor $1 - \alpha$ with $\alpha = \frac{q - 2\Delta}{qn}$.`,
            (p) => T`Here $\alpha = \frac{${p.q - 4}}{${100 * p.q}}$. Solve $100e^{-\alpha t} = \frac14$.`,
          ],
          solution: (p) => T`With $\Delta = 2$ and $n = 100$, $\alpha = \frac{${p.q} - 4}{${p.q}\cdot100} = \frac1{${(100 * p.q) / (p.q - 4)}}$. Then $100e^{-\alpha t} = \frac14$ at $t = \frac{\ln400}{\alpha} \approx ${N((Math.log(400) * p.q * 100) / (p.q - 4), 4)}$. More colours make each step more likely to help, and the bound falls as $q$ grows.`,
          takeaway: T`Path coupling turns a contraction $1 - \alpha$ per step into a mixing time of $\frac{\ln D + \ln(1/\eps)}{\alpha}$.`,
        },
      ],
    },
  ],
};
