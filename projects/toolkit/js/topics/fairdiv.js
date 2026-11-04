import { rng as makeRng } from "../num.js?v=86184b1e253d";
import { controls, stats, div } from "../widgets.js?v=86184b1e253d";

const T = String.raw;
const NS = "http://www.w3.org/2000/svg";

// Deferred acceptance, one proposal at a time. prefP[i] lists receivers in proposer i's order,
// rankR[j][i] is receiver j's rank of proposer i (smaller is better).
function daStart(prefP, prefR) {
  const n = prefP.length;
  const rankR = prefR.map((list) => { const r = []; list.forEach((p, k) => { r[p] = k; }); return r; });
  return { n, prefP, prefR, rankR, next: new Array(n).fill(0), held: new Array(n).fill(-1), free: [...Array(n).keys()], proposals: 0, last: null };
}
function daStep(s) {
  if (!s.free.length) return false;
  const p = s.free[0], r = s.prefP[p][s.next[p]++];
  s.proposals++;
  const cur = s.held[r];
  if (cur === -1) { s.held[r] = p; s.free.shift(); s.last = { p, r, ok: true }; }
  else if (s.rankR[r][p] < s.rankR[r][cur]) { s.held[r] = p; s.free.shift(); s.free.push(cur); s.last = { p, r, ok: true, bumped: cur }; }
  else s.last = { p, r, ok: false };
  return true;
}

export default {
  id: "fairdiv",
  name: "Fair division and stable matching",
  short: "Fair division",
  area: "game",
  blurb: "Cutting a cake so that nobody envies anybody, how many questions that takes, sharing indivisible goods, and stable matchings by deferred acceptance.",
  seeAlso: ["mechanisms", "games", "flows"],
  learn: {
    intro: T`**Fair division** asks how to split a resource among people who value its parts differently. The classic model is a **cake**, the interval $[0, 1]$, shared by $n$ players. Player $i$ has a **valuation** $v_i$ that gives each piece a value, adds up over pieces that don't overlap, and gives the whole cake the value $1$. For example, a player who only likes the chocolate half $[0, \frac12]$, evenly, values the piece $[0, \frac14]$ at $\frac12$ and the piece $[\frac12, 1]$ at $0$.

    Two kinds of fairness matter. A division is **proportional** if every player gets a piece worth at least $\frac1n$ to them. It's **envy-free** if no player values someone else's piece more than their own. When the whole cake is handed out, envy-free implies proportional. For two players, **cut and choose** achieves both. Alice cuts the cake into two pieces she values equally, and Bob takes the one he prefers. Alice gets exactly $\frac12$ by her own measure, and Bob gets at least $\frac12$ by his.

    Cake-cutting algorithms are measured by how many questions they ask. In the **Robertson–Webb model** a protocol can ask a player what a piece is worth to them, or where to cut so that a piece reaches a given value. Proportional division takes $\Theta(n\log n)$ such queries. Envy-free division always exists, but it's far harder to find.

    **Stable matching** is a different kind of fairness. There are $n$ students and $n$ schools, and each ranks the other side. A matching is **stable** if no student and school would both rather be with each other than with their assigned partners, since such a pair would break away. The **deferred acceptance** algorithm of Gale and Shapley always finds a stable matching.`,
    facts: [
      { name: "Proportional and envy-free", tex: T`$$\begin{gathered} v_i(A_i) \ge \frac1n \\ v_i(A_i) \ge v_i(A_j) \text{ for all } i, j \end{gathered}$$`, when: T`Here $A_i$ is player $i$'s piece and $v_i$ is their valuation, scaled so the whole cake is worth $1$. The first is proportional and the second envy-free, and envy-free implies proportional when all the cake is handed out.` },
      { name: "Proportional division", tex: T`$$\Theta(n\log n) \text{ queries}$$`, when: "The Even–Paz protocol halves the players and the cake recursively, and Edmonds and Pruhs proved that no protocol in the Robertson–Webb model, which may only ask players to cut or to value pieces, does better." },
      { name: "Envy-free division", tex: T`$$\begin{gathered} \text{always exists} \\ 3 \text{ players: } 5 \text{ cuts} \\ n \text{ players: bounded, but huge} \end{gathered}$$`, when: "Existence follows from Sperner's lemma (Su). Selfridge and Conway found the 3-player protocol, and Aziz and Mackenzie gave the first bounded protocol for any number of players in 2016. With connected pieces and 3 or more players, no finite protocol exists (Stromquist)." },
      { name: "Indivisible goods", tex: T`$$\begin{gathered} \text{EF1: } v_i(A_i) \ge v_i(A_j \setminus \{g\}) \\ \text{for some } g \in A_j \end{gathered}$$`, when: "Envy-freeness can be impossible, since one item can't be shared. Envy-freeness up to one good is always possible, and taking turns to pick favourite items achieves it for additive values." },
      { name: "Deferred acceptance", tex: T`$$\begin{gathered} \text{at most } n^2 \text{ proposals} \\ \text{a stable matching} \\ \text{each proposer gets its} \\ \text{best stable partner} \end{gathered}$$`, when: "Gale and Shapley. Each proposer gets the best partner they have in any stable matching, and each receiver the worst. Proposers can't gain by lying, but receivers sometimes can." },
    ],
    sections: [
      {
        title: "Worked example, who should cut?",
        body: T`Alice values the cake evenly, and Bob only likes the chocolate half $[0, \frac12]$, evenly.
        <ul>
          <li><b>Alice cuts.</b> She cuts at $\frac12$, into two pieces worth $\frac12$ to her. Bob values $[0, \frac12]$ at $1$ and the other piece at $0$, so he takes the chocolate. Alice gets $\frac12$ and Bob gets $1$.</li>
          <li><b>Bob cuts.</b> He cuts at $\frac14$, into pieces worth $\frac12$ each to him. Alice values $[0, \frac14]$ at $\frac14$ and $[\frac14, 1]$ at $\frac34$, so she takes the bigger piece. Bob gets $\frac12$ and Alice gets $\frac34$.</li>
        </ul>

        Either way the division is envy-free. But the cutter only ever gets exactly $\frac12$, while the chooser can do better when the two tastes differ. Different tastes make fair division easier, not harder, because each player can get the parts they care about.`,
      },
      {
        title: "Proportional division for many players",
        body: T`**Even–Paz** works by halving. With $n$ players, ask each one to mark the point that splits the cake into two parts they value in the ratio $\lfloor\frac n2\rfloor : \lceil\frac n2\rceil$. Cut at the $\lfloor\frac n2\rfloor$-th mark from the left. The players whose marks are at or left of the cut share the left part, and the others share the right part.

        Every player in the left group values the left part at least $\frac{\lfloor n/2\rfloor}{n}$, since their own mark is no further right than the cut, and the same holds on the right. So by induction everyone ends with at least $\frac1n$. Each round asks every player for one mark, and there are about $\log_2n$ rounds, so the total is about $n\log_2n$ queries. For $4$ players that's $4$ marks, then $2 + 2$, which is $8$.`,
      },
      {
        title: "Envy-freeness is harder",
        body: T`For three players, the **Selfridge–Conway** protocol needs $5$ cuts. Alice cuts the cake into three pieces she values equally. Bob trims his favourite piece until it ties with his second favourite and sets the trimmings aside. Then Carol chooses, then Bob, who must take the trimmed piece if Carol left it, then Alice. The trimmings are shared by a second round of cut and choose, in which the player who didn't get the trimmed piece cuts.

        For more players, an envy-free division with connected pieces still exists. Su's proof walks through a triangulation of the possible cuts, labelled by which piece each player would choose, and Sperner's lemma guarantees a cell where all players want different pieces. That proof gives no algorithm with a bounded number of steps, and Aziz and Mackenzie's 2016 protocol, though finite, needs a tower of exponentials in $n$ queries.`,
      },
      {
        title: "Indivisible goods",
        body: T`With items that can't be cut, envy-freeness can be impossible, since one valuable item makes whoever lacks it envious. The standard relaxation is **envy-free up to one good**, or EF1, where any envy disappears once some single item is removed from the envied bundle.

        **Round robin** achieves EF1 for additive values. Players take turns picking their favourite remaining item. Take Alice and Bob before Alice's first pick. Everything Bob picks afterwards, Alice could have taken herself on her turn just before, so she values her own pick at least as much. Pair Alice's picks with Bob's in that way, and only Bob's very first pick might be worth more to Alice than her own corresponding pick, which is exactly one good.`,
      },
      {
        title: "Stable matching by deferred acceptance",
        body: T`In **deferred acceptance**, every unmatched student proposes to the next school on their list. Each school holds on to the best proposal it has received so far and rejects the rest. A rejected student moves on down their list, and the process stops when no student is unmatched.
        <ul>
          <li><b>It stops.</b> Each student proposes to each school at most once, so there are at most $n^2$ proposals.</li>
          <li><b>It's stable.</b> Suppose a student prefers some school to the one they got. They proposed to it earlier and were rejected, which only happens when it held someone it preferred, and schools only trade up. So that school prefers its final partner, and the pair can't break away.</li>
          <li><b>It favours the proposers.</b> Each student gets the best school they have in any stable matching, and each school gets its worst stable partner. Running it with schools proposing can give a different stable matching.</li>
        </ul>
        Honesty is safe for the proposers, since no student can get a better school by misreporting. That's why school choice systems, and the matching of medical residents in the United States, let the side whose welfare comes first do the proposing.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Proportional isn't envy-free for three or more.</b> You can get your $\frac13$ and still value someone else's piece at $\frac12$.</li>
          <li><b>The cutter's guarantee is exact.</b> Cut and choose gives the cutter exactly half by their own measure, never more, so choosing is the better role.</li>
          <li><b>Stable isn't unique.</b> Most instances have several stable matchings, and who proposes decides which one you get.</li>
          <li><b>Truthful for one side only.</b> No stable matching mechanism is truthful for both sides at once.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Deferred acceptance, step by step",
      caption: T`The proposers are on the left with their rankings, best first, and the receivers on the right with theirs. Each step, the first unmatched proposer proposes to the next receiver on their list, shown in green if it's held and red if it's rejected. Solid lines are the proposals being held. Switch which side proposes to see a different stable matching, better for the new proposers.`,
      mount(el) {
        let n = 5, side = "s", seed = 1, s, timer = 0;
        let prefS, prefC;
        controls(el, [
          { id: "n", type: "range", label: "pairs n", min: 3, max: 7, step: 1, value: n, fmt: (v) => String(v) },
          { id: "side", type: "seg", label: "proposers", options: [["s", "Students"], ["c", "Schools"]], value: side },
          { id: "step", type: "button", label: "Step", primary: true, onClick: () => { stop(); daStep(s); paint(); } },
          { id: "run", type: "button", label: "Run", onClick: () => run() },
          { id: "new", type: "button", label: "New rankings", onClick: () => { seed++; make(); } },
        ], (v) => { const nn = +v.n; side = v.side; if (nn !== n) { n = nn; make(); } else reset(); });
        const box = div(el, "");
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("class", "pic");
        box.appendChild(svg);
        const st = stats(el, [{ id: "p", label: "Proposals" }, { id: "l", label: "Last step" }, { id: "rk", label: "Average rank of partner" }]);
        const nameS = (i) => String(i + 1), nameC = (j) => "ABCDEFG"[j];
        function make() {
          const r = makeRng(seed * 7919 + n);
          prefS = Array.from({ length: n }, () => r.shuffle([...Array(n).keys()]));
          prefC = Array.from({ length: n }, () => r.shuffle([...Array(n).keys()]));
          reset();
        }
        function reset() { stop(); s = side === "s" ? daStart(prefS, prefC) : daStart(prefC, prefS); paint(); }
        function run() { stop(); const tick = () => { if (daStep(s)) { paint(); timer = setTimeout(tick, 350); } else paint(); }; tick(); }
        function stop() { clearTimeout(timer); }
        function paint() {
          const H = 34 * n + 16, xl = 196, xr = 324;
          const leftNames = side === "s" ? nameS : nameC, rightNames = side === "s" ? nameC : nameS;
          const yy = (i) => 24 + 34 * i;
          let h = "";
          for (let j = 0; j < n; j++) if (s.held[j] >= 0) h += `<line x1="${xl}" y1="${yy(s.held[j])}" x2="${xr}" y2="${yy(j)}" style="stroke:var(--s1);stroke-width:2.5"/>`;
          if (s.last) h += `<line x1="${xl}" y1="${yy(s.last.p)}" x2="${xr}" y2="${yy(s.last.r)}" style="stroke:${s.last.ok ? "var(--good)" : "var(--bad)"};stroke-width:2;stroke-dasharray:${s.last.ok ? "0" : "5 4"}"/>`;
          for (let i = 0; i < n; i++) {
            const free = s.free.includes(i);
            h += `<circle cx="${xl}" cy="${yy(i)}" r="12" style="fill:${free ? "var(--card)" : "color-mix(in srgb, var(--s1) 25%, var(--card))"};stroke:var(--ink-2);stroke-width:1.5"/><text x="${xl}" y="${yy(i) + 4.5}" text-anchor="middle" style="font-weight:700;font-size:13px;fill:var(--ink)">${leftNames(i)}</text>`;
            h += `<circle cx="${xr}" cy="${yy(i)}" r="12" style="fill:${s.held[i] >= 0 ? "color-mix(in srgb, var(--s1) 25%, var(--card))" : "var(--card)"};stroke:var(--ink-2);stroke-width:1.5"/><text x="${xr}" y="${yy(i) + 4.5}" text-anchor="middle" style="font-weight:700;font-size:13px;fill:var(--ink)">${rightNames(i)}</text>`;
            const lp = s.prefP[i].map((j, k) => `<tspan style="${k < s.next[i] ? "fill:var(--ink-3);text-decoration:line-through" : "fill:var(--ink-2)"}">${rightNames(j)}</tspan>`).join(" ");
            h += `<text x="${xl - 22}" y="${yy(i) + 4.5}" text-anchor="end" style="font-size:12.5px">${lp}</text>`;
            const rp = s.prefR[i].map((p) => `<tspan style="${s.held[i] === p ? "fill:var(--s1);font-weight:700" : "fill:var(--ink-2)"}">${leftNames(p)}</tspan>`).join(" ");
            h += `<text x="${xr + 22}" y="${yy(i) + 4.5}" style="font-size:12.5px">${rp}</text>`;
          }
          svg.setAttribute("viewBox", `0 0 520 ${H}`);
          svg.innerHTML = h;
          const done = !s.free.length;
          let last = "nothing yet";
          if (s.last) last = `${leftNames(s.last.p)} → ${rightNames(s.last.r)}, ${s.last.ok ? (s.last.bumped !== undefined ? `held, ${leftNames(s.last.bumped)} bumped` : "held") : "rejected"}`;
          let rk = "when finished";
          if (done) {
            let a = 0, b = 0;
            for (let j = 0; j < n; j++) { const p = s.held[j]; a += s.prefP[p].indexOf(j) + 1; b += s.prefR[j].indexOf(p) + 1; }
            rk = `proposers ${(a / n).toFixed(1)}, receivers ${(b / n).toFixed(1)}`;
          }
          st.update({ p: done ? `${s.proposals}, stable matching found` : String(s.proposals), l: last, rk });
        }
        make();
      },
    },
    thumbs: [
      "With two players, let the one with the more unusual taste choose. The cutter is guaranteed exactly half.",
      T`To divide fairly among $n$, halve the group and the cake together. That costs $n\log n$ questions.`,
      "When goods can't be split, aim for envy-free up to one good. Taking turns gets it.",
      "In a matching market, let the side you care about most do the proposing. They get their best stable outcome and can't gain by lying.",
    ],
    uses: [
      T`<b>School choice and medical residencies.</b> Boston, New York and the US residency match use deferred acceptance, and Roth and Shapley's 2012 Nobel Prize was for this work.`,
      T`<b>Kidney exchange.</b> Patients with willing but incompatible donors are matched in cycles and chains, with mechanisms that make honest reporting safe for hospitals.`,
      T`<b>Dividing estates and rent.</b> Online tools split rent, chores and inheritances with envy-free or EF1 rules, some of them based on Sperner's lemma.`,
      T`<b>Computing.</b> Fair sharing of CPU, memory and bandwidth between users uses the same ideas, as in dominant resource fairness.`,
    ],
    refs: [
      { title: "Algorithm Design", by: "Jon Kleinberg and Éva Tardos", year: 2005, note: T`Chapter 1 opens the book with stable matching, proving that deferred acceptance terminates, is stable and favours the proposers.` },
      { title: "Fair Division, From Cake-Cutting to Dispute Resolution", by: "Steven Brams and Alan Taylor", year: 1996, note: T`An accessible book on cut and choose, proportional and envy-free protocols, and their uses.` },
      { title: "Cake-Cutting Algorithms, Be Fair If You Can", by: "Jack Robertson and William Webb", year: 1998, note: T`The book that set up the query model, with protocols for proportional and envy-free division.` },
    ],
  },

  problems: [
    {
      id: "cutchoose",
      title: "Cut and choose",
      level: 1,
      prompt: () => T`Alice values the cake $[0, 1]$ evenly. Bob only likes $[0, \frac13]$, and values it evenly. Alice cuts and Bob chooses. What is Bob's value for the piece he takes?`,
      answer: { type: "number", value: () => 1, traps: [{ value: () => 0.5, say: "Bob isn't the cutter. As the chooser he can do better than half." }] },
      hints: [T`Alice cuts at $\frac12$. How much of Bob's favourite part is in each piece?`],
      solution: () => T`Alice cuts at $\frac12$. The piece $[0, \frac12]$ contains all of $[0, \frac13]$, so Bob values it at $1$ and takes it. Alice gets $[\frac12, 1]$, worth $\frac12$ to her, and nobody envies anybody.`,
      takeaway: "The chooser can do much better than half when the two tastes differ.",
      followups: [
        {
          id: "bobcuts",
          title: "Swap the roles",
          teaser: "Now Bob cuts.",
          level: 1,
          prompt: () => T`Now Bob cuts and Alice chooses. What is Alice's value for the piece she takes?`,
          answer: { type: "number", value: () => 5 / 6, traps: [{ value: () => 0.5, say: "Alice is the chooser now. She can do better than half." }] },
          hints: [T`Bob cuts where his value splits in half, at $\frac16$.`],
          solution: () => T`Bob cuts at $\frac16$, into pieces worth $\frac12$ each to him. Alice values $[0, \frac16]$ at $\frac16$ and $[\frac16, 1]$ at $\frac56$, so she takes the larger piece. Each player does best as the chooser.`,
          takeaway: "Whoever chooses gains from the difference in tastes.",
        },
      ],
    },

    {
      id: "evenpaz",
      title: "Counting marks",
      level: 1,
      gen: (r) => ({ n: r.pick([8, 16, 32]) }),
      prompt: (p) => T`The Even–Paz protocol divides a cake among $${p.n}$ players. Every round, each player marks one point, and the group splits in half. How many marks are made in total?`,
      answer: { type: "number", int: true, value: (p) => p.n * Math.log2(p.n), traps: [{ value: (p) => p.n - 1, say: "That counts the cuts. Every player makes a mark in every round." }] },
      hints: [(p) => T`Each round all $${p.n}$ players mark once. How many rounds until everyone is alone?`],
      solution: (p) => T`There are $\log_2${p.n} = ${Math.log2(p.n)}$ rounds, and each one collects $${p.n}$ marks, for $${p.n * Math.log2(p.n)}$ in total. That's the $n\log_2n$ of the protocol, and Edmonds and Pruhs proved that no protocol can do better than order $n\log n$.`,
      takeaway: T`Proportional cake cutting takes $\Theta(n\log n)$ queries.`,
    },

    {
      id: "roundrobin",
      title: "Taking turns",
      level: 1,
      prompt: () => T`Alice and Bob take turns picking four items, Alice first, each taking their favourite remaining item. Alice values the items $8, 5, 4, 1$ and Bob values them $9, 2, 2, 1$, in the same order. Ties go to the earlier item. How much more does Bob value Alice's two items than his own two?`,
      answer: { type: "number", value: () => 8 },
      hints: ["Alice takes item 1, Bob takes item 2, Alice item 3 and Bob item 4."],
      solution: () => T`Alice takes items $1$ and $3$, and Bob takes items $2$ and $4$. Bob values his bundle at $2 + 1 = 3$ and Alice's at $9 + 2 = 11$, so he envies her by $8$. Remove item $1$ from her bundle and he values what's left at only $2$, less than his $3$. So the division is envy-free up to one good, which round robin always guarantees.`,
      takeaway: "Round robin can leave envy, but never more than one item's worth.",
    },

    {
      id: "deferred",
      title: "Running deferred acceptance",
      level: 2,
      prompt: () => T`Students rank schools and schools rank students.
      <ul>
        <li>Student $1$ ranks A, B, C. Student $2$ ranks A, C, B. Student $3$ ranks B, A, C.</li>
        <li>School A ranks $3, 1, 2$. School B ranks $1, 3, 2$. School C ranks $1, 2, 3$.</li>
      </ul>
      With students proposing, which school does student $3$ get?`,
      answer: {
        type: "choice",
        options: () => ["A", "B", "C"],
        correct: () => 1,
        why: ["School A holds student 1, and student 3 never needs to propose there.", null, "Student 3's first choice holds her from the start."],
      },
      hints: ["In the first round, students 1 and 2 propose to A, and student 3 to B. Whom does A hold?"],
      solution: () => T`Students $1$ and $2$ propose to A, which holds $1$ and rejects $2$. Student $3$ proposes to B, which holds her. Student $2$ then proposes to C, which holds him, and nobody is left. The matching is $1$–A, $2$–C, $3$–B, so student $3$ gets her first choice.`,
      takeaway: "Deferred acceptance ends when every proposer is held, and it took only four proposals here.",
      followups: [
        {
          id: "deferred-schools",
          title: "Now the schools propose",
          teaser: "A different stable matching.",
          level: 2,
          prompt: () => T`Run it again on the same rankings, with the schools proposing. Which school does student $3$ get now?`,
          answer: {
            type: "choice",
            options: () => ["A", "B", "C"],
            correct: () => 0,
            why: [null, "School B proposes to its first choice, student 1, who holds it.", "School C never needs to propose to student 3."],
          },
          hints: ["A proposes to student 3, B to student 1 and C to student 1. Whom does student 1 hold?"],
          solution: () => T`A proposes to $3$, who holds it. B and C both propose to $1$, who prefers B and rejects C. C then proposes to $2$, who holds it. The matching is A–$3$, B–$1$, C–$2$. Student $3$ now gets A, her second choice. Both matchings are stable, and each side does best when it proposes.`,
          takeaway: "Each side gets its best stable matching when it proposes and its worst when it receives.",
        },
      ],
    },

    {
      id: "lying",
      title: "A school that lies",
      level: 3,
      prompt: () => T`Students propose, with these honest rankings.
      <ul>
        <li>Student $1$ ranks B, A, C. Student $2$ ranks A, B, C. Student $3$ ranks A, B, C.</li>
        <li>School A ranks $1, 2, 3$. School B ranks $2, 1, 3$. School C ranks $1, 2, 3$.</li>
      </ul>
      Reporting honestly, school A ends up with student $2$, its second choice. If everyone else stays honest, can A do better by reporting a different ranking?`,
      answer: {
        type: "choice",
        options: () => ["Yes, it can get student 1", "No, deferred acceptance is truthful for both sides", "No, student 2 is the best partner A has in any stable matching", "Only by leaving a student unmatched"],
        correct: () => 0,
        why: [null, "It's truthful for the proposing side only. Try a ranking for A that rejects student 2.", "Run the algorithm with the schools proposing and see whom A gets.", "Every student still ends up matched."],
      },
      hints: [
        "With honest rankings, A holds student 2 and rejects student 3. Student 2 never moves on, so student 1 stays at B.",
        "Suppose A ranks student 3 above student 2. Then A rejects 2, and 2 proposes to B. Follow what happens to student 1.",
      ],
      solution: () => T`Let A report $1, 3, 2$. Students $2$ and $3$ propose to A, which now holds $3$ and rejects $2$. Student $2$ proposes to B, which prefers $2$ to $1$, so student $1$ is bumped and proposes to A, which takes $1$ and drops $3$. Student $3$ is rejected by B and ends at C. The result is $1$–A, $2$–B, $3$–C, so A gets its true first choice by lying. That matching is the one the schools would get if they proposed, so the lie steers the algorithm to the receivers' best stable matching. Receivers can gain by lying, and no stable mechanism is truthful for both sides.`,
      takeaway: "Deferred acceptance is truthful for proposers only. A receiver can lie its way to its best stable partner.",
    },
  ],
};
