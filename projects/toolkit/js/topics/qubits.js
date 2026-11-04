import { fmtTex as N, fmt } from "../format.js?v=b7d6d1450694";
import { rng as makeRng } from "../num.js?v=b7d6d1450694";
import { controls, stats, div } from "../widgets.js?v=b7d6d1450694";
import { H as HAD, PAULI as P, mat, abs2, hermEig, outer, madd, ket, basisState, gate1, controlled, probBit } from "../qmath.js?v=b7d6d1450694";

const T = String.raw;
const deg = (d) => (d * Math.PI) / 180;
const s2 = Math.SQRT1_2;
const pct = (f) => `${Math.round(f * 100)}\\%`;

// amplitude of the real basis state at angle a, for a state with real amplitudes v
const along = (a, v) => Math.cos(a) * v[0] + Math.sin(a) * v[1];

// smallest k with (1 - e)^k <= 0.001
const sampleSize = (e) => { let k = 1; while ((1 - e) ** k > 0.001) k++; return k; };

// win probability of the CHSH strategy with real measurement angles, computed from the Bell state
function chshWin(alpha, beta) {
  let win = 0;
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) {
    let agree = 0;
    for (const a of [0, 1]) {
      const va = [Math.cos(alpha[x] + a * Math.PI / 2), Math.sin(alpha[x] + a * Math.PI / 2)];
      const vb = [Math.cos(beta[y] + a * Math.PI / 2), Math.sin(beta[y] + a * Math.PI / 2)];
      // <va vb | Phi+> = (va0 vb0 + va1 vb1)/sqrt2
      agree += ((va[0] * vb[0] + va[1] * vb[1]) ** 2) / 2;
    }
    win += (x & y ? 1 - agree : agree) / 4;
  }
  return win;
}

export default {
  id: "qubits",
  name: "Qubits, measurement & no-cloning",
  short: "Qubits & measurement",
  area: "quantum",
  blurb: "The postulates of quantum mechanics, the Born rule and general measurements, measuring part of an entangled state, no-cloning, deferred measurement, and what they buy, from teleportation and BB84 to quantum money and the CHSH game.",
  seeAlso: ["hilbert", "qstates", "qalgorithms"],
  learn: {
    intro: T`Quantum mechanics rests on four postulates. A **state** is a unit vector $\ket\psi$ in a Hilbert space, up to a global phase. A closed system **evolves** by a unitary, $\ket\psi \mapsto U\ket\psi$. Systems **combine** by the tensor product, so $n$ qubits live in $\C^{2^n}$. And a **measurement** with outcomes $i$ is a set of projectors $P_i$ summing to $I$, where a projector is a Hermitian $P$ with $P^2 = P$, like $\ket0\bra0$. Outcome $i$ has probability $\bra\psi P_i\ket\psi$ and leaves the state $P_i\ket\psi$, renormalized. For a basis this is the **Born rule**, $\Pr[i] = |\braket{b_i|\psi}|^2$.

    Measurement is the strange postulate. It is random, it changes the state, and it only ever returns classical outcomes. A state that is certain in the standard basis is a fair coin in the Hadamard basis $\ket\pm = \tfrac{1}{\sqrt2}(\ket0 \pm \ket1)$, and measuring it there destroys the original value. With linearity, this gives the **no-cloning theorem**, which says no process copies an unknown state.

    These limitations are the source of quantum cryptography. Bennett and Brassard's BB84 key distribution and Wiesner's quantum money are secure because an eavesdropper or counterfeiter can't look without disturbing. Entanglement adds correlations that no classical system can produce, measured by the CHSH game of Clauser, Horne, Shimony and Holt. And two bookkeeping rules make circuits easy to reason about. Measuring part of a state works like conditioning a joint distribution, and by the **deferred measurement principle**, every measurement can be moved to the end of the circuit.`,
    facts: [
      { name: "The postulates", tex: T`$$\braket{\psi|\psi} = 1, \qquad \ket\psi \mapsto U\ket\psi, \qquad \mathcal H_{AB} = \mathcal H_A\otimes\mathcal H_B$$`, when: "States are unit vectors up to global phase, closed systems evolve by unitaries, and systems combine by tensor product. Measurement is the fourth postulate." },
      { name: "Projective measurement", tex: T`$$\Pr[i] = \bra\psi P_i\ket\psi, \qquad \ket\psi \mapsto \frac{P_i\ket\psi}{\sqrt{\Pr[i]}}, \qquad \textstyle\sum_iP_i = I$$`, when: T`For a basis, $P_i = \ket{b_i}\bra{b_i}$. Measuring a Hermitian $A = \sum_\lambda\lambda P_\lambda$ returns an eigenvalue, with mean $\bra\psi A\ket\psi$.` },
      { name: "POVMs", tex: T`$$E_i \succeq 0, \qquad \textstyle\sum_iE_i = I, \qquad \Pr[i] = \bra\psi E_i\ket\psi$$`, when: "A positive operator-valued measure, or POVM, is the most general measurement when only the outcome matters. Every POVM is a projective measurement on the system together with an extra qubit or two (Naimark)." },
      { name: "Measuring part of a state", tex: T`$$\Pr[\text{first} = a] = \sum_b|\alpha_{ab}|^2, \qquad \ket\psi \mapsto \frac{\sum_b\alpha_{ab}\ket{ab}}{\sqrt{\Pr[\text{first} = a]}}$$`, when: "Keep the terms that agree with the outcome and renormalize, exactly like conditioning a joint distribution." },
      { name: "No-cloning", tex: T`$$\text{no } U \text{ has } U\big(\ket\psi\otimes\ket0\big) = \ket\psi\otimes\ket\psi \text{ for every } \ket\psi$$`, when: T`Unitaries preserve inner products, so two clonable states have $\braket{\psi|\phi} = \braket{\psi|\phi}^2$, which forces them to be equal or orthogonal.` },
      { name: "Deferred measurement", tex: T`$$\text{measure, then classically control } U \ =\ \text{quantum-controlled } U, \text{ then measure}$$`, when: "So every measurement can be moved to the end of a circuit. A qubit that is never used again can be treated as if it had been measured." },
    ],
    sections: [
      {
        title: "Worked example, one state in two bases",
        body: T`Take $\ket\psi = \tfrac{\sqrt3}{2}\ket0 + \tfrac12\ket1$.
        <ul>
          <li><b>Standard basis.</b> $\Pr[0] = \tfrac34$ and $\Pr[1] = \tfrac14$.</li>
          <li><b>Hadamard basis.</b> $\braket{+|\psi} = \tfrac{1}{\sqrt2}\big(\tfrac{\sqrt3}{2} + \tfrac12\big)$, so $\Pr[+] = \tfrac{(\sqrt3 + 1)^2}{8} = \tfrac{2 + \sqrt3}{4} \approx 0.933$.</li>
          <li><b>As angles.</b> A real state is $\cos\theta\ket0 + \sin\theta\ket1$, here with $\theta = 30°$. Measuring in a basis rotated by $\varphi$ gives its first vector with probability $\cos^2(\theta - \varphi)$, and the Hadamard basis is $\varphi = 45°$, so $\Pr[+] = \cos^2 15° \approx 0.933$.</li>
        </ul>
        After the Hadamard measurement the state is $\ket+$ or $\ket-$, and $\theta$ is gone. Measuring again in the standard basis now gives a fair coin, whatever $\theta$ was.`,
      },
      {
        title: "The no-cloning theorem",
        body: T`Suppose a unitary $U$ copies two states, $U(\ket\psi\ket0) = \ket\psi\ket\psi$ and $U(\ket\phi\ket0) = \ket\phi\ket\phi$. Take the inner product of the two equations. On the left, $U$ preserves inner products, so you get $\braket{\psi|\phi}\braket{0|0} = \braket{\psi|\phi}$. On the right you get $\braket{\psi|\phi}^2$. So $\braket{\psi|\phi}$ is $0$ or $1$, and a copier can only copy states from a fixed orthonormal set, which is copying classical information. Measurements and extra workspace don't help, because any physical process is a unitary on a larger system.

        This makes **Wiesner's quantum money** work. A banknote carries qubits, each one of $\ket0, \ket1, \ket+, \ket-$ at random, and only the bank knows which. A counterfeiter who measures a qubit in the wrong basis randomizes it, and the bank's check catches the damage with probability $\tfrac12$ per wrong guess. The same reasoning secures **BB84**, where an eavesdropper's measurements show up as errors.`,
      },
      {
        title: "Teleportation and deferred measurement",
        body: T`Alice holds $\ket\psi$ and half of a Bell pair $\tfrac{1}{\sqrt2}(\ket{00} + \ket{11})$, and Bob holds the other half. A CNOT flips its second qubit when its first is $1$, and the Hadamard gate $H$ maps $\ket0$ to $\ket+$ and $\ket1$ to $\ket-$. Alice applies a CNOT from $\ket\psi$ to her half and then $H$ to the $\ket\psi$ qubit. The three qubits are now
        $$\tfrac12\sum_{m_1, m_2 \in \{0,1\}}\ket{m_1m_2}\otimes X^{m_2}Z^{m_1}\ket\psi.$$
        Alice measures, gets $m_1m_2$ uniformly at random, and sends those two bits to Bob, who applies $X^{m_2}$ and then $Z^{m_1}$ to recover $\ket\psi$. Until the bits arrive, Bob holds each of the four states $X^{m_2}Z^{m_1}\ket\psi$ with probability $\tfrac14$, which averages to $I/2$, so nothing travels faster than light.

        The **deferred measurement principle** says the classically controlled corrections can be replaced by a CNOT from Alice's second qubit and a controlled-$Z$ from her first, with Alice's measurement moved to the end or dropped. Then every branch holds $\ket\psi$, and Alice's qubits are left in $\ket{++}$, unentangled from Bob. The principle holds because measuring a control qubit in the standard basis commutes with gates it controls.`,
      },
      {
        title: "The CHSH game",
        body: T`A referee sends independent uniform bits $x$ to Alice and $y$ to Bob. Without communicating, they answer bits $a$ and $b$, and win when $a \oplus b = x\wedge y$. So they should agree unless both questions are $1$.

        <b>Classically.</b> Shared randomness is a mixture of deterministic strategies, so the best deterministic one is optimal. It fixes four bits $a_0, a_1, b_0, b_1$, and the conditions $a_x \oplus b_y = xy$ can't all hold, since their left sides add to $0$ mod $2$ and their right sides add to $1$. So classical strategies win at most $\tfrac34$ of the time.

        <b>With entanglement.</b> Share $\tfrac{1}{\sqrt2}(\ket{00} + \ket{11})$. If Alice measures in the real basis at angle $\alpha$ and Bob at angle $\beta$, their outcomes agree with probability $\cos^2(\alpha - \beta)$. With $\alpha \in \{0°, 45°\}$ and $\beta \in \{22.5°, -22.5°\}$, every question pair wins with probability $\cos^2 22.5° \approx 0.854$, and Tsirelson showed no quantum strategy does better.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Amplitudes are not probabilities.</b> Square their absolute values. Amplitudes can cancel, probabilities can't.</li>
          <li><b>Global phase is invisible, relative phase is not.</b> $-\ket\psi$ is the same state as $\ket\psi$, but $\ket+$ and $\ket-$ are orthogonal.</li>
          <li><b>Entanglement doesn't send messages.</b> Measuring one half of a Bell pair changes what the other side's results correlate with, but the other side alone still sees a fair coin.</li>
          <li><b>Measuring changes the state.</b> Measuring twice in the same basis repeats the answer, and measuring in another basis in between scrambles it.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Measuring a qubit in a rotated basis",
      caption: T`With real amplitudes a qubit is a point on the unit circle, $\ket\theta = \cos\theta\ket0 + \sin\theta\ket1$. Measuring in the basis rotated by $\varphi$ gives the first basis vector with probability $\cos^2(\theta - \varphi)$, the squared length of the state's shadow on it. Orthogonal states, $90°$ apart here, can be told apart perfectly, while a state $45°$ from the basis gives a fair coin. Measure $100$ copies to see the counts fluctuate around the prediction.`,
      mount(el) {
        const r = makeRng();
        let th = 30, ph = 45, shots = null;
        controls(el, [
          { id: "th", type: "range", label: "state θ", min: 0, max: 180, step: 1, value: th, fmt: (v) => `${v}°` },
          { id: "ph", type: "range", label: "basis φ", min: 0, max: 180, step: 1, value: ph, fmt: (v) => `${v}°` },
          { id: "go", type: "button", label: "Measure 100 copies", primary: true, onClick: () => { const p = Math.cos(deg(th - ph)) ** 2; let k = 0; for (let i = 0; i < 100; i++) if (r() < p) k++; shots = k; draw(); } },
        ], (v) => { th = v.th; ph = v.ph; shots = null; draw(); });
        const host = div(el, "");
        const st = stats(el, [{ id: "p", label: "Pr[first basis vector]" }, { id: "q", label: "Pr[second]" }, { id: "shots", label: "Out of 100 copies" }]);
        function draw() {
          const W = 300, c = W / 2, R = 115;
          const pt = (a, len = 1) => [c + R * len * Math.cos(deg(a)), c - R * len * Math.sin(deg(a))];
          const seg = (a, b, style) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" style="${style}"/>`;
          const txt = (p, t, col) => `<text x="${p[0]}" y="${p[1]}" text-anchor="middle" dominant-baseline="middle" style="font-size:12px;fill:${col}">${t}</text>`;
          let h = `<circle cx="${c}" cy="${c}" r="${R}" style="fill:none;stroke:var(--chart-axis)"/>`;
          h += seg(pt(180), pt(0), "stroke:var(--chart-grid)") + seg(pt(270), pt(90), "stroke:var(--chart-grid)");
          h += txt(pt(0, 1.13), "|0⟩", "var(--ink-3)") + txt(pt(90, 1.1), "|1⟩", "var(--ink-3)");
          const p = Math.cos(deg(th - ph)) ** 2;
          // the basis, its two lines, and the state's shadow on each
          h += seg(pt(ph + 180), pt(ph), "stroke:var(--s3);stroke-dasharray:5 4") + seg(pt(ph + 270), pt(ph + 90), "stroke:var(--s2);stroke-dasharray:5 4");
          const c1 = Math.cos(deg(th - ph)), c2 = Math.sin(deg(th - ph));
          h += seg([c, c], pt(ph, c1), "stroke:var(--s3);stroke-width:6;stroke-linecap:round;opacity:0.7");
          h += seg([c, c], pt(ph + 90, c2), "stroke:var(--s2);stroke-width:6;stroke-linecap:round;opacity:0.7");
          h += seg(pt(th), pt(ph, c1), "stroke:var(--ink-3);stroke-dasharray:2 3") + seg(pt(th), pt(ph + 90, c2), "stroke:var(--ink-3);stroke-dasharray:2 3");
          h += seg([c, c], pt(th), "stroke:var(--s1);stroke-width:3;stroke-linecap:round");
          h += `<circle cx="${pt(th)[0]}" cy="${pt(th)[1]}" r="6" style="fill:var(--s1);stroke:var(--card);stroke-width:2"/>`;
          host.innerHTML = `<svg class="pic" viewBox="0 0 ${W} ${W}" style="max-width:320px;margin:0 auto;display:block">${h}</svg>`;
          st.update({ p: fmt(p, 3), q: fmt(1 - p, 3), shots: shots == null ? "–" : `${shots} and ${100 - shots}` });
        }
        draw();
      },
    },
    thumbs: [
      T`To get a probability, take the inner product of the state with the outcome and square its absolute value. Everything else is bookkeeping.`,
      T`A state that is certain in one basis is a fair coin in any basis unbiased to it. That trade-off powers BB84 and quantum money.`,
      T`For entangled states, measure one part and condition on the result, then renormalize, exactly as with a joint distribution.`,
      T`Entanglement gives correlations beyond classical (CHSH) but never a message on its own. Look for the classical bits that have to travel.`,
    ],
    uses: [
      T`<b>Quantum key distribution.</b> BB84 sends random qubits in random bases, and an eavesdropper's measurements leave errors that Alice and Bob detect by comparing a sample.`,
      T`<b>Quantum money and copy protection.</b> Wiesner's scheme, and the no-cloning arguments behind unclonable cryptography.`,
      T`<b>Nonlocal games.</b> CHSH certifies randomness and tests untrusted devices, and the theorem $\cls{MIP}^* = \cls{RE}$ says that interactive proofs with entangled provers can verify that a program halts.`,
      T`<b>Teleportation and superdense coding.</b> A Bell pair plus two classical bits moves a qubit, and a Bell pair plus one qubit carries two classical bits.`,
    ],
    refs: [
      { title: "Quantum Computation and Quantum Information", by: "Michael Nielsen and Isaac Chuang", year: 2010, note: T`Chapters 1 and 2 cover the postulates, measurement and teleportation, and section 12.1 proves no-cloning.` },
      { title: "Quantum Computing, Lecture Notes", by: "Ronald de Wolf", year: 2023, url: "https://arxiv.org/abs/1907.09415", note: T`Short chapters on measurement, teleportation, the CHSH game and quantum key distribution.` },
      { title: "Introduction to Quantum Information Science, Lecture Notes", by: "Scott Aaronson", year: 2018, url: "https://www.scottaaronson.com/qclec.pdf", note: T`Informal and clear lecture notes, with quantum money, BB84 and Bell inequalities each given a lecture.` },
    ],
  },

  problems: [
    {
      id: "filters",
      title: "Turning a state by looking at it",
      level: 1,
      gen: (r) => ({ k: r.pick([2, 3, 6]) }),
      prompt: (p) => T`A qubit starts in $\ket0$. Write $\ket\theta = \cos\theta\ket0 + \sin\theta\ket1$. You measure it $${p.k}$ times, the $j$-th time in the basis $\{\ket{\theta_j}, \ket{\theta_j + 90°}\}$ with $\theta_j = j\cdot${90 / p.k}°$, and you continue only when the outcome is $\ket{\theta_j}$. The last measurement asks whether the qubit is $\ket1$. What is the probability that it gets all the way to $\ket1$?`,
      answer: {
        type: "number",
        value: (p) => Math.cos(deg(90 / p.k)) ** (2 * p.k),
        traps: [{ value: () => 0, say: T`Measuring $\ket0$ directly for $\ket1$ never succeeds, but each intermediate measurement moves the state.` }],
      },
      hints: [
        (p) => T`Each successful measurement leaves the state $\ket{\theta_j}$, so the next one compares two states $${90 / p.k}°$ apart.`,
        (p) => T`Each step succeeds with probability $\cos^2 ${90 / p.k}°$.`,
      ],
      solution: (p) => T`Every step succeeds with probability $\cos^2 ${90 / p.k}°$ and leaves the state rotated by $${90 / p.k}°$, so the chance of reaching $\ket1$ is $\big(\cos^2 ${90 / p.k}°\big)^{${p.k}} = ${N(Math.cos(deg(90 / p.k)) ** (2 * p.k), 3)}$. Without the intermediate measurements it is $0$. Polarizing filters do the same to photons, and a third filter at $45°$ between crossed polarizers lets a quarter of the light through.`,
      takeaway: "Measurements in nearby bases drag the state along with them.",
      check: (p, r) => {
        let ok = 0;
        const n = 200000;
        for (let i = 0; i < n; i++) {
          let alive = true;
          for (let j = 1; j <= p.k && alive; j++) alive = r() < Math.cos(deg(90 / p.k)) ** 2;
          if (alive) ok++;
        }
        return { value: ok / n, tol: 0.03 };
      },
      followups: [
        {
          id: "filters-zeno",
          title: "Many small steps",
          teaser: "Take the steps to the limit.",
          level: 2,
          prompt: () => T`Now use $90$ measurements, $1°$ apart. What is the probability of reaching $\ket1$?`,
          answer: { type: "number", approx: true, value: () => Math.cos(deg(1)) ** 180 },
          hints: [T`For a small angle $\theta$ in radians, $\cos^2\theta \approx 1 - \theta^2$, and $1° \approx 0.01745$ rad.`, T`$(1 - x)^{90} \approx e^{-90x}$.`],
          solution: () => T`Each step fails with probability about $(0.01745)^2 \approx 3.05\times10^{-4}$, so all $90$ succeed with probability about $e^{-90\cdot 3.05\times10^{-4}} = e^{-0.0274} \approx ${N(Math.cos(deg(1)) ** 180, 3)}$. With $k$ steps the failure probability is about $\frac{\pi^2}{4k}$, which vanishes as $k$ grows. Watching a state closely enough drags it anywhere you like, or freezes it in place if the bases don't move, which is the quantum Zeno effect.`,
          takeaway: T`With $k$ small steps the failure probability is about $\frac{\pi^2}{4k}$. This is the quantum Zeno effect.`,
        },
      ],
    },

    {
      id: "partial",
      title: "Measuring half of a state",
      level: 1,
      prompt: () => T`Two qubits are in the state $\tfrac{1}{\sqrt3}\big(\ket{00} + \ket{01} + \ket{11}\big)$. You measure the first qubit and see $0$. Then you measure the second. What is the probability that it is $1$?`,
      answer: {
        type: "number",
        value: () => 0.5,
        traps: [
          { value: () => 1 / 3, say: T`That's the probability of $\ket{01}$ before anything was measured. Condition on the first outcome.` },
          { value: () => 2 / 3, say: "That's the probability that the second qubit is 1 if you never look at the first." },
        ],
      },
      hints: [T`Keep the terms whose first qubit is $0$, then renormalize.`],
      solution: () => T`The terms with first qubit $0$ are $\ket{00} + \ket{01}$, so after the measurement the state is $\tfrac{1}{\sqrt2}\big(\ket{00} + \ket{01}\big) = \ket0\otimes\ket+$, and the second qubit is $1$ with probability $\tfrac12$. This is conditioning, $\Pr[\text{second} = 1 \mid \text{first} = 0] = \frac{1/3}{2/3}$, done on amplitudes and squared at the end.`,
      takeaway: "Measuring part of a state conditions the rest, exactly like a joint distribution.",
      followups: [
        {
          id: "partial-entangled",
          title: "Is it entangled?",
          teaser: "Product or not?",
          level: 2,
          prompt: () => T`Is the state $\tfrac{1}{\sqrt3}\big(\ket{00} + \ket{01} + \ket{11}\big)$ entangled?`,
          answer: {
            type: "choice",
            options: () => [T`Yes, because $\alpha_{00}\alpha_{11} \ne \alpha_{01}\alpha_{10}$`, "No, because measuring the first qubit leaves a product state", "No, because all its amplitudes are positive", "Yes, because it has three terms"],
            correct: () => 0,
            why: [null, "After measuring one qubit of two, what's left is always a single qubit. Entanglement is a property of the state before measurement.", T`Signs don't decide it. $\ket{++}$ has four positive amplitudes and is a product state.`, T`The number of terms depends on the basis. $\ket{++}$ has four terms in the standard basis.`],
          },
          hints: [T`A product state $(a_0\ket0 + a_1\ket1)\otimes(b_0\ket0 + b_1\ket1)$ has $\alpha_{xy} = a_xb_y$.`],
          solution: () => T`For a product state $\alpha_{xy} = a_xb_y$, so $\alpha_{00}\alpha_{11} = a_0b_0a_1b_1 = \alpha_{01}\alpha_{10}$. In other words, the matrix of amplitudes $\begin{pmatrix}\alpha_{00} & \alpha_{01}\\ \alpha_{10} & \alpha_{11}\end{pmatrix}$ has determinant $0$, rank one. Here it is $\begin{pmatrix}1 & 1\\ 0 & 1\end{pmatrix}/\sqrt3$, with determinant $\tfrac13 \ne 0$, so the state is entangled.`,
          takeaway: "A two-qubit pure state is a product exactly when its 2×2 amplitude matrix has rank one.",
        },
      ],
    },

    {
      id: "teleport",
      title: "Teleportation before the phone call",
      level: 2,
      gen: (r) => ({ a2: r.pick([0.9, 0.8, 0.64, 0.75]) }),
      prompt: (p) => T`Alice wants to send Bob $\ket\psi = \sqrt{${p.a2}}\,\ket0 + \sqrt{${N(1 - p.a2)}}\,\ket1$ by teleportation. They share a Bell pair, Alice has done her measurement, and her two classical bits are still on their way to Bob. If Bob measures his qubit in the standard basis right now, what is the probability of $0$?`,
      answer: {
        type: "number",
        value: () => 0.5,
        traps: [
          { value: (p) => p.a2, say: "That's what he'd see after applying the corrections Alice's bits tell him. Without them he holds one of four states, each equally likely." },
          { value: (p) => 1 - p.a2, say: "That's one of the four branches. Average over all of them." },
        ],
      },
      hints: [
        T`Each of Alice's four outcomes $m_1m_2$ has probability $\tfrac14$, and leaves Bob with $X^{m_2}Z^{m_1}\ket\psi$.`,
        T`$Z$ doesn't change the probability of $0$, and $X$ swaps the probabilities of $0$ and $1$.`,
      ],
      solution: (p) => T`Two of Alice's outcomes leave Bob with $\ket\psi$ or $Z\ket\psi$, which give $0$ with probability $${p.a2}$, and two leave $X\ket\psi$ or $XZ\ket\psi$, which give $0$ with probability $${N(1 - p.a2)}$. On average that's $\tfrac12$. Bob's qubit is in the maximally mixed state $I/2$ until the bits arrive, whatever $\ket\psi$ is, so teleportation can't send anything faster than light.`,
      takeaway: "Before the classical bits arrive, Bob holds I/2. Teleportation needs the bits.",
      check: (p) => {
        const a = Math.sqrt(p.a2), b = Math.sqrt(1 - p.a2);
        let st = [[a * s2, 0], [0, 0], [0, 0], [a * s2, 0], [b * s2, 0], [0, 0], [0, 0], [b * s2, 0]]; // psi ⊗ Phi+
        st = controlled(st, P.X, 0, 1, 3);
        st = gate1(st, HAD, 0, 3);
        return { value: probBit(st, 2, 3, 0), tol: 1e-9 };
      },
    },

    {
      id: "bb84",
      title: "An eavesdropper in BB84",
      level: 2,
      gen: (r) => ({ f: r.pick([1, 0.5, 0.2]) }),
      prompt: (p) => T`In BB84, Alice sends each bit as $\ket0$ or $\ket1$, or as $\ket+$ or $\ket-$, choosing the basis at random. Bob measures each qubit in a random basis, and afterwards they keep only the rounds where their bases matched. Eve intercepts ${p.f === 1 ? "every qubit" : T`a random $${pct(p.f)}$ of the qubits`}, measures each one she intercepts in a random basis, and sends Bob the state she saw. In the rounds Alice and Bob keep, what fraction of Bob's bits disagree with Alice's?`,
      answer: {
        type: "number",
        value: (p) => p.f / 4,
        traps: [{ value: (p) => p.f / 2, say: "Half the time Eve picks Alice's basis and causes no error at all." }],
      },
      hints: [
        T`Condition on whether Eve's basis matches Alice's. If it does, she learns the bit and resends exactly the right state.`,
        T`If it doesn't, she sends a state that is a fair coin in Alice's basis, and in the kept rounds Bob measures in Alice's basis.`,
      ],
      solution: (p) => T`An intercepted qubit causes an error with probability $\tfrac12\cdot0 + \tfrac12\cdot\tfrac12 = \tfrac14$, so the error rate is ${p.f === 1 ? T`$\tfrac14$` : T`$${p.f}\cdot\tfrac14 = ${N(p.f / 4)}$`}. Eve can't learn anything without leaving errors, because she can't copy the qubit and measure the copy later. Alice and Bob compare a random sample of their key, and an error rate well above the channel's usual noise means someone is listening.`,
      takeaway: "Intercept-and-resend causes a 25% error rate on the qubits it touches.",
      check: (p, r) => {
        let kept = 0, err = 0;
        for (let i = 0; i < 300000; i++) {
          const a = r() < 0.5 ? 1 : 0, x = r() < 0.5 ? 1 : 0, b = r() < 0.5 ? 1 : 0;
          if (a !== b) continue;
          kept++;
          let basis = a, bit = x;
          if (r() < p.f) {
            const e = r() < 0.5 ? 1 : 0;
            bit = e === basis ? bit : r() < 0.5 ? 1 : 0; // Eve's reading
            basis = e; // she resends in her basis
          }
          const got = basis === b ? bit : r() < 0.5 ? 1 : 0;
          if (got !== x) err++;
        }
        return { value: err / kept, tol: 0.05 };
      },
      followups: [
        {
          id: "bb84-sample",
          title: "How much to compare",
          teaser: "Catch her with near certainty.",
          level: 2,
          prompt: () => T`How many of the kept bits must Alice and Bob compare to see at least one error with probability at least $99.9\%$, if Eve is there?`,
          answer: { type: "number", int: true, slack: 1, value: (p) => sampleSize(p.f / 4) },
          hints: [(p) => T`Each compared bit shows an error with probability $${N(p.f / 4)}$, independently. You need $(1 - ${N(p.f / 4)})^k \le 10^{-3}$.`, (p) => T`Take logs, $k \ge \ln 1000/\ln\frac{1}{1 - ${N(p.f / 4)}}$, with $\ln 1000 \approx 6.91$.`],
          solution: (p) => T`$k \ge \frac{6.91}{${N(-Math.log(1 - p.f / 4), 3)}} \approx ${N(Math.log(1000) / -Math.log(1 - p.f / 4), 3)}$, so $k = ${sampleSize(p.f / 4)}$. The compared bits are public, so they're discarded afterwards. A careful protocol also handles an Eve who intercepts only a few qubits, by bounding what she can learn from the observed error rate and shortening the key with privacy amplification.`,
          takeaway: "A few dozen sacrificed bits expose a full intercept-and-resend attack.",
        },
      ],
    },

    {
      id: "money",
      title: "Counterfeiting quantum money",
      level: 2,
      gen: (r) => ({ n: r.pick([10, 20, 40]) }),
      prompt: (p) => T`A Wiesner banknote carries $n = ${p.n}$ qubits, each independently one of $\ket0$, $\ket1$, $\ket+$, $\ket-$, and only the bank knows which. A counterfeiter measures each qubit in a random basis, standard or Hadamard, and prepares a new note with the states they saw. The bank checks a note by measuring each qubit in its true basis. What is the probability that the counterfeit passes?`,
      answer: {
        type: "number", approx: true,
        value: (p) => 0.75 ** p.n,
        traps: [{ value: (p) => 0.5 ** p.n, say: "A wrong basis guess doesn't always fail. The state it produces passes half the time." }],
      },
      hints: [
        T`Look at one qubit. The counterfeiter picks the right basis with probability $\tfrac12$.`,
        T`The right basis reproduces the state exactly. The wrong one gives a state that passes the bank's measurement with probability $\tfrac12$.`,
      ],
      solution: (p) => T`Each qubit passes with probability $\tfrac12\cdot1 + \tfrac12\cdot\tfrac12 = \tfrac34$, so the note passes with probability $(3/4)^{${p.n}} \approx ${N(0.75 ** p.n, 3)}$. No-cloning turns this from one attack into a theorem. Molina, Vidick and Watrous showed that no strategy at all makes two notes that both pass with probability above $(3/4)^n$.`,
      takeaway: "Each qubit a counterfeiter can't read for sure multiplies their success by 3/4.",
      check: (p, r) => {
        let pass = 0;
        const m = 400000;
        for (let i = 0; i < m; i++) {
          const right = r() < 0.5;
          if (right || r() < 0.5) pass++;
        }
        return { value: (pass / m) ** p.n, tol: 0.15 };
      },
      followups: [
        {
          id: "money-two",
          title: "Two notes from one",
          teaser: "Try to keep the original too.",
          level: 2,
          prompt: () => T`The counterfeiter now makes two notes, both with the states they saw. For a single qubit position, what is the probability that both notes pass the bank's check there?`,
          answer: { type: "number", value: () => 5 / 8, traps: [{ value: () => 9 / 16, say: "The two notes aren't independent. They pass or fail together when the basis guess was right." }] },
          hints: [T`With the right basis both copies are correct. With the wrong one, each copy passes independently with probability $\tfrac12$.`],
          solution: () => T`$\tfrac12\cdot1 + \tfrac12\cdot\tfrac14 = \tfrac58$ per qubit. That is below the $\tfrac34$ per qubit that Molina, Vidick and Watrous showed is the best possible for making two passing notes, which needs a cleverer entangling attack. Either way the chance decays exponentially in $n$.`,
          takeaway: T`Measure-and-copy makes two passing notes with probability $(5/8)^n$, and nothing beats $(3/4)^n$.`,
        },
      ],
    },

    {
      id: "chsh",
      title: "The CHSH game, played classically",
      level: 3,
      prompt: () => T`In the CHSH game a referee sends independent uniform bits $x$ to Alice and $y$ to Bob. Without communicating, they answer bits $a$ and $b$, and win when $a \oplus b = x\wedge y$. They may agree on a strategy and share random bits beforehand. What is the highest winning probability of any classical strategy?`,
      answer: {
        type: "number",
        value: () => 0.75,
        traps: [
          { value: () => 1, say: "Write down all four winning conditions and add them mod 2." },
          { value: () => 0.5, say: T`Always answering 0 already wins whenever $x \wedge y = 0$.` },
        ],
      },
      hints: [
        T`Shared randomness is a mixture of deterministic strategies, so the best deterministic strategy is as good as any.`,
        T`A deterministic strategy is four bits $a_0, a_1, b_0, b_1$. Add the four winning conditions $a_x \oplus b_y = xy$ mod $2$.`,
      ],
      solution: () => T`Each of $a_0, a_1, b_0, b_1$ appears in two of the four conditions, so the left sides add to $0$ mod $2$, while the right sides add to $0 + 0 + 0 + 1 = 1$. So at most three conditions hold, and the winning probability is at most $\tfrac34$. Always answering $0$ achieves it, losing only when $x = y = 1$.`,
      takeaway: "Classical strategies win CHSH at most 3/4 of the time, by a parity argument.",
      check: () => {
        let best = 0;
        for (let s = 0; s < 16; s++) {
          const a = [s & 1, (s >> 1) & 1], b = [(s >> 2) & 1, (s >> 3) & 1];
          let w = 0;
          for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) if ((a[x] ^ b[y]) === (x & y)) w++;
          best = Math.max(best, w / 4);
        }
        return { value: best, tol: 1e-9 };
      },
      followups: [
        {
          id: "chsh-quantum",
          title: "With a Bell pair",
          teaser: "Beat three quarters.",
          level: 2,
          prompt: () => T`Now Alice and Bob share $\tfrac{1}{\sqrt2}(\ket{00} + \ket{11})$. When Alice measures in the real basis at angle $\alpha$ and Bob at angle $\beta$, their outcomes agree with probability $\cos^2(\alpha - \beta)$. Alice uses $\alpha = 0°$ for $x = 0$ and $45°$ for $x = 1$, and Bob uses $\beta = 22.5°$ for $y = 0$ and $-22.5°$ for $y = 1$. What is their winning probability?`,
          answer: { type: "number", value: () => Math.cos(deg(22.5)) ** 2, traps: [{ value: () => 0.75, say: "Check each question pair. When $x = y = 1$ they want to disagree." }] },
          hints: [T`For $(x, y) = (0,0), (0,1), (1,0)$ the angles differ by $22.5°$ and they want to agree. For $(1,1)$ they differ by $67.5°$ and they want to disagree.`, T`Disagreeing at $67.5°$ has probability $1 - \cos^2 67.5° = \cos^2 22.5°$.`],
          solution: () => T`Every question pair wins with probability $\cos^2 22.5° = \frac{2 + \sqrt2}{4} \approx ${N(Math.cos(deg(22.5)) ** 2, 3)}$, above the classical $\tfrac34$. Tsirelson proved this is the best any quantum strategy can do. Experiments that close the loopholes, first in 2015, see exactly this violation.`,
          takeaway: T`Entanglement wins CHSH with probability $\cos^2\frac\pi8 \approx 0.854$, and no quantum strategy does better.`,
          check: () => ({ value: chshWin([0, deg(45)], [deg(22.5), deg(-22.5)]), tol: 1e-9 }),
        },
      ],
    },

    {
      id: "unambiguous",
      title: "Never wrong, sometimes silent",
      level: 3,
      prompt: () => T`A qubit is $\ket0$ or $\ket+$, each with probability $\tfrac12$. You may use any measurement, including a POVM, and you must never name the wrong state, but you may answer "don't know". What is the highest possible probability of a definite answer?`,
      answer: {
        type: "number",
        value: () => 1 - s2,
        traps: [
          { value: () => 0.25, say: "That's measuring in the standard basis, or in the Hadamard basis. A three-outcome POVM does better." },
          { value: () => 0.5 + s2 / 2, say: "That's the best chance of being right when you must always guess. Here a wrong answer is forbidden." },
        ],
      },
      hints: [
        T`An outcome that lets you say $\ket+$ must never happen on $\ket0$, so its POVM element is a multiple of $\ket1\bra1$. Likewise the outcome for $\ket0$ is a multiple of $\ket-\bra-$.`,
        T`Take $E_+ = c\ket1\bra1$, $E_0 = c\ket-\bra-$ and $E_? = I - E_+ - E_0$. The largest $c$ keeps $E_?$ positive semidefinite, and the top eigenvalue of $\ket1\bra1 + \ket-\bra-$ is $1 + |\braket{1|-}|$.`,
      ],
      solution: () => T`The success probability is $\tfrac12c\,|\braket{1|+}|^2 + \tfrac12c\,|\braket{-|0}|^2 = \tfrac c2$. $E_?$ is positive semidefinite exactly when $c \le \frac{1}{1 + 1/\sqrt2} = 2 - \sqrt2$, so the best is $1 - \tfrac{1}{\sqrt2} \approx 0.293$. In general it is $1 - |\braket{\psi|\phi}|$ for two equally likely states (Ivanovic, Dieks and Peres). It beats the $\tfrac14$ of measuring in either basis, but it is far below the $0.854$ you get when wrong answers are allowed.`,
      takeaway: "Unambiguous discrimination succeeds with probability 1 − |⟨ψ|φ⟩|, and needs a POVM.",
      check: () => {
        const minus = [[s2, 0], [-s2, 0]];
        const M = madd(outer(ket(0, 1)), outer(minus));
        const top = hermEig(M)[1];
        return { value: 1 / top / 2, tol: 1e-9 };
      },
    },

    {
      id: "deferred",
      title: "Teleportation without measuring",
      level: 3,
      prompt: () => T`Run teleportation fully coherently. Alice applies a CNOT from her qubit $1$ (holding $\ket\psi$) to her qubit $2$ (her half of the Bell pair) and $H$ to qubit $1$, as usual. Then, instead of measuring, Bob's corrections become quantum gates, a CNOT from Alice's qubit $2$ to Bob's qubit and then a controlled-$Z$ from Alice's qubit $1$ to Bob's qubit. Bob ends up with $\ket\psi$. Afterwards Alice measures both her qubits in the Hadamard basis. What is the probability that both come out $\ket+$?`,
      answer: {
        type: "number",
        value: () => 1,
        traps: [
          { value: () => 0.25, say: "That's the standard-basis distribution, uniform as in ordinary teleportation. In the Hadamard basis it looks different." },
          { value: () => 0.5, say: T`Write out the state before the corrections, $\tfrac12\sum\ket{m_1m_2}X^{m_2}Z^{m_1}\ket\psi$, and apply them branch by branch.` },
        ],
      },
      hints: [
        T`Before any correction the three qubits are $\tfrac12\sum_{m_1, m_2}\ket{m_1m_2}\otimes X^{m_2}Z^{m_1}\ket\psi$.`,
        T`The controlled corrections undo $X^{m_2}Z^{m_1}$ in every branch at once.`,
      ],
      solution: () => T`After the controlled corrections every branch holds $\ket\psi$,
      $$\tfrac12\sum_{m_1, m_2}\ket{m_1m_2}\otimes\ket\psi = \ket{+}\ket{+}\otimes\ket\psi.$$
      So Alice's qubits are exactly $\ket{++}$, unentangled from Bob, and the Hadamard measurement gives $++$ with probability $1$. In the standard basis they'd give four uniform outcomes, the same statistics as ordinary teleportation, which is the deferred measurement principle at work. The coherent version shows where the information went. None of it stays with Alice.`,
      takeaway: "Deferring the measurements leaves Alice with |++⟩. All the information about ψ moves to Bob.",
      check: () => {
        const a = Math.sqrt(0.8), b = Math.sqrt(0.2);
        let st = [[a * s2, 0], [0, 0], [0, 0], [a * s2, 0], [b * s2, 0], [0, 0], [0, 0], [b * s2, 0]];
        st = controlled(st, P.X, 0, 1, 3);
        st = gate1(st, HAD, 0, 3);
        st = controlled(st, P.X, 1, 2, 3);
        st = controlled(st, P.Z, 0, 2, 3);
        st = gate1(gate1(st, HAD, 0, 3), HAD, 1, 3);
        // Alice's two qubits read 00 after the Hadamards, that is ++ before them
        return { value: abs2(st[0]) + abs2(st[1]), tol: 1e-9 };
      },
    },
  ],
};
