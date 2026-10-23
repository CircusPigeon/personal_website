import { harmonic, normalTail, rng as makeRng } from "../num.js?v=6062a1f3a54a";
import { fmtTex as N, fmt } from "../format.js?v=6062a1f3a54a";
import { chart } from "../plot.js?v=6062a1f3a54a";
import { curves, pairedBars } from "../viz/pics.js?v=6062a1f3a54a";
import { controls, stats, div } from "../widgets.js?v=6062a1f3a54a";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

// E[max of exponentials with the given means] by inclusion–exclusion over subsets
function expMax(means) {
  const rates = means.map((m) => 1 / m);
  let s = 0;
  const n = rates.length;
  for (let mask = 1; mask < 1 << n; mask++) {
    let r = 0, bits = 0;
    for (let i = 0; i < n; i++) if (mask & (1 << i)) { r += rates[i]; bits++; }
    s += (bits % 2 ? 1 : -1) / r;
  }
  return s;
}
const frac = (m) => (Number.isInteger(m) ? `${m}` : m.toString());

export default {
  id: "distributions",
  name: "Distribution facts",
  short: "Distributions",
  area: "dist",
  blurb: "Geometric, exponential, uniform, normal: the handful of facts about them that keep coming up, and the paradoxes they explain.",
  seeAlso: ["poisson", "bins", "martingales"],
  learn: {
    intro: T`A small zoo of distributions covers most of what shows up in analyses: **geometric** and **exponential** waiting times, **Poisson** counts, **uniform** order statistics, and the **normal** distribution of sums. Knowing their means and variances is table stakes. The facts that save real work are structural:

    <ul>
      <li>Exponential and geometric times are **memoryless**: having waited tells you nothing about how much longer you'll wait.</li>
      <li>The **minimum of independent exponentials** is exponential with the summed rate, and each one wins with probability proportional to its rate.</li>
      <li>$n$ uniform points cut $[0,1]$ into $n+1$ pieces that are **exchangeable**: each has expected length $\frac{1}{n+1}$.</li>
      <li>If you sample an interval by landing in it, you favour **long intervals** (the inspection paradox).</li>
      <li>The **maximum** of $n$ samples grows like $\sqrt{2\ln n}$ for Gaussians, $\ln n$ for exponentials, and polynomially in $n$ for heavy tails.</li>
    </ul>`,
    facts: [
      { name: "Memorylessness", tex: T`$$X \sim \Expo(\lambda):\ \Pr[X > s + t \mid X > s] = \Pr[X > t] = e^{-\lambda t}$$`, when: T`The geometric distribution has the discrete version. These are the only memoryless distributions.` },
      { name: "Racing exponentials", tex: T`$$\min_i X_i \sim \Expo\Big(\sum_i \lambda_i\Big), \qquad \Pr[X_j \text{ is the minimum}] = \frac{\lambda_j}{\sum_i\lambda_i}$$`, when: T`For independent $X_i \sim \Expo(\lambda_i)$. The winner and the winning time are independent.` },
      { name: "Uniform order statistics", tex: T`$$U_{(k)} \sim \Betad(k, n-k+1), \qquad \E\big[U_{(k)}\big] = \frac{k}{n+1}$$`, when: T`The $k$-th smallest of $n$ independent $\Unif[0,1]$ points.` },
      { name: "Gaussian tail (Mills ratio)", tex: T`$$\Big(\frac1t - \frac1{t^3}\Big)\frac{e^{-t^2/2}}{\sqrt{2\pi}} \le \Pr[Z \ge t] \le \frac1t\cdot\frac{e^{-t^2/2}}{\sqrt{2\pi}}$$`, when: T`For $t > 0$. The cruder $\Pr[Z \ge t] \le e^{-t^2/2}$ is what most proofs need.` },
      { name: "Inspection paradox", tex: T`$$\E[\text{length of the gap you land in}] = \frac{\E[G^2]}{\E[G]} \ge \E[G], \qquad \E[\text{wait}] = \frac{\E[G^2]}{2\E[G]}$$`, when: "For a stationary stream of gaps G. Equality only when every gap is the same." },
    ],
    sections: [
      {
        title: "The table to know",
        body: T`<div class="table-wrap"><table>
          <thead><tr><th>Distribution</th><th>Mean</th><th>Variance</th><th>Typical role</th></tr></thead>
          <tbody>
            <tr><td>$\Ber(p)$</td><td>$p$</td><td>$p(1-p)$</td><td>an indicator</td></tr>
            <tr><td>$\Bin(n,p)$</td><td>$np$</td><td>$np(1-p)$</td><td>count of successes</td></tr>
            <tr><td>$\Geom(p)$ on $\{1,2,\dots\}$</td><td>$1/p$</td><td>$(1-p)/p^2$</td><td>trials until the first success</td></tr>
            <tr><td>$\Poi(\lambda)$</td><td>$\lambda$</td><td>$\lambda$</td><td>count of rare events</td></tr>
            <tr><td>$\Unif[a,b]$</td><td>$\frac{a+b}2$</td><td>$\frac{(b-a)^2}{12}$</td><td>hash values, random thresholds</td></tr>
            <tr><td>$\Expo(\lambda)$</td><td>$1/\lambda$</td><td>$1/\lambda^2$</td><td>waiting times</td></tr>
            <tr><td>$N(\mu,\sigma^2)$</td><td>$\mu$</td><td>$\sigma^2$</td><td>sums of many small terms</td></tr>
          </tbody></table></div>`,
      },
      {
        title: "Maxima and how they grow",
        body: T`For $n$ independent samples, $\Pr[\max \le x] = F(x)^n$, so the maximum sits where $n\Pr[X > x] \approx 1$.
        <ul>
          <li>Exponential: $ne^{-x} = 1$ at $x = \ln n$. Exactly, $\E[\max] = H_n$ (by memorylessness, the gaps between order statistics are $\Expo(n), \Expo(n-1), \dots$).</li>
          <li>Gaussian: $ne^{-x^2/2} \approx 1$ at $x \approx \sqrt{2\ln n}$, with a downward correction of order $\frac{\ln\ln n}{\sqrt{\ln n}}$.</li>
          <li>Pareto with tail $x^{-\alpha}$: $x \approx n^{1/\alpha}$. Heavy tails make the maximum comparable to the sum.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "The waiting-time paradox",
      caption: T`Buses arrive with gaps of average $10$ minutes; passengers turn up at uniformly random times and wait for the next bus (lines). With a regular schedule the average wait is $5$. With Poisson arrivals it is $10$: you are more likely to arrive during a long gap. Bunched buses are worse still.`,
      mount(el) {
        const r = makeRng();
        let mode = "poisson";
        controls(el, [
          { id: "mode", type: "seg", label: "bus gaps", options: [["regular", "every 10 min"], ["poisson", "Poisson"], ["bunched", "2 or 18 min"]], value: mode },
          { id: "go", type: "button", label: "New day", onClick: () => draw() },
        ], (v) => { mode = v.mode; draw(); });
        const box = div(el, "");
        const st = stats(el, [{ id: "gap", label: "Average gap" }, { id: "wait", label: "Average wait (5,000 passengers)" }, { id: "pred", label: "E[G²] / (2 E[G])" }]);
        const gapOf = () => (mode === "regular" ? 10 : mode === "poisson" ? r.exp(0.1) : r() < 0.5 ? 2 : 18);
        function draw() {
          const horizon = 6000;
          const buses = [];
          let t = mode === "regular" ? r() * 10 : 0;
          while (t < horizon + 100) { buses.push(t); t += gapOf(); }
          const gaps = buses.slice(1).map((b, i) => b - buses[i]);
          const mg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
          const m2 = gaps.reduce((a, b) => a + b * b, 0) / gaps.length;
          let wsum = 0;
          const W = 5000;
          for (let i = 0; i < W; i++) {
            const a = 50 + r() * (horizon - 100);
            let lo = 0, hi = buses.length - 1;
            while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (buses[mid] < a) lo = mid; else hi = mid; }
            wsum += buses[hi] - a;
          }
          st.update({ gap: `${fmt(mg, 3)} min`, wait: `${fmt(wsum / W, 3)} min`, pred: `${fmt(m2 / (2 * mg), 3)} min` });
          // picture: the first 120 minutes
          const width = Math.max(300, box.clientWidth || 600), H = 120, span = 120;
          const sx = (x) => 10 + ((x - 100) / span) * (width - 20);
          const svg = document.createElementNS(NS, "svg");
          svg.setAttribute("viewBox", `0 0 ${width} ${H}`);
          svg.setAttribute("class", "pic");
          const line = (x1, y1, x2, y2, cls, extra = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" ${extra}/>`;
          let html = line(10, 80, width - 10, 80, "edge");
          const inWin = buses.filter((b) => b >= 100 && b <= 100 + span);
          for (const b of inWin) html += `<rect x="${sx(b) - 3}" y="68" width="6" height="24" rx="2" fill="var(--s1)"/>`;
          for (let i = 0; i < 22; i++) {
            const a = 100 + r() * span;
            const nb = buses.find((b) => b >= a);
            if (nb == null || nb > 100 + span) continue;
            const y = 20 + (i % 5) * 9;
            html += line(sx(a), y, sx(nb), y, "", `stroke="var(--s2)" stroke-width="2" opacity="0.7"`);
            html += `<circle cx="${sx(a)}" cy="${y}" r="3.5" fill="var(--s2)"/>`;
          }
          html += `<text x="10" y="112" class="muted-text">${mode === "regular" ? "regular buses" : mode === "poisson" ? "Poisson buses" : "bunched buses"}: two hours shown (blue = bus, orange = a passenger's wait)</text>`;
          svg.innerHTML = html;
          box.innerHTML = "";
          box.appendChild(svg);
        }
        draw();
      },
    },
    thumbs: [
      T`Waiting for something with probability $p$ per try takes $1/p$ tries on average, with standard deviation about $1/p$ too.`,
      T`Competing exponential clocks: the first to ring is chosen proportionally to rates, and then everything restarts fresh.`,
      T`Whenever you sample "the interval containing a random point", expect size-biasing: it doubles the mean for exponential gaps.`,
      T`$n$ uniform points: the smallest is about $1/n$, the largest about $1 - 1/n$, typical gaps about $1/n$, the largest gap about $\ln n/n$.`,
    ],
    uses: [
      T`<b>Queueing and simulation:</b> Poisson arrivals and exponential services; the race of exponential clocks drives continuous-time Markov chains.`,
      T`<b>Algorithms with random thresholds:</b> random-shift partitioning, consistent hashing (each server's arc is a uniform spacing; the largest is $\Theta(\log n/n)$).`,
      T`<b>Streaming:</b> the minimum of $n$ uniform hash values is about $\frac{1}{n+1}$, the basis of distinct-element estimators.`,
      T`<b>Extreme values:</b> $\E[\max_i g_i] \le \sqrt{2\ln n}$ for standard Gaussians, used in Gaussian width and chaining arguments.`,
    ],
  },

  problems: [
    {
      id: "bus",
      title: "Waiting for the bus",
      level: 2,
      gen: (r) => ({ g: r.pick([10, 12, 15, 20]) }),
      prompt: (p) => T`Buses arrive at a stop as a Poisson process, on average once every $${p.g}$ minutes. You arrive at the stop at a uniformly random time, independent of the buses. What is your expected wait in minutes?`,
      answer: { type: "number", tol: 0.005, value: (p) => p.g, traps: [{ value: (p) => p.g / 2, say: "That's right for buses on a fixed schedule. Poisson gaps are random, and you tend to land in long ones." }] },
      hints: [T`The time until the next bus doesn't depend on how long it has been since the last one.`],
      solution: (p) => T`Interarrival times are $\Expo(1/${p.g})$, and by memorylessness the time from your arrival to the next bus is again $\Expo(1/${p.g})$, with mean $${p.g}$ minutes. Looking backwards, the time since the previous bus is also $\Expo$ with mean $${p.g}$ (the process reversed in time is also Poisson).`,
      check: (p, r) => {
        const buses = [];
        let t = 0;
        while (t < 2e6) { t += r.exp(1 / p.g); buses.push(t); }
        let w = 0, k = 0;
        for (let i = 0; i < 20000; i++) {
          const a = 100 + r() * 1.99e6;
          let lo = 0, hi = buses.length - 1;
          while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (buses[mid] < a) lo = mid; else hi = mid; }
          w += buses[hi] - a;
          k++;
        }
        return { value: w / k, tol: 0.04 };
      },
      takeaway: "Memorylessness: with Poisson arrivals your expected wait is the full mean gap.",
      followups: [
        {
          id: "bus-gap",
          title: "The gap you land in",
          teaser: "But the average gap is the same. So how long is the gap you land in?",
          level: 2,
          prompt: (p) => T`What is the expected length of the gap between buses that contains your arrival time?`,
          answer: { type: "number", tol: 0.005, value: (p) => 2 * p.g, traps: [{ value: (p) => p.g, say: "That's the average gap. Is the gap you land in a typical gap?" }] },
          hints: [T`It's the time back to the previous bus plus the time forward to the next one.`],
          solution: (p) => T`Backward time plus forward time: $${p.g} + ${p.g} = ${2 * p.g}$ minutes, twice the average gap. A random time lands in a gap with probability proportional to its length, so the gap you see is size-biased: its mean is $\E[G^2]/\E[G] = 2/\lambda^2 \cdot \lambda = 2/\lambda$.

          This is why your bus always seems to be late, why a randomly chosen person comes from a larger-than-average family, and why a random edge in a graph tends to touch high-degree vertices.`,
          takeaway: "Sampling by landing is size-biased sampling.",
        },
        {
          id: "bus-bunched",
          title: "Bunched buses",
          teaser: "Now the buses come in bunches: same average gap, different variance.",
          level: 2,
          gen: (r, p) => ({ ...p, a: r.pick([2, 4, 6]) }),
          prompt: (p) => T`Instead, each gap between buses is independently either $${p.a}$ or $${2 * p.g - p.a}$ minutes, with equal probability (so the average gap is still $${p.g}$). What is your expected wait?`,
          answer: { type: "number", tol: 0.005, value: (p) => (p.a * p.a + (2 * p.g - p.a) ** 2) / 2 / (2 * p.g) },
          hints: [T`$\E[\text{wait}] = \frac{\E[G^2]}{2\E[G]}$: you land in a gap with probability proportional to its length, then wait half of it on average.`],
          solution: (p) => {
            const b = 2 * p.g - p.a, m2 = (p.a * p.a + b * b) / 2;
            return T`$\E[G^2] = \tfrac12(${p.a}^2 + ${b}^2) = ${N(m2, 4)}$, so $\E[\text{wait}] = \frac{${N(m2, 4)}}{2\cdot ${p.g}} = ${N(m2 / (2 * p.g), 4)}$ minutes. Regular buses give $${p.g / 2}$, Poisson buses give $${p.g}$, and these bunched buses give $${N(m2 / (2 * p.g), 4)}$: the wait depends on the variance of the gaps, $\E[\text{wait}] = \frac{\E[G]}{2}\big(1 + \frac{\Var[G]}{\E[G]^2}\big)$.`;
          },
          visual: (el, p) => {
            const b = 2 * p.g - p.a, bunched = (p.a * p.a + b * b) / 2 / (2 * p.g);
            const names = ["", "regular", `${p.a} or ${b} min`, "Poisson"];
            chart(el, {
              height: 200,
              x: { min: 0.4, max: 3.6, ticks: [1, 2, 3], fmt: (v) => names[Math.round(v)] || "", tipFmt: (v) => names[Math.round(v)] },
              y: { min: 0, max: p.g * 1.2, label: `expected wait (minutes), mean gap ${p.g}` },
              series: [{ label: "expected wait", color: "var(--s1)", type: "bars", step: 1, data: [[1, p.g / 2], [2, bunched], [3, p.g]] }],
            });
          },
          takeaway: "Regularity is worth a lot: expected wait grows with the variance of the gaps.",
        },
      ],
    },

    {
      id: "hh",
      title: "HH versus HT",
      level: 2,
      prompt: () => T`You flip a fair coin until you see two heads in a row. What is the expected number of flips?`,
      answer: { type: "number", tol: 0.001, value: () => 6, traps: [{ value: () => 4, say: "That's the answer for HT. Does HH behave the same way?" }] },
      hints: [T`Let $a$ = expected remaining flips from scratch, $b$ = from just having flipped H. Write two equations.`],
      solution: () => T`From scratch: $a = 1 + \tfrac12 b + \tfrac12 a$. After an H: $b = 1 + \tfrac12\cdot 0 + \tfrac12 a$ (a T sends you back to scratch). Solving, $b = 4$ and $a = 6$.

      For HT the answer is $4$: after an H, a further H doesn't hurt (you still have an H at the end), so you just wait for the first H and then the first T, $2 + 2$. HH can be "almost done" and then reset by a T; HT can't. The gambler argument from Martingales gives both at once: $2^2 + 2$ for HH (it overlaps itself) and $2^2$ for HT.`,
      check: (p, r) => {
        let tot = 0;
        for (let t = 0; t < 20000; t++) { let prev = false, c = 0; for (;;) { c++; const h = r() < 0.5; if (h && prev) break; prev = h; } tot += c; }
        return { value: tot / 20000, tol: 0.03 };
      },
      takeaway: "Two patterns with the same probability per position can have different waiting times.",
      followups: [
        {
          id: "penney",
          title: "Penney's game",
          teaser: "Race them: which comes first?",
          level: 3,
          prompt: () => T`Two players watch the same sequence of fair flips. One wins if HH appears first, the other if TH appears first. What is the probability that TH wins?`,
          answer: { type: "number", tol: 0.002, value: () => 0.75 },
          hints: [T`HH can only win if it happens at the very start. Why?`],
          solution: () => T`If the first two flips are HH (probability $\tfrac14$), HH wins. Otherwise a T appears before any HH; from then on, the first H that comes is preceded by that T or a later one, so TH completes no later than HH could. So TH wins with probability $\tfrac34$.

          Here TH also has the shorter expected waiting time ($4$ against $6$), but that is not what decides a race: what matters is how the two patterns overlap each other. With patterns of length $3$ (Penney's game), whatever pattern the first player picks, the second can pick one that comes first with probability at least $2/3$. The relation "beats" is not transitive.`,
          takeaway: "Racing patterns is about overlaps between them, not their individual waiting times.",
        },
      ],
    },

    {
      id: "uniform-sum",
      title: "Add uniforms until you pass 1",
      level: 3,
      prompt: () => T`Draw independent $\Unif[0,1]$ numbers until their sum exceeds $1$. What is the expected number of draws?`,
      answer: { type: "number", tol: 0.001, value: () => Math.E, traps: [{ value: () => 2, say: T`$2$ draws have mean sum $1$, but the stopping rule isn't "until the mean passes 1".` }] },
      hints: [T`$\E[N] = \sum_{n \ge 0}\Pr[N > n]$, and $N > n$ means $U_1 + \dots + U_n \le 1$.`, T`$\Pr[U_1 + \dots + U_n \le 1]$ is the volume of a simplex.`],
      solution: () => T`$\Pr[N > n] = \Pr[U_1 + \dots + U_n \le 1] = \frac{1}{n!}$, the volume of the simplex $\{x \ge 0 : \sum x_i \le 1\}$. So
      $$\E[N] = \sum_{n \ge 0} \frac{1}{n!} = e \approx 2.718.$$`,
      check: (p, r) => {
        let tot = 0;
        for (let t = 0; t < 30000; t++) { let s = 0, c = 0; while (s <= 1) { s += r(); c++; } tot += c; }
        return { value: tot / 30000, tol: 0.02 };
      },
      visual: (el) => pairedBars(el, {
        a: { label: "Pr[N = n] = (n − 1)/n!", p: (n) => (n < 2 ? 0 : (n - 1) / [1, 1, 2, 6, 24, 120, 720, 5040][n]) },
        kmin: 2, kmax: 7, x: { label: "number of draws N" }, y: { label: "probability" },
      }),
      takeaway: T`$\Pr[U_1 + \dots + U_n \le 1] = 1/n!$, so the expected count is $e$.`,
      followups: [
        {
          id: "uniform-descent",
          title: "Until the first descent",
          teaser: "A different stopping rule. Same answer?",
          level: 3,
          prompt: () => T`Now draw independent uniforms until one is smaller than the one before it. What is the expected number of draws (including the smaller one)?`,
          answer: { type: "number", tol: 0.001, value: () => Math.E },
          hints: [T`$N > n$ iff the first $n$ draws are increasing.`],
          solution: () => T`$\Pr[N > n] = \Pr[U_1 < U_2 < \dots < U_n] = \frac1{n!}$ (one of $n!$ equally likely orderings). So again $\E[N] = \sum_n 1/n! = e$. The two problems are the same computation; $e$ shows up whenever "the first $n$ steps are all fine" has probability $1/n!$.`,
          takeaway: T`Any stopping rule with $\Pr[N > n] = 1/n!$ has mean $e$.`,
        },
      ],
    },

    {
      id: "minexp",
      title: "Which server fails first?",
      level: 1,
      gen: (r) => ({ means: r.pick([[1, 2, 3], [2, 3, 6], [1, 1, 2], [1, 2, 4]]) }),
      prompt: (p) => T`Three servers have independent exponential lifetimes with means $${p.means.map(frac).join(", ")}$ years. What is the expected time until the first one fails, in years?`,
      answer: { type: "number", tol: 0.002, value: (p) => 1 / p.means.reduce((s, m) => s + 1 / m, 0), traps: [{ value: (p) => Math.min(...p.means), say: "The minimum of the means isn't the mean of the minimum." }] },
      hints: [T`The minimum of independent exponentials is exponential with the sum of the rates.`],
      solution: (p) => {
        const rate = p.means.reduce((s, m) => s + 1 / m, 0);
        return T`Rates are $${p.means.map((m) => T`1/${frac(m)}`).join(" + ")} = ${N(rate, 4)}$ per year, so the first failure is $\Expo(${N(rate, 4)})$ with mean $1/${N(rate, 4)} = ${N(1 / rate, 4)}$ years. ($\Pr[\min > t] = \prod_i e^{-\lambda_i t} = e^{-(\sum\lambda_i)t}$.)`;
      },
      takeaway: "Rates add when exponential clocks compete.",
      followups: [
        {
          id: "minexp-who",
          title: "Who fails first",
          teaser: "Which one is it likely to be?",
          level: 1,
          prompt: (p) => T`What is the probability that the server with mean lifetime $${frac(p.means[0])}$ fails first?`,
          answer: { type: "number", tol: 0.002, value: (p) => (1 / p.means[0]) / p.means.reduce((s, m) => s + 1 / m, 0) },
          solution: (p) => T`Proportional to its rate: $\frac{1/${frac(p.means[0])}}{${N(p.means.reduce((s, m) => s + 1 / m, 0), 4)}} = ${N((1 / p.means[0]) / p.means.reduce((s, m) => s + 1 / m, 0), 4)}$. And by memorylessness, once it fails the other two start afresh, as if new: this "race and restart" picture is how continuous-time Markov chains are simulated.`,
          takeaway: T`$\Pr[j \text{ first}] = \lambda_j/\sum_i\lambda_i$.`,
        },
        {
          id: "minexp-all",
          title: "Until all have failed",
          teaser: "And the last failure?",
          level: 2,
          prompt: (p) => T`What is the expected time until all three servers have failed?`,
          answer: { type: "number", approx: true, tol: 0.002, value: (p) => expMax(p.means) },
          hints: [T`$\max = \sum_i X_i - \sum_{i<j}\min(X_i, X_j) + \min(X_1, X_2, X_3)$ (inclusion–exclusion for max and min).`],
          solution: (p) => {
            const m = p.means, r = m.map((x) => 1 / x);
            const pairs = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => 1 / (r[i] + r[j]));
            return T`$\E[\max] = \sum_i \frac1{\lambda_i} - \sum_{i<j}\frac{1}{\lambda_i + \lambda_j} + \frac{1}{\lambda_1 + \lambda_2 + \lambda_3} = ${N(m.reduce((a, b) => a + b, 0), 4)} - ${N(pairs.reduce((a, b) => a + b, 0), 4)} + ${N(1 / (r[0] + r[1] + r[2]), 4)} = ${N(expMax(m), 4)}$ years.

            The longest-lived server dominates: compare with the largest single mean, $${Math.max(...m)}$. For $n$ identical $\Expo(1)$ lifetimes the same formula gives $H_n$.`;
          },
          check: (p, r) => {
            let tot = 0;
            for (let t = 0; t < 20000; t++) tot += Math.max(...p.means.map((m) => r.exp(1 / m)));
            return { value: tot / 20000, tol: 0.03 };
          },
          takeaway: "Inclusion–exclusion turns a maximum into minima, and minima of exponentials are easy.",
        },
      ],
    },

    {
      id: "maxgauss",
      title: "The largest of a million Gaussians",
      level: 2,
      prompt: () => T`You draw $10^6$ independent standard normal samples. The largest one is typically about`,
      answer: {
        type: "choice",
        options: () => ["3", "5", "14", "1000"],
        correct: () => 1,
        why: [T`$\Pr[Z \ge 3] \approx 0.00135$; among a million samples about $1350$ exceed $3$.`, null, T`That's the scale for exponential samples ($\ln n$). Gaussian tails are much lighter.`, T`Gaussian tails fall like $e^{-x^2/2}$; values in the hundreds never happen.`],
      },
      hints: [T`The maximum sits where $n\Pr[Z \ge x] \approx 1$.`, T`$\Pr[Z \ge x] \approx e^{-x^2/2}/(x\sqrt{2\pi})$.`],
      solution: () => T`Solve $10^6\Pr[Z \ge x] \approx 1$: $\Pr[Z \ge 4.75] \approx ${N(normalTail(4.75), 2)}$. The expected maximum is about $4.86$, a little below the leading-order $\sqrt{2\ln n} = ${N(Math.sqrt(2 * Math.log(1e6)), 3)}$.

      Gaussian maxima grow extremely slowly: going from $10^6$ to $10^{12}$ samples only takes the max from about $4.9$ to about $7$.`,
      takeaway: T`$\max$ of $n$ standard Gaussians $\approx \sqrt{2\ln n}$.`,
      followups: [
        {
          id: "maxexp",
          title: "Exponential samples",
          teaser: "Same question for exponential samples.",
          level: 2,
          prompt: () => T`Now draw $10^6$ independent $\Expo(1)$ samples. What is the expected value of the largest?`,
          answer: { type: "number", approx: true, tol: 0.002, value: () => harmonic(1e6), traps: [{ value: () => Math.log(1e6), say: T`$\ln n$ is the leading term; the exact expectation has a constant more.` }] },
          hints: [T`Sort the samples. The smallest is $\Expo(n)$; after it, by memorylessness, the rest start afresh.`],
          solution: () => T`The gaps between consecutive order statistics are independent, $\Expo(n), \Expo(n-1), \dots, \Expo(1)$, so $\E[\max] = \frac1n + \frac1{n-1} + \dots + 1 = H_n \approx ${N(harmonic(1e6), 5)}$.

          Gaussian maxima grow like $\sqrt{2\ln n}$, exponential maxima like $\ln n$, and for a Pareto tail $\Pr[X > x] = x^{-\alpha}$ like $n^{1/\alpha}$. The tail decides everything.`,
          visual: (el) => curves(el, {
            x: { min: 10, max: 1e9, log: true, label: "number of samples n" },
            y: { min: 0, max: 22, label: "expected maximum" },
            fns: [
              { label: "Exp(1): H_n", color: "var(--s2)", f: (n) => Math.log(n) + 0.5772 + 1 / (2 * n) },
              { label: "N(0, 1): ≈ √(2 ln n) minus a correction", color: "var(--s1)", f: (n) => { const a = Math.sqrt(2 * Math.log(n)); return a - (Math.log(Math.log(n)) + Math.log(4 * Math.PI) - 2 * 0.5772) / (2 * a); } },
            ],
          }),
          takeaway: T`$\E[\max \text{ of } n \text{ i.i.d. } \Expo(1)] = H_n$.`,
        },
      ],
    },
  ],
};
