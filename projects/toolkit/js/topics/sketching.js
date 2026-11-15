import { rng as makeRng } from "../num.js?v=4e31681f51bf";
import { fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { curves } from "../viz/pics.js?v=4e31681f51bf";
import { controls, stats } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const bloomFP = (b, k) => Math.pow(1 - Math.exp(-k / b), k);
const comma = (x) => x.toLocaleString("en-US").replace(/,/g, "{,}");

export default {
  id: "sketching",
  name: "Sketching",
  short: "Sketching",
  area: "ds",
  blurb: "Bloom filters, distinct-element counting, reservoir sampling and approximate counters, randomness that saves space.",
  seeAlso: ["hashing", "bins", "chebyshev", "smallbias"],
  learn: {
    intro: T`A **sketch** is a small summary of a large data set that still answers some questions approximately. The recurring trick is to hash each item to a random-looking value and keep only a few statistics of those values. A Bloom filter keeps which bits have been set, a distinct-elements counter keeps the smallest hash seen, and a count-min sketch keeps a few rows of counters. Each is defined with an example below.

    The analysis uses the same small toolkit every time. Compute an expectation by linearity, bound the variance using pairwise independence, then average independent copies to shrink the variance and take a median of averages to shrink the failure probability.

    The savings are large. A Bloom filter answers membership queries with a $1\%$ false-positive rate in under $10$ bits per item, however long the items are. A distinct-elements sketch counts billions of distinct items to within a few percent in a few kilobytes, which is what HyperLogLog does in practice.`,
    facts: [
      { name: "Universal hashing", tex: T`$$\Pr_h\big[h(x) = h(y)\big] \le \frac1m \quad (x \ne y), \qquad h_{a,b}(x) = ((ax + b) \bmod p) \bmod m$$`, when: "Pairwise independence is enough for most expectation and variance arguments, and these families are cheap to store and evaluate." },
      { name: "Bloom filter", tex: T`$$\Pr[\text{false positive}] \approx \big(1 - e^{-kn/m}\big)^k, \qquad k^* = \frac mn\ln 2, \qquad \text{FP at } k^* \approx 0.6185^{m/n}$$`, when: T`For $m$ bits, $n$ items and $k$ hash functions. A false-positive rate of $\eps$ takes about $1.44\log_2(1/\eps)$ bits per item.` },
      { name: "Distinct elements", tex: T`$$\E\Big[\min_{i\le d}h(x_i)\Big] = \frac{1}{d+1}, \qquad \hat d = \frac{k - 1}{v_{(k)}} \text{ from the } k\text{-th smallest hash}$$`, when: T`With hashes uniform in $[0, 1]$ and $d$ distinct items. The $k$-th smallest gives multiplicative error about $1/\sqrt k$.` },
      { name: "Count-min sketch", tex: T`$$\text{width } \tfrac2\eps,\ \text{depth } \log_2\tfrac1\delta \implies f_x \le \hat f_x \le f_x + \eps\|f\|_1 \text{ with probability } 1 - \delta$$`, when: T`Here $f_x$ is the true count of $x$, $\hat f_x$ is the estimate and $\|f\|_1$ is the length of the stream. Each row overcounts by more than $\eps\|f\|_1$ with probability at most $\tfrac12$, by Markov. The estimate is the minimum over the rows.` },
      { name: "Reservoir sampling", tex: T`$$\text{keep item } t \text{ with probability } \frac kt \implies \text{every item ends up in the sample with probability } \frac kn$$`, when: T`One pass, $k$ items of memory, and the stream length $n$ doesn't need to be known in advance.` },
    ],
    sections: [
      {
        title: "The Bloom filter optimum, intuitively",
        body: T`A **Bloom filter** stores a set in an array of $m$ bits, all $0$ at first. Each item sets the $k$ bits that its $k$ hash functions point to, and a query answers yes when all $k$ of its bits are set. For example, with $m = 10$ and $k = 2$, inserting an item that hashes to bits $3$ and $7$ sets those two. A query for an item that hashes to $3$ and $5$ answers no, because bit $5$ is still $0$. A query that hashes to $7$ and $3$ answers yes even if that item was never inserted, which is a false positive.

        After inserting $n$ items with $k$ hashes each into $m$ bits, a given bit is still $0$ with probability $(1 - \frac1m)^{kn} \approx e^{-kn/m}$. A false positive needs all $k$ bits probed by a new item to be $1$, which happens with probability about $(1 - e^{-kn/m})^k$.

        More hash functions give a new item more chances to hit a $0$, but they also set more bits. The best balance is when exactly half the bits are set, $e^{-kn/m} = \tfrac12$, which means $k = \frac mn\ln 2$. A filter that is half full carries the most information per bit, just as a fair coin carries the most entropy. At that point the false-positive rate is $2^{-k}$.`,
      },
      {
        title: "Worked example, counting distinct visitors",
        body: T`A website logs a billion page views and wants to know how many distinct visitors there were. Hash each visitor's ID to a uniform number in $[0, 1]$, so repeat visits give the same number.
        <ul>
          <li><b>One number of memory.</b> Keep only the smallest hash. If it is $0.0001$, then since $\E[\min] = \frac1{d+1}$, estimate $d \approx 10{,}000$. But the minimum of $d$ uniforms is roughly exponential with mean $\frac1d$, so this estimate is often off by a factor of $2$ or more.</li>
          <li><b>A hundred numbers of memory.</b> Keep the $100$ smallest hashes. If the $100$-th smallest is $0.01$, estimate $d \approx \frac{99}{0.01} = 9{,}900$. The $k$-th smallest concentrates, with relative error about $\frac1{\sqrt k} = 10\%$.</li>
        </ul>
        Either way the memory doesn't grow with the billion page views, and duplicates are ignored automatically.`,
      },
      {
        title: T`Count-min sketch, step by step`,
        body: T`Counting how often each item appears in a stream would normally take one counter per distinct item. The count-min sketch uses a small table with $d$ rows and $w$ columns, and one hash function per row. Each arriving item adds $1$ to one cell in each row. To estimate an item's count, read its cell in every row and take the smallest.

        Each cell holds the item's true count plus whatever else collided with it, so every row overestimates. The overcount in one row has expected value at most $\frac{\|f\|_1}{w}$, where $\|f\|_1$ is the stream length, because each other occurrence lands in that cell with probability $\frac1w$. With $w = \frac2\epsilon$, Markov says a row overshoots by more than $\epsilon\|f\|_1$ with probability at most $\tfrac12$.

        The rows are independent, so the smallest of $d = \log_2\frac1\delta$ rows overshoots with probability at most $\delta$. Taking the minimum works because the errors only go one way, whereas a sketch with errors in both directions needs a median instead. With $\epsilon = \delta = 0.01$ the table has $200$ columns and $7$ rows, so $1400$ counters, whatever the length of the stream and however many distinct items it has.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Bloom filters can't delete.</b> Clearing a bit might erase another item. Counting Bloom filters keep small counters instead of bits.</li>
          <li><b>The errors are one-sided.</b> A Bloom filter never misses an item it holds, and count-min never undercounts. Both only err upward.</li>
          <li><b>One minimum is not an estimate you can trust.</b> Its standard deviation is as large as its mean. Keep many values, or average many sketches.</li>
          <li><b>The hash needs enough independence.</b> The variance calculations use pairwise or $k$-wise independence. A fixed hash that an adversary knows can be defeated.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Tuning a Bloom filter",
      caption: T`The false-positive rate against the number of hash functions $k$, for a given number of bits per item. The curve is the formula $(1 - e^{-k\,n/m})^k$, and the dots come from a simulated filter holding $1{,}000$ items. The best $k$ is $\frac mn\ln 2$, where half the bits are set.`,
      mount(el) {
        let b = 10;
        const r = makeRng(5);
        controls(el, [
          { id: "b", type: "range", label: "bits per item m/n", min: 2, max: 20, value: b },
          { id: "sim", type: "button", label: "Resimulate", primary: true, onClick: () => draw() },
        ], (v) => { b = v.b; draw(); });
        const c = chart(el, { height: 260, x: { min: 1, max: 16 }, y: { min: 1e-5, max: 1 }, series: [] });
        const st = stats(el, [{ id: "k", label: "Best k" }, { id: "fp", label: "False-positive rate there" }, { id: "rule", label: "0.6185^(m/n)" }]);
        function draw() {
          const n = 1000, m = b * n;
          const ks = [], sim = [];
          for (let k = 1; k <= 16; k++) {
            ks.push([k, bloomFP(b, k)]);
            const bits = new Uint8Array(m);
            for (let i = 0; i < n * k; i++) bits[Math.floor(r() * m)] = 1;
            let fp = 0;
            const Q = 20000;
            for (let q = 0; q < Q; q++) {
              let all = true;
              for (let j = 0; j < k && all; j++) if (!bits[Math.floor(r() * m)]) all = false;
              if (all) fp++;
            }
            if (fp > 0) sim.push([k, fp / Q]);
          }
          const kopt = b * Math.LN2;
          c.update({
            x: { min: 0.5, max: 16.5, label: "hash functions k", name: "k", int: true },
            y: { min: Math.max(1e-6, Math.min(...ks.map((d) => d[1])) / 3), max: 1, log: true, label: "false-positive rate" },
            series: [
              { label: "formula", color: "var(--s1)", data: ks },
              { label: "simulated", color: "var(--s2)", type: "dots", data: sim },
            ],
            marks: [{ type: "vline", x: kopt, label: `k* = ${fmt(kopt, 3)}`, color: "var(--ink-3)" }],
          });
          const kInt = Math.max(1, Math.round(kopt));
          st.update({ k: `${fmt(kopt, 3)} → ${kInt}`, fp: fmt(bloomFP(b, kInt), 3), rule: fmt(Math.pow(0.6185, b), 3) });
        }
        draw();
      },
    },
    thumbs: [
      T`Start with an unbiased estimator, bound its variance, average copies to shrink the variance, and take a median of averages to shrink the chance of failure.`,
      T`The minimum of $d$ uniform hashes is about $1/d$, so "how small is the smallest hash" answers "how many distinct things".`,
      T`A Bloom filter needs about $1.44\log_2(1/\eps)$ bits per item, within a factor $1.44$ of the information-theoretic limit.`,
      T`Space upper bounds usually come from hashing and Chebyshev. Space lower bounds usually come from communication complexity.`,
    ],
    uses: [
      T`<b>Databases and networks.</b> Bloom filters skip disk reads and network lookups for items that aren't there, and count-min finds heavy hitters in traffic.`,
      T`<b>Large-scale analytics.</b> HyperLogLog counts distinct users, and MinHash estimates the Jaccard similarity of documents for deduplication.`,
      T`<b>Streaming theory.</b> The AMS sketch estimates frequency moments in small space, and communication complexity shows which problems need large space.`,
      T`<b>Sampling.</b> Reservoir sampling draws a uniform sample from a stream of unknown length in one pass, and weighted versions handle weighted streams.`,
    ],
    refs: [
      { title: "Small Summaries for Big Data", by: "Graham Cormode and Ke Yi", year: 2020, note: T`A book of sketches, from Bloom filters and count-min to quantiles and linear sketches, each with its analysis.` },
      { title: "Data Stream Algorithms", by: "Amit Chakrabarti", year: 2020, url: "https://www.cs.dartmouth.edu/~ac/Teach/data-streams-lecnotes.pdf", note: T`Lecture notes covering distinct elements, frequency estimation and the communication lower bounds.` },
      { title: "Network Applications of Bloom Filters, a Survey", by: "Andrei Broder and Michael Mitzenmacher", year: 2004, note: T`The analysis of Bloom filters and their variants, with the uses that made them popular.` },
    ],
  },

  problems: [
    {
      id: "collide",
      title: "Collisions under universal hashing",
      level: 1,
      gen: (r) => r.pick([{ n: 101, m: 1000 }, { n: 201, m: 1000 }, { n: 1001, m: 10000 }]),
      prompt: (p) => T`You store $n = ${comma(p.n)}$ keys in $m = ${comma(p.m)}$ buckets with a universal hash family, so any two distinct keys collide with probability at most $\tfrac1m$. At most how many other keys share a bucket with a given key, in expectation?`,
      answer: { type: "number", value: (p) => (p.n - 1) / p.m },
      hints: [T`Use linearity of expectation over the other keys.`],
      solution: (p) => T`Each of the other $${comma(p.n - 1)}$ keys collides with probability at most $\tfrac1{${comma(p.m)}}$, so by linearity the expected number is at most $\tfrac{${comma(p.n - 1)}}{${comma(p.m)}} = ${fmt((p.n - 1) / p.m, 3)}$. That's why a lookup in a hash table with chaining takes expected constant time when $n = O(m)$.`,
      takeaway: T`Universal hashing gives $(n - 1)/m$ expected collisions per key.`,
      followups: [
        {
          id: "collide-pairs",
          title: "All colliding pairs",
          teaser: "Count collisions over the whole table.",
          level: 1,
          prompt: (p) => T`At most how many colliding pairs of keys are there in total, in expectation?`,
          answer: { type: "number", value: (p) => (p.n * (p.n - 1)) / 2 / p.m, traps: [{ value: (p) => (p.n * (p.n - 1)) / p.m, say: "Each pair is counted once, not twice." }] },
          hints: [(p) => T`There are $\binom{${comma(p.n)}}{2}$ pairs, each colliding with probability at most $\tfrac1m$.`],
          solution: (p) => T`There are $\binom{${comma(p.n)}}2 = ${comma((p.n * (p.n - 1)) / 2)}$ pairs, so the expectation is at most $${comma((p.n * (p.n - 1)) / 2)}/${comma(p.m)} \approx ${fmt((p.n * (p.n - 1)) / 2 / p.m, 3)}$. With $m \approx n^2$ buckets this drops below $\tfrac12$, which is the idea behind perfect hashing.`,
          takeaway: T`About $n^2/2m$ colliding pairs, so $n^2$ buckets make collisions unlikely.`,
        },
      ],
    },

    {
      id: "bloom",
      title: "A Bloom filter's false positives",
      level: 1,
      gen: (r) => r.pick([{ f: "half", q: 1 / 2, k: 7 }, { f: "half", q: 1 / 2, k: 10 }, { f: "a quarter", q: 1 / 4, k: 3 }, { f: "a tenth", q: 1 / 10, k: 2 }]),
      prompt: (p) => T`A Bloom filter uses $k = ${p.k}$ hash functions, and ${p.f} of its bits are set to $1$. Treating the bits as independent, what is the chance that a new item, not in the set, is reported as present?`,
      answer: { type: "number", value: (p) => p.q ** p.k, traps: [{ value: (p) => p.q, say: T`All $k$ probed bits have to be $1$, not just one.` }] },
      hints: [T`The filter says "present" exactly when all $k$ probed bits are $1$.`],
      solution: (p) => T`Each probed bit is $1$ with probability $${fmt(p.q, 3)}$, and all $${p.k}$ must be, so the chance is $${fmt(p.q, 3)}^{${p.k}} = \tfrac1{${Math.round(1 / p.q ** p.k)}}$. The filter never misses an item it holds, so all of its error is this one-sided kind.`,
      takeaway: T`The false-positive rate is $(\text{fraction of bits set})^k$.`,
      followups: [
        {
          id: "bloom-fill",
          title: "How full does it get?",
          teaser: "From bits per item to the fill fraction.",
          level: 1,
          prompt: () => T`You insert $n$ items into a Bloom filter of $m = 10n$ bits, using $k = 7$ hash functions, each a uniformly random bit. About what fraction of the bits end up set?`,
          answer: { type: "number", approx: true, value: () => 1 - Math.exp(-0.7), traps: [{ value: () => 0.7, say: "That counts every hash as setting a new bit. Some land on bits that are already set." }] },
          hints: [T`There are $kn$ hash values in all, and each misses a given bit with probability $1 - \frac1m$.`, T`So a bit stays $0$ with probability $(1 - \frac1m)^{kn} \approx e^{-kn/m} = e^{-0.7}$, and $e^{-0.7} \approx 0.5$.`],
          solution: () => T`$1 - e^{-0.7} \approx 1 - 0.497 = 0.503$, so about half. That's no accident, since $7 \approx 10\ln 2$ is the best number of hash functions for $10$ bits per item. The false-positive rate is then about $2^{-7} \approx 0.8\%$.`,
          takeaway: T`The best $k$ makes the filter half full.`,
        },
        {
          id: "bloom-k",
          title: "The best number of hash functions",
          teaser: "How many hash functions should you use?",
          level: 2,
          gen: (r, p) => ({ ...p, b: r.pick([10, 20]) }),
          prompt: (p) => T`With $${p.b}$ bits per item, which real number $k$ minimizes $(1 - e^{-k/${p.b}})^k$?`,
          answer: { type: "number", approx: true, value: (p) => p.b * Math.LN2 },
          hints: [T`Write $q = e^{-k/b}$, the fraction of zero bits. Then the log of the false-positive rate is $-b\ln q\cdot\ln(1 - q)$, which is symmetric under swapping $q$ and $1 - q$.`],
          solution: (p) => T`With $q = e^{-k/b}$, the log of the rate is $k\ln(1 - q) = -b\ln q\,\ln(1 - q)$. It is symmetric under $q \leftrightarrow 1 - q$, so the minimum is at $q = \tfrac12$, half the bits set. Then $k = b\ln 2 \approx ${fmt(p.b * Math.LN2, 3)}$, and the rate is $2^{-k} \approx 0.6185^{${p.b}}$.`,
          takeaway: T`The best Bloom filter has half its bits set, with $k = \frac mn\ln 2$.`,
        },
        {
          id: "bloom-size",
          title: "Sizing for 1%",
          teaser: "How many bits per item for a 1% false-positive rate?",
          level: 2,
          prompt: () => T`Using the best number of hash functions, how many bits per item does a Bloom filter need for a false-positive rate of $1\%$?`,
          answer: { type: "number", approx: true, value: () => Math.log2(100) / Math.LN2, traps: [{ value: () => Math.log2(100), say: T`That's the information-theoretic limit. A Bloom filter pays a factor $1/\ln 2$ more.` }] },
          hints: [T`With the best $k$, half the bits are set, so the false-positive rate is $2^{-k}$, and $k = b\ln 2$ for $b$ bits per item.`, T`Solve $2^{-b\ln 2} = 0.01$, so $b\ln 2 = \log_2 100 \approx 6.64$.`],
          solution: () => T`$b\ln 2 = \log_2 100 \approx 6.64$, so $b \approx 9.6$ bits per item, with $k = 7$ hash functions. Each factor of $10$ in accuracy costs about $4.8$ more bits per item. The information-theoretic minimum is $\log_2 100 \approx 6.64$ bits, so Bloom filters are within a factor $1/\ln 2 \approx 1.44$ of the best possible.`,
          visual: (el) => curves(el, {
            x: { min: 1, max: 24, label: "bits per item m/n" },
            y: { min: 1e-5, max: 1, log: true, label: "false-positive rate" },
            fns: [
              { label: "Bloom filter with the best k, 0.6185^(m/n)", color: "var(--s1)", f: (b) => Math.pow(0.6185, b) },
              { label: "information-theoretic limit 2^(−m/n)", color: "var(--ink-3)", dash: "5 4", f: (b) => Math.pow(2, -b) },
            ],
            marks: [{ type: "hline", y: 0.01, label: "1%", color: "var(--s2)" }, { type: "vline", x: 9.59, label: "9.6 bits", color: "var(--s2)", dy: 16 }],
          }),
          takeaway: T`A Bloom filter needs about $1.44\log_2(1/\eps)$ bits per item.`,
        },
      ],
    },

    {
      id: "distinct",
      title: "Counting distinct items with one number",
      level: 1,
      gen: (r) => ({ v: r.pick([0.001, 0.0002, 0.0001, 0.00005]) }),
      prompt: (p) => T`You hash every item of a stream to a uniform value in $[0, 1]$, so repeats of an item get the same value, and remember only the smallest hash seen. It is $${p.v}$. Estimate the number $d$ of distinct items by matching the expected value of the minimum.`,
      answer: { type: "number", approx: true, value: (p) => 1 / p.v - 1 },
      hints: [
        T`$d$ independent uniform values cut $[0, 1]$ into $d + 1$ pieces. By symmetry, every piece has the same expected length.`,
        (p) => T`So $\E[\min] = \frac{1}{d+1}$. Solve $\frac1{d+1} = ${p.v}$.`,
      ],
      solution: (p) => T`$\frac{1}{d+1} = ${p.v}$ gives $\hat d = \frac{1}{${p.v}} - 1 = ${comma(Math.round(1 / p.v - 1))}$. Repeats get the same hash, so they don't change the minimum, which is what makes this a <i>distinct</i> count, in one number of memory. The catch is accuracy. The minimum of $d$ uniforms is roughly exponential, so a single estimate is often off by a factor of $2$.`,
      visual: (el) => {
        const r = makeRng(4), d = 10000, M = 6000, bins = new Array(32).fill(0);
        for (let t = 0; t < M; t++) {
          const m = 1 - Math.pow(r(), 1 / d); // minimum of d uniforms
          const b = Math.floor((Math.log2((1 / m - 1) / d) + 4) * 4);
          if (b >= 0 && b < 32) bins[b]++;
        }
        chart(el, {
          height: 210,
          x: { min: -4, max: 4, label: "estimate ÷ true count (log scale)", ticks: [-3, -2, -1, 0, 1, 2, 3], fmt: (v) => (v === 0 ? "1" : v > 0 ? `${2 ** v}×` : `1/${2 ** -v}`), tipFmt: (v) => `ratio ≈ ${fmt(2 ** v, 2)}` },
          y: { min: 0, max: (Math.max(...bins) / M) * 1.15, label: "fraction of 6,000 runs" },
          series: [{ label: "one-minimum estimator", color: "var(--s1)", type: "bars", step: 0.25, data: bins.map((c, i) => [i / 4 - 4 + 0.125, c / M]) }],
        });
      },
      takeaway: T`The smallest of $d$ uniform hashes is about $1/d$.`,
      followups: [
        {
          id: "distinct-k",
          title: T`Keep the $k$ smallest`,
          teaser: "Keep a few more hashes to sharpen it.",
          level: 2,
          gen: (r, p) => ({ ...p, k: r.pick([100, 400]), vk: r.pick([0.02, 0.05]) }),
          prompt: (p) => T`Instead, keep the $k = ${p.k}$ smallest distinct hash values. The $${p.k}$-th smallest is $${p.vk}$. Estimate $d$ the same way.`,
          answer: { type: "number", approx: true, value: (p) => p.k / p.vk - 1, traps: [{ value: (p) => 1 / p.vk - 1, say: (p) => T`That treats $${p.vk}$ as the minimum. It is the $${p.k}$-th smallest, so it sits after $${p.k}$ gaps.` }] },
          hints: [T`The $k$-th smallest value is the total length of the first $k$ of the $d + 1$ gaps.`, (p) => T`So $\E[v_{(k)}] = \frac{k}{d+1}$. Solve $\frac{${p.k}}{d+1} = ${p.vk}$.`],
          solution: (p) => T`Matching $\frac{k}{d+1} = ${p.vk}$ gives $\hat d = \frac{${p.k}}{${p.vk}} - 1 = ${comma(p.k / p.vk - 1)}$. The exactly unbiased version is $\frac{k-1}{v_{(k)}} = ${comma((p.k - 1) / p.vk)}$, a hair smaller. The $k$-th smallest of $d$ uniforms concentrates around $k/d$, with standard deviation about $1/\sqrt k$ times its mean, so keeping $${p.k}$ values gives roughly $${100 / Math.sqrt(p.k)}\%$ error. HyperLogLog gets similar accuracy while storing only small registers instead of whole hash values.`,
          takeaway: T`Keeping $k$ hashes gives multiplicative error about $1/\sqrt k$.`,
        },
      ],
    },

    {
      id: "reservoir",
      title: "A fair sample from a stream",
      level: 1,
      gen: (r) => ({ i: r.pick([1, 3, 7]), n: r.pick([10, 100]) }),
      prompt: (p) => T`Reservoir sampling keeps one item. It keeps item $1$, and when item $t$ arrives it replaces the kept item with probability $1/t$. After $n = ${p.n}$ items, what is the probability that the kept item is item $${p.i}$?`,
      answer: { type: "number", value: (p) => 1 / p.n },
      hints: [(p) => T`Item $${p.i}$ must be chosen when it arrives, then survive each later item $t$, which happens with probability $1 - 1/t$.`],
      solution: (p) => T`$\frac{1}{${p.i}}\prod_{t=${p.i + 1}}^{${p.n}}\left(1 - \frac1t\right) = \frac1{${p.i}}\cdot\frac{${p.i}}{${p.n}} = \frac1{${p.n}}$, because the product telescopes. Every item ends up equally likely, without knowing $n$ in advance.`,
      check: (p, r) => {
        let c = 0;
        for (let t0 = 0; t0 < 40000; t0++) { let keep = 1; for (let t = 2; t <= p.n; t++) if (r() < 1 / t) keep = t; if (keep === p.i) c++; }
        return { value: c / 40000, tol: 0.2 }; // ~4 standard deviations at n = 100
      },
      takeaway: "Replacing with probability $1/t$ gives a uniform sample in one pass.",
      followups: [
        {
          id: "reservoir-k",
          title: "A bigger reservoir",
          teaser: T`Keep $k$ items instead of one.`,
          level: 1,
          gen: (r, p) => ({ ...p, k: r.pick([5, 10]) }),
          prompt: (p) => T`Now keep $k = ${p.k}$ items. The first $${p.k}$ fill the reservoir, and item $t > ${p.k}$ enters with probability $${p.k}/t$, replacing a uniformly random current member. After $n = ${p.n}$ items, what is the probability that a given item is in the reservoir?`,
          answer: { type: "number", value: (p) => p.k / p.n },
          hints: [T`An item already in the reservoir survives step $s$ with probability $1 - \frac ks\cdot\frac1k$.`],
          solution: (p) => T`An item in the reservoir survives step $s$ with probability $1 - \frac{k}{s}\cdot\frac1k = \frac{s-1}{s}$, and the same telescoping product shows each item is present at the end with probability $\frac{${p.k}}{${p.n}}$. In fact the reservoir is a uniformly random set of $${p.k}$ items.`,
          takeaway: T`A reservoir of size $k$ keeps each item with probability $k/n$.`,
        },
      ],
    },

    {
      id: "morris",
      title: "Counting to a billion in a byte",
      level: 3,
      gen: (r) => ({ n: r.pick([1000, 1000000]) }),
      prompt: (p) => T`A Morris counter stores a small integer $X$, starting at $0$. On each increment, $X$ goes up by $1$ with probability $2^{-X}$. After $n = ${comma(p.n)}$ increments, what is $\E\big[2^X\big]$?`,
      answer: { type: "number", value: (p) => p.n + 1, traps: [{ value: (p) => Math.log2(p.n), say: T`That's roughly the typical value of $X$. The question asks for $\E[2^X]$.` }] },
      hints: [T`Show that $\E[2^{X_{t+1}} \mid X_t] = 2^{X_t} + 1$.`, T`So $\E[2^X]$ goes up by exactly $1$ per increment, starting from $2^0 = 1$.`],
      solution: (p) => T`Given $X_t = x$, with probability $2^{-x}$ the value $2^X$ doubles, gaining $2^x$, and otherwise it stays. So $\E[2^{X_{t+1}} \mid X_t] = 2^x + 2^{-x}\cdot 2^x = 2^x + 1$. Starting from $2^0 = 1$, $\E[2^{X_n}] = n + 1 = ${comma(p.n + 1)}$, so $2^X - 1$ is an unbiased estimate of $n$. $X$ itself is only about $\log_2 n \approx ${fmt(Math.log2(p.n), 3)}$, so storing it takes $O(\log\log n)$ bits.`,
      check: (p, r) => {
        const n = Math.min(p.n, 1000);
        let s = 0;
        for (let t = 0; t < 20000; t++) { let x = 0; for (let i = 0; i < n; i++) if (r() < Math.pow(2, -x)) x++; s += Math.pow(2, x); }
        return { value: (s / 20000) * ((p.n + 1) / (n + 1)), tol: 0.05 };
      },
      takeaway: T`$2^X - 1$ is unbiased with $X \approx \log_2 n$, so counting takes $O(\log\log n)$ bits.`,
      followups: [
        {
          id: "morris-var",
          title: "How noisy is it?",
          teaser: "Unbiased, but how accurate?",
          level: 2,
          prompt: () => T`One can show $\Var\big[2^X\big] = \frac{n(n-1)}{2}$. So for large $n$, the standard deviation of the estimate $2^X - 1$, divided by its mean, is about`,
          answer: { type: "choice", options: () => [T`$1/n$`, T`$1/\sqrt n$`, T`$1/\sqrt2 \approx 0.71$`, T`$\log n$`], correct: () => 2, why: [T`Compute $\sqrt{\Var}/n$.`, T`Compute $\sqrt{\Var}/n$.`, null, T`Compute $\sqrt{\Var}/n$.`] },
          hints: [T`Take the square root of the variance and divide by $n$.`],
          solution: () => T`$\frac{\sqrt{n(n-1)/2}}{n} \to \frac{1}{\sqrt2}$, so a single Morris counter is typically off by about $70\%$. It's a constant-factor approximation in $O(\log\log n)$ bits.`,
          takeaway: "One Morris counter has constant multiplicative error.",
        },
        {
          id: "morris-avg",
          title: "Averaging counters",
          teaser: "How many counters to average for 10% error?",
          level: 1,
          prompt: () => T`Average $s$ independent Morris counters, each with standard deviation about $0.71$ times its mean. How many do you need for the standard deviation to be at most $10\%$ of the mean?`,
          answer: { type: "number", int: true, value: () => 50 },
          hints: [T`Averaging $s$ independent copies divides the standard deviation by $\sqrt s$.`],
          solution: () => T`$\frac{0.707}{\sqrt s} \le 0.1$ needs $\sqrt s \ge 7.07$, so $s \ge 50$. Then Chebyshev gives a $(1 \pm 0.3)$-approximation with probability at least $0.89$, and a median of $O(\log\frac1\delta)$ such averages pushes the failure probability down to $\delta$. Changing the base from $2$ to $1 + a$ trades memory for accuracy without averaging.`,
          takeaway: "Average to shrink the variance, take a median to shrink the failure probability.",
        },
      ],
    },

    {
      id: "countmin",
      title: "Sizing a count-min sketch",
      level: 2,
      gen: (r) => r.pick([{ e: 1000, d: 10 }, { e: 100, d: 20 }, { e: 10000, d: 7 }, { e: 500, d: 10 }]),
      prompt: (p) => T`A count-min sketch has $d$ independent rows of $w$ counters. In one row, the items that collide with a given item add $\|f\|_1/w$ to its count on average, where $\|f\|_1$ is the stream length, and the estimate is the minimum over the rows. Choose $w$ so that Markov's inequality makes each row overcount by $\eps\|f\|_1$ or more with probability at most $\tfrac12$, and $d$ so that all rows do with probability at most $\delta$. How many counters is that for $\eps = \tfrac1{${comma(p.e)}}$ and $\delta = 2^{-${p.d}}$?`,
      answer: { type: "number", int: true, value: (p) => 2 * p.e * p.d, traps: [{ value: (p) => p.e * p.d, say: T`With $w = 1/\eps$, Markov only bounds the failure probability by $1$. You need $w = 2/\eps$ to get $\tfrac12$.` }] },
      hints: [
        T`Markov gives $\Pr[\text{overcount} \ge \eps\|f\|_1] \le \frac{\|f\|_1/w}{\eps\|f\|_1} = \frac{1}{w\eps}$. Make that $\tfrac12$.`,
        T`The minimum fails only if every row does, with probability at most $2^{-d}$.`,
      ],
      solution: (p) => T`Width $${comma(2 * p.e)}$ and depth $${p.d}$ make $${comma(2 * p.e * p.d)}$ counters, however many distinct items there are. In one row, the expected overcount from colliding items is at most $\|f\|_1/w = \eps\|f\|_1/2$, so by Markov it exceeds $\eps\|f\|_1$ with probability at most $\tfrac12$. The minimum over $${p.d}$ independent rows fails only if every row does, which has probability at most $2^{-${p.d}}$.`,
      takeaway: T`Markov in each row and independence across rows give width $2/\eps$ and depth $\log_2(1/\delta)$.`,
    },
  ],
};
