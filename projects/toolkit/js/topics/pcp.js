import { rng as makeRng } from "../num.js?v=4e31681f51bf";
import { fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;

export default {
  id: "pcp",
  name: "PCP & hardness of approximation",
  short: "PCP",
  area: "cplx",
  blurb: "Proofs that can be checked by reading a few random bits, and why that makes approximating MAX-3SAT, clique and many other problems hard.",
  seeAlso: ["npc", "spacetime", "linearity"],
  learn: {
    intro: T`A **probabilistically checkable proof** system for $L$ is a verifier that gets the input $x$ and random access to a proof string $\pi$. It flips $r(n)$ random coins, uses them to choose $q(n)$ positions of $\pi$, reads only those bits, and accepts or rejects. If $x \in L$, some proof makes it accept with probability $1$. If $x \notin L$, every proof makes it accept with probability at most $\tfrac12$.

    Write $\cls{PCP}(r, q)$ for the languages with such a verifier. The **PCP theorem** says $\cls{NP} = \cls{PCP}(O(\log n), O(1))$. Every $\cls{NP}$ statement has a proof, of polynomial length, that can be checked by reading a constant number of its bits. The proof has to be written in a special, very redundant encoding, so that any error in the claim spreads to a constant fraction of the proof.

    The equivalent form is about approximation. There is a constant $\eps > 0$ such that it is $\cls{NP}$-hard to tell a satisfiable $3$CNF from one where every assignment violates at least an $\eps$ fraction of the clauses. That **gap** is the starting point for showing that many optimization problems can't be approximated better than some ratio unless $\cls{P} = \cls{NP}$.`,
    facts: [
      { name: "The PCP theorem", tex: T`$$\cls{NP} = \cls{PCP}\big(O(\log n),\, O(1)\big)$$`, when: T`Logarithmically many random bits pick a constant number of proof positions. The completeness is $1$ and the soundness $\tfrac12$. Completeness is the acceptance probability of a true claim with the right proof, and soundness is the most that any proof of a false claim can get.` },
      { name: "Gap form", tex: T`$$\text{GAP-3SAT}_{1,\,1-\eps}\ \text{is } \cls{NP}\text{-hard}$$`, when: T`Distinguishing satisfiable formulas from those where every assignment fails an $\eps$ fraction of clauses is $\cls{NP}$-hard. The subscripts say that yes-instances are fully satisfiable and no-instances at most a $1 - \eps$ fraction satisfiable. So MAX-3SAT has no PTAS, an algorithm getting within $1 + \eps$ of the optimum for every fixed $\eps$, unless $\cls{P} = \cls{NP}$.` },
      { name: "Random assignments", tex: T`$$\E\big[\#\text{satisfied clauses}\big] = \tfrac78 m$$`, when: T`For $m$ clauses with exactly $3$ distinct literals each. Each clause fails only when all three literals are false, with probability $\tfrac18$.` },
      { name: "Håstad's optimal bounds", tex: T`$$\text{MAX-3SAT} \text{ beyond } \tfrac78 + \eps, \qquad \text{MAX-3LIN} \text{ beyond } \tfrac12 + \eps \quad \text{are } \cls{NP}\text{-hard}$$`, when: T`MAX-3LIN is a system of linear equations mod $2$ with three variables in each. A random assignment already achieves $\tfrac78$ and $\tfrac12$, so these trivial algorithms are the best possible.` },
      { name: "Repetition", tex: T`$$\Pr\big[\text{accept a false claim in } k \text{ independent runs}\big] \le s^k$$`, when: T`For a verifier with soundness $s$. The random bits and queries grow by a factor of $k$, and $k = O(1)$ keeps both in range.` },
    ],
    sections: [
      {
        title: "What the theorem says",
        body: T`An ordinary $\cls{NP}$ proof, like a satisfying assignment, can't be spot-checked. An assignment that satisfies all clauses but one looks perfect almost everywhere. The PCP theorem says you can rewrite any proof in a redundant form where a single false claim forces errors almost everywhere, so a few random reads catch it.

        Counting what the verifier can see explains the parameters. With $r = O(\log n)$ random bits there are $2^r = \poly(n)$ random strings, and each reads $q = O(1)$ positions, so only polynomially many proof positions matter. That's why the proofs are polynomially long. And going over all $2^r$ random strings in polynomial time turns the verifier into a list of constraints, one per random string, each on $q$ bits. A false claim violates at least half of them, which is the gap.`,
      },
      {
        title: "Worked example, the 7/8 algorithm",
        body: T`Take $m = 80$ clauses, each with exactly $3$ literals on distinct variables. Set every variable to True or False by a fair coin flip.
        <ul>
          <li>A clause is false only when all three literals are false, which has probability $\big(\tfrac12\big)^3 = \tfrac18$.</li>
          <li>By linearity of expectation, $\E[\#\text{satisfied}] = 80 \cdot \tfrac78 = 70$.</li>
          <li>A random variable is at least its mean with positive probability, so some assignment satisfies at least $70$ clauses.</li>
        </ul>
        The method of conditional expectations finds one deterministically. Fix the variables one at a time, each time picking the value that keeps the conditional expectation at least $70$. Since the optimum is at most $80$, this is a $\tfrac78$-approximation. Håstad's theorem says no polynomial-time algorithm can guarantee $\tfrac78 + \eps$ of the optimum, unless $\cls{P} = \cls{NP}$.`,
      },
      {
        title: T`Why a gap means hardness of approximation`,
        body: T`A standard NP-hardness proof doesn't rule out good approximations. The Cook–Levin reduction can map a NO instance to a formula where all clauses but one can be satisfied. So an algorithm satisfying $99\%$ of the clauses learns nothing about the original problem.

        The PCP theorem gives a stronger reduction, one with a gap. It maps any NP problem to MAX-3SAT so that a YES instance becomes a fully satisfiable formula, and a NO instance becomes a formula where at most a $1 - \epsilon$ fraction of the clauses can be satisfied at once.

        Now suppose a polynomial-time algorithm always satisfies more than a $1 - \epsilon$ fraction of the clauses of a satisfiable formula. Run it on the reduced formula and count the clauses it satisfies. If that's above the threshold, the input was a YES instance, and otherwise it was a NO instance. That decides an NP-complete problem in polynomial time, so unless $\cls{P} = \cls{NP}$, no such algorithm exists.

        The gap also explains the name. A verifier can pick a random clause and read just $3$ bits of an assignment. On a YES instance it always accepts given the right proof, and on a NO instance it rejects with probability at least $\epsilon$ whatever the proof says. A constant number of repetitions makes the error small. So proofs can be checked by reading a constant number of bits, and that statement and gap hardness are the same theorem.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>The proof has to be encoded.</b> The verifier reads a constant number of bits of a specially built proof, not of an ordinary certificate like a satisfying assignment.</li>
          <li><b>The random bits matter.</b> With $\poly(n)$ random bits instead of $O(\log n)$ the class becomes $\cls{NEXP}$, nondeterministic exponential time. The $\log n$ is what keeps the proof polynomially long.</li>
          <li><b>$\tfrac78$ needs exactly three literals.</b> Clauses with fewer literals are satisfied less often by a random assignment, $\tfrac34$ for two and $\tfrac12$ for one.</li>
          <li><b>Hardness of approximation needs gaps.</b> An ordinary reduction maps yes to yes and no to no. To rule out approximation, the no-instances must be far from yes.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Spot-checking a proof",
      caption: T`A verifier checks $k$ random clauses of a $3$CNF against a claimed assignment, and accepts if all of them are satisfied. A satisfying assignment always passes. If every assignment violates at least an $\eps$ fraction of clauses, which is the situation the PCP theorem creates, the best cheating proof passes with probability $(1 - \eps)^k$. The dots are simulated runs. Without the gap, an assignment that fails only one clause in a million would pass almost every time.`,
      mount(el) {
        const r = makeRng();
        let eps = 0.1, k = 10;
        controls(el, [
          { id: "eps", type: "range", label: "gap ε", min: 0.01, max: 0.5, step: 0.01, value: eps, fmt: (v) => fmt(v, 2) },
          { id: "k", type: "range", label: "checks k", min: 1, max: 60, value: k },
        ], (v) => { eps = v.eps; k = v.k; draw(); });
        const ch = chart(div(el, ""), { height: 230, x: { min: 0, max: 60, label: "number of clauses checked", int: true }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "acc", label: "Pass probability (1 − ε)^k" }, { id: "sim", label: "Simulated, 2000 runs" }, { id: "need", label: "Checks for pass ≤ 1/100" }]);
        function draw() {
          const curve = (e) => Array.from({ length: 61 }, (_, j) => [j, (1 - e) ** j]);
          const sims = [];
          for (let j = 0; j <= 60; j += 5) {
            let pass = 0;
            for (let t = 0; t < 400; t++) { let ok = true; for (let i = 0; i < j && ok; i++) ok = r() >= eps; if (ok) pass++; }
            sims.push([j, pass / 400]);
          }
          let pass = 0;
          for (let t = 0; t < 2000; t++) { let ok = true; for (let i = 0; i < k && ok; i++) ok = r() >= eps; if (ok) pass++; }
          ch.update({
            series: [
              { label: "a satisfying assignment", color: "var(--good)", type: "line", data: [[0, 1], [60, 1]] },
              { label: `best cheating proof, ε = ${fmt(eps, 2)}`, color: "var(--s2)", type: "line", data: curve(eps) },
              { label: "no gap, ε = 10⁻⁶", color: "var(--ink-3)", type: "line", dash: "5 4", data: curve(1e-6) },
              { label: "simulated", color: "var(--s2)", type: "dots", data: sims, nolegend: true },
            ],
            marks: [{ type: "vline", x: k, color: "var(--ink-3)", dash: "3 3" }],
          });
          st.update({ acc: fmt((1 - eps) ** k, 3), sim: fmt(pass / 2000, 3), need: String(Math.ceil(Math.log(100) / -Math.log(1 - eps))) });
        }
        draw();
      },
    },
    thumbs: [
      T`To show a problem is hard to approximate, find a reduction that maps satisfiable formulas to instances with a large optimum and far-from-satisfiable formulas to instances with a small one.`,
      T`A random assignment is the baseline. It gets $\tfrac78$ for $3$SAT, $\tfrac12$ for MAX-CUT and $\tfrac12$ for MAX-3LIN, and for $3$SAT and $3$LIN that is optimal.`,
      T`Repeating a verifier $k$ times takes soundness $s$ to $s^k$. Parallel repetition does the same for two-prover games, but the proof is much harder.`,
      T`The PCP theorem is the reason "constant-factor approximation" is a meaningful dividing line between problems.`,
    ],
    uses: [
      T`<b>Approximation limits.</b> Unless $\cls{P} = \cls{NP}$, clique can't be approximated within $n^{1 - \eps}$, set cover within $(1 - \eps)\ln n$, and vertex cover within any factor below $\sqrt2$, by the 2-to-2 games theorem of Khot, Minzer and Safra.`,
      T`<b>The Unique Games Conjecture.</b> If it holds, the Goemans–Williamson $0.878$ algorithm for MAX-CUT and the factor $2$ for vertex cover are optimal.`,
      T`<b>Succinct arguments in cryptography.</b> PCPs and their interactive cousins are behind proof systems where a verifier checks a long computation by reading very little.`,
      T`<b>Property testing.</b> Local tests like linearity testing are the building blocks of PCPs, and they are useful on their own.`,
    ],
    refs: [
      { title: "Computational Complexity, A Modern Approach", by: "Sanjeev Arora and Boaz Barak", year: 2009, url: "https://theory.cs.princeton.edu/complexity/", note: T`Chapter 11 states the PCP theorem and its consequences for approximation, and chapter 22 proves it, including Håstad's results.` },
      { title: "On Dinur's Proof of the PCP Theorem", by: "Jaikumar Radhakrishnan and Madhu Sudan", year: 2007, note: T`An accessible account of the combinatorial proof by gap amplification, in the Bulletin of the AMS.` },
      { title: "The Design of Approximation Algorithms", by: "David Williamson and David Shmoys", year: 2011, url: "https://www.designofapproxalgs.com/", note: T`Chapter 16 shows how to prove hardness of approximation from the PCP theorem, problem by problem.` },
    ],
  },

  problems: [
    {
      id: "random3sat",
      title: "A random assignment",
      level: 1,
      gen: (r) => ({ m: r.pick([40, 80, 160, 240]) }),
      prompt: (p) => T`A $3$CNF has $${p.m}$ clauses, each with $3$ literals on distinct variables. Each variable is set True or False by a fair coin flip. What is the expected number of satisfied clauses?`,
      answer: {
        type: "number", value: (p) => (7 * p.m) / 8,
        traps: [
          { value: (p) => p.m / 8, say: "That's the expected number of unsatisfied clauses." },
          { value: (p) => p.m / 2, say: "A clause is satisfied unless all three of its literals are false." },
        ],
      },
      hints: [T`When is a clause with three literals false?`, T`Use linearity of expectation over the clauses.`],
      solution: (p) => T`A clause fails only when all three literals are false, with probability $\tfrac18$, so it is satisfied with probability $\tfrac78$. By linearity, $\E[\#\text{satisfied}] = \tfrac78 \cdot ${p.m} = ${(7 * p.m) / 8}$. Independence between clauses isn't needed.`,
      takeaway: "A random assignment satisfies 7/8 of the clauses in expectation.",
      check: (p, r) => {
        let tot = 0;
        for (let t = 0; t < 2000; t++) for (let c = 0; c < p.m; c++) tot += r() < 0.5 || r() < 0.5 || r() < 0.5 ? 1 : 0;
        return { value: tot / 2000 };
      },
      followups: [
        {
          id: "random3sat-exists",
          title: "Does a good assignment exist?",
          teaser: "From an average to a guarantee.",
          level: 1,
          prompt: (p) => T`What can you conclude about the best assignment for this formula?`,
          answer: {
            type: "choice",
            options: (p) => [T`Some assignment satisfies at least $${(7 * p.m) / 8}$ clauses`, T`Every assignment satisfies at least $${(7 * p.m) / 8}$ clauses`, T`The formula is satisfiable`, "Nothing, an average says nothing about the best case"],
            correct: () => 0,
            why: [null, "Some assignments can do much worse. The bound is only on the average.", "The formula might be unsatisfiable. For example, the 8 clauses with every sign pattern on the same 3 variables can't all hold.", "A random variable can't always be below its mean."],
          },
          hints: [T`Can a random variable be below its expectation with probability $1$?`],
          solution: (p) => T`Some assignment satisfies at least $${(7 * p.m) / 8}$ clauses, since a random variable is at least its mean with positive probability. This is the probabilistic method. Every $3$CNF with exactly $3$ literals per clause and fewer than $8$ clauses is therefore satisfiable.`,
          takeaway: "Some outcome is at least the average. That's the probabilistic method.",
        },
        {
          id: "random3sat-two",
          title: "Two literals per clause",
          teaser: "Shorter clauses, a worse baseline.",
          level: 1,
          prompt: (p) => T`If instead each of the $${p.m}$ clauses had exactly $2$ literals on distinct variables, what would the expected number of satisfied clauses be?`,
          answer: { type: "number", value: (p) => (3 * p.m) / 4, traps: [{ value: (p) => (7 * p.m) / 8, say: "With two literals, a clause fails with probability 1/4." }] },
          hints: [T`A $2$-literal clause fails with probability $\big(\tfrac12\big)^2$.`],
          solution: (p) => T`Each clause fails with probability $\tfrac14$, so the expectation is $\tfrac34 \cdot ${p.m} = ${(3 * p.m) / 4}$. With $k$ literals it is $(1 - 2^{-k})m$.`,
          takeaway: T`A $k$-literal clause is satisfied by a random assignment with probability $1 - 2^{-k}$.`,
        },
      ],
    },

    {
      id: "repeat-threshold",
      title: "Run the verifier again",
      level: 2,
      prompt: () => T`A PCP verifier accepts a true claim with probability at least $0.9$, given the right proof, and accepts a false claim with probability at most $0.5$, whatever the proof. You run it $k$ times on the same proof with independent coins, and accept if at least $70\%$ of the runs accept. Using Hoeffding's inequality for each kind of error, what is the smallest $k$ that makes both error probabilities at most $10^{-6}$?`,
      answer: {
        type: "number", int: true, approx: true, slack: 1, value: () => Math.ceil(Math.log(1e6) / 0.08),
        traps: [{ value: () => 20, say: T`That's right for "accept only if every run accepts" with soundness $\tfrac12$. But that rule would also reject a true claim with probability $1 - 0.9^{20} \approx 0.88$.` }],
      },
      hints: [
        T`Accepting only when every run accepts no longer works, because a true claim would then be rejected with probability $1 - 0.9^k$. That's why the threshold sits between $0.5$ and $0.9$.`,
        T`Either error needs the number of accepting runs to move $0.2k$ away from its mean. Hoeffding bounds that by $e^{-2(0.2k)^2/k} = e^{-0.08k}$.`,
        T`Solve $e^{-0.08k} \le 10^{-6}$, using $\ln 10^6 \approx 13.8$.`,
      ],
      solution: () => T`On a false claim the accepting runs average at most $0.5k$, and the verifier is fooled only if they reach $0.7k$. On a true claim they average at least $0.9k$, and it rejects only if they fall below $0.7k$. Both are deviations of $0.2k$, so Hoeffding bounds each error by $e^{-2(0.2)^2k} = e^{-0.08k}$. That is at most $10^{-6}$ once $k \ge 13.8/0.08 \approx 172.7$, so $k = 173$.

      With perfect completeness, "accept only if all runs accept" gives soundness $2^{-k}$ and needs only $20$ runs. Without it you need a threshold test, and the gap of $0.2$ on each side costs a factor $1/(2\cdot0.2^2) = 12.5$ in the exponent. Either way the number of queries grows by a constant factor.`,
      takeaway: T`Without perfect completeness, repetition needs a threshold test, and the error falls like $e^{-2\gamma^2k}$ for a gap $\gamma$ on each side.`,
      followups: [
        {
          id: "repeat-log",
          title: "The cost in random bits",
          teaser: "Independent runs need fresh coins.",
          level: 2,
          prompt: () => T`A verifier with perfect completeness and soundness $\tfrac12$ uses $c\log_2 n$ random bits. To push its soundness down to $\tfrac1n$, you repeat it independently about $\log_2 n$ times. How many possible random strings does the combined verifier have?`,
          answer: {
            type: "choice",
            options: () => [T`$n^{\Theta(\log n)}$, more than any polynomial`, T`$n^{O(1)}$, still a polynomial`, T`$2^{\Theta(n)}$`, T`$O(n\log n)$`],
            correct: () => 0,
            why: [null, T`That holds for a constant number of runs. Here the number of runs grows with $n$.`, T`It's large, but $\log_2^2 n$ random bits give far fewer than $2^n$ strings.`, "Each run multiplies the number of random strings, it doesn't add to it."],
          },
          hints: [T`Independent runs need fresh coins, so the random bits add up.`, T`$\log_2 n$ runs of $c\log_2 n$ bits each make $c\log_2^2 n$ bits.`],
          solution: () => T`The runs use $c\log_2^2 n$ random bits, so there are $2^{c\log_2^2 n} = n^{c\log_2 n}$ random strings. That is more than any polynomial, so the proof positions the verifier can read are no longer polynomially many and the result isn't a PCP with $O(\log n)$ randomness. A constant number of runs is fine, since $kc\log_2 n$ is still $O(\log n)$. Going further needs randomness-efficient repetition, such as running the verifier on the steps of a walk on an expander, which reuses most of the random bits from one run to the next.`,
          takeaway: "Constant repetition keeps the randomness logarithmic. Logarithmically many independent repetitions don't.",
        },
      ],
    },

    {
      id: "positions",
      title: "How long can the proof be?",
      level: 2,
      gen: (r) => r.pick([{ n: 100, c: 2 }, { n: 1000, c: 2 }, { n: 100, c: 3 }, { n: 1000, c: 3 }]),
      prompt: (p) => T`A PCP verifier for inputs of length $n = ${p.n}$ uses $${p.c}\log_2 n$ random bits and reads $3$ positions of the proof for each random string. At most how many positions of the proof can it ever read?`,
      answer: {
        type: "number", value: (p) => 3 * p.n ** p.c,
        traps: [{ value: (p) => p.n ** p.c, say: "That's the number of random strings. Each one reads three positions." }],
      },
      hints: [(p) => T`There are $2^{${p.c}\log_2 n} = n^{${p.c}}$ random strings.`],
      solution: (p) => T`There are $2^{${p.c}\log_2 n} = n^{${p.c}} = 10^{${p.c * Math.log10(p.n)}}$ random strings, each reading $3$ positions, so at most $3 \cdot 10^{${p.c * Math.log10(p.n)}}$ positions matter. The rest of the proof is never read and can be dropped, so the proof only needs length $3n^{${p.c}}$, a polynomial.`,
      takeaway: T`$O(\log n)$ random bits means only polynomially many proof positions are ever read.`,
    },

    {
      id: "gap",
      title: "What the gap rules out",
      level: 2,
      prompt: () => T`It is $\cls{NP}$-hard to tell satisfiable $3$CNFs from those where every assignment satisfies at most $99\%$ of the clauses. What does that imply?`,
      answer: {
        type: "choice",
        options: () => [T`No polynomial-time algorithm always finds an assignment satisfying $99.5\%$ of the optimum, unless $\cls{P} = \cls{NP}$`, T`No polynomial-time algorithm satisfies $\tfrac78$ of the clauses`, T`Every $3$CNF has an assignment satisfying $99\%$ of its clauses`, T`MAX-3SAT can't be solved exactly in polynomial time, but approximations are easy`],
        correct: () => 0,
        why: [null, "The random assignment does that in expectation, and conditional expectations do it deterministically.", "Some formulas are much worse, and the statement doesn't say otherwise.", "It also rules out good approximations, not only exact solutions."],
      },
      hints: [T`Run a $99.5\%$-approximation on a satisfiable formula and on a far-from-satisfiable one. What does it output in each case?`],
      solution: () => T`On a satisfiable formula, a $99.5\%$-approximation satisfies at least $99.5\%$ of the clauses. On a formula where every assignment satisfies at most $99\%$, it can't exceed $99\%$. So comparing its output with $99.5\%$ tells the two cases apart, which is $\cls{NP}$-hard. The gap in the hard problem becomes the ratio that can't be achieved.`,
      takeaway: T`A hard gap between $1$ and $1 - \eps$ rules out approximation ratios above $1 - \eps$.`,
    },

    {
      id: "maxcut",
      title: "Cutting half the edges",
      level: 1,
      gen: (r) => ({ m: r.pick([30, 60, 90, 120]) }),
      prompt: (p) => T`Put each vertex of a graph with $${p.m}$ edges on a random side of a cut, by a fair coin flip. What is the expected number of edges that cross the cut?`,
      answer: { type: "number", value: (p) => p.m / 2, traps: [{ value: (p) => p.m / 4, say: "An edge crosses when its endpoints land on different sides, which happens with probability 1/2." }] },
      hints: [T`An edge crosses exactly when its two endpoints get different coin flips.`],
      solution: (p) => T`Each edge crosses with probability $\tfrac12$, so the expectation is $\tfrac12 \cdot ${p.m} = ${p.m / 2}$. Since the best cut has at most $${p.m}$ edges, this is a $\tfrac12$-approximation. Goemans and Williamson improved it to about $0.878$ with semidefinite programming, and under the Unique Games Conjecture that is optimal.`,
      takeaway: "A random cut gets half the edges. Semidefinite programming gets 0.878.",
      check: (p, r) => {
        let tot = 0;
        for (let t = 0; t < 4000; t++) for (let e = 0; e < p.m; e++) tot += (r() < 0.5) !== (r() < 0.5) ? 1 : 0;
        return { value: tot / 4000 };
      },
      followups: [
        {
          id: "maxcut-triangle",
          title: "The best cut of a triangle",
          teaser: "Sometimes you can't cut everything.",
          level: 1,
          prompt: () => T`What fraction of a triangle's $3$ edges does its best cut contain?`,
          answer: { type: "number", value: () => 2 / 3, traps: [{ value: () => 1, say: "Two of the three vertices are always on the same side." }] },
          hints: [T`With two sides and three vertices, two vertices share a side.`],
          solution: () => T`Two of the three vertices share a side, so at least one edge is uncut, and putting one vertex alone cuts the other two. The best cut is $\tfrac23$ of the edges. Odd cycles are what keep the maximum cut below all of the edges.`,
          takeaway: "Only bipartite graphs can have every edge cut.",
        },
      ],
    },
    {
      id: "dinur-size",
      title: "Amplifying the gap",
      level: 2,
      prompt: () => T`Dinur's proof of the PCP theorem starts from a constraint graph with $m$ constraints, where an unsatisfiable instance violates at least a $\frac1m$ fraction of them. Each round of gap amplification doubles the violated fraction, as long as it is below a fixed constant, and multiplies the number of constraints by $8$. After the $\log_2 m$ rounds it takes to reach a constant fraction, the instance has about $m^d$ constraints. What is $d$?`,
      answer: {
        type: "number", value: () => 4,
        traps: [{ value: () => 3, say: T`That's the growth factor $8^{\log_2 m}$ alone. The instance started with $m$ constraints.` }],
      },
      hints: [T`After $\log_2 m$ rounds the size is $8^{\log_2 m}\cdot m$.`, T`$8^{\log_2 m} = (2^{\log_2 m})^3$.`],
      solution: () => T`The size is $8^{\log_2 m}\cdot m = m^{\log_2 8}\cdot m = m^4$, so $d = 4$. Any constant factor $C$ per round gives $m^{1 + \log_2 C}$, a polynomial, because there are only logarithmically many rounds. A factor that grew with $m$, or a number of rounds that grew faster than $\log m$, would break this. That is the PCP theorem in combinatorial form. Satisfiable instances stay satisfiable, and unsatisfiable ones end up violating a constant fraction of constraints.`,
      takeaway: T`Constant-factor gap amplification for $O(\log m)$ rounds costs only a polynomial blowup.`,
    },
    {
      id: "pcpgap",
      title: "From a PCP to a gap for MAX-3SAT",
      level: 2,
      gen: (r) => r.pick([{ s: 0.5, st: T`\tfrac12` }, { s: 0.25, st: T`\tfrac14` }]),
      prompt: (p) => T`A PCP verifier for an $\cls{NP}$ language uses $r$ random bits, and for each random string it reads $3$ bits of the proof and accepts or rejects by some fixed rule. A false claim is accepted with probability at most $${p.st}$, whatever the proof. Write each random string's rule as a $3$CNF formula on the proof bits, with at most $8$ clauses. If the claim is false, every assignment to the proof bits must violate at least what fraction of all the clauses?`,
      answer: {
        type: "number",
        value: (p) => (1 - p.s) / 8,
        traps: [{ value: (p) => 1 - p.s, say: "A rejecting test might violate only one of its 8 clauses." }],
      },
      hints: [
        (p) => T`Whatever the proof, at least a $1 - ${p.st}$ fraction of the $2^r$ tests reject.`,
        T`A rejecting test's formula has at least one violated clause, out of at most $8$. A rule on $3$ bits needs at most $8$ clauses, one for each rejected setting of the bits.`,
      ],
      solution: (p) => T`At least $(1 - ${p.st})\,2^r$ tests reject, each violating at least one of at most $8\cdot2^r$ clauses, so at least a $\frac{1 - ${p.st}}{8} = ${(1 - p.s) / 8}$ fraction is violated. When the claim is true, the right proof satisfies everything. So it's NP-hard to tell satisfiable 3CNFs from ones where every assignment violates a constant fraction of clauses, which is the PCP theorem's hardness of approximation. Håstad sharpened the gap to $\tfrac78 + \eps$, matching a random assignment.`,
      takeaway: "Each PCP test becomes a few clauses, so constant soundness gives a constant MAX-3SAT gap.",
    },

    {
      id: "c5gap",
      title: "The SDP on a pentagon",
      level: 3,
      prompt: () => T`On the $5$-cycle the largest cut has $4$ of the $5$ edges. The Goemans–Williamson relaxation replaces each vertex by a unit vector and maximizes $\sum_{uv}\frac{1 - \langle v_u, v_v\rangle}{2}$ over the edges. What is the ratio of the largest cut to the relaxation's optimum?`,
      answer: {
        type: "number", tol: 0.002,
        value: () => 4 / ((5 * (1 - Math.cos((4 * Math.PI) / 5))) / 2),
        traps: [{ value: () => 0.878, say: "That's the worst case over all graphs. Compute this graph's relaxation." }, { value: () => 0.8, say: "The relaxation's optimum is not 5. Antipodal vectors on an odd cycle can't all alternate." }],
      },
      hints: [
        T`By symmetry the best vectors can be taken in a plane, with each edge spanning the same angle $\theta$. Going around the cycle returns to the start, so $5\theta$ is a multiple of $360°$.`,
        T`The best choice is $\theta = 144°$, a pentagram, giving each edge $\frac{1 - \cos144°}{2} \approx 0.905$.`,
      ],
      solution: () => T`The relaxation's optimum is $\frac{5}{2}(1 - \cos144°) = \frac52(1 + 0.809) \approx 4.52$, so the ratio is $\frac{4}{4.52} \approx 0.884$. That is close to $\alpha_{\mathrm{GW}} \approx 0.878$, and Feige and Schechtman found graphs whose ratio approaches it. Khot, Kindler, Mossel and O'Donnell showed that, assuming the unique games conjecture, beating $0.878$ for MAX-CUT is NP-hard.`,
      takeaway: "The 5-cycle's integrality gap is about 0.884, nearly the Goemans–Williamson constant.",
      check: () => { let best = 0; for (let k = 0; k < 5; k++) { const th = (2 * Math.PI * k) / 5; best = Math.max(best, (5 * (1 - Math.cos(th))) / 2); } return { value: 4 / best, tol: 1e-9 }; },
    },
  ],
};
