import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";
import { PAULI as P, mat, mmul, dagger, madd, mscale, eye, zeros, kron, outer, ket, trace, hermEig, traceNorm, ptransposeB } from "../qmath.js?v=4e31681f51bf";

const T = String.raw;
const s2 = Math.SQRT1_2;

// Channels on one qubit, as functions on 2x2 matrices.
const viaKraus = (Ks) => (M) => Ks.reduce((acc, K) => madd(acc, mmul(mmul(K, M), dagger(K))), zeros(2));
const CHANNELS = {
  depol: { name: "depolarizing", strength: "p", map: (p) => viaKraus([mscale(P.I, Math.sqrt(1 - (3 * p) / 4)), mscale(P.X, Math.sqrt(p / 4)), mscale(P.Y, Math.sqrt(p / 4)), mscale(P.Z, Math.sqrt(p / 4))]) },
  dephase: { name: "dephasing", strength: "q", map: (q) => viaKraus([mscale(P.I, Math.sqrt(1 - q)), mscale(P.Z, Math.sqrt(q))]) },
  damp: { name: "amplitude damping", strength: "γ", map: (g) => viaKraus([mat([[1, 0], [0, Math.sqrt(1 - g)]]), mat([[0, Math.sqrt(g)], [0, 0]])]) },
  transpose: { name: "part transpose", strength: "s", map: (s) => (M) => madd(mscale(M, 1 - s), mscale(M[0].map((_, j) => M.map((r) => r[j])), s)) },
};
// Choi matrix sum_ij Phi(|i><j|) ⊗ |i><j|
function choi(phi) {
  let J = zeros(4);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const E = zeros(2);
    E[i][j] = [1, 0];
    J = madd(J, kron(phi(E), E));
  }
  return J;
}
const blochOut = (phi, x, z) => {
  const rho = mscale(madd(madd(P.I, mscale(P.X, x)), mscale(P.Z, z)), 0.5);
  const out = phi(rho);
  return [trace(mmul(out, P.X))[0], trace(mmul(out, P.Z))[0]];
};
const rankOf = (M) => hermEig(M).filter((x) => Math.abs(x) > 1e-9).length;
const halfLife = (p) => { let t = 1; while ((1 - p) ** t > 0.5) t++; return t; };

export default {
  id: "channels",
  name: "Quantum channels & Choi states",
  short: "Quantum channels",
  area: "quantum",
  blurb: "Completely positive trace-preserving maps, Kraus operators and Stinespring dilations, the Choi–Jamiołkowski isomorphism and Choi's theorem, and the standard noise channels.",
  seeAlso: ["qstates", "hilbert", "qubits"],
  learn: {
    intro: T`A **quantum channel** is the most general thing that can happen to a state. It is a linear map $\Phi$ on operators, and it must send density operators to density operators. That has to hold even when $\Phi$ acts on one part of an entangled system, so $\Phi$ must be **completely positive**, meaning $\Phi\otimes\mathrm{id}$ is positive for every size of the other system, where $\mathrm{id}$ is the identity map. It must also be **trace preserving**, so that traces stay equal to $1$.

    Every such map has a **Kraus form** $\Phi(\rho) = \sum_iK_i\rho K_i^\dagger$ with $\sum_iK_i^\dagger K_i = I$. A unitary is one Kraus operator. Noise needs several, such as dephasing, which applies $Z$ with probability $q$. And every channel is a unitary on the system plus an environment, followed by forgetting the environment, which is the **Stinespring dilation**. Noise is entanglement with something you can't see.

    The **Choi–Jamiołkowski isomorphism** turns channels into states. Apply $\Phi$ to one half of the unnormalized maximally entangled state $\sum_i\ket{ii}$ and you get the **Choi matrix**
    $$J(\Phi) = \sum_{i,j}\Phi\big(\ket i\bra j\big)\otimes\ket i\bra j.$$
    **Choi's theorem** says $\Phi$ is completely positive exactly when $J(\Phi) \succeq 0$, so checking a map is one eigenvalue computation. The transpose shows why complete positivity is needed. It sends every state to a state, yet its Choi matrix is the SWAP, which exchanges the two systems and has eigenvalue $-1$.`,
    facts: [
      { name: "Kraus form", tex: T`$$\Phi(\rho) = \sum_iK_i\rho K_i^\dagger, \qquad \sum_iK_i^\dagger K_i = I$$`, when: T`Every completely positive trace-preserving map has one, with at most $d^2$ Kraus operators on a $d$-dimensional system. Kraus operators are not unique, since $K_i' = \sum_ju_{ij}K_j$ for a unitary $u$ gives the same channel.` },
      { name: "Choi matrix", tex: T`$$J(\Phi) = \sum_{i,j}\Phi\big(\ket i\bra j\big)\otimes\ket i\bra j = (\Phi\otimes\mathrm{id})\big(\ket\Omega\bra\Omega\big)$$`, when: T`Here $\ket\Omega = \sum_i\ket{ii}$, unnormalized. The map $\Phi \mapsto J(\Phi)$ is a linear bijection, so $J$ determines $\Phi$.` },
      { name: "Choi's theorem", tex: T`$$\Phi \text{ completely positive} \iff J(\Phi) \succeq 0, \qquad \Phi \text{ trace preserving} \iff \tr_{\text{out}}J(\Phi) = I$$`, when: T`Eigenvectors of $J$ reshape into Kraus operators, so the smallest number of Kraus operators is the rank of $J$.` },
      { name: "Positive is not enough", tex: T`$$T(\rho) = \rho^\top \ \text{ is positive, but } \ J(T) = \text{SWAP} \text{ has eigenvalue } -1$$`, when: T`Transposing a state gives a state, but transposing half of a Bell pair doesn't. The same fact gives the partial-transpose test for entanglement.` },
      { name: "Standard noise on a qubit", tex: T`$$\text{depolarizing } \vec r \mapsto (1 - p)\,\vec r, \qquad \text{dephasing } (r_x, r_y, r_z) \mapsto \big((1 - 2q)r_x, (1 - 2q)r_y, r_z\big)$$`, when: T`Depolarizing is $(1 - p)\rho + p\,\tfrac I2$, and dephasing applies $Z$ with probability $q$. Amplitude damping, the decay of $\ket1$ to $\ket0$, maps $\vec r \mapsto \big(\sqrt{1-\gamma}\,r_x, \sqrt{1-\gamma}\,r_y, \gamma + (1 - \gamma)r_z\big)$.` },
      { name: "Stinespring dilation", tex: T`$$\Phi(\rho) = \tr_E\big(V\rho V^\dagger\big), \qquad V^\dagger V = I$$`, when: T`$V = \sum_iK_i\otimes\ket i_E$ is an isometry into system plus environment. Every channel is a unitary on a bigger system followed by discarding part of it.` },
    ],
    sections: [
      {
        title: "Worked example, the Choi matrix of dephasing",
        body: T`Take $\Phi(\rho) = (1 - q)\rho + qZ\rho Z$. On the four matrix units it gives $\Phi(\ket0\bra0) = \ket0\bra0$, $\Phi(\ket1\bra1) = \ket1\bra1$, and $\Phi(\ket0\bra1) = (1 - 2q)\ket0\bra1$, and the same factor for $\ket1\bra0$. So
        $$\begin{aligned}J = {}&\ket{00}\bra{00} + \ket{11}\bra{11}\\ &+ (1 - 2q)\big(\ket{00}\bra{11} + \ket{11}\bra{00}\big).\end{aligned}$$
        On the span of $\ket{00}$ and $\ket{11}$ this is $\begin{pmatrix}1 & 1 - 2q\\ 1 - 2q & 1\end{pmatrix}$, with eigenvalues $2 - 2q$ and $2q$, and it is zero elsewhere.
        <ul>
          <li><b>Completely positive.</b> Both eigenvalues are nonnegative for $0 \le q \le 1$.</li>
          <li><b>Kraus rank.</b> Two nonzero eigenvalues, so two Kraus operators, $\sqrt{1 - q}\,I$ and $\sqrt q\,Z$.</li>
          <li><b>Trace preserving.</b> Tracing out the output factor leaves $\ket0\bra0 + \ket1\bra1 = I$.</li>
        </ul>`,
      },
      {
        title: "Why Choi's theorem holds",
        body: T`One direction is immediate. $J(\Phi) = (\Phi\otimes\mathrm{id})(\ket\Omega\bra\Omega)$ is $\Phi\otimes\mathrm{id}$ applied to a positive semidefinite matrix, so if $\Phi$ is completely positive, $J \succeq 0$.

        For the other direction, suppose $J \succeq 0$ and write $J = \sum_k\ket{v_k}\bra{v_k}$, for instance from its eigendecomposition. Every vector of the joint space can be written $\ket{v_k} = (K_k\otimes I)\ket\Omega$ for a unique matrix $K_k$, by reading its entries as a matrix. Then
        $$\sum_k(K_k\otimes I)\ket\Omega\bra\Omega(K_k^\dagger\otimes I) = J,$$
        which says the map $\rho \mapsto \sum_kK_k\rho K_k^\dagger$ has the same Choi matrix as $\Phi$. Since $J$ determines the map, $\Phi$ is this Kraus map, and Kraus maps are completely positive. The same reading shows the number of Kraus operators can be as small as $\operatorname{rank}J$.`,
      },
      {
        title: "Channels that break entanglement",
        body: T`Some channels are so noisy that whatever goes in, nothing quantum comes out. A channel is **entanglement breaking** if $(\Phi\otimes\mathrm{id})(\rho)$ is separable for every input $\rho$. Horodecki, Shor and Ruskai showed these are exactly the channels whose normalized Choi state is separable, and exactly the **measure-and-prepare** channels, which measure the input and prepare a state that depends only on the outcome.

        The depolarizing channel becomes entanglement breaking at $p = \tfrac23$. Below that, sending half of a Bell pair through it leaves an entangled pair, and above it the channel could be faked by measuring and re-preparing, so it can't transmit any quantum information.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Positive is not completely positive.</b> The transpose maps states to states and still isn't a physical operation.</li>
          <li><b>Trace preserving is not unital.</b> $\sum_iK_i^\dagger K_i = I$ preserves trace. $\sum_iK_iK_i^\dagger = I$ means $\Phi(I) = I$. Amplitude damping is trace preserving but not unital, since it pushes everything toward $\ket0$.</li>
          <li><b>Normalization of the Choi matrix.</b> Some books divide by $d$ so that $J$ is a density operator, the Choi state. Then trace preservation reads $\tr_{\text{out}}J = I/d$.</li>
          <li><b>Kraus operators aren't unique.</b> Two different-looking sets can give the same channel. Compare Choi matrices to check.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "How noise squashes the Bloch ball",
      caption: T`The grey circle is the $x$–$z$ slice of the Bloch sphere, and the coloured curve is its image under the channel. Depolarizing shrinks the ball uniformly, dephasing flattens it onto the $z$ axis, and amplitude damping shrinks it while pulling it toward $\ket0$ at the top. The last option mixes in some transpose. On this slice it changes nothing, and on the whole ball it only flips the $y$ axis, so it sends states to states, but the Choi matrix has a negative eigenvalue and the map is not physical.`,
      mount(el) {
        let kind = "depol", s = 0.4;
        controls(el, [
          { id: "kind", type: "select", label: "channel", options: Object.entries(CHANNELS).map(([k, c]) => [k, c.name]), value: kind },
          { id: "s", type: "range", label: "strength", min: 0, max: 1, step: 0.01, value: s, fmt: (v) => v.toFixed(2) },
        ], (v) => { kind = v.kind; s = v.s; draw(); });
        const host = div(el, "");
        const st = stats(el, [{ id: "eig", label: "Choi eigenvalues" }, { id: "cp", label: "Completely positive?" }, { id: "unital", label: "Unital?" }]);
        function draw() {
          const phi = CHANNELS[kind].map(s);
          const W = 300, c = W / 2, R = 115, pts = [];
          for (let k = 0; k <= 96; k++) { const t = (k / 96) * 2 * Math.PI; const [x, z] = blochOut(phi, Math.cos(t), Math.sin(t)); pts.push([c + R * x, c - R * z]); }
          let h = `<circle cx="${c}" cy="${c}" r="${R}" style="fill:none;stroke:var(--chart-axis)"/>`;
          h += `<line x1="${c - R}" y1="${c}" x2="${c + R}" y2="${c}" style="stroke:var(--chart-grid)"/><line x1="${c}" y1="${c - R}" x2="${c}" y2="${c + R}" style="stroke:var(--chart-grid)"/>`;
          h += `<polygon points="${pts.map((p) => p.join(",")).join(" ")}" style="fill:var(--s1);fill-opacity:0.15;stroke:var(--s1);stroke-width:2.5"/>`;
          const lab = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" style="font-size:12px;fill:var(--ink-3)">${t}</text>`;
          h += lab(c, c - R - 12, "|0⟩") + lab(c, c + R + 12, "|1⟩") + lab(c + R + 16, c, "|+⟩") + lab(c - R - 16, c, "|−⟩");
          host.innerHTML = `<svg class="pic" viewBox="-10 -10 ${W + 20} ${W + 20}" style="max-width:320px;margin:0 auto;display:block">${h}</svg>`;
          const ev = hermEig(choi(phi));
          const out = phi(P.I);
          const unital = Math.abs(out[0][0][0] - 1) < 1e-9 && Math.abs(out[1][1][0] - 1) < 1e-9 && Math.abs(out[0][1][0]) < 1e-9;
          st.update({ eig: ev.map((x) => fmt(Math.abs(x) < 5e-4 ? 0 : x, 2)).join(", "), cp: ev[0] < -1e-9 ? "no" : "yes", unital: unital ? "yes" : "no" });
        }
        draw();
      },
    },
    thumbs: [
      T`To check whether a linear map is physical, compute its Choi matrix. Positive semidefinite means completely positive, and the partial trace over the output tells you about the trace.`,
      T`To find a channel's Kraus operators, diagonalize its Choi matrix and reshape the eigenvectors, scaled by the square roots of their eigenvalues.`,
      T`On a qubit, picture a channel by what it does to the Bloch ball. Unital channels fix the centre, and others push the ball somewhere.`,
      T`Noise is entanglement with an environment. If you could hold the environment too, the evolution would be unitary.`,
    ],
    uses: [
      T`<b>Error correction.</b> Codes are designed against Kraus operators. Correcting a set of Pauli errors corrects every channel whose Kraus operators are combinations of them.`,
      T`<b>Process tomography.</b> Experiments characterize a gate by preparing half of an entangled pair, sending the other half through, and reconstructing the Choi state.`,
      T`<b>Channel capacities.</b> How much classical or quantum information a noisy channel carries, with entanglement-breaking channels carrying no quantum information.`,
      T`<b>Semidefinite programs.</b> Choi's theorem turns optimization over channels into optimization over positive semidefinite matrices, as in the diamond norm and in Watrous's SDPs.`,
    ],
    refs: [
      { title: "Quantum Computation and Quantum Information", by: "Michael Nielsen and Isaac Chuang", year: 2010, note: T`Chapter 8 introduces quantum operations through Kraus operators and the environment, with the standard noise channels.` },
      { title: "The Theory of Quantum Information", by: "John Watrous", year: 2018, url: "https://cs.uwaterloo.ca/~watrous/TQI/", note: T`Chapter 2 proves the Kraus, Stinespring and Choi representations and the equivalences between them.` },
      { title: "Quantum Information Theory", by: "Mark Wilde", year: 2017, url: "https://arxiv.org/abs/1106.1445", note: T`Chapter 4 builds channels from the noisy-evolution point of view, with many examples.` },
    ],
  },

  problems: [
    {
      id: "depol",
      title: "A noisy qubit memory",
      level: 1,
      gen: (r) => ({ p: r.pick([0.1, 0.2, 0.05]) }),
      prompt: (p) => T`A qubit memory applies the depolarizing channel $\Delta(\rho) = (1 - p)\rho + p\,\tfrac I2$ once per hour, with $p = ${p.p}$. You store $\ket0$. After one hour, what is the probability of reading $0$?`,
      answer: {
        type: "number",
        value: (p) => 1 - p.p / 2,
        traps: [{ value: (p) => 1 - p.p, say: T`With probability $p$ the state is replaced by $I/2$, which still reads $0$ half the time.` }],
      },
      hints: [T`$\bra0\Delta(\ket0\bra0)\ket0 = (1 - p)\cdot1 + p\cdot\tfrac12$.`],
      solution: (p) => T`$(1 - ${p.p}) + \tfrac{${p.p}}{2} = ${N(1 - p.p / 2)}$. In Bloch terms, depolarizing shrinks $\vec r$ by $1 - p$, and the probability of $0$ is $\tfrac12(1 + r_z)$.`,
      takeaway: T`Depolarizing with parameter $p$ shrinks the Bloch vector by a factor $1 - p$.`,
      check: (p) => ({ value: CHANNELS.depol.map((4 * p.p) / 4)(outer(ket(1, 0)))[0][0][0], tol: 1e-9 }),
      followups: [
        {
          id: "depol-halflife",
          title: "The memory's half-life",
          teaser: "How long until it's half forgotten?",
          level: 2,
          prompt: () => T`After how many hours is the probability of reading $0$ first at most $\tfrac34$?`,
          answer: { type: "number", int: true, value: (p) => halfLife(p.p) },
          hints: [T`After $t$ hours $r_z = (1 - p)^t$, and $\Pr[0] = \tfrac12(1 + r_z) \le \tfrac34$ means $r_z \le \tfrac12$.`],
          solution: (p) => T`You need $(1 - ${p.p})^t \le \tfrac12$, so $t \ge \frac{\ln 2}{-\ln(1 - ${p.p})} \approx ${N(Math.log(2) / -Math.log(1 - p.p), 3)}$, and the first whole hour is $${halfLife(p.p)}$. Information stored in one qubit fades exponentially. Error correction is what lets a memory last longer than its parts.`,
          takeaway: "Repeated depolarizing makes the Bloch vector decay exponentially.",
        },
      ],
    },

    {
      id: "ampdamp",
      title: "Relaxation to the ground state",
      level: 2,
      gen: (r) => ({ g: r.pick([0.01, 0.02, 0.005]) }),
      prompt: (p) => T`An excited qubit decays by amplitude damping, with Kraus operators $\begin{pmatrix}1 & 0\\0 & \sqrt{1 - \gamma}\end{pmatrix}$ and $\begin{pmatrix}0 & \sqrt\gamma\\0 & 0\end{pmatrix}$, applied once per microsecond with $\gamma = ${p.g}$. It starts in $\ket1$. After about how many microseconds is the probability of $\ket1$ down to $\tfrac12$?`,
      answer: {
        type: "number", approx: true,
        value: (p) => Math.log(2) / -Math.log(1 - p.g),
        traps: [{ value: (p) => 1 / (2 * p.g), say: "The decay is exponential, not linear." }],
      },
      hints: [T`Each step keeps $\ket1$ with probability $1 - \gamma$, so after $t$ steps $\Pr[1] = (1 - \gamma)^t$.`, T`Solve $(1 - \gamma)^t = \tfrac12$, using $-\ln(1 - \gamma) \approx \gamma$.`],
      solution: (p) => T`$t = \frac{\ln 2}{-\ln(1 - ${p.g})} \approx \frac{0.693}{${p.g}} \approx ${N(Math.log(2) / -Math.log(1 - p.g), 3)}$ microseconds. That is the half-life, $\ln 2$ times the lifetime $T_1 \approx 1/\gamma$.`,
      takeaway: T`Amplitude damping gives exponential decay of the excited population, with lifetime $T_1 \approx \frac1\gamma$.`,
      followups: [
        {
          id: "ampdamp-coherence",
          title: "How fast coherence fades",
          teaser: "Start in a superposition instead.",
          level: 2,
          prompt: () => T`Now start in $\ket+$. After about how many microseconds has the $x$ component of the Bloch vector halved?`,
          answer: { type: "number", approx: true, value: (p) => (2 * Math.log(2)) / -Math.log(1 - p.g), traps: [{ value: (p) => Math.log(2) / -Math.log(1 - p.g), say: T`The off-diagonal entry shrinks by $\sqrt{1 - \gamma}$ per step, not $1 - \gamma$.` }] },
          hints: [T`Amplitude damping multiplies $r_x$ by $\sqrt{1 - \gamma}$ per step.`],
          solution: (p) => T`$r_x = (1 - \gamma)^{t/2}$, which halves at $t = \frac{2\ln 2}{-\ln(1 - ${p.g})} \approx ${N((2 * Math.log(2)) / -Math.log(1 - p.g), 3)}$ microseconds, twice as long. With decay as the only noise, coherence lasts $T_2 = 2T_1$, and any extra dephasing makes $T_2$ shorter.`,
          takeaway: T`Pure amplitude damping gives $T_2 = 2T_1$.`,
        },
      ],
    },

    {
      id: "choirank",
      title: "How many Kraus operators?",
      level: 2,
      prompt: () => T`What is the smallest number of Kraus operators for the completely depolarizing channel $\Phi(\rho) = \tr(\rho)\,\tfrac I2$ on a qubit?`,
      answer: {
        type: "number", int: true,
        value: () => 4,
        traps: [
          { value: () => 1, say: T`One Kraus operator means a single linear map $K$ with $K\rho K^\dagger = I/2$ for every state $\rho$, which is impossible.` },
          { value: () => 2, say: "Compute the rank of the Choi matrix." },
        ],
      },
      hints: [T`The minimal number is the rank of the Choi matrix $J = \sum_{i,j}\Phi(\ket i\bra j)\otimes\ket i\bra j$.`, T`$\Phi(\ket i\bra j) = \tr(\ket i\bra j)\tfrac I2$, which is $\tfrac I2$ when $i = j$ and $0$ otherwise.`],
      solution: () => T`$J = \sum_i\tfrac I2\otimes\ket i\bra i = \tfrac12 I\otimes I$, which has rank $4$. One set of four Kraus operators is $\tfrac12I, \tfrac12X, \tfrac12Y, \tfrac12Z$, using $\rho + X\rho X + Y\rho Y + Z\rho Z = 2\tr(\rho)I$. Four is also the most a qubit channel can need, $d^2$.`,
      takeaway: "The minimal number of Kraus operators is the rank of the Choi matrix.",
      check: () => ({ value: rankOf(choi((M) => mscale(P.I, trace(M)[0] / 2))), tol: 1e-9 }),
      followups: [
        {
          id: "choirank-reset",
          title: "The reset channel",
          teaser: "Throw the state away and start over.",
          level: 2,
          prompt: () => T`What about the reset channel $\Phi(\rho) = \tr(\rho)\ket0\bra0$?`,
          answer: { type: "number", int: true, value: () => 2, traps: [{ value: () => 1, say: T`A single $K$ would need $K\ket1 \propto \ket0$ and $K\ket0 \propto \ket0$, and then $K^\dagger K \ne I$.` }] },
          hints: [T`$J = \ket0\bra0\otimes I$.`],
          solution: () => T`$J = \ket0\bra0\otimes(\ket0\bra0 + \ket1\bra1)$ has rank $2$, and the Kraus operators $\ket0\bra0$ and $\ket0\bra1$ do it, sending $\ket0$ and $\ket1$ to $\ket0$.`,
          takeaway: "Resetting a qubit takes two Kraus operators, one per basis state.",
          check: () => ({ value: rankOf(choi((M) => mscale(outer(ket(1, 0)), trace(M)[0]))), tol: 1e-9 }),
        },
      ],
    },

    {
      id: "transpose",
      title: "Is the transpose a channel?",
      level: 2,
      prompt: () => T`The transpose $T(\rho) = \rho^\top$ sends every density operator to a density operator, and it preserves trace. Is it a quantum channel?`,
      answer: {
        type: "choice",
        options: () => [T`No, because its Choi matrix, the SWAP, has eigenvalue $-1$`, "Yes, since it is linear, positive and trace preserving", "No, because it isn't linear", "No, because it changes the eigenvalues of ρ"],
        correct: () => 0,
        why: [null, T`Positive isn't enough. A channel must stay positive when it acts on half of an entangled state.`, T`Transposing is linear, $(a\rho + b\sigma)^\top = a\rho^\top + b\sigma^\top$.`, T`$\rho^\top$ has the same eigenvalues as $\rho$.`],
      },
      hints: [T`Compute $J(T) = \sum_{i,j}\ket j\bra i\otimes\ket i\bra j$. What does it do to $\ket{ab}$?`],
      solution: () => T`$J(T) = \sum_{i,j}\ket j\bra i\otimes\ket i\bra j$ maps $\ket{ab}$ to $\ket{ba}$, so it is the SWAP, with eigenvalue $-1$ on $\tfrac{1}{\sqrt2}(\ket{01} - \ket{10})$. By Choi's theorem the transpose is not completely positive. Physically, applying it to half of an entangled state would produce something that is not a state.`,
      takeaway: "The transpose is positive but not completely positive.",
      followups: [
        {
          id: "transpose-bell",
          title: "Transposing half a Bell pair",
          teaser: "Watch the positivity fail.",
          level: 2,
          prompt: () => T`Apply the transpose to the second qubit of $\ket{\Phi^+}\bra{\Phi^+}$, where $\ket{\Phi^+} = \tfrac{1}{\sqrt2}(\ket{00} + \ket{11})$. What is the smallest eigenvalue of the result?`,
          answer: { type: "number", value: () => -0.5, traps: [{ value: () => 0, say: "The partial transpose of an entangled state can go negative, and here it does." }] },
          hints: [T`$\ket{\Phi^+}\bra{\Phi^+} = \tfrac12\sum_{i,j}\ket{ii}\bra{jj}$, and the partial transpose turns $\ket{ii}\bra{jj}$ into $\ket{ij}\bra{ji}$.`],
          solution: () => T`The result is $\tfrac12\sum_{i,j}\ket{ij}\bra{ji} = \tfrac12\,\text{SWAP}$, with eigenvalues $\tfrac12, \tfrac12, \tfrac12, -\tfrac12$. A negative eigenvalue proves the state was entangled, which is the Peres test.`,
          takeaway: T`The partial transpose of a Bell state is half of SWAP, with eigenvalue $-\frac12$.`,
          check: () => ({ value: hermEig(ptransposeB(outer(ket(s2, 0, 0, s2)), 2, 2))[0], abs: 1e-9 }),
        },
      ],
    },

    {
      id: "breaking",
      title: "Entanglement through a noisy channel",
      level: 2,
      prompt: () => T`Alice keeps one half of $\ket{\Phi^+}$ and sends the other through the depolarizing channel $\Delta(\rho) = (1 - p)\rho + p\tr(\rho)\tfrac I2$. Below what value of $p$ is the pair that Bob receives still entangled?`,
      answer: {
        type: "number",
        value: () => 2 / 3,
        traps: [
          { value: () => 0.5, say: T`Write out the output state and apply the partial-transpose test.` },
          { value: () => 1 / 3, say: T`The output is $(1 - p)\ket{\Phi^+}\bra{\Phi^+} + p\tfrac I4$, so the weight of the Bell state is $1 - p$, not $p$.` },
        ],
      },
      hints: [
        T`The pair becomes $(1 - p)\ket{\Phi^+}\bra{\Phi^+} + p\,\tfrac I2\otimes\tfrac I2$.`,
        T`The partial transpose of $\ket{\Phi^+}\bra{\Phi^+}$ has smallest eigenvalue $-\tfrac12$, so the output's partial transpose has smallest eigenvalue $-\tfrac{1 - p}{2} + \tfrac p4$.`,
      ],
      solution: () => T`$-\tfrac{1 - p}{2} + \tfrac p4 < 0$ exactly when $p < \tfrac23$. At $p \ge \tfrac23$ the depolarizing channel is entanglement breaking. Its Choi state is separable, and by the Horodecki–Shor–Ruskai theorem it could be simulated by measuring the qubit and preparing a new state from the result, so it carries no quantum information at all.`,
      takeaway: T`Depolarizing noise breaks all entanglement once $p \ge \frac23$.`,
      check: () => {
        const out = (p) => madd(mscale(outer(ket(s2, 0, 0, s2)), 1 - p), mscale(eye(4), p / 4));
        let lo = 0, hi = 1;
        for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (hermEig(ptransposeB(out(mid), 2, 2))[0] < 0) lo = mid; else hi = mid; }
        return { value: lo, tol: 1e-6 };
      },
    },

    {
      id: "entangledtest",
      title: "Testing a channel with entanglement",
      level: 3,
      prompt: () => T`A box applies either the identity or the completely depolarizing channel $\rho \mapsto \tr(\rho)\tfrac I2$, each with probability $\tfrac12$, and you may use it once. With a single qubit as input, the best you can do is guess right with probability $\tfrac34$. If instead you send one half of a Bell pair through the box and measure both qubits together, what is the best probability of guessing right?`,
      answer: {
        type: "number",
        value: () => 7 / 8,
        traps: [
          { value: () => 0.75, say: "With an entangled input the two possible outputs are farther apart." },
          { value: () => 1, say: T`The two outputs, $\ket{\Phi^+}\bra{\Phi^+}$ and $I/4$, overlap, so they can't be told apart perfectly.` },
        ],
      },
      hints: [
        T`The two possible outputs are $\ket{\Phi^+}\bra{\Phi^+}$ and $\tfrac I2\otimes\tfrac I2 = \tfrac I4$.`,
        T`$\ket{\Phi^+}\bra{\Phi^+} - \tfrac I4$ has eigenvalue $\tfrac34$ on $\ket{\Phi^+}$ and $-\tfrac14$ on the three states orthogonal to it.`,
      ],
      solution: () => T`The trace distance is $\tfrac12\big(\tfrac34 + 3\cdot\tfrac14\big) = \tfrac34$, so the best guess is right with probability $\tfrac12 + \tfrac12\cdot\tfrac34 = \tfrac78$, against $\tfrac34$ without entanglement. In general the best one-shot test of two channels is measured by the diamond norm, which allows exactly this kind of entangled input, and Choi's theorem makes it a semidefinite program.`,
      takeaway: "Entangled inputs can tell channels apart better. That's why the diamond norm, not a plain operator norm, measures channel distance.",
      check: () => ({ value: 0.5 + traceNorm(madd(outer(ket(s2, 0, 0, s2)), mscale(eye(4), -0.25))) / 4, tol: 1e-9 }),
    },
  ],
};
