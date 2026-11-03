import { fmtTex as N, fmt } from "../format.js?v=4d2ba9affb8a";
import { chart } from "../plot.js?v=4d2ba9affb8a";
import { controls, stats } from "../widgets.js?v=4d2ba9affb8a";
import { binomLogPmf } from "../num.js?v=4d2ba9affb8a";
import { mat, madd, mscale, eye, outer, ket, traceNorm, hermEig, entropy, ptraceB, ptransposeB } from "../qmath.js?v=4d2ba9affb8a";

const T = String.raw;
const deg = (d) => (d * Math.PI) / 180;
const s2 = Math.SQRT1_2;
const h2 = (p) => (p <= 0 || p >= 1 ? 0 : -p * Math.log2(p) - (1 - p) * Math.log2(1 - p));

// best success probability for k copies of |0> vs |theta>
const helstrom = (th, k = 1) => 0.5 + 0.5 * Math.sqrt(1 - Math.cos(th) ** (2 * k));
// majority vote of k independent single-copy guesses, each right with probability q (ties count half)
function majority(q, k) {
  let s = 0;
  for (let j = 0; j <= k; j++) {
    const pj = Math.exp(binomLogPmf(k, q, j));
    s += 2 * j > k ? pj : 2 * j === k ? pj / 2 : 0;
  }
  return s;
}
const copiesFor = (th, target = 0.99) => { let k = 1; while (helstrom(th, k) < target) k++; return k; };

// partial transpose of the noisy singlet
function wernerPT(p) {
  const psi = ket(0, s2, -s2, 0);
  return ptransposeB(madd(mscale(outer(psi), p), mscale(eye(4), (1 - p) / 4)), 2, 2);
}

const C2 = [
  { c2: 0.5, tex: T`\tfrac12` },
  { c2: 0.75, tex: T`\tfrac34` },
  { c2: 0.9, tex: T`\tfrac{9}{10}` },
];

export default {
  id: "qstates",
  name: "Density operators & entanglement",
  short: "Mixed states & entanglement",
  area: "quantum",
  blurb: "Pure and mixed states, the trace rule, partial trace and the Schmidt decomposition, von Neumann entropy, the partial-transpose test, and the Helstrom bound, which is total variation for quantum states.",
  seeAlso: ["qubits", "tv", "info", "channels"],
  learn: {
    intro: T`A **density operator** describes a state you are uncertain about. If a system is in $\ket{\psi_i}$ with probability $p_i$, its density operator is
    $$\rho = \sum_i p_i\,\ket{\psi_i}\bra{\psi_i},$$
    which is positive semidefinite with trace $1$. A state is **pure** when $\rho = \ket\psi\bra\psi$ and **mixed** otherwise. Every measurement statistic depends on $\rho$ alone, since measuring $\{\ket b\}$ gives $b$ with probability $\bra b\rho\ket b$, and an observable $M$ has mean $\tr(\rho M)$. The cyclic property $\tr(AB) = \tr(BA)$ is what turns $\bra\psi M\ket\psi$ into $\tr(M\ket\psi\bra\psi)$.

    So two ensembles with the same $\rho$ can't be told apart by any measurement. Half $\ket0$ and half $\ket1$ is the same state as half $\ket+$ and half $\ket-$, namely $I/2$.

    For part of a larger system, the **partial trace** gives the density operator of the part. Half of the Bell pair $\ket{\Phi^+} = \tfrac{1}{\sqrt2}(\ket{00} + \ket{11})$ is $I/2$, a perfectly random bit, though the pair is pure. That gap between the whole and its parts is **entanglement**, and the **von Neumann entropy** $S(\rho) = -\tr\rho\log\rho$ of a part measures it.

    How well can a measurement tell $\rho$ from $\sigma$? The answer is the **trace distance** $\tfrac12\|\rho - \sigma\|_1$, half the sum of the absolute eigenvalues of $\rho - \sigma$. It plays the role that total variation plays for distributions, and it equals TV when both matrices are diagonal in one basis. For $\ket0$ and $\ket+$ it's $\sqrt{1 - \frac12} \approx 0.71$, so one copy can be identified correctly with probability about $0.85$.`,
    facts: [
      { name: "Density operators", tex: T`$$\rho = \sum_ip_i\ket{\psi_i}\bra{\psi_i}, \qquad \rho \succeq 0, \qquad \tr\rho = 1$$`, when: T`Pure exactly when $\tr\rho^2 = 1$. The maximally mixed state $I/d$ has purity $\tr\rho^2 = 1/d$, and a qubit's purity is $\tfrac12(1 + |\vec r|^2)$ for Bloch vector $\vec r$.` },
      { name: "The trace rule", tex: T`$$\Pr[b] = \bra b\rho\ket b, \qquad \E[M] = \tr(\rho M), \qquad \tr\big(U\rho U^\dagger M\big) = \tr\big(\rho\,U^\dagger MU\big)$$`, when: T`By the cyclic property of trace, rotating the state by $U$ is the same as rotating the measurement by $U^\dagger$.` },
      { name: "Partial trace", tex: T`$$\rho_A = \tr_B\rho_{AB}, \qquad (\rho_A)_{aa'} = \sum_b(\rho_{AB})_{ab,\,a'b}$$`, when: T`The state of $A$ alone, which predicts every measurement on $A$. Nothing done to $B$ changes it, which is why entanglement can't carry messages.` },
      { name: "Schmidt decomposition", tex: T`$$\ket{\psi_{AB}} = \sum_i\sqrt{\lambda_i}\,\ket{a_i}\ket{b_i}$$`, when: T`Every pure state of two systems has this form, from the singular value decomposition of its matrix of amplitudes. Both $\rho_A$ and $\rho_B$ have eigenvalues $\lambda_i$, and the state is entangled exactly when two or more are nonzero.` },
      { name: "Von Neumann entropy", tex: T`$$S(\rho) = -\tr\rho\log_2\rho = H(\lambda_1, \dots, \lambda_d)$$`, when: T`The Shannon entropy of the eigenvalues, $0$ for pure states and $\log_2 d$ for $I/d$. For a pure state of $AB$, $S(\rho_A) = S(\rho_B)$ is the entanglement entropy, and $S(A|B) = S(AB) - S(B)$ can be negative.` },
      { name: "Trace distance and Helstrom", tex: T`$$\max_{\text{measurements}}\Pr[\text{guess right}] = \tfrac12 + \tfrac14\big\|\rho - \sigma\big\|_1$$`, when: T`For equal priors. For pure states $\tfrac12\|\rho - \sigma\|_1 = \sqrt{1 - |\braket{\psi|\phi}|^2}$, and the best measurement projects onto the positive eigenspace of $\rho - \sigma$.` },
    ],
    sections: [
      {
        title: "Worked example, two ensembles that look the same",
        body: T`Alice flips a coin and sends $\ket0$ or $\ket1$. Bob flips a coin and sends $\ket+$ or $\ket-$.
        $$\rho_{\text{Alice}} = \tfrac12\ket0\bra0 + \tfrac12\ket1\bra1 = \tfrac12 I,$$
        $$\rho_{\text{Bob}} = \tfrac14\begin{pmatrix}1 & 1\\1 & 1\end{pmatrix} + \tfrac14\begin{pmatrix}1 & -1\\-1 & 1\end{pmatrix} = \tfrac12 I.$$
        Both are $I/2$, so no measurement on one qubit can tell whether it came from Alice or Bob, and the best guess is right with probability $\tfrac12$. A coin flip between $\ket0$ and $\ket+$ is different. Its density operator is $\begin{pmatrix}3/4 & 1/4\\ 1/4 & 1/4\end{pmatrix}$, with purity $\tr\rho^2 = \tfrac34$.`,
      },
      {
        title: "Why the trace distance is the best advantage",
        body: T`A two-outcome measurement is a pair of operators $M$ and $I - M$ with $0 \preceq M \preceq I$, and you guess $\rho$ on the outcome $M$. With equal priors the success probability is
        $$\begin{aligned}&\tfrac12\tr(\rho M) + \tfrac12\tr\big(\sigma(I - M)\big)\\ &\quad= \tfrac12 + \tfrac12\tr\big((\rho - \sigma)M\big).\end{aligned}$$
        Write $\rho - \sigma = \sum_i\lambda_i\ket{e_i}\bra{e_i}$. Then $\tr((\rho - \sigma)M) = \sum_i\lambda_i\bra{e_i}M\ket{e_i}$ with each $\bra{e_i}M\ket{e_i}$ in $[0, 1]$, so the best $M$ projects onto the eigenvectors with $\lambda_i > 0$, giving $\sum_{\lambda_i > 0}\lambda_i$. Since $\sum_i\lambda_i = \tr(\rho - \sigma) = 0$, the positive eigenvalues add up to half of $\sum_i|\lambda_i| = \|\rho - \sigma\|_1$. It is the same argument as for total variation, with eigenvalues in place of $P(x) - Q(x)$.`,
      },
      {
        title: "Entanglement and the partial trace",
        body: T`For a pure state $\ket\psi = \sum_{a,b}\alpha_{ab}\ket a\ket b$, put the amplitudes in a matrix $A$. Then $\rho_A = AA^\dagger$, and the singular values of $A$ are the Schmidt coefficients $\sqrt{\lambda_i}$.
        <ul>
          <li>A product state has $A = uv^\top$, rank one, so $\rho_A$ is pure and $S(\rho_A) = 0$.</li>
          <li>The Bell state has $A = I/\sqrt2$, so $\rho_A = I/2$ and $S(\rho_A) = 1$, the most two qubits allow.</li>
          <li>$\cos\theta\ket{00} + \sin\theta\ket{11}$ has $\rho_A = \operatorname{diag}(\cos^2\theta, \sin^2\theta)$ and entanglement entropy $h(\cos^2\theta)$.</li>
        </ul>
        Whatever Bob does to his half, a unitary $U$ or a measurement he forgets, $\rho_A$ stays the same, since $\tr_B\big((I\otimes U)\rho(I\otimes U)^\dagger\big) = \tr_B\rho$ by the cyclic property on $B$. That is no-signalling. And for a Bell pair, $S(AB) = 0$ while $S(B) = 1$, so the conditional entropy $S(A|B) = -1$, something no classical joint distribution allows.`,
      },
      {
        title: "Testing entanglement with the partial transpose",
        body: T`A mixed state is **separable** if it is a mixture of product states, $\sum_ip_i\,\rho_i\otimes\sigma_i$, and **entangled** otherwise. Transposing the second system of a separable state gives $\sum_ip_i\,\rho_i\otimes\sigma_i^\top$, still a valid state, because $\sigma_i^\top$ is a valid state. So a negative eigenvalue in the partial transpose $\rho^{T_B}$ proves entanglement. For two qubits, and for a qubit with a qutrit, a three-level system, the converse holds too (Peres and Horodecki).

        For $\ket{\Phi^+}\bra{\Phi^+}$, the partial transpose is $\tfrac12\,\text{SWAP}$, where SWAP exchanges the two qubits, with eigenvalues $\tfrac12, \tfrac12, \tfrac12, -\tfrac12$. Mixing in white noise, $p\ket{\Phi^+}\bra{\Phi^+} + (1 - p)\tfrac I4$, gives smallest eigenvalue $-\tfrac p2 + \tfrac{1 - p}4$, so the state stays entangled exactly when $p > \tfrac13$.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>A mixture is not a superposition.</b> Half $\ket0$ and half $\ket1$ is $I/2$, while $\ket+$ is pure. In the Hadamard basis the first is a fair coin and the second is certain.</li>
          <li><b>Different ensembles, same state.</b> Only $\rho$ matters, so ensembles that average to the same matrix can't be distinguished.</li>
          <li><b>Trace distance uses eigenvalues.</b> $\|\rho - \sigma\|_1$ sums the absolute eigenvalues of $\rho - \sigma$, which is the sum of absolute entries only when both are diagonal in one basis.</li>
          <li><b>Entangled is not the same as correlated.</b> $\tfrac12\big(\ket{00}\bra{00} + \ket{11}\bra{11}\big)$ is perfectly correlated and separable. Only the partial transpose, or a Bell violation, tells.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Telling two states apart with many copies",
      caption: T`You get $k$ copies of either $\ket0$ or $\ket\theta = \cos\theta\ket0 + \sin\theta\ket1$. The best joint measurement on all $k$ copies succeeds with probability $\tfrac12 + \tfrac12\sqrt{1 - \cos^{2k}\theta}$, because overlaps multiply across copies. Measuring each copy on its own with the best single-copy measurement and taking a majority vote does nearly as well. Close states, small $\theta$, need about $1/\theta^2$ copies either way, which is the quantum version of the $1/\eps^2$ rule for coins.`,
      mount(el) {
        let th = 20;
        controls(el, [{ id: "th", type: "range", label: "angle θ", min: 2, max: 90, step: 1, value: th, fmt: (v) => `${v}°` }], (v) => { th = v.th; draw(); });
        const c = chart(el, { height: 260, x: { min: 1, max: 40 }, y: { min: 0.5, max: 1 }, series: [] });
        const st = stats(el, [{ id: "ov", label: "Overlap |⟨0|θ⟩|" }, { id: "one", label: "One copy, best" }, { id: "k99", label: "Copies for 99%" }]);
        function draw() {
          const t = deg(th), ks = Array.from({ length: 40 }, (_, i) => i + 1), q = helstrom(t);
          c.update({
            x: { min: 1, max: 40, label: "copies k", name: "k", int: true },
            y: { min: 0.5, max: 1.005, label: "success probability", fmt: (v) => fmt(v) },
            series: [
              { label: "best joint measurement", color: "var(--s1)", width: 2.5, data: ks.map((k) => [k, helstrom(t, k)]) },
              { label: "each copy, then majority", color: "var(--s2)", dash: "5 4", data: ks.map((k) => [k, majority(q, k)]) },
            ],
            marks: [{ type: "hline", y: 0.99, label: "99%", color: "var(--ink-3)", width: 1 }],
          });
          st.update({ ov: fmt(Math.cos(t), 3), one: fmt(q, 3), k99: String(copiesFor(t)) });
        }
        draw();
      },
    },
    thumbs: [
      T`When a question only involves part of a system, trace out the rest first. Everything about that part is in its reduced density operator.`,
      T`To compare two states, look at the eigenvalues of their difference. Half their absolute sum is the best distinguishing advantage.`,
      T`For pure states of two systems, entanglement is one number per Schmidt coefficient, and the entropy of either half summarizes it.`,
      T`To prove a two-qubit state entangled, transpose one half and look for a negative eigenvalue.`,
    ],
    uses: [
      T`<b>Quantum cryptography.</b> Security proofs bound an eavesdropper's state in trace distance, which composes the way TV does.`,
      T`<b>Entanglement theory.</b> Entanglement entropy counts how many Bell pairs a pure state is worth, and partial transposes witness entanglement in mixed states.`,
      T`<b>Property testing and learning.</b> Telling states apart, testing purity with the swap test, and learning states from copies all reduce to trace distance and overlaps.`,
      T`<b>Many-body physics.</b> Area laws say ground states of local Hamiltonians have entanglement entropy proportional to boundary size, which is why tensor-network simulations work.`,
    ],
    refs: [
      { title: "Quantum Computation and Quantum Information", by: "Michael Nielsen and Isaac Chuang", year: 2010, note: T`Section 2.4 introduces density operators and the partial trace, chapter 9 covers trace distance and fidelity, and chapter 11 covers entropy.` },
      { title: "The Theory of Quantum Information", by: "John Watrous", year: 2018, url: "https://cs.uwaterloo.ca/~watrous/TQI/", note: T`Chapter 3 covers distinguishing states and the trace norm, and chapter 6 covers bipartite entanglement.` },
      { title: "Quantum Information Theory", by: "Mark Wilde", year: 2017, url: "https://arxiv.org/abs/1106.1445", note: T`Chapters 4 and 9 treat density operators and distance measures with information theory in mind.` },
    ],
  },

  problems: [
    {
      id: "helstrom",
      title: "Guessing between two states",
      level: 1,
      gen: (r) => ({ th: r.pick([30, 45, 60]) }),
      prompt: (p) => T`A qubit is $\ket0$ or $\ket\phi = \cos${p.th}°\,\ket0 + \sin${p.th}°\,\ket1$${p.th === 45 ? T` (which is $\ket+$)` : ""}, each with probability $\tfrac12$. What is the best possible probability of guessing which, using any measurement?`,
      answer: {
        type: "number",
        value: (p) => helstrom(deg(p.th)),
        traps: [{ value: (p) => 0.5 + 0.5 * Math.sin(deg(p.th)) ** 2, say: T`That's measuring in the standard basis and guessing $\ket\phi$ on outcome $1$. A basis tilted between the two states does better.` }],
      },
      hints: [
        T`The best success probability is $\tfrac12 + \tfrac12D$, where $D$ is the trace distance.`,
        (p) => T`For pure states $D = \sqrt{1 - |\braket{\psi|\phi}|^2}$, and here $\braket{0|\phi} = \cos${p.th}°$.`,
      ],
      solution: (p) => T`$D = \sqrt{1 - \cos^2${p.th}°} = \sin${p.th}°$, so the best is $\tfrac12(1 + \sin${p.th}°) = ${N(helstrom(deg(p.th)), 3)}$. The optimal basis sits symmetrically between the two states, with each state $${45 - p.th / 2}°$ from its own basis vector, so each is identified with probability $\cos^2 ${45 - p.th / 2}°$.${p.th === 45 ? T` That is the same $\cos^2 22.5°$ as in the CHSH game.` : ""}`,
      takeaway: T`Two pure states at overlap $c$ can be told apart with probability $\frac12 + \frac12\sqrt{1 - c^2}$.`,
      check: (p) => {
        const t = deg(p.th);
        let best = 0;
        for (let i = 0; i < 18000; i++) { const f = (i / 18000) * Math.PI; best = Math.max(best, 0.5 * Math.cos(f) ** 2 + 0.5 * Math.sin(t - f) ** 2); }
        return { value: best, tol: 1e-6 };
      },
      followups: [
        {
          id: "helstrom-copies",
          title: "More copies",
          teaser: "How many copies make it reliable?",
          level: 2,
          prompt: () => T`Now you get $k$ copies of the unknown state. What is the smallest $k$ for which the best measurement succeeds with probability at least $99\%$?`,
          answer: { type: "number", int: true, value: (p) => copiesFor(deg(p.th)) },
          hints: [(p) => T`Overlaps multiply, $\braket{0^{\otimes k}|\phi^{\otimes k}} = \cos^k${p.th}°$.`, (p) => T`You need $\sqrt{1 - \cos^{2k}${p.th}°} \ge 0.98$, so $\cos^{2k}${p.th}° \le 0.0396$, where $\cos^2${p.th}° = ${N(Math.cos(deg(p.th)) ** 2, 3)}$.`],
          solution: (p) => T`$(${N(Math.cos(deg(p.th)) ** 2, 3)})^k \le 0.0396$ first holds at $k = ${copiesFor(deg(p.th))}$. The trace distance of $k$ copies is $\sqrt{1 - c^{2k}}$, which approaches $1$ exponentially fast, the quantum analogue of Hellinger affinity shrinking for coins.`,
          takeaway: T`With $k$ copies, the overlap $c$ becomes $c^k$, so error falls exponentially in $k$.`,
        },
      ],
    },

    {
      id: "samerho",
      title: "Two ways to send a random bit",
      level: 1,
      prompt: () => T`Alice sends a qubit that is $\ket0$ or $\ket1$, each with probability $\tfrac12$. Bob sends one that is $\ket+$ or $\ket-$, each with probability $\tfrac12$. You receive one qubit, from Alice or from Bob with equal probability. What is the best probability of guessing who sent it?`,
      answer: { type: "number", value: () => 0.5, traps: [{ value: () => 0.75, say: "Compute each sender's density operator. If they're equal, no measurement can separate them." }] },
      hints: [T`Each sender's qubit has density operator $\tfrac12\ket0\bra0 + \tfrac12\ket1\bra1$ or $\tfrac12\ket+\bra+ + \tfrac12\ket-\bra-$.`],
      solution: () => T`Both density operators are $I/2$, so the trace distance is $0$ and the best guess is right with probability $\tfrac12$. From the outside, a random bit sent in either basis looks exactly the same. That's why, in BB84, Eve can't learn which basis Alice used until the bases are announced.`,
      takeaway: "Only the density operator matters. Different ensembles with the same ρ are indistinguishable.",
      check: () => {
        const plus = [[s2, 0], [s2, 0]], minus = [[s2, 0], [-s2, 0]];
        const A = mscale(madd(outer(ket(1, 0)), outer(ket(0, 1))), 0.5), B = mscale(madd(outer(plus), outer(minus)), 0.5);
        return { value: 0.5 + traceNorm(madd(A, mscale(B, -1))) / 4, tol: 1e-9 };
      },
      followups: [
        {
          id: "samerho-pair",
          title: "A pair that can be told apart",
          teaser: "Mix the bases differently.",
          level: 2,
          prompt: () => T`Now Alice sends $\ket0$ or $\ket+$, and Bob sends $\ket1$ or $\ket-$, each with probability $\tfrac12$. What is the best probability of guessing the sender now?`,
          answer: { type: "number", value: () => 0.5 + s2 / 2, traps: [{ value: () => 0.75, say: "That's measuring in one of the two bases. The eigenvalues of the difference give the best measurement." }] },
          hints: [T`$\rho_A = \begin{pmatrix}3/4 & 1/4\\1/4 & 1/4\end{pmatrix}$ and $\rho_B = \begin{pmatrix}1/4 & -1/4\\-1/4 & 3/4\end{pmatrix}$.`, T`$\rho_A - \rho_B = \tfrac12\begin{pmatrix}1 & 1\\1 & -1\end{pmatrix}$, which has eigenvalues $\pm\tfrac{1}{\sqrt2}$.`],
          solution: () => T`$\|\rho_A - \rho_B\|_1 = \sqrt2$, so the best success probability is $\tfrac12 + \tfrac{\sqrt2}{4} \approx ${N(0.5 + s2 / 2, 3)}$. The difference is $\tfrac{1}{\sqrt2}H$, so the optimal measurement is the eigenbasis of the Hadamard gate, tilted $22.5°$ from the standard basis.`,
          takeaway: T`The best measurement is the eigenbasis of $\rho - \sigma$.`,
          check: () => {
            const plus = [[s2, 0], [s2, 0]], minus = [[s2, 0], [-s2, 0]];
            const A = mscale(madd(outer(ket(1, 0)), outer(plus)), 0.5), B = mscale(madd(outer(ket(0, 1)), outer(minus)), 0.5);
            return { value: 0.5 + traceNorm(madd(A, mscale(B, -1))) / 4, tol: 1e-9 };
          },
        },
      ],
    },

    {
      id: "entropy",
      title: "How entangled is it?",
      level: 2,
      gen: (r) => r.pick(C2),
      prompt: (p) => T`Two qubits are in the pure state $\cos\theta\ket{00} + \sin\theta\ket{11}$ with $\cos^2\theta = ${p.tex}$. What is the von Neumann entropy of the first qubit on its own, in bits?`,
      answer: {
        type: "number",
        value: (p) => h2(p.c2),
        traps: [{ value: () => 0, say: "That's the entropy of the pair, which is pure. Its parts are mixed." }],
      },
      hints: [
        T`Trace out the second qubit. $\rho_A = \cos^2\theta\,\ket0\bra0 + \sin^2\theta\,\ket1\bra1$.`,
        T`The entropy is the binary entropy of the eigenvalues, $h(\cos^2\theta)$.`,
      ],
      solution: (p) => T`$\rho_A = \operatorname{diag}(${p.tex}, 1 - ${p.tex})$, so $S(\rho_A) = h(${p.tex}) = ${N(h2(p.c2), 3)}$ bits. For a pure state of two systems, $S(\rho_A) = S(\rho_B)$ is the entanglement entropy. It is $0$ for product states and $1$ bit for a Bell pair, and $n$ copies of this state can be converted into about $${N(h2(p.c2), 3)}\,n$ Bell pairs and back.`,
      takeaway: "Entanglement entropy is the entropy of either half of a pure state.",
      check: (p) => {
        const c = Math.sqrt(p.c2), s = Math.sqrt(1 - p.c2);
        return { value: entropy(ptraceB(outer(ket(c, 0, 0, s)), 2, 2)), tol: 1e-6 };
      },
      followups: [
        {
          id: "entropy-conditional",
          title: "Less than nothing",
          teaser: "Conditional entropy, quantum style.",
          level: 2,
          prompt: () => T`The quantum conditional entropy is $S(A|B) = S(AB) - S(B)$. What is it for this state?`,
          answer: { type: "number", value: (p) => -h2(p.c2), traps: [{ value: (p) => h2(p.c2), say: T`$S(AB)$ is $0$ here, since the pair is pure.` }, { value: () => 0, say: "Classically conditional entropy can't go below zero. Quantumly it can." }] },
          hints: [T`$S(AB) = 0$ because the two-qubit state is pure, and $S(B) = S(A)$.`],
          solution: (p) => T`$S(A|B) = 0 - ${N(h2(p.c2), 3)} = -${N(h2(p.c2), 3)}$. Classically $H(A|B) \ge 0$ always, because knowing more never leaves you more uncertain about the whole. A negative value is a signature of entanglement, and Horodecki, Oppenheim and Winter showed it counts how much quantum communication the entanglement saves.`,
          takeaway: T`$S(A|B) < 0$ is possible, and it signals entanglement.`,
        },
      ],
    },

    {
      id: "nosignal",
      title: "Signalling through a Bell pair?",
      level: 2,
      prompt: () => T`Alice and Bob share $\tfrac{1}{\sqrt2}(\ket{00} + \ket{11})$. Bob wants to send Alice one bit. To send $0$ he does nothing, and to send $1$ he measures his qubit in the Hadamard basis. Then Alice measures her qubit in the standard basis. How does Bob's choice change the probability that Alice sees $0$?`,
      answer: {
        type: "choice",
        options: () => ["It doesn't. Alice sees a fair coin either way", T`If Bob measures, Alice sees $0$ with probability $\tfrac34$`, "If Bob measures, Alice's outcome is certain", T`If Bob measures, Alice always sees $1$`],
        correct: () => 0,
        why: [null, T`After Bob's measurement Alice holds $\ket+$ or $\ket-$, each with probability $\tfrac12$. Average them.`, T`Alice's state would be certain only if Bob measured in the standard basis and told her his result.`, "Nothing Bob does on his side changes the statistics of Alice's side."],
      },
      hints: [T`Compute Alice's density operator in both cases. Note $\tfrac{1}{\sqrt2}(\ket{00} + \ket{11}) = \tfrac{1}{\sqrt2}(\ket{++} + \ket{--})$.`],
      solution: () => T`If Bob does nothing, Alice's qubit is $\tr_B\ket{\Phi^+}\bra{\Phi^+} = I/2$. If he measures in the Hadamard basis, Alice's qubit collapses to $\ket+$ or $\ket-$ with probability $\tfrac12$ each, which is again $I/2$. Either way she sees a fair coin. In general $\tr_B\big((I\otimes U)\rho(I\otimes U)^\dagger\big) = \tr_B\rho$ by the cyclic property on $B$, so no local action changes the other side's state.`,
      takeaway: T`Local operations on $B$ never change $\rho_A$. That's no-signalling.`,
      followups: [
        {
          id: "nosignal-corr",
          title: "Correlations without messages",
          teaser: "What Bob's result tells about Alice.",
          level: 2,
          prompt: () => T`Bob measured in the Hadamard basis and got $\ket+$. If Alice now measures in the Hadamard basis, what is the probability she gets $\ket+$?`,
          answer: { type: "number", value: () => 1, traps: [{ value: () => 0.5, say: "Alice alone sees a fair coin, but conditioned on Bob's result the outcome is fixed." }] },
          hints: [T`$\ket{\Phi^+} = \tfrac{1}{\sqrt2}(\ket{++} + \ket{--})$.`],
          solution: () => T`Probability $1$, since $\ket{\Phi^+} = \tfrac{1}{\sqrt2}(\ket{++} + \ket{--})$ and Bob's $+$ leaves Alice with $\ket+$. The correlation is perfect, but Alice can't see it without hearing Bob's result, and that message travels no faster than light.`,
          takeaway: "Entanglement gives perfect correlations that only show up when the results are compared.",
        },
      ],
    },

    {
      id: "swap",
      title: "Testing whether two states are equal",
      level: 2,
      prompt: () => T`The swap test takes two states $\rho$ and $\sigma$ and accepts with probability $\tfrac12 + \tfrac12\tr(\rho\sigma)$, which is $\tfrac12 + \tfrac12|\braket{\psi|\phi}|^2$ for pure states. You get fresh copies of two unknown pure states that are either identical or have $|\braket{\psi|\phi}|^2 \le 0.6$. You run the test $k$ times and answer "identical" only if every run accepts. What is the smallest $k$ that guarantees error at most $1\%$?`,
      answer: { type: "number", int: true, value: () => 21, traps: [{ value: () => 20, say: T`$0.8^{20} \approx 0.0115$, just above $1\%$.` }] },
      hints: [
        T`Identical states always pass, so the only possible error is accepting two different states.`,
        T`Different states pass each run with probability at most $\tfrac12 + \tfrac12\cdot0.6 = 0.8$, so you need $0.8^k \le 0.01$.`,
      ],
      solution: () => T`$k \ge \frac{\ln 100}{\ln 1.25} = \frac{4.61}{0.223} \approx 20.6$, so $k = 21$. The swap test works because $\tr\big(\text{SWAP}\,(\rho\otimes\sigma)\big) = \tr(\rho\sigma)$, a cousin of the cyclic trace rule. It compares two states without learning anything else about either one.`,
      takeaway: "The swap test estimates overlaps, with one-sided error.",
      check: () => { let k = 1; while (0.8 ** k > 0.01) k++; return { value: k, tol: 1e-9 }; },
      followups: [
        {
          id: "swap-purity",
          title: "A test for purity",
          teaser: "Feed it two copies of one state.",
          level: 2,
          prompt: () => T`You run the swap test on two independent copies of the maximally mixed qubit $I/2$. What is the probability that it accepts?`,
          answer: { type: "number", value: () => 0.75, traps: [{ value: () => 1, say: T`Identical density operators don't mean identical pure states. $\tr(\rho^2) = \tfrac12$ here.` }] },
          hints: [T`With $\sigma = \rho$, the acceptance probability is $\tfrac12 + \tfrac12\tr(\rho^2)$.`],
          solution: () => T`$\tfrac12 + \tfrac12\tr\big((I/2)^2\big) = \tfrac12 + \tfrac14 = \tfrac34$. So the swap test measures purity $\tr\rho^2$. Applied to one half of a pure two-qubit state, an acceptance rate below $1$ certifies entanglement.`,
          takeaway: T`On two copies of $\rho$, the swap test accepts with probability $\frac12 + \frac12\tr\rho^2$.`,
        },
      ],
    },

    {
      id: "werner",
      title: "When is a noisy singlet entangled?",
      level: 3,
      prompt: () => T`A noisy singlet is $\rho_p = p\ket{\Psi^-}\bra{\Psi^-} + (1 - p)\tfrac I4$, with $\ket{\Psi^-} = \tfrac{1}{\sqrt2}(\ket{01} - \ket{10})$. For two qubits, a state is entangled exactly when its partial transpose has a negative eigenvalue. Above what value of $p$ is $\rho_p$ entangled?`,
      answer: {
        type: "number",
        value: () => 1 / 3,
        traps: [
          { value: () => 0.5, say: "That's where the singlet's weight passes the noise's, but the test is about the partial transpose." },
          { value: () => s2, say: "That's the threshold for violating CHSH. Entanglement starts earlier." },
        ],
      },
      hints: [
        T`The partial transpose of $\ket{\Psi^-}\bra{\Psi^-}$ has eigenvalues $\tfrac12, \tfrac12, \tfrac12, -\tfrac12$.`,
        T`So the partial transpose of $\rho_p$ has smallest eigenvalue $-\tfrac p2 + \tfrac{1 - p}{4}$.`,
      ],
      solution: () => T`$-\tfrac p2 + \tfrac{1 - p}{4} < 0$ exactly when $p > \tfrac13$. Between $p = \tfrac13$ and $p = \tfrac{1}{\sqrt2}$ the state is entangled but violates no CHSH inequality, and Werner showed that some such states even have local hidden-variable models for all projective measurements. Entanglement and nonlocality are different resources.`,
      takeaway: T`Werner states are entangled for $p > \frac13$ but violate CHSH only for $p > \frac1{\sqrt2}$.`,
      check: () => {
        let lo = 0, hi = 1;
        for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (hermEig(wernerPT(mid))[0] < 0) hi = mid; else lo = mid; }
        return { value: hi, tol: 1e-6 };
      },
    },

    {
      id: "qrac",
      title: "Two bits in one qubit",
      level: 3,
      prompt: () => T`You want to store two bits $b_1b_2$ in one qubit, so that measuring in the standard basis gives $b_1$ and measuring in the Hadamard basis gives $b_2$, each correct with probability at least $p$, whatever the stored bits are. You choose which of the two measurements to make after the qubit is prepared. What is the largest achievable $p$?`,
      answer: {
        type: "number",
        value: () => 0.5 + s2 / 2,
        traps: [
          { value: () => 0.75, say: "That's the best a single classical bit can do. A qubit has more room." },
          { value: () => 1, say: "A state that is certain in the standard basis is a fair coin in the Hadamard basis." },
        ],
      },
      hints: [
        T`On the Bloch sphere, the standard basis reads the $z$ component and the Hadamard basis the $x$ component. The right answer comes out with probability $\tfrac12(1 + |r_z|)$ or $\tfrac12(1 + |r_x|)$ when the sign is set correctly.`,
        T`You want $|r_z|$ and $|r_x|$ both large, with $r_x^2 + r_z^2 \le 1$. Use the four corners of a square in the $x$–$z$ plane.`,
      ],
      solution: () => T`The best is $|r_x| = |r_z| = \tfrac{1}{\sqrt2}$, giving $p = \tfrac12\big(1 + \tfrac{1}{\sqrt2}\big) = \cos^2\tfrac\pi8 \approx ${N(0.5 + s2 / 2, 3)}$. With real states, store $00, 01, 10, 11$ as the states at angles $22.5°, -22.5°, 67.5°, 112.5°$. One classical bit can't beat $\tfrac34$, so the qubit wins. But it doesn't scale. Nayak showed that storing $n$ bits in $m$ qubits this way needs $m \ge (1 - h(p))\,n$, so qubits don't beat bits for storage.`,
      takeaway: T`A qubit can encode two bits so that either one is recovered with probability $\cos^2\frac\pi8$, but not both.`,
      check: () => {
        let best = 0;
        for (let i = 0; i <= 9000; i++) { const a = (i / 9000) * (Math.PI / 2); best = Math.max(best, Math.min(0.5 * (1 + Math.cos(a)), 0.5 * (1 + Math.sin(a)))); }
        return { value: best, tol: 1e-6 };
      },
    },
  ],
};
