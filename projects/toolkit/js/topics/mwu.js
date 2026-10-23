import { rng as makeRng } from "../num.js?v=1c393a4001c2";
import { fmtTex as N, fmt } from "../format.js?v=1c393a4001c2";
import { chart } from "../plot.js?v=1c393a4001c2";
import { curves, pairedBars } from "../viz/pics.js?v=1c393a4001c2";
import { controls, stats, div } from "../widgets.js?v=1c393a4001c2";

const T = String.raw;
const COLORS = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)", "var(--s6)", "var(--s7)", "var(--s8)"];

export default {
  id: "mwu",
  name: "Multiplicative weights & Hedge",
  short: "MWU / Hedge",
  area: "alg",
  blurb: "Keep a weight per expert, shrink it exponentially with its losses, and do almost as well as the best expert in hindsight.",
  seeAlso: ["bayes", "info", "einequalities"],
  learn: {
    intro: T`Every day you must follow the advice of one of $N$ experts, or a random mix of them, and afterwards you see how badly each one did. Nothing is assumed about the losses: they may be chosen by an adversary. The goal is low **regret**: your total loss minus the best single expert's total loss, in hindsight.

    The **multiplicative weights** method (Hedge) keeps a weight $w_i$ per expert, follows expert $i$ with probability proportional to $w_i$, and after each round multiplies $w_i$ by $e^{-\eta\,\ell_i}$. Its regret after $T$ rounds is at most $\sqrt{(T/2)\ln N}$: per round, the regret vanishes, and the dependence on the number of experts is only logarithmic. The same update solves zero-sum games, approximates LPs and packing problems, and underlies boosting.`,
    facts: [
      { name: "Hedge", tex: T`$$w_i^{(t+1)} = w_i^{(t)}e^{-\eta\ell_i^{(t)}}, \qquad p^{(t)} = \frac{w^{(t)}}{\sum_jw_j^{(t)}}$$`, when: T`Losses $\ell_i^{(t)} \in [0, 1]$ revealed after you commit to $p^{(t)}$.` },
      { name: "Regret bound", tex: T`$$\sum_t\langle p^{(t)}, \ell^{(t)}\rangle - \min_i\sum_t\ell_i^{(t)} \le \frac{\ln N}{\eta} + \frac{\eta T}{8} = \sqrt{\tfrac T2\ln N} \ \text{ at } \eta = \sqrt{\tfrac{8\ln N}{T}}$$`, when: T`Optimal up to constants: $\Omega(\sqrt{T\ln N})$ is necessary.` },
      { name: "Halving and weighted majority", tex: T`$$\text{perfect expert: } \le \log_2 N \text{ mistakes}, \qquad \text{WM } (\beta = \tfrac12):\ M \le 2.41\,(m + \log_2 N)$$`, when: T`Deterministic algorithms predicting binary outcomes; $m$ = mistakes of the best expert.` },
      { name: "Games", tex: T`$$\text{both players run Hedge} \implies \text{average strategies form an } \eps\text{-equilibrium after } O\Big(\frac{\ln N}{\eps^2}\Big) \text{ rounds}$$`, when: "And so von Neumann's minimax theorem follows from the existence of no-regret algorithms." },
    ],
    sections: [
      {
        title: "Why it works: the potential argument",
        body: T`Let $W_t = \sum_iw_i^{(t)}$. Each round, $W_{t+1} = W_t\cdot\E_{i\sim p^{(t)}}\big[e^{-\eta\ell_i}\big] \le W_t\cdot e^{-\eta\langle p, \ell\rangle + \eta^2/8}$ (Hoeffding's lemma). So $\ln W_{T+1} \le \ln N - \eta\cdot(\text{your loss}) + \eta^2T/8$. On the other hand $W_{T+1} \ge w_{i^*}^{(T+1)} = e^{-\eta L^*}$ for the best expert. Comparing the two bounds gives $\text{your loss} - L^* \le \frac{\ln N}{\eta} + \frac{\eta T}{8}$.

        Two forces: a large $\eta$ moves quickly onto good experts (small $\frac{\ln N}{\eta}$) but overreacts to noise (large $\frac{\eta T}{8}$). Balancing them gives $\sqrt T$.`,
      },
    ],
    playground: {
      title: "Hedge in action",
      caption: T`$N$ experts with random losses; one is slightly better than the rest. In "shifting" mode the best expert becomes the worst halfway through. Top: the probability Hedge puts on each expert over time. Bottom: cumulative regret against the bound $\sqrt{(t/2)\ln N}$. Try a tiny $\eta$ (slow to learn) and a huge one (jumps on noise, and can't recover after the shift).`,
      mount(el) {
        let n = 5, eta = 0.05, mode = "stochastic", seed = 1;
        const ui = controls(el, [
          { id: "n", type: "range", label: "experts N", min: 2, max: 8, value: n },
          { id: "eta", type: "range", label: "η", min: 0.002, max: 2, log: true, value: eta, fmt: (v) => fmt(v, 2) },
          { id: "mode", type: "seg", options: [["stochastic", "stochastic"], ["shift", "shifting"]], value: mode },
          { id: "opt", type: "button", label: "use optimal η", onClick: () => { eta = Math.sqrt((8 * Math.log(n)) / 2000); ui.set("eta", +eta.toPrecision(3)); run(); } },
          { id: "again", type: "button", label: "Rerun", primary: true, onClick: () => { seed++; run(); } },
        ], (v) => { n = v.n; eta = v.eta; mode = v.mode; run(); });
        const c1 = chart(el, { height: 200, x: { min: 0, max: 2000 }, y: { min: 0, max: 1 }, series: [], hover: false });
        const c2 = chart(el, { height: 200, x: { min: 0, max: 2000 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "reg", label: "Final regret" }, { id: "bound", label: "Bound √(T/2 · ln N)" }, { id: "best", label: "Best expert's loss" }]);
        function run() {
          const r = makeRng(seed * 7919 + n);
          const Tn = 2000;
          const q = Array.from({ length: n }, (_, i) => (i === 0 ? 0.35 : 0.5));
          let w = new Array(n).fill(1);
          const probs = Array.from({ length: n }, () => []);
          const cum = new Array(n).fill(0);
          let mine = 0;
          const reg = [], bnd = [];
          for (let t = 1; t <= Tn; t++) {
            const W = w.reduce((a, b) => a + b, 0);
            const p = w.map((x) => x / W);
            const qq = mode === "shift" && t > Tn / 2 ? q.map((x, i) => (i === 0 ? 0.65 : x)) : q;
            const loss = qq.map((x) => (r() < x ? 1 : 0));
            mine += p.reduce((s, pi, i) => s + pi * loss[i], 0);
            for (let i = 0; i < n; i++) { cum[i] += loss[i]; w[i] *= Math.exp(-eta * loss[i]); }
            const mx = Math.max(...w);
            w = w.map((x) => x / mx); // renormalize to avoid underflow
            if (t % 10 === 0 || t === 1) {
              p.forEach((pi, i) => probs[i].push([t, pi]));
              reg.push([t, mine - Math.min(...cum)]);
              bnd.push([t, Math.sqrt((t / 2) * Math.log(n))]);
            }
          }
          c1.update({
            x: { min: 0, max: Tn, label: "round t" },
            y: { min: 0, max: 1, label: "probability on each expert" },
            series: probs.map((d, i) => ({ label: i === 0 ? "expert 1 (best)" : `expert ${i + 1}`, color: COLORS[i], width: i === 0 ? 2.5 : 1.5, data: d })),
            marks: mode === "shift" ? [{ type: "vline", x: Tn / 2, label: "shift", color: "var(--ink-3)", width: 1 }] : [],
          });
          const ymax = Math.max(...reg.map((d) => d[1]), ...bnd.map((d) => d[1])) * 1.1;
          c2.update({
            x: { min: 0, max: Tn, label: "round t", name: "t" },
            y: { min: Math.min(0, ...reg.map((d) => d[1])), max: ymax, label: "regret" },
            series: [
              { label: "Hedge's regret", color: "var(--s1)", data: reg },
              { label: "√(t/2 · ln N)", color: "var(--ink-3)", dash: "5 4", data: bnd },
            ],
          });
          st.update({ reg: fmt(reg[reg.length - 1][1], 3), bound: fmt(bnd[bnd.length - 1][1], 3), best: fmt(Math.min(...cum)) });
        }
        run();
      },
    },
    thumbs: [
      T`Regret $\sqrt{T\ln N}$: average regret per round $\sqrt{\ln N/T} \to 0$, and a million experts cost only $\ln 10^6 \approx 14$ "units".`,
      T`$\eta$ trades learning speed against stability: $\eta \approx \sqrt{\ln N/T}$. Unknown $T$? The doubling trick costs a constant factor.`,
      T`Multiplicative weights = Bayesian updating with likelihood $e^{-\eta\cdot\text{loss}}$; the analysis only uses $\ln W$ as a potential.`,
      T`To solve an optimization problem with MWU, make the "experts" the constraints and let an oracle respond to the current weighted combination.`,
    ],
    uses: [
      T`<b>Zero-sum games and LPs:</b> approximate equilibria and approximate solutions to packing/covering LPs (Plotkin–Shmoys–Tardos, Arora–Hazan–Kale).`,
      T`<b>Boosting:</b> AdaBoost reweights training examples multiplicatively.`,
      T`<b>Max flow:</b> electrical-flow-based algorithms (Christiano et al.) use MWU over edges.`,
      T`<b>Learning theory:</b> online learning, bandits (Exp3), and the online-to-batch conversion.`,
    ],
  },

  problems: [
    {
      id: "halving",
      title: "One perfect expert",
      level: 1,
      gen: (r) => ({ N: r.pick([1024, 1000, 1e6]) }),
      prompt: (p) => T`You predict a yes/no outcome each day using $${N(p.N)}$ experts, one of whom is never wrong (you don't know which). Predict with the majority of the experts that haven't erred yet. What is the maximum number of mistakes you can make?`,
      answer: { type: "number", int: true, value: (p) => Math.floor(Math.log2(p.N)) },
      hints: [T`Each time you're wrong, what happens to the number of consistent experts?`],
      solution: (p) => T`When the majority is wrong, at least half of the consistent experts are eliminated. Starting from $${N(p.N)}$ and never dropping below $1$ (the perfect expert survives), that can happen at most $\lfloor\log_2 ${N(p.N)}\rfloor = ${Math.floor(Math.log2(p.N))}$ times.`,
      takeaway: T`Halving: $\log_2 N$ mistakes if some expert is perfect.`,
      followups: [
        {
          id: "halving-random",
          title: "Following a random expert",
          teaser: "Can randomness beat log₂ N?",
          level: 2,
          prompt: (p) => T`Instead, each day follow a uniformly random consistent expert. Against any sequence of outcomes, the expected number of mistakes is at most about`,
          answer: { type: "choice", options: (p) => [T`$\log_2 N \approx ${N(Math.log2(p.N), 3)}$`, T`$\ln N \approx ${N(Math.log(p.N), 3)}$`, T`$\sqrt N$`, T`$N/2$`], correct: () => 1, why: [T`You can do better than $\log_2 N$ by randomizing.`, null, "Far too many: each mistake shrinks the pool in expectation.", "Far too many."] },
          hints: [T`If a fraction $f$ of the consistent experts are wrong today, you err with probability $f$ and the pool shrinks by a factor $(1 - f)$. Use $f \le -\ln(1-f)$.`],
          solution: (p) => T`Expected mistakes $= \sum_t f_t \le \sum_t -\ln(1 - f_t) = \ln\frac{N}{\text{final pool}} \le \ln N \approx ${N(Math.log(p.N), 3)}$, a factor $\ln 2 \approx 0.69$ better than halving. (The exact worst case is $H_N - 1$.) Randomization helps because the adversary can no longer force a mistake: it can only make the pool shrink in proportion to your error probability.`,
          takeaway: T`Randomized: $\ln N$ expected mistakes, versus $\log_2 N$ deterministic.`,
        },
      ],
    },

    {
      id: "regret",
      title: "Tuning Hedge",
      level: 2,
      gen: (r) => ({ N: r.pick([100, 1000]), T: r.pick([1e4, 1e6]) }),
      prompt: (p) => T`You run Hedge with $N = ${N(p.N)}$ experts for $T = ${N(p.T)}$ rounds, losses in $[0,1]$, with the optimal $\eta$. What is the regret bound $\sqrt{(T/2)\ln N}$?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => Math.sqrt((p.T / 2) * Math.log(p.N)) },
      hints: [(p) => T`$\ln ${N(p.N)} \approx ${N(Math.log(p.N), 3)}$.`],
      solution: (p) => T`$\sqrt{${N(p.T / 2)}\cdot ${N(Math.log(p.N), 4)}} \approx ${N(Math.sqrt((p.T / 2) * Math.log(p.N)), 4)}$, which is $${N(Math.sqrt((p.T / 2) * Math.log(p.N)) / p.T, 3)}$ per round. Squaring $N$ only multiplies the regret by $\sqrt2$; multiplying $T$ by $100$ divides the per-round regret by $10$.`,
      visual: (el, p) => curves(el, {
        x: { min: 100, max: 1e7, log: true, label: "rounds T" },
        y: { min: 0, max: 0.3, label: "regret bound per round, √(ln N / 2T)" },
        fns: [
          { label: `N = ${fmt(p.N)}`, color: "var(--s1)", f: (T0) => Math.sqrt(Math.log(p.N) / (2 * T0)) },
          { label: `N = ${fmt(p.N * p.N)}`, color: "var(--s2)", dash: "5 4", f: (T0) => Math.sqrt(Math.log(p.N * p.N) / (2 * T0)) },
        ],
        marks: [{ type: "point", x: p.T, y: Math.sqrt(Math.log(p.N) / (2 * p.T)), color: "var(--s1)" }],
      }),
      takeaway: T`Regret $\sqrt{(T/2)\ln N}$: logarithmic in $N$, $\sqrt T$ in time.`,
      followups: [
        {
          id: "eta",
          title: "The learning rate",
          teaser: "What learning rate achieves that?",
          level: 2,
          prompt: (p) => T`What learning rate $\eta$ minimizes $\frac{\ln N}{\eta} + \frac{\eta T}{8}$ for these $N$ and $T$?`,
          answer: { type: "number", approx: true, tol: 0.01, value: (p) => Math.sqrt((8 * Math.log(p.N)) / p.T) },
          hints: [T`Set the derivative to zero: $\frac{\ln N}{\eta^2} = \frac T8$.`],
          solution: (p) => T`$\eta = \sqrt{8\ln N/T} = ${N(Math.sqrt((8 * Math.log(p.N)) / p.T), 3)}$. At the optimum the two terms are equal, each $\sqrt{(T/8)\ln N}$, summing to $\sqrt{(T/2)\ln N}$. A small $\eta$ means "don't trust one round much", appropriate when there are many rounds to average over.`,
          takeaway: T`$\eta^* = \sqrt{8\ln N/T}$: balance the two terms.`,
        },
        {
          id: "doubling",
          title: "Not knowing T",
          teaser: "What if you don't know T in advance?",
          level: 3,
          prompt: () => T`If $T$ is unknown, restart Hedge at times $1, 2, 4, 8, \dots$, tuning $\eta$ for each epoch's length. Epoch $j$ has length $2^j$ and regret at most $c\sqrt{2^j}$. By what constant factor does the total regret bound exceed $c\sqrt T$ (in the worst case over $T$)?`,
          answer: { type: "number", approx: true, tol: 0.01, value: () => Math.SQRT2 / (Math.SQRT2 - 1) },
          hints: [T`$\sum_{j=0}^{J}\sqrt{2^j}$ is geometric with ratio $\sqrt 2$; compare with $\sqrt{2^J}$.`],
          solution: () => T`$\sum_{j \le J}2^{j/2} = \frac{2^{(J+1)/2} - 1}{\sqrt2 - 1} < \frac{\sqrt2}{\sqrt2 - 1}2^{J/2}$, and $T \ge 2^J$, so the factor is $\frac{\sqrt2}{\sqrt2 - 1} \approx 3.41$. A geometric series is dominated by its last term, so restarting costs only a constant. (Anytime versions with $\eta_t \propto 1/\sqrt t$ avoid restarts altogether.)`,
          takeaway: "The doubling trick: unknown horizon for a constant factor.",
        },
      ],
    },

    {
      id: "wm",
      title: "Deterministic weighted majority",
      level: 2,
      gen: (r) => ({ m: r.pick([10, 20, 50]), N: r.pick([64, 1024]) }),
      prompt: (p) => T`Weighted majority (halve the weight of every expert that errs; predict with the weighted majority) makes at most $2.41(m + \log_2 N)$ mistakes, where $m$ is the best expert's number of mistakes. With $N = ${p.N}$ experts and the best making $m = ${p.m}$ mistakes, what does this bound give?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => (p.m + Math.log2(p.N)) / Math.log2(4 / 3) },
      hints: [(p) => T`$\log_2 ${p.N} = ${Math.log2(p.N)}$.`],
      solution: (p) => T`$2.41\,(${p.m} + ${Math.log2(p.N)}) \approx ${N((p.m + Math.log2(p.N)) / Math.log2(4 / 3), 4)}$. (The constant is $1/\log_2\frac43$: each mistake shrinks the total weight to at most $\frac34$, while the best expert keeps weight $2^{-m}$.) Note the factor $2.41$ in front of $m$: deterministic algorithms can't do much better.`,
      takeaway: T`WM: $O(m + \log N)$ mistakes, but with a constant factor on $m$.`,
      followups: [
        {
          id: "wm-lower",
          title: "Why deterministic can't match the best",
          teaser: "Can a deterministic algorithm get within m + o(m)?",
          level: 2,
          prompt: () => T`Two experts: one always predicts 0, the other always 1. An adversary sees your (deterministic) prediction and makes it wrong every day. After $T$ days, what's the ratio of your mistakes to the better expert's, at least?`,
          answer: { type: "number", tol: 0.001, value: () => 2 },
          solution: () => T`You make $T$ mistakes. The two experts' mistakes sum to $T$ (exactly one is right each day), so the better one has at most $T/2$. Ratio $2$: no deterministic algorithm gets below $2m$. Randomized Hedge gets $m + O(\sqrt{m\ln N} + \ln N)$, because the adversary can't predict a coin flip.`,
          takeaway: "Deterministic: factor 2 is unavoidable. Randomization removes it.",
        },
      ],
    },

    {
      id: "game",
      title: "Rock, paper, scissors with a bonus",
      level: 3,
      prompt: () => T`Rock-paper-scissors, except that winning with rock pays $2$ instead of $1$ (other wins pay $1$, losses cost the same as the opponent's win, ties pay $0$). Both players play the equilibrium. How often does each player throw rock?`,
      answer: { type: "number", tol: 0.003, value: () => 0.25, traps: [{ value: () => 1 / 3, say: "That's ordinary RPS. The bonus changes the equilibrium, and not in the obvious direction." }] },
      hints: [T`In equilibrium the opponent must be indifferent between rock, paper and scissors, given your mix $(r, p, s)$.`, T`Opponent's payoffs: rock gets $2s - p$, paper gets $r - s$, scissors gets $p - 2r$. Set them equal, with $r + p + s = 1$.`],
      solution: () => T`The game is symmetric, so its value is $0$ and the indifference conditions read $2s - p = r - s = p - 2r = 0$. Hence $r = s$ and $p = 2r$, giving $(r, p, s) = (\tfrac14, \tfrac12, \tfrac14)$.

      Rock is played <i>less</i> than in ordinary RPS even though its wins pay double. Scissors has become dangerous (it loses $2$ to rock), so it's played less, which means rock's bonus is rarely collected; meanwhile paper, which beats rock, becomes the most common throw. Equilibrium mixes are pinned down by the opponent's indifference, not by which move "pays most". (Two Hedge players playing each other repeatedly have time-averaged strategies converging to this point.)`,
      // two Hedge players with full-information payoffs; the time average of the row player's mix
      check: () => {
        const A = [[0, -1, 2], [1, 0, -1], [-2, 1, 0]];
        let w1 = [1, 1.3, 0.7], w2 = [0.8, 1, 1.2];
        const avg = [0, 0, 0], eta = 0.02, Tn = 40000;
        const norm = (w) => { const s = w[0] + w[1] + w[2]; return w.map((x) => x / s); };
        for (let t = 0; t < Tn; t++) {
          const p1 = norm(w1), p2 = norm(w2);
          for (let i = 0; i < 3; i++) avg[i] += p1[i] / Tn;
          const u1 = A.map((row) => row[0] * p2[0] + row[1] * p2[1] + row[2] * p2[2]);
          const u2 = [0, 1, 2].map((j) => -(p1[0] * A[0][j] + p1[1] * A[1][j] + p1[2] * A[2][j]));
          w1 = norm(w1.map((x, i) => x * Math.exp(eta * u1[i])));
          w2 = norm(w2.map((x, j) => x * Math.exp(eta * u2[j])));
        }
        return { value: avg[0], abs: 0.01 };
      },
      takeaway: "Equilibrium probabilities make the opponent indifferent.",
      followups: [
        {
          id: "game-value",
          title: "The value of the game",
          teaser: "The game is symmetric. Is it fair?",
          level: 2,
          prompt: () => T`What is the value of this game (the expected payoff to a player when both play the equilibrium)?`,
          answer: { type: "number", abs: 1e-6, value: () => 0 },
          solution: () => T`$0$. The game is symmetric (both players face the same rules), so by symmetry neither can have an advantage: if the value were $v > 0$ for one player it would be $v$ for the other too, but the payoffs sum to zero. The bonus changes <i>how</i> to play, not who wins.`,
          takeaway: "Symmetric zero-sum games have value 0.",
        },
        {
          id: "game-dynamics",
          title: "Learning dynamics",
          teaser: "What do two learners converge to?",
          level: 2,
          prompt: () => T`Two players each run Hedge against the other, repeatedly. What converges to the equilibrium?`,
          answer: { type: "choice", options: () => ["The current (last) strategies", "The time-averaged strategies", "Nothing: they cycle forever and so do their averages", "Only the realized payoffs"], correct: () => 1, why: [T`In zero-sum games Hedge's iterates typically cycle around the equilibrium (in fact spiral outward).`, null, T`The averages do converge: that's what the regret bound gives.`, T`The averaged strategies converge too.`] },
          solution: () => T`If both players have regret $o(T)$, the pair of time-averaged strategies is an $\eps$-equilibrium with $\eps = $ (sum of average regrets) $\to 0$. The last iterates, by contrast, orbit or spiral away from the equilibrium in games like RPS; getting last-iterate convergence needs "optimistic" variants of the update. This no-regret argument is also a proof of von Neumann's minimax theorem.`,
          visual: (el) => {
            const A = [[0, -1, 2], [1, 0, -1], [-2, 1, 0]];
            let w1 = [1, 1.3, 0.7], w2 = [0.8, 1, 1.2];
            const avg = [0, 0, 0], it = [], av = [], eta = 0.05, Tn = 3000;
            const norm = (w) => { const s = w[0] + w[1] + w[2]; return w.map((x) => x / s); };
            for (let t = 1; t <= Tn; t++) {
              const p1 = norm(w1), p2 = norm(w2);
              for (let i = 0; i < 3; i++) avg[i] += p1[i];
              if (t % 10 === 0) { it.push([t, p1[1]]); av.push([t, avg[1] / t]); }
              const u1 = A.map((row) => row[0] * p2[0] + row[1] * p2[1] + row[2] * p2[2]);
              const u2 = [0, 1, 2].map((j) => -(p1[0] * A[0][j] + p1[1] * A[1][j] + p1[2] * A[2][j]));
              w1 = norm(w1.map((x, i) => x * Math.exp(eta * u1[i])));
              w2 = norm(w2.map((x, j) => x * Math.exp(eta * u2[j])));
            }
            chart(el, {
              height: 230,
              x: { min: 0, max: Tn, label: "round", name: "round" },
              y: { min: 0, max: 1, label: "row player's probability of paper" },
              series: [{ label: "current strategy", color: "var(--s2)", width: 1.2, data: it }, { label: "time average", color: "var(--s1)", width: 2.5, data: av }],
              marks: [{ type: "hline", y: 0.5, label: "equilibrium 1/2", color: "var(--ink-3)", width: 1 }],
            });
          },
          takeaway: "No-regret dynamics: averages converge to equilibrium, iterates need not.",
        },
      ],
    },
  ],
};
