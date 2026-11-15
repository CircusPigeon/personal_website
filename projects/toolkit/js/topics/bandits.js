import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { rng as makeRng } from "../num.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { controls, stats } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const klBern = (p, q) => p * Math.log(p / q) + (1 - p) * Math.log((1 - p) / (1 - q));

// average cumulative regret of three strategies on Bernoulli arms
function simulate(K, gap, Tn, runs, r) {
  const means = Array.from({ length: K }, (_, i) => (i === 0 ? 0.5 + gap : 0.5));
  const best = means[0], marks = [];
  for (let t = 1; t <= Tn; t = Math.ceil(t * 1.12)) marks.push(t);
  if (marks[marks.length - 1] !== Tn) marks.push(Tn);
  const out = { ucb: marks.map(() => 0), greedy: marks.map(() => 0), etc: marks.map(() => 0) };
  const m = Math.max(1, Math.round((4 / (gap * gap)) * Math.log(Math.max(Math.E, (Tn * gap * gap) / 4)) / K));
  for (let run = 0; run < runs; run++) {
    for (const algo of ["ucb", "greedy", "etc"]) {
      const n = new Array(K).fill(0), s = new Array(K).fill(0);
      let regret = 0, mi = 0, commit = -1;
      for (let t = 1; t <= Tn; t++) {
        let a;
        if (algo === "ucb") {
          a = t <= K ? t - 1 : 0;
          if (t > K) { let bi = -1; for (let i = 0; i < K; i++) { const u = s[i] / n[i] + Math.sqrt((2 * Math.log(t)) / n[i]); if (u > bi) { bi = u; a = i; } } }
        } else if (algo === "greedy") {
          if (r() < 0.1 || t <= K) a = t <= K ? t - 1 : Math.floor(r() * K);
          else { let bi = -1; for (let i = 0; i < K; i++) if (s[i] / n[i] > bi) { bi = s[i] / n[i]; a = i; } }
        } else {
          if (t <= m * K) a = (t - 1) % K;
          else { if (commit < 0) { let bi = -1; for (let i = 0; i < K; i++) if (s[i] / n[i] > bi) { bi = s[i] / n[i]; commit = i; } } a = commit; }
        }
        n[a]++; s[a] += r() < means[a] ? 1 : 0;
        regret += best - means[a];
        if (t === marks[mi]) { out[algo][mi] += regret / runs; mi++; }
      }
    }
  }
  return { marks, out, m };
}

export default {
  id: "bandits",
  name: "Multi-armed bandits",
  short: "Bandits",
  area: "alg",
  blurb: "Exploration against exploitation. Regret, explore-then-commit, UCB and its optimism, Thompson sampling, the Lai–Robbins lower bound, and EXP3 for adversarial rewards with importance weighting.",
  seeAlso: ["mwu", "chernoff", "stopping", "bayes"],
  learn: {
    intro: T`A slot machine has $K$ arms with unknown reward distributions and means $\mu_1, \dots, \mu_K$. Each round you pull one arm and see only its reward. You want to earn nearly as much as if you'd always pulled the best arm, measured by the **regret**
    $$R_T = T\mu^* - \E\Big[\sum_{t=1}^T\text{reward}_t\Big] = \sum_i\Delta_i\,\E[n_i(T)],$$
    where $\mu^* = \max_i\mu_i$ is the best mean, $\Delta_i = \mu^* - \mu_i$ is arm $i$'s gap and $n_i(T)$ counts its pulls. For example, with means $0.6$ and $0.5$, every pull of the worse arm costs $0.1$, so pulling it $100$ times is regret $10$. Unlike the experts setting of multiplicative weights, you never learn what the arms you didn't pull would have paid, so you must **explore** to learn and **exploit** to earn.

    The simplest strategy, **explore then commit**, pulls each arm $m$ times and then sticks with the best-looking one. **UCB** is smarter. It pulls the arm with the highest upper confidence bound $\hat\mu_i + \sqrt{2\ln t/n_i}$, where $\hat\mu_i$ is arm $i$'s average reward so far and $n_i$ its number of pulls, optimism in the face of uncertainty, and its regret is $O\big(\sum_i\frac{\log T}{\Delta_i}\big)$. The Lai–Robbins lower bound shows $\log T$ growth is unavoidable, and in the worst case over gaps the regret is $\Theta(\sqrt{KT})$ up to logs. **Thompson sampling** pulls each arm with the posterior probability that it is best, and matches the lower bound.

    When rewards are chosen by an adversary, **EXP3** runs multiplicative weights on importance-weighted estimates, dividing each observed reward by the probability of having pulled that arm, and gets regret $O(\sqrt{TK\log K})$.`,
    facts: [
      { name: "Regret", tex: T`$$R_T = \sum_i\Delta_i\,\E\big[n_i(T)\big], \qquad \Delta_i = \mu^* - \mu_i$$`, when: T`Here $\mu_i$ is arm $i$'s mean, $\mu^*$ the best mean and $n_i(T)$ the number of pulls of arm $i$ in $T$ rounds. Each pull of a suboptimal arm costs its gap. Good algorithms pull arm $i$ about $\frac{\log T}{\Delta_i^2}$ times.` },
      { name: "Explore then commit", tex: T`$$\Pr[\text{commit to a worse arm}] \le e^{-m\Delta^2/4}, \qquad R_T \le mK\Delta + T\Delta\,e^{-m\Delta^2/4}$$`, when: T`Here $K$ is the number of arms and $\Delta$ the gap, shown for $K = 2$ with rewards in $[0, 1]$. Tuning $m$ needs to know $\Delta$ and $T$, and gap-free tuning gives $T^{2/3}$ regret.` },
      { name: "UCB1", tex: T`$$\text{pull } \arg\max_i\ \hat\mu_i + \sqrt{\frac{2\ln t}{n_i}}, \qquad R_T = O\Big(\sum_{i:\Delta_i>0}\frac{\log T}{\Delta_i}\Big)$$`, when: T`Auer, Cesa-Bianchi and Fischer. With $K$ arms and without knowing the gaps, it also guarantees $O(\sqrt{KT\log T})$.` },
      { name: "Lower bounds", tex: T`$$\liminf_{T\to\infty}\frac{R_T}{\ln T} \ge \sum_{i:\Delta_i>0}\frac{\Delta_i}{\KL(\mu_i\|\mu^*)}, \qquad \sup R_T = \Omega(\sqrt{KT})$$`, when: T`Lai and Robbins, for consistent algorithms, the ones whose regret grows slower than every power of $T$ on every instance. For Bernoulli arms with means near $\tfrac12$, $\KL \approx 2\Delta^2$, so each bad arm costs about $\frac{\ln T}{2\Delta}$.` },
      { name: "Thompson sampling", tex: T`$$\text{sample } \theta_i \sim \text{posterior}_i, \quad \text{pull } \arg\max_i\theta_i$$`, when: T`With Beta priors on Bernoulli arms the posterior after $s$ successes and $f$ failures is $\mathrm{Beta}(1 + s, 1 + f)$. It matches the Lai–Robbins constant (Kaufmann, Korda and Munos).` },
      { name: "EXP3", tex: T`$$\hat r_i = \frac{r_i}{p_i}\one[\text{arm } i \text{ pulled}], \qquad \E[\hat r_i] = r_i, \qquad R_T = O\big(\sqrt{TK\log K}\big)$$`, when: T`Auer, Cesa-Bianchi, Freund and Schapire. The estimates are unbiased but have variance about $\frac1{p_i}$, which costs a factor $\sqrt K$ over full-information experts.` },
    ],
    sections: [
      {
        title: "Worked example, tuning explore then commit",
        body: T`Two arms have means $0.6$ and $0.5$, so $\Delta = 0.1$, and the horizon is $T = 10^5$.
        <ul>
          <li><b>Committing wrongly.</b> After $m$ pulls of each arm, the difference of their averages is an average of $m$ terms in $[-1, 1]$, so Hoeffding gives $\Pr[\text{wrong}] \le e^{-m\Delta^2/2}$, or $e^{-m\Delta^2/4}$ with the cruder constant above.</li>
          <li><b>The trade-off.</b> Exploring costs $m\Delta$, and committing wrongly costs about $T\Delta$ times its probability. Balancing gives $m \approx \frac{2}{\Delta^2}\ln\frac{T\Delta^2}{2} \approx 200\ln 500 \approx 1240$.</li>
          <li><b>The regret.</b> About $m\Delta + T\Delta e^{-m\Delta^2/2} \approx 124 + 20 \approx 144$, far below the $T\Delta = 10^4$ of pulling the worse arm forever.</li>
        </ul>
        UCB gets similar regret without knowing $\Delta$ or $T$ in advance, which is why it is preferred.`,
      },
      {
        title: "Why optimism works",
        body: T`With probability at least $1 - t^{-4}$ every arm's true mean lies below its upper confidence bound $\hat\mu_i + \sqrt{2\ln t/n_i}$. Suppose that holds. UCB pulls a suboptimal arm $i$ only if its bound exceeds the best arm's, which exceeds $\mu^*$. But arm $i$'s bound is at most $\mu_i + 2\sqrt{2\ln t/n_i}$, and that is below $\mu^*$ once $n_i > \frac{8\ln t}{\Delta_i^2}$. So arm $i$ gets about $\frac{8\ln T}{\Delta_i^2}$ pulls, costing $\frac{8\ln T}{\Delta_i}$ regret. Either an arm is truly good, or pulling it shrinks its uncertainty, and both outcomes help.`,
      },
      {
        title: "Adversarial bandits and importance weighting",
        body: T`If an adversary picks the rewards, any deterministic algorithm can be fooled, so EXP3 randomizes. It keeps multiplicative weights over the arms and pulls arm $i$ with probability $p_i$, mixed with a little uniform exploration. To update all the weights it needs an estimate of every arm's reward, and it uses $\hat r_i = r_i/p_i$ for the pulled arm and $0$ for the rest. This is unbiased, since $\E[\hat r_i] = p_i\cdot\frac{r_i}{p_i} = r_i$, but its second moment is $\frac{r_i^2}{p_i}$, and summed over arms that's about $K$. Plugging into the multiplicative weights analysis turns the experts bound $\sqrt{T\ln K}$ into $\sqrt{TK\ln K}$.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Greedy gets stuck.</b> Always pulling the best-looking arm can lock onto a bad arm after an unlucky start, giving linear regret.</li>
          <li><b>Constant exploration is wasteful.</b> $\eps$-greedy with fixed $\eps$ pulls bad arms $\eps T$ times, also linear regret. Exploration must fade, like $1/t$ or by confidence bounds.</li>
          <li><b>Gap-dependent and worst-case bounds differ.</b> $\frac{\log T}{\Delta}$ blows up for tiny gaps, but tiny gaps also cost little per pull. The worst case over $\Delta$ is $\sqrt{KT}$.</li>
          <li><b>Bandit feedback is not experts.</b> Seeing only the pulled arm's reward costs a factor $\sqrt K$ in adversarial regret.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Regret over time",
      caption: T`Cumulative regret, averaged over $40$ runs, for $K$ Bernoulli arms where one has mean $0.5 + \Delta$ and the rest $0.5$. UCB's regret grows like $\log t$, explore-then-commit is tuned in advance and flattens after committing, and $\eps$-greedy with $\eps = 0.1$ keeps paying for exploration, so its regret grows linearly. The horizontal axis is logarithmic.`,
      mount(el) {
        const r = makeRng(7);
        let K = 2, gap = 0.1;
        controls(el, [
          { id: "K", type: "seg", label: "arms K", options: [[2, "2"], [5, "5"], [10, "10"]], value: K },
          { id: "gap", type: "seg", label: "gap Δ", options: [[0.05, "0.05"], [0.1, "0.1"], [0.2, "0.2"]], value: gap },
        ], (v) => { K = +v.K; gap = +v.gap; draw(); });
        const c = chart(el, { height: 250, x: { min: 1, max: 5000, log: true }, y: { min: 0, max: 100 }, series: [] });
        const st = stats(el, [{ id: "ucb", label: "UCB at t = 5000" }, { id: "etc", label: "Explore then commit" }, { id: "greedy", label: "ε-greedy" }]);
        function draw() {
          const sim = simulate(K, gap, 5000, 40, r);
          const top = Math.max(...sim.out.greedy, ...sim.out.ucb, ...sim.out.etc) * 1.08;
          c.update({
            x: { min: 1, max: 5000, log: true, label: "round t (log scale)", name: "t", ticks: [1, 10, 100, 1000, 5000], fmt: (v) => fmt(v) },
            y: { min: 0, max: top, label: "cumulative regret", fmt: (v) => fmt(v) },
            series: [
              { label: "UCB1", color: "var(--s1)", width: 2.5, data: sim.marks.map((t, i) => [t, sim.out.ucb[i]]) },
              { label: `explore ${sim.m}×K, then commit`, color: "var(--s3)", data: sim.marks.map((t, i) => [t, sim.out.etc[i]]) },
              { label: "ε-greedy, ε = 0.1", color: "var(--s2)", dash: "5 4", data: sim.marks.map((t, i) => [t, sim.out.greedy[i]]) },
            ],
          });
          const last = sim.marks.length - 1;
          st.update({ ucb: fmt(sim.out.ucb[last], 3), etc: fmt(sim.out.etc[last], 3), greedy: fmt(sim.out.greedy[last], 3) });
        }
        draw();
      },
    },
    thumbs: [
      T`Count regret pull by pull. Each pull of arm $i$ costs $\Delta_i$, and a good algorithm pulls it about $\frac{\log T}{\Delta_i^2}$ times.`,
      T`When unsure, be optimistic. Acting on upper confidence bounds either earns reward or buys information.`,
      T`When you see only what you chose, divide by the probability of choosing it to get unbiased estimates, and pay for their variance.`,
      T`If you have a prior, Thompson sampling is simple and nearly optimal.`,
    ],
    uses: [
      T`<b>A/B testing and recommendations.</b> Bandits allocate traffic to better variants while still learning, instead of splitting it evenly.`,
      T`<b>Clinical trials.</b> Adaptive designs, which motivated Thompson's original 1933 paper, assign more patients to treatments that look better.`,
      T`<b>Reinforcement learning.</b> UCB-style optimism and posterior sampling are the exploration engines of many reinforcement learning algorithms, including the tree search in game-playing programs, which runs UCB at every node.`,
      T`<b>Online advertising and pricing.</b> Choosing which ad or price to show, with bandit feedback, at enormous scale.`,
    ],
    refs: [
      { title: "Bandit Algorithms", by: "Tor Lattimore and Csaba Szepesvári", year: 2020, url: "https://tor-lattimore.com/downloads/book/book.pdf", note: T`The standard text, with explore-then-commit, UCB, the lower bounds and EXP3 each given a careful chapter.` },
      { title: "Introduction to Multi-Armed Bandits", by: "Aleksandrs Slivkins", year: 2019, url: "https://arxiv.org/abs/1904.07272", note: T`A shorter, gentler book covering the same core with an eye to algorithms.` },
    ],
  },

  problems: [
    {
      id: "ucbpick",
      title: "Which arm does UCB pull?",
      level: 1,
      prompt: () => T`At round $t = 1000$, arm A has been pulled $100$ times with average reward $0.5$, and arm B $10$ times with average $0.4$. UCB1 pulls the arm with the larger $\hat\mu_i + \sqrt{2\ln t/n_i}$. Which arm, and with what index?`,
      answer: {
        type: "choice",
        options: () => [T`B, with index about $1.58$`, T`A, with index about $0.87$`, T`A, because its average is higher`, T`B, with index about $0.77$`],
        correct: () => 0,
        why: [null, T`A's index is about $0.87$, but B's is much larger because B has few pulls.`, "UCB adds a bonus for uncertainty, not just the average.", T`Check the bonus. $\sqrt{2\ln1000/10} = \sqrt{1.38} \approx 1.18$.`],
      },
      hints: [T`$\ln1000 \approx 6.91$, so the bonus is $\sqrt{13.8/n_i}$.`],
      solution: () => T`A's index is $0.5 + \sqrt{13.8/100} \approx 0.5 + 0.37 = 0.87$, and B's is $0.4 + \sqrt{13.8/10} \approx 0.4 + 1.18 = 1.58$. UCB pulls B. With only $10$ pulls, B's true mean could easily be above A's, and the only way to find out is to pull it.`,
      takeaway: "UCB's bonus favours arms that haven't been tried much.",
    },

    {
      id: "etc",
      title: "How long to explore",
      level: 2,
      gen: (r) => ({ d: r.pick([0.1, 0.05, 0.2]) }),
      prompt: (p) => T`Two arms have means differing by $\Delta = ${p.d}$, with rewards in $[0, 1]$. You pull each $m$ times and commit to the arm with the higher average. Apply Hoeffding's inequality to the $m$ differences between paired pulls of the two arms. How large must $m$ be to make the chance of committing to the worse arm at most $1\%$?`,
      answer: { type: "number", approx: true, value: (p) => (2 * Math.log(100)) / (p.d * p.d), traps: [{ value: (p) => Math.log(100) / (p.d * p.d), say: T`Each difference lies in $[-1, 1]$, a range of $2$, which halves the exponent.` }, { value: (p) => (4 * Math.log(100)) / (p.d * p.d), say: T`That's from the looser bound $e^{-m\Delta^2/4}$. Hoeffding on the differences gives $e^{-m\Delta^2/2}$.` }] },
      hints: [
        T`Each difference lies in $[-1, 1]$ and has mean $\Delta$. You commit wrongly only if their average falls to $0$ or below, a deviation of $\Delta$.`,
        T`Hoeffding for $m$ terms with range $2$ gives $e^{-2m^2\Delta^2/(4m)} = e^{-m\Delta^2/2}$. You need $\frac{m\Delta^2}{2} \ge \ln 100 \approx 4.6$.`,
      ],
      solution: (p) => T`$m \ge \frac{2\ln100}{\Delta^2} = \frac{9.21}{${N(p.d * p.d)}} \approx ${N((2 * Math.log(100)) / (p.d * p.d), 3)}$ pulls per arm. Halving the gap quadruples the exploration, and exploring costs $m\Delta$, so small gaps cost about $\frac{1}{\Delta}$ each, the same $\frac{\log}{\Delta}$ shape as UCB's bound.`,
      takeaway: T`Telling apart arms $\Delta$ apart takes about $\frac{\log(1/\delta)}{\Delta^2}$ pulls each.`,
    },

    {
      id: "worstgap",
      title: "The worst gap",
      level: 2,
      prompt: () => T`With two arms, UCB's regret is at most about $\min\big(T\Delta, \frac{8\ln T}{\Delta}\big)$, since it can't lose more than $\Delta$ per round. For $T = 10^6$, what is the largest this can be, over all gaps $\Delta$?`,
      answer: { type: "number", approx: true, value: () => Math.sqrt(8e6 * Math.log(1e6)), traps: [{ value: () => 1e6, say: T`A large gap is found quickly. Only gaps around $\sqrt{\ln T/T}$ are expensive.` }] },
      hints: [T`The two terms are equal when $T\Delta^2 = 8\ln T$.`, T`Then the regret is $T\Delta = \sqrt{8T\ln T}$, and $\ln 10^6 \approx 13.8$.`],
      solution: () => T`At $\Delta = \sqrt{8\ln T/T} \approx 0.0105$ the bound is $\sqrt{8T\ln T} \approx \sqrt{8\cdot10^6\cdot13.8} \approx ${N(Math.sqrt(8e6 * Math.log(1e6)), 3)}$. So the worst case over gaps is $O(\sqrt{T\log T})$, close to the $\Omega(\sqrt{KT})$ lower bound. Large gaps are found fast, and tiny gaps barely matter, so medium gaps are the hard case.`,
      takeaway: T`Balancing $T\Delta$ against $\frac{\log T}{\Delta}$ gives the $\sqrt{T\log T}$ worst-case regret.`,
    },

    {
      id: "laibound",
      title: "The Lai–Robbins constant",
      level: 2,
      prompt: () => T`Two Bernoulli arms have means $0.6$ and $0.5$. Over $T = 10^6$ rounds, about how many times must any consistent algorithm pull the worse arm, according to the Lai–Robbins lower bound?`,
      answer: { type: "number", approx: true, value: () => Math.log(1e6) / klBern(0.5, 0.6), traps: [{ value: () => (0.1 * Math.log(1e6)) / klBern(0.5, 0.6), say: T`That's the regret, $\Delta$ times the number of pulls. The question asks for the pulls.` }, { value: () => Math.log(1e6) / 0.01, say: T`That uses $\KL \approx \Delta^2$. Near $\tfrac12$ the divergence between Bernoullis is about $2\Delta^2$.` }] },
      hints: [
        T`Lai and Robbins say the regret is at least about $\frac{\Delta}{\KL(\mu\,\|\,\mu^*)}\ln T$, and each pull of the worse arm costs $\Delta$. So it is pulled about $\frac{\ln T}{\KL(0.5\,\|\,0.6)}$ times.`,
        T`$\KL(0.5\|0.6) = 0.5\ln\frac{0.5}{0.6} + 0.5\ln\frac{0.5}{0.4}$, with $\ln\frac56 \approx -0.182$ and $\ln\frac54 \approx 0.223$.`,
      ],
      solution: () => T`$\KL(0.5\|0.6) \approx \tfrac12(-0.182 + 0.223) \approx ${N(klBern(0.5, 0.6), 3)}$, so the worse arm needs about $\frac{\ln 10^6}{${N(klBern(0.5, 0.6), 3)}} \approx \frac{13.8}{${N(klBern(0.5, 0.6), 3)}} \approx ${N(Math.log(1e6) / klBern(0.5, 0.6), 3)}$ pulls, a regret of about $${N((0.1 * Math.log(1e6)) / klBern(0.5, 0.6), 3)}$. The KL divergence measures how fast pulls of the worse arm reveal that it is worse, so fewer pulls would leave a consistent algorithm unable to rule out that it is the better one. For means near $\tfrac12$, $\KL \approx 2\Delta^2$, so the constant in front of $\ln T$ is about $\frac{1}{2\Delta} = 5$. UCB1's analysis gives $\frac{8}{\Delta} = 80$, while KL-UCB and Thompson sampling match the Lai–Robbins constant exactly.`,
      takeaway: T`The best achievable regret is about $\sum_i\frac{\Delta_i}{\KL(\mu_i\|\mu^*)}\ln T$.`,
    },

    {
      id: "thompson",
      title: "A Thompson sample",
      level: 2,
      prompt: () => T`An arm has a uniform prior on its success probability and has given $3$ successes in $4$ pulls, so its posterior is $\mathrm{Beta}(4, 2)$. Thompson sampling draws $\theta$ from this posterior. What is the probability that $\theta > \tfrac12$?`,
      answer: { type: "number", value: () => 13 / 16, traps: [{ value: () => 0.75, say: "That's the observed success rate, not a posterior probability." }] },
      hints: [T`$\mathrm{Beta}(4, 2)$ has density proportional to $\theta^3(1 - \theta)$. Its cumulative distribution function at $x$ is $\Pr[\text{at least } 4 \text{ of } 5 \text{ uniforms are} \le x]$.`, T`At $x = \tfrac12$ that's $5\cdot\tfrac1{32} + \tfrac1{32} = \tfrac6{32}$.`],
      solution: () => T`$\Pr[\theta \le \tfrac12] = \tfrac{6}{32}$, so $\Pr[\theta > \tfrac12] = \tfrac{26}{32} = \tfrac{13}{16} \approx 0.81$. So this arm beats a known $\tfrac12$-arm in about $81\%$ of rounds, and Thompson sampling pulls it that often. That's exploration in proportion to the chance of being best.`,
      takeaway: "Thompson sampling pulls each arm with the posterior probability that it's best.",
      check: (p, r) => {
        let k = 0;
        const m = 200000;
        for (let i = 0; i < m; i++) { const u = Array.from({ length: 5 }, () => r()).sort((a, b) => a - b); if (u[3] > 0.5) k++; }
        return { value: k / m, tol: 0.01 };
      },
    },

    {
      id: "exp3var",
      title: "The price of importance weighting",
      level: 2,
      prompt: () => T`EXP3 pulls arm $i$ with probability $p_i = 0.05$, and when pulled it pays $r_i = 0.8$. The estimate is $\hat r_i = r_i/p_i$ if arm $i$ is pulled and $0$ otherwise. What is $\E[\hat r_i^2]$?`,
      answer: { type: "number", value: () => 12.8, traps: [{ value: () => 0.64, say: T`That's $r_i^2$. The estimate is $16$ when the arm is pulled.` }] },
      hints: [T`With probability $0.05$, $\hat r_i = 0.8/0.05 = 16$, and otherwise it's $0$.`],
      solution: () => T`$0.05\cdot16^2 = 12.8 = \frac{r_i^2}{p_i}$, while $\E[\hat r_i] = 0.8$ exactly. The second moment of rarely pulled arms is large, and summed over arms it's about $K$, which is where EXP3's extra $\sqrt K$ over the experts bound comes from.`,
      takeaway: T`Importance weighting is unbiased, with second moment $\frac{r^2}{p}$.`,
    },
    {
      id: "greedystuck",
      title: "When greedy gets stuck",
      level: 2,
      prompt: () => T`Arm A pays $1$ with probability $0.6$ and arm B with probability $0.4$, and $0$ otherwise. The greedy algorithm pulls each arm once, then always pulls the arm with the higher average so far, breaking ties in favour of A. What is the probability that it never pulls arm A again after its first pull?`,
      answer: { type: "number", value: () => 0.16, traps: [{ value: () => 0.24, say: T`That's $\Pr[\text{A pays } 0]\cdot\Pr[\text{B pays } 0]$, and then the tie goes to A.` }] },
      hints: [T`If A's first pull pays $0$ and B's pays $1$, A's average is $0$ and B's average can never fall back to $0$.`, T`In every other case, A gets pulled again at some point.`],
      solution: () => T`Only when A pays $0$ and B pays $1$, probability $0.4\cdot0.4 = 0.16$, does greedy lock onto B forever, since B's average stays positive and A's stays at $0$. In those runs the regret grows like $0.2T$, so greedy has linear regret in expectation. Some exploration, through $\eps$-greedy, confidence bounds or posterior sampling, is needed to escape an unlucky start.`,
      takeaway: "Without exploration, an unlucky first sample can trap greedy on the worse arm forever.",
      check: (p, r) => {
        let stuck = 0;
        const m = 20000;
        for (let t = 0; t < m; t++) {
          const n = [1, 1], s = [r() < 0.6 ? 1 : 0, r() < 0.4 ? 1 : 0];
          let pulledA = false;
          for (let k = 0; k < 300; k++) { const a = s[0] / n[0] >= s[1] / n[1] ? 0 : 1; if (a === 0) { pulledA = true; break; } n[1]++; s[1] += r() < 0.4 ? 1 : 0; }
          if (!pulledA) stuck++;
        }
        return { value: stuck / m, tol: 0.06 };
      },
    },
    {
      id: "onearmed",
      title: "Is exploring worth it?",
      level: 3,
      prompt: () => T`One slot machine pays $1$ with known probability $\tfrac12$ and $0$ otherwise. Another pays $1$ with an unknown probability $p$, where $p$ is uniform on $[0, 1]$ a priori. You get $3$ pulls in total. How much do you win on average if you play optimally?`,
      answer: {
        type: "number",
        value: () => 5 / 3,
        traps: [
          { value: () => 1.5, say: T`Both machines pay $\tfrac12$ on average to begin with, but the unknown one is worth more, because you can learn about it and drop it if it disappoints.` },
          { value: () => 1.75, say: T`That's as if one pull revealed $p$ exactly. One pull only moves the posterior mean to $\tfrac23$ or $\tfrac13$.` },
        ],
      },
      hints: [
        T`Pulling the known machine teaches you nothing, so once you switch to it you never come back. The only question is when to stop pulling the unknown one.`,
        T`After $s$ wins and $f$ losses on the unknown machine, its posterior mean is $\frac{s + 1}{s + f + 2}$. Work backward from the last pull.`,
      ],
      solution: () => T`Pull the unknown machine first, which wins $\tfrac12$ on average. After a win its mean is $\tfrac23$, so pull it again. That wins $\tfrac23$, and the last pull is worth $\tfrac34$ after another win or $\tfrac12$ after a loss, so $\tfrac23\cdot\tfrac34 + \tfrac13\cdot\tfrac12 = \tfrac23$ more. That branch totals $\tfrac43$. After a first loss the mean is $\tfrac13$, and even a later win would only bring it back to $\tfrac12$, so switch and collect $1$. The total is $\tfrac12 + \tfrac12\cdot\tfrac43 + \tfrac12\cdot1 = \tfrac53$, beating $\tfrac32$ for never exploring. Exploring pays even when the arms look equally good, because what you learn changes what you do next. The Gittins index makes this exact for discounted bandits.`,
      takeaway: "An uncertain option is worth more than a sure one with the same mean, because you can drop it once it disappoints.",
      check: () => { const V = (s, f, k) => { if (!k) return 0; const m = (s + 1) / (s + f + 2); return Math.max(0.5 * k, m * (1 + V(s + 1, f, k - 1)) + (1 - m) * V(s, f + 1, k - 1)); }; return { value: V(0, 0, 3), tol: 1e-9 }; },
    },
  ],
};
