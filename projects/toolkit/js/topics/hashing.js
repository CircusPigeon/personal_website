import { rng as makeRng } from "../num.js?v=eb7b8f9bfc66";
import { fmtTex as N, fmt } from "../format.js?v=eb7b8f9bfc66";
import { chart } from "../plot.js?v=eb7b8f9bfc66";
import { controls, stats } from "../widgets.js?v=eb7b8f9bfc66";

const T = String.raw;
const probeMiss = (a) => 0.5 * (1 + 1 / (1 - a) ** 2);
const probeHit = (a) => 0.5 * (1 + 1 / (1 - a));

// Average probes for a failed search under linear probing, simulated on a table of m cells.
function simLinear(a, m, r) {
  const t = new Uint8Array(m), n = Math.floor(a * m);
  for (let i = 0; i < n; i++) { let x = Math.floor(r() * m); while (t[x]) x = (x + 1) % m; t[x] = 1; }
  let s = 0; const q = 3000;
  for (let i = 0; i < q; i++) { let x = Math.floor(r() * m), c = 1; while (t[x]) { x = (x + 1) % m; c++; } s += c; }
  return s / q;
}
function simRandom(a, m, r) {
  const t = new Uint8Array(m), n = Math.floor(a * m);
  for (let i = 0; i < n; i++) { let x = Math.floor(r() * m); while (t[x]) x = Math.floor(r() * m); t[x] = 1; }
  let s = 0; const q = 3000;
  for (let i = 0; i < q; i++) { let c = 1; while (t[Math.floor(r() * m)]) c++; s += c; }
  return s / q;
}
function simChain(a, m, r) {
  const c = new Int32Array(m), n = Math.floor(a * m);
  for (let i = 0; i < n; i++) c[Math.floor(r() * m)]++;
  let s = 0; const q = 3000;
  for (let i = 0; i < q; i++) s += 1 + c[Math.floor(r() * m)];
  return s / q;
}

const DISP = [
  { keys: [3, 3, 4, 4, 4, 7, 7] },
  { keys: [1, 1, 1, 2, 5, 5] },
  { keys: [2, 2, 3, 3, 3, 3, 8, 8] },
];
function occupied(keys) {
  const t = new Set();
  for (const k of keys) { let x = k; while (t.has(x)) x++; t.add(x); }
  return [...t].sort((a, b) => a - b);
}
const dispTotal = (keys) => occupied(keys).reduce((a, b) => a + b, 0) - keys.reduce((a, b) => a + b, 0);

export default {
  id: "hashing",
  name: "Hashing",
  short: "Hashing",
  area: "ds",
  blurb: "Universal families, perfect hashing, linear probing and cuckoo tables, and how much independence each one really needs.",
  seeAlso: ["sketching", "bins", "smallbias", "structures"],
  learn: {
    intro: T`A hash table stores $n$ keys from a huge universe in about $n$ cells, with constant expected time per lookup. A fixed hash function can't guarantee that, because some input always maps everything to one cell. So we choose the function at random, after the input is fixed.

    A truly random function would take far too many bits to store, so the real question is how little randomness suffices. A **universal** family only promises that two given keys collide with probability at most $\frac1m$, which takes two numbers to describe. That's already enough for chaining and for perfect hashing, since both analyses only count colliding pairs.

    Other schemes need more. **Linear probing** stores a key in the first empty cell at or after its hash value. It's sensitive to clusters and needs more independence. **Cuckoo hashing** gives each key two possible cells and moves keys between them to make room. It gets worst-case constant lookups as long as the **load** $\alpha = \frac nm$, the ratio of keys to cells, stays below $\tfrac12$. The recurring tool is to count colliding pairs, because a pair only involves two keys, and pairwise independence controls it exactly.`,
    facts: [
      { name: "Universal hashing", tex: T`$$\begin{aligned} \Pr_h[h(x) = h(y)] &\le \frac1m \quad (x \ne y) \\ h(x) &= \big((ax + b) \bmod p\big) \bmod m \end{aligned}$$`, when: T`With a prime $p$ larger than the universe, and $a \ne 0$ and $b$ random. Two numbers below $p$ describe the function.` },
      { name: "Chaining", tex: T`$$\begin{aligned} \E[\text{chain at a new key}] &\le \frac nm \\ \E[\text{chain at a stored key}] &\le 1 + \frac{n - 1}{m} \end{aligned}$$`, when: T`It needs only universality. With a fully random function, the longest chain at $n = m$ is about $\frac{\log n}{\log\log n}$.` },
      { name: "Perfect hashing (FKS)", tex: T`$$\begin{gathered} \E\Big[\sum_in_i^2\Big] = n + \frac{n(n - 1)}{m} \\ m = n^2 \implies \Pr[\text{no collision}] \ge \tfrac12 \end{gathered}$$`, when: T`FKS is the two-level scheme of Fredman, Komlós and Szemerédi. Here $n_i$ is the number of keys in cell $i$, and the identity holds with equality for a pairwise independent family. Hash into $n$ cells, then give cell $i$ its own table of size $n_i^2$. The total space is linear, with no collisions at all.` },
      { name: "Linear probing", tex: T`$$\begin{aligned} \text{hit} &\to \frac12\Big(1 + \frac1{1 - \alpha}\Big) \\ \text{miss} &\to \frac12\Big(1 + \frac1{(1 - \alpha)^2}\Big) \end{aligned}$$`, when: T`Knuth's formulas for probes at load $\alpha$, with a fully random function. $5$-wise independence, where any $5$ keys get independent hash values, is enough for constant expected time (Pagh, Pagh and Ružić), and $4$-wise isn't (Pătraşcu and Thorup).` },
      { name: "Cuckoo hashing", tex: T`$$\begin{gathered} \text{two tables of size } r,\ n < r \\ \implies O(1) \text{ worst-case lookups} \end{gathered}$$`, when: "Each key has two possible cells, one per table, and a lookup checks both. An insertion evicts keys along a path, with constant expected time." },
    ],
    sections: [
      {
        title: "Worked example, building a perfect hash table",
        body: T`Take $n = 100$ keys. We want no collisions at all and linear space, using only pairwise independent functions.

        <ul>
          <li><b>First level.</b> Hash into $100$ cells. Let $n_i$ be the number of keys in cell $i$. The number of colliding pairs is $\sum_i\binom{n_i}{2}$, with expected value $\binom{100}{2}\frac1{100} = 49.5$.</li>
          <li><b>Space.</b> Since $n_i^2 = 2\binom{n_i}{2} + n_i$, we get $\E\big[\sum_in_i^2\big] = 2\cdot49.5 + 100 = 199$. By Markov this is below $398$ with probability at least $\tfrac12$. If not, try again.</li>
          <li><b>Second level.</b> Give cell $i$ its own table of $n_i^2$ cells. The expected number of collisions there is $\binom{n_i}{2}\frac1{n_i^2} < \tfrac12$, so by Markov a random function has none with probability above $\tfrac12$. Retry until one works.</li>
        </ul>

        That gives lookups in two probes, with $100 + \sum_in_i^2$ cells in total, under $500$. A single table free of collisions would need $n^2 = 10000$ cells, so splitting into two levels is what makes this linear.`,
      },
      {
        title: T`Why $ax + b$ is pairwise independent`,
        body: T`Work modulo a prime $p$, with $a$ and $b$ uniform and independent, and take two different keys $x \ne y$. The map $(a, b) \mapsto (ax + b, ay + b)$ is a bijection on pairs, because given the two outputs you can solve for $a = \frac{h(x) - h(y)}{x - y}$ and then for $b$. So the pair of outputs is uniform over all $p^2$ pairs, and that's pairwise independence.

        Restricting to $a \ne 0$ makes the two outputs distinct, and reducing modulo $m$ then gives collision probability at most $\frac1m$. The family has only $p^2$ functions, so it takes about $2\log_2p$ random bits to choose one. A fully random function on the same universe would take about $p\log_2m$ bits.`,
      },
      {
        title: "Why linear probing clusters",
        body: T`A key that lands in a run of occupied cells extends that run. A long run is a big target, so it grows faster than short ones, and runs merge when they meet. That's why the cost grows as $\frac1{(1 - \alpha)^2}$, while an ideal scheme that probes random cells pays only $\frac1{1 - \alpha}$.

        At load $\tfrac12$ the cost is just $2.5$ probes for a miss, and the probes are next to each other in memory, which makes linear probing very fast in practice. The penalty only shows up as the table fills, and the playground below shows how sharply. The clustering also explains why weak hash functions hurt it, since a function that maps runs of keys to runs of cells starts with clusters already formed.`,
      },
      {
        title: "Cuckoo hashing as a graph",
        body: T`Make a graph whose vertices are the cells and whose edges are the keys, each key joining its two possible cells. A set of keys fits exactly when every connected component has at most as many edges as vertices, so a component may contain at most one cycle.

        So the question is one about random graphs. A random graph with small components is almost entirely trees, with a stray cycle now and then, and insertions succeed. Once a giant component appears, it has many more edges than vertices, and cuckoo hashing fails. An insertion follows a path in the component, and in the sparse phase those paths are short, which is why the expected time is constant.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>The function is random, not the keys.</b> The guarantees hold for any fixed set of keys, as long as the keys don't depend on the function. An attacker who can see or probe the function can force collisions.</li>
          <li><b>Expected versus worst case.</b> Universal hashing bounds the expected length of a chain, not the longest one. Perfect hashing and cuckoo hashing bound the worst case for lookups, and pay for it during construction.</li>
          <li><b>Pairwise independence has limits.</b> It controls means and variances of counts, but not the tails. Its bound on the longest chain is much weaker than the truth for random functions.</li>
          <li><b>Load factors differ between schemes.</b> Chaining works with $\alpha > 1$, while open addressing needs $\alpha < 1$, and cuckoo hashing needs total load below $\tfrac12$.</li>
          <li><b>Deletions.</b> Linear probing can't just clear a cell, because that breaks later searches passing through it. Use a tombstone or move keys back.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "How probes grow with load",
      caption: T`Curves show the theoretical number of cells examined by a failed search, and the dots show a simulation on a table of $4000$ cells at the load you pick. Chaining barely notices the load, random probing blows up near $1$, and linear probing blows up much sooner because of clustering.`,
      mount(el) {
        const r = makeRng(5);
        let a = 0.5;
        controls(el, [
          { id: "a", type: "range", label: "load", min: 0.1, max: 0.95, step: 0.05, value: a, fmt: (v) => fmt(v, 2) },
          { id: "go", type: "button", label: "Simulate again", onClick: () => draw() },
        ], (v) => { a = v.a; draw(); });
        const ch = chart(el, { height: 250, x: { min: 0, max: 1 }, y: { min: 1, max: 100, log: true }, series: [] });
        const st = stats(el, [{ id: "c", label: "Chaining" }, { id: "p", label: "Random probing" }, { id: "l", label: "Linear probing" }]);
        const grid = Array.from({ length: 91 }, (_, i) => 0.05 + i * 0.01);
        function draw() {
          const m = 4000, sc = simChain(a, m, r), sp = simRandom(a, m, r), sl = simLinear(a, m, r);
          ch.update({
            x: { min: 0, max: 1, label: "load", name: "load" },
            y: { min: 1, max: 100, log: true, label: "cells examined by a failed search", name: "cells" },
            series: [
              { label: "Chaining", color: "var(--s1)", type: "line", data: grid.map((x) => [x, 1 + x]) },
              { label: "Random probing", color: "var(--s2)", type: "line", data: grid.map((x) => [x, 1 / (1 - x)]) },
              { label: "Linear probing", color: "var(--s3)", type: "line", data: grid.map((x) => [x, probeMiss(x)]) },
              { label: "Simulated", color: "var(--ink-2)", type: "dots", data: [[a, sc], [a, sp], [a, sl]] },
            ],
          });
          st.update({ c: fmt(sc, 3), p: fmt(sp, 3), l: fmt(sl, 3) });
        }
        draw();
      },
    },
    thumbs: [
      T`To bound anything about a hash table with weak randomness, count colliding pairs. Their expected number only needs pairwise independence.`,
      T`Turn a count of pairs into a statement about cells with $n_i^2 = 2\binom{n_i}{2} + n_i$.`,
      T`Markov on the number of colliding pairs gives "no collisions at all" once $m$ is about $n^2$, the birthday bound.`,
      T`When hashing with two choices, draw the graph with cells as vertices and keys as edges. Questions about the table become questions about the graph.`,
    ],
    uses: [
      T`<b>Dictionaries everywhere.</b> Compilers, databases and language runtimes rely on hash tables, usually with linear probing or a close relative.`,
      T`<b>Static dictionaries.</b> Perfect hashing gives constant worst-case lookups for a fixed key set.`,
      T`<b>Load balancing.</b> Consistent hashing assigns keys to servers so that a server leaving moves only a small fraction of keys.`,
      T`<b>Derandomization.</b> Pairwise independent hash functions need few random bits, so an algorithm that uses only them can be run by trying every seed.`,
    ],
    refs: [
      { title: "Probability and Computing", by: "Michael Mitzenmacher and Eli Upfal", year: 2017, note: T`Chapter 15 covers universal hashing and perfect hashing, and chapter 17 covers cuckoo hashing and two choices.` },
      { title: "High Speed Hashing for Integers and Strings", by: "Mikkel Thorup", year: 2015, url: "https://arxiv.org/abs/1504.06804", note: T`Lecture notes on practical hash functions with provable guarantees, including tabulation.` },
      { title: "The Art of Computer Programming, Volume 3", by: "Donald Knuth", year: 1998, note: T`Section 6.4 analyses chaining and linear probing exactly.` },
    ],
  },

  problems: [
    {
      id: "collisions",
      title: "Expected collisions",
      level: 1,
      gen: (r) => r.pick([{ n: 1000, m: 1000000 }, { n: 100, m: 10000 }, { n: 2000, m: 4000000 }]),
      prompt: (p) => T`$${N(p.n)}$ keys are hashed into $${N(p.m)}$ cells by a function from a universal family. What is the largest possible expected number of colliding pairs?`,
      answer: { type: "number", value: (p) => (p.n * (p.n - 1)) / 2 / p.m, traps: [{ value: (p) => p.n / p.m, say: "That's the chance that one new key hits an occupied cell. Collisions are counted over all pairs." }] },
      hints: [T`Use linearity over the $\binom n2$ pairs, each colliding with probability at most $\frac1m$.`],
      solution: (p) => T`$\binom{${p.n}}{2}\cdot\frac1{${N(p.m)}} = ${N((p.n * (p.n - 1)) / 2 / p.m, 4)}$. So about $\frac{n^2}{2m}$ pairs collide on average. It's the birthday calculation, and it needs no independence beyond pairs.`,
      takeaway: T`The expected number of collisions is about $\frac{n^2}{2m}$, and universality alone gives it.`,
      followups: [
        {
          id: "nocollision",
          title: "No collisions at all",
          teaser: "From an expectation to a probability.",
          level: 1,
          gen: (r, parent) => parent,
          prompt: (p) => T`With those same $${N(p.n)}$ keys and $${N(p.m)}$ cells, what lower bound does Markov's inequality give on the probability that there are no collisions at all?`,
          answer: { type: "number", approx: true, value: (p) => 1 - (p.n * (p.n - 1)) / 2 / p.m },
          hints: [T`No collisions means the count of colliding pairs is less than $1$. Bound $\Pr[\text{count} \ge 1]$.`],
          solution: (p) => T`$\Pr[\text{count} \ge 1] \le \E[\text{count}] \approx ${N((p.n * (p.n - 1)) / 2 / p.m, 4)}$, so the probability of no collisions is at least about $${N(1 - (p.n * (p.n - 1)) / 2 / p.m, 4)}$. A table of size $n^2$ is free of collisions at least half the time, which is the base of perfect hashing.`,
          takeaway: T`A table of $n^2$ cells has no collisions with probability at least $\tfrac12$.`,
        },
      ],
    },

    {
      id: "seedsize",
      title: "How many random bits does a hash function need?",
      level: 1,
      prompt: () => T`Keys have $32$ bits, and you use $h(x) = ax + b$, computed in the field with $2^{32}$ elements, keeping the top $16$ bits of the result. Here $a$ and $b$ are random. How many random bits does this function take to describe?`,
      answer: { type: "number", int: true, value: () => 64, traps: [{ value: () => 2 ** 36, say: T`That's a fully random function, with $16$ bits for each of $2^{32}$ keys. Avoiding this is the whole point of a universal family.` }] },
      hints: [T`The function is determined by $a$ and $b$. How many bits does each take?`],
      solution: () => T`$a$ and $b$ take $32$ bits each, so $64$ bits in total. A fully random function from $32$ bits to $16$ bits would take $16\cdot2^{32} = 2^{36}$ bits, about $8.6$ gigabytes. For anything that only looks at pairs of keys, the two are equally good.`,
      takeaway: "Pairwise independence takes two field elements to describe, instead of a table with one entry per key.",
    },

    {
      id: "fks",
      title: "The size of the second level",
      level: 2,
      gen: (r) => ({ n: r.pick([1000, 10000]) }),
      prompt: (p) => T`$${N(p.n)}$ keys are hashed into $${N(p.n)}$ cells by a pairwise independent function, where $n_i$ is the number of keys in cell $i$. What is $\E\big[\sum_in_i^2\big]$?`,
      answer: { type: "number", value: (p) => 2 * p.n - 1, traps: [{ value: (p) => p.n, say: T`That's $\E\big[\sum_in_i\big]$. Squares weigh crowded cells more heavily.` }] },
      hints: [
        T`Write $n_i^2 = n_i + 2\binom{n_i}{2}$. The $\sum_i\binom{n_i}{2}$ part counts colliding pairs.`,
        T`The expected number of colliding pairs is $\binom n2\frac1n = \frac{n - 1}{2}$.`,
      ],
      solution: (p) => T`$\E\big[\sum_in_i^2\big] = n + 2\cdot\frac{n - 1}{2} = 2n - 1 = ${N(2 * p.n - 1)}$. So the second-level tables of size $n_i^2$ take fewer than $2n$ cells on average. This is the calculation that makes FKS perfect hashing linear in space, and it uses only pairwise independence.`,
      takeaway: T`$\E\big[\sum_in_i^2\big] < 2n$ for $n$ keys in $n$ cells, so squared-size second-level tables fit in linear space.`,
      check: (p, r) => { const n = p.n; let tot = 0; const R = 12; for (let t = 0; t < R; t++) { const c = new Int32Array(n); for (let i = 0; i < n; i++) c[Math.floor(r() * n)]++; for (let i = 0; i < n; i++) tot += c[i] * c[i]; } return { value: tot / R, tol: 0.02 }; },
      followups: [
        {
          id: "fksopt",
          title: "How big should the first level be?",
          teaser: "Balance the two levels.",
          level: 2,
          gen: (r, parent) => parent,
          prompt: (p) => T`With $${N(p.n)}$ keys, the first level has $m$ cells, and the second level has $\sum_in_i^2$ cells in total. Over all choices of $m$, what is the smallest expected total, approximately?`,
          answer: { type: "number", approx: true, value: (p) => 3 * p.n },
          hints: [T`The expected total is $m + n + \frac{n(n - 1)}{m}$. Use AM–GM on the terms that depend on $m$.`],
          solution: (p) => T`$m + \frac{n(n - 1)}{m}$ is smallest at $m = \sqrt{n(n - 1)} \approx n$, where it's about $2n$. The total is about $3n = ${N(3 * p.n)}$. So the natural choice, $m = n$, is also the best one, with the two levels using $n$ and $2n$ cells.`,
          takeaway: T`Taking the first level to have $n$ cells is optimal, for a total of about $3n$ cells.`,
        },
      ],
    },

    {
      id: "probing",
      title: "Probes at high load",
      level: 2,
      gen: (r) => ({ a: r.pick([0.5, 0.75, 0.9]) }),
      prompt: (p) => T`A linear probing table is $${p.a * 100}\%$ full. Using Knuth's formula, how many cells does a failed search examine on average?`,
      answer: { type: "number", value: (p) => probeMiss(p.a), traps: [{ value: (p) => 1 / (1 - p.a), say: "That's random probing. Linear probing pays more, because runs of occupied cells attract more keys." }, { value: (p) => probeHit(p.a), say: "That's a successful search. A failed search has to run to the end of its cluster." }] },
      hints: [T`The formula for a miss is $\frac12\big(1 + \frac1{(1 - \alpha)^2}\big)$.`],
      solution: (p) => T`$\frac12\big(1 + \frac1{${N(1 - p.a, 2)}^2}\big) = ${N(probeMiss(p.a), 3)}$. Random probing at this load would examine $${N(1 / (1 - p.a), 3)}$ cells. Linear probing's extra cost is the clustering, and it grows as the square of $\frac1{1 - \alpha}$. Below about $70\%$ load the difference is small, and it pays for itself with better cache behaviour.`,
      takeaway: T`Linear probing's miss cost grows like $\frac1{(1 - \alpha)^2}$, so it's fast at moderate load and bad near full.`,
      check: (p, r) => { let s = 0; const R = 4; for (let t = 0; t < R; t++) s += simLinear(p.a, 20000, r); return { value: s / R, tol: 0.2 }; },
      followups: [
        {
          id: "probinghit",
          title: "A successful search",
          teaser: "How much cheaper is a hit?",
          level: 1,
          gen: (r, parent) => parent,
          prompt: (p) => T`At the same load of $${p.a * 100}\%$, how many cells does a successful search examine on average?`,
          answer: { type: "number", value: (p) => probeHit(p.a) },
          hints: [T`The formula for a hit is $\frac12\big(1 + \frac1{1 - \alpha}\big)$.`],
          solution: (p) => T`$\frac12\big(1 + \frac1{${N(1 - p.a, 2)}}\big) = ${N(probeHit(p.a), 3)}$. A search for a stored key retraces its insertion, and most keys were inserted when the table was emptier. So a hit costs far less than a miss at the same load.`,
          takeaway: "A hit retraces an insertion made when the table was emptier, so it costs much less than a miss.",
        },
      ],
    },

    {
      id: "tabulation",
      title: "Tabulation hashing has a blind spot",
      level: 2,
      prompt: () => T`Simple tabulation splits a key into two characters and sets $h(c_1c_2) = T_1[c_1] \oplus T_2[c_2]$, where every table entry is an independent uniform $16$-bit value. Take characters $a \ne b$ and $c \ne d$. What is the probability that $h(ac) \oplus h(ad) \oplus h(bc) \oplus h(bd) = 0$?`,
      answer: { type: "number", value: () => 1, traps: [{ value: () => 2 ** -16, say: "That would hold if the four hash values were independent. Look at which table entries each one uses." }] },
      hints: [T`Write out all four hash values in terms of $T_1[a]$, $T_1[b]$, $T_2[c]$ and $T_2[d]$. How often does each entry appear?`],
      solution: () => T`Each of the four entries appears exactly twice, for example $T_1[a]$ in $h(ac)$ and in $h(ad)$. So everything cancels, and the XOR is always $0$, with probability $1$. So simple tabulation isn't $4$-wise independent, though it is $3$-wise. Even so, Pătraşcu and Thorup showed it performs as if fully random for linear probing and many other uses. Independence isn't the only thing that matters.`,
      takeaway: "Simple tabulation is 3-wise but not 4-wise independent, yet it still behaves well for linear probing.",
      check: (p, r) => { let ok = 0; const m = 2000; for (let t = 0; t < m; t++) { const A = Math.floor(r() * 65536), B = Math.floor(r() * 65536), C = Math.floor(r() * 65536), D = Math.floor(r() * 65536); if (((A ^ C) ^ (A ^ D) ^ (B ^ C) ^ (B ^ D)) === 0) ok++; } return { value: ok / m, tol: 1e-9 }; },
    },

    {
      id: "cuckoothreshold",
      title: "Why cuckoo hashing stops at one half",
      level: 2,
      prompt: () => T`Cuckoo hashing uses two tables of $r$ cells each, so there are $2r$ cells. Each of $n$ keys is an edge between its two cells, one in each table. Erdős and Rényi's theorem on random graphs says a giant component appears once the average degree passes $1$. At what load, $\frac{n}{2r}$, does that happen?`,
      answer: { type: "number", value: () => 0.5, traps: [{ value: () => 1, say: T`That's when the number of keys equals the number of cells. The graph breaks down long before that, once the average degree reaches $1$.` }] },
      hints: [T`A graph with $2r$ vertices and $n$ edges has average degree $\frac{2n}{2r} = \frac nr$.`],
      solution: () => T`The average degree is $\frac nr$, which reaches $1$ at $n = r$, so the load is $\frac{r}{2r} = \tfrac12$. Below this, components are small and contain at most one cycle, so all keys fit. Above it, the giant component has more edges than vertices, so insertions fail. Giving each key three choices, or letting each cell hold two keys, pushes the threshold to around $90\%$.`,
      takeaway: "Cuckoo hashing's limit is the giant component threshold of a random graph.",
    },

    {
      id: "pairwiseload",
      title: "What pairwise independence says about the longest chain",
      level: 3,
      prompt: () => T`$10^6$ keys are hashed into $10^6$ cells by a pairwise independent function. Using only that property, what bound on the longest chain can you prove that holds with probability at least $\tfrac12$?`,
      answer: {
        type: "number", approx: true,
        value: () => Math.sqrt(2e6),
        traps: [
          { value: () => 9, say: "That's the longest chain for a fully random function. Pairwise independence alone can't see that far into the tail." },
          { value: () => 1000, say: T`Close, but the count of pairs in a chain of length $\ell$ is $\frac{\ell^2}{2}$, not $\ell^2$.` },
        ],
      },
      hints: [
        T`Let $C$ be the number of colliding pairs. Pairwise independence gives $\E[C] = \binom n2\frac1n \approx \frac n2$, and Markov then bounds the chance that $C$ is much larger.`,
        T`A chain of length $\ell$ on its own contains $\binom\ell2 \approx \frac{\ell^2}{2}$ colliding pairs. What does $C < n$ then say about $\ell$?`,
      ],
      solution: () => T`By Markov, $\Pr[C \ge n] \le \tfrac12$. If $C < n$, then every chain has $\frac{\ell^2}{2} \lesssim n$, so $\ell \lesssim \sqrt{2n} \approx 1414$. Compare that with about $9$ for a fully random function. Part of the gap is the weakness of the argument, and part of it is real, because some pairwise independent families do produce chains of order $\sqrt n$. It's why max-load results need more independence, or a scheme that doesn't depend on tails, like perfect hashing.`,
      takeaway: T`Pairwise independence alone bounds the longest chain only by about $\sqrt{2n}$.`,
      check: () => { let l = 1; while (((l + 1) * l) / 2 < 999999) l++; return { value: l, tol: 0.01 }; },
    },

    {
      id: "displacement",
      title: "Does insertion order matter?",
      level: 3,
      gen: (r) => r.pick(DISP),
      prompt: (p) => T`Keys are inserted into a large linear probing table, and their hash values are $${p.keys.join(", ")}$. A key's displacement is how many cells past its hash value it ends up. The insertion order is up to you. What is the largest possible total displacement?`,
      answer: {
        type: "number", int: true,
        value: (p) => dispTotal(p.keys),
      },
      hints: [
        T`Try two different insertion orders on a small example. Which cells end up occupied in each case?`,
        T`The set of occupied cells doesn't depend on the order. Write the total displacement in terms of the occupied cells and the hash values.`,
      ],
      solution: (p) => { const o = occupied(p.keys), so = o.reduce((a, b) => a + b, 0), sk = p.keys.reduce((a, b) => a + b, 0); return T`The occupied cells are $${o.join(", ")}$ in every order, because a cell ends up used exactly when enough keys hash at or before it within its run. Each key's displacement is its final position minus its hash value, so the total is the sum of the occupied positions minus the sum of the hash values, $${so} - ${sk} = ${so - sk}$. So every order gives the same total, and the largest is also the smallest. Order only changes how the displacement is shared out. Robin Hood hashing evens it out to reduce the variance, and it can't change the mean.`; },
      takeaway: "Total displacement in linear probing doesn't depend on insertion order, only its distribution among the keys does.",
      check: (p, r) => {
        const totals = new Set();
        for (let t = 0; t < 200; t++) {
          const k = r.shuffle(p.keys), used = new Set(); let tot = 0;
          for (const h of k) { let x = h; while (used.has(x)) x++; used.add(x); tot += x - h; }
          totals.add(tot);
        }
        return { value: totals.size === 1 ? [...totals][0] : -1, tol: 1e-9 };
      },
    },
  ],
};
