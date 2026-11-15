import { rng as makeRng } from "../num.js?v=4e31681f51bf";
import { fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { curves } from "../viz/pics.js?v=4e31681f51bf";
import { controls, stats } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const COLORS = ["var(--s1)", "var(--s2)", "var(--s3)", "var(--s4)", "var(--s5)", "var(--s6)", "var(--s7)", "var(--s8)"];
const comma = (x) => x.toLocaleString("en-US").replace(/,/g, "{,}");
const frac = (l) => (l === 0 ? "1" : `\\tfrac1{${2 ** l}}`);

// Rock, paper, scissors where a win with rock pays 2. Row player's payoffs.
const RPS = [[0, -1, 2], [1, 0, -1], [-2, 1, 0]];
function hedgePlay(eta, Tn, every) {
  let w1 = [1, 1.3, 0.7], w2 = [0.8, 1, 1.2];
  const sum = [0, 0, 0], cur = [], avg = [];
  const norm = (w) => { const s = w[0] + w[1] + w[2]; return w.map((x) => x / s); };
  for (let t = 1; t <= Tn; t++) {
    const p1 = norm(w1), p2 = norm(w2);
    for (let i = 0; i < 3; i++) sum[i] += p1[i];
    if (every && t % every === 0) { cur.push([t, p1[1]]); avg.push([t, sum[1] / t]); }
    const u1 = RPS.map((row) => row[0] * p2[0] + row[1] * p2[1] + row[2] * p2[2]);
    const u2 = [0, 1, 2].map((j) => -(p1[0] * RPS[0][j] + p1[1] * RPS[1][j] + p1[2] * RPS[2][j]));
    w1 = norm(w1.map((x, i) => x * Math.exp(eta * u1[i])));
    w2 = norm(w2.map((x, j) => x * Math.exp(eta * u2[j])));
  }
  return { avg: sum.map((x) => x / Tn), cur, avgPath: avg };
}

export default {
  id: "mwu",
  name: "Multiplicative weights & Hedge",
  short: "MWU / Hedge",
  area: "alg",
  blurb: "Keep a weight per expert, shrink it exponentially with its losses, and do almost as well as the best expert in hindsight.",
  seeAlso: ["bayes", "info", "einequalities", "vcdim"],
  learn: {
    intro: T`Every day you follow the advice of one of $N$ experts, or a random mix of them, and afterwards you see how badly each one did. Nothing is assumed about where the losses come from, and they may even be chosen by an adversary who knows your algorithm. The goal is low **regret**, your total loss minus the total loss of the best single expert in hindsight.

    The **multiplicative weights** method, also called Hedge, keeps a weight $w_i$ per expert and follows expert $i$ with probability proportional to $w_i$. After each round it multiplies $w_i$ by $e^{-\eta\,\ell_i}$, where $\ell_i \in [0, 1]$ is that expert's loss. With a well-chosen learning rate $\eta$, its regret after $T$ rounds is at most $\sqrt{(T/2)\ln N}$. So the regret per round goes to $0$, and the price of having many experts is only logarithmic.

    The same update rule shows up all over algorithms. It finds approximate equilibria of zero-sum games, approximately solves packing and covering linear programs, and is the core of boosting.`,
    facts: [
      { name: "Hedge", tex: T`$$w_i^{(t+1)} = w_i^{(t)}e^{-\eta\ell_i^{(t)}}, \qquad p^{(t)} = \frac{w^{(t)}}{\sum_jw_j^{(t)}}$$`, when: T`Losses $\ell_i^{(t)} \in [0, 1]$ are revealed after you commit to the mix $p^{(t)}$. With $\eta = \ln 2$, a loss of $1$ halves the weight.` },
      { name: "Regret bound", tex: T`$$\sum_t\langle p^{(t)}, \ell^{(t)}\rangle - \min_i\sum_t\ell_i^{(t)} \le \frac{\ln N}{\eta} + \frac{\eta T}{8} = \sqrt{\tfrac T2\ln N} \ \text{ at } \eta = \sqrt{\tfrac{8\ln N}{T}}$$`, when: T`Here $\langle p, \ell\rangle = \sum_i p_i\ell_i$ is your expected loss in a round. This is optimal up to the constant. Any algorithm has regret $\Omega(\sqrt{T\ln N})$ against some sequence of losses.` },
      { name: "Halving and weighted majority", tex: T`$$\text{a perfect expert exists} \implies \le \log_2 N \text{ mistakes}, \qquad \text{WM}:\ M \le 2.41\,(m + \log_2 N)$$`, when: T`For deterministic algorithms predicting yes or no outcomes. Here $M$ is your number of mistakes, $m$ is the number of mistakes of the best expert, and weighted majority halves the weight of each expert that errs.` },
      { name: "Games", tex: T`$$\text{both players run Hedge} \implies \text{average strategies form an } \eps\text{-equilibrium after } O\Big(\frac{\ln N}{\eps^2}\Big) \text{ rounds}$$`, when: T`An $\eps$-equilibrium is a pair of mixed strategies where neither player can gain more than $\eps$ by switching. This gives a proof of von Neumann's minimax theorem from the existence of no-regret algorithms.` },
    ],
    sections: [
      {
        title: T`Why weights, and why multiplicative`,
        body: T`You have $N$ experts, and each round you must choose one before seeing everyone's loss. The natural idea is to follow whoever has done best so far, and it fails badly. With two experts whose losses alternate in the worst way, following the leader is wrong every round, while each expert is wrong only half the time. A deterministic rule can be exploited, because the adversary knows what it will do.

        Hedge softens this. It keeps a weight on each expert and chooses at random in proportion to the weights. After each round it multiplies an expert's weight by $e^{-\eta\ell}$, where $\ell$ is that expert's loss. So the weights depend on total loss, $w_i \propto e^{-\eta L_i}$. That's a smooth version of picking the best, where the leader gets the most weight and close contenders still get a share.

        The learning rate $\eta$ sets how sharp this is. As $\eta \to \infty$ it becomes follow-the-leader, which overreacts. At $\eta = 0$ it stays uniform and never learns. The regret bound $\frac{\ln N}{\eta} + \frac{\eta T}{8}$ shows both sides. The first term is the cost of learning who's good, the second is the cost of instability, and $\eta = \sqrt{8\ln N/T}$ balances them.`,
      },
      {
        title: "Why it works, the potential argument",
        body: T`Track the total weight $W_t = \sum_iw_i^{(t)}$, starting from $W_1 = N$.
        <ul>
          <li><b>It shrinks when you do badly.</b> Each round $W_{t+1} = W_t\,\E_{i\sim p^{(t)}}\big[e^{-\eta\ell_i}\big] \le W_t\,e^{-\eta\langle p^{(t)}, \ell^{(t)}\rangle + \eta^2/8}$, by Hoeffding's lemma. Over $T$ rounds, $\ln W_{T+1} \le \ln N - \eta\,L_{\text{you}} + \eta^2T/8$.</li>
          <li><b>It can't shrink below the best expert.</b> $W_{T+1} \ge w_{i^*}^{(T+1)} = e^{-\eta L^*}$, where $L^*$ is the best expert's total loss.</li>
        </ul>
        Putting the two together gives $L_{\text{you}} - L^* \le \frac{\ln N}{\eta} + \frac{\eta T}{8}$. The two terms pull in opposite directions. A large $\eta$ moves quickly onto good experts, making $\frac{\ln N}{\eta}$ small, but overreacts to noise, making $\frac{\eta T}{8}$ large. Balancing them gives the $\sqrt T$ rate.`,
      },
      {
        title: "Worked example, three experts and four rounds",
        body: T`Take $\eta = \ln 2$, so a loss of $1$ halves an expert's weight. Start with weights $(1, 1, 1)$.
        <ul>
          <li><b>Round 1</b>, losses $(0, 1, 1)$. You play $p = (\tfrac13, \tfrac13, \tfrac13)$ and lose $\tfrac23$ in expectation. The weights become $(1, \tfrac12, \tfrac12)$.</li>
          <li><b>Round 2</b>, losses $(1, 0, 1)$. You play $p = (\tfrac12, \tfrac14, \tfrac14)$ and lose $\tfrac34$. The weights become $(\tfrac12, \tfrac12, \tfrac14)$.</li>
          <li><b>Round 3</b>, losses $(0, 0, 1)$. You play $p = (\tfrac25, \tfrac25, \tfrac15)$ and lose $\tfrac15$. The weights become $(\tfrac12, \tfrac12, \tfrac18)$.</li>
          <li><b>Round 4</b>, losses $(0, 1, 0)$. You play $p = (\tfrac49, \tfrac49, \tfrac19)$ and lose $\tfrac49$.</li>
        </ul>
        Your total is $\tfrac23 + \tfrac34 + \tfrac15 + \tfrac49 \approx 2.06$, and the best expert, the first, lost $1$. The regret is about $1.06$, under the bound $\frac{\ln 3}{\ln 2} + \frac{4\ln 2}{8} \approx 1.93$. Expert 3, which lost three times, ends up with only $\tfrac19$ of the probability.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Losses must be bounded.</b> The bound assumes $\ell_i \in [0, 1]$. If losses lie in $[0, B]$, rescale, and the regret picks up a factor of $B$.</li>
          <li><b>The comparison is a fixed expert.</b> Regret compares you with the best single expert over the whole run. If the best expert changes over time, you need variants like fixed share.</li>
          <li><b>Randomness is essential.</b> A deterministic algorithm can be forced to err every round, and then it can't beat twice the best expert's mistakes.</li>
          <li><b>$\eta$ depends on $T$.</b> The optimal $\eta = \sqrt{8\ln N/T}$ needs the horizon. If you don't know it, restart with doubling guesses or use $\eta_t \propto 1/\sqrt t$.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Hedge in action",
      caption: T`$N$ experts get random losses, and expert 1 is slightly better than the rest. In shifting mode it becomes the worst halfway through. The top chart shows the probability Hedge puts on each expert over time, and the bottom one its regret against the bound $\sqrt{(t/2)\ln N}$. Try a tiny $\eta$, which learns slowly, and a huge one, which jumps on noise and takes a long time to recover after the shift.`,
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
      T`Regret $\sqrt{T\ln N}$ means average regret $\sqrt{\ln N/T} \to 0$, and a million experts only put $\ln 10^6 \approx 14$ under the square root.`,
      T`$\eta$ trades learning speed against stability, and the right size is about $\sqrt{\ln N/T}$. If $T$ is unknown, the doubling trick costs only a constant factor.`,
      T`Multiplicative weights is Bayesian updating with likelihood $e^{-\eta\cdot\text{loss}}$. The analysis only needs $\ln W$ as a potential.`,
      T`To solve an optimization problem with multiplicative weights, make the constraints the experts and let an oracle respond to the current weighted combination of them.`,
    ],
    uses: [
      T`<b>Zero-sum games and linear programs.</b> Approximate equilibria, and approximate solutions to packing and covering LPs (Plotkin, Shmoys and Tardos, and Arora, Hazan and Kale).`,
      T`<b>Boosting.</b> AdaBoost reweights the training examples multiplicatively, putting more weight on the ones the current classifiers get wrong.`,
      T`<b>Maximum flow.</b> Electrical-flow algorithms (Christiano, Kelner, Mądry, Spielman and Teng) use multiplicative weights over the edges.`,
      T`<b>Online learning.</b> Bandit algorithms like Exp3, online convex optimization, and converting online learners to batch learners.`,
    ],
    refs: [
      { title: "The Multiplicative Weights Update Method, a Meta-Algorithm and Applications", by: "Sanjeev Arora, Elad Hazan and Satyen Kale", year: 2012, url: "https://theoryofcomputing.org/articles/v008a006/", note: T`A survey that proves the regret bound once and then applies it to games, linear programs and boosting.` },
      { title: "Introduction to Online Convex Optimization", by: "Elad Hazan", year: 2022, url: "https://arxiv.org/abs/1909.05207", note: T`Puts Hedge inside online convex optimization, with regret bounds and lower bounds.` },
      { title: "Prediction, Learning, and Games", by: "Nicolò Cesa-Bianchi and Gábor Lugosi", year: 2006, note: T`The reference for prediction with expert advice, with sharp constants.` },
    ],
  },

  problems: [
    {
      id: "probs",
      title: "Weights after a few rounds",
      level: 1,
      gen: (r) => r.pick([{ L: [0, 1, 2], top: 4, bot: 7 }, { L: [0, 0, 1], top: 2, bot: 5 }, { L: [0, 1, 1, 2], top: 4, bot: 9 }, { L: [1, 2, 3], top: 4, bot: 7 }]),
      prompt: (p) => T`Hedge runs with $\eta = \ln 2$, so each unit of loss halves an expert's weight. After some rounds the $${p.L.length}$ experts have total losses $(${p.L.join(", ")})$. What probability does Hedge put on expert 1?`,
      answer: { type: "number", value: (p) => p.top / p.bot, traps: [{ value: (p) => 1 / p.L.length, say: "That's the starting probability. Weights shrink with losses." }] },
      hints: [T`Expert $i$ has weight $2^{-L_i}$.`, (p) => T`The weights are $${p.L.map(frac).join(", ")}$. Divide expert 1's by their sum.`],
      solution: (p) => T`The weights are $2^{-L_i}$, which are $${p.L.map(frac).join(", ")}$. Expert 1 gets $\tfrac{${p.top}}{${p.bot}} \approx ${fmt(p.top / p.bot, 3)}$ of the total. Only the differences in loss matter, since adding the same loss to everyone scales all the weights equally.`,
      takeaway: T`Hedge's probabilities are proportional to $e^{-\eta\cdot\text{total loss}}$.`,
      followups: [
        {
          id: "probs-eta",
          title: "A more aggressive learner",
          teaser: "Triple the punishment.",
          level: 1,
          prompt: () => T`Now take $\eta = \ln 3$, so each unit of loss divides the weight by $3$. With total losses $(0, 1, 2)$, what probability goes on expert 1?`,
          answer: { type: "number", value: () => 9 / 13, traps: [{ value: () => 4 / 7, say: T`That's $\eta = \ln 2$. With $\eta = \ln 3$ the weights are $1$, $\tfrac13$ and $\tfrac19$.` }] },
          hints: [T`The weights are $1, \tfrac13, \tfrac19$.`],
          solution: () => T`The weights are $1, \tfrac13, \tfrac19$, which add up to $\tfrac{13}9$, so expert 1 gets $\tfrac9{13} \approx 0.692$, up from $\tfrac47 \approx 0.571$ with $\eta = \ln 2$. A larger $\eta$ commits to the leader faster, which helps when the leader really is best and hurts when its lead is luck.`,
          takeaway: "A larger learning rate concentrates the weights faster.",
        },
      ],
    },

    {
      id: "halving",
      title: "One perfect expert",
      level: 1,
      gen: (r) => ({ e: r.pick([6, 10, 20]) }),
      prompt: (p) => T`You predict a yes or no outcome each day using $N = ${comma(2 ** p.e)}$ experts, one of whom is never wrong, though you don't know which. Each day you predict with the majority of the experts that haven't erred yet. At most how many mistakes can you make?`,
      answer: { type: "number", int: true, value: (p) => p.e, traps: [{ value: (p) => 2 ** p.e - 1, say: "Each of your mistakes eliminates at least half of the remaining experts, not just one." }] },
      hints: [T`When the majority is wrong, what happens to the number of consistent experts?`],
      solution: (p) => T`When the majority is wrong, at least half of the consistent experts are eliminated. The pool starts at $2^{${p.e}}$ and never drops below $1$, since the perfect expert survives, so this happens at most $${p.e}$ times.`,
      takeaway: T`The halving algorithm makes at most $\log_2 N$ mistakes if some expert is perfect.`,
      followups: [
        {
          id: "halving-random",
          title: "Following a random expert",
          teaser: T`Can randomness beat $\log_2 N$?`,
          level: 2,
          prompt: () => T`Instead, each day follow a uniformly random consistent expert. Against any sequence of outcomes, the expected number of mistakes is at most about`,
          answer: { type: "choice", options: (p) => [T`$\log_2 N = ${p.e}$`, T`$\ln N \approx ${fmt(p.e * Math.LN2, 3)}$`, T`$\sqrt N$`, T`$N/2$`], correct: () => 1, why: [T`Randomizing does better than $\log_2 N$.`, null, "Far too many. Each mistake shrinks the pool in expectation.", "Far too many."] },
          hints: [T`If a fraction $f$ of the consistent experts are wrong today, you err with probability $f$ and the pool shrinks by a factor of $1 - f$. Use $f \le -\ln(1 - f)$.`],
          solution: (p) => T`The expected number of mistakes is $\sum_t f_t \le \sum_t -\ln(1 - f_t) = \ln\frac{N}{\text{final pool}} \le \ln N \approx ${fmt(p.e * Math.LN2, 3)}$, a factor of $\ln 2 \approx 0.69$ better than halving. Randomization helps because the adversary can no longer force a mistake. It can only make the pool shrink in proportion to your chance of erring.`,
          takeaway: T`Randomized, $\ln N$ expected mistakes. Deterministic, $\log_2 N$.`,
        },
      ],
    },

    {
      id: "regret",
      title: "Tuning Hedge",
      level: 1,
      gen: (r) => { const c = r.pick([{ N: 3000, L: 8, eps: 0.01 }, { N: 3000, L: 8, eps: 0.02 }, { N: 400, L: 6, eps: 0.01 }, { N: 400, L: 6, eps: 0.02 }]); return { ...c, T: c.L / (2 * c.eps * c.eps) }; },
      prompt: (p) => T`You run Hedge with $N = ${comma(p.N)}$ experts, so $\ln N \approx ${p.L}$, with losses in $[0, 1]$, tuning $\eta$ for the number of rounds $T$. How large must $T$ be for the regret bound to guarantee an average regret of at most $${p.eps}$ per round?`,
      answer: { type: "number", approx: true, value: (p) => p.T, traps: [{ value: (p) => Math.sqrt(p.L / 2) / p.eps, say: T`The regret bound grows like $\sqrt T$, so the regret per round shrinks like $1/\sqrt T$, not $1/T$.` }] },
      hints: [T`With the best $\eta$, Hedge's regret over $T$ rounds is at most $\sqrt{(T/2)\ln N}$.`, (p) => T`So the regret per round is at most $\sqrt{\ln N/(2T)}$. Solve $\sqrt{${p.L}/(2T)} = ${p.eps}$.`],
      solution: (p) => T`The regret per round is at most $\sqrt{\ln N/(2T)}$, and $\sqrt{${p.L}/(2T)} \le ${p.eps}$ needs $T \ge \frac{${p.L}}{2\cdot ${p.eps}^2} = ${comma(p.T)}$. The number of experts only enters through $\ln N$, while the accuracy enters as $1/\eps^2$. Over many rounds you lose almost exactly what the best expert loses.`,
      visual: (el, p) => curves(el, {
        x: { min: 100, max: 1e7, log: true, label: "rounds T" },
        y: { min: 0, max: 0.3, label: "regret bound per round, √(ln N / 2T)" },
        fns: [
          { label: `N = ${fmt(p.N)}`, color: "var(--s1)", f: (T0) => Math.sqrt(Math.log(p.N) / (2 * T0)) },
          { label: `N = ${fmt(p.N * p.N)}`, color: "var(--s2)", dash: "5 4", f: (T0) => Math.sqrt(Math.log(p.N * p.N) / (2 * T0)) },
        ],
        marks: [{ type: "point", x: p.T, y: Math.sqrt(Math.log(p.N) / (2 * p.T)), color: "var(--s1)" }],
      }),
      takeaway: T`Hedge's regret is $\sqrt{(T/2)\ln N}$, logarithmic in $N$ and $\sqrt T$ in time.`,
      followups: [
        {
          id: "ftl",
          title: "Why not follow the leader?",
          teaser: "The learning rate turned all the way up.",
          level: 2,
          prompt: () => T`As $\eta \to \infty$, Hedge becomes follow-the-leader, which always picks the expert with the smallest total loss so far, breaking ties towards expert $1$. Two experts get losses $(\tfrac12, 0)$ in round $1$, then $(0, 1)$, $(1, 0)$, $(0, 1)$, $(1, 0)$ and so on. What is follow-the-leader's regret after $T = 1000$ rounds?`,
          answer: { type: "number", value: () => 500, traps: [{ value: () => 0, say: "Follow the leader in each round. The leader keeps switching just as its loss arrives." }] },
          hints: [
            T`After round $1$ the totals are $(\tfrac12, 0)$, so round $2$ picks expert $2$. Which expert gets the loss of $1$ in round $2$?`,
            T`The leader switches every round and is always the one that loses. So follow-the-leader loses $\tfrac12$ in round $1$ and then $1$ in every round, while each expert loses about once every two rounds.`,
          ],
          solution: () => T`Each round the leader is exactly the expert about to lose $1$, so follow-the-leader loses $\tfrac12 + 999 = 999.5$. Expert $1$ loses $\tfrac12$ plus $1$ in rounds $3, 5, \dots, 999$, which is $499.5$, and expert $2$ loses $500$. So the regret is $999.5 - 499.5 = 500$, growing linearly in $T$. A small $\eta$ fixes this by not jumping fully to the current leader. The bound $\frac{\ln N}{\eta} + \frac{\eta T}{8}$ is smallest at $\eta = \sqrt{8\ln N/T}$, where the two terms balance.`,
          takeaway: T`Following the leader can have regret $\Theta(T)$. A learning rate of order $\sqrt{\ln N/T}$ smooths it to $O(\sqrt{T\ln N})$.`,
        },
        {
          id: "regret-square",
          title: "Many more experts",
          teaser: "Square the number of experts.",
          level: 1,
          prompt: (p) => T`If you had $N^2 = ${comma(p.N * p.N)}$ experts instead, by what factor would the regret bound grow?`,
          answer: { type: "number", value: () => Math.SQRT2, traps: [{ value: () => 2, say: T`$\ln N$ doubles, but it sits under a square root.` }] },
          hints: [T`$\ln(N^2) = 2\ln N$, and the bound has $\sqrt{\ln N}$ in it.`],
          solution: () => T`$\ln N^2 = 2\ln N$, and the bound grows like $\sqrt{\ln N}$, so it goes up by $\sqrt2 \approx 1.41$. Going from a thousand experts to a million costs less than half again as much regret.`,
          takeaway: T`Squaring the number of experts multiplies the regret by only $\sqrt2$.`,
        },
        {
          id: "doubling",
          title: T`Not knowing $T$`,
          teaser: T`What if you don't know $T$ in advance?`,
          level: 2,
          prompt: () => T`If $T$ is unknown, restart Hedge at times $1, 2, 4, 8, \dots$, tuning $\eta$ for each epoch's length. Epoch $j$ has length $2^j$ and regret at most $c\sqrt{2^j}$. By what constant factor can the total exceed $c\sqrt T$, in the worst case over $T$?`,
          answer: { type: "number", approx: true, value: () => Math.SQRT2 / (Math.SQRT2 - 1) },
          hints: [T`$\sum_{j=0}^{J}\sqrt{2^j}$ is a geometric series with ratio $\sqrt 2$. Compare it with its last term $\sqrt{2^J}$.`, T`$T$ is at least $2^J$ once epoch $J$ has started.`],
          solution: () => T`$\sum_{j \le J}2^{j/2} = \frac{2^{(J+1)/2} - 1}{\sqrt2 - 1} < \frac{\sqrt2}{\sqrt2 - 1}2^{J/2}$, and $T \ge 2^J$, so the factor is $\frac{\sqrt2}{\sqrt2 - 1} \approx 3.41$. A geometric series is dominated by its last term, so restarting only costs a constant. Versions with $\eta_t \propto 1/\sqrt t$ avoid restarts altogether.`,
          takeaway: "The doubling trick handles an unknown horizon for a constant factor.",
        },
      ],
    },

    {
      id: "wm",
      title: "Deterministic weighted majority",
      level: 2,
      gen: (r) => r.pick([{ m: 4, e: 20 }, { m: 100, e: 10 }, { m: 50, e: 10 }, { m: 34, e: 6 }]),
      prompt: (p) => T`Weighted majority predicts each yes or no outcome with the weighted majority vote of $N = ${comma(2 ** p.e)}$ experts, all starting with weight $1$. Suppose that instead of halving, it multiplies the weight of every expert that errs by $\tfrac14$. If the best expert makes $m = ${p.m}$ mistakes, at most how many mistakes does the algorithm make?`,
      answer: { type: "number", approx: true, value: (p) => (2 * p.m + p.e) / Math.log2(8 / 5), traps: [{ value: (p) => 2.41 * (p.m + p.e), say: T`That's the bound for halving. Redo the weight argument with a factor of $\tfrac14$.` }] },
      hints: [
        T`When the algorithm errs, at least half of the total weight was on experts that erred, and that part shrinks to a quarter.`,
        T`So each mistake leaves at most $\tfrac12 + \tfrac18 = \tfrac58$ of the total weight. The total starts at $N$ and is always at least the best expert's weight, $4^{-m}$.`,
        (p) => T`Solve $${comma(2 ** p.e)}\cdot(\tfrac58)^M \ge 4^{-${p.m}}$ for $M$.`,
      ],
      solution: (p) => T`After $M$ mistakes the total weight is at most $N(\tfrac58)^M$ and at least $4^{-m}$, so $M\log_2\tfrac85 \le 2m + \log_2 N$, which gives $M \le \frac{2\cdot${p.m} + ${p.e}}{${fmt(Math.log2(8 / 5), 3)}} \approx ${fmt((2 * p.m + p.e) / Math.log2(8 / 5), 3)}$. Halving gives $\frac{m + \log_2 N}{\log_2(4/3)} = 2.41(m + \log_2 N) \approx ${fmt(2.41 * (p.m + p.e), 3)}$. A harsher penalty punishes the bad experts faster, which lowers the $\log_2 N$ term, but costs more on $m$, about $2.95m$ against $2.41m$. No choice gets the factor on $m$ below $2$, which is the price of being deterministic.`,
      takeaway: T`Weighted majority makes $O(m + \log N)$ mistakes, and the penalty factor trades the constant on $m$ against the one on $\log N$.`,
      followups: [
        {
          id: "wm-lower",
          title: "Why deterministic can't match the best",
          teaser: T`Can a deterministic algorithm get within $m + o(m)$?`,
          level: 2,
          prompt: () => T`There are two experts, one always predicting $0$ and the other always $1$. An adversary sees your deterministic prediction and makes it wrong every day. After $T$ days, at least what is the ratio of your mistakes to the better expert's?`,
          answer: { type: "number", value: () => 2 },
          hints: [T`Exactly one expert is right each day. How many mistakes do they make together?`],
          solution: () => T`You make $T$ mistakes. The two experts' mistakes add up to $T$, since exactly one is right each day, so the better one has at most $T/2$. The ratio is at least $2$, so no deterministic algorithm can beat $2m$. Randomized Hedge gets $m + O(\sqrt{m\ln N} + \ln N)$, because the adversary can't predict a coin flip.`,
          takeaway: "Deterministic algorithms can't beat a factor of 2. Randomization removes it.",
        },
      ],
    },

    {
      id: "game",
      title: "Rock, paper, scissors with a bonus",
      level: 2,
      prompt: () => T`Play rock, paper, scissors, except that winning with rock pays $2$ instead of $1$. Other wins pay $1$, the loser pays what the winner gets, and ties pay $0$. Both players play the equilibrium. How often does each player throw rock?`,
      answer: { type: "number", value: () => 0.25, traps: [{ value: () => 1 / 3, say: "That's ordinary rock, paper, scissors. The bonus changes the equilibrium, and not in the obvious direction." }] },
      hints: [T`In equilibrium your mix $(r, p, s)$ must leave the opponent indifferent between rock, paper and scissors.`, T`Against your mix, the opponent's rock earns $2s - p$, paper earns $r - s$ and scissors earns $p - 2r$. Set them equal, with $r + p + s = 1$.`],
      solution: () => T`The game is symmetric, so its value is $0$, and the indifference conditions become $2s - p = r - s = p - 2r = 0$. So $r = s$ and $p = 2r$, which gives $(r, p, s) = (\tfrac14, \tfrac12, \tfrac14)$.

      Rock is played <i>less</i> than in ordinary rock, paper, scissors, even though its wins pay double. Scissors has become risky, since it loses $2$ to rock, so it's played less, and then rock's bonus is rarely collected. Meanwhile paper, which beats rock, becomes the most common throw. Equilibrium mixes are pinned down by the opponent's indifference, not by which move pays most. Two Hedge players facing each other have time-averaged strategies that converge to this point.`,
      check: () => ({ value: hedgePlay(0.02, 40000, 0).avg[0], abs: 0.01 }),
      takeaway: "Equilibrium probabilities make the opponent indifferent.",
      followups: [
        {
          id: "game-value",
          title: "The value of the game",
          teaser: "The game is symmetric. Is it fair?",
          level: 1,
          prompt: () => T`What is the value of this game, the expected payoff to a player when both play the equilibrium?`,
          answer: { type: "number", abs: 1e-6, value: () => 0 },
          hints: [T`Both players face the same rules, and the payoffs add to zero.`],
          solution: () => T`$0$. Both players face the same rules, so if the value were $v$ for one player it would be $v$ for the other too, and the payoffs add to zero, so $v = 0$. The bonus changes how to play, not who wins.`,
          takeaway: "Symmetric zero-sum games have value 0.",
        },
        {
          id: "game-dynamics",
          title: "Learning dynamics",
          teaser: "What do two learners converge to?",
          level: 2,
          prompt: () => T`Two players each run Hedge against the other, over and over. What converges to the equilibrium?`,
          answer: { type: "choice", options: () => ["The current strategies", "The time-averaged strategies", "Nothing, both the strategies and their averages cycle forever", "Only the realized payoffs"], correct: () => 1, why: [T`In zero-sum games Hedge's current strategies typically cycle around the equilibrium, and in fact spiral outward.`, null, T`The averages do converge. That's what the regret bound gives.`, T`The averaged strategies converge too.`] },
          hints: [T`If both players have small regret, how does the average play compare with a best response?`],
          solution: () => T`If both players have regret $o(T)$, the pair of time-averaged strategies is an $\eps$-equilibrium, with $\eps$ equal to the sum of the average regrets, which goes to $0$. The current strategies, by contrast, orbit or spiral away from the equilibrium in games like rock, paper, scissors. Getting the last strategies to converge needs optimistic variants of the update. This argument is also a proof of von Neumann's minimax theorem.`,
          visual: (el) => {
            const { cur, avgPath } = hedgePlay(0.05, 3000, 10);
            chart(el, {
              height: 230,
              x: { min: 0, max: 3000, label: "round", name: "round" },
              y: { min: 0, max: 1, label: "row player's probability of paper" },
              series: [{ label: "current strategy", color: "var(--s2)", width: 1.2, data: cur }, { label: "time average", color: "var(--s1)", width: 2.5, data: avgPath }],
              marks: [{ type: "hline", y: 0.5, label: "equilibrium 1/2", color: "var(--ink-3)", width: 1 }],
            });
          },
          takeaway: "With no-regret learners, the averages converge to equilibrium, and the current strategies need not.",
        },
      ],
    },
    {
      id: "coinadversary",
      title: "Regret no algorithm can avoid",
      level: 3,
      prompt: () => T`There are two experts and $T = 10^4$ rounds. In each round a fair coin decides which expert suffers loss $1$, and the other suffers loss $0$. Your algorithm picks an expert, possibly at random, before the coin is flipped. What is the expected regret against the best expert in hindsight, for any algorithm?`,
      answer: {
        type: "number", approx: true,
        value: () => Math.sqrt(1e4 / (2 * Math.PI)),
        traps: [
          { value: () => 50, say: T`That's the standard deviation of one expert's total loss. The regret is a mean absolute deviation, which is smaller.` },
          { value: () => Math.sqrt((1e4 * Math.LN2) / 2), say: T`That's Hedge's upper bound $\sqrt{(T\ln 2)/2}$. The question asks what every algorithm must suffer.` },
        ],
      },
      hints: [
        T`Whatever the algorithm does, it can't predict the coin, so its expected loss is exactly $\frac T2$. Every algorithm is equally good here.`,
        T`If expert $1$ has total loss $L \sim \mathrm{Bin}(T, \frac12)$, the best expert has loss $\min(L, T - L) = \frac T2 - |L - \frac T2|$.`,
      ],
      solution: () => T`The regret is $\E\big[|L - \frac T2|\big]$, where $L$ has standard deviation $\frac{\sqrt T}{2} = 50$. By the normal approximation it's $50\sqrt{2/\pi} \approx 39.9$. An algorithm's expected regret on the worst fixed sequence is at least its average over these random ones, so no algorithm can guarantee regret below about $0.4\sqrt T$. Hedge guarantees $\sqrt{(T\ln2)/2} \approx 58.9$, so the $\sqrt T$ rate is the truth. Making the adversary random, so that every algorithm does equally badly, is Yao's principle applied to regret.`,
      takeaway: T`Random losses make every algorithm equally bad, and the best expert's luck alone forces regret of order $\sqrt T$.`,
      check: () => { const m = 5000; let l = 0; for (let k = 1; k <= m; k++) l += Math.log((m + k) / (4 * k)); return { value: m * Math.exp(l), tol: 0.01 }; },
    },
  ],
};
