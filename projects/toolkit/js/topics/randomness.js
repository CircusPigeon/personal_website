import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { controls, stats } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;

// Probability that the majority of k independent runs is wrong, when each run errs with
// probability e. k is odd, and the sum is done in logs so that tiny tails stay accurate.
function majorityError(k, e) {
  let logC = 0, best = -Infinity;
  const terms = [];
  for (let j = 0; j <= k; j++) {
    if (j > 0) logC += Math.log((k - j + 1) / j);
    if (j >= (k + 1) / 2) { const t = logC + j * Math.log(e) + (k - j) * Math.log(1 - e); terms.push(t); best = Math.max(best, t); }
  }
  return Math.exp(best) * terms.reduce((s, t) => s + Math.exp(t - best), 0);
}

export default {
  id: "randomness",
  name: "Randomized classes and the polynomial hierarchy",
  short: "BPP and PH",
  area: "beyond",
  blurb: "RP, ZPP and BPP, why the error constants don't matter, the polynomial hierarchy of alternating quantifiers, and why BPP sits at its second level.",
  seeAlso: ["npc", "spacetime", "counting", "chernoff"],
  learn: {
    intro: T`A **randomized algorithm** flips coins as it runs. Write $M(x, r)$ for its answer on input $x$ with random string $r$, where $r$ is uniform over polynomially many bits. Complexity theory sorts polynomial-time randomized algorithms by the kind of mistakes they make.
    <ul>
      <li>$\cls{RP}$, randomized polynomial time, has one-sided error. If $x \in L$ the algorithm accepts with probability at least $\frac12$, and if $x \notin L$ it never accepts.</li>
      <li>$\cls{coRP}$ is the mirror image, which can only err on inputs in $L$.</li>
      <li>$\cls{ZPP}$, zero-error probabilistic polynomial time, never errs but runs in expected polynomial time. It equals $\cls{RP} \cap \cls{coRP}$.</li>
      <li>$\cls{BPP}$, bounded-error probabilistic polynomial time, errs with probability at most $\frac13$ on every input, on either side.</li>
    </ul>

    For example, deciding whether a polynomial given as a formula is identically zero is in $\cls{coRP}$. Evaluate it at a random point of a large field. A zero polynomial always gives $0$, and a nonzero one of degree $d$ gives $0$ with probability at most $\frac d{|S|}$ when the point is drawn from a set $S$, by Schwartz–Zippel. The constants $\frac12$ and $\frac13$ don't matter, because repeating the algorithm drives the error down exponentially. Most researchers believe $\cls{BPP} = \cls{P}$, which would follow from strong enough circuit lower bounds (Impagliazzo and Wigderson).

    The **polynomial hierarchy** extends $\cls{NP}$ with alternating quantifiers. A language is in $\Sigma_2^{\cls P}$ if $x \in L \iff \exists y\,\forall z\; R(x, y, z)$, with $y$ and $z$ of polynomial length and $R$ checkable in polynomial time. $\Pi_2^{\cls P}$ swaps the two quantifiers, and each further level adds one more alternation. For example, asking whether a circuit has an equivalent circuit with at most $s$ gates is in $\Sigma_2^{\cls P}$. It asks for a small circuit such that every input gives the same output. The union of all the levels, $\cls{PH}$, is believed to be infinite, and randomness sits low in it, since $\cls{BPP} \subseteq \Sigma_2^{\cls P} \cap \Pi_2^{\cls P}$.`,
    facts: [
      { name: "The randomized classes", tex: T`$$\begin{gathered} \cls{P} \subseteq \cls{ZPP} = \cls{RP} \cap \cls{coRP} \\ \cls{RP} \subseteq \cls{NP} \cap \cls{BPP} \end{gathered}$$`, when: T`$\cls{RP}$ is in $\cls{NP}$ because an accepting random string is a certificate. A $\cls{ZPP}$ algorithm runs the one-sided algorithms for $L$ and its complement until one of them gives a certain answer, about two rounds on average.` },
      { name: "Amplification", tex: T`$$\begin{gathered} \cls{RP}: \ \text{error} \le 2^{-k} \\ \cls{BPP}: \ \Pr[\text{majority errs}] \le e^{-k/18} \end{gathered}$$`, when: T`After $k$ independent runs. For $\cls{RP}$, accept if any run accepts. For $\cls{BPP}$ with error $\frac13$, the majority is wrong only if half the runs are, which Hoeffding bounds by $e^{-2k(1/6)^2}$.` },
      { name: "The polynomial hierarchy", tex: T`$$\begin{gathered} \Sigma_k^{\cls P}: \ x \in L \iff \\ \exists y_1\,\forall y_2\,\exists y_3\cdots\, R(x, y_1, \dots, y_k) \end{gathered}$$`, when: T`With $k$ alternating quantifiers over strings of polynomial length. $\Sigma_1^{\cls P} = \cls{NP}$, $\Pi_1^{\cls P} = \cls{coNP}$, and $\Sigma_2^{\cls P} = \cls{NP}^{\cls{NP}}$, nondeterministic time with an oracle for SAT.` },
      { name: "Collapses", tex: T`$$\begin{gathered} \Sigma_k^{\cls P} = \Pi_k^{\cls P} \implies \cls{PH} = \Sigma_k^{\cls P} \\ \cls{P} = \cls{NP} \implies \cls{PH} = \cls{P} \end{gathered}$$`, when: T`If two levels meet, an extra quantifier can always be absorbed by the level below. So $\cls{NP} = \cls{coNP}$ would collapse the hierarchy to its first level.` },
      { name: "Sipser–Gács–Lautemann", tex: T`$$\cls{BPP} \subseteq \Sigma_2^{\cls P} \cap \Pi_2^{\cls P}$$`, when: T`A few shifts of the set of accepting random strings cover every string exactly when $x \in L$, and that statement has the form $\exists\,\forall$.` },
      { name: "Advice", tex: T`$$\begin{gathered} \cls{BPP} \subseteq \cls{P/poly} \\ \cls{NP} \subseteq \cls{P/poly} \implies \cls{PH} = \Sigma_2^{\cls P} \end{gathered}$$`, when: T`$\cls{P/poly}$ is the languages decided by polynomial-size circuits, one for each input length. The first is Adleman's theorem and the second Karp and Lipton's, so small circuits for SAT are unlikely.` },
    ],
    sections: [
      {
        title: "Worked example, testing an identity",
        body: T`Is $(x + y)^{10} - \sum_{i=0}^{10}\binom{10}{i}x^iy^{10-i}$ the zero polynomial? Expanding is easy here, but for a formula with many nested products it can take exponential time. Instead, pick $x$ and $y$ at random from $\F_{101}$ and evaluate.
        <ul>
          <li><b>If it's zero</b>, the evaluation is always $0$, and the test says "zero". No mistake is possible on this side.</li>
          <li><b>If it isn't</b>, it has degree at most $10$, so by Schwartz–Zippel it vanishes at a random point with probability at most $\frac{10}{101} < \frac1{10}$.</li>
          <li><b>Repeat.</b> Ten independent points all give $0$ with probability below $10^{-10}$.</li>
        </ul>

        So "is identically zero" is in $\cls{coRP}$, since it only errs by wrongly saying zero. No deterministic polynomial-time algorithm for it is known, and finding one would imply circuit lower bounds (Kabanets and Impagliazzo). That's why it's the standard example of a problem in $\cls{BPP}$ not known to be in $\cls{P}$.`,
      },
      {
        title: "Why the error constants don't matter",
        body: T`For one-sided error, run the algorithm $k$ times and accept if any run accepts. An input not in $L$ is never accepted, and an input in $L$ is rejected by every run with probability at most $2^{-k}$.

        For two-sided error, take the majority answer of $k$ runs. Each run is right with probability at least $\frac23$, so the number of wrong runs has mean at most $\frac k3$, and the majority is wrong only if that number reaches $\frac k2$. Hoeffding bounds this by $e^{-2k(1/6)^2} = e^{-k/18}$. So $O(\log\frac1\delta)$ runs bring the error below $\delta$, and any error bounded away from $\frac12$ by $\frac1{\poly(n)}$ can be amplified the same way.

        An error that's allowed to get exponentially close to $\frac12$ is a different matter. That class, $\cls{PP}$, contains $\cls{NP}$ and is far more powerful, because no polynomial number of repetitions separates the two answers.`,
      },
      {
        title: "The polynomial hierarchy",
        body: T`Each level of the hierarchy is a game of fixed length between a prover who wants $x \in L$ and a refuter who doesn't. In $\Sigma_2^{\cls P}$ the prover moves first and the refuter answers, and $x \in L$ when the prover has a move that beats every answer.

        Two examples show how natural problems land at the second level.
        <ul>
          <li><b>$\exists\forall$.</b> Is there an assignment to $x$ such that $\varphi(x, y)$ holds for every $y$? That's in $\Sigma_2^{\cls P}$, and it's complete for it.</li>
          <li><b>$\forall\exists$.</b> Is this formula the shortest one equivalent to itself? For every shorter formula there must exist an input where they differ, so it's in $\Pi_2^{\cls P}$.</li>
        </ul>
        Another way to see the levels is with oracles. $\Sigma_2^{\cls P}$ is $\cls{NP}^{\cls{NP}}$, problems solvable by an NP machine that can ask a SAT oracle, and each level adds one more oracle on top.

        The levels collapse together if any two meet. If $\Sigma_k^{\cls P} = \Pi_k^{\cls P}$, then a $\Sigma_{k+1}^{\cls P}$ statement, which is $\exists y$ followed by a $\Pi_k^{\cls P}$ statement, becomes $\exists y$ followed by a $\Sigma_k^{\cls P}$ statement, and the two existential quantifiers merge.`,
      },
      {
        title: "Why BPP is in the second level",
        body: T`Amplify a $\cls{BPP}$ algorithm so that it uses $m$ random bits and errs with probability below $\frac1{2m}$. Let $A_x \subseteq \{0,1\}^m$ be the random strings on which it accepts $x$. Shifting a set by $t$ means XORing every element with $t$, which keeps its size.
        <ul>
          <li><b>If $x \in L$</b>, $A_x$ misses less than a $\frac1{2m}$ fraction of strings. For $m$ random shifts $t_1, \dots, t_m$, a fixed string $r$ lies outside every shifted copy with probability below $(2m)^{-m}$, and a union bound over all $2^m$ strings shows that some choice of shifts covers everything.</li>
          <li><b>If $x \notin L$</b>, $A_x$ holds less than a $\frac1{2m}$ fraction, so $m$ shifted copies cover less than half of $\{0,1\}^m$.</li>
        </ul>

        So $x \in L$ exactly when there exist shifts such that every $r$ lies in some $A_x \oplus t_i$. Checking membership in $A_x$ is just running the algorithm, so this is a $\Sigma_2^{\cls P}$ statement. Since $\cls{BPP}$ is closed under complement, it's in $\Pi_2^{\cls P}$ too.`,
      },
      {
        title: "Advice and small circuits",
        body: T`A **circuit family** has one circuit for each input length, and $\cls{P/poly}$ is the languages with circuits of polynomial size. It's a different kind of power. A unary version of the halting problem is in $\cls{P/poly}$, since each length needs one bit of advice.

        **Adleman's theorem** puts $\cls{BPP}$ inside it. Amplify the error below $2^{-n}$. Then for inputs of length $n$, the expected number of inputs on which a random string fails is below $2^n\cdot2^{-n} = 1$, so some random string works for every input of that length. Hard-wire it into the circuit.

        **Karp and Lipton** showed that if $\cls{NP}$ had polynomial-size circuits, the hierarchy would collapse to its second level. So $\cls{NP} \not\subseteq \cls{BPP}$ unless the hierarchy collapses, which is the usual evidence that randomness doesn't help with NP-complete problems.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>The side of the error matters.</b> $\cls{RP}$ never accepts a no-instance. An algorithm that never rejects a yes-instance is a $\cls{coRP}$ algorithm.</li>
          <li><b>$\cls{ZPP}$ uses expected time.</b> Cut it off at a fixed time and you get one-sided error, by Markov's inequality.</li>
          <li><b>Bounded away from a half.</b> $\cls{BPP}$ needs error at most $\frac12 - \frac1{\poly(n)}$. Without that gap the class becomes $\cls{PP}$.</li>
          <li><b>A collapse isn't $\cls{P} = \cls{NP}$.</b> $\cls{PH} = \Sigma_2^{\cls P}$ would be surprising, but $\cls{P} \ne \cls{NP}$ could still hold.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Amplifying a randomized algorithm",
      caption: T`An algorithm errs with probability $\epsilon$ on each run. The chart shows, on a log scale, the chance that the majority of $k$ independent runs is wrong, computed exactly, against the Hoeffding bound $e^{-2k(1/2 - \epsilon)^2}$, and the error $\epsilon^k$ of a one-sided algorithm that takes the best of $k$ runs. As $\epsilon$ approaches $\frac12$, the number of runs needed blows up like $\frac1{(1/2 - \epsilon)^2}$.`,
      mount(el) {
        let e = 1 / 3, k = 31;
        controls(el, [
          { id: "e", type: "range", label: "error per run", min: 0.05, max: 0.45, step: 0.01, value: e, fmt: (v) => v.toFixed(2) },
          { id: "k", type: "range", label: "runs k", min: 1, max: 201, step: 2, value: k, fmt: (v) => String(v) },
        ], (v) => { e = +v.e; k = +v.k; draw(); });
        const c = chart(el, { height: 240, x: { min: 1, max: 201 }, y: { min: 1e-12, max: 1, log: true }, series: [] });
        const st = stats(el, [{ id: "m", label: "Majority wrong, exactly" }, { id: "h", label: "Hoeffding bound" }, { id: "o", label: "One-sided error" }, { id: "need", label: "Runs for error 1 in a billion" }]);
        function draw() {
          const ks = []; for (let j = 1; j <= 201; j += 4) ks.push(j);
          const clamp = (v) => Math.max(1e-12, Math.min(1, v));
          c.update({
            x: { min: 1, max: 201, label: "runs k", name: "k", int: true },
            y: { min: 1e-12, max: 1, log: true, label: "error" },
            series: [
              { label: "majority, exact", color: "var(--s1)", data: ks.map((j) => [j, clamp(majorityError(j, e))]) },
              { label: "Hoeffding", color: "var(--ink-3)", dash: "5 4", data: ks.map((j) => [j, clamp(Math.exp(-2 * j * (0.5 - e) ** 2))]) },
              { label: "one-sided", color: "var(--s2)", data: ks.map((j) => [j, clamp(e ** j)]) },
            ],
            marks: [{ type: "vline", x: k, label: `k = ${k}`, color: "var(--s3)", width: 1 }],
          });
          let need = "over 1000";
          for (let j = 1; j <= 1001; j += 2) if (majorityError(j, e) <= 1e-9) { need = String(j); break; }
          st.update({ m: fmt(majorityError(k, e), 3), h: fmt(Math.exp(-2 * k * (0.5 - e) ** 2), 3), o: fmt(e ** k, 3), need });
        }
        draw();
      },
    },
    thumbs: [
      "One-sided error halves with each run. Two-sided error falls exponentially in the number of runs once you take a majority.",
      T`To place a problem in the hierarchy, write its definition with quantifiers and count the alternations. $\exists\forall$ is $\Sigma_2^{\cls P}$ and $\forall\exists$ is $\Pi_2^{\cls P}$.`,
      "If a collapse would follow from a statement, that's evidence against the statement. Karp–Lipton is used this way.",
      T`Randomness is believed to be weak. $\cls{BPP} = \cls{P}$ follows from circuit lower bounds, while $\cls{NP} \subseteq \cls{BPP}$ would collapse the hierarchy.`,
    ],
    uses: [
      T`<b>Algorithms.</b> Polynomial identity testing gives randomized algorithms for perfect matching in parallel, for equivalence of read-once programs and for primality before the deterministic test of Agrawal, Kayal and Saxena in 2002.`,
      T`<b>Derandomization.</b> Hardness versus randomness turns circuit lower bounds into pseudorandom generators that would make $\cls{BPP} = \cls{P}$.`,
      T`<b>Cryptography.</b> Security definitions quantify over all probabilistic polynomial-time adversaries, and advice models adversaries with precomputation.`,
      T`<b>Complexity evidence.</b> Collapses of the hierarchy are the standard way to argue that something is unlikely, from circuit lower bounds to the hardness of approximate counting.`,
    ],
    refs: [
      { title: "Computational Complexity, A Modern Approach", by: "Sanjeev Arora and Boaz Barak", year: 2009, url: "https://theory.cs.princeton.edu/complexity/", note: T`Chapter 5 covers the polynomial hierarchy and chapter 7 randomized computation, including Sipser–Gács–Lautemann and Adleman's theorem.` },
      { title: "Introduction to the Theory of Computation", by: "Michael Sipser", year: 2012, note: T`The chapters on advanced topics introduce alternation, the hierarchy and probabilistic algorithms gently.` },
      { title: "Computational Complexity, A Conceptual Perspective", by: "Oded Goldreich", year: 2008, note: T`Chapter 6 treats randomized classes with care, and chapter 3 the hierarchy and non-uniform complexity.` },
    ],
  },

  problems: [
    {
      id: "rprepeat",
      title: "Repeating a one-sided algorithm",
      level: 1,
      prompt: () => T`An $\cls{RP}$ algorithm accepts each yes-instance with probability $\frac12$ and never accepts a no-instance. You run it $k$ times and accept if any run accepts. What is the smallest $k$ that makes the error at most $10^{-6}$?`,
      answer: { type: "number", int: true, value: () => 20, traps: [{ value: () => 6, say: T`Each run halves the error. You need $2^{-k} \le 10^{-6}$, not $10^{-k}$.` }] },
      hints: [T`The only error is rejecting a yes-instance, which needs all $k$ runs to reject, with probability $2^{-k}$.`],
      solution: () => T`$2^{-k} \le 10^{-6}$ needs $k \ge \log_2 10^6 \approx 19.9$, so $k = 20$. A no-instance is still never accepted, so the error stays one-sided.`,
      takeaway: T`One-sided error falls as $2^{-k}$ with $k$ runs.`,
      followups: [
        {
          id: "majority",
          title: "Two-sided error",
          teaser: "Majority vote and Hoeffding.",
          level: 2,
          prompt: () => T`A $\cls{BPP}$ algorithm errs with probability $\frac13$ on each run, in either direction, so "accept if any run accepts" no longer works. You take the majority of $k$ runs instead. Using Hoeffding's inequality, about how many runs bring the error to $10^{-6}$?`,
          answer: { type: "number", approx: true, value: () => 18 * Math.log(1e6), traps: [{ value: () => 20, say: "Majority vote can't simply multiply errors like that, because a wrong majority only needs half the runs to be wrong." }] },
          hints: [
            T`The majority is wrong only if at least $k/2$ runs err, while on average $k/3$ do. That is a deviation of $t = k/6$ above the mean.`,
            T`Hoeffding gives $\Pr[\text{sum} \ge \text{mean} + t] \le e^{-2t^2/k}$ for $k$ independent variables in $[0, 1]$. With $t = k/6$ that is $e^{-k/18}$.`,
          ],
          solution: () => T`The majority errs only if the number of wrong runs exceeds its mean $k/3$ by $k/6$, which Hoeffding bounds by $e^{-2(k/6)^2/k} = e^{-k/18}$. That is $10^{-6}$ at $k = 18\ln10^6 \approx ${N(18 * Math.log(1e6), 3)}$. The exact binomial tail first drops below $10^{-6}$ at $193$ runs, so Hoeffding overestimates a little, but the exponential decay is what matters.`,
          takeaway: T`Two-sided error needs a majority vote, and $O(\log\frac1\delta)$ runs still suffice.`,
          check: () => { let k = 1; while (majorityError(k, 1 / 3) > 1e-6) k += 2; return { value: k === 193 ? 18 * Math.log(1e6) : -1, tol: 1e-9 }; }, // the solution quotes the exact count
        },
      ],
    },

    {
      id: "zpp",
      title: "Cutting off a Las Vegas algorithm",
      level: 2,
      prompt: () => T`An algorithm for $L$ always answers correctly and runs in expected time $T$. You stop it after $3T$ steps and answer "no" if it hasn't finished. What kind of algorithm is that?`,
      answer: {
        type: "choice",
        options: () => [T`An $\cls{RP}$ algorithm, which errs only on yes-instances, with probability at most $\frac13$`, T`A $\cls{coRP}$ algorithm, which errs only on no-instances`, T`A $\cls{BPP}$ algorithm that can err on both sides`, "Still a zero-error algorithm"],
        correct: () => 0,
        why: [null, T`Answering "no" when unsure can only be wrong on yes-instances.`, "It can only err one way, since every answer it gives after finishing is correct.", "Cutting it off introduces errors whenever it hasn't finished."],
      },
      hints: [T`By Markov's inequality, how likely is a run with expected time $T$ to take more than $3T$ steps?`, T`When it's cut off, it says "no". On which inputs can that be wrong?`],
      solution: () => T`By Markov, the run is unfinished after $3T$ steps with probability at most $\frac13$. When it finishes, its answer is right. When it doesn't, it says "no", which is only wrong if $x \in L$. So yes-instances are accepted with probability at least $\frac23$ and no-instances never, which is an $\cls{RP}$ algorithm. Answering "yes" instead gives $\cls{coRP}$, and that's why $\cls{ZPP} \subseteq \cls{RP} \cap \cls{coRP}$.`,
      takeaway: T`Cutting off a zero-error algorithm by Markov's inequality gives one-sided error, which is half of $\cls{ZPP} = \cls{RP} \cap \cls{coRP}$.`,
    },

    {
      id: "placeph",
      title: "Placing a problem in the hierarchy",
      level: 2,
      prompt: () => T`Given a Boolean formula $\varphi(x, y)$, is there an assignment to $x$ such that $\varphi(x, y)$ is true for every assignment to $y$? Which class is this in, most naturally?`,
      answer: {
        type: "choice",
        options: () => [T`$\cls{NP}$`, T`$\cls{coNP}$`, T`$\Sigma_2^{\cls P}$`, T`$\Pi_2^{\cls P}$`],
        correct: () => 2,
        why: ["There's a universal quantifier inside, which an NP certificate can't check directly.", "There's an existential quantifier outside.", null, "The order matters. Here the existential quantifier comes first."],
      },
      hints: ["Write the question with quantifiers and read them from the outside in."],
      solution: () => T`It's $\exists x\,\forall y\;\varphi(x, y)$, an existential quantifier followed by a universal one, so it's in $\Sigma_2^{\cls P}$, and in fact complete for it. A certificate $x$ can't be checked in polynomial time, since checking it means solving a $\cls{coNP}$ problem.`,
      takeaway: T`$\exists\forall$ questions live in $\Sigma_2^{\cls P}$.`,
      followups: [
        {
          id: "placeph-min",
          title: "The shortest formula",
          teaser: "A natural problem one level up.",
          level: 2,
          prompt: () => T`Is the formula $\varphi$ the shortest formula equivalent to itself? Which class is this in?`,
          answer: {
            type: "choice",
            options: () => [T`$\cls{NP}$`, T`$\cls{coNP}$`, T`$\Sigma_2^{\cls P}$`, T`$\Pi_2^{\cls P}$`],
            correct: () => 3,
            why: ["A certificate would have to rule out every shorter formula.", "Each shorter formula has to be shown different, which needs an input, an existential quantifier.", "The universal quantifier comes first, over all shorter formulas."],
          },
          hints: ["For every shorter formula, what has to exist?"],
          solution: () => T`For every shorter formula $\psi$ there must exist an input on which $\psi$ and $\varphi$ differ. That's $\forall\exists$, so the problem is in $\Pi_2^{\cls P}$. Its complement, whether some shorter equivalent formula exists, is in $\Sigma_2^{\cls P}$.`,
          takeaway: T`Minimization problems for formulas and circuits sit at the second level of the hierarchy.`,
        },
      ],
    },

    {
      id: "shifts",
      title: "Covering with shifts",
      level: 3,
      prompt: () => T`In the proof that $\cls{BPP} \subseteq \Sigma_2^{\cls P}$, the random strings have $40$ bits, and on a yes-instance the set of accepting strings misses at most a $2^{-10}$ fraction of $\{0,1\}^{40}$. You choose $k$ shifts at random and want every string to land in at least one shifted copy. What is the smallest $k$ for which a union bound over all strings guarantees that some choice of $k$ shifts works?`,
      answer: { type: "number", int: true, value: () => 5, traps: [{ value: () => 4, say: T`With $k = 4$ the union bound gives exactly $2^{40}\cdot2^{-40} = 1$, which doesn't rule out failure.` }] },
      hints: [
        T`A fixed string $r$ lies in the copy shifted by $t$ exactly when $r \oplus t$ is accepting. For a random $t$, that fails with probability at most $2^{-10}$.`,
        T`So $r$ misses all $k$ independent copies with probability at most $2^{-10k}$. A union bound over the $2^{40}$ strings needs $2^{40}\cdot2^{-10k} < 1$.`,
      ],
      solution: () => T`A fixed string misses all $k$ shifted copies with probability at most $2^{-10k}$, so the expected number of uncovered strings is at most $2^{40 - 10k}$. That's below $1$ once $k = 5$, so some choice of $5$ shifts covers all of $\{0,1\}^{40}$. On a no-instance the accepting set holds at most a $2^{-10}$ fraction, and $5$ copies of it cover at most $5\cdot2^{30}$ strings, far less than $2^{40}$. So "some $5$ shifts cover everything" holds exactly on yes-instances, and it's an $\exists\forall$ statement.`,
      takeaway: T`A few random shifts of a nearly full set cover everything, and the same number of shifts of a tiny set can't, which puts $\cls{BPP}$ in $\Sigma_2^{\cls P}$.`,
      check: () => { let k = 1; while (40 - 10 * k >= 0) k++; return { value: k, tol: 1e-9 }; },
    },

    {
      id: "adleman",
      title: "One random string for every input",
      level: 2,
      prompt: () => T`A $\cls{BPP}$ algorithm with error $\frac13$ is amplified by a majority of $k$ runs, with error at most $e^{-k/18}$ on each input. For inputs of length $100$, how large must $k$ be so that a union bound shows a single random string that works for all $2^{100}$ inputs?`,
      answer: { type: "number", approx: true, value: () => 1800 * Math.log(2) },
      hints: [T`A random string fails on some input with probability at most $2^{100}e^{-k/18}$. That has to be below $1$.`],
      solution: () => T`$2^{100}e^{-k/18} < 1$ needs $k > 18\cdot100\ln2 \approx ${N(1800 * Math.log(2), 3)}$. Then some fixed string of random bits gives the right answer on every input of length $100$, and hard-wiring it gives a circuit. That's Adleman's theorem, $\cls{BPP} \subseteq \cls{P/poly}$.`,
      takeaway: T`Amplify the error below $2^{-n}$, and one random string works for every input of length $n$.`,
    },
  ],
};
