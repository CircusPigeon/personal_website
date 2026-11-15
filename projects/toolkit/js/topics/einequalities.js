import { choose, rng as makeRng } from "../num.js?v=4e31681f51bf";
import { pow10, fromLog10 } from "../viz/tails.js?v=4e31681f51bf";
import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { curves, pairedBars } from "../viz/pics.js?v=4e31681f51bf";
import { controls, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;

function secretary(n, r) {
  if (r === 0) return 1 / n;
  let s = 0;
  for (let i = r + 1; i <= n; i++) s += 1 / (i - 1);
  return (r / n) * s;
}
function bestSecretary(n) {
  let best = 0, br = 0;
  for (let r = 0; r < n; r++) { const v = secretary(n, r); if (v > best) { best = v; br = r; } }
  return { r: br, p: best };
}

export default {
  id: "einequalities",
  name: T`Inequalities with $e$ (and friends)`,
  short: "e & inequalities",
  area: "asym",
  blurb: T`$1 + x \le e^x$ and its relatives, plus AM–GM, Cauchy–Schwarz and Jensen. The inequalities that close most proofs.`,
  seeAlso: ["growth", "chernoff", "markov"],
  learn: {
    intro: T`Probabilistic arguments keep producing products like $\prod_i(1 - p_i)$ and powers like $(1 - p)^k$. One inequality turns all of them into exponentials, where they are easy to compare and invert,
    $$1 + x \le e^x \quad\text{for all real } x.$$
    So $(1-p)^k \le e^{-pk}$, which means $k = \frac1p\ln\frac1\delta$ independent tries at success probability $p$ fail with probability at most $\delta$. In the other direction, $1 - x \ge e^{-x - x^2}$ for $0 \le x \le \tfrac12$ shows this is tight when $p$ is small.

    A second family closes the rest of the gaps, and it comes from convexity. A function is **convex** if its graph lies below every chord, like $x^2$ or $e^x$. **Jensen** says $\E[f(X)] \ge f(\E[X])$ for convex $f$. With $f(x) = x^2$ it says $\E[X^2] \ge \E[X]^2$, which is the statement that a variance is never negative. **AM–GM**, the inequality between arithmetic and geometric means, and **Cauchy–Schwarz** are special cases too. Together they turn statements about averages into statements about extremes, and they power the classic bounds of extremal graph theory.`,
    facts: [
      { name: "The exponential inequality", tex: T`$$1 + x \le e^x, \qquad 1 - x \ge e^{-x - x^2}\ \ (0 \le x \le \tfrac12), \qquad \ln(1+x) \le x$$`, when: "The tangent line lies below a convex function." },
      { name: T`The $1/e$ sandwich`, tex: T`$$\Big(1 - \frac1n\Big)^n \le \frac1e \le \Big(1 - \frac1n\Big)^{n-1}, \qquad \Big(1 + \frac xn\Big)^n \uparrow e^x$$`, when: T`"Something with probability $1/n$, tried $n$ times, never happens" has probability about $1/e$.` },
      { name: "Factorials and binomials", tex: T`$$\Big(\frac ne\Big)^n \le n! \le e\sqrt n\Big(\frac ne\Big)^n, \qquad \Big(\frac nk\Big)^k \le \binom nk \le \Big(\frac{en}k\Big)^k$$` },
      { name: "Convexity", tex: T`$$\E[f(X)] \ge f(\E[X]) \text{ for convex } f, \qquad \frac{x_1 + \dots + x_n}{n} \ge \sqrt[n]{x_1\cdots x_n}, \qquad \Big(\sum a_ib_i\Big)^2 \le \sum a_i^2\sum b_i^2$$`, when: "These are Jensen, AM–GM and Cauchy–Schwarz." },
    ],
    sections: [
      {
        title: "Worked example, how many repetitions?",
        body: T`A randomized primality test wrongly says "prime" with probability at most $\tfrac14$ per run. How many independent runs push the error below $10^{-9}$?

        <ul>
          <li><b>Exactly.</b> $(1/4)^k \le 10^{-9}$ needs $k \ge 9\log_4 10 \approx 15$.</li>
          <li><b>With $1 - p \le e^{-p}$.</b> Each run succeeds with probability $p = \tfrac34$, so $(1 - p)^k \le e^{-3k/4}$, which is below $10^{-9}$ once $k \ge \frac{9\ln 10}{0.75} \approx 28$.</li>
        </ul>

        The bound nearly doubled the count. That is expected, because $1 - p \le e^{-p}$ is only tight for small $p$, and here $p = \tfrac34$. When the per-run success probability is a constant, compute $(1-p)^k$ directly. When it is small, like the chance $1/\binom n2$ that one run of Karger's random contraction algorithm finds a given minimum cut, the exponential form is essentially exact and much easier to invert.`,
      },
      {
        title: T`How tight is $1 - p \le e^{-p}$?`,
        body: T`For small $p$, $1 - p = e^{-p - p^2/2 - p^3/3 - \cdots}$, so $(1-p)^k = e^{-pk(1 + p/2 + \cdots)}$. The bound loses a factor $e^{-kp^2/2}$, which is negligible exactly when $kp^2 \ll 1$. In the typical use, $k \approx \frac1p\ln\frac1\delta$, so that means $p\ln\frac1\delta \ll 1$. It is fine for rare events and wasteful when $p$ is a constant like $\tfrac12$, where $(1/2)^k$ is much smaller than $e^{-k/2}$.`,
      },
      {
        title: "Where it comes from, and how it's used",
        body: T`$e^x$ is convex, and its tangent line at $x = 0$ is $1 + x$, so the curve lies above the line everywhere. That's the whole proof of $1 + x \le e^x$, and it's why the bound is tight near $x = 0$ and loose away from it.

        The standard use pairs it with a union bound. Throw $k$ balls into $n$ bins. A given bin stays empty with probability $(1 - \frac1n)^k \le e^{-k/n}$, so the chance that some bin is empty is at most $ne^{-k/n}$. Setting that to $\delta$ gives $k = n\ln\frac n\delta$, the coupon collector bound, with no need for the exact distribution. The same three steps prove most "with high probability" statements. Bound the failure of one item by an exponential, take a union over all items, and solve for the parameter.`,
      },
      {
        title: T`Why $\frac1e$ keeps appearing`,
        body: T`Suppose $n$ independent trials each succeed with probability $\frac1n$. All of them fail with probability $(1 - \frac1n)^n$, which the exponential inequality puts below $\frac1e$. So at least one succeeds with probability at least $1 - \frac1e \approx 0.63$. The same calculation appears in many disguises.

        <ul>
          <li>After $n$ balls go into $n$ bins, each bin stays empty with probability about $\frac1e$, so about $37\%$ of the bins are empty.</li>
          <li>A random permutation has no fixed point with probability about $\frac1e$.</li>
          <li>Sampling each element at rate $\frac1k$ hits a given set of size $k$ with probability at least $1 - \frac1e$.</li>
        </ul>

        This gives a rule of thumb for anything with success probability $p$ per try. About $\frac1p$ tries give you a constant chance, and each further $\frac1p$ tries shrink the failure probability by another factor of $e$. So $\frac1p\ln\frac1\delta$ tries bring the failure probability down to $\delta$.`,
      },
      {
        title: "Which way does it point?",
        body: T`<ul>
          <li><b>$1 + x \le e^x$ only gives upper bounds on products.</b> It shows $(1-p)^k$ is small. To show a probability is <i>at least</i> something, use $1 - x \ge e^{-x - x^2}$ for $x \le \tfrac12$, or $1 - e^{-x} \ge x/2$ for $x \le 1$.</li>
          <li><b>Jensen for concave functions flips.</b> $\E[\ln X] \le \ln\E[X]$ and $\E[\sqrt X] \le \sqrt{\E[X]}$.</li>
          <li><b>AM–GM needs nonnegative numbers.</b> With signs allowed the geometric mean isn't even defined.</li>
          <li><b>Equality cases tell you whether a bound is tight.</b> Jensen and AM–GM are equalities exactly when everything is equal, and Cauchy–Schwarz when the vectors are parallel.</li>
        </ul>`,
      },
    ],
    playground: {
      title: T`$e^{-x}$ and its friends`,
      caption: T`On the left, $e^{-x}$ with its tangent-line lower bound $1 - x$ and the upper bound $1 - x + x^2/2$, on $[0, 1.5]$. On the right, $(1 - 1/n)^n$ and $(1 - 1/n)^{n-1}$ squeeze $1/e$ from both sides as $n$ grows.`,
      mount(el) {
        const row = div(el, "viz-row");
        const L = div(row, ""), R = div(row, "");
        div(L, "viz-caption", "Bounds on e^(−x)");
        div(R, "viz-caption", "(1 − 1/n)^n → 1/e");
        const xs = [];
        for (let x = 0; x <= 1.5001; x += 0.01) xs.push(+x.toFixed(3));
        chart(L, {
          height: 230,
          x: { min: 0, max: 1.5, label: "x", name: "x" },
          y: { min: -0.5, max: 1.05 },
          series: [
            { label: "e^(−x)", color: "var(--s1)", width: 2.5, data: xs.map((x) => [x, Math.exp(-x)]) },
            { label: "1 − x", color: "var(--s2)", data: xs.map((x) => [x, 1 - x]) },
            { label: "1 − x + x²/2", color: "var(--s3)", data: xs.map((x) => [x, 1 - x + (x * x) / 2]) },
          ],
        });
        const ns = [];
        for (let n = 2; n <= 60; n++) ns.push(n);
        chart(R, {
          height: 230,
          x: { min: 2, max: 60, label: "n", name: "n", int: true },
          y: { min: 0.2, max: 0.55 },
          series: [
            { label: "(1 − 1/n)^(n−1)", color: "var(--s2)", data: ns.map((n) => [n, Math.pow(1 - 1 / n, n - 1)]) },
            { label: "(1 − 1/n)^n", color: "var(--s1)", data: ns.map((n) => [n, Math.pow(1 - 1 / n, n)]) },
          ],
          marks: [{ type: "hline", y: 1 / Math.E, label: "1/e ≈ 0.368", color: "var(--ink-3)" }],
        });
      },
    },
    thumbs: [
      T`To find how many tries make failure at most $\delta$, note $(1-p)^k \le e^{-pk} \le \delta$ once $k \ge \frac1p\ln\frac1\delta$.`,
      T`To show a probability is at least something, use $1 - x \ge e^{-x - x^2}$ or $1 - e^{-x} \ge x/2$ for $x \le 1$.`,
      T`An average of convex things is at least the convex thing of the average. Sums of squares of degrees, entropies and log-likelihoods all work this way.`,
      T`"Typical" and "average" can differ wildly for products. $\E[\prod X_i] = \prod\E[X_i]$, but what you actually see is governed by $\E[\log\prod X_i] = \sum\E[\log X_i]$.`,
    ],
    uses: [
      T`<b>Karger's min cut.</b> $\binom n2\ln n$ repetitions of an algorithm that succeeds with probability $1/\binom n2$.`,
      T`<b>Random sampling.</b> $O(\frac1\eps\log\frac1\delta)$ samples hit an $\eps$-fraction set, which is the idea behind $\eps$-nets in learning theory.`,
      T`<b>Extremal graph theory.</b> Mantel, Turán and Kővári–Sós–Turán all follow from Cauchy–Schwarz on degrees.`,
      T`<b>Online algorithms and secretary problems.</b> The $1/e$ threshold rule.`,
    ],
    refs: [
      { title: "The Cauchy–Schwarz Master Class", by: "J. Michael Steele", year: 2004, note: T`A whole book on Cauchy–Schwarz, AM–GM and Jensen, built around problems, with the equality cases explained.` },
      { title: "Probability and Computing", by: "Michael Mitzenmacher and Eli Upfal", year: 2017, note: T`Chapter 2 proves Jensen's inequality, and the bounds in chapters 4 and 5 show the exponential inequality at work.` },
      { title: "Useful Inequalities", by: "László Kozma", year: 2023, url: "https://www.lkozma.net/inequalities_cheat_sheet/", note: T`A two-page sheet of standard inequalities, handy for looking one up.` },
    ],
  },

  problems: [
    {
      id: "witness",
      title: "Sampling for a witness",
      level: 1,
      gen: (r) => ({ p: r.pick([0.01, 0.001]), d: r.pick([6, 9]) }),
      prompt: (p) => T`A $${p.p}$ fraction of inputs are "witnesses" (say, for compositeness). How many independent uniform samples guarantee that you find a witness with probability at least $1 - 10^{-${p.d}}$? Use $1 - p \le e^{-p}$.`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => Math.log(10 ** p.d) / p.p },
      hints: [
        T`All $k$ samples miss with probability $(1 - p)^k \le e^{-pk}$.`,
        (p) => T`Solve $e^{-${p.p}k} = 10^{-${p.d}}$, using $\ln 10 \approx 2.30$.`,
      ],
      solution: (p) => T`$(1-p)^k \le e^{-pk} \le 10^{-${p.d}}$ once $k \ge \frac{${p.d}\ln 10}{${p.p}} \approx ${N(Math.log(10 ** p.d) / p.p)}$. The pattern is $\frac1p\ln\frac1\delta$, inversely proportional to the density and logarithmic in the confidence.`,
      takeaway: T`$\frac1p\ln\frac1\delta$ samples hit a $p$-dense set with probability $1 - \delta$.`,
      followups: [
        {
          id: "witness-waste",
          title: "How much did the bound waste?",
          teaser: "How many samples does the exact calculation need?",
          level: 1,
          prompt: () => T`Compared with the exact requirement $(1 - p)^k \le \delta$, the bound $1 - p \le e^{-p}$ made you take`,
          answer: { type: "choice", options: () => ["less than 1% more samples than necessary", "about 10% more", "about twice as many", T`about $1/p$ times as many`], correct: () => 0, why: [null, T`Compute the ratio $\frac{-\ln(1-p)}{p}$ for $p = 0.01$.`, T`The bound is very tight for small $p$.`, T`The bound is very tight for small $p$.`] },
          hints: [
            T`The exact requirement is $k \ge \frac{\ln(1/\delta)}{-\ln(1-p)}$, against $\frac{\ln(1/\delta)}{p}$ from the bound.`,
            T`So the ratio is $\frac{-\ln(1-p)}{p}$, and $-\ln(1 - p) = p + p^2/2 + \cdots$.`,
          ],
          solution: (p) => T`The exact requirement is $k \ge \frac{\ln(1/\delta)}{-\ln(1-p)}$, and $-\ln(1 - p) = p + p^2/2 + \cdots$, so the ratio is $1 + p/2 + \cdots$. Here it is $${N(-Math.log(1 - p.p) / p.p, 4)}$, about $${N((100 * (-Math.log(1 - p.p) / p.p - 1)), 2)}\%$ extra. For small $p$, $1 - p \le e^{-p}$ costs essentially nothing.`,
          takeaway: T`$1 - p \approx e^{-p}$, with a multiplicative error of about $1 + p/2$ in the exponent.`,
        },
      ],
    },

    {
      id: "karger",
      title: "Repeating Karger's algorithm",
      level: 2,
      gen: (r) => ({ n: r.pick([50, 100, 1000]) }),
      prompt: (p) => T`One run of Karger's random-contraction algorithm on an $n$-vertex graph returns a particular minimum cut with probability at least $1/\binom n2$. For $n = ${p.n}$, how many independent runs make the probability of never finding it at most $1/n$?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => choose(p.n, 2) * Math.log(p.n) },
      hints: [
        T`All $k$ runs miss it with probability $(1 - 1/\binom n2)^k \le e^{-k/\binom n2}$.`,
        T`Set $e^{-k/\binom n2} = 1/n$ and take logs.`,
      ],
      solution: (p) => T`$e^{-k/\binom n2} \le 1/n$ needs $k \ge \binom{n}{2}\ln n = ${N(choose(p.n, 2))}\cdot ${N(Math.log(p.n), 4)} \approx ${N(choose(p.n, 2) * Math.log(p.n))}$. Each run takes $O(n^2)$ time, so the total is $O(n^4\log n)$. The recursive Karger–Stein version brings this to $O(n^2\log^3 n)$ by sharing the early contractions, which are the ones unlikely to go wrong.`,
      takeaway: T`With success probability $p$ per run, $\frac1p\ln\frac1\delta$ runs suffice.`,
      followups: [
        {
          id: "mincuts",
          title: "How many minimum cuts can a graph have?",
          teaser: "The same success probability bounds something structural.",
          level: 2,
          prompt: (p) => T`Every particular minimum cut is output by one run with probability at least $1/\binom n2$, and different cuts are different outputs. So a graph has at most $\binom n2$ minimum cuts. For the cycle $C_{${p.n}}$, how many minimum cuts are there?`,
          answer: { type: "number", int: true, value: (p) => choose(p.n, 2) },
          hints: [
            T`A minimum cut of a cycle removes exactly $2$ edges. Which pairs of edges work?`,
            T`Removing any two edges splits a cycle into two arcs, and no single edge does.`,
          ],
          solution: (p) => T`Any $2$ of the $${p.n}$ edges disconnect the cycle into two arcs, and no single edge does, so there are $\binom{${p.n}}{2} = ${N(choose(p.n, 2))}$ minimum cuts. The bound from the algorithm's analysis is exactly tight. A probabilistic argument proved a purely combinatorial fact, because the events "the run outputs cut $C$" are disjoint, so their probabilities sum to at most $1$.`,
          takeaway: T`Disjoint events with probability at least $q$ each number at most $1/q$.`,
        },
      ],
    },

    {
      id: "secretary",
      title: "The secretary problem",
      level: 2,
      prompt: () => T`$n$ candidates arrive in random order. You see their relative ranks and must hire or reject each on the spot. The strategy is to reject the first $r$ candidates, then hire the first one better than all of them. With $r = xn$, the success probability is about $x\ln(1/x)$ for large $n$. What is the best possible success probability as $n \to \infty$?`,
      answer: { type: "number", approx: true, tol: 0.003, value: () => 1 / Math.E },
      hints: [
        T`Maximize $f(x) = x\ln(1/x) = -x\ln x$. Its derivative is $f'(x) = -\ln x - 1$.`,
        T`Setting $f'(x) = 0$ gives $x = 1/e$. Evaluate $f$ there.`,
      ],
      solution: () => T`$f'(x) = -\ln x - 1 = 0$ at $x = 1/e$, where $f(1/e) = 1/e \approx 0.368$. So skip the first $37\%$, then take the next record. The formula $x\ln(1/x)$ comes from the rule succeeding when the best candidate is at some position $i > r$ and the best of the first $i - 1$ is among the first $r$. That has probability $\frac1n\sum_{i>r}\frac{r}{i-1} \approx x\int_x^1\frac{dt}{t}$.`,
      takeaway: T`Skip $n/e$ candidates, then take the next best-so-far, and the success probability tends to $1/e$.`,
      followups: [
        {
          id: "secretary-nobody",
          title: "Nobody hired",
          teaser: "How often does the rule never pick anyone?",
          level: 1,
          prompt: () => T`With the optimal rule and large $n$, what is the probability that you reach the end without hiring anyone?`,
          answer: { type: "number", approx: true, tol: 0.003, value: () => 1 / Math.E, traps: [{ value: () => 1 - 1 / Math.E, say: "That's the chance of failing in some way. Failing can also mean hiring someone who isn't the best." }] },
          hints: [
            T`After the first $r$, you hire anyone who beats all of them. When does nobody later beat all of the first $r$?`,
            T`Exactly when the overall best is among the first $r$.`,
          ],
          solution: () => T`Nobody is hired exactly when the best candidate of all is among the $r$ you rejected, because then no later candidate beats all of them, and otherwise the best one certainly does. That happens with probability $r/n \to 1/e \approx 0.368$. So the $1 - 2/e \approx 0.26$ left over is the chance of hiring someone who isn't the best. The chart shows the exact success probability for $n = 100$, where the best choice is $r = ${bestSecretary(100).r}$ and $100/e \approx 36.8$.`,
          visual: (el) => curves(el, {
            x: { min: 0, max: 99, int: true, label: "candidates rejected first, r (n = 100)" },
            y: { min: 0, max: 0.42, label: "Pr[hire the best]" },
            fns: [{ label: "success probability", color: "var(--s1)", f: (r) => secretary(100, r) }],
            marks: [{ type: "vline", x: bestSecretary(100).r, label: `best r = ${bestSecretary(100).r}`, color: "var(--s2)" }, { type: "hline", y: 1 / Math.E, label: "1/e", color: "var(--ink-3)", width: 1 }],
          }),
          takeaway: T`The $1/e$ rule hires the best with probability $1/e$, and hires nobody with probability $1/e$ too.`,
        },
      ],
    },

    {
      id: "ramseylower",
      title: "A lower bound for Ramsey numbers",
      level: 2,
      gen: (r) => ({ k: r.pick([10, 20]) }),
      prompt: (p) => T`Colour each edge of $K_n$ red or blue by a fair coin. The expected number of $${p.k}$-cliques with all edges one colour is $\binom n{${p.k}}2^{1 - \binom{${p.k}}{2}}$, and if that is below $1$, some colouring has none, so the Ramsey number $R(${p.k}, ${p.k})$ is larger than $n$. Using $\binom nk \le \big(\frac{en}{k}\big)^k$, about how large can $n$ be?`,
      answer: {
        type: "number", approx: true,
        value: (p) => (p.k / Math.E) * 2 ** ((choose(p.k, 2) - 1) / p.k),
        traps: [{ value: (p) => 2 ** (p.k / 2), say: T`That's the usual rough form $2^{k/2}$. Keep the $\frac ek$ from the binomial bound.` }],
      },
      hints: [
        T`You need $\big(\frac{en}{k}\big)^k2^{1 - \binom k2} < 1$, which says $\frac{en}{k} < 2^{(\binom k2 - 1)/k}$.`,
        (p) => T`Here $\binom{${p.k}}{2} = ${choose(p.k, 2)}$, so the exponent is $\frac{${choose(p.k, 2) - 1}}{${p.k}} = ${(choose(p.k, 2) - 1) / p.k}$.`,
      ],
      solution: (p) => T`$n < \frac{${p.k}}{e}\,2^{${(choose(p.k, 2) - 1) / p.k}} \approx ${N((p.k / Math.E) * 2 ** ((choose(p.k, 2) - 1) / p.k), 3)}$, so $R(${p.k}, ${p.k})$ is larger than about $${N((p.k / Math.E) * 2 ** ((choose(p.k, 2) - 1) / p.k), 3)}$. This is Erdős's 1947 argument, and in general it gives $R(k, k) > \frac{k}{e\sqrt2}2^{k/2}$. Nobody has found an explicit colouring that does as well, and the upper bound $4^k$ was only improved to $(4 - \eps)^k$ in 2023, by Campos, Griffiths, Morris and Sahasrabudhe.`,
      takeaway: T`$\binom nk \le (en/k)^k$ turns a union bound over $k$-sets into an explicit number.`,
      followups: [
        {
          id: "cherries",
          title: "Counting cherries",
          teaser: "Jensen gives a lower bound on paths of length 2.",
          level: 2,
          prompt: () => T`A graph has $100$ vertices and $1000$ edges. The number of paths of length $2$ ("cherries") is $\sum_v\binom{d(v)}{2}$. What lower bound does Jensen's inequality give?`,
          answer: { type: "number", tol: 0.001, value: () => 100 * choose(20, 2) },
          hints: [
            T`$x \mapsto \binom x2$ is convex, and the average degree is $2m/n = 20$.`,
            T`Jensen says $\sum_v\binom{d(v)}{2} \ge n\binom{\bar d}{2}$ with $\bar d$ the average degree.`,
          ],
          solution: () => T`By convexity, $\sum_v\binom{d(v)}2 \ge n\binom{\bar d}{2} = 100\binom{20}{2} = 19{,}000$, with equality for a $20$-regular graph. Spreading degrees unevenly only creates more cherries. Many counting lower bounds (on cycles, on cliques via Kruskal–Katona, on $C_4$'s in dense graphs) start exactly like this.`,
          takeaway: "By convexity, spreading evenly is extremal.",
        },
      ],
    },

    {
      id: "growth-trap",
      title: "A bet that loses almost surely",
      level: 2,
      prompt: () => T`Each round your wealth is multiplied by $1.5$ or by $0.6$, with equal probability. The expected multiplier is $1.05 > 1$. After many rounds, what happens to your wealth in a typical run?`,
      answer: { type: "choice", options: () => ["It grows like 1.05 per round", "It stays roughly constant", "It shrinks toward 0", "It oscillates without trend"], correct: () => 2, why: [T`That's the expectation, which is driven by rare lucky runs. What's the typical outcome? Look at $\log$ of the wealth.`, T`Compute the expected log-multiplier.`, null, T`Log-wealth is a random walk with drift. Compute the drift.`] },
      hints: [
        T`Log-wealth is a sum of independent terms, each $\ln 1.5$ or $\ln 0.6$. What is their mean?`,
        T`$\tfrac12(\ln 1.5 + \ln 0.6) = \tfrac12\ln 0.9$. Is that positive or negative?`,
      ],
      solution: () => T`$\E[\ln(\text{multiplier})] = \tfrac12(\ln 1.5 + \ln 0.6) = \tfrac12\ln 0.9 < 0$. By the law of large numbers, log-wealth drifts to $-\infty$, so wealth goes to $0$ almost surely, even though $\E[\text{wealth}] = 1.05^t \to \infty$. Jensen says $\E[\ln X] \le \ln\E[X]$, and the gap is what kills you. The expectation is carried by an exponentially rare set of runs with exponentially large wealth.`,
      takeaway: "For repeated multiplicative bets, the expected log decides what you'll see, not the expectation.",
      followups: [
        {
          id: "growth-median",
          title: "The typical outcome",
          teaser: "Put numbers on it.",
          level: 2,
          prompt: () => T`Starting from wealth $1$, what is the median wealth after $100$ rounds? The median run has $50$ ups and $50$ downs.`,
          answer: { type: "number", approx: true, tol: 0.01, value: () => Math.pow(0.9, 50) },
          hints: [
            T`Pair each up with a down. $1.5 \times 0.6 = 0.9$.`,
            T`There are $50$ such pairs.`,
          ],
          solution: () => T`$1.5^{50}\cdot 0.6^{50} = 0.9^{50} \approx ${N(Math.pow(0.9, 50), 3)}$, while the mean is $1.05^{100} \approx ${N(Math.pow(1.05, 100), 4)}$. That is a factor of about $25{,}000$ between mean and median.`,
          visual: (el) => {
            const r = makeRng(5), series = [];
            for (let j = 0; j < 12; j++) {
              let w = 0;
              const d = [[0, 0]];
              for (let t = 1; t <= 100; t++) { w += Math.log10(r() < 0.5 ? 1.5 : 0.6); d.push([t, w]); }
              series.push({ label: j === 0 ? "simulated runs" : null, color: "var(--s1)", width: 1.2, opacity: 0.55, data: d, nohover: true });
            }
            series.push({ label: "mean wealth 1.05ᵗ", color: "var(--s2)", width: 2.5, data: Array.from({ length: 101 }, (_, t) => [t, t * Math.log10(1.05)]) });
            series.push({ label: "median 0.9^(t/2)", color: "var(--ink-2)", dash: "5 4", data: Array.from({ length: 101 }, (_, t) => [t, (t / 2) * Math.log10(0.9)]) });
            chart(el, { height: 240, x: { min: 0, max: 100, label: "round", name: "round" }, y: { min: -7, max: 3, label: "wealth", ticks: [-6, -4, -2, 0, 2], fmt: (v) => pow10(Math.round(v)), tipFmt: fromLog10 }, series });
          },
          takeaway: "The mean and the median of a product can be astronomically far apart.",
        },
        {
          id: "kelly",
          title: "Betting only part of it",
          teaser: "Can you exploit the good expectation anyway?",
          level: 2,
          prompt: () => T`Instead, each round you bet a fraction $f$ of your wealth on this gamble and keep the rest, so your wealth is multiplied by $1 + 0.5f$ or $1 - 0.4f$. Which $f$ maximizes the long-run growth rate $\tfrac12\ln(1 + 0.5f) + \tfrac12\ln(1 - 0.4f)$?`,
          answer: { type: "number", tol: 0.005, value: () => 0.25 },
          hints: [
            T`Set the derivative to zero, which gives $\frac{0.5}{1 + 0.5f} = \frac{0.4}{1 - 0.4f}$.`,
            T`Cross-multiply to get $0.5(1 - 0.4f) = 0.4(1 + 0.5f)$, a linear equation in $f$.`,
          ],
          solution: () => T`$0.5(1 - 0.4f) = 0.4(1 + 0.5f)$ gives $0.5 - 0.2f = 0.4 + 0.2f$, so $f = 0.25$, the Kelly fraction. The growth rate is then $\tfrac12\ln(1.125\cdot 0.9) = \tfrac12\ln 1.0125 > 0$. By betting a quarter you turn a gamble that ruins you into one that grows, slowly. The same "maximize the expected log" principle drives portfolio selection and the analysis of multiplicative weights.`,
          visual: (el) => curves(el, {
            x: { min: 0, max: 1, label: "fraction of wealth bet, f" },
            y: { min: -0.06, max: 0.012, label: "long-run growth rate per round" },
            fns: [{ label: "½ ln(1 + 0.5f) + ½ ln(1 − 0.4f)", color: "var(--s1)", f: (f) => 0.5 * Math.log(1 + 0.5 * f) + 0.5 * Math.log(1 - 0.4 * f) }],
            marks: [{ type: "hline", y: 0, color: "var(--ink-3)", width: 1 }, { type: "vline", x: 0.25, label: "Kelly f = 1/4", color: "var(--s2)" }],
          }),
          takeaway: "Kelly betting maximizes the expected log of wealth. Over-betting a positive-expectation gamble can still ruin you.",
        },
      ],
    },
    {
      id: "pass27",
      title: T`When does $(1 + \frac1n)^n$ pass $2.7$?`,
      level: 3,
      prompt: () => T`$(1 + \frac1n)^n$ increases toward $e \approx 2.71828$. What is the smallest $n$ for which it exceeds $2.7$?`,
      answer: {
        type: "number", int: true,
        value: () => { let n = 1; while (n * Math.log1p(1 / n) <= Math.log(2.7)) n++; return n; },
        traps: [{ value: () => 75, say: T`That uses only the first-order error $e - (1 + \frac1n)^n \approx \frac{e}{2n}$. The next term matters at this precision.` }],
      },
      hints: [T`Take logs. $n\ln(1 + \frac1n) = 1 - \frac1{2n} + \frac1{3n^2} - \cdots$, and $\ln2.7 \approx 0.993252$.`, T`You need $\frac1{2n} - \frac1{3n^2} < 1 - \ln2.7 = 0.006748$. Check the two integers near $\frac1{2\cdot0.006748}$.`],
      solution: () => T`At $n = 74$, $1 - \frac1{148} + \frac{1}{3\cdot74^2} \approx 0.993304 > 0.993252$, while at $n = 73$ the value is $0.993213$, too small. So $n = 74$. The first-order estimate $e - (1 + \frac1n)^n \approx \frac{e}{2n}$ suggests $75$, because the error is really $\frac{e}{2n} - \frac{11e}{24n^2} + \cdots$. When two quantities are close, carry the expansion one term further than seems necessary.`,
      takeaway: T`Near a threshold, second-order terms decide. $(1 + \frac1n)^n = e\big(1 - \frac1{2n} + \frac{11}{24n^2} - \cdots\big)$.`,
    },
  ],
};
