import { fmtTex as N, fmt } from "../format.js?v=6975219f7ee5";
import { chart } from "../plot.js?v=6975219f7ee5";
import { controls, stats } from "../widgets.js?v=6975219f7ee5";

const T = String.raw;

// Pigou's network with latency x^p on one edge and 1 on the other, one unit of traffic
const pigouOpt = (p) => 1 - p * Math.pow(p + 1, -(p + 1) / p);
const pigouPoA = (p) => 1 / pigouOpt(p);

export default {
  id: "games",
  name: "Games & Nash equilibria",
  short: "Game theory",
  area: "game",
  blurb: "Mixed strategies and Nash equilibria, the indifference principle, zero-sum games and minimax, correlated equilibria, the price of anarchy in routing, Braess's paradox, and why finding an equilibrium is PPAD-hard.",
  seeAlso: ["mwu", "lp", "stopping"],
  learn: {
    intro: T`A game has players, each with a set of strategies, and payoffs that depend on everyone's choices. A **Nash equilibrium** is a profile of strategies where no player gains by changing their own strategy alone. Pure equilibria may not exist. In matching pennies each player shows heads or tails, and one wins if they match while the other wins if they differ, so whoever is losing always wants to switch, but Nash proved that every finite game has one in **mixed strategies**, where players randomize.

    Mixed equilibria are found with the **indifference principle**. If a player mixes between several strategies, each of them must give the same expected payoff, otherwise they'd drop the worse one. So each player's mix is pinned down by the requirement that it makes the *other* players indifferent. For two-player zero-sum games, von Neumann's **minimax theorem** says the equilibrium is the solution of an LP, and no-regret dynamics like multiplicative weights converge to it.

    Equilibria can be bad for everyone. The **price of anarchy** compares the worst equilibrium with the social optimum. In selfish routing with linear latencies it is at most $\tfrac43$, achieved by Pigou's two-road example, and adding a road can make everyone slower, which is **Braess's paradox**. Computing a Nash equilibrium is hard in a precise sense. It is PPAD-complete even for two players. PPAD is the class of search problems whose solution is guaranteed to exist by a parity argument on a directed graph, like finding a fixed point, though correlated equilibria, which allow a shared signal, are computable by LP.`,
    facts: [
      { name: "Nash equilibrium", tex: T`$$u_i(s_i, s_{-i}) \ge u_i(s_i', s_{-i}) \quad \text{for every player } i \text{ and every } s_i'$$`, when: T`Here $u_i$ is player $i$'s payoff, $s_i$ is their strategy and $s_{-i}$ is everyone else's. Nash's theorem says a mixed equilibrium exists in every finite game, by a fixed-point argument.` },
      { name: "Indifference principle", tex: T`$$s_i, s_i' \in \operatorname{supp}(\sigma_i) \implies u_i(s_i, \sigma_{-i}) = u_i(s_i', \sigma_{-i})$$`, when: T`Here $\sigma_i$ is player $i$'s mixed strategy and $\operatorname{supp}(\sigma_i)$ the strategies it uses. Every strategy a player mixes over earns the same, and unused ones earn no more. In a $2\times2$ game, each player's mix solves one linear equation making the other indifferent.` },
      { name: "Minimax theorem", tex: T`$$\max_x\min_y\, x^\top Ay = \min_y\max_x\, x^\top Ay$$`, when: T`For zero-sum games, von Neumann. Here $A$ is the payoff matrix and $x$ and $y$ are the two players' mixed strategies. It is LP duality, and both players' equilibrium strategies are LP solutions.` },
      { name: "Price of anarchy", tex: T`$$\text{PoA} = \frac{\text{cost of the worst equilibrium}}{\text{optimal cost}} \le \frac43 \ \text{ for affine latencies}$$`, when: T`Roughgarden and Tardos, for selfish routing. With polynomial latencies of degree $p$ it grows like $\frac{p}{\ln p}$.` },
      { name: "Potential games", tex: T`$$u_i(s_i', s_{-i}) - u_i(s_i, s_{-i}) = \Phi(s_i, s_{-i}) - \Phi(s_i', s_{-i})$$`, when: T`Here $\Phi$ is the potential, one function of everyone's strategies that drops by exactly what a deviating player gains. Congestion games have one (Rosenthal), so best-response dynamics strictly decrease $\Phi$ and must stop at a pure equilibrium.` },
      { name: "Complexity of equilibria", tex: T`$$\text{2-player Nash is } \cls{PPAD}\text{-complete}, \qquad \text{correlated equilibria are an LP}$$`, when: T`Chen, Deng and Teng, and Daskalakis, Goldberg and Papadimitriou. Since an equilibrium always exists, the problem is a total search problem, which is why NP-hardness is the wrong notion.` },
    ],
    sections: [
      {
        title: "Worked example, a game of chicken",
        body: T`Two drivers head toward each other and each chooses to swerve or go straight. If both swerve they get $0$. If one swerves, they get $-1$ and the other gets $1$. If both go straight they crash and each gets $-10$.
        <ul>
          <li><b>Pure equilibria.</b> One swerves and the other goes straight, in either order. Neither wants to change.</li>
          <li><b>The mixed equilibrium.</b> Say the other driver goes straight with probability $q$. Swerving earns $-q$, and going straight earns $(1 - q) - 10q = 1 - 11q$. Indifference means $-q = 1 - 11q$, so $q = \tfrac1{10}$.</li>
          <li><b>Outcomes.</b> In the symmetric mixed equilibrium both go straight, and crash, with probability $\tfrac1{100}$, and each driver's expected payoff is $-\tfrac1{10}$.</li>
        </ul>
        Raising the crash cost to $100$ makes $q = \tfrac1{100}$ and the crash probability $10^{-4}$. Equilibrium mixing keeps each player indifferent, so a worse disaster is made rarer, not more costly in expectation.`,
      },
      {
        title: "Pigou's example and the price of anarchy",
        body: T`One unit of traffic goes from $s$ to $t$ along two roads. The top road always takes time $1$. The bottom road takes time $x$, where $x$ is the fraction of traffic using it.

        At equilibrium everyone takes the bottom road, since it takes at most $1$ and anyone on the top road would switch, so the average time is $1$. The optimum splits the traffic in half, giving $\tfrac12\cdot1 + \tfrac12\cdot\tfrac12 = \tfrac34$. So the price of anarchy is $\tfrac43$, and Roughgarden and Tardos proved no network with affine latencies does worse. If the bottom road's latency is $x^p$, the optimum sends about $1 - \frac{\ln p}{p}$ of the traffic below and the ratio grows like $\frac{p}{\ln p}$, without bound.`,
      },
      {
        title: "Braess's paradox",
        body: T`Four thousand drivers go from $s$ to $t$. Route $s \to A \to t$ uses a road with time $x/100$ minutes, for $x$ drivers on it, then a highway that takes $45$ minutes. Route $s \to B \to t$ uses a $45$-minute highway, then a road with time $x/100$. At equilibrium the drivers split evenly, and everyone takes $20 + 45 = 65$ minutes.

        Now add a free shortcut from $A$ to $B$. The route $s \to A \to B \to t$ takes at most $40 + 0 + 40 = 80$ minutes, but each driver finds it better than the alternatives, whatever the others do, so everyone takes it, and everyone now spends $80$ minutes. The new road made the equilibrium worse for all. Closing roads has reduced congestion in real cities, from Seoul to Stuttgart.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Your mix is set by the other player's payoffs.</b> The indifference conditions for Alice involve Bob's mix, and vice versa.</li>
          <li><b>Equilibrium is not optimal.</b> The prisoner's dilemma, Pigou and Braess all have equilibria worse for everyone than some other outcome.</li>
          <li><b>Zero-sum is special.</b> Only there is the equilibrium an LP with a unique value. General games can have many equilibria with different payoffs.</li>
          <li><b>Hard to find, easy to check.</b> Verifying a proposed equilibrium is easy, and one always exists. The difficulty is in finding one, which is what PPAD captures.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "How bad can selfish routing get?",
      caption: T`Pigou's network with latency $x^p$ on the bottom road and $1$ on the top. At equilibrium all traffic takes the bottom road and everyone's time is $1$. The optimum sends only part of the traffic below and leaves it fast. The curve is the price of anarchy, the ratio between them, which is $\tfrac43$ at $p = 1$ and grows without bound as the latency gets steeper.`,
      mount(el) {
        let p = 1;
        controls(el, [{ id: "p", type: "range", label: "latency exponent p", min: 1, max: 20, step: 1, value: p }], (v) => { p = v.p; draw(); });
        const c = chart(el, { height: 240, x: { min: 1, max: 20 }, y: { min: 1, max: 6 }, series: [] });
        const st = stats(el, [{ id: "x", label: "Optimal share on the bottom road" }, { id: "opt", label: "Optimal average time" }, { id: "poa", label: "Price of anarchy" }]);
        function draw() {
          const ps = Array.from({ length: 20 }, (_, i) => i + 1);
          c.update({
            x: { min: 1, max: 20, label: "latency exponent p", name: "p", int: true },
            y: { min: 1, max: Math.max(5, pigouPoA(20) * 1.05), label: "price of anarchy", fmt: (v) => fmt(v) },
            series: [{ label: "equilibrium / optimum", color: "var(--s1)", width: 2.5, data: ps.map((q) => [q, pigouPoA(q)]) }],
            marks: [{ type: "point", x: p, y: pigouPoA(p), color: "var(--s2)" }],
          });
          st.update({ x: fmt(Math.pow(p + 1, -1 / p), 3), opt: fmt(pigouOpt(p), 3), poa: fmt(pigouPoA(p), 3) });
        }
        draw();
      },
    },
    thumbs: [
      T`For a mixed equilibrium, write one indifference equation per player, in terms of the other player's mix.`,
      T`For zero-sum games, solve the LP or run multiplicative weights. For general games, check small supports first.`,
      T`To bound the price of anarchy, compare the equilibrium's cost with the optimum's using the equilibrium condition, as in Roughgarden's smoothness framework.`,
      T`If there's a potential function, best responses converge, and the potential's minimum is an equilibrium.`,
    ],
    uses: [
      T`<b>Network routing and traffic.</b> Price-of-anarchy bounds say how much central planning could save, and Braess's paradox warns against naive capacity increases.`,
      T`<b>Auctions and markets.</b> Equilibrium analysis predicts bidding, and price-of-anarchy bounds apply to simple auctions too.`,
      T`<b>Learning in games.</b> No-regret algorithms like multiplicative weights converge to coarse correlated equilibria, and to minimax strategies in zero-sum games.`,
      T`<b>Security games.</b> Randomized patrol schedules at airports and ports are computed as Stackelberg equilibria.`,
    ],
    refs: [
      { title: "Twenty Lectures on Algorithmic Game Theory", by: "Tim Roughgarden", year: 2016, url: "https://timroughgarden.org/f13/f13.html", note: T`Covers the price of anarchy, potential games, no-regret dynamics and the complexity of computing equilibria, one lecture each.` },
      { title: "Game Theory, Alive", by: "Anna Karlin and Yuval Peres", year: 2017, url: "https://homes.cs.washington.edu/~karlin/GameTheoryBook.pdf", note: T`A mathematical introduction with zero-sum games, Nash's theorem and selfish routing.` },
      { title: "Algorithmic Game Theory", by: "Noam Nisan, Tim Roughgarden, Éva Tardos and Vijay Vazirani", year: 2007, url: "https://www.cs.cmu.edu/~sandholm/cs15-892F13/algorithmic-game-theory.pdf", note: T`Chapter 2 covers the complexity of finding equilibria, and chapters 17 and 18 cover routing games and the price of anarchy.` },
    ],
  },

  problems: [
    {
      id: "pigou",
      title: "Pigou's two roads",
      level: 1,
      prompt: () => T`One unit of traffic goes from $s$ to $t$ on two roads. The top road always takes time $1$, and the bottom road takes time $x$ when a fraction $x$ of the traffic uses it. What is the price of anarchy, the average time at equilibrium divided by the optimal average time?`,
      answer: { type: "number", value: () => 4 / 3, traps: [{ value: () => 1, say: "At equilibrium everyone piles onto the bottom road. Compute the optimum separately." }, { value: () => 2, say: T`The optimum splits the traffic and has average time $\tfrac34$, not $\tfrac12$.` }] },
      hints: [T`At equilibrium the bottom road never takes longer than $1$, so everyone uses it.`, T`The optimum puts $x$ on the bottom road to minimize $x\cdot x + (1 - x)\cdot1$.`],
      solution: () => T`Equilibrium time is $1$. The optimum $x = \tfrac12$ gives $\tfrac14 + \tfrac12 = \tfrac34$. So the price of anarchy is $\frac{1}{3/4} = \tfrac43$, the worst possible for affine latencies, by Roughgarden and Tardos.`,
      takeaway: "Selfish routing with linear latencies loses at most a factor 4/3, and Pigou's example attains it.",
      followups: [
        {
          id: "pigou-steep",
          title: "A steeper road",
          teaser: "Make the bottom road congest faster.",
          level: 2,
          prompt: () => T`Now the bottom road takes time $x^3$. What is the price of anarchy?`,
          answer: { type: "number", approx: true, value: () => pigouPoA(3) },
          hints: [T`Equilibrium is still all on the bottom road, time $1$.`, T`The optimum minimizes $x^4 + (1 - x)$, so $4x^3 = 1$ and $x = 4^{-1/3} \approx 0.63$.`],
          solution: () => T`At $x = 4^{-1/3}$ the optimal average time is $x^4 + 1 - x = 1 - 3\cdot4^{-4/3} \approx ${N(pigouOpt(3), 3)}$, so the price of anarchy is about $${N(pigouPoA(3), 3)}$. Steeper latencies make selfish routing worse, and for degree $p$ the ratio grows like $p/\ln p$.`,
          takeaway: T`With latency $x^p$, the price of anarchy grows like $\frac{p}{\ln p}$.`,
        },
      ],
    },

    {
      id: "braess",
      title: "A road that makes traffic worse",
      level: 2,
      prompt: () => T`$4000$ drivers go from $s$ to $t$. One route uses a road from $s$ to $A$ taking $x/100$ minutes when $x$ drivers use it, then a highway from $A$ to $t$ taking $45$ minutes. The other uses a $45$-minute highway from $s$ to $B$, then a road from $B$ to $t$ taking $x/100$ minutes. A new road from $A$ to $B$ takes no time. What is everyone's travel time at the new equilibrium?`,
      answer: { type: "number", value: () => 80, traps: [{ value: () => 65, say: "That's before the new road. Check whether any driver wants to switch to it." }, { value: () => 40, say: "If everyone takes the shortcut, both $x/100$ roads carry all $4000$ drivers." }] },
      hints: [T`Before the new road, the drivers split evenly and each takes $20 + 45 = 65$ minutes.`, T`With the shortcut, $s \to A \to B \to t$ takes at most $40 + 0 + 40$, never more than either other route, so everyone takes it.`],
      solution: () => T`With all $4000$ drivers on the route through the shortcut, each $x/100$ road takes $40$ minutes, so everyone spends $80$ minutes, up from $65$. No driver gains by switching, since either highway route now takes $45 + 40 = 85$. That's Braess's paradox, and it's the price of anarchy at work in a network where the shortcut looks harmless.`,
      takeaway: "Adding capacity can make every driver's equilibrium time longer.",
    },

    {
      id: "chicken",
      title: "A game of chicken",
      level: 2,
      gen: (r) => ({ c: r.pick([10, 100]) }),
      prompt: (p) => T`Two drivers each choose to swerve or go straight. If both swerve they get $0$. If one swerves, it gets $-1$ and the other gets $1$. If both go straight, each gets $-${p.c}$. In the symmetric mixed equilibrium, what is the probability that they crash?`,
      answer: { type: "number", value: (p) => (1 / p.c) ** 2, traps: [{ value: (p) => 1 / p.c, say: "That's the chance one driver goes straight. A crash needs both." }] },
      hints: [T`Say the other driver goes straight with probability $q$. Swerving earns $-q$.`, (p) => T`Going straight earns $(1 - q) - ${p.c}q$. Set the two equal.`],
      solution: (p) => T`$-q = 1 - ${p.c + 1}q$ gives $q = \tfrac1{${p.c}}$, so both go straight with probability $q^2 = ${N((1 / p.c) ** 2)}$. A bigger crash penalty makes each driver less likely to go straight, enough to keep the other indifferent, so disasters get rarer as they get worse.`,
      takeaway: "In a mixed equilibrium, each player mixes to make the other indifferent.",
    },

    {
      id: "penalty",
      title: "Where to kick a penalty",
      level: 2,
      prompt: () => T`A penalty kicker aims left or right, and the goalkeeper dives left or right. The kicker scores with probability $0.5$ if both choose left, $0.95$ if the kicker goes left and the keeper right, $0.9$ if the kicker goes right and the keeper left, and $0.6$ if both choose right. In equilibrium, how often does the kicker aim left?`,
      answer: { type: "number", value: () => 0.4, traps: [{ value: () => 0.5, say: "The payoffs aren't symmetric. Make the keeper indifferent." }, { value: () => 0.6, say: "That's how often the kicker aims right." }] },
      hints: [T`It's zero-sum, the keeper wants to minimize the scoring probability. The kicker's mix must make the keeper indifferent between diving left and right.`, T`If the kicker aims left with probability $p$, diving left concedes $0.5p + 0.9(1 - p)$ and diving right concedes $0.95p + 0.6(1 - p)$.`],
      solution: () => T`$0.9 - 0.4p = 0.6 + 0.35p$ gives $p = 0.4$, and the kicker scores with probability $0.5\cdot0.4 + 0.9\cdot0.6 = 0.74$ whatever the keeper does. The kicker aims left less often even though left is the side where an unguarded shot is best, because the keeper's payoffs, not the kicker's own, determine the kicker's mix. Studies of professional penalties find mixes close to these predictions.`,
      takeaway: "Your equilibrium mix is set by your opponent's payoffs, not your own.",
    },

    {
      id: "correlated",
      title: "Chicken with a traffic light",
      level: 2,
      prompt: () => T`In chicken with crash payoff $-10$ (both swerve $0$, swerving against straight gives $-1$ and $1$), a traffic light draws one of (swerve, straight), (straight, swerve) and (swerve, swerve), each with probability $\tfrac13$, and privately tells each driver only their own action. If both obey, what is each driver's expected payoff?`,
      answer: { type: "number", abs: 0.005, value: () => 0, traps: [{ value: () => -0.1, say: "That's the symmetric mixed Nash equilibrium's payoff. Check what the light gives." }] },
      hints: [T`First check it's an equilibrium. A driver told "straight" knows the other swerves. A driver told "swerve" thinks the other goes straight with probability $\tfrac12$.`, T`Told "swerve", swerving earns $\tfrac12(-1) + \tfrac12\cdot0$ and going straight earns $\tfrac12(-10) + \tfrac12\cdot1$.`],
      solution: () => T`Obeying is best, since "straight" earns $1$ against a sure swerve, and "swerve" earns $-\tfrac12$ against $-4.5$ for deviating. Each driver's expected payoff is $\tfrac13(1) + \tfrac13(-1) + \tfrac13(0) = 0$, better than the $-\tfrac1{10}$ of the mixed Nash equilibrium, with no crashes at all. Correlated equilibria are solutions of an LP, so they're easy to compute, and no-regret learning converges to the slightly larger set of coarse correlated equilibria.`,
      takeaway: "A shared signal can beat every Nash equilibrium, and correlated equilibria are computable by LP.",
    },

    {
      id: "ppad",
      title: "Why isn't Nash NP-complete?",
      level: 2,
      prompt: () => T`Finding a Nash equilibrium of a two-player game is believed to be hard, yet it is not considered NP-complete. Why?`,
      answer: {
        type: "choice",
        options: () => [
          "An equilibrium always exists, so the decision question is trivial, and a search problem with guaranteed solutions is NP-hard only if NP = coNP",
          "Two-player games can be solved by linear programming",
          "Equilibria can have irrational probabilities, so they can't be written down",
          "Verifying that a profile is an equilibrium is itself hard",
        ],
        correct: () => 0,
        why: [null, "That's true only for zero-sum games.", "With two players and rational payoffs, there is always an equilibrium with rational probabilities.", "Checking an equilibrium is easy. Compare each pure strategy's payoff against the mix."],
      },
      hints: [T`What is the yes/no question "does this game have an equilibrium?" always answered with?`],
      solution: () => T`Nash's theorem guarantees an equilibrium, so the problem is in TFNP, total search problems with checkable solutions. Megiddo and Papadimitriou showed that if a TFNP problem were NP-hard, then NP = coNP. Papadimitriou's class PPAD captures problems whose solutions exist by a parity argument on a directed graph, like Sperner's lemma and Brouwer fixed points, and two-player Nash is PPAD-complete. Three or more players lead to irrational equilibria, and finding one exactly is complete for FIXP, the class of fixed points of arithmetic circuits (Etessami and Yannakakis).`,
      takeaway: "Nash equilibria always exist, so finding one is a TFNP problem, and it's PPAD-complete.",
    },
    {
      id: "costsharing",
      title: "Sharing a road",
      level: 3,
      prompt: () => T`Five players each need a route to the same destination. Player $i$ can take a private road costing $\frac1i$, or a shared road costing $1.01$ in total, split equally among everyone who uses it. Each player minimizes their own cost. What is the total cost at the best Nash equilibrium?`,
      answer: {
        type: "number",
        value: () => 137 / 60,
        traps: [{ value: () => 1.01, say: "Everyone sharing is the social optimum, but it isn't an equilibrium. Check whether player 5 wants to leave." }],
      },
      hints: [
        T`Suppose $k \ge 1$ players use the shared road, and let $i$ be the largest index among them. Then $i \ge k$, and player $i$ pays $\frac{1.01}{k}$.`,
        T`Player $i$'s private road costs $\frac1i \le \frac1k < \frac{1.01}{k}$. What does that say about every equilibrium?`,
      ],
      solution: () => T`In any profile with someone on the shared road, its highest-indexed user would rather leave. So the only equilibrium has everyone on their private road, with total cost $1 + \tfrac12 + \tfrac13 + \tfrac14 + \tfrac15 = \tfrac{137}{60} \approx 2.28$, while the optimum is $1.01$. The shared road unravels from the top, player $5$ first, then $4$, and so on. With $n$ players the best equilibrium costs about $H_n \approx \ln n$ times the optimum. Anshelevich and coauthors showed that $H_n$ is the worst case, using the potential $\sum_e c_e H_{n_e}$, which is within a factor $H_n$ of the cost.`,
      takeaway: T`Fair cost sharing can unravel from the top, which makes the price of stability $H_n$.`,
      check: () => {
        const n = 5; let best = Infinity;
        for (let s = 0; s < 1 << n; s++) {
          let k = 0; for (let i = 0; i < n; i++) k += (s >> i) & 1;
          let ne = true, tot = k ? 1.01 : 0;
          for (let i = 1; i <= n; i++) { const on = (s >> (i - 1)) & 1; const cur = on ? 1.01 / k : 1 / i; const alt = on ? 1 / i : 1.01 / (k + 1); if (alt < cur - 1e-12) ne = false; if (!on) tot += 1 / i; }
          if (ne) best = Math.min(best, tot);
        }
        return { value: best, tol: 1e-9 };
      },
    },
  ],
};
