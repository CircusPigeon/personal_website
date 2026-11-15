import { chart } from "../plot.js?v=4e31681f51bf";
import { controls, stats } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;

// Asymptotic bounds on the best rate of long binary codes with relative distance d.
const H2 = (p) => (p <= 0 || p >= 1 ? 0 : -p * Math.log2(p) - (1 - p) * Math.log2(1 - p));
const gv = (d) => (d < 0.5 ? 1 - H2(d) : 0);
const hammingB = (d) => 1 - H2(d / 2);
const lp = (d) => H2(0.5 - Math.sqrt(d * (1 - d)));

export default {
  id: "codes",
  name: "Error-correcting codes",
  short: "Codes",
  area: "algebra",
  blurb: "What a code's distance buys, the tradeoff between rate and distance, and the bounds that limit every code, from Singleton and Hamming to Gilbert–Varshamov and Plotkin.",
  seeAlso: ["linearcodes", "polys", "info"],
  learn: {
    intro: T`An **error-correcting code** encodes a message of $k$ symbols as a longer codeword of $n$ symbols, so that the message survives even if some symbols get corrupted. Two numbers describe it. The **rate** $R = k/n$ says how much of each codeword is real information. The **distance** $d$ is the smallest number of positions in which two different codewords differ.

    Distance is what buys protection. If every two codewords differ in at least $d$ places, then changing fewer than $d$ symbols can never turn one codeword into another, so up to $d - 1$ errors are always noticed. And if at most $\lfloor (d-1)/2\rfloor$ symbols change, the original codeword is still the unique closest one, so those errors can be corrected.

    Rate and distance pull against each other. Repeating every bit $5$ times gives distance $5$ but rate $\frac15$. Adding one parity bit to $k$ bits gives rate $\frac k{k+1}$ but distance only $2$. The question is how much rate a given distance must cost. For long codes it helps to use the **relative distance** $\delta = \frac dn$, the fraction of positions in which codewords must differ, and to ask for the best rate achievable for each $\delta$.

    Four bounds frame the answer. The **Singleton** and **Hamming** bounds say that no code can do too well. The **Gilbert–Varshamov** bound says that random codes already do quite well. And the **Plotkin** bound says that above $\delta = \frac12$ a binary code can only have a handful of codewords. For binary codes, the gap between Gilbert–Varshamov and the best upper bound is one of the oldest open problems in coding theory. The codes that come close in practice, like Hamming and Reed–Solomon codes, are linear codes, the next topic.`,
    facts: [
      { name: "What distance buys", tex: T`$$\begin{gathered} \text{detect } d - 1 \text{ errors} \\ \text{correct } \Big\lfloor\frac{d - 1}{2}\Big\rfloor \text{ errors} \\ \text{fill in } d - 1 \text{ erasures} \end{gathered}$$`, when: "An erasure is a symbol known to be missing. Knowing where the damage is makes it twice as easy to repair." },
      { name: "Singleton bound", tex: T`$$d \le n - k + 1$$`, when: T`Delete any $d - 1$ positions and the codewords stay distinct, so there can't be more than $q^{n-d+1}$ of them, for an alphabet of $q$ symbols. Codes meeting it are called maximum distance separable, or MDS, and Reed–Solomon codes are the main example.` },
      { name: "Hamming bound", tex: T`$$|C| \cdot V_q(n, t) \le q^n, \qquad t = \Big\lfloor\frac{d - 1}2\Big\rfloor$$`, when: T`Here $|C|$ is the number of codewords, which is $q^k$ for a code with $k$ message symbols. $V_q(n, r) = \sum_{i=0}^{r}\binom ni(q - 1)^i$ is the number of words within distance $r$ of a given word, the size of a Hamming ball of radius $r$. The balls of radius $t$ around the codewords can't overlap, and together they fit inside the $q^n$ words. Codes that fill the space exactly, like the binary Hamming codes, are called perfect.` },
      { name: "Gilbert–Varshamov bound", tex: T`$$|C| \ge \frac{q^n}{V_q(n, d - 1)} \quad \text{for some code } C \text{ of distance } d$$`, when: T`So some code of length $n$ and distance $d$ has at least this many codewords. To build one, keep adding any word at distance at least $d$ from all the chosen ones. When none is left, the balls of radius $d - 1$ around the codewords cover all $q^n$ words. Random linear codes do as well, and for binary codes this gives rate $1 - H(\delta)$, where $H$ is the binary entropy.` },
      { name: "Plotkin bound", tex: T`$$\begin{gathered} \delta > \tfrac12 \implies O(1) \text{ codewords} \\ \delta < \tfrac12 \implies R \le 1 - 2\delta + o(1) \end{gathered}$$`, when: T`For binary codes. Codewords that pairwise differ in more than half the positions can't be numerous, so the interesting range is $\delta < \frac12$.` },
      { name: "The binary tradeoff", tex: T`$$1 - H(\delta) \le R^*(\delta) \le 1 - H\big(\tfrac\delta2\big)$$`, when: T`$R^*(\delta)$ is the best rate for relative distance $\delta$ as $n \to \infty$. The lower bound is Gilbert–Varshamov and the upper bound is Hamming's. The linear programming bounds of McEliece, Rodemich, Rumsey and Welch are better, and the best known, but a gap remains and closing it is open.` },
    ],
    sections: [
      {
        title: "Worked example, three small codes",
        body: T`Compare three binary codes, each described by its length $n$, number of message bits $k$ and distance $d$.
        <ul>
          <li><b>Repetition, $n = 3$, $k = 1$, $d = 3$.</b> Send each bit three times and decode by majority. It corrects $1$ error, at rate $\frac13$.</li>
          <li><b>Parity, $n = 3$, $k = 2$, $d = 2$.</b> Add the XOR of the two bits. It detects $1$ error but can't correct any, at rate $\frac23$.</li>
          <li><b>Hamming, $n = 7$, $k = 4$, $d = 3$.</b> It corrects $1$ error, like repetition, but at rate $\frac47$, almost twice as high.</li>
        </ul>

        The Hamming code does better by being longer. A single error now has $7$ places to hide instead of $3$, and the code needs only $3$ check bits to name the place. Longer codes keep improving this way, which is why the right question is about the rate for a given fraction $\delta$ of errors, not a given number.`,
      },
      {
        title: "Why no code can do too well",
        body: T`<b>Singleton.</b> Delete the same $d - 1$ positions from every codeword. Two codewords differ in at least $d$ places, so they still differ after deleting, and the shortened words are all distinct. There are at most $q^{n-d+1}$ words of length $n - d + 1$, so $q^k \le q^{n-d+1}$ and $d \le n - k + 1$.

        <b>Hamming.</b> If a code corrects $t$ errors, the balls of radius $t$ around its codewords can't overlap, or a received word in two balls would be ambiguous. Each ball holds $\sum_{i \le t}\binom ni(q - 1)^i$ words, choosing which positions change and what they change to, and the balls fit inside the $q^n$ words. For example, a binary code of length $10$ that corrects one error has balls of $11$ words, so at most $\frac{1024}{11}$, which is $93$ codewords.

        For binary codes, Singleton is weak. It allows rate $1 - \delta$, but binary codes can't come close, and the Hamming bound is far tighter for small $\delta$.`,
      },
      {
        title: "Why random codes are good",
        body: T`Build a code greedily. Start with any word, and keep adding a word at distance at least $d$ from every word chosen so far. When you can't continue, every word lies within distance $d - 1$ of some codeword, so the balls of radius $d - 1$ around the codewords cover all $q^n$ words. That forces at least $q^n$ divided by the size of one ball many codewords.

        For binary codes of length $10$ and distance $3$, a ball of radius $2$ holds $1 + 10 + 45 = 56$ words, so the greedy code has at least $\frac{1024}{56} > 18$ codewords, and so at least $19$. The Hamming bound allows $93$, and the truth, $72$, sits between them.

        For long binary codes a ball of radius $\delta n$ holds about $2^{H(\delta)n}$ words, so the greedy code has rate at least $1 - H(\delta)$. A random linear code does as well with high probability, which matters because it can be described by a matrix. No family of binary codes is known to beat it, and explicit constructions mostly fall short of it.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Distance $d$ corrects only about $\frac d2$ errors.</b> Distance $3$ corrects $1$ error and detects $2$. It can't do both at once, since two errors may get "corrected" to the wrong codeword.</li>
          <li><b>Lower and upper bounds point different ways.</b> Gilbert–Varshamov says a good code exists. Singleton, Hamming and Plotkin say a better one doesn't.</li>
          <li><b>The bounds apply to every code.</b> They hold for nonlinear codes too, where $q^k$ is just the number of codewords.</li>
          <li><b>Asymptotic curves aren't finite codes.</b> A short code like Hamming$(7,4)$ can sit above an asymptotic curve, which only describes the limit of long codes.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "The rate–distance tradeoff",
      caption: T`For long binary codes, each curve bounds the best rate $R$ for relative distance $\delta$. Codes above the lowest upper curve are impossible, and codes up to the Gilbert–Varshamov curve exist, since random codes reach it. The best codes lie somewhere between the green curve and the lowest upper curve, and nobody knows where. The linear programming bound drops below Hamming's from about $\delta = 0.12$, and refinements of it are the best upper bounds known.`,
      mount(el) {
        let d = 0.11;
        controls(el, [{ id: "d", type: "range", label: "relative distance δ", min: 0.01, max: 0.5, step: 0.01, value: d, fmt: (v) => v.toFixed(2) }], (v) => { d = +v.d; draw(); });
        const c = chart(el, { height: 250, x: { min: 0, max: 0.5 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "gv", label: "Gilbert–Varshamov rate" }, { id: "up", label: "Lowest upper bound shown" }, { id: "which", label: "Given by" }, { id: "k", label: "Message bits for n = 1000" }]);
        function draw() {
          const xs = Array.from({ length: 101 }, (_, i) => (0.5 * i) / 100);
          c.update({
            x: { min: 0, max: 0.5, label: "relative distance δ", name: "δ" },
            y: { min: 0, max: 1, label: "rate R" },
            series: [
              { label: "Gilbert–Varshamov", color: "var(--s3)", data: xs.map((x) => [x, gv(x)]) },
              { label: "Hamming", color: "var(--s1)", data: xs.map((x) => [x, hammingB(x)]) },
              { label: "LP bound", color: "var(--s5)", data: xs.map((x) => [x, lp(x)]) },
              { label: "Plotkin", color: "var(--s2)", dash: "5 4", data: xs.map((x) => [x, 1 - 2 * x]) },
              { label: "Singleton", color: "var(--ink-3)", dash: "2 4", data: xs.map((x) => [x, 1 - x]) },
            ],
            marks: [{ type: "vline", x: d, label: `δ = ${d.toFixed(2)}`, color: "var(--ink-2)", width: 1 }],
          });
          const ups = [["Hamming", hammingB(d)], ["LP bound", lp(d)], ["Plotkin", 1 - 2 * d], ["Singleton", 1 - d]].sort((a, b) => a[1] - b[1]);
          st.update({ gv: gv(d).toFixed(3), up: ups[0][1].toFixed(3), which: ups[0][0], k: `${Math.round(1000 * gv(d))} to ${Math.round(1000 * ups[0][1])}` });
        }
        draw();
      },
    },
    thumbs: [
      T`To read off what a code can do, find its distance $d$. Then it detects $d - 1$ errors, corrects $\lfloor(d-1)/2\rfloor$, and fills in $d - 1$ erasures.`,
      "To bound how many codewords fit, count the words in a ball around each one. Disjoint balls give an upper bound, and covering balls give a construction.",
      T`For binary codes, think of the rate for a fraction $\delta$ of errors. Random codes get $1 - H(\delta)$, and nothing gets more than $1 - H(\frac\delta2)$.`,
      "Large alphabets change the picture. Singleton becomes reachable, as Reed–Solomon codes show.",
    ],
    uses: [
      T`<b>Random against worst-case errors.</b> Shannon showed that rate $1 - H(p)$ handles a random $p$ fraction of bit flips. Correcting every pattern of $pn$ flips needs distance $2pn$, which costs more, unless list decoding is allowed.`,
      T`<b>Geometry.</b> Sphere packing and kissing numbers in $\R^n$ are the continuous version of the Hamming bound, and codes give some of the best known packings.`,
      T`<b>Complexity and combinatorics.</b> Codes with good distance give small-bias spaces, hardness amplification, and lower bounds that need many far-apart inputs.`,
      T`<b>Cryptography.</b> Decoding a random linear code is believed to be hard, which is the basis of code-based cryptography.`,
    ],
    refs: [
      { title: "Essential Coding Theory", by: "Venkatesan Guruswami, Atri Rudra and Madhu Sudan", year: 2023, url: "https://cse.buffalo.edu/faculty/atri/courses/coding-theory/book/", note: T`The chapters on bounds prove Singleton, Hamming, Gilbert–Varshamov and Plotkin, and describe the asymptotic picture and the linear programming bound.` },
      { title: "Introduction to Coding Theory", by: "Ron Roth", year: 2006, note: T`A careful textbook with the bounds on codes worked out for every alphabet size.` },
    ],
  },

  problems: [
    {
      id: "correct",
      title: "What distance buys",
      level: 1,
      gen: (r) => ({ d: r.pick([3, 4, 5, 7, 8]) }),
      prompt: (p) => T`A code has minimum distance $d = ${p.d}$. How many symbol errors can it always correct?`,
      answer: { type: "number", int: true, value: (p) => Math.floor((p.d - 1) / 2), traps: [{ value: (p) => p.d - 1, say: "That's how many it can detect. Correcting needs the true codeword to be the unique closest one." }] },
      hints: [T`With $t$ errors, the received word is within $t$ of the sent codeword. When is it guaranteed to be closer to it than to every other codeword?`],
      solution: (p) => T`You need $2t < d$, so $t = \lfloor(${p.d} - 1)/2\rfloor = ${Math.floor((p.d - 1) / 2)}$. Balls of that radius around the codewords don't overlap, so every received word with at most $${Math.floor((p.d - 1) / 2)}$ errors has a unique nearest codeword.${p.d % 2 === 0 ? " With even distance, one more error can still be detected, just not fixed." : ""}`,
      takeaway: T`Distance $d$ corrects $\lfloor(d - 1)/2\rfloor$ errors.`,
      followups: [
        {
          id: "correct-erase",
          title: "Erasures instead",
          teaser: "When you know where the damage is.",
          level: 1,
          prompt: () => T`Now the channel erases symbols instead of corrupting them, so you know which positions are missing. How many erasures can the same code always fill in?`,
          answer: { type: "number", int: true, value: (p) => p.d - 1, traps: [{ value: (p) => Math.floor((p.d - 1) / 2), say: "That's for errors at unknown positions. Erasures are easier." }] },
          hints: [T`If two codewords agree on every surviving position, they differ only in the erased ones. How many is that at most?`],
          solution: (p) => T`$d - 1 = ${p.d - 1}$. Two different codewords differ in at least $${p.d}$ positions, so erasing $${p.d - 1}$ always leaves a position that tells them apart. Knowing where the damage is doubles what you can repair.`,
          takeaway: T`Distance $d$ fills in $d - 1$ erasures.`,
        },
        {
          id: "correct-rep",
          title: "The repetition code",
          teaser: "The simplest code, and its cost.",
          level: 1,
          prompt: (p) => T`The repetition code sends each bit $${p.d}$ times, so it has distance $${p.d}$. What is its rate $k/n$?`,
          answer: { type: "number", value: (p) => 1 / p.d },
          hints: [T`Each message bit becomes how many codeword bits?`],
          solution: (p) => T`$\tfrac1{${p.d}}$. It needs $${p.d}$ times the bandwidth for distance $${p.d}$. Good codes get distance growing with $n$ at a constant rate, which repetition can't.`,
          takeaway: "Repetition buys distance with rate. Good codes do much better.",
        },
      ],
    },

    {
      id: "hambound",
      title: "How many check bits?",
      level: 1,
      gen: (r) => ({ n: r.pick([7, 15, 31, 63]) }),
      prompt: (p) => T`A binary code of length $n = ${p.n}$ corrects every single bit error. Around each codeword, the $1 + ${p.n}$ words within distance $1$ form a ball, and the balls can't overlap. At most how many message bits $k$ can the code carry?`,
      answer: { type: "number", int: true, value: (p) => p.n - Math.log2(p.n + 1) },
      hints: [(p) => T`$2^k(1 + ${p.n}) \le 2^{${p.n}}$.`, (p) => T`$1 + ${p.n} = 2^{${Math.log2(p.n + 1)}}$.`],
      solution: (p) => T`$2^k \cdot 2^{${Math.log2(p.n + 1)}} \le 2^{${p.n}}$ gives $k \le ${p.n - Math.log2(p.n + 1)}$. The Hamming code meets this exactly, with $${Math.log2(p.n + 1)}$ check bits, one for each bit of a position number. So correcting one error costs only $\log_2(n + 1)$ bits.`,
      takeaway: T`Correcting one error costs about $\log_2 n$ check bits, and Hamming codes achieve it.`,
    },

    {
      id: "twoerrors",
      title: "Room for two errors",
      level: 2,
      prompt: () => T`A binary code of length $15$ corrects every pattern of $2$ errors. By the Hamming bound, at most how many message bits $k$ can it carry?`,
      answer: { type: "number", int: true, value: () => 8, traps: [{ value: () => 11, say: T`That's the bound for one error, with balls of $16$ words. Balls of radius $2$ are much bigger.` }] },
      hints: [T`A ball of radius $2$ holds $1 + 15 + \binom{15}{2}$ words.`, T`That's $121$, so you need $2^k\cdot121 \le 2^{15}$, which means $2^k \le 270$.`],
      solution: () => T`Each ball holds $1 + 15 + 105 = 121$ words, so $2^k \le \frac{32768}{121} \approx 270.8$ and $k \le 8$. The best linear code here, a BCH code (after Bose, Chaudhuri and Hocquenghem), carries only $7$ bits, but a nonlinear one, the shortened Nordstrom–Robinson code, has $256 = 2^8$ codewords. It still isn't perfect, since $256\cdot121 < 2^{15}$. Apart from Hamming codes and repetition codes, the only perfect binary code is the Golay code, which corrects $3$ errors at length $23$.`,
      takeaway: T`Correcting $t$ errors costs about $t\log_2n$ check bits, by the Hamming bound.`,
      check: () => { const ball = 1 + 15 + 105; return { value: Math.floor(Math.log2(2 ** 15 / ball)), tol: 1e-9 }; },
    },

    {
      id: "gv-greedy",
      title: "How good can binary codes be?",
      level: 2,
      prompt: () => T`You build a binary code of length $20$ greedily. Keep adding any word that is at distance at least $3$ from every codeword chosen so far, until no word qualifies. However unluckily you choose, at least how many codewords do you end up with?`,
      answer: {
        type: "number", int: true, value: () => Math.ceil(2 ** 20 / 211),
        traps: [{ value: () => Math.ceil(2 ** 20 / 21), say: T`That's the Hamming bound, an upper limit for codes of distance $3$. The greedy guarantee uses balls of radius $2$.` }],
      },
      hints: [
        T`When the greedy code is stuck, every word is within distance $2$ of some codeword.`,
        T`So the balls of radius $2$ around the codewords cover all $2^{20}$ words. Each ball has $1 + 20 + \binom{20}{2}$ words.`,
      ],
      solution: () => T`A stuck greedy code leaves no word at distance $3$ or more from all codewords, so the balls of radius $2$ around the codewords cover the whole space. Each has $1 + 20 + 190 = 211$ words, so $|C| \ge 2^{20}/211 \approx 4969.6$, and $|C| \ge 4970$. This is the Gilbert–Varshamov argument. The Hamming bound caps codes of distance $3$ at $2^{20}/21 \approx 49{,}932$, and the shortened Hamming code of length $20$ has $2^{15} = 32{,}768$ codewords, so greedy is a factor of $10$ off here. Asymptotically it gives rate $1 - H(\delta)$, and whether binary codes can beat that is a famous open problem.`,
      takeaway: T`A greedy code only gets stuck when radius-$(d-1)$ balls cover everything, so it has at least $2^n/V(n, d-1)$ codewords.`,
      followups: [
        {
          id: "gv-singleton",
          title: "What Singleton would allow",
          teaser: "A bound that binary codes can't meet.",
          level: 2,
          prompt: () => T`Which binary codes meet the Singleton bound $d = n - k + 1$ with equality?`,
          answer: {
            type: "choice",
            options: () => ["Only trivial ones, such as the repetition code and the single parity check code", "Hamming codes", "Random linear codes, with high probability", T`Reed–Solomon codes over $\F_2$`],
            correct: () => 0,
            why: [null, T`The $[7, 4]$ Hamming code has $d = 3$, while Singleton would allow $d = 4$.`, T`Random binary codes reach only rate $1 - H(\delta)$, well below Singleton's $1 - \delta$.`, T`Reed–Solomon needs $n$ distinct evaluation points, so over $\F_2$ its length is at most $2$.`],
          },
          hints: [
            T`Try $d = 3$. Then Singleton equality means $k = n - 2$, so $2^{n-2}$ codewords.`,
            T`The Hamming bound for distance $3$ says $2^k(n + 1) \le 2^n$. For which $n$ is $2^{n-2}(n+1) \le 2^n$?`,
          ],
          solution: () => T`For $d = 3$, equality needs $2^{n-2}$ codewords with disjoint balls of size $n + 1$, so $n + 1 \le 4$ and $n \le 3$, which leaves only the repetition code $\{000, 111\}$. In general the only binary codes meeting Singleton are the trivial ones, the whole space, the single parity check code and the repetition code. Reed–Solomon codes do meet it, but only over alphabets at least as large as $n$. Over bits, the best known upper bounds, from linear programming, stay well below $1 - \delta$.`,
          takeaway: "Large alphabets make Singleton reachable. Binary codes pay for small symbols.",
        },
      ],
    },

    {
      id: "plotkin",
      title: "Distance beyond half the length",
      level: 3,
      prompt: () => T`A binary code of length $n = 10$ has minimum distance $d = 6$, more than half the length. At most how many codewords can it have?`,
      answer: {
        type: "number", int: true,
        value: () => 6,
        traps: [{ value: () => 32, say: T`That's the Singleton bound $2^{n - d + 1}$, which is far from tight for binary codes.` }],
      },
      hints: [
        T`Add up the distances over all $\binom M2$ pairs of codewords, one coordinate at a time. Each pair contributes at least $d$.`,
        T`A coordinate where $w$ of the $M$ codewords have a $1$ contributes $w(M - w) \le \frac{M^2}{4}$ to that sum.`,
      ],
      solution: () => T`$\binom M2 d \le n\frac{M^2}{4}$ gives $(M - 1)d \le \frac{nM}{2}$, so $M(2d - n) \le 2d$ and $M \le \frac{2d}{2d - n} = \frac{12}{2} = 6$. Six is achievable. This is the Plotkin bound, and it says that codes with relative distance above $\tfrac12$ have bounded size, which is why the interesting regime for binary codes, where the Gilbert–Varshamov bound lives, is $\delta < \tfrac12$.`,
      takeaway: T`A binary code of length $n$ with distance $d > n/2$ has at most $\frac{2d}{2d - n}$ codewords.`,
      check: () => ({ value: Math.floor((2 * 6) / (2 * 6 - 10)), tol: 1e-9 }),
    },
  ],
};
