import { rng as makeRng } from "../num.js?v=0a30da4a7181";
import { fmt } from "../format.js?v=0a30da4a7181";
import { controls, stats, div } from "../widgets.js?v=0a30da4a7181";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";
const H = (n) => { let s = 0; for (let k = 1; k <= n; k++) s += 1 / k; return s; };

// Paging policies on a request sequence, with a cache of k pages. Each returns a hit (false)
// or fault (true) per request.
function lru(reqs, k) {
  const cache = [];
  return reqs.map((p) => {
    const i = cache.indexOf(p);
    if (i >= 0) { cache.splice(i, 1); cache.push(p); return false; }
    if (cache.length === k) cache.shift();
    cache.push(p);
    return true;
  });
}
function fifo(reqs, k) {
  const cache = [];
  return reqs.map((p) => {
    if (cache.includes(p)) return false;
    if (cache.length === k) cache.shift();
    cache.push(p);
    return true;
  });
}
function marking(reqs, k, r) {
  const cache = new Set(), marked = new Set();
  return reqs.map((p) => {
    if (cache.has(p)) { marked.add(p); return false; }
    if (cache.size === k) {
      if ([...cache].every((q) => marked.has(q))) marked.clear();
      const free = [...cache].filter((q) => !marked.has(q));
      cache.delete(free[Math.floor(r() * free.length)]);
    }
    cache.add(p);
    marked.add(p);
    return true;
  });
}
// Belady's rule: on a fault with a full cache, evict the page whose next request is furthest away.
function belady(reqs, k) {
  const cache = new Set();
  return reqs.map((p, t) => {
    if (cache.has(p)) return false;
    if (cache.size === k) {
      let worst = null, far = -1;
      for (const q of cache) { let nx = reqs.indexOf(q, t + 1); if (nx < 0) nx = Infinity; if (nx > far) { far = nx; worst = q; } }
      cache.delete(worst);
    }
    cache.add(p);
    return true;
  });
}
const faults = (f) => f.filter(Boolean).length;
// ski rental: rent costs 1 a day, buying costs B, and the plan is to buy on day t if still skiing
const skiCost = (t, d, B) => (d < t ? d : t - 1 + B);

export default {
  id: "online",
  name: "Online algorithms",
  short: "Online",
  area: "models",
  blurb: "Deciding without seeing the future. Competitive ratios, ski rental, paging and caching, randomized marking, and Yao's principle for lower bounds.",
  seeAlso: ["stopping", "mwu", "structures"],
  learn: {
    intro: T`An **online algorithm** gets its input one piece at a time and must act on each piece before it sees the next. An **offline** algorithm sees the whole input first. For example, when a cache is full and a page that isn't in it is requested, the cache has to evict something now, without knowing which pages will be asked for later. An offline algorithm that knew the whole request sequence could always evict the right page.

    Online algorithms are judged against that offline optimum. Write $\mathrm{OPT}(\sigma)$ for the cost of the best offline solution on an input $\sigma$. An online algorithm $A$ is **$c$-competitive** if $\mathrm{cost}_A(\sigma) \le c\cdot\mathrm{OPT}(\sigma) + b$ for every input $\sigma$, where $b$ is a constant that doesn't depend on $\sigma$. The smallest such $c$ is its **competitive ratio**. For example, an algorithm that never pays more than twice the optimum is $2$-competitive. The analysis is a game against an adversary who chooses the input knowing the algorithm, so the guarantee holds for every input, with no assumptions about where inputs come from.

    Randomness helps when the adversary can't see the coin flips. A randomized algorithm is $c$-competitive if its expected cost is at most $c\cdot\mathrm{OPT}(\sigma) + b$ on every input fixed in advance. Both ski rental and paging get better ratios this way.`,
    facts: [
      { name: "Competitive ratio", tex: T`$$\mathrm{cost}_A(\sigma) \le c\cdot\mathrm{OPT}(\sigma) + b \quad \text{for every } \sigma$$`, when: T`$b$ is a constant. For a randomized $A$ the left side is the expected cost, on inputs chosen without seeing the coin flips.` },
      { name: "Ski rental", tex: T`$$\begin{aligned} \text{deterministic} &= 2 - \tfrac1B \\ \text{randomized} &\to \tfrac{e}{e - 1} \approx 1.58 \end{aligned}$$`, when: T`Renting costs $1$ a day, buying costs $B$, and the number of days is unknown. The best deterministic rule rents for $B - 1$ days and then buys. Buying on a random day, with later days more likely, does better on average.` },
      { name: "Deterministic paging", tex: T`$$\text{LRU and FIFO are } k\text{-competitive, and no deterministic rule does better}$$`, when: T`The cache holds $k$ pages, and requesting a page that isn't in it is a fault, costing $1$. LRU evicts the least recently used page and FIFO the oldest. The offline optimum, Belady's rule, evicts the page whose next request is furthest away.` },
      { name: "Randomized paging", tex: T`$$H_k \le \text{best ratio} \le 2H_k$$`, when: T`$H_k = 1 + \frac12 + \cdots + \frac1k \approx \ln k$. The marking algorithm marks each page when it's requested, evicts a uniformly random unmarked page, and unmarks everything when all cached pages are marked.` },
      { name: "Yao's principle", tex: T`$$\max_\sigma\E[\mathrm{cost}_R(\sigma)] \ge \min_A\E_{\sigma\sim\mathcal D}[\mathrm{cost}_A(\sigma)]$$`, when: T`$R$ is any randomized algorithm, $A$ ranges over deterministic algorithms, and $\mathcal D$ is any distribution over inputs. So one hard distribution gives a lower bound for every randomized algorithm.` },
    ],
    sections: [
      {
        title: "Worked example, when to buy skis",
        body: T`Renting skis costs $1$ a day and buying costs $B = 10$. You don't know how many days you'll ski. A deterministic plan is just a day $t$ on which you buy, if you're still skiing. If the season lasts $d$ days, the plan costs $d$ when $d < t$, and $t - 1 + 10$ otherwise. The optimum, knowing $d$, pays $\min(d, 10)$.

        The adversary's best move is to end the season right after you buy, with $d = t$, since then you've paid for skis you don't use again.
        <ul>
          <li><b>Buy on day $1$.</b> A one-day season costs $10$ against $1$, a ratio of $10$.</li>
          <li><b>Buy on day $5$.</b> A five-day season costs $4 + 10 = 14$ against $5$, a ratio of $2.8$.</li>
          <li><b>Buy on day $10$.</b> A ten-day season costs $9 + 10 = 19$ against $10$, a ratio of $1.9$, and no other season does worse.</li>
          <li><b>Buy on day $20$.</b> A twenty-day season costs $19 + 10 = 29$ against $10$, a ratio of $2.9$.</li>
        </ul>
        Buying when the rent paid reaches the price is best, with ratio $2 - \frac1B$. The same break-even idea decides when to spin rather than block in an operating system, and when to keep a disk spinning.`,
      },
      {
        title: "Paging and the offline optimum",
        body: T`With a cache of $k$ pages, Belady's rule, which evicts the page needed furthest in the future, makes the fewest faults. It's the benchmark, not a usable algorithm.

        LRU is $k$-competitive. Split the requests into phases, each a maximal run that mentions only $k$ different pages. LRU faults at most $k$ times in a phase, since once a page is used it stays in the cache until $k$ other pages have been used. Any algorithm, the optimum included, faults at least once from the second request of a phase to the first request of the next. Those requests mention $k$ pages other than the phase's first page, which was just served, and they can't all be in the cache beside it.

        No deterministic rule does better. Use $k + 1$ pages and always request the one that isn't in the cache. The online algorithm faults every time. Belady's rule faults at most once every $k$ requests, since the page it evicts is the one requested furthest away, and the $k - 1$ requests before that are all hits.`,
      },
      {
        title: "Randomized marking",
        body: T`The adversary above wins because it knows which page is missing. The marking algorithm hides that with randomness. Each page is marked when it's requested. On a fault with a full cache, if every cached page is marked, a new phase starts and all marks are cleared. Then a uniformly random unmarked page is evicted.

        In a phase, call a page **new** if it wasn't requested in the previous phase. A new page always faults. An old page faults only if it was evicted earlier in the phase, and since evictions pick unmarked pages at random, a phase with $m$ new pages has at most $mH_k$ expected faults in all. The optimum must fault at least about $\frac m2$ times per phase on average, which gives the ratio $2H_k$. With $k = 100$ that's about $10$, against $100$ for any deterministic rule.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Competitive isn't average.</b> The ratio is a worst case over all inputs. LRU is excellent on typical programs and still only $k$-competitive.</li>
          <li><b>Mind the adversary.</b> Randomized bounds assume the input is fixed before the coins are flipped. An adversary who watches the cache can make marking fault every time.</li>
          <li><b>The additive constant matters.</b> It lets an algorithm pay a fixed start-up cost, such as the first $k$ faults of an empty cache.</li>
          <li><b>Compare like with like.</b> With a cache of $k$ against an optimum with $h < k$ pages, LRU's ratio falls to $\frac{k}{k - h + 1}$, so a little extra memory beats any cleverness.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Four caches on the same requests",
      caption: T`Each row is one policy, and a filled square is a fault. The cycle of $k + 1$ pages is LRU's and FIFO's worst case, where they fault on every request while Belady's rule faults about once every $k$. Random requests are kinder to everyone, and a small working set makes all four look alike.`,
      mount(el) {
        const r = makeRng(17), N = 24;
        let k = 3, kind = "cycle", reqs;
        const names = "ABCDEFGH";
        function make() {
          if (kind === "cycle") reqs = Array.from({ length: N }, (_, i) => i % (k + 1));
          else if (kind === "random") reqs = Array.from({ length: N }, () => r.int(0, k + 2));
          else { let base = 0; reqs = Array.from({ length: N }, (_, i) => { if (i % 8 === 7) base = (base + 2) % (k + 4); return (base + r.int(0, k - 1)) % (k + 4); }); }
        }
        controls(el, [
          { id: "k", type: "range", label: "cache size", min: 2, max: 5, step: 1, value: k, fmt: (v) => `${v}` },
          { id: "kind", type: "seg", label: "requests", options: [["cycle", "cycle"], ["random", "random"], ["local", "working set"]], value: kind },
          { id: "new", type: "button", label: "New requests", onClick: () => { make(); draw(); } },
        ], (v) => { k = v.k; kind = v.kind; make(); draw(); });
        const box = div(el, "");
        const st = stats(el, [{ id: "lru", label: "LRU" }, { id: "fifo", label: "FIFO" }, { id: "mark", label: "Marking" }, { id: "opt", label: "Belady" }]);
        function draw() {
          const rows = [["LRU", lru(reqs, k)], ["FIFO", fifo(reqs, k)], ["Marking", marking(reqs, k, makeRng(5))], ["Belady", belady(reqs, k)]];
          const W = 360, lab = 58, cw = (W - lab) / N, rh = 22;
          let h = "";
          reqs.forEach((p, i) => { h += `<text x="${lab + (i + 0.5) * cw}" y="12" text-anchor="middle" style="font-size:9.5px;fill:var(--ink-2)">${names[p]}</text>`; });
          rows.forEach(([name, f], j) => {
            const y = 20 + j * (rh + 6);
            h += `<text x="0" y="${y + 15}" style="font-size:11px;fill:var(--ink)">${name}</text>`;
            f.forEach((miss, i) => { h += `<rect x="${lab + i * cw + 1}" y="${y}" width="${cw - 2}" height="${rh}" rx="2" style="fill:${miss ? (j === 3 ? "var(--good)" : "var(--accent)") : "none"};stroke:${miss ? "none" : "var(--line)"}"/>`; });
          });
          box.innerHTML = "";
          const svg = document.createElementNS(NS, "svg");
          svg.setAttribute("viewBox", `0 0 ${W} ${20 + 4 * (rh + 6)}`);
          svg.setAttribute("class", "pic");
          svg.innerHTML = h;
          box.appendChild(svg);
          const o = faults(rows[3][1]);
          const show = (f) => `${faults(f)} faults, ${fmt(faults(f) / o, 3)}×`;
          st.update({ lru: show(rows[0][1]), fifo: show(rows[1][1]), mark: show(rows[2][1]), opt: `${o} faults` });
        }
        make();
        draw();
      },
    },
    thumbs: [
      T`To analyse a deterministic online algorithm, play the adversary. Ask what input makes it regret its last decision most.`,
      T`Break-even rules are often optimal. Switch to the expensive option when what you've spent on the cheap one equals its price.`,
      T`Split the input into phases in which the optimum must pay at least once, then bound what the online algorithm pays per phase.`,
      T`For randomized lower bounds, pick a distribution over inputs and bound every deterministic algorithm against it.`,
    ],
    uses: [
      T`<b>Caching.</b> CPU caches, web caches and database buffer pools use variants of LRU, whose worst case is exactly the paging analysis.`,
      T`<b>Systems decisions.</b> Spin or block on a lock, keep a disk spinning or power it down, and keep a connection open or close it are all ski rental.`,
      T`<b>Load balancing and scheduling.</b> Jobs arrive one at a time and have to be placed at once, and greedy rules come with competitive guarantees.`,
      T`<b>Online matching and ads.</b> Matching ads to search queries as they arrive is online bipartite matching, where the best randomized ratio is $1 - \frac1e$.`,
    ],
    refs: [
      { title: "Online Computation and Competitive Analysis", by: "Allan Borodin and Ran El-Yaniv", year: 1998, note: T`The standard book, covering paging, list update, ski rental, Yao's principle and randomized lower bounds in depth.` },
      { title: "Amortized efficiency of list update and paging rules", by: "Daniel Sleator and Robert Tarjan", year: 1985, note: T`The paper that started competitive analysis, with the $k$-competitive bounds for LRU and FIFO.` },
      { title: "Competitive paging algorithms", by: "Amos Fiat, Richard Karp, Michael Luby, Lyle McGeoch, Daniel Sleator and Neal Young", year: 1991, note: T`The marking algorithm and the $H_k$ lower bound for randomized paging.` },
    ],
  },

  problems: [
    {
      id: "skiworst",
      title: "The worst season for a buying plan",
      level: 1,
      gen: (r) => ({ B: 50, t: r.pick([30, 40, 80]) }),
      prompt: (p) => T`Renting skis costs $1$ a day and buying costs $${p.B}$. Your plan is to rent until day $${p.t}$ and buy that morning if you're still skiing. Over all season lengths, what is the worst ratio between your cost and the optimum's?`,
      answer: { type: "number", value: (p) => (p.t - 1 + p.B) / Math.min(p.t, p.B), traps: [{ value: (p) => 2 - 1 / p.B, say: T`That's the ratio of the best plan, which buys on day $B$. This plan buys on a different day.` }] },
      hints: [T`The adversary ends the season right after you buy. How many days is that, and what does the optimum pay for that season?`],
      solution: (p) => T`The worst season is $${p.t}$ days long, ending just after you buy. You pay $${p.t - 1} + ${p.B} = ${p.t - 1 + p.B}$, and the optimum pays $\min(${p.t}, ${p.B}) = ${Math.min(p.t, p.B)}$, so the ratio is $${fmt((p.t - 1 + p.B) / Math.min(p.t, p.B), 3)}$. In a shorter season you've only paid rent, which never gives a worse ratio, and a longer one adds nothing to your cost. Buying on day $${p.B}$ instead would give $2 - \frac1{${p.B}} = ${fmt(2 - 1 / p.B, 3)}$.`,
      takeaway: "Against a buying plan, the adversary always stops the season the day you buy.",
      check: (p) => { let w = 0; for (let d = 1; d <= 400; d++) w = Math.max(w, skiCost(p.t, d, p.B) / Math.min(d, p.B)); return { value: w, tol: 1e-9 }; },
    },

    {
      id: "skirandom",
      title: "Randomized ski rental, in miniature",
      level: 2,
      prompt: () => T`Renting costs $1$ a day and buying costs $2$. You buy on day $1$ with probability $p$, and otherwise rent on day $1$ and buy on day $2$ if you're still skiing. The season lasts an unknown number of days, chosen without seeing your coin. Choosing $p$ as well as possible, what is the best worst-case ratio of your expected cost to the optimum?`,
      answer: { type: "number", value: () => 4 / 3, traps: [{ value: () => 1.5, say: "That's the best deterministic plan. Mixing the two plans does better." }] },
      hints: [
        T`Only two seasons matter, one day and two or more days. Work out your expected cost and the optimum for each.`,
        T`A one-day season gives ratio $1 + p$, and a longer one gives $\frac{3 - p}{2}$. The adversary picks the larger, so make them equal.`,
      ],
      solution: () => T`For a one-day season you pay $2$ with probability $p$ and $1$ otherwise, against an optimum of $1$, so the ratio is $1 + p$. For a longer season you pay $2$ or $1 + 2 = 3$, against $2$, so the ratio is $\frac{3 - p}{2}$. These are equal at $p = \frac13$, where both are $\frac43$. The best deterministic plan has ratio $\frac32$, so randomness helps even here, and for large prices the best randomized ratio tends to $\frac{e}{e-1} \approx 1.58$.`,
      takeaway: "A randomized online algorithm mixes deterministic plans so that no single input hurts all of them at once.",
      check: () => { let best = Infinity; for (let p = 0; p <= 1.00001; p += 0.0005) best = Math.min(best, Math.max(1 + p, (3 - p) / 2)); return { value: best, tol: 1e-3 }; },
    },

    {
      id: "beladyevict",
      title: "Which page would the optimum evict?",
      level: 1,
      prompt: () => T`A cache holds the pages $a$, $b$ and $c$, and page $d$ is requested. The requests after it will be $b, a, b, d, c, a$. Which page does Belady's rule evict?`,
      answer: {
        type: "choice",
        options: () => [T`$a$`, T`$b$`, T`$c$`],
        correct: () => 2,
        why: [T`$a$ is needed second.`, T`$b$ is needed next of all.`, null],
      },
      hints: [T`For each cached page, find when it's next requested.`],
      solution: () => T`The next requests for $b$, $a$ and $c$ come at positions $1$, $2$ and $5$ of the future sequence, so $c$ is needed furthest away and gets evicted. Evicting the furthest page is optimal, by an exchange argument. Any schedule that evicts a different page can be changed to evict this one without faulting more.`,
      takeaway: "The offline optimum evicts the page whose next request is furthest in the future.",
    },

    {
      id: "lrucycle",
      title: "LRU on a cycle",
      level: 2,
      prompt: () => T`A cache of $4$ pages starts empty, and the requests cycle through $5$ pages, $1, 2, 3, 4, 5, 1, 2, 3, 4, 5, \ldots$, for $100$ requests in all. How many faults does LRU make?`,
      answer: { type: "number", int: true, value: () => 100, traps: [{ value: () => 28, say: "That's Belady's rule. LRU does much worse here." }] },
      hints: [T`When page $1$ is requested again, which page has gone longest without use?`],
      solution: () => T`Each time a page is requested, the four other pages have been used since it was last, so it's the least recently used page and was evicted on the previous fault. So every request faults, $100$ in all. FIFO does the same. This is the adversary from the lower bound, built into an innocent-looking loop, which is why scanning an array slightly bigger than the cache is so slow.`,
      takeaway: T`Cycling through $k + 1$ pages makes LRU fault on every request.`,
      check: () => ({ value: faults(lru(Array.from({ length: 100 }, (_, i) => i % 5), 4)), tol: 1e-9 }),
      followups: [
        {
          id: "beladycycle",
          title: "The optimum on the same cycle",
          teaser: "Evict the page needed last.",
          level: 2,
          prompt: () => T`How many faults does Belady's rule make on the same $100$ requests, starting from an empty cache?`,
          answer: { type: "number", int: true, value: () => 28, traps: [{ value: () => 25, say: "Count the first four faults, which fill the empty cache, and check when the first eviction happens." }] },
          hints: [T`The first $4$ requests fault and fill the cache. At the fault on request $5$, which cached page is requested furthest in the future?`, T`After each eviction, how many hits come before the evicted page is needed again?`],
          solution: () => T`Requests $1$ to $4$ fill the cache. Request $5$ faults and evicts page $4$, which isn't needed until request $9$. Requests $6$, $7$ and $8$ hit, and request $9$ faults and evicts the page needed furthest away, page $3$. The pattern repeats, with a fault every $4$ requests, at requests $5, 9, 13, \ldots, 97$. That's $24$ faults plus the first $4$, so $28$ in all, against $100$ for LRU, close to the ratio $k = 4$.`,
          takeaway: T`On the cyclic sequence the optimum faults once every $k$ requests, which is where LRU's ratio of $k$ comes from.`,
          check: () => ({ value: faults(belady(Array.from({ length: 100 }, (_, i) => i % 5), 4)), tol: 1e-9 }),
        },
      ],
    },

    {
      id: "greedymatch",
      title: "Greedy online matching",
      level: 2,
      prompt: () => T`In online bipartite matching, the vertices on one side are known, and the vertices on the other side arrive one at a time with their edges. Each must be matched to a free neighbour at once, or left unmatched forever. The greedy algorithm matches each arrival to any free neighbour if there is one. Over all graphs and arrival orders, what is the worst ratio between the size of greedy's matching and the size of a maximum matching?`,
      answer: { type: "number", value: () => 0.5, traps: [{ value: () => 1 - 1 / Math.E, say: "That's the expected ratio of the randomized Ranking algorithm. Greedy with bad tie-breaking does worse." }] },
      hints: [
        T`Greedy's matching is maximal, since an edge with both ends free would have been used. How does a maximal matching compare with a maximum one?`,
        T`For a bad case, take two known vertices $u_1$ and $u_2$. The first arrival is adjacent to both, and the second only to one of them.`,
      ],
      solution: () => T`Every edge of a maximum matching has an endpoint matched by greedy, or greedy would have used that edge. Each greedy edge has two endpoints, so it can cover at most two maximum-matching edges, and greedy has at least half as many edges. Half is reached. If the first arrival is adjacent to $u_1$ and $u_2$ and greedy picks $u_1$, a second arrival adjacent only to $u_1$ goes unmatched, while the optimum matches both. Karp, Vazirani and Vazirani's Ranking algorithm, which breaks ties by a random order of the known side, gets $1 - \frac1e \approx 0.63$ in expectation, and nothing does better.`,
      takeaway: T`A maximal matching is at least half a maximum one, so greedy online matching is $\frac12$-competitive.`,
    },

    {
      id: "cowpath",
      title: "Searching a line for a gate",
      level: 3,
      prompt: () => T`You stand on an infinite line, and a gate is at distance at least $1$, either to your left or your right. You search by walking $1$ to the right and back, $2$ to the left and back, $4$ to the right and back, and so on, doubling each time, until you pass the gate. Compared with walking straight to the gate, what is the worst ratio of the distance you walk, as the gate gets far away?`,
      answer: {
        type: "number", approx: true,
        value: () => 9,
        traps: [
          { value: () => 3, say: "That ignores the trips that go the wrong way. Each failed trip is walked twice." },
          { value: () => 5, say: "Check the worst case, where the gate is just past a turning point on one side." },
        ],
      },
      hints: [
        T`The worst gate is just beyond a turning point, so the search turns back just before reaching it. Say the gate is a little past $2^j$.`,
        T`Before finding it, you walk out and back to $1, 2, \ldots, 2^{j+1}$, and then out to the gate. Add that up.`,
      ],
      solution: () => T`Put the gate just past $2^j$, on the side of the trip of length $2^j$. That trip turns back just short of it. The search then walks out and back $2^{j+1}$ on the other side, and finds the gate on the next trip to its side. The total is $2(1 + 2 + \cdots + 2^{j+1}) + 2^j \approx 2 \cdot 2^{j+2} + 2^j = 9 \cdot 2^j$, against an optimum of about $2^j$. So the ratio approaches $9$. No deterministic search does better, so doubling is optimal, and doubling the guess of an unknown quantity loses only a constant factor in many other settings too.`,
      takeaway: T`Doubling the search radius costs a constant factor, here $9$, against knowing the answer in advance.`,
      check: () => {
        const ratio = (j) => { const d = 2 ** j * (1 + 1e-9); let walked = 0; for (let i = 0; ; i++) { const len = 2 ** i, side = i % 2; if (side === j % 2 && len >= d) return (walked + d) / d; walked += 2 * len; } };
        return { value: ratio(30), tol: 0.01 };
      },
    },

    {
      id: "yaopaging",
      title: "A lower bound for randomized paging",
      level: 3,
      prompt: () => T`A cache holds $3$ pages, and requests are drawn uniformly and independently from $4$ pages. Every online algorithm faults on a request exactly when it asks for the one page that's missing. Belady's rule, knowing the future, faults about once per phase, where a phase is a maximal run of requests that mentions only $3$ different pages. What is the ratio of the online fault rate to the optimum's, which by Yao's principle bounds every randomized algorithm?`,
      answer: {
        type: "number", approx: true,
        value: () => H(3),
        traps: [
          { value: () => 3, say: "That's the deterministic bound. Against random requests the online algorithm faults only a quarter of the time." },
          { value: () => 4 / 3, say: "Check the length of a phase. It lasts until all four pages have appeared." },
        ],
      },
      hints: [
        T`Whatever the online algorithm does, the requested page is the missing one with probability $\frac14$.`,
        T`A phase lasts until the fourth different page appears. That's a coupon collector question. How long does it take to see all $4$ pages, and how much of that belongs to one phase?`,
        T`Seeing all $4$ coupons takes $4(1 + \frac12 + \frac13 + \frac14)$ requests on average, and the phase is everything before the last of them.`,
      ],
      solution: () => T`The online algorithm faults on a quarter of the requests. A phase ends just before the fourth different page appears, so it lasts $4\big(1 + \frac12 + \frac13 + \frac14\big) - 1 = 4\big(1 + \frac12 + \frac13\big) = \frac{22}3$ requests on average. The optimum faults about once per phase, so its rate is $\frac3{22}$. The ratio is $\frac{1/4}{3/22} = \frac{11}6 = H_3$. In general this distribution gives $H_k$ for a cache of $k$ pages, and since marking reaches $2H_k$, randomized paging costs $\Theta(\log k)$ against $k$ for deterministic rules.`,
      takeaway: T`Uniform requests over $k + 1$ pages force every randomized paging algorithm to ratio $H_k$, through the coupon collector.`,
      check: (p, r) => {
        const reqs = Array.from({ length: 30000 }, () => r.int(0, 3));
        return { value: faults(lru(reqs, 3)) / faults(belady(reqs, 3)), tol: 0.04 };
      },
    },
  ],
};
