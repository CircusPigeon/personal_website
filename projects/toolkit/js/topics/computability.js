import { rng as makeRng } from "../num.js?v=6975219f7ee5";
import { controls, div } from "../widgets.js?v=6975219f7ee5";

const T = String.raw;

const CLASSES = ["decidable", "recognizable but not co-recognizable", "co-recognizable but not recognizable", "neither recognizable nor co-recognizable"];

// Languages to classify. cls indexes CLASSES; hint nudges without giving the class away.
const LANGS = [
  { tex: T`\{\langle M\rangle : M \text{ has an even number of states}\}`, cls: 0, hint: T`This only asks about the code of $M$, not about what $M$ does.`, why: T`Read the description of $M$ and count its states. A machine can do that and always halt.` },
  { tex: T`\{\langle M\rangle : M \text{ halts on the empty input within } 1000 \text{ steps}\}`, cls: 0, hint: T`How long would it take to simulate $M$ far enough to know?`, why: T`Simulate $M$ for $1000$ steps on the empty input and see whether it has halted. That always finishes.` },
  { tex: T`\mathrm{HALT} = \{\langle M, x\rangle : M \text{ halts on } x\}`, cls: 1, hint: T`Simulating $M$ on $x$ finds a finite certificate of halting if there is one. Is there a finite certificate of running forever?`, why: T`Simulation recognizes it, and diagonalization shows it is undecidable. A recognizable language that is undecidable can't also be co-recognizable, since being both would make it decidable.` },
  { tex: T`\{\langle M\rangle : M \text{ accepts at least one string}\}`, cls: 1, hint: T`Search over pairs (string, number of steps). If $M$ accepts something, the search finds it.`, why: T`Dovetailing over all strings and step counts recognizes it. It is undecidable by Rice's theorem, so it is not co-recognizable.` },
  { tex: T`E_{\mathrm{TM}} = \{\langle M\rangle : L(M) = \emptyset\}`, cls: 2, hint: T`Its complement is "$M$ accepts at least one string".`, why: T`The complement is recognizable by dovetailing, so $E_{\mathrm{TM}}$ is co-recognizable. It is undecidable by Rice's theorem, so it is not recognizable.` },
  { tex: T`\overline{\mathrm{HALT}} = \{\langle M, x\rangle : M \text{ runs forever on } x\}`, cls: 2, hint: T`This is the complement of the halting problem.`, why: T`Its complement $\mathrm{HALT}$ is recognizable, so it is co-recognizable. If it were also recognizable, $\mathrm{HALT}$ would be decidable.` },
  { tex: T`\mathrm{ALL}_{\mathrm{TM}} = \{\langle M\rangle : M \text{ accepts every string}\}`, cls: 3, hint: T`Confirming membership would take infinitely many accepting runs. Refuting it would mean knowing that $M$ never accepts some string.`, why: T`Both $\mathrm{HALT}$ and its complement reduce to it, so it is neither recognizable nor co-recognizable. It sits one level higher, in the arithmetical hierarchy.` },
  { tex: T`\{\langle M\rangle : L(M) \text{ is finite}\}`, cls: 3, hint: T`A finite certificate would have to show either that no more strings will ever be accepted, or that infinitely many are.`, why: T`Neither side has a finite certificate. This language is complete for the second level of the arithmetical hierarchy.` },
  { tex: T`\{\langle M_1, M_2\rangle : L(M_1) = L(M_2)\}`, cls: 3, hint: T`Compare $M_2$ with a machine that accepts everything, or one that accepts nothing. What problems reduce to this one?`, why: T`$\mathrm{ALL}_{\mathrm{TM}}$ reduces to it (take $M_2$ to accept everything), so it is neither recognizable nor co-recognizable.` },
];

// Messages for a wrong pick, by (actual class, chosen class).
function wrongWhy(actual, chosen) {
  if (chosen === 0) return "It isn't decidable. A reduction from the halting problem, or Rice's theorem, rules that out.";
  if (actual === 0) return "It's easier than that. A machine can answer it and always halt.";
  if (actual === 1 && chosen === 2) return "That's backwards. Membership has a finite certificate that a search finds, and non-membership doesn't.";
  if (actual === 2 && chosen === 1) return "That's backwards. Non-membership has a finite certificate, and membership doesn't.";
  if (chosen === 3) return "One side does have a finite certificate. Look for a search that succeeds on the yes-instances, or on the no-instances.";
  return "Neither side has a finite certificate here. No search can confirm membership, and none can confirm non-membership.";
}

export default {
  id: "computability",
  name: "Decidability & diagonalization",
  short: "Computability",
  area: "cplx",
  blurb: "Which problems no program can solve, how diagonalization proves it, and the map of decidable, recognizable and co-recognizable languages.",
  seeAlso: ["npc", "spacetime"],
  learn: {
    intro: T`A **language** is a set of strings, $L \subseteq \Sigma^*$, where $\Sigma^*$ is the set of all finite strings over the alphabet $\Sigma$. It is **decidable** if some Turing machine halts on every input and accepts exactly the strings in $L$. For example, the binary strings with an even number of $1$s form a decidable language. It is **recognizable** (recursively enumerable) if some machine accepts exactly the strings in $L$, possibly running forever on strings outside it. And it is **co-recognizable** if its complement is recognizable. The classes of recognizable and co-recognizable languages are written $\cls{RE}$ and $\cls{coRE}$. Write $\langle M\rangle$ for the description of a machine $M$ as a string, and $L(M)$ for the language it accepts. The halting problem, the set of pairs $\langle M, x\rangle$ where $M$ halts on $x$, is recognizable, since you can run $M$ and wait, but it isn't decidable, as the diagonal argument below shows.

    Two facts organize everything. First, $L$ is decidable exactly when it is both recognizable and co-recognizable, because you can run the two recognizers side by side and wait for one of them to accept. Second, **diagonalization** shows that natural languages, starting with the halting problem, are not decidable. From there, **reductions** spread the damage. If $A$ reduces to $B$ and $A$ is undecidable, so is $B$.

    A useful way to think about the classes is in terms of certificates. A language is recognizable when every yes-instance has a finite certificate that a search can find, such as a halting computation. It is co-recognizable when every no-instance has one. It is decidable when both kinds exist.`,
    facts: [
      { name: "Decidable means both sides", tex: T`$$L \text{ decidable} \iff L \in \cls{RE} \text{ and } \bar L \in \cls{RE}$$`, when: "Run a recognizer for $L$ and one for its complement in alternation. One of them must accept, and that answers the question." },
      { name: "The halting problem", tex: T`$$\mathrm{HALT} = \{\langle M, x\rangle : M \text{ halts on } x\} \in \cls{RE} \setminus \cls{coRE}$$`, when: "It is recognizable by simulation and undecidable by diagonalization, so its complement is not recognizable." },
      { name: "Rice's theorem", tex: T`$$P \text{ a nontrivial property of recognizable languages} \implies \{\langle M\rangle : L(M) \in P\} \text{ is undecidable}$$`, when: "Nontrivial means some recognizable languages have the property and some don't. It covers properties of the language $L(M)$ only, not of the machine's code or running time." },
      { name: "Mapping reductions", tex: T`$$A \le_m B \text{ via a computable } f \text{ with } x \in A \iff f(x) \in B$$`, when: T`If $B$ is decidable or recognizable, so is $A$. Also $A \le_m B$ implies $\bar A \le_m \bar B$.` },
      { name: "Counting", tex: T`$$\#\{\text{Turing machines}\} = \aleph_0 \;<\; 2^{\aleph_0} = \#\{\text{languages over } \{0,1\}\}$$`, when: T`Here $\aleph_0$ is the size of the natural numbers and $2^{\aleph_0}$ the size of the reals. So almost every language is undecidable, and almost every language is not even recognizable.` },
    ],
    sections: [
      {
        title: "The diagonal argument, line by line",
        body: T`Suppose some machine $H$ decides, given $\langle M\rangle$, whether $M$ halts on its own description $\langle M\rangle$. Build a machine $D$ that, on input $\langle M\rangle$, runs $H$ and does the opposite. If $H$ says "$M$ halts on $\langle M\rangle$", $D$ loops forever, and if $H$ says it doesn't, $D$ halts.

        Now run $D$ on $\langle D\rangle$. If $D$ halts, then $H$ said "halts", so $D$ loops. If $D$ loops, then $H$ said "loops", so $D$ halts. Both cases are contradictions, so $H$ cannot exist.

        The table picture makes it concrete. List the machines $M_1, M_2, \dots$ as rows and their descriptions $\langle M_1\rangle, \langle M_2\rangle, \dots$ as columns, and record whether $M_i$ halts on $\langle M_j\rangle$. $D$ is built to disagree with the diagonal entry in every row, so $D$ differs from every machine on the list. But $D$ is a machine, so it would have to be on the list. The playground below draws this table.`,
      },
      {
        title: "Worked example, classifying five languages",
        body: T`For each language, look for a finite certificate of membership and a finite certificate of non-membership.
        <ul>
          <li>$\{\langle M\rangle : M \text{ has an even}$ $\text{number of states}\}$ is <b>decidable</b>. It's a question about the code, answered by reading it.</li>
          <li>$\{\langle M\rangle : M \text{ halts on } \varepsilon$ $\text{within } 1000 \text{ steps}\}$ is <b>decidable</b>. Simulate $1000$ steps.</li>
          <li>$\mathrm{HALT}$ is <b>recognizable only</b>. A halting run is a finite certificate of membership, and there is no finite certificate of running forever.</li>
          <li>$E_{\mathrm{TM}} = \{\langle M\rangle : L(M) = \emptyset\}$ is <b>co-recognizable only</b>. An accepted string, with its accepting run, certifies non-membership, and a search over strings and step counts finds one if it exists.</li>
          <li>$\mathrm{ALL}_{\mathrm{TM}} = \{\langle M\rangle : L(M) = \Sigma^*\}$ is <b>neither</b>. Membership needs infinitely many accepting runs, and non-membership needs a proof that some run never accepts.</li>
        </ul>
        To prove undecidability rigorously, reduce from $\mathrm{HALT}$ or apply Rice's theorem. To prove "not recognizable", reduce from the complement of $\mathrm{HALT}$.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Rice's theorem needs a property of the language.</b> "$M$ has $10$ states" and "$M$ runs for $5$ steps on $\varepsilon$" are about the machine, and both are decidable.</li>
          <li><b>The direction of a reduction.</b> To show $B$ is hard, reduce a known hard problem $A$ <i>to</i> $B$. Reducing $B$ to $A$ shows nothing about $B$'s hardness.</li>
          <li><b>Searching over inputs needs dovetailing.</b> To recognize "$M$ accepts some string", you can't run $M$ on the first string forever. Interleave step counts and strings.</li>
          <li><b>Recognizable is not decidable.</b> A recognizer may never answer on a no-instance, and you can't tell "not yet" from "never".</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Diagonalize",
      caption: T`Row $M_i$, column $\langle M_j\rangle$ records whether machine $M_i$ halts on the description of $M_j$ (here filled in at random). On a narrow screen, ✓ means halts, ∞ means loops and column $\langle j\rangle$ stands for $\langle M_j\rangle$. The machine $D$ in the last row flips every diagonal entry, so it disagrees with each $M_i$ on input $\langle M_i\rangle$, marked in orange. However the table is filled in, $D$ is not any of its rows.`,
      mount(el) {
        const r = makeRng();
        let n = 7, tab;
        const fresh = () => { tab = Array.from({ length: n }, () => Array.from({ length: n }, () => r() < 0.5)); };
        fresh();
        controls(el, [
          { id: "n", type: "range", label: "machines", min: 4, max: 10, value: n },
          { id: "go", type: "button", label: "New table", primary: true, onClick: () => { fresh(); draw(); } },
        ], (v) => { n = v.n; fresh(); draw(); });
        const box = div(el, "table-wrap");
        // on a phone the words don't fit, so use ✓ for halts and ∞ for loops
        const cell = (halts, on) => {
          const short = (box.clientWidth || 600) < 460;
          return `<td class="${halts ? "h" : "l"}${on ? " on" : ""}">${halts ? (short ? "✓" : "halts") : (short ? "∞" : "loops")}</td>`;
        };
        function draw() {
          let html = `<table class="diag"><thead><tr><th></th>${tab.map((_, j) => `<th>⟨${(box.clientWidth || 600) < 460 ? "" : "M"}${j + 1}⟩</th>`).join("")}</tr></thead><tbody>`;
          tab.forEach((row, i) => { html += `<tr><th>M${i + 1}</th>${row.map((x, j) => cell(x, i === j)).join("")}</tr>`; });
          html += `<tr class="drow"><th>D</th>${tab.map((row, j) => cell(!row[j], true)).join("")}</tr></tbody></table>`;
          box.innerHTML = html;
        }
        draw();
      },
    },
    thumbs: [
      T`To place a language, ask what a finite certificate of membership would be, and separately what a finite certificate of non-membership would be.`,
      T`Undecidability spreads through reductions. Reduce from $\mathrm{HALT}$ to rule out deciding, and from its complement to rule out recognizing.`,
      T`Rice's theorem answers almost every "given $\langle M\rangle$, does $L(M)$ have property $P$?" question, but only about $L(M)$, never about how $M$ computes it.`,
      T`Diagonalization is about self-reference and only needs the ability to simulate. That same feature makes it work relative to oracles, which limits what it can prove.`,
    ],
    uses: [
      T`<b>Program analysis.</b> Exact termination checking and exact equivalence checking are impossible, so tools settle for sound approximations.`,
      T`<b>The time and space hierarchy theorems.</b> Diagonalization with a clock separates $\cls{P}$ from $\cls{EXP}$ and $\cls{L}$ from $\cls{PSPACE}$.`,
      T`<b>Logic.</b> Gödel's incompleteness theorem and the undecidability of first-order logic are the same diagonal argument.`,
      T`<b>Limits of compression.</b> Kolmogorov complexity is uncomputable, by a diagonal argument about the shortest description of a string.`,
    ],
    refs: [
      { title: "Introduction to the Theory of Computation", by: "Michael Sipser", year: 2012, note: T`Chapters 3 to 5 cover Turing machines, decidability, the halting problem, reductions and Rice's theorem, slowly and with exercises.` },
      { title: "Computational Complexity, A Modern Approach", by: "Sanjeev Arora and Boaz Barak", year: 2009, url: "https://theory.cs.princeton.edu/complexity/", note: T`Chapter 1 sets up the computational model and proves the halting problem undecidable.` },
    ],
  },

  problems: [
    {
      id: "diagonal",
      title: T`Run $D$ on itself`,
      level: 1,
      prompt: () => T`Suppose a machine $H$ decides, for any machine $M$, whether $M$ halts on input $\langle M\rangle$. Build $D$ which, on input $\langle M\rangle$, loops forever if $H$ says "halts" and halts if $H$ says "loops". What happens when $D$ runs on $\langle D\rangle$?`,
      answer: {
        type: "choice",
        options: () => [T`$D$ halts`, T`$D$ loops forever`, T`Either answer contradicts what $H$ said, so $H$ can't exist`, T`It depends on how $H$ is implemented`],
        correct: () => 2,
        why: [T`If $D$ halts on $\langle D\rangle$, then $H$ answered "halts", and then $D$ loops.`, T`If $D$ loops on $\langle D\rangle$, then $H$ answered "loops", and then $D$ halts.`, null, T`The argument works for every possible $H$.`],
      },
      hints: [
        T`Suppose $D$ halts on $\langle D\rangle$. What did $H$ answer, and what does $D$ do with that answer?`,
        T`Now suppose $D$ loops on $\langle D\rangle$. Run the same check.`,
      ],
      solution: () => T`If $D$ halts on $\langle D\rangle$, then $H$ said "halts", so by construction $D$ loops. If $D$ loops, then $H$ said "loops", so $D$ halts. Either way we get a contradiction, so no such $H$ exists, and the halting problem is undecidable. The only property of $H$ used is that it always answers correctly, so the argument rules out every possible decider.`,
      takeaway: "A machine that does the opposite of a predicted answer on its own description defeats any predictor.",
      followups: [
        {
          id: "diagonal-count",
          title: "How many languages are recognizable?",
          teaser: "A counting version of the same argument.",
          level: 1,
          prompt: () => T`Turing machines have finite descriptions, so they can be listed $M_1, M_2, \dots$. Languages over $\{0,1\}$ are arbitrary subsets of the infinite set $\{0,1\}^*$. Which is true?`,
          answer: {
            type: "choice",
            options: () => ["Every language is recognized by some machine", "About half the languages are recognizable", "Only countably many of the uncountably many languages are recognizable", "Exactly the languages in P are recognizable"],
            correct: () => 2,
            why: ["There are more languages than machines.", "Comparing a countable set with an uncountable one, 'half' doesn't make sense.", null, "Recognizable languages include undecidable ones like HALT, so they go far beyond P."],
          },
          hints: [
            T`Each machine has a finite description, so there are countably many machines.`,
            T`Cantor's diagonal argument shows the set of all subsets of $\{0,1\}^*$ is uncountable.`,
          ],
          solution: () => T`There are countably many machines and uncountably many languages, so all but countably many languages are not recognizable by any machine. It is the same diagonal trick as before. Given any list of languages $L_1, L_2, \dots$, the language $\{x_i : x_i \notin L_i\}$ differs from every one of them. The halting problem is special only because it is a <i>natural</i> undecidable language.`,
          takeaway: "Almost every language is undecidable. The interesting part is that natural ones are.",
        },
        {
          id: "diagonal-clock",
          title: "Diagonalizing against a clock",
          teaser: "The same trick, run with a time budget.",
          level: 2,
          prompt: () => T`Run the diagonal argument with a clock. $D$ simulates each $M$ on $\langle M\rangle$ for a fixed time budget and does the opposite of whatever $M$ does. Which separation does this kind of argument prove?`,
          answer: {
            type: "choice",
            options: () => [T`$\cls{P} \ne \cls{EXP}$`, T`$\cls{P} \ne \cls{NP}$`, T`$\cls{NP} \ne \cls{EXP}$`, T`$\cls{P} \ne \cls{PSPACE}$`],
            correct: () => 0,
            why: [null, T`Diagonalization can't separate $\cls{P}$ from $\cls{NP}$, because it relativizes (see Space, time and oracles).`, T`That one is open. The diagonal machine is deterministic, and it would need to beat nondeterministic machines.`, T`That one is open, because the argument compares time with time, not time with space.`],
          },
          hints: [
            T`$D$ needs a little more time than the machines it beats, because it has to simulate them and count steps.`,
            T`So it separates a deterministic time class from a strictly larger deterministic time class.`,
          ],
          solution: () => T`This is the time hierarchy theorem. With a budget of, say, $2^n$ steps, $D$ runs in exponential time and disagrees with every machine that runs in time $n^k$, so $D$'s language is in $\cls{EXP}$ but not in $\cls{P}$. The same argument with a space budget gives the space hierarchy theorem and $\cls{L} \ne \cls{PSPACE}$.`,
          takeaway: "Diagonalization with a clock separates resources of the same kind, such as P from EXP.",
        },
      ],
    },

    {
      id: "classify",
      title: "Where does it sit?",
      level: 2,
      gen: (r) => {
        const lang = r.pick(LANGS);
        return { tex: lang.tex, cls: lang.cls };
      },
      prompt: (p) => T`Where does this language sit? $$L = ${p.tex}$$`,
      answer: {
        type: "choice",
        options: () => CLASSES,
        correct: (p) => p.cls,
        why: (p) => CLASSES.map((_, i) => (i === p.cls ? null : wrongWhy(p.cls, i))),
      },
      hints: [
        T`Ask two separate questions. Does every member of $L$ have a finite certificate that a search could find? Does every non-member?`,
        (p) => LANGS.find((l) => l.tex === p.tex).hint,
      ],
      solution: (p) => T`$L$ is ${CLASSES[p.cls]}. ${LANGS.find((l) => l.tex === p.tex).why}`,
      takeaway: "Recognizable means yes-instances have findable certificates. Co-recognizable means no-instances do. Decidable means both.",
      followups: [
        {
          id: "classify-both",
          title: "Both sides recognizable",
          teaser: "What if a language and its complement are both recognizable?",
          level: 1,
          prompt: () => T`Suppose $L$ is recognizable and so is its complement $\bar L$. Then $L$ is`,
          answer: {
            type: "choice",
            options: () => ["decidable", "recognizable, but possibly undecidable", "regular", "in NP"],
            correct: () => 0,
            why: [null, "Run the two recognizers side by side. One of them must accept.", T`Decidable languages can be far from regular, for example $\{a^nb^n\}$.`, "Decidable languages can take far more than polynomial time."],
          },
          hints: [
            T`Every string is in $L$ or in $\bar L$, so one of the two recognizers eventually accepts.`,
            T`Alternate steps between the two recognizers, and stop when either accepts.`,
          ],
          solution: () => T`Decidable. Run both recognizers, alternating one step of each. Every input is in $L$ or in $\bar L$, so one of them accepts after finitely many steps, and that tells you the answer. This is why $\mathrm{HALT}$, which is recognizable but undecidable, can't be co-recognizable.`,
          takeaway: T`$\cls{R} = \cls{RE} \cap \cls{coRE}$.`,
        },
      ],
    },

    {
      id: "reduce",
      title: "A reduction from the halting problem",
      level: 1,
      prompt: () => T`Given a machine $M$ and an input $x$, let $M_x$ be the machine that ignores its own input, runs $M$ on $x$, and accepts if that run halts. What is $L(M_x)$?`,
      answer: {
        type: "choice",
        options: () => [T`$\Sigma^*$ if $M$ halts on $x$, and $\emptyset$ otherwise`, T`$\{x\}$ if $M$ halts on $x$, and $\emptyset$ otherwise`, T`always $\Sigma^*$`, T`always $\emptyset$`],
        correct: () => 0,
        why: [null, T`$M_x$ ignores its input, so it treats every input the same way.`, T`If $M$ runs forever on $x$, then $M_x$ never accepts anything.`, T`If $M$ halts on $x$, then $M_x$ accepts everything.`],
      },
      hints: [
        T`$M_x$ does exactly the same thing on every input.`,
        T`So it accepts every input, or none. Which happens when?`,
      ],
      solution: () => T`$M_x$ behaves identically on every input. If $M$ halts on $x$, $M_x$ accepts everything, so $L(M_x) = \Sigma^*$. Otherwise it accepts nothing, so $L(M_x) = \emptyset$. Building $M_x$ from $\langle M, x\rangle$ is a simple computable transformation, which is what a mapping reduction needs.`,
      takeaway: "Hard-wiring the input turns a question about one run into a question about a whole language.",
      followups: [
        {
          id: "reduce-empty",
          title: "What the reduction proves",
          teaser: T`Use the map to learn something about $E_{\mathrm{TM}}$.`,
          level: 2,
          prompt: () => T`So $\langle M, x\rangle \mapsto \langle M_x\rangle$ sends the complement of $\mathrm{HALT}$ into $E_{\mathrm{TM}} = \{\langle N\rangle : L(N) = \emptyset\}$, and sends $\mathrm{HALT}$ outside it. The complement of $\mathrm{HALT}$ is not recognizable. What follows?`,
          answer: {
            type: "choice",
            options: () => [T`$E_{\mathrm{TM}}$ is not recognizable`, T`$E_{\mathrm{TM}}$ is not co-recognizable`, T`$E_{\mathrm{TM}}$ is decidable`, "Nothing follows"],
            correct: () => 0,
            why: [null, T`That needs a reduction from $\mathrm{HALT}$ to $E_{\mathrm{TM}}$. In fact $E_{\mathrm{TM}}$ <i>is</i> co-recognizable.`, T`Reductions transfer hardness, and this one transfers non-recognizability.`, T`A reduction from a non-recognizable problem shows the target is not recognizable either.`],
          },
          hints: [
            T`If $E_{\mathrm{TM}}$ had a recognizer, you could recognize the complement of $\mathrm{HALT}$ by building $M_x$ and running that recognizer on it.`,
          ],
          solution: () => T`$E_{\mathrm{TM}}$ is not recognizable. If it were, the complement of $\mathrm{HALT}$ would be recognizable too, by mapping $\langle M, x\rangle$ to $\langle M_x\rangle$ and running the recognizer. Combined with the fact that its complement is recognizable (search for an accepted string), $E_{\mathrm{TM}}$ is co-recognizable but not recognizable.`,
          takeaway: T`If $A \le_m B$ and $A$ is not recognizable, neither is $B$.`,
        },
        {
          id: "reduce-all",
          title: "The same map, another target",
          teaser: "One construction, two conclusions.",
          level: 2,
          prompt: () => T`The same map sends $\mathrm{HALT}$ into $\mathrm{ALL}_{\mathrm{TM}} = \{\langle N\rangle : L(N) = \Sigma^*\}$, and the complement of $\mathrm{HALT}$ outside it. What does that show?`,
          answer: {
            type: "choice",
            options: () => [T`$\mathrm{ALL}_{\mathrm{TM}}$ is not co-recognizable`, T`$\mathrm{ALL}_{\mathrm{TM}}$ is not recognizable`, T`$\mathrm{ALL}_{\mathrm{TM}}$ is decidable`, "Nothing follows"],
            correct: () => 0,
            why: [null, T`That needs a reduction from the complement of $\mathrm{HALT}$, which takes a different construction.`, T`It shows a hardness result, not an algorithm.`, T`$\mathrm{HALT} \le_m \mathrm{ALL}_{\mathrm{TM}}$ also gives $\overline{\mathrm{HALT}} \le_m \overline{\mathrm{ALL}_{\mathrm{TM}}}$.`],
          },
          hints: [
            T`$\mathrm{HALT} \le_m \mathrm{ALL}_{\mathrm{TM}}$ implies $\overline{\mathrm{HALT}} \le_m \overline{\mathrm{ALL}_{\mathrm{TM}}}$.`,
            T`The complement of $\mathrm{HALT}$ is not recognizable. So what can't the complement of $\mathrm{ALL}_{\mathrm{TM}}$ be?`,
          ],
          solution: () => T`$\mathrm{HALT} \le_m \mathrm{ALL}_{\mathrm{TM}}$ gives $\overline{\mathrm{HALT}} \le_m \overline{\mathrm{ALL}_{\mathrm{TM}}}$, so $\overline{\mathrm{ALL}_{\mathrm{TM}}}$ is not recognizable, which means $\mathrm{ALL}_{\mathrm{TM}}$ is not co-recognizable. A different reduction, from the complement of $\mathrm{HALT}$ (build a machine that accepts input $w$ unless $M$ halts on $x$ within $|w|$ steps), shows it is not recognizable either. So $\mathrm{ALL}_{\mathrm{TM}}$ is neither.`,
          takeaway: "One reduction can rule out recognizability or co-recognizability, depending on which way it maps HALT.",
        },
      ],
    },

    {
      id: "rice",
      title: "When does Rice's theorem apply?",
      level: 2,
      prompt: () => T`Which of these languages does Rice's theorem show to be undecidable?`,
      answer: {
        type: "choice",
        options: () => [T`$\{\langle M\rangle : L(M) \text{ is a regular language}\}$`, T`$\{\langle M\rangle : M \text{ has at most } 10 \text{ states}\}$`, T`$\{\langle M\rangle : M \text{ runs for at least } 5$ $\text{steps on the empty input}\}$`, T`$\{\langle M\rangle : M \text{ halts on the empty input}\}$`],
        correct: () => 0,
        why: [null, "That's about the code of $M$, not its language, and it is decidable by reading the code.", "That's about M's running time on one input, and it is decidable by simulating 5 steps.", T`Two machines with the same language can differ here, since one can reject $\varepsilon$ by halting and the other by looping. So it isn't a property of $L(M)$. It is undecidable, but by a direct reduction from $\mathrm{HALT}$, not by Rice's theorem.`],
      },
      hints: [
        T`Rice's theorem only covers properties that every two machines with the same language share. That is, properties of $L(M)$.`,
        T`It also needs the property to be nontrivial, so that some recognizable languages have it and some don't.`,
      ],
      solution: () => T`Only the first is a property of the language $L(M)$. Some recognizable languages are regular and some aren't, so it is nontrivial, and Rice's theorem says it's undecidable. The second and third are decidable questions about the machine itself. The fourth is about the machine's behaviour on one input, not its language, so Rice's theorem doesn't apply, even though that language is undecidable by a direct reduction.`,
      takeaway: T`Rice's theorem covers nontrivial properties of $L(M)$, and nothing about how $M$ computes it.`,
      followups: [
        {
          id: "rice-trivial",
          title: "A trivial property",
          teaser: "What if every machine has the property?",
          level: 1,
          prompt: () => T`What about $\{\langle M\rangle : L(M) \text{ is recognizable}\}$?`,
          answer: {
            type: "choice",
            options: () => ["It is decidable", "It is undecidable by Rice's theorem", "It is recognizable but undecidable", "It is neither recognizable nor co-recognizable"],
            correct: () => 0,
            why: [null, "Rice's theorem needs a nontrivial property, and this one holds for every machine.", "Every valid machine description is in it.", "Every valid machine description is in it."],
          },
          hints: [T`Which machines have a recognizable language?`],
          solution: () => T`Every machine $M$ recognizes $L(M)$, so the property is trivial and the language is just the set of all valid machine descriptions, which is decidable. Rice's theorem needs some recognizable language with the property and some without.`,
          takeaway: "Rice's theorem needs a nontrivial property. Trivial properties are decidable.",
        },
      ],
    },

    {
      id: "busybeaver",
      title: "The busy beaver",
      level: 3,
      prompt: () => T`Let $S(n)$ be the largest number of steps that any halting $n$-state, $2$-symbol Turing machine takes when started on a blank tape. The known values start $1, 6, 21, 107, 47{,}176{,}870$. Which is true?`,
      answer: {
        type: "choice",
        options: () => [T`$S$ is computable, it just grows fast`, T`$S(n)$ eventually exceeds $f(n)$ for every computable $f$`, T`$S(n) \le 2^{2^n}$ for all $n$`, T`$S$ is uncomputable, but only because the machines get large`],
        correct: () => 1,
        why: [T`If $S$ were computable, you could decide halting on blank tape. How?`, null, T`Any computable bound like this would make halting on blank tape decidable.`, T`Size isn't the issue. A computable $S$ would decide the halting problem on blank tape.`],
      },
      hints: [
        T`If you knew $S(n)$, how could you decide whether a given $n$-state machine halts on a blank tape?`,
        T`Simulate for $S(n)$ steps. If it hasn't halted by then, it never will. Now suppose some computable $f$ satisfied $f(n) \ge S(n)$ for all $n$.`,
      ],
      solution: () => T`If some computable $f$ had $f(n) \ge S(n)$ for all $n$, you could decide whether an $n$-state machine halts on a blank tape by simulating it for $f(n)$ steps, contradicting the undecidability of that problem. So no computable function bounds $S$, and a slightly sharper version of the argument shows $S(n) > f(n)$ for all large $n$. The value $S(5) = 47{,}176{,}870$ was only confirmed in 2024, by a large collaborative proof checked in Coq, and $S(6)$ is known to be far larger than $10\uparrow\uparrow 15$.`,
      takeaway: "Uncomputable functions can be perfectly well defined. The busy beaver outgrows every computable function.",
    },
    {
      id: "kolmogorov",
      title: "Most strings can't be compressed",
      level: 2,
      prompt: () => T`Fix a programming language. At most what fraction of the $2^{100}$ binary strings of length $100$ have a program shorter than $90$ bits that prints them?`,
      answer: {
        type: "number", approx: true,
        value: () => (2 ** 90 - 1) / 2 ** 100,
        traps: [{ value: () => 0.9, say: "Programs are bit strings too. Count them." }],
      },
      hints: [T`There are at most $2^0 + 2^1 + \dots + 2^{89} = 2^{90} - 1$ programs shorter than $90$ bits.`, T`Each program prints at most one string.`],
      solution: () => T`At most $\frac{2^{90} - 1}{2^{100}} < 2^{-10} \approx 0.001$. So almost every string is incompressible, with Kolmogorov complexity close to its length, yet no algorithm can certify that a particular long string is incompressible, because Kolmogorov complexity is uncomputable. Incompressible strings give short lower-bound proofs, for example that a one-tape Turing machine needs $\Omega(n^2)$ steps to recognize palindromes.`,
      takeaway: T`Fewer than a $2^{-k}$ fraction of strings compress by $k$ bits.`,
    },
    {
      id: "pcpdominoes",
      title: "Solving a Post correspondence instance",
      level: 2,
      prompt: () => T`Post's correspondence problem is undecidable in general, but small instances can be solved by hand. There are four kinds of domino, each with a top and a bottom string, $\frac{b}{ca}$, $\frac{a}{ab}$, $\frac{ca}{a}$ and $\frac{abc}{c}$, and each may be used any number of times. A match is a sequence of dominoes whose top strings, written in order, spell the same string as their bottom strings. How many dominoes are in the shortest match?`,
      answer: { type: "number", int: true, value: () => 5, traps: [{ value: () => 4, say: "Track how far the bottom row is ahead of the top. Every step is forced, so count them." }] },
      hints: [
        T`The first domino's top and bottom must agree as far as the shorter one goes. Only $\frac{a}{ab}$ works.`,
        T`After $\frac{a}{ab}$ the bottom row is ahead by $b$, so the next top must start with $b$. Keep going, always matching what the bottom row has left over.`,
      ],
      solution: () => T`The moves are forced. Start with $\frac{a}{ab}$ (bottom ahead by $b$), then $\frac{b}{ca}$ (ahead by $ca$), then $\frac{ca}{a}$ (ahead by $a$), then $\frac{a}{ab}$ (ahead by $ab$), and $\frac{abc}{c}$ closes it, with both rows reading $abcaaabc$. That's $5$ dominoes. Undecidability means no algorithm can bound the search in general, and there are instances with only three or four dominoes whose shortest match uses more than a hundred.`,
      takeaway: "Undecidable problems still have easy instances. What fails is any general bound on the search.",
      check: () => {
        const dom = [["b", "ca"], ["a", "ab"], ["ca", "a"], ["abc", "c"]];
        let frontier = [["", ""]];
        for (let len = 1; len <= 8; len++) {
          const next = [];
          for (const [t, b] of frontier) for (const [dt, db] of dom) {
            const T2 = t + dt, B2 = b + db;
            if (T2 === B2) return { value: len, tol: 1e-9 };
            if (T2.startsWith(B2) || B2.startsWith(T2)) next.push([T2, B2]);
          }
          frontier = next;
        }
        return { value: NaN };
      },
    },
  ],
};
