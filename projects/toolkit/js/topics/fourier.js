import { walsh, popcount, logChoose } from "../num.js?v=4d2ba9affb8a";
import { fmtTex as N, fmt } from "../format.js?v=4d2ba9affb8a";
import { chart } from "../plot.js?v=4d2ba9affb8a";
import { curves, pairedBars } from "../viz/pics.js?v=4d2ba9affb8a";
import { controls, stats, div } from "../widgets.js?v=4d2ba9affb8a";

const T = String.raw;

// f as an array over bitmasks b (bit i set <=> x_{i+1} = -1)
const xOf = (b, i) => ((b >> i) & 1 ? -1 : 1);
const PRESETS = {
  dictator: (n) => (b) => xOf(b, 0),
  parity: (n) => (b) => (popcount(b) % 2 ? -1 : 1),
  majority: (n) => (b) => { let s = 0; for (let i = 0; i < n; i++) s += xOf(b, i); return s > 0 ? 1 : s < 0 ? -1 : xOf(b, 0); },
  max: (n) => (b) => (b === (1 << n) - 1 ? -1 : 1),
  min: (n) => (b) => (b === 0 ? 1 : -1),
  tribes: (n) => (b) => { // n = 4: (x1 AND x2) OR (x3 AND x4), True = -1
    const t = (i, j) => xOf(b, i) === -1 && xOf(b, j) === -1;
    return t(0, 1) || t(2, 3) ? -1 : 1;
  },
};
function setLabel(S, n) {
  if (S === 0) return "∅";
  const parts = [];
  for (let i = 0; i < n; i++) if (S & (1 << i)) parts.push(i + 1);
  return `{${parts.join(",")}}`;
}
// in logs: the binomial and 2^(n-1) both overflow for n in the thousands
const majInf = (n) => Math.exp(logChoose(n - 1, (n - 1) / 2) - (n - 1) * Math.LN2);

export default {
  id: "fourier",
  name: "Fourier analysis of Boolean functions",
  short: "Boolean Fourier",
  area: "four",
  blurb: "Write any Boolean function as a polynomial in parities, and read off bias, influences, noise sensitivity and linearity.",
  seeAlso: ["info", "spectral", "highdim"],
  learn: {
    intro: T`Every function $f : \{-1,1\}^n \to \R$ is a unique multilinear polynomial
    $$f(x) = \sum_{S \subseteq [n]}\hat f(S)\,\chi_S(x), \qquad \chi_S(x) = \prod_{i\in S}x_i, \qquad \hat f(S) = \E_x\big[f(x)\chi_S(x)\big].$$
    Here $[n] = \{1, \dots, n\}$, and $\E_x[\cdot]$ averages over all $2^n$ inputs. The characters $\chi_S$ are the parities, and they form an orthonormal basis under $\langle f, g\rangle = \E_x[f(x)g(x)]$. For example, the majority of three bits is $\frac12(x_1 + x_2 + x_3) - \frac12x_1x_2x_3$, with coefficient $\frac12$ on each single bit and $-\frac12$ on all three together. So each coefficient is a correlation, and $\hat f(S)$ measures how much $f$ looks like the parity of the bits in $S$.

    The payoff is that natural combinatorial quantities become simple sums over the spectrum. For Boolean $f$ (with values $\pm1$), Parseval says $\sum_S\hat f(S)^2 = 1$. The **influence** $\Inf_i[f]$ of variable $i$ is the chance that flipping bit $i$ of a random input changes $f$. For majority of three, bit $1$ matters exactly when the other two disagree, so its influence is $\frac12$. In Fourier terms it's $\sum_{S\ni i}\hat f(S)^2$, and for majority that's $\frac14 + \frac14 = \frac12$ again. And the chance that $f$ changes when each bit is flipped with probability $\delta$ is $\tfrac12 - \tfrac12\sum_S(1-2\delta)^{|S|}\hat f(S)^2$. Low-degree (smooth) functions are noise-stable, and high-degree ones are noise-sensitive.`,
    facts: [
      { name: "Parseval and Plancherel", tex: T`$$\sum_S \hat f(S)^2 = \E\big[f(x)^2\big] = 1, \qquad \E\big[f(x)g(x)\big] = \sum_S\hat f(S)\hat g(S)$$`, when: T`For $f, g : \{-1,1\}^n \to \{-1,1\}$. Also $\Pr[f \ne g] = \frac{1 - \E[fg]}{2}$.` },
      { name: "Influence", tex: T`$$\Inf_i[f] = \Pr_x\big[f(x) \ne f(x^{\oplus i})\big] = \sum_{S \ni i}\hat f(S)^2, \qquad \mathbf I[f] = \sum_i\Inf_i[f] = \sum_S|S|\,\hat f(S)^2$$`, when: T`Here $x^{\oplus i}$ is $x$ with bit $i$ flipped. The total influence is the average sensitivity, the number of cube edges where $f$ changes divided by $2^{n-1}$.` },
      { name: "Noise sensitivity", tex: T`$$\NS_\delta[f] = \Pr\big[f(x) \ne f(y)\big] = \frac12 - \frac12\sum_S(1-2\delta)^{|S|}\hat f(S)^2$$`, when: T`Here $y$ flips each bit of $x$ independently with probability $\delta$. Weight on high levels makes $f$ noise-sensitive.` },
      { name: "Linearity testing (BLR)", tex: T`$$\Pr\big[f(x)f(y) = f(xy)\big] = \frac12 + \frac12\sum_S\hat f(S)^3 \le \frac12 + \frac12\max_S\hat f(S)$$`, when: T`This is the test of Blum, Luby and Rubinfeld. Here $xy$ is the coordinatewise product. Passing with probability $1 - \eps$ forces some $\hat f(S) \ge 1 - 2\eps$, which means $f$ agrees with a parity on all but an $\eps$ fraction of inputs.` },
      { name: "Majority", tex: T`$$\Inf_i[\Maj_n] = \binom{n-1}{\frac{n-1}2}2^{1-n} \approx \sqrt{\tfrac{2}{\pi n}}, \qquad \NS_\delta[\Maj_n] \to \frac{\arccos(1 - 2\delta)}{\pi}$$`, when: T`$\Maj_n$ is the majority of $n$ bits, for odd $n$. The second formula is Sheppard's. "Majority is stablest" among functions with small influences.` },
    ],
    sections: [
      {
        title: "Worked example, AND on two bits",
        body: T`Use the convention that $-1$ means True, so $\mathrm{AND}(x_1, x_2) = -1$ exactly when $x_1 = x_2 = -1$, and $+1$ on the other three inputs.

        <ul>
          <li>$\hat f(\emptyset) = \E[f] = \frac{3 - 1}{4} = \tfrac12$, the bias.</li>
          <li>$\hat f(\{1\}) = \E[f\,x_1]$. The four products are $1, 1, -1, 1$, so it is $\tfrac12$, and by symmetry $\hat f(\{2\}) = \tfrac12$.</li>
          <li>$\hat f(\{1,2\}) = \E[f\,x_1x_2]$. The products are $1, -1, -1, -1$, so it is $-\tfrac12$.</li>
        </ul>

        So $\mathrm{AND}(x_1,x_2) = \tfrac12 + \tfrac12x_1 + \tfrac12x_2 - \tfrac12x_1x_2$. Check it at $(-1,-1)$, where it gives $\tfrac12 - \tfrac12 - \tfrac12 - \tfrac12 = -1$. Parseval holds, since $4\cdot\tfrac14 = 1$. The influence of $x_1$ is $\hat f(\{1\})^2 + \hat f(\{1,2\})^2 = \tfrac12$, which matches the direct count, because flipping $x_1$ matters exactly when $x_2$ is True. The total influence is $\sum_S|S|\hat f(S)^2 = \tfrac14 + \tfrac14 + 2\cdot\tfrac14 = 1$.`,
      },
      {
        title: T`Functions as vectors`,
        body: T`A function on $n$ bits is a list of $2^n$ numbers, so it's a vector, and two functions have an inner product $\langle f, g\rangle = \E_x[f(x)g(x)]$. For $\pm1$-valued functions, that's the fraction of inputs where they agree minus the fraction where they disagree. So the inner product measures correlation.

        The Fourier transform is a change of basis. Instead of describing $f$ by its value on each input, you describe it by how much it correlates with each parity. Parities are a good choice because of how simply they react to the operations we care about. Flipping a bit multiplies $\chi_S$ by $-1$ if the bit is in $S$, and does nothing otherwise.

        Noise is the best example. Get $y$ from $x$ by flipping each bit with probability $\delta$. Each bit of $S$ keeps its sign on average with factor $1 - 2\delta$, so $\E[\chi_S(y) \mid x] = (1 - 2\delta)^{|S|}\chi_S(x)$. So noise just shrinks each coefficient, and it shrinks those on larger sets more. Large sets are the fragile, wiggly part of a function, and this one line is why degree measures sensitivity to noise. In the standard basis noise is a complicated smoothing, while in the parity basis it's diagonal.`,
      },
      {
        title: "Computing coefficients by hand",
        body: T`There are two routes. <b>Correlation.</b> $\hat f(S) = \E[f\chi_S] = \Pr[f = \chi_S] - \Pr[f \ne \chi_S]$. <b>Interpolation.</b> Write $f$ as a polynomial directly, as in $\Maj_3(x) = \frac12(x_1 + x_2 + x_3) - \frac12x_1x_2x_3$, and check the inputs.

        Two quick facts help. $\hat f(\emptyset) = \E[f]$ is the bias. And if $f$ is odd, meaning $f(-x) = -f(x)$ like majority, then only odd-size $S$ appear.`,
      },
      {
        title: "Why the parities are a basis, and where influence comes from",
        body: T`Two parities multiply to a parity, $\chi_S\chi_T = \chi_{S\triangle T}$, where $S \triangle T$ is the set of elements in exactly one of $S$ and $T$, because $x_i^2 = 1$ cancels the shared bits. And $\E[\chi_U] = 0$ unless $U = \emptyset$, because any one bit in $U$ is a fair sign independent of the rest. So $\langle\chi_S, \chi_T\rangle$ is $1$ when $S = T$ and $0$ otherwise. There are $2^n$ parities in the $2^n$-dimensional space of functions on the cube, so they form an orthonormal basis, and Parseval is the Pythagorean theorem in that basis.

        The influence formula comes from the derivative $D_if(x) = \frac{f(x) - f(x^{\oplus i})}{2}$, where $x^{\oplus i}$ is $x$ with bit $i$ flipped. Flipping $x_i$ negates $\chi_S$ when $i \in S$ and fixes it otherwise, so $D_if = \sum_{S\ni i}\hat f(S)\chi_S$. For Boolean $f$, $D_if(x)$ is $\pm1$ when $i$ is pivotal at $x$ and $0$ otherwise. So $\Inf_i[f] = \E\big[(D_if)^2\big] = \sum_{S\ni i}\hat f(S)^2$ by Parseval.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Conventions.</b> With $0/1$ bits, $\chi_S(x) = (-1)^{\sum_{i\in S}x_i}$. Mixing $0/1$ and $\pm1$ silently flips signs.</li>
          <li><b>Parseval needs $\pm1$ values.</b> For $0/1$-valued $f$, $\sum_S\hat f(S)^2 = \E[f^2] = \E[f]$, not $1$.</li>
          <li><b>Influence versus coefficient.</b> $\Inf_i$ adds the squared weight of <i>every</i> set containing $i$, not just $\hat f(\{i\})^2$.</li>
          <li><b>Distance to a parity.</b> It is $\frac{1 - \hat f(S)}{2}$. A large negative coefficient means $f$ is close to $-\chi_S$ instead.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Edit a truth table, watch the spectrum",
      caption: T`Click outputs to flip them (blue $= +1$, red $= -1$) or load a preset. The bars are the Fourier coefficients $\hat f(S)$, grouped by $|S|$. Parseval keeps $\sum\hat f(S)^2 = 1$. Parity puts everything on one set, majority spreads over odd levels, and a random function has coefficients of size about $2^{-n/2}$.`,
      mount(el) {
        let n = 3, f;
        const load = (name) => { const g = PRESETS[name](n); f = Array.from({ length: 1 << n }, (_, b) => g(b)); };
        load("majority");
        const ui = controls(el, [
          { id: "n", type: "seg", label: "bits", options: [[3, "3"], [4, "4"]], value: 3 },
          { id: "preset", type: "select", label: "preset", options: [["majority", "majority (ties → x₁)"], ["dictator", "dictator x₁"], ["parity", "parity"], ["max", "max (OR, True = −1)"], ["min", "min (AND, True = −1)"], ["tribes", "tribes (n = 4)"], ["random", "random"]], value: "majority" },
        ], (v, id) => {
          if (id === "n") n = +v.n;
          const p = v.preset;
          if (p === "random") f = Array.from({ length: 1 << n }, () => (Math.random() < 0.5 ? 1 : -1));
          else if (p === "tribes" && n !== 4) { n = 4; ui.set("n", 4); load("tribes"); } else load(p);
          draw();
        });
        const row = div(el, "viz-row");
        const left = div(row, ""), right = div(row, "");
        div(left, "viz-caption", "Truth table (click an output)");
        const table = div(left, "truth-table");
        div(right, "viz-caption", "Fourier coefficients");
        const ch = chart(right, { height: 230, x: { min: 0, max: 1 }, y: { min: -1, max: 1 }, series: [] });
        const st = stats(el, [{ id: "bias", label: "E[f] = f̂(∅)" }, { id: "pars", label: "Σ f̂(S)²" }, { id: "inf", label: "Influences" }, { id: "ns", label: "NS at δ = 0.1" }, { id: "blr", label: "BLR acceptance" }]);
        function draw() {
          table.innerHTML = f.map((v, b) => {
            const xs = Array.from({ length: n }, (_, i) => (xOf(b, i) > 0 ? "+" : "−")).join(" ");
            return `<button type="button" class="tt-cell" data-b="${b}"><span>${xs}</span><span class="out ${v > 0 ? "p" : "m"}">${v > 0 ? "+1" : "−1"}</span></button>`;
          }).join("");
          table.style.gridTemplateColumns = n === 4 ? "1fr 1fr" : "1fr";
          table.querySelectorAll(".tt-cell").forEach((c) => c.addEventListener("click", () => { f[+c.dataset.b] *= -1; draw(); }));
          const fh = walsh(f);
          const order = fh.map((_, S) => S).sort((a, b) => popcount(a) - popcount(b) || a - b);
          const levelColor = ["var(--ink-3)", "var(--s1)", "var(--s3)", "var(--s7)", "var(--s2)"];
          const series = [0, 1, 2, 3, 4].filter((l) => l <= n).map((l) => ({
            label: `|S| = ${l}`, color: levelColor[l], type: "bars", step: 1,
            data: order.map((S, k) => [k, popcount(S) === l ? fh[S] : NaN]).filter((d) => Number.isFinite(d[1])),
          }));
          ch.update({
            // with 16 sets the labels would collide; label the empty set, singletons and the full set
            x: { min: -0.6, max: order.length - 0.4, ticks: order.map((_, k) => k).filter((k) => n === 3 || popcount(order[k]) <= 1 || popcount(order[k]) === n), fmt: (k) => setLabel(order[Math.round(k)] ?? 0, n), tipFmt: (k) => `S = ${setLabel(order[Math.round(k)], n)}` },
            y: { min: -1.05, max: 1.05, ticks: [-1, -0.5, 0, 0.5, 1] },
            series,
          });
          const infs = [];
          for (let i = 0; i < n; i++) infs.push(fh.reduce((s, c, S) => s + (S & (1 << i) ? c * c : 0), 0));
          const ns = 0.5 - 0.5 * fh.reduce((s, c, S) => s + Math.pow(0.8, popcount(S)) * c * c, 0);
          const blr = 0.5 + 0.5 * fh.reduce((s, c) => s + c * c * c, 0);
          st.update({
            bias: fmt(fh[0], 3),
            pars: fmt(fh.reduce((s, c) => s + c * c, 0), 3),
            inf: infs.map((v) => fmt(v, 3)).join(", "),
            ns: fmt(ns, 3),
            blr: fmt(blr, 3),
          });
        }
        draw();
      },
    },
    thumbs: [
      T`To find $\hat f(S)$, compute the agreement of $f$ with the parity $\chi_S$, since $\hat f(S) = 2\Pr[f = \chi_S] - 1$.`,
      T`Low-degree weight means noise stability and high-degree weight means sensitivity. Parity is the extreme of sensitivity, and dictators of stability.`,
      T`Total influence is at least the variance (Poincaré). The Kahn–Kalai–Linial (KKL) theorem says some variable has influence $\Omega(\frac{\log n}{n})$ for balanced $f$, and Tribes shows it's tight.`,
      T`Fourier coefficients of a product of independent parts multiply, so the spectrum of $f(x)g(y)$ lives on sets $S \cup T$.`,
    ],
    uses: [
      T`<b>Property testing.</b> BLR linearity testing is the starting point of PCPs.`,
      T`<b>Hardness of approximation.</b> Håstad's 3-bit test and the long code, and Majority is Stablest behind optimal MAX-CUT hardness under the Unique Games Conjecture.`,
      T`<b>Learning.</b> Functions whose spectrum is concentrated on low degree, such as $\mathsf{AC}^0$ by Linial–Mansour–Nisan, are learnable from random examples.`,
      T`<b>Social choice and threshold phenomena.</b> Influences, Friedgut's junta theorem, and sharp thresholds of monotone graph properties.`,
    ],
    refs: [
      { title: "Analysis of Boolean Functions", by: "Ryan O'Donnell", year: 2014, url: "https://www.cs.cmu.edu/~odonnell/boolean-analysis/", note: T`Chapters 1 and 2 cover the Fourier expansion, influences, noise stability and linearity testing, with exercises.` },
      { title: "A Brief Introduction to Fourier Analysis on the Boolean Cube", by: "Ronald de Wolf", year: 2008, url: "https://theoryofcomputing.org/articles/gs001/", note: T`A short survey that goes from the basics to applications in complexity and learning.` },
    ],
  },

  problems: [
    {
      id: "maj3",
      title: "The top coefficient of majority",
      level: 1,
      prompt: () => T`$\Maj_3(x_1, x_2, x_3)$ outputs the majority sign of three $\pm1$ bits. What is $\hat{\Maj_3}(\{1,2,3\}) = \E\big[\Maj_3(x)\,x_1x_2x_3\big]$?`,
      answer: { type: "number", abs: 1e-9, value: () => -0.5, traps: [{ value: () => 0.5, say: T`Check the sign. At $x = (1,1,1)$, $\Maj_3 = 1$ and $x_1x_2x_3 = 1$. At $(1,1,-1)$, $\Maj_3 = 1$ but $x_1x_2x_3 = -1$. Which case is more common?` }] },
      hints: [
        T`Count. On how many of the $8$ inputs does $\Maj_3(x)$ equal $x_1x_2x_3$?`,
        T`When all three bits agree, the product has their common sign. When it's two against one, the product has the minority sign.`,
      ],
      solution: () => T`$\Maj_3(x) = x_1x_2x_3$ exactly when all three bits agree, which happens on $2$ inputs, where the product is the common sign. On the other $6$ inputs (two against one), the product has the minority sign, which is $-\Maj_3$. So $\hat f(\{1,2,3\}) = \frac{2 - 6}{8} = -\frac12$. The full expansion is $\Maj_3(x) = \tfrac12x_1 + \tfrac12x_2 + \tfrac12x_3 - \tfrac12x_1x_2x_3$, and indeed $4\cdot\tfrac14 = 1$ (Parseval).`,
      takeaway: "A Fourier coefficient is an agreement count with a parity.",
      followups: [
        {
          id: "maj3-inf",
          title: "Total influence of majority",
          teaser: "How sensitive is it to flipping a bit?",
          level: 1,
          prompt: () => T`What is the total influence $\mathbf I[\Maj_3] = \sum_i\Pr_x[\Maj_3(x) \ne \Maj_3(x^{\oplus i})]$?`,
          answer: { type: "number", abs: 1e-9, value: () => 1.5 },
          hints: [
            T`The influence of $x_1$ is the probability that flipping $x_1$ changes the majority. When does that happen?`,
            T`Flipping $x_1$ matters exactly when $x_2 \ne x_3$, and the three coordinates are symmetric.`,
          ],
          solution: () => T`$\Inf_1 = \Pr[x_2 \ne x_3] = \tfrac12$, so the total is $\tfrac32$. From the spectrum, $3\cdot 1\cdot\tfrac14 + 3\cdot\tfrac14 = \tfrac32$. For comparison, a dictator has total influence $1$ and parity on $3$ bits has $3$.`,
          takeaway: T`$\mathbf I[f] = \sum_S|S|\hat f(S)^2$.`,
        },
        {
          id: "maj3-blr",
          title: "Does majority pass a linearity test?",
          teaser: "How often does majority pass the BLR test?",
          level: 2,
          prompt: () => T`The BLR test picks uniform $x, y$ and checks $f(x)f(y) = f(x\circ y)$, where $\circ$ is the coordinatewise product. With what probability does $\Maj_3$ pass?`,
          answer: { type: "number", tol: 0.001, value: () => 0.625 },
          hints: [
            T`$\Pr[\text{pass}] = \tfrac12 + \tfrac12\sum_S\hat f(S)^3$.`,
            T`The coefficients of $\Maj_3$ are $\tfrac12$ on the three singletons and $-\tfrac12$ on $\{1,2,3\}$.`,
          ],
          solution: () => T`$\sum_S\hat f(S)^3 = 3\cdot\tfrac18 + (-\tfrac12)^3 = \tfrac38 - \tfrac18 = \tfrac14$, so $\Pr[\text{pass}] = \tfrac12 + \tfrac18 = \tfrac58$. The largest coefficient is $\tfrac12$, so majority is at distance $\frac{1 - 1/2}{2} = \tfrac14$ from the nearest parity (a dictator), consistent with the test rejecting often.`,
          visual: (el) => {
            const labels = ["∅", "{1}", "{2}", "{3}", "{1,2}", "{1,3}", "{2,3}", "{1,2,3}"], vals = [0, 0.5, 0.5, 0.5, 0, 0, 0, -0.5];
            chart(el, {
              height: 200,
              x: { min: -0.6, max: 7.6, ticks: [0, 1, 2, 3, 4, 5, 6, 7], fmt: (k) => labels[Math.round(k)] ?? "", tipFmt: (k) => `S = ${labels[Math.round(k)]}` },
              y: { min: -0.65, max: 0.65, ticks: [-0.5, 0, 0.5], label: "Fourier coefficients of Maj₃" },
              series: [{ label: "f̂(S)", color: "var(--s1)", type: "bars", step: 1, data: vals.map((v, k) => [k, v]).filter((d) => d[1] !== 0) }],
            });
          },
          takeaway: "The passing probability is controlled by the cubes of the coefficients.",
        },
      ],
    },

    {
      id: "correlation",
      title: "Agreement is a coefficient",
      level: 1,
      gen: (r) => ({ a: r.pick([0.75, 0.6, 0.9]) }),
      prompt: (p) => T`$f : \{-1,1\}^n \to \{-1,1\}$ agrees with the dictator $x_1$ on a $${p.a}$ fraction of inputs. What is $\hat f(\{1\})$?`,
      answer: { type: "number", tol: 0.001, value: (p) => 2 * p.a - 1, traps: [{ value: (p) => p.a, say: T`$\hat f(S) = \E[f\chi_S]$ counts agreements as $+1$ and disagreements as $-1$.` }] },
      hints: [
        T`$\hat f(\{1\}) = \E[f(x)x_1]$. Each agreement contributes $+1$ and each disagreement $-1$.`,
        T`So $\hat f(\{1\}) = \Pr[f = x_1] - \Pr[f \ne x_1]$.`,
      ],
      solution: (p) => T`$\hat f(\{1\}) = \E[f(x)x_1] = \Pr[f = x_1] - \Pr[f \ne x_1] = ${p.a} - ${N(1 - p.a, 3)} = ${N(2 * p.a - 1, 3)}$.`,
      takeaway: T`$\hat f(S) = 1 - 2\,\mathrm{dist}(f, \chi_S)$.`,
      followups: [
        {
          id: "correlation-rest",
          title: "Where's the rest of the weight?",
          teaser: "What does Parseval say about the other coefficients?",
          level: 1,
          prompt: (p) => T`For the same $f$, what is $\sum_{S \ne \{1\}}\hat f(S)^2$?`,
          answer: { type: "number", tol: 0.001, value: (p) => 1 - (2 * p.a - 1) ** 2 },
          hints: [
            T`Parseval says the squares of all the coefficients add up to $1$.`,
            T`Subtract $\hat f(\{1\})^2$ from $1$.`,
          ],
          solution: (p) => T`By Parseval the total is $1$, so the rest is $1 - ${N(2 * p.a - 1, 3)}^2 = ${N(1 - (2 * p.a - 1) ** 2, 3)}$. Even agreeing with $x_1$ on $${p.a * 100}\%$ of inputs leaves ${p.a < 0.9 ? "most" : "a fair share"} of the Fourier weight elsewhere. That's why "close to a dictator" theorems, like those of Friedgut, Kalai and Naor and Friedgut's junta theorem, need strong hypotheses.`,
          takeaway: "By Parseval, Fourier weight is a budget of 1.",
        },
      ],
    },

    {
      id: "noise",
      title: "How noise-sensitive is parity?",
      level: 2,
      gen: (r) => ({ n: r.pick([3, 10, 20]), d: r.pick([0.1, 0.05]) }),
      prompt: (p) => T`Pick $x$ uniformly and let $y$ flip each bit of $x$ independently with probability $\delta = ${p.d}$. For parity on $n = ${p.n}$ bits, $f(x) = x_1x_2\cdots x_n$, what is $\Pr[f(x) \ne f(y)]$?`,
      answer: { type: "number", approx: true, tol: 0.003, value: (p) => 0.5 - 0.5 * Math.pow(1 - 2 * p.d, p.n), traps: [{ value: (p) => p.n * p.d, say: T`That's the expected number of flipped bits (and a union bound). Parity changes exactly when an <i>odd</i> number of bits flip.` }] },
      hints: [
        T`$f(x)f(y) = \prod_i x_iy_i$, and each $x_iy_i$ is $-1$ with probability $\delta$, independently.`,
        T`So $\E[f(x)f(y)] = (1-2\delta)^n$, and $\Pr[f(x) \ne f(y)] = \frac{1 - \E[f(x)f(y)]}{2}$.`,
      ],
      solution: (p) => T`$\E[f(x)f(y)] = \prod_i\E[x_iy_i] = (1 - 2\delta)^n$, so $\Pr[f(x) \ne f(y)] = \frac{1 - (1-2\delta)^n}{2} = ${N(0.5 - 0.5 * Math.pow(1 - 2 * p.d, p.n), 4)}$. As $n$ grows this tends to $\tfrac12$, so a little noise completely scrambles a high-degree parity. In Fourier terms, all the weight sits at level $n$, damped by $(1 - 2\delta)^n$.`,
      takeaway: T`Level-$k$ weight is damped by $(1-2\delta)^k$, so parity on $n$ bits is maximally noise-sensitive.`,
      followups: [
        {
          id: "noise-maj",
          title: "Majority under noise",
          teaser: "Compare with majority on many bits.",
          level: 2,
          prompt: () => T`For majority on a large odd number of bits, with $\delta = 0.1$, the probability that $\Maj(x) \ne \Maj(y)$ is about`,
          answer: { type: "choice", options: () => ["0.01", "0.1", "0.2", "0.5"], correct: () => 2, why: [T`Too small. A dictator already changes with probability $0.1$, and majority is noisier than a dictator.`, "That's the dictator's noise sensitivity. Majority depends on many bits.", null, "That's what high-degree parities do. Majority's weight is mostly at low degree."] },
          hints: [
            T`Picture $\frac{1}{\sqrt n}\sum x_i$ and $\frac{1}{\sqrt n}\sum y_i$ as two Gaussians with correlation $1 - 2\delta = 0.8$. Two such Gaussians have different signs with probability $\frac{\arccos\rho}{\pi}$ (Sheppard).`,
            T`$\arccos(0.8) \approx 0.64$ radians.`,
          ],
          solution: () => T`$\frac{\arccos(0.8)}{\pi} = \frac{0.6435}{3.1416} \approx 0.205$. The sums $\frac{1}{\sqrt n}\sum x_i$ and $\frac{1}{\sqrt n}\sum y_i$ are correlated Gaussians with correlation $1 - 2\delta$, and the signs of two such Gaussians differ with probability $\frac{\arccos\rho}{\pi}$, the angle between them over $\pi$, as in Goemans–Williamson rounding. The order is dictator $0.1$, majority $0.205$, parity about $0.5$. Among functions where no variable has large influence, majority is the most stable (Mossel, O'Donnell and Oleszkiewicz).`,
          visual: (el, p) => curves(el, {
            x: { min: 0, max: 0.5, label: "flip probability δ" },
            y: { min: 0, max: 0.52, label: "Pr[f(x) ≠ f(y)]" },
            fns: [
              { label: "dictator, δ", color: "var(--s1)", f: (d) => d },
              { label: "majority, n → ∞", color: "var(--s2)", f: (d) => Math.acos(1 - 2 * d) / Math.PI },
              { label: `parity on ${p.n} bits`, color: "var(--s3)", f: (d) => 0.5 - 0.5 * Math.pow(1 - 2 * d, p.n) },
            ],
            marks: [{ type: "vline", x: 0.1, label: "δ = 0.1", color: "var(--ink-3)", width: 1 }],
          }),
          takeaway: T`$\NS_\delta[\Maj] \to \arccos(1-2\delta)/\pi$.`,
        },
      ],
    },

    {
      id: "maj-inf",
      title: "Influence in a big election",
      level: 2,
      gen: (r) => ({ n: r.pick([101, 1001, 10001]) }),
      prompt: (p) => T`In majority on $n = ${N(p.n)}$ voters with random $\pm1$ votes, a voter is pivotal if flipping their vote changes the outcome. What is the probability that voter $1$ is pivotal, approximately?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => majInf(p.n) },
      hints: [
        T`Voter $1$ is pivotal exactly when the other $n - 1$ votes split evenly.`,
        T`$\binom{2m}{m}2^{-2m} \approx \frac{1}{\sqrt{\pi m}}$, here with $2m = n - 1$.`,
      ],
      solution: (p) => T`The other $${N(p.n - 1)}$ votes split evenly with probability $\binom{${N(p.n - 1)}}{${N((p.n - 1) / 2)}}2^{-${N(p.n - 1)}} \approx \sqrt{\frac{2}{\pi n}} \approx ${N(majInf(p.n), 3)}$. Each voter's influence is $\Theta(1/\sqrt n)$ and the total influence is $\Theta(\sqrt n)$, about $\sqrt{2n/\pi} \approx ${N(Math.sqrt((2 * p.n) / Math.PI), 3)}$ here, which is the maximum possible for any monotone function.`,
      visual: (el, p) => curves(el, {
        x: { min: 3, max: 20001, log: true, label: "number of voters n" },
        y: { min: 1e-5, max: 1, log: true, label: "Pr[a given voter is pivotal]" },
        fns: [
          { label: "majority, √(2/(πn))", color: "var(--s1)", f: (n) => Math.sqrt(2 / (Math.PI * n)) },
          { label: "1/n", color: "var(--ink-3)", dash: "5 4", f: (n) => 1 / n },
        ],
        marks: [{ type: "point", x: p.n, y: majInf(p.n), color: "var(--s2)" }],
      }),
      takeaway: T`In majority each influence is about $\sqrt{2/(\pi n)}$, and the total is about $\sqrt{2n/\pi}$.`,
      followups: [
        {
          id: "kkl",
          title: "Can every voter be even less pivotal?",
          teaser: "Is there a fair voting rule where every voter matters even less?",
          level: 2,
          prompt: () => T`Among balanced Boolean functions ($\E[f] = 0$) on $n$ bits where all variables play symmetric roles, how small can the maximum influence $\max_i\Inf_i[f]$ be?`,
          answer: { type: "choice", options: () => [T`$\Theta(1/n)$, e.g. a clever voting rule`, T`$\Theta(\log n/n)$, achieved by Tribes`, T`$\Theta(1/\sqrt n)$, achieved by majority`, T`$\Theta(1)$`], correct: () => 1, why: [T`Total influence is at least the variance, $1$, so the average influence is at least $1/n$. But KKL shows you can't get all of them that low.`, null, T`Majority's influences are $\Theta(1/\sqrt n)$, but you can do better.`, T`Majority already does better.`] },
          hints: [
            T`A balanced function has total influence at least $1$, so the average influence is at least $1/n$. The question is whether every variable can be that small at once.`,
            T`Tribes is an OR of ANDs over disjoint blocks of about $\log_2 n$ variables. A variable matters only when the rest of its block is all True and no other block is all True.`,
          ],
          solution: () => T`Kahn, Kalai and Linial proved that every balanced $f$ has a variable with influence $\Omega(\frac{\log n}{n})$. Tribes, an OR of ANDs over disjoint blocks of about $\log_2 n - \log_2\ln n$ variables tuned to be balanced, achieves $O(\frac{\log n}{n})$, so KKL is tight. The proof uses hypercontractivity. Functions with all influences small must have their Fourier weight at high levels, which then forces the total influence up.`,
          takeaway: T`By KKL some influence is $\Omega(\log n/n)$, and Tribes is optimal.`,
        },
      ],
    },

    {
      id: "blr",
      title: "Passing the linearity test",
      level: 2,
      gen: (r) => ({ acc: r.pick([0.9, 0.95, 0.99]) }),
      prompt: (p) => T`A function $f : \{-1,1\}^n \to \{-1,1\}$ passes the BLR linearity test with probability $${p.acc}$. Using $\Pr[\text{pass}] = \frac12 + \frac12\sum_S\hat f(S)^3$, what is the largest possible distance from $f$ to the nearest parity function $\chi_S$?`,
      answer: { type: "number", tol: 0.002, value: (p) => 1 - p.acc },
      hints: [
        T`$\sum_S\hat f(S)^3 \le \max_S\hat f(S)\cdot\sum_S\hat f(S)^2 = \max_S\hat f(S)$.`,
        T`The distance from $f$ to $\chi_S$ is $\frac{1 - \hat f(S)}{2}$.`,
      ],
      solution: (p) => T`$2\cdot ${p.acc} - 1 = ${N(2 * p.acc - 1, 3)} \le \sum_S\hat f(S)^3 \le \max_S\hat f(S)$, so some $\hat f(S) \ge ${N(2 * p.acc - 1, 3)}$ and $\mathrm{dist}(f, \chi_S) = \frac{1 - \hat f(S)}{2} \le ${N(1 - p.acc, 3)}$. Rejection probability $\eps$ implies distance at most $\eps$, with a three-query test and no dependence on $n$. This is the prototype of every PCP soundness analysis.`,
      takeaway: T`If BLR passes with probability $1 - \eps$, the function is $\eps$-close to a parity.`,
    },
    {
      id: "sheppard",
      title: "How noise-stable is an election?",
      level: 3,
      prompt: () => T`An election with very many voters is decided by majority, and each vote is an independent fair coin flip between the two candidates. Each vote is recorded wrongly with probability $0.1$, independently. In the limit of many voters, what is the probability that the recorded outcome differs from the true one?`,
      answer: {
        type: "number",
        value: () => Math.acos(0.8) / Math.PI,
        traps: [
          { value: () => 0.1, say: "Majority isn't as stable as a single vote. Small errors in many votes add up." },
          { value: () => 0.5, say: "The recorded votes are still correlated with the true ones." },
        ],
      },
      hints: [
        T`Each recorded vote is $\rho$-correlated with the true one, $\rho = 1 - 2\cdot0.1 = 0.8$.`,
        T`By the central limit theorem, the two vote totals are like correlated Gaussians, and $\Pr[\operatorname{sgn}X \ne \operatorname{sgn}Y] = \frac{\arccos\rho}{\pi}$ (Sheppard's formula).`,
      ],
      solution: () => T`$\frac{\arccos 0.8}{\pi} = \frac{0.6435}{\pi} \approx ${N(Math.acos(0.8) / Math.PI, 3)}$. So $10\%$ recording errors flip about one close-to-random election in five. For small error rates $\delta$ this is about $\frac2\pi\sqrt\delta$, and the Majority Is Stablest theorem says no balanced function with small influences does better.`,
      takeaway: T`Majority's noise sensitivity is $\frac{\arccos\rho}{\pi}$, about $\frac2\pi\sqrt\delta$ for error rate $\delta$.`,
      check: (p, r) => {
        let diff = 0;
        const m = 20000, n = 1001;
        for (let t = 0; t < m; t++) {
          let a = 0, b = 0;
          for (let i = 0; i < n; i++) { const v = r() < 0.5 ? 1 : -1; a += v; b += r() < 0.1 ? -v : v; }
          if (Math.sign(a) !== Math.sign(b)) diff++;
        }
        return { value: diff / m, tol: 0.05 };
      },
    },
  ],
};
