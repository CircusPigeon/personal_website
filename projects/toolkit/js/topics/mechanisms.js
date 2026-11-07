import { fmtTex as N, fmt } from "../format.js?v=e86075434947";
import { chart } from "../plot.js?v=e86075434947";
import { controls, stats } from "../widgets.js?v=e86075434947";

const T = String.raw;

// A second-price auction with reserve r, for n bidders with values uniform on [0, 1].
// Revenue is the expected virtual welfare, n times the integral of (2v - 1) v^(n-1) from r to 1.
const revenue = (n, r) => (n - 1) / (n + 1) + r ** n - (2 * n * r ** (n + 1)) / (n + 1);
const welfare = (n, r) => (n / (n + 1)) * (1 - r ** (n + 1));

export default {
  id: "mechanisms",
  name: "Auctions and mechanism design",
  short: "Auctions",
  area: "game",
  blurb: "Designing games whose players gain nothing by lying. Second-price auctions, first-price bidding, Myerson's lemma and optimal reserve prices, revenue equivalence and VCG.",
  seeAlso: ["games", "stopping", "lp"],
  learn: {
    intro: T`**Mechanism design** runs game theory backwards. Instead of predicting how players act in a given game, you choose the rules so that self-interested play produces the outcome you want. In an auction, bidder $i$ has a private **value** $v_i$ for the item, known only to them. The mechanism collects bids $b_i$, decides who gets the item, and charges payments $p_i$. A bidder's **utility** is $v_i - p_i$ if they win and $-p_i$ if they don't, so money and value trade one for one.

    A mechanism is **truthful** if bidding $b_i = v_i$ is a best response whatever the others bid. The standard example is the **second-price auction**. The highest bidder wins and pays the second-highest bid. With values $10$, $7$ and $4$, the first bidder wins and pays $7$, for a utility of $3$. Your bid decides whether you win but not what you pay, and you win exactly when your value beats everyone else's bid, which is exactly when winning is worth it.

    A **first-price auction**, where the winner pays their own bid, isn't truthful. Bidding your value guarantees a utility of $0$, so bidders shade their bids down. Yet with independent values from the same distribution, the two auctions earn the same expected revenue. That's **revenue equivalence**.

    To maximize revenue, a seller can't just use the highest bid, since it doesn't know the values. **Myerson's theorem** says what's optimal. Each value is replaced by a **virtual value** $\phi(v)$ that discounts it for the information the bidder holds back, and the item goes to the highest nonnegative virtual value. For values uniform on $[0, 1]$, that's a second-price auction with a reserve price of $\frac12$.`,
    facts: [
      { name: "Truthfulness", tex: T`$$\begin{gathered} u_i(v_i, b_{-i}) \ge u_i(b_i, b_{-i}) \\ \text{for all } b_i \text{ and } b_{-i} \end{gathered}$$`, when: T`Here $u_i(b_i, b_{-i})$ is bidder $i$'s utility when bidding $b_i$ against the others' bids $b_{-i}$. Bidding the true value is a best response no matter what anyone else does, which is called dominant-strategy incentive compatibility.` },
      { name: "Myerson's lemma", tex: T`$$p_i(b) = b_i\,x_i(b) - \int_0^{b_i}x_i(z, b_{-i})\,dz$$`, when: T`For a single item or similar settings, where $x_i(b)$ is the chance that bidder $i$ wins and $p_i(b)$ is their payment. An allocation rule can be made truthful exactly when $x_i$ is nondecreasing in $b_i$, and then this is the only payment rule that does it, with losers paying $0$. For a deterministic rule it's the threshold bid at which $i$ starts winning.` },
      { name: "Revenue is virtual welfare", tex: T`$$\begin{gathered} \E\Big[\sum_ip_i\Big] = \E\Big[\sum_i\phi(v_i)\,x_i(v)\Big] \\ \phi(v) = v - \frac{1 - F(v)}{f(v)} \end{gathered}$$`, when: T`For values drawn independently from a distribution with cumulative distribution function $F$ and density $f$. For the uniform distribution on $[0, 1]$, $\phi(v) = 2v - 1$. When $\phi$ is increasing, the optimal auction gives the item to the highest positive virtual value.` },
      { name: "Revenue equivalence", tex: T`$$\begin{gathered} \text{same allocation, } p(0) = 0 \\ \implies \text{same expected payments} \end{gathered}$$`, when: "For independent private values in a symmetric equilibrium. First-price, second-price and all-pay auctions all earn the same expected revenue, because Myerson's lemma pins each bidder's expected payment down from the allocation." },
      { name: "VCG", tex: T`$$p_i = \max_{\omega}\sum_{j \ne i}v_j(\omega) - \sum_{j \ne i}v_j(\omega^*)$$`, when: T`Choose the outcome $\omega^*$ that maximizes the total value, and charge each player the loss their presence causes the others. Vickrey, Clarke and Groves. Truthful for any number of items and any values, but its revenue can be low.` },
      { name: "Bulow–Klemperer", tex: T`$$\begin{gathered} \text{Rev}(\text{second-price}, n + 1) \\ \ge \text{Rev}(\text{optimal}, n) \end{gathered}$$`, when: "For values drawn independently from the same distribution with increasing virtual values. One more bidder is worth more than knowing the distribution." },
    ],
    sections: [
      {
        title: "Worked example, why bidding your value is best",
        body: T`Take a second-price auction, and say your value is $v$ and the highest bid among the others is $B$. Compare bidding $v$ with bidding anything else.
        <ul>
          <li><b>If $B < v$.</b> Bidding $v$ wins and pays $B$, for utility $v - B > 0$. Any bid above $B$ gives the same result, and a bid below $B$ loses and gets $0$.</li>
          <li><b>If $B > v$.</b> Bidding $v$ loses, for utility $0$. A bid above $B$ would win but pay $B > v$, for negative utility.</li>
        </ul>

        In both cases bidding $v$ is at least as good as anything else, whatever $B$ is, so the auction is truthful. The key is that your bid only chooses between winning at price $B$ and losing, and bidding $v$ picks whichever of the two is better for you.`,
      },
      {
        title: "First-price auctions and shading",
        body: T`Take two bidders with values uniform on $[0, 1]$, and suppose the other bidder bids half their value. If you bid $x \le \frac12$, you win when their value is below $2x$, which has probability $2x$, and your expected utility is $(v - x)\cdot2x$. That's largest at $x = \frac v2$. So bidding half your value is a best response to the other doing the same, which makes it an equilibrium.

        Now compare revenues. In the second-price auction the seller gets the lower value, whose mean is $\frac13$. In the first-price auction it gets half the higher value, whose mean is $\frac12\cdot\frac23 = \frac13$. They're equal, as revenue equivalence says they must be. The bidders shade their bids by exactly what the second-price auction would have saved them.`,
      },
      {
        title: "Myerson's lemma",
        body: T`An auction is **single-parameter** when each bidder's private information is one number, their value per unit of what they receive. Then everything is described by the allocation rule $x_i(b)$, how much bidder $i$ gets, and the payments.

        <b>Monotone is necessary and sufficient.</b> If raising your bid could lower what you get, a bidder with a high value would sometimes do better by bidding low, so the allocation has to be nondecreasing in your own bid. Conversely, any nondecreasing allocation can be made truthful, with the payment $p_i = b_ix_i(b) - \int_0^{b_i}x_i(z, b_{-i})\,dz$. Picture the allocation as a curve rising in $b_i$. The payment is the area to the left of the curve up to your bid, and your utility is the area under it.

        <b>The second-price auction again.</b> With the others' highest bid $B$, the allocation is $x(z) = \one[z \ge B]$, a step at $B$. A winner's payment is $b - (b - B) = B$, the second-highest bid. So Myerson's lemma says the second-price rule is the only truthful way to give the item to the highest bidder.`,
      },
      {
        title: "Optimal auctions and reserve prices",
        body: T`Myerson's lemma also turns revenue into something you can maximize. Averaging the payments over the values gives $\E[\text{revenue}] = \E\big[\sum_i\phi(v_i)x_i(v)\big]$, where $\phi(v) = v - \frac{1 - F(v)}{f(v)}$ is the **virtual value**. The seller can't charge a bidder their full value, since it doesn't know it, and the correction term is the information rent that a bidder with value $v$ keeps.

        To maximize expected virtual welfare, give the item to the bidder with the highest virtual value, and keep it if every virtual value is negative. For values uniform on $[0, 1]$, $\phi(v) = 2v - 1$. That's increasing, so the highest bidder still wins, and it's negative below $\frac12$, which gives a **reserve price** of $\frac12$.
        <ul>
          <li><b>One bidder.</b> The optimal auction is the posted price $\frac12$, earning $\frac12\cdot\frac12 = \frac14$. Without a reserve, a lone bidder pays nothing.</li>
          <li><b>Two bidders.</b> A second-price auction earns $\frac13$, and adding the reserve $\frac12$ raises that to $\frac5{12}$.</li>
        </ul>
        The reserve gives up some sales, which lowers total welfare, in exchange for higher prices on the sales that remain.`,
      },
      {
        title: "VCG, for many items",
        body: T`The **Vickrey–Clarke–Groves** mechanism generalizes the second-price auction to any setting. It chooses the outcome with the largest total value, then charges each player their **externality**, the drop in everyone else's total value caused by their being there.

        For example, sell two identical items to three bidders who each want one, with values $10$, $7$ and $4$. The first two win. Without the first bidder, the others would have total value $7 + 4 = 11$, and with her they get $7$, so she pays $4$. By the same count the second bidder also pays $4$. Each winner pays the highest losing bid, and each of them would rather tell the truth.

        VCG is truthful and maximizes welfare, but computing its outcome can be NP-hard, as in combinatorial auctions, and its revenue can be very low.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Revenue isn't welfare.</b> The welfare-maximizing auction gives the item to the highest value. The revenue-maximizing one sometimes keeps it.</li>
          <li><b>Truthful isn't the same as an equilibrium.</b> In a first-price auction people bid strategically in equilibrium. Truthfulness asks that honesty is best whatever the others do.</li>
          <li><b>Virtual values depend on the distribution.</b> The optimal reserve is where $\phi(v) = 0$, not the mean or the median of the values.</li>
          <li><b>Values are private and independent here.</b> With correlated values or bidders who resell, these results change.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Reserve prices",
      caption: T`Bidders have values uniform on $[0, 1]$, and the item is sold in a second-price auction with reserve price $r$, so nobody wins unless they bid at least $r$. The chart shows expected revenue and expected welfare as the reserve varies. Revenue peaks at $r = \frac12$ for every number of bidders, where the virtual value $2v - 1$ turns positive, and welfare only falls.`,
      mount(el) {
        let n = 2, r = 0.5;
        controls(el, [
          { id: "n", type: "range", label: "bidders n", min: 1, max: 8, step: 1, value: n, fmt: (v) => String(v) },
          { id: "r", type: "range", label: "reserve r", min: 0, max: 1, step: 0.01, value: r, fmt: (v) => v.toFixed(2) },
        ], (v) => { n = +v.n; r = +v.r; draw(); });
        const c = chart(el, { height: 230, x: { min: 0, max: 1 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "rev", label: "Expected revenue" }, { id: "base", label: "Revenue with no reserve" }, { id: "w", label: "Expected welfare" }, { id: "u", label: "Chance the item goes unsold" }]);
        function draw() {
          const xs = Array.from({ length: 101 }, (_, k) => k / 100);
          c.update({
            x: { min: 0, max: 1, label: "reserve price r", name: "r" },
            y: { min: 0, max: 1, label: "expected value" },
            series: [
              { label: "revenue", color: "var(--s1)", data: xs.map((x) => [x, revenue(n, x)]) },
              { label: "welfare", color: "var(--s3)", dash: "5 4", data: xs.map((x) => [x, welfare(n, x)]) },
            ],
            marks: [{ type: "vline", x: r, label: `r = ${r.toFixed(2)}`, color: "var(--s2)", width: 1 }],
          });
          st.update({ rev: fmt(revenue(n, r), 3), base: fmt(revenue(n, 0), 3), w: fmt(welfare(n, r), 3), u: `${fmt(100 * r ** n, 3)}%` });
        }
        draw();
      },
    },
    thumbs: [
      "To check truthfulness, fix everyone else's bids and ask whether any bid beats the true value.",
      "Truthful payments are thresholds. A winner pays the lowest bid at which they would still have won.",
      T`To maximize revenue, rank bidders by virtual value $\phi(v)$, and sell only when the best one is positive.`,
      "When in doubt about the distribution, recruit another bidder. Competition is worth more than a perfect reserve price.",
    ],
    uses: [
      T`<b>Online advertising.</b> Ad auctions run billions of times a day, as generalized second-price and VCG variants with reserve prices learned from data.`,
      T`<b>Spectrum auctions.</b> Governments sell radio spectrum with combinatorial and clock auctions, where VCG's computational and revenue problems matter.`,
      T`<b>Algorithm design.</b> Algorithmic mechanism design asks for truthful mechanisms that are also fast, like monotone approximation algorithms for knapsack.`,
      T`<b>Matching markets.</b> Kidney exchange and school choice use mechanisms that make honest reporting safe, as in the stable matching topic.`,
    ],
    refs: [
      { title: "Twenty Lectures on Algorithmic Game Theory", by: "Tim Roughgarden", year: 2016, url: "https://timroughgarden.org/f13/f13.html", note: T`The early lectures cover truthful auctions, Myerson's lemma, revenue-maximizing auctions, simple near-optimal auctions and VCG.` },
      { title: "Auction Theory", by: "Vijay Krishna", year: 2009, note: T`The standard text for equilibrium bidding, revenue equivalence and optimal auctions.` },
      { title: "Algorithmic Game Theory", by: "Noam Nisan, Tim Roughgarden, Éva Tardos and Vijay Vazirani", year: 2007, url: "https://www.cs.cmu.edu/~sandholm/cs15-892F13/algorithmic-game-theory.pdf", note: T`Nisan's chapter introduces mechanism design for computer scientists, and later chapters cover combinatorial auctions.` },
    ],
  },

  problems: [
    {
      id: "secondprice",
      title: "A second-price auction",
      level: 1,
      gen: (r) => r.pick([[12, 9, 5, 3], [30, 25, 18, 10], [8, 6, 6, 2]].map((v) => ({ v }))),
      prompt: (p) => T`Four bidders value an item at $${p.v.join("$, $")}$ and bid their values in a second-price auction. What does the winner pay?`,
      answer: { type: "number", value: (p) => p.v[1], traps: [{ value: (p) => p.v[0], say: "That's the winner's own bid. In a second-price auction she pays the next bid down." }] },
      hints: ["The winner pays the highest bid among the others."],
      solution: (p) => T`The bidder with value $${p.v[0]}$ wins and pays the second-highest bid, $${p.v[1]}$, for a utility of $${p.v[0] - p.v[1]}$. Her own bid only decided that she won.`,
      takeaway: "In a second-price auction the winner pays the highest losing bid.",
      followups: [
        {
          id: "overbid",
          title: "Overbidding",
          teaser: "What lying costs.",
          level: 1,
          prompt: (p) => T`The bidder with value $${p.v[1]}$ bids $${p.v[0] + 3}$ instead, and the others still bid their values. What is her utility?`,
          answer: { type: "number", value: (p) => p.v[1] - p.v[0], traps: [{ value: (p) => p.v[1] - p.v[2], say: "She no longer pays the third bid. Her overbid beats the top bidder, who now sets her price." }] },
          hints: [(p) => T`She now wins, and pays the highest other bid, $${p.v[0]}$.`],
          solution: (p) => T`She wins and pays $${p.v[0]}$, more than her value of $${p.v[1]}$, so her utility is $${p.v[1] - p.v[0]}$. Bidding her value would have lost, with utility $0$. Overbidding only changes the outcome when it makes you win at a price above your value.`,
          takeaway: "Overbidding only matters when it wins at a price above your value.",
        },
      ],
    },

    {
      id: "shading",
      title: "How much to shade",
      level: 2,
      gen: (r) => r.pick([{ n: 4, v: 0.8 }, { n: 5, v: 0.5 }, { n: 3, v: 0.9 }]),
      prompt: (p) => T`In a first-price auction, $${p.n}$ bidders have values drawn independently and uniformly from $[0, 1]$, and they play the symmetric equilibrium. What does a bidder with value $${p.v}$ bid? Use revenue equivalence.`,
      answer: { type: "number", value: (p) => ((p.n - 1) * p.v) / p.n, traps: [{ value: (p) => p.v / 2, say: "That's the answer for two bidders. More competition means less shading." }] },
      hints: [
        (p) => T`In both auctions, a bidder with value $v$ wins when the other $${p.n - 1}$ values are all below $v$, which has probability $v^{${p.n - 1}}$.`,
        (p) => T`In the second-price auction a winner with value $v$ pays the largest of the others, which given that they're all below $v$ has mean $\frac{${p.n - 1}}{${p.n}}v$. In the first-price auction a winner pays their bid. Equate the expected payments.`,
      ],
      solution: (p) => T`Revenue equivalence says a bidder's expected payment is the same in both auctions. In the second-price auction it's $v^{${p.n - 1}}\cdot\frac{${p.n - 1}}{${p.n}}v$. In the first-price auction it's $v^{${p.n - 1}}\beta(v)$, where $\beta$ is the bid. So $\beta(v) = \frac{${p.n - 1}}{${p.n}}v$, and a bidder with value $${p.v}$ bids $${N(((p.n - 1) * p.v) / p.n, 3)}$. With $n$ bidders everyone bids the expected highest of the other values, given that they win, and shading shrinks as competition grows.`,
      takeaway: T`With $n$ uniform bidders, the first-price equilibrium bid is $\frac{n-1}{n}v$.`,
    },

    {
      id: "reserve",
      title: "The best reserve price",
      level: 2,
      prompt: () => T`Three bidders have values drawn independently and uniformly from $[0, 1]$. The seller runs the revenue-optimal auction, a second-price auction with the best reserve price. What is its expected revenue?`,
      answer: { type: "number", value: () => 17 / 32, traps: [{ value: () => 0.5, say: T`That's the second-price revenue with no reserve, $\frac{n-1}{n+1}$.` }] },
      hints: [
        T`The virtual value is $\phi(v) = 2v - 1$, so the reserve is $\frac12$.`,
        T`Revenue is the expected virtual value of the winner. Each bidder wins when their value is above $\frac12$ and above the other two, so revenue is $3\int_{1/2}^1(2v - 1)v^2\,dv$.`,
      ],
      solution: () => T`$3\int_{1/2}^1(2v^3 - v^2)\,dv = 3\Big[\frac{v^4}{2} - \frac{v^3}{3}\Big]_{1/2}^{1} = 3\Big(\frac16 + \frac1{96}\Big) = \frac{17}{32} \approx 0.531$, up from $\frac12$ without a reserve. The reserve is still $\frac12$ with three bidders, because it depends only on the value distribution, not on how many bidders there are.`,
      takeaway: T`For uniform values the optimal reserve is $\frac12$ for any number of bidders.`,
      followups: [
        {
          id: "bulow",
          title: "One more bidder instead",
          teaser: "Competition against cleverness.",
          level: 2,
          prompt: () => T`Instead of setting a reserve, the seller recruits a fourth bidder and runs a plain second-price auction. What is the expected revenue?`,
          answer: { type: "number", value: () => 0.6 },
          hints: [T`The revenue is the expected second-highest of $4$ uniform values, $\frac{n-1}{n+1}$.`],
          solution: () => T`The second-highest of four uniform values has mean $\frac35 = 0.6$, more than the $\frac{17}{32} \approx 0.531$ of the optimal auction with three bidders. That's the Bulow–Klemperer theorem. One more bidder beats knowing the distribution and setting a perfect reserve.`,
          takeaway: "One extra bidder is worth more than the optimal reserve price.",
        },
      ],
    },

    {
      id: "vcg",
      title: "VCG for two items",
      level: 2,
      gen: (r) => r.pick([[10, 7, 4, 2], [9, 8, 5, 1], [20, 12, 6, 6]].map((v) => ({ v }))),
      prompt: (p) => T`Two identical items are sold by VCG to four bidders who each want at most one, with values $${p.v.join("$, $")}$. What is the total revenue?`,
      answer: { type: "number", value: (p) => 2 * p.v[2], traps: [{ value: (p) => p.v[1] + p.v[2], say: "Each winner pays the harm they cause the others, which is the same for both winners here." }] },
      hints: [
        (p) => T`The two highest bidders win. Without the top bidder, the others' best total would be $${p.v[1]} + ${p.v[2]}$, and with her it's $${p.v[1]}$.`,
        "By the same count, what does the second winner pay?",
      ],
      solution: (p) => T`The bidders valuing $${p.v[0]}$ and $${p.v[1]}$ win. Removing either one would let the third bidder, who values it at $${p.v[2]}$, win instead, so each winner's externality is $${p.v[2]}$. The revenue is $2\cdot${p.v[2]} = ${2 * p.v[2]}$. With $k$ identical items and unit demand, VCG charges every winner the highest losing bid.`,
      takeaway: "With identical items and unit demand, VCG charges every winner the highest losing bid.",
    },

    {
      id: "posted",
      title: "A price for one buyer",
      level: 2,
      prompt: () => T`A single buyer's value is uniform on $[1, 2]$. The seller posts a take-it-or-leave-it price. Which price maximizes expected revenue?`,
      answer: { type: "number", value: () => 1, traps: [{ value: () => 1.5, say: T`The middle of the range earns $1.5\cdot\frac12 = 0.75$. Check a lower price.` }] },
      hints: [T`For a price $p$ in $[1, 2]$, the buyer accepts with probability $2 - p$, so revenue is $p(2 - p)$.`, T`Equivalently, the virtual value is $\phi(v) = v - \frac{1 - F(v)}{f(v)} = 2v - 2$. Where is it negative?`],
      solution: () => T`Revenue $p(2 - p)$ is decreasing on $[1, 2]$, so the best price is $1$, the bottom of the range, and the buyer always buys, for revenue $1$. In Myerson's terms, $\phi(v) = 2v - 2 \ge 0$ for every value, so the seller should never withhold the item. A reserve price only pays when some values have negative virtual value.`,
      takeaway: "When every virtual value is positive, the optimal mechanism always sells.",
    },

    {
      id: "asymmetric",
      title: "The optimal auction picks the lower bid",
      level: 3,
      prompt: () => T`Bidder A's value is uniform on $[0, 1]$ and bidder B's is uniform on $[0, 2]$, independently. The seller runs Myerson's revenue-optimal auction. A bids $0.9$ and B bids $1.3$, both truthfully. Who wins, and what do they pay?`,
      answer: {
        type: "number", value: () => 0.8,
        traps: [
          { value: () => 1.3, say: "That would be B's bid. Compare the virtual values, not the bids." },
          { value: () => 0.5, say: "That's A's reserve on its own. A also has to beat B's virtual value." },
        ],
      },
      hints: [
        T`For uniform on $[0, w]$, $\phi(v) = v - \frac{1 - v/w}{1/w} = 2v - w$. Compute both virtual values.`,
        T`$\phi_A(0.9) = 0.8$ and $\phi_B(1.3) = 0.6$, so A wins. A pays the threshold, the smallest bid at which A would still win.`,
      ],
      solution: () => T`The virtual values are $\phi_A(v) = 2v - 1$ and $\phi_B(v) = 2v - 2$, so $\phi_A(0.9) = 0.8$ and $\phi_B(1.3) = 0.6$. The optimal auction gives the item to the highest positive virtual value, which is A's, even though B bid more. A wins as long as $2b - 1 \ge 0.6$, so her threshold, and her payment, is $0.8$. The seller favours the weaker bidder to make the strong one compete harder, which raises revenue on average while sometimes losing welfare.`,
      takeaway: "With asymmetric bidders the optimal auction can give the item to a lower bid, at a price set by virtual values.",
    },
  ],
};
