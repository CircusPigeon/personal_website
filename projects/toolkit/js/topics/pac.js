import { rng as makeRng } from "../num.js?v=6975219f7ee5";
import { fmtTex as N, fmt } from "../format.js?v=6975219f7ee5";
import { chart } from "../plot.js?v=6975219f7ee5";
import { controls, stats, div } from "../widgets.js?v=6975219f7ee5";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

// The tightest interval around the positive examples, for a target interval [a, b]
// and inputs uniform on [0, 1]. Its error is the part of the target it leaves out.
function learnInterval(xs, a, b) {
  let l = Infinity, r = -Infinity;
  for (const x of xs) if (x >= a && x <= b) { l = Math.min(l, x); r = Math.max(r, x); }
  return l === Infinity ? null : [l, r];
}
const errorOf = (h, a, b) => (h ? b - a - (h[1] - h[0]) : b - a);

export default {
  id: "pac",
  name: "PAC learning",
  short: "PAC learning",
  area: "alg",
  blurb: "How many examples are enough to learn a rule? Consistent learners, Occam's razor, VC dimension, the agnostic case and boosting.",
  seeAlso: ["vcdim", "epsnets", "mwu", "chernoff"],
  learn: {
    intro: T`In **PAC learning** a learner sees labelled examples and must output a rule that is usually right on new ones. The setting has four parts. Inputs come from a set $X$ and are drawn independently from an unknown distribution $D$. An unknown **target** $c$ labels each input $0$ or $1$, and it belongs to a known **concept class** $\mathcal C$, the family of rules under consideration. The learner sees $m$ examples $(x_i, c(x_i))$ and outputs a **hypothesis** $h$, whose **error** $\operatorname{err}(h) = \Pr_{x \sim D}[h(x) \ne c(x)]$ is the chance that it mislabels a fresh input.

    For example, let $X = [0, 1]$ and let $\mathcal C$ be the thresholds $c_t(x) = \one[x \ge t]$. If $D$ is uniform and the learner outputs the threshold $s$, its error is $|s - t|$, the length of the stretch where the two rules disagree.

    The name stands for **probably approximately correct**. A learner PAC-learns $\mathcal C$ if, for every distribution $D$ and every target in $\mathcal C$, it outputs an $h$ with $\operatorname{err}(h) \le \epsilon$ with probability at least $1 - \delta$ over the examples. Here $\epsilon$ is the accuracy and $\delta$ the failure probability, and the number of examples needed, $m(\epsilon, \delta)$, is the **sample complexity**. The guarantee has to hold for every $D$, so the learner can't count on the inputs being nice.

    The basic answers are short. A learner that outputs any hypothesis from a finite class $\mathcal H$ that is consistent with all the examples needs only $\frac1\epsilon\big(\ln|\mathcal H| + \ln\frac1\delta\big)$ of them. For infinite classes the VC dimension takes the place of $\ln|\mathcal H|$. And when no rule in the class is perfect, the **agnostic** setting, the cost rises from $\frac1\epsilon$ to $\frac1{\epsilon^2}$.`,
    facts: [
      { name: "The PAC guarantee", tex: T`$$\begin{gathered} \Pr_{\text{examples}}\big[\operatorname{err}(h) \le \epsilon\big] \ge 1 - \delta \\ \operatorname{err}(h) = \Pr_{x \sim D}\big[h(x) \ne c(x)\big] \end{gathered}$$`, when: T`For every distribution $D$ and every target $c$ in the class. Efficient PAC learning also asks for running time polynomial in $\frac1\epsilon$, $\frac1\delta$ and the size of an input.` },
      { name: "Finite classes", tex: T`$$m \ge \frac1\epsilon\Big(\ln|\mathcal H| + \ln\frac1\delta\Big)$$`, when: T`For a learner that outputs any hypothesis in $\mathcal H$ consistent with the examples, when the target is in $\mathcal H$. A hypothesis with error above $\epsilon$ survives $m$ examples with probability at most $(1 - \epsilon)^m \le e^{-\epsilon m}$, and a union bound covers all of them.` },
      { name: "Occam's razor", tex: T`$$\begin{gathered} \text{for } b\text{-bit hypotheses,} \\ m \ge \frac1\epsilon\Big(b\ln2 + \ln\frac1\delta\Big) \end{gathered}$$`, when: T`There are at most $2^b$ hypotheses that take $b$ bits to write down, so a learner that finds a short explanation of the examples generalizes. Blumer, Ehrenfeucht, Haussler and Warmuth.` },
      { name: "VC dimension", tex: T`$$\begin{gathered} m = O\Big(\frac{d\log\frac1\epsilon + \log\frac1\delta}{\epsilon}\Big) \\ m = \Omega\Big(\frac{d + \log\frac1\delta}{\epsilon}\Big) \end{gathered}$$`, when: T`For a class of VC dimension $d$, the largest number of points it labels in every possible way. The upper bound is the $\epsilon$-net theorem, and Hanneke removed its logarithm in 2016. A class is PAC-learnable exactly when $d$ is finite.` },
      { name: "Agnostic learning", tex: T`$$\begin{gathered} m = \frac{2}{\epsilon^2}\ln\frac{2|\mathcal H|}{\delta} \text{ gives} \\ \operatorname{err}(h) \le \min_{h' \in \mathcal H}\operatorname{err}(h') + \epsilon \end{gathered}$$`, when: T`For $h$ the hypothesis with the fewest mistakes on the examples. Then every hypothesis's error rate on the examples is within $\frac\epsilon2$ of its true error, by Hoeffding and a union bound.` },
      { name: "Boosting", tex: T`$$\begin{gathered} \text{weak error} \le \tfrac12 - \gamma \text{ gives} \\ \text{training error} \le e^{-2\gamma^2T} \\ \text{after } T \text{ rounds} \end{gathered}$$`, when: "AdaBoost, by Freund and Schapire. A learner only slightly better than guessing becomes as accurate as you like, by reweighting the examples it gets wrong." },
    ],
    sections: [
      {
        title: "Worked example, learning a threshold",
        body: T`Take the thresholds $c_t(x) = \one[x \ge t]$ on $[0, 1]$, with any continuous distribution $D$. Let the learner output the threshold $s$ at the smallest positive example, or $s = 1$ if there are none. Then $s \ge t$, and the hypothesis errs exactly on $[t, s)$.
        <ul>
          <li><b>When is that bad?</b> Let $t'$ be the point with $D\big([t, t')\big) = \epsilon$. The error is above $\epsilon$ only if $s > t'$, which means that no example landed in $[t, t')$.</li>
          <li><b>How likely is that?</b> Each example misses the stretch with probability $1 - \epsilon$, so all $m$ miss it with probability $(1 - \epsilon)^m \le e^{-\epsilon m}$.</li>
          <li><b>Solve.</b> $e^{-\epsilon m} \le \delta$ once $m \ge \frac1\epsilon\ln\frac1\delta$. For $\epsilon = \delta = 1\%$, that's $100\ln100 \approx 461$ examples.</li>
        </ul>

        The class is infinite, but the argument never counted hypotheses. It only needed the region of weight $\epsilon$ next to the target to be hit, which is the $\epsilon$-net idea in its simplest form.`,
      },
      {
        title: "Why consistency is enough for finite classes",
        body: T`Call a hypothesis bad if its error is above $\epsilon$. A bad hypothesis agrees with one random example with probability less than $1 - \epsilon$, so it stays consistent with all $m$ of them with probability less than $e^{-\epsilon m}$. There are at most $|\mathcal H|$ bad hypotheses, so by a union bound some bad one survives with probability at most $|\mathcal H|e^{-\epsilon m}$. Setting that equal to $\delta$ gives the bound.

        For example, the conjunctions of literals over $n$ Boolean variables, like $x_1 \land \lnot x_3$, form a class of size $3^n$, since each variable appears plainly, negated or not at all. With $n = 20$, $\epsilon = 5\%$ and $\delta = 1\%$, that's $20\big(20\ln3 + \ln100\big) \approx 532$ examples. A consistent conjunction is easy to find. Start with all $2n$ literals and delete each one that some positive example makes false.

        The same count gives **Occam's razor**. If every possible output can be written in $b$ bits, there are at most $2^b$ of them, so $\frac1\epsilon\big(b\ln2 + \ln\frac1\delta\big)$ examples suffice. A short rule that fits the data is likely to be right on new data.`,
      },
      {
        title: "Infinite classes and VC dimension",
        body: T`For thresholds, intervals or halfplanes, $|\mathcal H|$ is infinite and the union bound has nothing to count. The fix comes from $\epsilon$-nets. The **error region** of a hypothesis, the set $\{x : h(x) \ne c(x)\}$, has weight $\operatorname{err}(h)$, and a consistent hypothesis has no example in its error region. So the learner is safe exactly when the examples hit every error region of weight $\epsilon$ or more, which means they form an $\epsilon$-net for the error regions. Those regions have VC dimension $O(d)$, so $O\big(\frac1\epsilon\big(d\log\frac1\epsilon + \log\frac1\delta\big)\big)$ examples suffice.

        The VC dimension is also a lower bound. If $d$ points are shattered, put the distribution on them. A learner that hasn't seen one of the points can only guess its label, so it needs to see most of them, and that takes about $\frac d\epsilon$ examples when they carry little weight. A class with infinite VC dimension can't be PAC-learned at all.`,
      },
      {
        title: "When no rule is perfect",
        body: T`In the **agnostic** setting the labelled examples come from any distribution on $X \times \{0, 1\}$, and the goal is error within $\epsilon$ of the best hypothesis in $\mathcal H$. A consistent hypothesis may not exist, so the learner picks the one with the fewest mistakes on the examples, which is called **empirical risk minimization**.

        That works when every hypothesis's error rate on the examples is within $\frac\epsilon2$ of its true error. For one hypothesis, Hoeffding bounds the chance of a bigger gap by $2e^{-2m(\epsilon/2)^2} = 2e^{-m\epsilon^2/2}$, and a union bound over $\mathcal H$ gives $m = \frac2{\epsilon^2}\ln\frac{2|\mathcal H|}{\delta}$. The square is the price of noise. Without a perfect rule you have to estimate error rates, not just catch mistakes, and telling $10\%$ from $11\%$ takes thousands of examples.`,
      },
      {
        title: "Boosting a weak learner",
        body: T`A **weak learner** only beats guessing. On any weighting of the examples it returns a hypothesis with weighted error at most $\frac12 - \gamma$. **AdaBoost** keeps a weight on each example, calls the weak learner, and then raises the weights of the examples it got wrong, by a factor that depends on how accurate it was. After $T$ rounds it outputs a weighted majority vote of the weak hypotheses.

        Its error on the training examples is at most $e^{-2\gamma^2T}$. With $\gamma = 0.1$, $230$ rounds bring it to about $1\%$. This is multiplicative weights with the examples as experts, and it shows that weak and strong PAC learning are the same thing. How well the vote does on new data is a separate question, answered by the VC dimension of weighted votes or by margins.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>The guarantee is for every distribution.</b> The number of examples can't depend on $D$, even though the error is measured on $D$.</li>
          <li><b>Training error isn't test error.</b> No mistakes on the examples says little unless $m$ is large compared with $\ln|\mathcal H|$ or the VC dimension.</li>
          <li><b>Realizable and agnostic differ by a square.</b> It's $\frac1\epsilon$ when a perfect rule exists and $\frac1{\epsilon^2}$ when it doesn't.</li>
          <li><b>Few examples doesn't mean easy.</b> Sample complexity and running time are separate. Finding a consistent hypothesis can be NP-hard even when few examples are needed.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Learning an interval",
      caption: T`The hidden target labels a point $1$ when it falls in the shaded interval. Examples are uniform on $[0, 1]$, and the learner outputs the tightest interval around the positive ones, so it can only err on the two red gaps at the ends of the target. The chart averages the error over $300$ fresh samples for each $m$ and compares it with $\frac2m\ln\frac2\delta$, the error that the analysis guarantees with probability $1 - \delta$ for $\delta = 5\%$.`,
      mount(el) {
        let m = 20, seed = 1, a = 0.3, b = 0.7, xs = [];
        const r = makeRng();
        controls(el, [
          { id: "m", type: "range", label: "examples m", min: 2, max: 500, log: true, int: true, value: m, fmt: (v) => String(Math.round(v)) },
          { id: "go", type: "button", label: "New sample", onClick: () => { seed++; draw(); } },
          { id: "tg", type: "button", label: "New target", primary: true, onClick: () => { const len = 0.15 + 0.5 * r(); a = r() * (1 - len); b = a + len; curve(); draw(); } },
        ], (v) => { m = Math.round(v.m); draw(); });
        const box = div(el, "");
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", "0 0 520 96");
        svg.setAttribute("class", "pic");
        box.appendChild(svg);
        const st = stats(el, [{ id: "e", label: "Error of this hypothesis" }, { id: "g", label: "Guarantee at 95%" }]);
        const c = chart(el, { height: 210, x: { min: 2, max: 512, log: true }, y: { min: 0, max: 1 }, series: [] });
        function curve() {
          const ms = [2, 4, 8, 16, 32, 64, 128, 256, 512], rr = makeRng(7), avg = [];
          for (const k of ms) {
            let tot = 0;
            for (let trial = 0; trial < 300; trial++) { const pts = Array.from({ length: k }, () => rr()); tot += errorOf(learnInterval(pts, a, b), a, b); }
            avg.push([k, tot / 300]);
          }
          const top = Math.max(0.05, avg[0][1] * 1.1);
          c.update({
            x: { min: 2, max: 512, log: true, label: "examples m", name: "m", int: true },
            y: { min: 0, max: top, label: "error" },
            series: [
              { label: "average error", color: "var(--s1)", type: "dots", data: avg },
              { label: "95% guarantee", color: "var(--ink-3)", dash: "5 4", data: ms.map((k) => [k, Math.min(top, (2 / k) * Math.log(40))]) },
            ],
          });
        }
        function draw() {
          const rs = makeRng(seed * 7919);
          xs = Array.from({ length: m }, () => rs());
          const h = learnInterval(xs, a, b), err = errorOf(h, a, b);
          const X = (v) => 10 + v * 500;
          let s = `<line x1="10" y1="60" x2="510" y2="60" style="stroke:var(--ink-3);stroke-width:1.5"/>`;
          s += `<rect x="${X(a)}" y="28" width="${X(b) - X(a)}" height="44" rx="4" style="fill:color-mix(in srgb, var(--s2) 16%, transparent);stroke:var(--s2);stroke-width:1.5"/>`;
          if (h) {
            s += `<rect x="${X(h[0])}" y="36" width="${Math.max(1, X(h[1]) - X(h[0]))}" height="28" rx="3" style="fill:color-mix(in srgb, var(--s1) 30%, transparent);stroke:var(--s1);stroke-width:1.5"/>`;
            s += `<rect x="${X(a)}" y="76" width="${X(h[0]) - X(a)}" height="6" style="fill:var(--bad)"/><rect x="${X(h[1])}" y="76" width="${X(b) - X(h[1])}" height="6" style="fill:var(--bad)"/>`;
          } else s += `<rect x="${X(a)}" y="76" width="${X(b) - X(a)}" height="6" style="fill:var(--bad)"/>`;
          for (const x of xs) {
            const pos = x >= a && x <= b;
            s += `<circle cx="${X(x).toFixed(1)}" cy="${pos ? 50 : 18}" r="3.4" style="fill:${pos ? "var(--s1)" : "var(--card)"};stroke:${pos ? "var(--s1)" : "var(--ink-3)"};stroke-width:1.4"/>`;
          }
          s += `<text x="10" y="94" style="font-size:11px;fill:var(--ink-3)">0</text><text x="510" y="94" text-anchor="end" style="font-size:11px;fill:var(--ink-3)">1</text>`;
          svg.innerHTML = s;
          st.update({ e: `${fmt(100 * err, 3)}%`, g: `${fmt(Math.min(100, (200 / m) * Math.log(40)), 3)}%` });
        }
        curve();
        draw();
      },
    },
    thumbs: [
      T`To bound sample complexity, ask how likely a bad hypothesis is to survive the examples, then union-bound over the bad ones, or over what they can do on the sample.`,
      T`$\ln|\mathcal H|$ and the VC dimension measure the same thing, how much freedom the class has to fit noise.`,
      T`When a perfect rule exists, pay $\frac1\epsilon$. When it doesn't, pay $\frac1{\epsilon^2}$.`,
      "When finding a good hypothesis is hard, try a richer hypothesis class, or combine weak hypotheses by boosting.",
    ],
    uses: [
      T`<b>Machine learning theory.</b> Generalization bounds for classifiers start from these counting arguments, and modern ones replace $\ln|\mathcal H|$ by norms, margins or compression.`,
      T`<b>Boosting in practice.</b> AdaBoost and its descendants, gradient-boosted trees, are among the most accurate methods on tabular data.`,
      T`<b>Cryptography.</b> Functions that are easy to compute but hard to learn are what pseudorandomness is made of, and lattice-based cryptography rests on the hardness of learning with errors.`,
      T`<b>Complexity.</b> Learning algorithms for circuit classes like $\mathsf{AC}^0$ come from Fourier analysis, and lower bounds against learning come from cryptography.`,
    ],
    refs: [
      { title: "Understanding Machine Learning", by: "Shai Shalev-Shwartz and Shai Ben-David", year: 2014, url: "https://www.cs.huji.ac.il/~shais/UnderstandingMachineLearning/", note: T`Chapters 2 to 6 build PAC learning, agnostic learning and the VC dimension step by step, and chapter 10 covers boosting.` },
      { title: "An Introduction to Computational Learning Theory", by: "Michael Kearns and Umesh Vazirani", year: 1994, note: T`A short classic that starts from learning rectangles and covers Occam's razor, VC dimension, weak learning and hardness.` },
    ],
  },

  problems: [
    {
      id: "threshold",
      title: "Learning a threshold",
      level: 1,
      prompt: () => T`The class is the thresholds $c_t(x) = \one[x \ge t]$ on $[0, 1]$, and examples come from a continuous distribution. The learner outputs any threshold consistent with the examples, anywhere between the largest negative example and the smallest positive one. With $\epsilon = \delta = 1\%$, how many examples guarantee error at most $\epsilon$?`,
      answer: {
        type: "number", approx: true, value: () => 100 * Math.log(200),
        traps: [{ value: () => 100 * Math.log(100), say: "That's for a learner that always takes the smallest positive example, which can only err on one side." }],
      },
      hints: [
        T`This learner can err on either side of $t$. Look at the stretch of weight $\epsilon$ just above $t$ and the one just below.`,
        T`If both stretches contain an example, the error is at most $\epsilon$. Each is missed with probability at most $e^{-\epsilon m}$, so solve $2e^{-\epsilon m} = \delta$.`,
      ],
      solution: () => T`The learned threshold lies between the largest negative and smallest positive example, so it errs only on a stretch next to $t$ that contains no example. If the stretches of weight $\epsilon$ on each side of $t$ both contain an example, the error is at most $\epsilon$. Each is missed with probability at most $e^{-\epsilon m}$, so $m = \frac1\epsilon\ln\frac2\delta = 100\ln200 \approx ${N(100 * Math.log(200), 3)}$.`,
      takeaway: T`For thresholds, about $\frac1\epsilon\ln\frac1\delta$ examples suffice, with no dependence on how many thresholds there are.`,
      followups: [
        {
          id: "threshold-delta",
          title: "Near certainty",
          teaser: "What does a tiny failure probability cost?",
          level: 2,
          prompt: () => T`Keep $\epsilon = 1\%$ but ask for failure probability $\delta = 10^{-6}$. How many examples now?`,
          answer: { type: "number", approx: true, value: () => 100 * Math.log(2e6) },
          hints: [T`It's still $\frac1\epsilon\ln\frac2\delta$.`],
          solution: () => T`$100\ln(2\times10^6) \approx ${N(100 * Math.log(2e6), 3)}$, under three times as many as for $\delta = 1\%$. Confidence enters through a logarithm, so near certainty is cheap. Accuracy is what costs, since halving $\epsilon$ doubles the count.`,
          takeaway: T`$\delta$ costs $\ln\frac1\delta$, while $\epsilon$ costs $\frac1\epsilon$.`,
        },
      ],
    },

    {
      id: "conjunctions",
      title: "Learning a conjunction",
      level: 2,
      prompt: () => T`The class is all conjunctions of literals over $30$ Boolean variables, such as $x_2 \land \lnot x_7 \land x_{19}$. A learner outputs any conjunction consistent with the examples. With $\epsilon = 10\%$ and $\delta = 5\%$, how many examples does the bound for finite classes ask for?`,
      answer: {
        type: "number", approx: true, value: () => 10 * (30 * Math.log(3) + Math.log(20)),
        traps: [{ value: () => 10 * (30 * Math.log(2) + Math.log(20)), say: "That counts only conjunctions without negated variables." }],
      },
      hints: [T`Each variable can appear plainly, negated or not at all. How many conjunctions is that?`, T`$|\mathcal H| = 3^{30}$, so compute $\frac1{0.1}\big(30\ln3 + \ln20\big)$.`],
      solution: () => T`There are $3^{30}$ conjunctions, so $m = 10\big(30\ln3 + \ln20\big) \approx 10(33.0 + 3.0) \approx ${N(10 * (30 * Math.log(3) + Math.log(20)), 3)}$. A few hundred examples suffice for a class with over $10^{14}$ members, because the bound only pays the logarithm of its size.`,
      takeaway: T`A finite class costs $\ln|\mathcal H|$ examples per unit of $\frac1\epsilon$, so even huge classes are cheap.`,
      followups: [
        {
          id: "occam",
          title: "Occam's razor",
          teaser: "Short rules generalize.",
          level: 2,
          prompt: () => T`A learner always outputs a rule that fits the examples and can be written in at most $1000$ bits. With $\epsilon = \delta = 1\%$, how many examples are enough?`,
          answer: { type: "number", approx: true, value: () => 100 * (1000 * Math.log(2) + Math.log(100)) },
          hints: [T`There are at most $2^{1000}$ rules of that length, so $\ln|\mathcal H| \le 1000\ln2$.`],
          solution: () => T`$100\big(1000\ln2 + \ln100\big) \approx ${N(100 * (1000 * Math.log(2) + Math.log(100)), 3)}$. The number of examples grows with the length of the description, not with how the rules were chosen. That's the content of Occam's razor.`,
          takeaway: T`Rules of $b$ bits need about $\frac{b}{\epsilon}$ examples.`,
        },
      ],
    },

    {
      id: "agnostic",
      title: "When no rule is perfect",
      level: 2,
      prompt: () => T`A class has $1000$ hypotheses, and none of them is perfect. You want every hypothesis's error rate on the examples to be within $5\%$ of its true error, with failure probability $\delta = 5\%$. Hoeffding bounds one hypothesis's chance of a bigger gap by $2e^{-2m(0.05)^2}$. With a union bound, how many examples?`,
      answer: {
        type: "number", approx: true, value: () => Math.log(2 * 1000 / 0.05) / (2 * 0.0025),
        traps: [{ value: () => 10 * (Math.log(1000) + Math.log(20)), say: "That's the bound for when some hypothesis is perfect. Here you have to estimate error rates." }],
      },
      hints: [T`Solve $1000\cdot2e^{-2m(0.05)^2} = 0.05$.`],
      solution: () => T`$m = \frac{\ln(40000)}{2\cdot0.0025} \approx \frac{10.6}{0.005} \approx ${N(Math.log(40000) / 0.005, 3)}$. Then the hypothesis with the fewest mistakes on the examples is within $10\%$ of the best one in the class. That's twenty times the hundred or so examples the realizable case needs, because without a perfect rule you have to measure error rates rather than just catch mistakes.`,
      takeaway: T`Agnostic learning pays $\frac1{\epsilon^2}$ instead of $\frac1\epsilon$.`,
    },

    {
      id: "rectangles",
      title: "Learning a rectangle",
      level: 3,
      prompt: () => T`The class is axis-aligned rectangles in the plane, and a point is labelled $1$ when it lies inside the target rectangle. The learner outputs the smallest rectangle containing all the positive examples. With $\epsilon = \delta = 1\%$ and any distribution, how many examples guarantee error at most $\epsilon$?`,
      answer: {
        type: "number", approx: true, value: () => 400 * Math.log(400),
        traps: [{ value: () => 100 * Math.log(100), say: "That handles one side of the target. The learned rectangle can fall short on any of four sides." }],
      },
      hints: [
        "The learned rectangle sits inside the target. Where can it be wrong?",
        T`For each side of the target, take the strip running inward from that side that has weight $\frac\epsilon4$. If every strip contains an example, the error region lies inside the four strips.`,
        T`Each strip is missed with probability at most $e^{-\epsilon m/4}$. Solve $4e^{-\epsilon m/4} = \delta$.`,
      ],
      solution: () => T`The learned rectangle is inside the target, so it errs only on the frame between them. Grow a strip of weight $\frac\epsilon4$ inward from each side of the target. If each strip contains a positive example, the learned rectangle reaches into every strip, so the frame lies inside the four strips and has weight at most $\epsilon$. A strip is missed with probability at most $(1 - \frac\epsilon4)^m \le e^{-\epsilon m/4}$, so $4e^{-\epsilon m/4} \le \delta$ needs $m = \frac4\epsilon\ln\frac4\delta = 400\ln400 \approx ${N(400 * Math.log(400), 3)}$. This is the first example in Kearns and Vazirani's book, and it works for every distribution at once.`,
      takeaway: T`Split the error budget over the ways a hypothesis can go wrong, and make sure each piece is hit.`,
      followups: [
        {
          id: "boxes",
          title: "Boxes in ten dimensions",
          teaser: "More sides, more strips.",
          level: 2,
          prompt: () => T`Now learn axis-aligned boxes in $\R^{10}$ the same way, with $\epsilon = \delta = 1\%$. How many examples?`,
          answer: { type: "number", approx: true, value: () => 2000 * Math.log(2000) },
          hints: [T`A box in $\R^{10}$ has $20$ faces, so use $20$ strips of weight $\frac\epsilon{20}$.`],
          solution: () => T`With $20$ strips, $20e^{-\epsilon m/20} \le \delta$ needs $m = \frac{20}\epsilon\ln\frac{20}\delta = 2000\ln2000 \approx ${N(2000 * Math.log(2000), 3)}$. The count grows like the VC dimension $2k$ times a logarithm, as the general theory predicts.`,
          takeaway: T`Boxes in $\R^k$ need about $\frac{2k}{\epsilon}\ln\frac{2k}\delta$ examples.`,
        },
      ],
    },

    {
      id: "dnf",
      title: "When fitting is hard",
      level: 2,
      prompt: () => T`Finding a $3$-term DNF, an OR of three conjunctions, that is consistent with given examples is NP-hard. Yet $3$-term DNF targets can be PAC-learned in polynomial time. How?`,
      answer: {
        type: "choice",
        options: () => ["Learn a 3-CNF instead, which can express every 3-term DNF", "Take more examples, so that a consistent 3-term DNF becomes easy to find", "Only learn under the uniform distribution", "Output the more common label"],
        correct: () => 0,
        why: [null, "More data doesn't make the search easier. The hardness is computational, not statistical.", "That changes the problem. PAC learning has to work for every distribution.", T`That can have error close to $\tfrac12$, not $\epsilon$.`],
      },
      hints: [T`Distribute $T_1 \lor T_2 \lor T_3$ over the literals of the three terms. What kind of formula do you get?`, "Treat each possible clause of three literals as a new variable. Then the target is a conjunction of them."],
      solution: () => T`Distributing gives $T_1 \lor T_2 \lor T_3 = \bigwedge_{u \in T_1,\, v \in T_2,\, w \in T_3}(u \lor v \lor w)$, a $3$-CNF. Treat each of the at most $(2n)^3$ possible clauses as a variable, and the target becomes a conjunction of them, which the elimination algorithm for conjunctions learns from polynomially many examples. The output is a $3$-CNF, not a $3$-term DNF, but PAC learning only asks for low error. Pitt and Valiant showed this gap, and it's why learning with a richer hypothesis class is often the way around hardness.`,
      takeaway: "Proper learning can be NP-hard while learning with a richer hypothesis class is easy.",
    },
  ],
};
