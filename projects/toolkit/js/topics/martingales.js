import { patternWait, betaPdf, rng as makeRng } from "../num.js?v=0a30da4a7181";
import { fmtTex as N, fmt } from "../format.js?v=0a30da4a7181";
import { chart } from "../plot.js?v=0a30da4a7181";
import { curves, pairedBars } from "../viz/pics.js?v=0a30da4a7181";
import { controls, stats, div } from "../widgets.js?v=0a30da4a7181";

const T = String.raw;

const ruinWin = (k, Nn, p) => {
  if (Math.abs(p - 0.5) < 1e-12) return k / Nn;
  const r = (1 - p) / p;
  return (Math.pow(r, k) - 1) / (Math.pow(r, Nn) - 1);
};
const ruinTime = (k, Nn, p) => {
  if (Math.abs(p - 0.5) < 1e-12) return k * (Nn - k);
  const q = 1 - p;
  return k / (q - p) - (Nn / (q - p)) * ((1 - Math.pow(q / p, k)) / (1 - Math.pow(q / p, Nn)));
};

// only self-overlapping patterns: for the others the answer is just 2^length
const PATTERNS = ["HTH", "HHH", "HTHT", "HHHH", "HTTH", "THTH", "HTHH"];

export default {
  id: "martingales",
  name: "Martingales & stopping times",
  short: "Martingales",
  area: "conc",
  blurb: "Fair games, optional stopping, and concentration for functions of many independent choices.",
  seeAlso: ["chernoff", "walks", "distributions"],
  learn: {
    intro: T`A martingale is a fair game, a sequence $X_0, X_1, \dots$ with $\E[X_{t+1} \mid \text{history}] = X_t$. The standard example is your fortune when you bet on fair coin flips. Every bet has expected gain $0$, so your expected fortune after the next flip is your fortune now, however you choose your bets. Two ideas make martingales a standard tool.

    **Optional stopping.** A **stopping time** $\tau$ is a rule for when to stop that only looks at the past, like "stop once you're $10$ ahead", but not "stop just before your next loss". If you stop a fair game at a sensible stopping time, it is still fair, so $\E[X_\tau] = \E[X_0]$. Choosing the right martingale and stopping time turns many hitting-time and ruin questions into one-line calculations.

    **Concentration without independence.** If $X_t$ changes by at most $c_t$ per step, then $X_n$ is concentrated like a sum of independent bounded terms (Azuma–Hoeffding). Revealing the inputs of a function one at a time (a Doob martingale) turns this into McDiarmid's inequality. Any function of independent inputs that no single input can change much is sharply concentrated.`,
    facts: [
      { name: "Martingale", tex: T`$$\E[X_{t+1} \mid X_0, \dots, X_t] = X_t$$`, when: T`A gambler's fortune in a fair game is the standard example. With $\le$ in place of $=$ it is a supermartingale, an unfavourable game.` },
      { name: "Optional stopping", tex: T`$$\E[X_\tau] = \E[X_0]$$`, when: T`Holds if $\tau$ is a stopping time and either $\tau$ is bounded, or $|X_t|$ is bounded up to $\tau$, or $\E[\tau] < \infty$ and the increments are bounded. Without such a condition it can fail.` },
      { name: "Azuma–Hoeffding", tex: T`$$|X_t - X_{t-1}| \le c_t \implies \Pr\big[|X_n - X_0| \ge \lambda\big] \le 2\exp\!\Big(-\frac{\lambda^2}{2\sum_t c_t^2}\Big)$$`, when: "The increments may depend on each other. Only the bounded differences matter." },
      { name: "McDiarmid (bounded differences)", tex: T`$$|f(x) - f(x')| \le c_i \text{ when } x, x' \text{ differ in coordinate } i \implies \Pr\big[|f(X) - \E[f(X)]| \ge \lambda\big] \le 2\exp\!\Big(-\frac{2\lambda^2}{\sum_i c_i^2}\Big)$$`, when: T`For independent $X_1, \dots, X_n$. Examples include the chromatic number of $G(n,\tfrac12)$, the number of empty bins and the length of the longest increasing subsequence.` },
      { name: "Gambler's ruin", tex: T`$$\Pr[\text{reach } N \text{ before } 0 \mid \text{start at } k] = \frac{k}{N}\ \ (p = \tfrac12), \qquad \frac{(q/p)^k - 1}{(q/p)^N - 1}\ \ (p \ne \tfrac12)$$`, when: T`In the fair case the expected duration is $k(N-k)$.` },
    ],
    sections: [
      {
        title: "Worked example",
        body: T`A fair $\pm1$ walk starts at $0$ and stops when it hits $+10$ or $-5$. How likely is it to hit $+10$ first, and how long does it take?

        Shift everything up by $5$, so the walk starts at $k = 5$ and stops at $0$ or $N = 15$. The fortune is a martingale and the walk stops at a bounded position, so optional stopping applies. $\E[S_\tau] = 5$ and $S_\tau \in \{0, 15\}$, so $\Pr[\text{hit } 15] = 5/15 = 1/3$.

        For the time, use $S_t^2 - t$, which is also a martingale. Optional stopping gives $5^2 = \E[S_\tau^2] - \E[\tau] = 15^2\cdot\tfrac13 - \E[\tau]$, so $\E[\tau] = 75 - 25 = 50$. That is $k(N - k) = 5\cdot 10$.

        Neither answer needed a recursion or a system of equations. All the work went into choosing the martingale.`,
      },
      {
        title: T`What a martingale is, and why it's useful`,
        body: T`A martingale is a sequence $X_0, X_1, \dots$ in which each step is fair given the past, $\E[X_{t+1} \mid X_0, \dots, X_t] = X_t$. Your fortune in a fair game is the basic example. The steps don't have to be independent or identically distributed. The size of a bet can depend on everything so far, and only the conditional mean of each step has to be $0$.

        That's what makes the idea so useful. Sums of independent variables are a special case, but most algorithms and random structures don't have independent parts, and martingales can handle those because they only need a bound on each step.

        **Azuma–Hoeffding** says that if every step has $|X_t - X_{t-1}| \le c_t$, then $\Pr[X_n - X_0 \ge \lambda] \le \exp\big(-\frac{\lambda^2}{2\sum_tc_t^2}\big)$. The proof follows Hoeffding's. Bound the moment generating function of each step given the past, and peel off the steps one at a time using the tower rule.

        **Optional stopping** says that a fair game stays fair even if you choose when to stop, provided your rule can't see the future and the game can't run away. That one fact gives hitting probabilities and expected durations with almost no calculation.`,
      },
      {
        title: "Three martingales from one random walk",
        body: T`Let $S_t$ be a $\pm1$ random walk started at $k$, stopped at the first time $\tau$ it hits $0$ or $N$.
        <ul>
          <li>For a fair walk, $S_t$ is a martingale. Optional stopping gives $k = \E[S_\tau] = N\cdot\Pr[\text{hit } N]$, so $\Pr[\text{hit } N] = k/N$.</li>
          <li>For a fair walk, $S_t^2 - t$ is a martingale, since $\E[S_{t+1}^2 \mid S_t] = S_t^2 + 1$. So $k^2 = \E[S_\tau^2] - \E[\tau] = N^2\cdot\frac kN - \E[\tau]$, giving $\E[\tau] = k(N-k)$.</li>
          <li>For a biased walk with $\Pr[+1] = p$, $(q/p)^{S_t}$ is a martingale, which gives the biased ruin probability the same way.</li>
        </ul>
        The art is in guessing the martingale, and the stopping theorem does the rest.`,
      },
      {
        title: "When optional stopping fails",
        body: T`The doubling strategy bets $1$, then $2$, then $4$, and so on until the first win, and always ends exactly $1$ ahead. The fortune is a martingale and the stopping time is finite with probability $1$, yet $\E[X_\tau] = 1 \ne 0$. The stopping time is fine, with $\E[\tau] = 2$. What fails is boundedness. The bets grow without limit, and before the first win the fortune can be arbitrarily far below zero.

        The same thing happens to a fair walk that stops on first reaching $+1$. It gets there with probability $1$, but $\E[\tau] = \infty$. Before applying optional stopping, check that the stopping time is bounded, or that the walk stays bounded until it stops, or that $\E[\tau]$ is finite and each step is bounded.`,
      },
      {
        title: "Doob martingales, or revealing randomness one piece at a time",
        body: T`For any $f(X_1, \dots, X_n)$, set $Z_t = \E[f \mid X_1, \dots, X_t]$. Then $Z_0 = \E[f]$, $Z_n = f$, and $Z_t$ is a martingale. If changing $X_t$ changes $f$ by at most $c_t$ and the $X_i$ are independent, then $|Z_t - Z_{t-1}| \le c_t$, and Azuma gives McDiarmid. In the random graph $G(n, p)$, where each edge is present independently with probability $p$, revealing vertices one at a time (the vertex exposure martingale) shows the chromatic number is concentrated in an interval of length $O(\sqrt n)$, without knowing what it is.`,
      },
    ],
    playground: {
      title: "Fair games and Pólya's urn",
      caption: T`In <b>Gambler's ruin</b>, walks start at $k$ and stop at $0$ or $N$. Compare the fraction that reach $N$ and the average duration with the formulas. In <b>Pólya's urn</b>, draw a ball and return it with another of the same colour. The red fraction is a martingale and converges, but to a <i>random</i> limit with a Beta distribution.`,
      mount(el) {
        const r = makeRng();
        let mode = "ruin";
        const top = div(el, "");
        const host = div(el, "");
        controls(top, [{ id: "mode", type: "seg", options: [["ruin", "Gambler's ruin"], ["urn", "Pólya's urn"]], value: mode }], (v) => { mode = v.mode; build(); });
        function build() {
          host.innerHTML = "";
          if (mode === "ruin") ruin(host); else urn(host);
        }
        function ruin(h) {
          let k = 10, Nn = 30, p = 0.5;
          const ui = controls(h, [
            { id: "k", type: "range", label: "start k", min: 1, max: 49, value: k },
            { id: "N", type: "range", label: "target N", min: 5, max: 50, value: Nn },
            { id: "p", type: "range", label: "Pr[+1]", min: 0.4, max: 0.6, step: 0.01, value: p, fmt: (v) => v.toFixed(2) },
            { id: "go", type: "button", label: "Run 400 walks", primary: true, onClick: () => run() },
          ], (v) => { k = Math.min(v.k, v.N - 1); Nn = v.N; p = v.p; run(); });
          const c = chart(h, { height: 250, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [], hover: false });
          const st = stats(h, [{ id: "win", label: "Reached N", sub: true }, { id: "dur", label: "Average duration", sub: true }]);
          function run() {
            if (k >= Nn) { k = Nn - 1; ui.set("k", k); }
            const paths = [];
            let wins = 0, tot = 0, longest = 0;
            for (let w = 0; w < 400; w++) {
              let s = k, t = 0;
              const path = w < 25 ? [[0, s]] : null;
              while (s > 0 && s < Nn && t < 200000) {
                s += r() < p ? 1 : -1;
                t++;
                if (path) path.push([t, s]);
              }
              if (s >= Nn) wins++;
              tot += t;
              if (path) { paths.push(path); longest = Math.max(longest, t); }
            }
            const xmax = Math.max(10, Math.min(longest, 4 * ruinTime(k, Nn, p) + 20));
            c.update({
              x: { min: 0, max: xmax, label: "step", int: true },
              y: { min: 0, max: Nn, label: "fortune", int: true },
              series: paths.map((pa) => ({ color: pa[pa.length - 1][1] >= Nn ? "var(--s1)" : "var(--s2)", width: 1.2, opacity: 0.55, data: pa.filter((d) => d[0] <= xmax), nohover: true })),
              marks: [{ type: "hline", y: Nn, label: `N = ${Nn}`, color: "var(--s1)" }, { type: "hline", y: k, label: `start ${k}`, color: "var(--ink-3)" }],
            });
            st.update({
              win: { value: fmt(wins / 400, 3), sub: `formula ${fmt(ruinWin(k, Nn, p), 3)}` },
              dur: { value: fmt(tot / 400, 4), sub: `formula ${fmt(ruinTime(k, Nn, p), 4)}` },
            });
          }
          run();
        }
        function urn(h) {
          let a = 1, b = 1;
          controls(h, [
            { id: "a", type: "range", label: "red to start", min: 1, max: 6, value: a },
            { id: "b", type: "range", label: "blue to start", min: 1, max: 6, value: b },
            { id: "go", type: "button", label: "Run again", primary: true, onClick: () => run() },
          ], (v) => { a = v.a; b = v.b; run(); });
          const row = div(h, "viz-row");
          const left = div(row, ""), right = div(row, "");
          div(left, "viz-caption", "Red fraction over 400 draws (30 urns)");
          div(right, "viz-caption", "Final fraction across 3,000 urns vs Beta(a, b)");
          const c1 = chart(left, { height: 230, x: { min: 0, max: 400 }, y: { min: 0, max: 1 }, series: [], hover: false });
          const c2 = chart(right, { height: 230, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [] });
          function run() {
            const trajs = [];
            const finals = new Array(20).fill(0);
            for (let u = 0; u < 3000; u++) {
              let R = a, B = b;
              const path = u < 30 ? [[0, R / (R + B)]] : null;
              for (let t = 1; t <= 400; t++) {
                if (r() < R / (R + B)) R++; else B++;
                if (path && t % 4 === 0) path.push([t, R / (R + B)]);
              }
              if (path) trajs.push(path);
              finals[Math.min(19, Math.floor((R / (R + B)) * 20))]++;
            }
            c1.update({ series: trajs.map((pa) => ({ color: "var(--s1)", width: 1.2, opacity: 0.5, data: pa, nohover: true })), x: { min: 0, max: 400, label: "draws" }, y: { min: 0, max: 1, label: "red fraction" } });
            const hist = finals.map((c, i) => [i / 20 + 0.025, (c / 3000) * 20]);
            const dens = [];
            for (let x = 0.005; x < 1; x += 0.01) dens.push([+x.toFixed(3), betaPdf(a, b, x)]);
            const ymax = Math.max(...hist.map((d) => d[1]), ...dens.map((d) => d[1])) * 1.1;
            c2.update({
              x: { min: 0, max: 1, label: "final red fraction", name: "fraction" },
              y: { min: 0, max: ymax, label: "density" },
              series: [
                { label: "simulated", color: "var(--s1)", type: "bars", data: hist, opacity: 0.85 },
                { label: `Beta(${a}, ${b})`, color: "var(--s2)", data: dens },
              ],
            });
          }
          run();
        }
        build();
      },
    },
    thumbs: [
      T`For an expected hitting time or a hitting probability, look for a martingale that is constant on the boundary, such as $S_t$, $S_t^2 - t$, $(q/p)^{S_t}$ or $e^{\lambda S_t}/(\cosh\lambda)^t$.`,
      T`Check the optional stopping conditions. "Wait until a fair walk hits $+1$" gives $\E[S_\tau] = 1 \ne 0$, because that stopping time has infinite expectation.`,
      T`For concentration of a complicated function of independent choices, ask only how much one choice can change the answer. McDiarmid then gives a $\sqrt{\sum c_i^2}$ window.`,
      T`A martingale that converges need not converge to its starting value. Pólya's urn draws a ball and puts it back with another of the same colour, and its fraction of red balls is a martingale that converges to a random limit.`,
    ],
    uses: [
      T`<b>Random walk analysis.</b> Hitting times on paths, and the $O(n^2)$ bound for the random-walk 2-SAT algorithm.`,
      T`<b>Random graphs.</b> The chromatic number of $G(n,p)$ is concentrated on $O(\sqrt n)$ values (Shamir and Spencer), and on a few values for sparse graphs.`,
      T`<b>Algorithms.</b> Randomized rounding with adaptive choices, online algorithms, and regret bounds for bandits all use martingale concentration.`,
      T`<b>Pattern matching.</b> The gambler argument gives expected waiting times of patterns such as ABRACADABRA.`,
    ],
    refs: [
      { title: "Probability and Computing", by: "Michael Mitzenmacher and Eli Upfal", year: 2017, note: T`Chapter 13 covers martingales, stopping times, Azuma's inequality and bounded differences, with algorithmic applications.` },
      { title: "The Probabilistic Method", by: "Noga Alon and Joel Spencer", year: 2016, note: T`Chapter 7 proves concentration for random graphs with vertex and edge exposure martingales.` },
      { title: "Probability with Martingales", by: "David Williams", year: 1991, note: T`A short, careful book on martingales, including when optional stopping holds and why.` },
    ],
  },

  problems: [
    {
      id: "ruin",
      title: "Gambler's ruin",
      level: 1,
      gen: (r) => {
        const k = r.pick([10, 20, 30]);
        const Nn = r.pick([40, 50, 100].filter((x) => x > k));
        return { k, N: Nn };
      },
      prompt: (p) => T`You start with $${p.k}$ chips and repeatedly bet $1$ chip on a fair coin flip. You stop when you have $${p.N}$ chips or none. What is the probability that you reach $${p.N}$?`,
      answer: { type: "number", tol: 0.001, value: (p) => p.k / p.N },
      hints: [
        T`Your fortune $S_t$ is a martingale, and the game stops at a time $\tau$. Optional stopping gives $\E[S_\tau] = S_0$.`,
        (p) => T`$S_\tau$ is either $${p.N}$ (with the probability $q$ you want) or $0$. So $\E[S_\tau] = ${p.N}q$.`,
      ],
      solution: (p) => T`$S_t$ is a martingale, and $\tau$ has finite expectation with bounded increments, so $\E[S_\tau] = S_0 = ${p.k}$. But $S_\tau$ is $${p.N}$ with probability $q$ and $0$ otherwise, so $${p.N}q = ${p.k}$ and $q = ${p.k}/${p.N} = ${N(p.k / p.N, 4)}$.`,
      check: (p, r) => {
        let w = 0;
        for (let t = 0; t < 4000; t++) { let s = p.k; while (s > 0 && s < p.N) s += r() < 0.5 ? 1 : -1; if (s === p.N) w++; }
        return { value: w / 4000, tol: 0.08 };
      },
      takeaway: T`In a fair game, the probability of reaching $N$ before $0$ from $k$ is $k/N$.`,
      followups: [
        {
          id: "ruin-time",
          title: "How long does it take?",
          teaser: "How many bets does that take on average?",
          level: 2,
          prompt: (p) => T`Same game, starting at $${p.k}$ and stopping at $0$ or $${p.N}$. What is the expected number of bets?`,
          answer: { type: "number", tol: 0.001, value: (p) => p.k * (p.N - p.k) },
          hints: [
            T`$S_t^2 - t$ is also a martingale, because $\E[S_{t+1}^2 \mid S_t] = S_t^2 + 1$. Apply optional stopping to it.`,
            (p) => T`That gives $${p.k}^2 = \E[S_\tau^2] - \E[\tau]$, and $\E[S_\tau^2] = ${p.N}^2\cdot\Pr[\text{reach } ${p.N}]$.`,
          ],
          solution: (p) => T`$\E[S_{t+1}^2 \mid S_t] = S_t^2 + 1$, so $M_t = S_t^2 - t$ is a martingale. Optional stopping gives $${p.k}^2 = \E[S_\tau^2] - \E[\tau] = ${p.N}^2\cdot\tfrac{${p.k}}{${p.N}} - \E[\tau]$, so $\E[\tau] = ${p.k}\cdot ${p.N - p.k} = ${p.k * (p.N - p.k)}$.

          Starting in the middle of $[0, N]$, a fair game lasts about $N^2/4$ steps. Diffusion covers distance $d$ in about $d^2$ steps.`,
          check: (p, r) => {
            let tot = 0;
            for (let t = 0; t < 3000; t++) { let s = p.k, c = 0; while (s > 0 && s < p.N) { s += r() < 0.5 ? 1 : -1; c++; } tot += c; }
            return { value: tot / 3000, tol: 0.06 };
          },
          takeaway: T`The expected duration is $k(N-k)$, because random walks cover distance $d$ in about $d^2$ steps.`,
        },
        {
          id: "ruin-roulette",
          title: "At the roulette table",
          teaser: "What a small house edge does to those odds.",
          level: 2,
          prompt: (p) => T`Now each bet is on red at an American roulette wheel, so you win each bet with probability $p = 18/38$. Starting with $${p.k}$ chips and stopping at $0$ or $${p.N}$, what is the probability of reaching $${p.N}$?`,
          answer: { type: "number", approx: true, tol: 0.005, value: (p) => ruinWin(p.k, p.N, 18 / 38) },
          hints: [
            T`$(q/p)^{S_t}$ is a martingale, with $q/p = 20/18 = 10/9$.`,
            T`Optional stopping gives $(q/p)^k = \Pr[\text{win}]\,(q/p)^N + (1 - \Pr[\text{win}])\cdot 1$.`,
            (p) => T`Solve for $\Pr[\text{win}]$. You can type it as <code>((10/9)^${p.k} - 1)/((10/9)^${p.N} - 1)</code>.`,
          ],
          solution: (p) => T`With $\rho = q/p = 10/9$, $\rho^{S_t}$ is a martingale, so $\rho^{${p.k}} = \Pr[\text{win}]\,\rho^{${p.N}} + (1 - \Pr[\text{win}])$ and
          $$\Pr[\text{win}] = \frac{\rho^{${p.k}} - 1}{\rho^{${p.N}} - 1} \approx ${N(ruinWin(p.k, p.N, 18 / 38))},$$
          against $${N(p.k / p.N, 3)}$ in a fair game. A $5\%$ edge per bet compounds over the roughly $${N(ruinTime(p.k, p.N, 18 / 38), 3)}$ bets the game lasts. If you must gamble at unfavourable odds, bet everything at once, since bold play maximizes the chance of reaching the target.`,
          visual: (el, p) => curves(el, {
            x: { min: 0.44, max: 0.56, label: "probability of winning each bet" },
            y: { min: 0, max: 1, label: `Pr[reach ${p.N} before 0, from ${p.k}]` },
            fns: [{ label: "ruin formula", color: "var(--s1)", f: (q) => ruinWin(p.k, p.N, q) }],
            marks: [{ type: "vline", x: 18 / 38, label: "roulette 18/38", color: "var(--s8)" }, { type: "vline", x: 0.5, label: "fair", color: "var(--ink-3)", dy: 16 }],
          }),
          takeaway: "A small drift per step dominates over long games, and the ruin probability is exponential in the distance.",
        },
      ],
    },

    {
      id: "exit",
      title: "How long to wander off?",
      level: 2,
      gen: (r) => ({ a: r.pick([5, 10, 30]) }),
      prompt: (p) => T`A simple random walk starts at $0$ and steps $\pm 1$ with equal probability. What is the expected number of steps until it first reaches $+${p.a}$ or $-${p.a}$?`,
      answer: { type: "number", tol: 0.001, value: (p) => p.a * p.a, traps: [{ value: (p) => p.a, say: T`Random walks are slower than that. Their typical displacement after $t$ steps is only $\sqrt t$.` }] },
      hints: [
        T`Use the martingale $S_t^2 - t$ and optional stopping.`,
        T`At the exit time, what is $S_\tau^2$? It's the same whichever side the walk leaves from.`,
      ],
      solution: (p) => T`At the exit time $\tau$ we always have $S_\tau^2 = ${p.a * p.a}$. Optional stopping on $S_t^2 - t$ gives $0 = ${p.a}^2 - \E[\tau]$, so $\E[\tau] = ${p.a * p.a}$. This is gambler's ruin with $k = ${p.a}$ and $N = ${2 * p.a}$, where $k(N-k) = ${p.a * p.a}$.`,
      takeaway: T`The expected time to move distance $a$ is $a^2$.`,
      followups: [
        {
          id: "exit-onesided",
          title: "Waiting for +1",
          teaser: "What if there's only one barrier?",
          level: 2,
          prompt: () => T`Now the walk starts at $0$ and stops only when it reaches $+1$. Let $\tau$ be that time. Which is true?`,
          answer: {
            type: "choice",
            options: () => [T`$\tau$ is finite with probability $1$ and $\E[\tau] = 1$`, T`$\tau$ is finite with probability $1$, but $\E[\tau] = \infty$`, T`$\tau = \infty$ with positive probability`, T`$\E[\tau] = 2$`],
            correct: () => 1,
            why: [T`With probability $1/2$ the first step goes to $-1$, and then you need to climb back.`, null, T`A one-dimensional walk is recurrent, so it hits every level eventually.`, T`If $\E[\tau]$ were finite, optional stopping with bounded increments would give $\E[S_\tau] = 0$. But $S_\tau = 1$.`],
          },
          hints: [
            T`A one-dimensional walk is recurrent, so it reaches $+1$ eventually. The real question is $\E[\tau]$.`,
            T`Suppose $\E[\tau]$ were finite. The steps are bounded, so optional stopping would apply. What would it say about $\E[S_\tau]$?`,
          ],
          solution: () => T`The walk is recurrent, so it reaches $+1$ with probability $1$. (Let $a \to \infty$ in gambler's ruin with barriers at $-a$ and $1$, where $\Pr[\text{hit } 1] = \frac{a}{a+1} \to 1$.) But $\E[\tau] = \infty$. If it were finite, optional stopping with bounded increments would give $\E[S_\tau] = \E[S_0] = 0$, while $S_\tau = 1$. In fact $\Pr[\tau > t] \sim \sqrt{2/(\pi t)}$, a tail too heavy for a finite mean.

          This is the classic failure of optional stopping without its conditions, and the reason "bet until you're ahead" doesn't beat a fair casino. It works with probability 1 but requires unbounded time and credit.`,
          takeaway: T`Hitting $+1$ is certain but takes infinite expected time. Check the stopping conditions.`,
        },
      ],
    },

    {
      id: "polya",
      title: "Pólya's urn",
      level: 2,
      gen: (r) => ({ x: r.pick([0.8, 0.9, 0.95]) }),
      prompt: (p) => T`An urn starts with one red and one blue ball. Repeatedly draw a uniformly random ball and return it together with another ball of the same colour. The fraction of red balls is a martingale and converges to a limit $L$. What is $\Pr[L > ${p.x}]$?`,
      answer: { type: "number", tol: 0.005, value: (p) => 1 - p.x, traps: [{ value: () => 0, say: "The fraction is a martingale with mean 1/2, but it doesn't converge to 1/2. Simulate a few urns in the playground." }] },
      hints: [
        T`Compute the probability that the first $n$ draws give exactly $k$ red. You should find it doesn't depend on $k$.`,
        T`So the number of reds after $n$ draws is uniform on $\{0, 1, \dots, n\}$. What does that make the limit $L$?`,
      ],
      solution: (p) => T`The probability of any particular sequence with $k$ reds among $n$ draws is $\frac{k!\,(n-k)!}{(n+1)!}$. The numerators collect $1\cdot 2\cdots k$ for the reds and $1 \cdots (n-k)$ for the blues, and the denominators are $2\cdot 3\cdots(n+1)$. Multiplying by $\binom nk$ orderings gives $\frac{1}{n+1}$ for every $k$, so the number of reds is uniform on $\{0, \dots, n\}$. So $L$ is uniform on $[0,1]$ and $\Pr[L > ${p.x}] = ${N(1 - p.x, 3)}$.

      The red fraction is a bounded martingale, so it converges almost surely. It just converges to a random limit, and early luck gets locked in.`,
      check: (p, r) => {
        let c = 0;
        for (let u = 0; u < 3000; u++) { let R = 1, B = 1; for (let t = 0; t < 2000; t++) { if (r() < R / (R + B)) R++; else B++; } if (R / (R + B) > p.x) c++; }
        return { value: c / 3000, abs: 0.025 };
      },
      visual: (el, p) => curves(el, {
        x: { min: 0, max: 1, label: "limiting red fraction L" },
        y: { min: 0, max: 1.4, label: "density" },
        fns: [{ label: "Beta(1, 1) = uniform", color: "var(--s1)", type: "area", f: () => 1 }],
        marks: [{ type: "band", x0: p.x, x1: 1, color: "var(--s2)", opacity: 0.25 }, { type: "vline", x: p.x, label: `L > ${p.x}`, color: "var(--s2)" }],
      }),
      takeaway: "Starting from one red and one blue, Pólya's urn has a uniform limiting fraction.",
      followups: [
        {
          id: "polya-21",
          title: "A head start",
          teaser: "Start with two red balls instead of one.",
          level: 2,
          prompt: (p) => T`Now start with two red balls and one blue ball. The limit $L$ has a $\operatorname{Beta}(2, 1)$ distribution, with density $2x$ on $[0,1]$. What is $\Pr[L > ${p.x}]$?`,
          answer: { type: "number", tol: 0.005, value: (p) => 1 - p.x * p.x },
          hints: [
            (p) => T`Integrate the density over $(${p.x}, 1]$.`,
            T`$\int_x^1 2t\,dt = 1 - x^2$.`,
          ],
          solution: (p) => T`$\Pr[L > ${p.x}] = 1 - ${p.x}^2 = ${N(1 - p.x * p.x, 4)}$. In general, starting from $a$ red and $b$ blue gives $L \sim \operatorname{Beta}(a, b)$. That is exactly the posterior of a coin's bias under a uniform prior after seeing $a - 1$ heads and $b - 1$ tails, so Pólya's urn is Bayesian updating in disguise (see Bayesian inference).`,
          takeaway: T`Starting from $(a, b)$, the limit is $\operatorname{Beta}(a,b)$.`,
        },
        {
          id: "polya-allred",
          title: "All red",
          teaser: "The finite version, with every added ball red.",
          level: 1,
          gen: (r, p) => ({ ...p, n: r.pick([10, 20, 50]) }),
          prompt: (p) => T`Back to one red and one blue. What is the probability that the first $${p.n}$ draws are all red?`,
          answer: { type: "number", tol: 0.001, value: (p) => 1 / (p.n + 1) },
          hints: [
            T`If the first $j - 1$ draws were all red, the urn holds $j$ red balls and $1$ blue one, so draw $j$ is red with probability $\frac{j}{j+1}$.`,
            T`Multiply these together. The product telescopes.`,
          ],
          solution: (p) => T`$\frac12\cdot\frac23\cdots\frac{${p.n}}{${p.n + 1}} = \frac{1}{${p.n + 1}}$, which telescopes. Compare $2^{-${p.n}}$ for a fair coin. The urn behaves like a coin whose bias was drawn uniformly at random, and a bias near $1$ makes long red streaks likely.`,
          takeaway: "The draws are exchangeable but not independent. They form a mixture of coins.",
        },
      ],
    },

    {
      id: "mcdiarmid",
      title: "Concentration of empty bins",
      level: 2,
      gen: (r) => ({ n: r.pick([1e4, 1e6]) }),
      prompt: (p) => T`Throw $n = ${N(p.n)}$ balls into $${N(p.n)}$ bins and let $Z$ be the number of empty bins. Moving one ball changes $Z$ by at most $1$. Using McDiarmid's inequality, find the $\lambda$ for which $\Pr[|Z - \E[Z]| \ge \lambda] \le 0.01$.`,
      answer: { type: "number", approx: true, tol: 0.005, value: (p) => Math.sqrt((p.n * Math.log(200)) / 2) },
      hints: [
        T`$Z$ is a function of the $n$ independent ball positions, and each one can change $Z$ by at most $c_i = 1$. So McDiarmid gives $2\exp(-2\lambda^2/n)$.`,
        T`Set $2\exp(-2\lambda^2/n) = 0.01$ and solve for $\lambda$.`,
      ],
      solution: (p) => T`$Z$ is a function of the $n$ independent ball positions with bounded differences $c_i = 1$, so $\Pr[|Z - \E[Z]| \ge \lambda] \le 2e^{-2\lambda^2/n}$. Setting this to $0.01$ gives $\lambda = \sqrt{n\ln(200)/2} \approx ${N(Math.sqrt((p.n * Math.log(200)) / 2), 4)}$.

      The bins' loads are dependent, so neither Chernoff on a sum of independent terms nor a direct variance calculation is immediate. Bounded differences sidesteps all of that.`,
      takeaway: T`One ball can change the count by 1, so the count is within $O(\sqrt n)$ of its mean.`,
      followups: [
        {
          id: "mcdiarmid-sd",
          title: "The true spread",
          teaser: "How does that compare to the actual standard deviation?",
          level: 2,
          prompt: (p) => T`The true variance of the number of empty bins is about $n(e^{-1} - 2e^{-2}) \approx 0.097\,n$. Compared with McDiarmid's window of $\pm ${N(Math.sqrt((p.n * Math.log(200)) / 2), 3)}$, the true $99\%$ window (about $\pm 2.6$ standard deviations) is roughly`,
          answer: {
            type: "choice",
            options: (p) => {
              const sd = Math.sqrt(p.n * (Math.exp(-1) - 2 * Math.exp(-2)));
              const w = 2.576 * sd;
              return [T`$\pm ${N(w / 10, 2)}$, ten times narrower`, T`$\pm ${N(w, 2)}$, about half as wide`, T`$\pm ${N(Math.sqrt((p.n * Math.log(200)) / 2), 3)}$, the same`, T`$\pm ${N(w * 10, 2)}$, wider`];
            },
            correct: () => 1,
            why: [T`Compute $\sigma = \sqrt{0.097n}$ and multiply by $2.6$.`, null, T`McDiarmid assumes each ball can swing the count by a full $1$. Compute $2.6\sqrt{0.097n}$.`, T`McDiarmid is an upper bound on the deviation, so the true window can't be wider.`],
          },
          hints: [
            (p) => T`$\sigma \approx \sqrt{0.097\cdot ${N(p.n)}}$.`,
            T`Multiply $\sigma$ by $2.6$ and compare with McDiarmid's window.`,
          ],
          solution: (p) => {
            const n = p.n, EZ = n * Math.pow(1 - 1 / n, n), EZZ = n * (n - 1) * Math.pow(1 - 2 / n, n);
            const sd = Math.sqrt(EZZ + EZ - EZ * EZ);
            return T`$\Var[Z] = \E[Z(Z-1)] + \E[Z] - \E[Z]^2 \approx n(e^{-1} - 2e^{-2}) = ${N(n * (Math.exp(-1) - 2 * Math.exp(-2)), 4)}$, so $\sigma \approx ${N(sd, 4)}$. The constant $e^{-1} - 2e^{-2} \approx 0.097$ is less than the $e^{-1}(1-e^{-1}) \approx 0.233$ that independent bins would give, because emptiness of different bins is negatively correlated.

            A $99\%$ interval from the normal approximation is $\pm 2.58\sigma \approx \pm ${N(2.576 * sd, 3)}$, against McDiarmid's $\pm ${N(Math.sqrt((n * Math.log(200)) / 2), 3)}$. McDiarmid has the right $\sqrt n$ scaling and loses a factor of about $2$. It assumes each ball could swing $Z$ by a full $1$, but most moves change it by less.`;
          },
          takeaway: T`Bounded differences give the right order with a conservative constant.`,
        },
      ],
    },

    {
      id: "pattern",
      title: "Waiting for a pattern",
      level: 3,
      gen: (r) => ({ pat: r.pick(PATTERNS) }),
      prompt: (p) => T`You flip a fair coin until the pattern <b>${p.pat}</b> appears as consecutive flips. What is the expected number of flips?`,
      answer: {
        type: "number", tol: 0.001, value: (p) => patternWait(p.pat),
        traps: [{ value: (p) => 2 ** p.pat.length, say: (p) => T`$2^{${p.pat.length}}$ is right only for patterns that don't overlap themselves. Does ${p.pat} have a proper prefix that's also a suffix?` }],
      },
      hints: [
        T`Before each flip, a new gambler arrives with $1$ chip and bets it on the first letter of the pattern at fair odds, doubling it if right. They let it ride on the next letter, and so on, leaving as soon as they lose. The casino's net take is a martingale.`,
        T`When the pattern first completes, which gamblers still hold chips? Exactly those whose bets so far spell a prefix of the pattern that is also a suffix of it.`,
        T`Fairness says the expected number of flips equals the expected total payout. So add $2^\ell$ over every length $\ell$ for which the first $\ell$ letters of the pattern equal its last $\ell$ letters, including the whole pattern.`,
      ],
      solution: (p) => {
        const parts = [];
        for (let k = p.pat.length; k >= 1; k--) if (p.pat.slice(0, k) === p.pat.slice(p.pat.length - k)) parts.push(T`2^{${k}}`);
        return T`Run the gambler scheme. At time $\tau$ the casino has received $\tau$ chips in total. It has paid out to the gamblers still in the game, which are one who has won all ${p.pat.length} bets (holding $2^{${p.pat.length}}$) and one for every shorter prefix of <b>${p.pat}</b> that equals a suffix (holding $2^{k}$ for a length-$k$ overlap). The game is fair, so $\E[\tau]$ equals the total payout,
        $$\E[\tau] = ${parts.join(" + ")} = ${patternWait(p.pat)}.$$`;
      },
      check: (p, r) => {
        let tot = 0;
        for (let t = 0; t < 6000; t++) {
          let s = "", c = 0;
          while (!s.endsWith(p.pat)) { s = (s + (r() < 0.5 ? "H" : "T")).slice(-p.pat.length); c++; }
          tot += c;
        }
        return { value: tot / 6000, tol: 0.05 };
      },
      takeaway: T`Self-overlapping patterns take longer. The expected time is the sum of $2^k$ over the overlaps.`,
      followups: [
        {
          id: "abracadabra",
          title: "A monkey typing ABRACADABRA",
          teaser: "The famous version, with a monkey at a typewriter.",
          level: 2,
          prompt: () => T`A monkey types uniformly random capital letters, with $26$ choices each. What is the expected number of keystrokes until <b>ABRACADABRA</b> first appears?`,
          answer: { type: "number", tol: 1e-6, value: () => patternWait("ABRACADABRA", 26) },
          hints: [
            T`Use the same argument with fair bets at odds $26$ to $1$. Which prefixes of ABRACADABRA are also suffixes?`,
            T`A surviving gambler whose overlap has length $\ell$ holds $26^\ell$ chips.`,
          ],
          solution: () => T`The prefixes that are also suffixes are A, ABRA and the whole word, so
          $$\E[\tau] = 26^{11} + 26^{4} + 26 \approx ${N(patternWait("ABRACADABRA", 26), 4)}.$$
          The correction terms are tiny here, but they matter conceptually. ABRACADABRA takes longer than a non-overlapping 11-letter word, even though every 11-letter string appears at a given position with the same probability $26^{-11}$. Overlapping occurrences cluster, so they are rarer as first occurrences.`,
          takeaway: "Same frequency, different waiting time, because self-overlap makes occurrences clump.",
        },
      ],
    },
  ],
};
