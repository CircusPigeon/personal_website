import { stats, controls, div } from "../widgets.js?v=e86075434947";

const T = String.raw;

// Events on two dice (a, b), each 1..6.
const EVENTS = {
  firstEven: { label: "first die is even", f: (a) => a % 2 === 0 },
  first6: { label: "first die is 6", f: (a) => a === 6 },
  secondLow: { label: "second die is at most 2", f: (a, b) => b <= 2 },
  sum7: { label: "sum is 7", f: (a, b) => a + b === 7 },
  sum8: { label: "sum is 8", f: (a, b) => a + b === 8 },
  sumHigh: { label: "sum is at least 10", f: (a, b) => a + b >= 10 },
  doubles: { label: "doubles", f: (a, b) => a === b },
  max5: { label: "larger die is at least 5", f: (a, b) => Math.max(a, b) >= 5 },
};
const PAIRS = { 7: 6, 8: 5, 9: 4, 10: 3 };

export default {
  id: "independence",
  name: "Independence & conditioning",
  short: "Independence",
  area: "prob",
  blurb: "When events and random variables are independent, how conditioning changes probabilities, and the tower rule for expectations.",
  seeAlso: ["linearity", "moments", "bayes"],
  learn: {
    intro: T`Two events are **independent** when learning that one happened doesn't change the chance of the other, $\Pr[A \mid B] = \Pr[A]$. The cleaner way to write it, which also works when $\Pr[B] = 0$, is
    $$\Pr[A \cap B] = \Pr[A]\,\Pr[B].$$
    For example, two flips of a fair coin are independent, since both come up heads with probability $\frac14 = \frac12\cdot\frac12$. Random variables $X$ and $Y$ are independent when every event about $X$ is independent of every event about $Y$, so $\Pr[X = x, Y = y] = \Pr[X = x]\Pr[Y = y]$ for all values.

    Independence is what lets you multiply. Probabilities of joint events multiply, $\E[XY] = \E[X]\,\E[Y]$, and variances of sums add. It is also easy to get wrong. Disjoint events are almost never independent, events can be independent in pairs without being independent as a group, and independence can appear or disappear when you condition on something else.

    **Conditioning** is the other half of the story. $\Pr[A \mid B] = \Pr[A \cap B]/\Pr[B]$ restricts attention to the outcomes where $B$ happened. For example, given that a fair die shows an even number, it shows $6$ with probability $\frac{1/6}{1/2} = \frac13$. Breaking a problem into cases and averaging, the law of total probability and its cousin the **tower rule** $\E[X] = \E\big[\E[X \mid Y]\big]$, is one of the most useful moves in probability. Here $\E[X \mid Y]$ is the average of $X$ once the value of $Y$ is known, and the section on conditioning below works an example.`,
    facts: [
      { name: "Independence", tex: T`$$\Pr[A \cap B] = \Pr[A]\Pr[B], \qquad \Pr[X = x,\, Y = y] = \Pr[X = x]\Pr[Y = y]\ \ \forall x, y$$`, when: T`Functions of independent variables are independent, so $f(X)$ and $g(Y)$ are too.` },
      { name: "Mutual independence", tex: T`$$\Pr\Big[\bigcap_{i \in S}A_i\Big] = \prod_{i\in S}\Pr[A_i] \quad \text{for every } S \subseteq [n]$$`, when: T`Here $[n] = \{1, \dots, n\}$. Checking only pairs is not enough. With $n$ events there are $2^n - n - 1$ conditions, one per subset of size at least $2$.` },
      { name: "Total probability and Bayes", tex: T`$$\Pr[A] = \sum_i \Pr[A \mid B_i]\Pr[B_i], \qquad \Pr[B \mid A] = \frac{\Pr[A \mid B]\Pr[B]}{\Pr[A]}$$`, when: T`For events $B_i$ that split the outcomes into cases. Note $\Pr[A \mid B]$ and $\Pr[B \mid A]$ are usually different.` },
      { name: "Tower rule and total variance", tex: T`$$\E[X] = \E\big[\E[X \mid Y]\big], \qquad \Var[X] = \E\big[\Var[X \mid Y]\big] + \Var\big[\E[X \mid Y]\big]$$`, when: "Average within each case, then average over the cases. The variance splits into the noise within cases plus the spread between them." },
      { name: "Products of independent variables", tex: T`$$X, Y \text{ independent} \implies \E[XY] = \E[X]\,\E[Y], \quad \Var[X + Y] = \Var[X] + \Var[Y]$$`, when: T`The converse fails. $\E[XY] = \E[X]\E[Y]$ only says $X$ and $Y$ are uncorrelated.` },
    ],
    sections: [
      {
        title: "Worked example, two dice",
        body: T`Roll two fair dice, so each of the $36$ ordered pairs has probability $\tfrac1{36}$.
        <ul>
          <li><b>First die is $6$ and sum is $7$.</b> Only $(6, 1)$ is in both, so $\Pr[A \cap B] = \tfrac1{36}$. And $\Pr[A]\Pr[B] = \tfrac16\cdot\tfrac6{36} = \tfrac1{36}$. They are independent, because every value of the first die leaves exactly one way to make $7$.</li>
          <li><b>First die is $6$ and sum is $8$.</b> Again only $(6, 2)$, so $\Pr[A \cap B] = \tfrac1{36}$, but $\Pr[A]\Pr[B] = \tfrac16\cdot\tfrac5{36} = \tfrac5{216}$. Not independent. A first die of $6$ makes a sum of $8$ more likely, since a first die of $1$ rules it out.</li>
          <li><b>Conditioning.</b> Given that the sum is $8$, the five pairs $(2,6), (3,5), (4,4), (5,3), (6,2)$ are equally likely, so $\Pr[\text{first is } 6 \mid \text{sum is } 8] = \tfrac15$, more than $\tfrac16$.</li>
        </ul>
        Whether two events are independent is a fact about the numbers, not about whether they "seem related". The playground below lets you test pairs of dice events.`,
      },
      {
        title: T`What conditioning does`,
        body: T`Conditioning on an event $B$ means restricting attention to the outcomes in $B$ and rescaling so that the probabilities add up to $1$. That's all $\Pr[A \mid B] = \frac{\Pr[A \cap B]}{\Pr[B]}$ says. Independence means this restriction changes nothing, $\Pr[A \mid B] = \Pr[A]$, so learning $B$ tells you nothing about $A$.

        The same idea applies to expectations. $\E[X \mid Y]$ is a random variable, a function of $Y$, that gives your best guess of $X$ once you know $Y$. The tower rule says that averaging those guesses gives back the mean, $\E[X] = \E\big[\E[X \mid Y]\big]$.

        This is often the fastest way to compute an expectation. Roll a die to get $N$, flip $N$ fair coins, and let $X$ be the number of heads. Given $N$ we have $\E[X \mid N] = \frac N2$, so $\E[X] = \E\big[\frac N2\big] = 1.75$, and you never needed the distribution of $X$.

        Conditioning can also create or destroy independence. Two independent coins become dependent once you condition on their sum, and two dependent variables can become independent given a third. So independence always depends on what you've conditioned on.`,
      },
      {
        title: "Pairwise but not mutual",
        body: T`Flip two fair coins. Let $A$ be "the first is heads", $B$ "the second is heads" and $C$ "the two coins match". Each has probability $\tfrac12$, and each pair is independent. For example $A \cap C$ means both are heads, with probability $\tfrac14 = \tfrac12\cdot\tfrac12$. But any two of them determine the third, so
        $$\Pr[A \cap B \cap C] = \tfrac14 \ne \tfrac18 = \Pr[A]\Pr[B]\Pr[C].$$
        This is exactly how pairwise independent hash functions and small sample spaces work. They get pairwise independence cheaply, which is enough for variance arguments, but not for anything that looks at three things at once.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Disjoint is not independent.</b> If $A$ and $B$ can't both happen and each has positive probability, then learning $B$ tells you $A$ didn't happen. That's strong dependence.</li>
          <li><b>$\Pr[A \mid B]$ is not $\Pr[B \mid A]$.</b> The chance a positive test means disease is not the chance a diseased person tests positive.</li>
          <li><b>Condition on what you actually learned.</b> "At least one child is a boy" and "the older child is a boy" give different answers, because they rule out different cases.</li>
          <li><b>Uncorrelated is weaker than independent.</b> $\E[XY] = \E[X]\E[Y]$ can hold for strongly dependent variables, like $X$ uniform on $\{-1, 0, 1\}$ and $Y = X^2$.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Are these dice events independent?",
      caption: T`Each square is one of the $36$ outcomes of two dice, labelled with the sum. Blue squares are in $A$, orange squares are in $B$, and purple squares are in both. The events are independent exactly when the overlap has the size you'd get by chance, $|A \cap B| = |A|\cdot|B|/36$.`,
      mount(el) {
        let ka = "first6", kb = "sum7";
        const opts = Object.entries(EVENTS).map(([k, v]) => [k, v.label]);
        controls(el, [
          { id: "a", type: "select", label: "A", options: opts, value: ka },
          { id: "b", type: "select", label: "B", options: opts, value: kb },
        ], (v) => { ka = v.a; kb = v.b; draw(); });
        const grid = div(el, "");
        grid.style.cssText = "display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;max-width:340px;margin:8px auto;font-size:0.8rem;text-align:center";
        const st = stats(el, [{ id: "pa", label: "Pr[A]" }, { id: "pb", label: "Pr[B]" }, { id: "pab", label: "Pr[A and B]" }, { id: "prod", label: "Pr[A] × Pr[B]" }, { id: "verdict", label: "Verdict" }]);
        function draw() {
          const A = EVENTS[ka].f, B = EVENTS[kb].f;
          let na = 0, nb = 0, nab = 0;
          let html = `<div></div>${[1, 2, 3, 4, 5, 6].map((b) => `<div style="color:var(--ink-3)">${b}</div>`).join("")}`;
          for (let a = 1; a <= 6; a++) {
            html += `<div style="color:var(--ink-3);align-self:center">${a}</div>`;
            for (let b = 1; b <= 6; b++) {
              const ia = A(a, b), ib = B(a, b);
              na += ia; nb += ib; nab += ia && ib;
              const bg = ia && ib ? "color-mix(in srgb, var(--s7) 75%, var(--card))" : ia ? "color-mix(in srgb, var(--s1) 35%, var(--card))" : ib ? "color-mix(in srgb, var(--s2) 35%, var(--card))" : "var(--card-2)";
              html += `<div style="aspect-ratio:1;border-radius:6px;display:grid;place-items:center;background:${bg};color:${ia && ib ? "#fff" : "var(--ink-2)"};border:1px solid var(--line)">${a + b}</div>`;
            }
          }
          grid.innerHTML = html;
          const diff = 36 * nab - na * nb;
          st.update({
            pa: `${na}/36 ≈ ${(na / 36).toFixed(3)}`, pb: `${nb}/36 ≈ ${(nb / 36).toFixed(3)}`, pab: `${nab}/36 ≈ ${(nab / 36).toFixed(3)}`, prod: `≈ ${(na * nb / 1296).toFixed(3)}`,
            verdict: diff === 0 ? "independent" : diff > 0 ? "B makes A more likely" : "B makes A less likely",
          });
        }
        draw();
      },
    },
    thumbs: [
      T`To test independence, compare $\Pr[A \cap B]$ with $\Pr[A]\Pr[B]$, or compare $\Pr[A \mid B]$ with $\Pr[A]$. Intuition about whether events are "related" is unreliable.`,
      T`When a problem has a random number of random things, condition on the number first, then average. That's the tower rule.`,
      T`Pairwise independence is enough for expectations of pairs and for variances of sums. Anything involving three or more variables at once needs more.`,
      T`When you condition, write down the set of outcomes that are still possible and check that they are equally likely before counting.`,
    ],
    uses: [
      T`<b>Randomized algorithms.</b> Analyses multiply probabilities of independent runs, as in amplification by repetition, and use the tower rule to handle random choices made along the way.`,
      T`<b>Hashing and derandomization.</b> Pairwise and $k$-wise independent families replace full independence when only a few variables interact.`,
      T`<b>Graphical models and causality.</b> Conditional independence structures are the basis of Bayesian networks.`,
      T`<b>Bayesian reasoning.</b> Updating beliefs from evidence is conditioning, and base rates matter through the law of total probability.`,
    ],
    refs: [
      { title: "Introduction to Probability", by: "Joseph Blitzstein and Jessica Hwang", year: 2019, url: "http://probabilitybook.net", note: T`Chapter 2 covers conditional probability and independence, and chapter 9 covers conditional expectation and the tower rule, both with many examples.` },
      { title: "Probability and Computing", by: "Michael Mitzenmacher and Eli Upfal", year: 2017, note: T`Chapter 15 shows how pairwise independence is built cheaply and where it's enough.` },
      { title: "Pseudorandomness", by: "Salil Vadhan", year: 2012, url: "https://people.seas.harvard.edu/~salil/pseudorandomness/", note: T`Chapter 3 uses pairwise independent hash functions to remove randomness from algorithms.` },
    ],
  },

  problems: [
    {
      id: "dicecond",
      title: "What the sum tells you",
      level: 1,
      gen: (r) => ({ s: r.pick([7, 8, 9, 10]) }),
      prompt: (p) => T`Roll two fair dice. Given that their sum is $${p.s}$, what is the probability that the first die shows $6$?`,
      answer: {
        type: "number", value: (p) => 1 / PAIRS[p.s],
        traps: [{ value: (p) => (p.s === 7 ? NaN : 1 / 6), say: "That's the chance with no information. Knowing the sum changes it." }],
      },
      hints: [(p) => T`List the ordered pairs that add up to $${p.s}$. They are equally likely.`, (p) => T`There are $${PAIRS[p.s]}$ of them.`],
      solution: (p) => T`The pairs with sum $${p.s}$ are ${Array.from({ length: 6 }, (_, i) => i + 1).filter((a) => p.s - a >= 1 && p.s - a <= 6).map((a) => `$(${a}, ${p.s - a})$`).join(", ")}, all equally likely. Exactly one starts with $6$, so the answer is $\tfrac1{${PAIRS[p.s]}}$.${p.s === 7 ? " That equals the unconditional $\\tfrac16$, so these two events are independent." : " That's more than $\\tfrac16$, because a large sum makes a large first die more likely."}`,
      takeaway: "Conditioning on an event restricts you to its outcomes. Count within them.",
      followups: [
        {
          id: "dicecond-indep",
          title: "When does the sum not matter?",
          teaser: "Find the sum that tells you nothing.",
          level: 1,
          prompt: () => T`For which sums $s$ is "the first die shows $6$" independent of "the sum is $s$"?`,
          answer: {
            type: "choice",
            options: () => [T`Only $s = 7$`, "Every sum", "No sum", T`Only $s = 12$`],
            correct: () => 0,
            why: [null, T`For $s = 8$ the conditional chance is $\tfrac15$, not $\tfrac16$.`, T`For $s = 7$ it works. Each first die leaves exactly one way to finish.`, T`Given a sum of $12$, the first die is certainly $6$.`],
          },
          hints: [T`You need $\Pr[\text{first is } 6 \mid \text{sum is } s] = \tfrac16$. How many pairs give each sum?`],
          solution: () => T`Only $s = 7$. That is the one sum every first die can reach, with exactly one second die each, so learning the sum is $7$ says nothing about the first die. For every other sum some first dice are impossible, which shifts the odds.`,
          takeaway: "Independence is a numerical coincidence to check, not a feeling about whether events are related.",
        },
      ],
    },

    {
      id: "xor",
      title: "Independent in pairs",
      level: 1,
      prompt: () => T`Flip two fair coins. Let $A$ be "the first is heads", $B$ "the second is heads" and $C$ "the coins match". Any two of these events are independent. What is $\Pr[A \cap B \cap C]$?`,
      answer: { type: "number", value: () => 0.25, traps: [{ value: () => 0.125, say: "That's what you'd get if all three were mutually independent. Are they?" }] },
      hints: [T`If $A$ and $B$ both happen, does $C$ happen?`],
      solution: () => T`If both coins are heads they match, so $A \cap B \cap C = A \cap B$, with probability $\tfrac14$. Mutual independence would need $\tfrac12\cdot\tfrac12\cdot\tfrac12 = \tfrac18$. So the three events are pairwise independent but not mutually independent, since any two of them determine the third.`,
      takeaway: "Pairwise independence does not imply mutual independence.",
      followups: [
        {
          id: "xor-count",
          title: "How many conditions?",
          teaser: "What mutual independence really asks for.",
          level: 1,
          gen: (r, p) => ({ ...p, n: r.pick([4, 5, 10]) }),
          prompt: (p) => T`Mutual independence of $n$ events requires $\Pr\big[\bigcap_{i\in S}A_i\big] = \prod_{i\in S}\Pr[A_i]$ for every subset $S$ with at least two events. How many conditions is that for $n = ${p.n}$?`,
          answer: { type: "number", int: true, value: (p) => 2 ** p.n - p.n - 1, traps: [{ value: (p) => (p.n * (p.n - 1)) / 2, say: "That counts only the pairs." }] },
          hints: [(p) => T`There are $2^{${p.n}}$ subsets in all. Remove the empty set and the $${p.n}$ single events.`],
          solution: (p) => T`$2^{${p.n}} - ${p.n} - 1 = ${2 ** p.n - p.n - 1}$. Pairwise independence checks only $\binom{${p.n}}{2} = ${(p.n * (p.n - 1)) / 2}$ of them.`,
          takeaway: T`Mutual independence of $n$ events is $2^n - n - 1$ conditions, one per subset.`,
        },
      ],
    },

    {
      id: "disjoint",
      title: "Disjoint events",
      level: 1,
      prompt: () => T`$A$ and $B$ are disjoint events with $\Pr[A] = 0.3$ and $\Pr[B] = 0.4$. Are they independent?`,
      answer: {
        type: "choice",
        options: () => [T`No, since $\Pr[A \cap B] = 0$ but $\Pr[A]\Pr[B] = 0.12$`, "Yes, disjoint events can't affect each other", T`Yes, because $0.3 + 0.4 \le 1$`, "It depends on the experiment"],
        correct: () => 0,
        why: [null, T`They affect each other completely. If $B$ happens, $A$ certainly doesn't.`, "That only says the two events fit in the sample space without overlapping.", "The numbers given already decide it."],
      },
      hints: [T`Compare $\Pr[A \cap B]$ with $\Pr[A]\Pr[B]$.`],
      solution: () => T`No. Disjoint means $\Pr[A \cap B] = 0$, while independence would need $\Pr[A]\Pr[B] = 0.12$. Learning that $B$ happened tells you $A$ didn't, which is about as dependent as events get. Disjoint events can only be independent if one of them has probability $0$.`,
      takeaway: "Disjoint events with positive probability are dependent.",
      followups: [
        {
          id: "disjoint-union",
          title: "The union of independent events",
          teaser: "Same probabilities, now independent.",
          level: 1,
          prompt: () => T`Now suppose instead that $A$ and $B$ are independent, still with $\Pr[A] = 0.3$ and $\Pr[B] = 0.4$. What is $\Pr[A \cup B]$?`,
          answer: { type: "number", value: () => 0.58, traps: [{ value: () => 0.7, say: "That's the disjoint case. Subtract the overlap." }] },
          hints: [T`$\Pr[A \cup B] = \Pr[A] + \Pr[B] - \Pr[A \cap B]$.`, T`Or use the complement, $1 - \Pr[\text{neither}] = 1 - 0.7 \cdot 0.6$.`],
          solution: () => T`$\Pr[A \cup B] = 0.3 + 0.4 - 0.3\cdot 0.4 = 0.58$, or equivalently $1 - 0.7\cdot0.6 = 0.58$. The complement trick is the faster one for many events, $\Pr[\text{at least one}] = 1 - \prod_i(1 - p_i)$.`,
          takeaway: T`For independent events, $\Pr[\text{at least one}] = 1 - \prod_i(1 - p_i)$.`,
        },
      ],
    },

    {
      id: "boys",
      title: "Two children",
      level: 2,
      prompt: () => T`A family has two children, each a boy or a girl with probability $\tfrac12$, independently. You learn that at least one of them is a boy. What is the probability that both are boys?`,
      answer: { type: "number", value: () => 1 / 3, traps: [{ value: () => 0.5, say: "That treats the information as being about one particular child. Which cases does 'at least one boy' rule out?" }] },
      hints: [T`List the four equally likely cases BB, BG, GB, GG by older and younger child.`, T`"At least one boy" removes only GG.`],
      solution: () => T`The cases BB, BG, GB, GG are equally likely. Knowing at least one is a boy rules out GG and leaves three equally likely cases, one of which is BB. So the answer is $\tfrac13$.`,
      takeaway: "Write down which outcomes the information rules out, then count what's left.",
      followups: [
        {
          id: "boys-older",
          title: "A different piece of information",
          teaser: "Learn about a specific child.",
          level: 1,
          prompt: () => T`Instead you learn that the older child is a boy. Now what is the probability that both are boys?`,
          answer: { type: "number", value: () => 0.5, traps: [{ value: () => 1 / 3, say: "This information rules out more cases than before." }] },
          hints: [T`Which of BB, BG, GB, GG are consistent with an older boy?`],
          solution: () => T`Only BB and BG remain, equally likely, so the answer is $\tfrac12$. The younger child is independent of the older one. "At least one boy" is weaker information, since it doesn't say which child, so it leaves more cases open.`,
          takeaway: "The same-sounding facts can condition on different events.",
        },
      ],
    },

    {
      id: "tower",
      title: "A random number of coin flips",
      level: 2,
      gen: (r) => ({ d: r.pick([4, 6, 10]) }),
      prompt: (p) => T`Roll a fair $${p.d}$-sided die to get a number $N$ between $1$ and $${p.d}$, then flip $N$ fair coins. What is the expected number of heads?`,
      answer: { type: "number", value: (p) => (p.d + 1) / 4, traps: [{ value: (p) => p.d / 4, say: T`Check $\E[N]$. The die starts at $1$, not $0$.` }] },
      hints: [T`Condition on $N$. Given $N = n$, the expected number of heads is $n/2$.`, (p) => T`Then average over $N$, using $\E[N] = ${(p.d + 1) / 2}$.`],
      solution: (p) => T`By the tower rule, $\E[H] = \E\big[\E[H \mid N]\big] = \E[N/2] = \tfrac12\cdot${(p.d + 1) / 2} = ${(p.d + 1) / 4}$. Condition on the random count first, then average over it.`,
      check: (p, r) => {
        let s = 0;
        for (let t = 0; t < 40000; t++) { const n = 1 + Math.floor(r() * p.d); for (let i = 0; i < n; i++) s += r() < 0.5 ? 1 : 0; }
        return { value: s / 40000 };
      },
      takeaway: T`$\E[X] = \E\big[\E[X \mid Y]\big]$. Condition on whatever makes the problem easy.`,
      followups: [
        {
          id: "tower-var",
          title: "And the variance",
          teaser: "The law of total variance.",
          level: 2,
          prompt: () => T`Use $\Var[H] = \E\big[\Var[H \mid N]\big] + \Var\big[\E[H \mid N]\big]$. What is $\Var[H]$?`,
          answer: { type: "number", approx: true, value: (p) => (p.d + 1) / 8 + (p.d * p.d - 1) / 48 },
          hints: [T`Given $N$, the heads are binomial, so $\Var[H \mid N] = N/4$ and $\E[H \mid N] = N/2$.`, (p) => T`$\E[N/4] = ${(p.d + 1) / 8}$ and $\Var[N/2] = \tfrac14\Var[N] = \tfrac14\cdot\tfrac{${p.d}^2 - 1}{12}$.`],
          solution: (p) => T`The first term is $\E[N]/4 = ${(p.d + 1) / 8}$, the coin noise within each case. The second is $\Var[N]/4 = \frac{${p.d * p.d - 1}}{48} \approx ${((p.d * p.d - 1) / 48).toFixed(3)}$, the spread caused by the random count. In total $\Var[H] \approx ${((p.d + 1) / 8 + (p.d * p.d - 1) / 48).toFixed(3)}$.`,
          check: (p, r) => {
            let s = 0, s2 = 0;
            const M = 60000;
            for (let t = 0; t < M; t++) { const n = 1 + Math.floor(r() * p.d); let h = 0; for (let i = 0; i < n; i++) h += r() < 0.5 ? 1 : 0; s += h; s2 += h * h; }
            return { value: s2 / M - (s / M) ** 2, tol: 0.05 };
          },
          takeaway: "Total variance = average noise within cases + spread of the case averages.",
        },
      ],
    },

    {
      id: "products",
      title: "Multiplying expectations",
      level: 1,
      prompt: () => T`Roll two fair dice independently, $X$ and $Y$. What is $\E[XY]$?`,
      answer: { type: "number", value: () => 12.25 },
      hints: [T`For independent variables, $\E[XY] = \E[X]\,\E[Y]$.`],
      solution: () => T`$\E[XY] = \E[X]\E[Y] = 3.5 \cdot 3.5 = 12.25$. Independence is what allows splitting the expectation of a product.`,
      takeaway: T`Independent variables have $\E[XY] = \E[X]\,\E[Y]$.`,
      followups: [
        {
          id: "products-square",
          title: "A die times itself",
          teaser: "Same formula, no independence.",
          level: 1,
          prompt: () => T`What is $\E[X \cdot X] = \E[X^2]$ for one fair die?`,
          answer: { type: "number", value: () => 91 / 6, traps: [{ value: () => 12.25, say: T`$X$ is not independent of itself, so $\E[X\cdot X]$ isn't $\E[X]\cdot\E[X]$.` }] },
          hints: [T`Average the squares $1, 4, 9, 16, 25, 36$.`],
          solution: () => T`$\E[X^2] = \tfrac{1 + 4 + 9 + 16 + 25 + 36}{6} = \tfrac{91}{6} \approx 15.17$, bigger than $12.25$. The gap $\tfrac{91}6 - 3.5^2 = \tfrac{35}{12}$ is exactly $\Var[X]$. A variable is as dependent on itself as possible, and the product rule fails by the variance.`,
          takeaway: T`$\E[X^2] - \E[X]^2 = \Var[X]$, the price of a variable not being independent of itself.`,
        },
      ],
    },
    {
      id: "berkson",
      title: "Talented or lucky",
      level: 2,
      prompt: () => T`Two independent events $A$ and $B$ each have probability $\tfrac12$, say "talented" and "lucky". You only ever see people for whom $A$ or $B$ happened. Among them, what is $\Pr[A \cap B] - \Pr[A]\Pr[B]$, the covariance of the two indicators?`,
      answer: { type: "number", value: () => -1 / 9, traps: [{ value: () => 0, say: T`Independence doesn't survive conditioning on $A \cup B$.` }, { value: () => 1 / 3, say: T`That's $\Pr[A \cap B \mid A \cup B]$. Subtract the product of the conditional marginals.` }] },
      hints: [
        T`Condition on $C = A \cup B$, which has probability $\tfrac34$.`,
        T`$\Pr[A \cap B \mid C] = \frac{1/4}{3/4} = \tfrac13$, and $\Pr[A \mid C] = \Pr[B \mid C] = \frac{1/2}{3/4} = \tfrac23$.`,
      ],
      solution: () => T`$\tfrac13 - \tfrac23\cdot\tfrac23 = -\tfrac19$. Selecting on an outcome makes its independent causes negatively correlated, which is Berkson's paradox. Among successful people, the talented look less lucky, and among hospital patients, two unrelated diseases look anticorrelated.`,
      takeaway: T`Conditioning on $A \cup B$ makes independent $A$ and $B$ negatively correlated.`,
      check: (p, r) => {
        let n = 0, a = 0, b = 0, ab = 0;
        for (let i = 0; i < 400000; i++) {
          const A = r() < 0.5, B = r() < 0.5;
          if (!(A || B)) continue;
          n++; if (A) a++; if (B) b++; if (A && B) ab++;
        }
        return { value: ab / n - (a / n) * (b / n), tol: 0.06 };
      },
    },
    {
      id: "sameheads",
      title: "The same number of heads",
      level: 3,
      gen: (r) => ({ n: r.pick([10, 20]) }),
      prompt: (p) => T`Alice and Bob each flip $${p.n}$ fair coins, independently. What is the probability that they get the same number of heads?`,
      answer: {
        type: "number",
        value: (p) => { let c = 1; for (let k = 1; k <= p.n; k++) c *= (p.n + k) / (4 * k); return c; },
        traps: [{ value: (p) => 1 / (p.n + 1), say: "That would be right if the number of heads were uniform. Counts near the middle are much more likely." }],
      },
      hints: [
        (p) => T`The probability is $\sum_k\binom{${p.n}}{k}^2/4^{${p.n}}$. There's a way to avoid the sum.`,
        T`Count Alice's heads plus Bob's tails. They have the same number of heads exactly when this total is $n$, and Bob's tails are distributed just like his heads.`,
      ],
      solution: (p) => { let c = 1; for (let k = 1; k <= p.n; k++) c *= (p.n + k) / (4 * k); return T`Alice's heads plus Bob's tails is a sum of $${2 * p.n}$ fair coins, so it equals $${p.n}$ with probability $\binom{${2 * p.n}}{${p.n}}/4^{${p.n}} \approx ${c.toFixed(4)}$. The same argument proves Vandermonde's identity $\sum_k\binom nk^2 = \binom{2n}{n}$. For large $n$ the answer is about $\frac{1}{\sqrt{\pi n}}$, the height of the binomial's peak.`; },
      takeaway: "Flipping one side's coins turns 'equal counts' into a single binomial probability.",
      check: (p, r) => { let ok = 0; const m = 200000; for (let t = 0; t < m; t++) { let a = 0; for (let i = 0; i < p.n; i++) { if (r() < 0.5) a++; if (r() < 0.5) a--; } if (a === 0) ok++; } return { value: ok / m, tol: 0.03 }; },
    },
  ],
};
