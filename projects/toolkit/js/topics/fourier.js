import { walsh, popcount, logChoose } from "../num.js?v=6062a1f3a54a";
import { fmtTex as N, fmt } from "../format.js?v=6062a1f3a54a";
import { chart } from "../plot.js?v=6062a1f3a54a";
import { curves, pairedBars } from "../viz/pics.js?v=6062a1f3a54a";
import { controls, stats, div } from "../widgets.js?v=6062a1f3a54a";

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
  blurb: "Write any f: {−1,1}ⁿ → {−1,1} as a polynomial in parities, and read off bias, influences, noise sensitivity and linearity.",
  seeAlso: ["info", "spectral", "highdim"],
  learn: {
    intro: T`Every function $f : \{-1,1\}^n \to \R$ is a unique multilinear polynomial
    $$f(x) = \sum_{S \subseteq [n]}\hat f(S)\,\chi_S(x), \qquad \chi_S(x) = \prod_{i\in S}x_i, \qquad \hat f(S) = \E_x\big[f(x)\chi_S(x)\big].$$
    The characters $\chi_S$ are the parities, and they form an orthonormal basis under $\langle f, g\rangle = \E_x[f(x)g(x)]$. So each coefficient is a correlation: $\hat f(S)$ measures how much $f$ looks like the parity of the bits in $S$.

    The payoff is that natural combinatorial quantities become simple sums over the spectrum. For Boolean $f$ (values $\pm1$): $\sum_S\hat f(S)^2 = 1$ (Parseval); the influence of variable $i$ is $\sum_{S\ni i}\hat f(S)^2$; how often $f$ changes when each bit is flipped with probability $\delta$ is $\tfrac12 - \tfrac12\sum_S(1-2\delta)^{|S|}\hat f(S)^2$. Low-degree (smooth) functions are noise-stable; high-degree ones are noise-sensitive.`,
    facts: [
      { name: "Parseval and Plancherel", tex: T`$$\sum_S \hat f(S)^2 = \E\big[f(x)^2\big] = 1, \qquad \E\big[f(x)g(x)\big] = \sum_S\hat f(S)\hat g(S)$$`, when: T`For $f, g : \{-1,1\}^n \to \{-1,1\}$. Also $\Pr[f \ne g] = \frac{1 - \E[fg]}{2}$.` },
      { name: "Influence", tex: T`$$\Inf_i[f] = \Pr_x\big[f(x) \ne f(x^{\oplus i})\big] = \sum_{S \ni i}\hat f(S)^2, \qquad \mathbf I[f] = \sum_i\Inf_i[f] = \sum_S|S|\,\hat f(S)^2$$`, when: T`Total influence = average sensitivity = (edges of the cube where $f$ changes) / $2^{n-1}$.` },
      { name: "Noise sensitivity", tex: T`$$\NS_\delta[f] = \Pr\big[f(x) \ne f(y)\big] = \frac12 - \frac12\sum_S(1-2\delta)^{|S|}\hat f(S)^2$$`, when: T`$y$ flips each bit of $x$ independently with probability $\delta$. Weight on high levels makes $f$ noise-sensitive.` },
      { name: "Linearity testing (BLR)", tex: T`$$\Pr\big[f(x)f(y) = f(xy)\big] = \frac12 + \frac12\sum_S\hat f(S)^3 \le \frac12 + \frac12\max_S\hat f(S)$$`, when: T`So passing with probability $1 - \eps$ forces some $\hat f(S) \ge 1 - 2\eps$: $f$ is $\eps$-close to a parity.` },
      { name: "Majority", tex: T`$$\Inf_i[\Maj_n] = \binom{n-1}{\frac{n-1}2}2^{1-n} \approx \sqrt{\tfrac{2}{\pi n}}, \qquad \NS_\delta[\Maj_n] \to \frac{\arccos(1 - 2\delta)}{\pi}$$`, when: T`The second is Sheppard's formula. "Majority is stablest" among functions with small influences.` },
    ],
    sections: [
      {
        title: "Computing coefficients by hand",
        body: T`Two routes. <b>Correlation:</b> $\hat f(S) = \E[f\chi_S] = \Pr[f = \chi_S] - \Pr[f \ne \chi_S]$. <b>Interpolation:</b> write $f$ as a polynomial directly. For example $\max(x_1, x_2) = \frac12 + \frac12x_1 + \frac12x_2 - \frac12x_1x_2$ (check the four inputs), and $\Maj_3(x) = \frac12(x_1 + x_2 + x_3) - \frac12x_1x_2x_3$.

        Two quick facts: $\hat f(\emptyset) = \E[f]$ (the bias), and if $f$ is odd ($f(-x) = -f(x)$, like majority) then only odd-size $S$ appear.`,
      },
    ],
    playground: {
      title: "Edit a truth table, watch the spectrum",
      caption: T`Click outputs to flip them (blue $= +1$, red $= -1$) or load a preset. The bars are the Fourier coefficients $\hat f(S)$, grouped by $|S|$. Parseval keeps $\sum\hat f(S)^2 = 1$; parity puts everything on one set, majority spreads over odd levels, and a random function has coefficients of size about $2^{-n/2}$.`,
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
      T`To find $\hat f(S)$, compute the agreement of $f$ with the parity $\chi_S$: $\hat f(S) = 2\Pr[f = \chi_S] - 1$.`,
      T`Low-degree weight $=$ noise stability; high-degree weight $=$ sensitivity. Parity is the extreme of sensitivity, dictators of stability.`,
      T`Total influence $\ge$ variance (Poincaré); KKL says some variable has influence $\Omega(\frac{\log n}{n})$ for balanced $f$, and Tribes shows it's tight.`,
      T`Fourier coefficients of a product of independent parts multiply; the spectrum of $f(x)g(y)$ lives on $S \cup T$.`,
    ],
    uses: [
      T`<b>Property testing:</b> BLR linearity testing, the starting point of PCPs.`,
      T`<b>Hardness of approximation:</b> Håstad's 3-bit test and the long code; Majority is Stablest behind optimal MAX-CUT hardness under UGC.`,
      T`<b>Learning:</b> functions with spectrum concentrated on low degree (e.g. $\mathsf{AC}^0$, by LMN) are learnable from random examples.`,
      T`<b>Social choice and threshold phenomena:</b> influences, Friedgut's junta theorem, sharp thresholds of monotone graph properties.`,
    ],
  },

  problems: [
    {
      id: "maj3",
      title: "The top coefficient of majority",
      level: 1,
      prompt: () => T`$\Maj_3(x_1, x_2, x_3)$ outputs the majority sign of three $\pm1$ bits. What is $\hat{\Maj_3}(\{1,2,3\}) = \E\big[\Maj_3(x)\,x_1x_2x_3\big]$?`,
      answer: { type: "number", abs: 1e-9, value: () => -0.5, traps: [{ value: () => 0.5, say: T`Check the sign at $x = (1,1,1)$: $\Maj_3 = 1$ and $x_1x_2x_3 = 1$; at $(1,1,-1)$: $\Maj_3 = 1$ but $x_1x_2x_3 = -1$. Which case is more common?` }] },
      hints: [T`Count: on how many of the $8$ inputs does $\Maj_3(x) = x_1x_2x_3$?`],
      solution: () => T`$\Maj_3(x) = x_1x_2x_3$ exactly when all three bits agree ($2$ inputs: the product is then the common sign). On the other $6$ inputs (two-against-one), the product has the minority sign, which is $-\Maj_3$. So $\hat f(\{1,2,3\}) = \frac{2 - 6}{8} = -\frac12$. The full expansion: $\Maj_3(x) = \tfrac12x_1 + \tfrac12x_2 + \tfrac12x_3 - \tfrac12x_1x_2x_3$, and indeed $4\cdot\tfrac14 = 1$ (Parseval).`,
      takeaway: "A Fourier coefficient is an agreement count with a parity.",
      followups: [
        {
          id: "maj3-inf",
          title: "Total influence of majority",
          teaser: "How sensitive is it to flipping a bit?",
          level: 1,
          prompt: () => T`What is the total influence $\mathbf I[\Maj_3] = \sum_i\Pr_x[\Maj_3(x) \ne \Maj_3(x^{\oplus i})]$?`,
          answer: { type: "number", abs: 1e-9, value: () => 1.5 },
          hints: [T`Either compute $\sum_S|S|\hat f(S)^2$, or note that flipping $x_1$ matters iff $x_2 \ne x_3$.`],
          solution: () => T`$\Inf_1 = \Pr[x_2 \ne x_3] = \tfrac12$, so the total is $\tfrac32$. From the spectrum: $3\cdot 1\cdot\tfrac14 + 3\cdot\tfrac14 = \tfrac32$. Compare: a dictator has total influence $1$, parity on $3$ bits has $3$.`,
          takeaway: T`$\mathbf I[f] = \sum_S|S|\hat f(S)^2$.`,
        },
        {
          id: "maj3-blr",
          title: "Does majority pass a linearity test?",
          teaser: "How often does majority pass the BLR test?",
          level: 2,
          prompt: () => T`The BLR test picks uniform $x, y$ and checks $f(x)f(y) = f(x\circ y)$ (coordinatewise product). With what probability does $\Maj_3$ pass?`,
          answer: { type: "number", tol: 0.001, value: () => 0.625 },
          hints: [T`$\Pr[\text{pass}] = \tfrac12 + \tfrac12\sum_S\hat f(S)^3$.`],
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
          takeaway: "Passing probability is controlled by the cubes of the coefficients.",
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
          solution: (p) => T`Parseval: the total is $1$, so the rest is $1 - ${N(2 * p.a - 1, 3)}^2 = ${N(1 - (2 * p.a - 1) ** 2, 3)}$. Even agreeing with $x_1$ on $${p.a * 100}\%$ of inputs leaves ${p.a < 0.9 ? "most" : "a fair share"} of the Fourier weight elsewhere; that's why "close to a dictator" theorems (FKN, Friedgut) need strong hypotheses.`,
          takeaway: "Parseval: Fourier weight is a budget of 1.",
        },
      ],
    },

    {
      id: "noise",
      title: "How noise-sensitive is parity?",
      level: 2,
      gen: (r) => ({ n: r.pick([3, 10, 20]), d: r.pick([0.1, 0.05]) }),
      prompt: (p) => T`Pick $x$ uniformly and let $y$ flip each bit of $x$ independently with probability $\delta = ${p.d}$. For parity on $n = ${p.n}$ bits, $f(x) = x_1x_2\cdots x_n$, what is $\Pr[f(x) \ne f(y)]$?`,
      answer: { type: "number", approx: true, tol: 0.003, value: (p) => 0.5 - 0.5 * Math.pow(1 - 2 * p.d, p.n), traps: [{ value: (p) => p.n * p.d, say: T`That's the expected number of flipped bits (and a union bound). Parity changes iff an <i>odd</i> number of bits flip.` }] },
      hints: [T`$f(x)f(y) = \prod_i x_iy_i$, and each $x_iy_i$ is $-1$ with probability $\delta$, independently.`],
      solution: (p) => T`$\E[f(x)f(y)] = \prod_i\E[x_iy_i] = (1 - 2\delta)^n$, so $\Pr[f(x) \ne f(y)] = \frac{1 - (1-2\delta)^n}{2} = ${N(0.5 - 0.5 * Math.pow(1 - 2 * p.d, p.n), 4)}$. As $n$ grows this tends to $\tfrac12$: a little noise completely scrambles a high-degree parity. In Fourier terms, all the weight sits at level $n$, damped by $(1 - 2\delta)^n$.`,
      takeaway: T`Level-$k$ weight is damped by $(1-2\delta)^k$; parity on $n$ bits is maximally noise-sensitive.`,
      followups: [
        {
          id: "noise-maj",
          title: "Majority under noise",
          teaser: "Compare with majority on many bits.",
          level: 2,
          prompt: () => T`For majority on a large odd number of bits, with $\delta = 0.1$, the probability that $\Maj(x) \ne \Maj(y)$ is about`,
          answer: { type: "choice", options: () => ["0.01", "0.1", "0.2", "0.5"], correct: () => 2, why: [T`Too small: a dictator already changes with probability $0.1$, and majority is noisier than a dictator.`, "That's the dictator's noise sensitivity. Majority depends on many bits.", null, "That's what high-degree parities do. Majority's weight is mostly at low degree."] },
          hints: [T`Sheppard: $\frac{\arccos(1 - 2\delta)}{\pi}$. Picture $x$ and $y$ as correlated Gaussians $\sum x_i/\sqrt n$, $\sum y_i/\sqrt n$ with correlation $0.8$.`],
          solution: () => T`$\frac{\arccos(0.8)}{\pi} = \frac{0.6435}{3.1416} \approx 0.205$. The sums $\frac{1}{\sqrt n}\sum x_i$ and $\frac{1}{\sqrt n}\sum y_i$ are correlated Gaussians with correlation $1 - 2\delta$, and the signs of two such Gaussians differ with probability $\frac{\arccos\rho}{\pi}$ (the angle between them over $\pi$, as in Goemans–Williamson rounding). Dictator $0.1 <$ majority $0.205 <$ parity $\approx 0.5$; among functions where no variable has large influence, majority is the most stable (Mossel–O'Donnell–Oleszkiewicz).`,
          visual: (el, p) => curves(el, {
            x: { min: 0, max: 0.5, label: "flip probability δ" },
            y: { min: 0, max: 0.52, label: "Pr[f(x) ≠ f(y)]" },
            fns: [
              { label: "dictator: δ", color: "var(--s1)", f: (d) => d },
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
      prompt: (p) => T`In majority on $n = ${N(p.n)}$ voters (random $\pm1$ votes), a voter is pivotal if flipping their vote changes the outcome. What is the probability that voter $1$ is pivotal, approximately?`,
      answer: { type: "number", approx: true, tol: 0.01, value: (p) => majInf(p.n) },
      hints: [T`Voter $1$ is pivotal iff the other $n - 1$ votes split exactly evenly.`, T`$\binom{2m}{m}2^{-2m} \approx \frac{1}{\sqrt{\pi m}}$.`],
      solution: (p) => T`$\Pr[\text{the other } ${N(p.n - 1)} \text{ split evenly}] = \binom{${N(p.n - 1)}}{${N((p.n - 1) / 2)}}2^{-${N(p.n - 1)}} \approx \sqrt{\frac{2}{\pi n}} \approx ${N(majInf(p.n), 3)}$. Each voter's influence is $\Theta(1/\sqrt n)$ and the total influence is $\Theta(\sqrt n)$: about $\sqrt{2n/\pi} \approx ${N(Math.sqrt((2 * p.n) / Math.PI), 3)}$ here, the maximum possible for any monotone function.`,
      visual: (el, p) => curves(el, {
        x: { min: 3, max: 20001, log: true, label: "number of voters n" },
        y: { min: 1e-5, max: 1, log: true, label: "Pr[a given voter is pivotal]" },
        fns: [
          { label: "majority: √(2/(πn))", color: "var(--s1)", f: (n) => Math.sqrt(2 / (Math.PI * n)) },
          { label: "1/n", color: "var(--ink-3)", dash: "5 4", f: (n) => 1 / n },
        ],
        marks: [{ type: "point", x: p.n, y: majInf(p.n), color: "var(--s2)" }],
      }),
      takeaway: T`Majority: each influence $\approx\sqrt{2/(\pi n)}$, total $\approx\sqrt{2n/\pi}$.`,
      followups: [
        {
          id: "kkl",
          title: "Can every voter be even less pivotal?",
          teaser: "Is there a fair voting rule where every voter matters even less?",
          level: 3,
          prompt: () => T`Among balanced Boolean functions ($\E[f] = 0$) on $n$ bits where all variables play symmetric roles, how small can the maximum influence $\max_i\Inf_i[f]$ be?`,
          answer: { type: "choice", options: () => [T`$\Theta(1/n)$, e.g. a clever voting rule`, T`$\Theta(\log n/n)$, achieved by Tribes`, T`$\Theta(1/\sqrt n)$, achieved by majority`, T`$\Theta(1)$`], correct: () => 1, why: [T`Total influence is at least the variance, $1$, so the average influence is at least $1/n$; but KKL shows you can't get all of them that low.`, null, T`Majority's influences are $\Theta(1/\sqrt n)$, but you can do better.`, T`Majority already does better.`] },
          solution: () => T`Kahn–Kalai–Linial: every balanced $f$ has a variable with influence $\Omega(\frac{\log n}{n})$. Tribes (an OR of ANDs over disjoint blocks of about $\log_2 n - \log_2\ln n$ variables, tuned to be balanced) achieves $O(\frac{\log n}{n})$, so KKL is tight. The proof uses hypercontractivity: functions with all influences small must have their Fourier weight at high levels, which then forces the total influence up.`,
          takeaway: T`KKL: some influence is $\Omega(\log n/n)$; Tribes is optimal.`,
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
      hints: [T`$\sum_S\hat f(S)^3 \le \max_S\hat f(S)\cdot\sum_S\hat f(S)^2 = \max_S\hat f(S)$.`, T`Distance to $\chi_S$ is $\frac{1 - \hat f(S)}{2}$.`],
      solution: (p) => T`$2\cdot ${p.acc} - 1 = ${N(2 * p.acc - 1, 3)} \le \sum_S\hat f(S)^3 \le \max_S\hat f(S)$, so some $\hat f(S) \ge ${N(2 * p.acc - 1, 3)}$ and $\mathrm{dist}(f, \chi_S) = \frac{1 - \hat f(S)}{2} \le ${N(1 - p.acc, 3)}$. Rejection probability $\eps$ implies distance at most $\eps$, with a three-query test and no dependence on $n$. This is the prototype of every PCP soundness analysis.`,
      takeaway: "BLR: passing with probability 1 − ε means ε-close to a parity.",
    },
  ],
};
