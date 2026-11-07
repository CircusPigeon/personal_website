import { fmtTex as N } from "../format.js?v=e86075434947";
import { controls, stats, div } from "../widgets.js?v=e86075434947";
import { PAULI as P, H as HAD, mat, mmul, apply, kron, madd, mscale, eye, outer, inner, abs2, cexp, conj, cmul, hermEig, bloch } from "../qmath.js?v=e86075434947";

const T = String.raw;
const deg = (d) => (d * Math.PI) / 180;
const s2 = Math.SQRT1_2;
const plusI = [[s2, 0], [0, s2]];

// one complex amplitude as short text, for the playground readout
function fmtC([re, im]) {
  const r = Math.abs(re) < 5e-4 ? 0 : re, i = Math.abs(im) < 5e-4 ? 0 : im;
  const f = (x) => (+x.toFixed(3)).toString();
  if (!i) return f(r);
  if (!r) return `${f(i)}i`;
  return `${f(r)}${i < 0 ? "−" : "+"}${f(Math.abs(i))}i`;
}

export default {
  id: "hilbert",
  name: "Hilbert spaces & operators",
  short: "Hilbert spaces",
  area: "quantum",
  blurb: "Inner products and Dirac notation, Hermitian and unitary operators, the spectral theorem, tensor products, and how SU(2), PU(2) and the Bloch sphere fit together.",
  seeAlso: ["linalg", "qubits", "qstates"],
  learn: {
    intro: T`Quantum mechanics is linear algebra over the complex numbers. The state space is a **Hilbert space**, a complex vector space with an inner product $\braket{\phi|\psi}$ that is linear in $\psi$, conjugate-linear in $\phi$, and positive, $\braket{\psi|\psi} > 0$ for $\psi \ne 0$. In finite dimensions it is $\C^d$ with $\braket{\phi|\psi} = \sum_i\overline{\phi_i}\psi_i$. Dirac notation writes vectors as kets $\ket\psi$, their conjugate transposes as bras $\bra\phi$, and outer products like $\ket\psi\bra\phi$ as operators.

    Two kinds of operators do most of the work. Write $A^\dagger$ for the conjugate transpose of $A$. **Hermitian** operators, $A^\dagger = A$, have real eigenvalues and an orthonormal basis of eigenvectors, and they are the observables. **Unitary** operators, $U^\dagger U = I$, preserve inner products, and they are the reversible dynamics. The two are linked, since $e^{-iHt}$ is unitary whenever $H$ is Hermitian. For example, $Z = \operatorname{diag}(1, -1)$ is both, $\ket0\bra0 = \operatorname{diag}(1, 0)$ is Hermitian but not unitary, and $S = \operatorname{diag}(1, i)$ is unitary but not Hermitian.

    Systems combine by the **tensor product**. The product $\ket a\otimes\ket b$, also written $\ket{ab}$, has every product $a_ib_j$ as an amplitude, so $\ket0\otimes\ket1 = \ket{01} = (0, 1, 0, 0)$. A qubit is $\C^2$, and $n$ qubits are $(\C^2)^{\otimes n} = \C^{2^n}$. Write $\mathrm{U}(2)$ for the $2 \times 2$ unitaries, $\mathrm{SU}(2)$ for those with determinant $1$, $\mathrm{U}(1)$ for the phases $e^{i\alpha}$ and $\mathrm{SO}(3)$ for the rotations of space. On one qubit, the unitaries up to global phase form $\mathrm{PU}(2) = \mathrm{U}(2)/\mathrm{U}(1)$, which is $\mathrm{SU}(2)/\{\pm I\}$, which is the rotation group $\mathrm{SO}(3)$. That is why every qubit state is a point on the **Bloch sphere** and every one-qubit gate is a rotation of it.`,
    facts: [
      { name: "Inner products", tex: T`$$\braket{\phi|\psi} = \overline{\braket{\psi|\phi}}, \qquad |\braket{\phi|\psi}| \le \|\phi\|\,\|\psi\|$$`, when: T`Cauchy–Schwarz, with equality exactly when the vectors are parallel. An orthonormal basis gives $\ket\psi = \sum_i\braket{e_i|\psi}\ket{e_i}$ and $\sum_i\ket{e_i}\bra{e_i} = I$.` },
      { name: "Spectral theorem", tex: T`$$A = A^\dagger \implies A = \sum_i\lambda_i\ket{e_i}\bra{e_i}, \quad \lambda_i \in \R$$`, when: T`More generally, normal operators ($AA^\dagger = A^\dagger A$) are diagonal in an orthonormal basis, and unitaries are normal with eigenvalues on the unit circle. Then $f(A) = \sum_i f(\lambda_i)\ket{e_i}\bra{e_i}$.` },
      { name: "Pauli matrices", tex: T`$$X = \begin{pmatrix}0&1\\1&0\end{pmatrix},\ \ Y = \begin{pmatrix}0&-i\\i&0\end{pmatrix},\ \ Z = \begin{pmatrix}1&0\\0&-1\end{pmatrix}$$`, when: T`Hermitian and unitary, square to $I$, trace zero, and pairwise anticommuting, with $XY = iZ$. Together with $I$ they are an orthogonal basis of $2\times2$ matrices under $\tr(A^\dagger B)$.` },
      { name: "Rotations", tex: T`$$e^{-i\theta P/2} = \cos\tfrac\theta2\,I - i\sin\tfrac\theta2\,P \quad \text{when } P^2 = I$$`, when: T`For $P = \hat n\cdot\vec\sigma = n_xX + n_yY + n_zZ$ this rotates the Bloch sphere by $\theta$ about the unit vector $\hat n$, where $\vec\sigma = (X, Y, Z)$. A $2\pi$ rotation gives $-I$, which is why $\mathrm{SU}(2)$ covers $\mathrm{SO}(3)$ twice.` },
      { name: "Bloch sphere", tex: T`$$\ket\psi = \cos\tfrac\theta2\ket0 + e^{i\varphi}\sin\tfrac\theta2\ket1, \qquad \rho = \tfrac12\big(I + \vec r\cdot\vec\sigma\big)$$`, when: T`Here $\vec r = (\sin\theta\cos\varphi, \sin\theta\sin\varphi, \cos\theta)$, and $\rho$ is the density matrix, which the quantum states topic introduces. Orthogonal states are antipodal, $|\braket{\phi|\psi}|^2 = \tfrac12(1 + \vec r_\phi\cdot\vec r_\psi)$, and mixed states fill the ball $|\vec r| < 1$.` },
      { name: "Tensor products", tex: T`$$(A\otimes B)(C\otimes D) = AC\otimes BD, \qquad \tr(A\otimes B) = \tr A\cdot\tr B$$`, when: T`$\dim(V\otimes W) = \dim V\cdot\dim W$, so $n$ qubits need $2^n$ amplitudes. The eigenvalues of $A\otimes B$ are the products $\lambda_i\mu_j$.` },
    ],
    sections: [
      {
        title: "Worked example, the Hadamard gate as a rotation",
        body: T`This example uses $\ket\pm = \tfrac{1}{\sqrt2}(\ket0 \pm \ket1)$ and $\ket{\pm i} = \tfrac{1}{\sqrt2}(\ket0 \pm i\ket1)$, the states on the $x$ and $y$ axes of the Bloch sphere. The Hadamard gate $H = \tfrac{1}{\sqrt2}\begin{pmatrix}1 & 1\\ 1 & -1\end{pmatrix} = \tfrac{1}{\sqrt2}(X + Z)$ is Hermitian and unitary, so $H^2 = I$ and its eigenvalues are $\pm1$.
        <ul>
          <li><b>As a Pauli.</b> With the unit vector $\hat n = \tfrac{1}{\sqrt2}(1, 0, 1)$, $H = \hat n\cdot\vec\sigma$.</li>
          <li><b>As a rotation.</b> A half turn about $\hat n$ is $e^{-i\pi\,\hat n\cdot\vec\sigma/2} = -i\,\hat n\cdot\vec\sigma = -iH$. So up to the phase $-i$, $H$ is a $180°$ rotation about the axis halfway between $x$ and $z$.</li>
          <li><b>What it does.</b> That rotation swaps the $z$ and $x$ axes, so $H$ swaps $\ket0, \ket1$ with $\ket+, \ket-$. It also sends the $y$ axis to $-y$, so $H\ket{+i}$ is $\ket{-i}$ up to a phase.</li>
        </ul>
        Checking the last one directly,
        $$\begin{aligned}H\ket{+i} &= \tfrac12\big((1 + i)\ket0 + (1 - i)\ket1\big)\\ &= e^{i\pi/4}\,\tfrac{1}{\sqrt2}(\ket0 - i\ket1).\end{aligned}$$`,
      },
      {
        title: "Why SU(2) covers the rotations twice",
        body: T`Every $U \in \mathrm{U}(2)$ is $e^{i\alpha}$ times an element of $\mathrm{SU}(2)$, and the phase never shows up in a measurement, because $\ket\psi\bra\psi$ doesn't change when $\ket\psi$ is multiplied by $e^{i\alpha}$. So the physically distinct gates form $\mathrm{PU}(2)$.

        Write a state as $\rho = \tfrac12(I + \vec r\cdot\vec\sigma)$. Conjugating by $U$ keeps $U\sigma_jU^\dagger$ Hermitian and traceless, so it is again a combination of Paulis, and it preserves the inner product $\tfrac12\tr(AB)$. So $\rho \mapsto U\rho U^\dagger$ acts on $\vec r$ by an orthogonal matrix, which is in fact a rotation $R(U) \in \mathrm{SO}(3)$. The map $U \mapsto R(U)$ is onto, and $U$ and $-U$ give the same rotation, so
        $$\mathrm{SU}(2)/\{\pm I\} \cong \mathrm{PU}(2) \cong \mathrm{SO}(3).$$
        The lost sign is real physics. A $360°$ rotation of a spin is $-I$. On its own that is a global phase, but when the rotation is controlled by another qubit, the sign lands on the control as a relative phase and can be measured.`,
      },
      {
        title: "Observables and dynamics",
        body: T`An observable $A = \sum_\lambda\lambda P_\lambda$ is measured by projecting onto its eigenspaces, so its expectation in state $\ket\psi$ is $\bra\psi A\ket\psi$, a real number. Two observables can be measured together exactly when they commute, because then they share an eigenbasis. For example $X\otimes X$ and $Z\otimes Z$ commute, though $X$ and $Z$ don't, and their shared eigenbasis is the Bell basis.

        Dynamics come from a Hermitian Hamiltonian $H$ by the Schrödinger equation, $\ket{\psi(t)} = e^{-iHt}\ket{\psi(0)}$ in units where $\hbar = 1$. In the eigenbasis of $H$ each component just picks up a phase $e^{-iE_kt}$, so only energy differences are observable, and states that are eigenvectors of $H$ never change except by a global phase.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Conjugate the bra.</b> $\bra\phi$ is the conjugate transpose of $\ket\phi$. With $\ket\phi = \ket{+i} = \tfrac{1}{\sqrt2}(\ket0 + i\ket1)$, the bra has $-i$.</li>
          <li><b>Hermitian is not unitary.</b> The Paulis are both, but $\ket0\bra0$ is Hermitian and not unitary, and $S = \operatorname{diag}(1, i)$ is unitary and not Hermitian.</li>
          <li><b>Half angles.</b> A state at polar angle $\theta$ on the Bloch sphere has amplitude $\cos\frac\theta2$ on $\ket0$. Orthogonal states are $180°$ apart on the sphere, not $90°$.</li>
          <li><b>Order matters in tensor products.</b> $\ket0\otimes\ket1 = \ket{01}$ and $\ket1\otimes\ket0 = \ket{10}$ are different, orthogonal states.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Gates as rotations of the Bloch sphere",
      caption: T`Apply gates and watch the Bloch vector move. $X$, $Y$ and $Z$ are half turns about their axes, $H$ is a half turn about the axis halfway between $x$ and $z$, $S$ is a quarter turn about $z$, and $T$ is an eighth of a turn, so eight $T$ gates bring a state back. The faint dots are where the state has been. Try $H$ then $T$ repeatedly, which walks the state around a tilted circle.`,
      mount(el) {
        const G = {
          H: HAD, X: P.X, Y: P.Y, Z: P.Z,
          S: mat([[1, 0], [0, [0, 1]]]),
          T: mat([[1, 0], [0, cexp(Math.PI / 4)]]),
        };
        let state = [[1, 0], [0, 0]], trail = [];
        const go = (g) => { trail.push(bloch(state)); if (trail.length > 40) trail.shift(); state = apply(G[g], state); draw(); };
        controls(el, [
          ...["H", "X", "Y", "Z", "S", "T"].map((g) => ({ id: g, type: "button", label: g, onClick: () => go(g) })),
          { id: "reset", type: "button", label: "Reset to |0⟩", primary: true, onClick: () => { state = [[1, 0], [0, 0]]; trail = []; draw(); } },
        ]);
        const host = div(el, "");
        const st = stats(el, [{ id: "amp", label: "State" }, { id: "r", label: "Bloch vector (x, y, z)" }, { id: "p0", label: "Pr[0]" }]);
        const az = deg(30), el2 = deg(20);
        const U = [-Math.sin(az), Math.cos(az), 0], V = [-Math.sin(el2) * Math.cos(az), -Math.sin(el2) * Math.sin(az), Math.cos(el2)];
        const Wd = 300, c = Wd / 2, R = 108;
        const proj = (p) => [c + R * (p[0] * U[0] + p[1] * U[1] + p[2] * U[2]), c - R * (p[0] * V[0] + p[1] * V[1] + p[2] * V[2])];
        const line = (a, b, style) => { const [x1, y1] = proj(a), [x2, y2] = proj(b); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="${style}"/>`; };
        const label = (p, t) => { const [x, y] = proj(p); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" style="font-size:12px;fill:var(--ink-2)">${t}</text>`; };
        function draw() {
          let h = `<circle cx="${c}" cy="${c}" r="${R}" style="fill:none;stroke:var(--chart-axis)"/>`;
          const eq = [], mer = [];
          for (let k = 0; k <= 72; k++) { const t = (k / 72) * 2 * Math.PI; eq.push(proj([Math.cos(t), Math.sin(t), 0])); mer.push(proj([Math.sin(t), 0, Math.cos(t)])); }
          h += `<polyline points="${eq.map((p) => p.join(",")).join(" ")}" style="fill:none;stroke:var(--chart-axis);stroke-dasharray:3 3"/>`;
          h += `<polyline points="${mer.map((p) => p.join(",")).join(" ")}" style="fill:none;stroke:var(--chart-grid)"/>`;
          for (const a of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) h += line(a.map((v) => -v), a, "stroke:var(--chart-axis)");
          h += label([0, 0, 1.17], "|0⟩") + label([0, 0, -1.17], "|1⟩") + label([1.25, 0, 0], "|+⟩") + label([0, 1.22, 0], "|+i⟩") + label([-1.2, 0, 0], "|−⟩");
          for (const [i, p] of trail.entries()) { const [x, y] = proj(p); h += `<circle cx="${x}" cy="${y}" r="3" style="fill:var(--s2);opacity:${0.25 + (0.5 * (i + 1)) / trail.length}"/>`; }
          const r = bloch(state);
          h += line([0, 0, 0], r, "stroke:var(--s1);stroke-width:3;stroke-linecap:round");
          const [tx, ty] = proj(r);
          h += `<circle cx="${tx}" cy="${ty}" r="6" style="fill:var(--s1);stroke:var(--card);stroke-width:2"/>`;
          host.innerHTML = `<svg class="pic" viewBox="0 0 ${Wd} ${Wd}" style="max-width:320px;margin:0 auto;display:block">${h}</svg>`;
          st.update({ amp: `${fmtC(state[0])} |0⟩ + ${fmtC(state[1])} |1⟩`, r: `(${r.map((v) => (+v.toFixed(2)).toString()).join(", ")})`, p0: (+abs2(state[0]).toFixed(3)).toString() });
        }
        draw();
      },
    },
    thumbs: [
      T`To check that a matrix is unitary, check that its columns are orthonormal. To check that a map is a valid evolution, check that it preserves inner products.`,
      T`Diagonalize first. Functions of Hermitian and unitary operators act on eigenvalues, so $e^{-iHt}$, $\sqrt\rho$ and $\log\rho$ are each one spectral decomposition away.`,
      T`On one qubit, think geometrically. States are points on the Bloch sphere, gates are rotations, and $|\braket{\phi|\psi}|^2 = \cos^2(\gamma/2)$ when the Bloch vectors are $\gamma$ apart.`,
      T`Ignore global phases, except when the gate is controlled. Then they become relative phases.`,
    ],
    uses: [
      T`<b>Gates and circuits.</b> Every one-qubit gate is a Bloch rotation, and Euler angles $R_z(\alpha)R_y(\beta)R_z(\gamma)$ reach all of them.`,
      T`<b>Hamiltonian simulation.</b> Approximating $e^{-iHt}$ for a sum of local terms by Trotter formulas, which is the original reason to build a quantum computer.`,
      T`<b>Stabilizer codes.</b> Commuting Pauli observables like $Z\otimes Z$ and $X\otimes X$ are measured to detect errors without disturbing the encoded state.`,
      T`<b>Solovay–Kitaev.</b> A finite gate set whose products are dense in $\mathrm{SU}(2)$ approximates any gate to accuracy $\eps$ with $\polylog(1/\eps)$ gates.`,
    ],
    refs: [
      { title: "Quantum Computation and Quantum Information", by: "Michael Nielsen and Isaac Chuang", year: 2010, note: T`Chapter 2 covers the linear algebra, Dirac notation and the postulates, with many exercises.` },
      { title: "The Theory of Quantum Information", by: "John Watrous", year: 2018, url: "https://cs.uwaterloo.ca/~watrous/TQI/", note: T`Chapter 1 sets up the mathematical preliminaries carefully, in the notation used across quantum information.` },
      { title: "Quantum Computing, Lecture Notes", by: "Ronald de Wolf", year: 2023, url: "https://arxiv.org/abs/1907.09415", note: T`Free lecture notes with a short appendix on the linear algebra needed for quantum computing.` },
    ],
  },

  problems: [
    {
      id: "circular",
      title: "Measuring in the circular basis",
      level: 1,
      gen: (r) => ({ phi: r.pick([30, 60, 210, 300]) }),
      prompt: (p) => T`The qubit $\ket\psi = \tfrac{1}{\sqrt2}\big(\ket0 + e^{i\varphi}\ket1\big)$ has $\varphi = ${p.phi}°$. You measure it in the basis $\ket{\pm i} = \tfrac{1}{\sqrt2}\big(\ket0 \pm i\ket1\big)$. What is the probability of the outcome $\ket{+i}$?`,
      answer: {
        type: "number",
        value: (p) => (1 + Math.sin(deg(p.phi))) / 2,
        traps: [
          { value: (p) => (1 + Math.cos(deg(p.phi))) / 2, say: T`That forgets to conjugate. $\bra{+i} = \tfrac{1}{\sqrt2}\big(\bra0 - i\bra1\big)$, and without the minus sign you get the probability of $\ket+$.` },
          { value: (p) => (1 - Math.sin(deg(p.phi))) / 2, say: T`That's the probability of $\ket{-i}$.` },
        ],
      },
      hints: [
        T`$\bra{+i} = \tfrac{1}{\sqrt2}\big(\bra0 - i\bra1\big)$. The bra conjugates the amplitudes.`,
        T`$\braket{+i|\psi} = \tfrac12\big(1 - ie^{i\varphi}\big) = \tfrac12\big(1 + e^{i(\varphi - 90°)}\big)$, and $|1 + e^{i\alpha}|^2 = 2 + 2\cos\alpha$.`,
      ],
      solution: (p) => T`$$\begin{aligned}\Pr[+i] &= \tfrac14\big|1 + e^{i(\varphi - 90°)}\big|^2\\ &= \tfrac12\big(1 + \cos(\varphi - 90°)\big)\\ &= \tfrac12(1 + \sin\varphi) = ${N((1 + Math.sin(deg(p.phi))) / 2, 3)}.\end{aligned}$$
      On the Bloch sphere, $\ket\psi$ sits on the equator at longitude $\varphi$ and $\ket{+i}$ at longitude $90°$. The probability is $\cos^2$ of half the angle between them, here $\cos^2\big(\tfrac{${Math.abs(p.phi - 90) > 180 ? 360 - Math.abs(p.phi - 90) : Math.abs(p.phi - 90)}°}{2}\big)$.`,
      takeaway: "Bras conjugate. Forgetting that turns a $y$-basis measurement into an $x$-basis one.",
      check: (p) => {
        const psi = [[s2, 0], cmul([s2, 0], cexp(deg(p.phi)))];
        return { value: abs2(inner(plusI, psi)), tol: 1e-9 };
      },
    },

    {
      id: "larmor",
      title: "A spin in a magnetic field",
      level: 1,
      gen: (r) => ({ f: r.pick([1, 2, 5]) }),
      prompt: (p) => T`A spin in a magnetic field along $z$ evolves under the Hamiltonian $H = \frac{\omega}{2}Z$ with $\omega = 2\pi\cdot${p.f}\ \text{MHz}$, so $\ket{\psi(t)} = e^{-iHt}\ket{\psi(0)}$. It starts in $\ket+$. After how many microseconds is it first in the state $\ket-$, up to a global phase?`,
      answer: {
        type: "number",
        value: (p) => 1 / (2 * p.f),
        traps: [
          { value: (p) => 1 / p.f, say: T`That's a full turn around the equator, which brings it back to $\ket+$.` },
          { value: (p) => 1 / (4 * p.f), say: T`That's a quarter turn, which reaches $\ket{+i}$.` },
        ],
      },
      hints: [
        T`$e^{-i\omega tZ/2}$ multiplies $\ket0$ by $e^{-i\omega t/2}$ and $\ket1$ by $e^{i\omega t/2}$. Only the relative phase $e^{i\omega t}$ matters.`,
        T`$\ket-$ needs the relative phase to be $-1$, so $\omega t = \pi$.`,
      ],
      solution: (p) => T`Up to a global phase the state is $\tfrac{1}{\sqrt2}\big(\ket0 + e^{i\omega t}\ket1\big)$, a point circling the equator of the Bloch sphere at angular frequency $\omega$. It reaches $\ket-$ when $\omega t = \pi$, at $t = \frac{1}{2\cdot${p.f}} = ${N(1 / (2 * p.f))}$ microseconds. This is Larmor precession, and it is how nuclear magnetic resonance and many qubit platforms implement $Z$ rotations, by waiting.`,
      takeaway: T`$e^{-i\omega tZ/2}$ turns the Bloch sphere about $z$ at angular frequency $\omega$.`,
      followups: [
        {
          id: "larmor-third",
          title: "Measuring partway",
          teaser: "Look before it gets there.",
          level: 1,
          prompt: () => T`Instead, you measure in the $\ket\pm$ basis after a third of that time. What is the probability of $\ket+$?`,
          answer: { type: "number", value: () => 0.75, traps: [{ value: () => 2 / 3, say: T`Probabilities aren't linear in the angle. The Bloch vector has turned by $60°$, and the probability is $\cos^2$ of half that angle.` }] },
          hints: [T`After a third of the time the relative phase is $e^{i\pi/3}$, a $60°$ turn on the equator.`],
          solution: () => T`The Bloch vector has turned $60°$ from $\ket+$, so $\Pr[+] = \cos^2 30° = \tfrac34$. Directly, $\tfrac14|1 + e^{i\pi/3}|^2 = \tfrac12(1 + \cos 60°) = \tfrac34$.`,
          takeaway: T`$\Pr[+] = \cos^2(\omega t/2)$ during precession.`,
        },
      ],
    },

    {
      id: "zzxx",
      title: "Measuring ZZ and XX together",
      level: 2,
      prompt: () => T`$Z\otimes Z$ and $X\otimes X$ commute, even though $Z$ and $X$ anticommute, so they can be measured together. You measure both on $\ket{00}$. What is the probability that both outcomes are $+1$?`,
      answer: {
        type: "number",
        value: () => 0.5,
        traps: [
          { value: () => 1, say: T`$\ket{00}$ is a $+1$ eigenvector of $Z\otimes Z$, but not of $X\otimes X$, which maps it to $\ket{11}$.` },
          { value: () => 0.25, say: "The two outcomes aren't independent. Find the common eigenbasis." },
        ],
      },
      hints: [
        T`The common eigenvectors of $ZZ$ and $XX$ are the Bell states $\ket{\Phi^\pm} = \tfrac{1}{\sqrt2}(\ket{00} \pm \ket{11})$ and $\ket{\Psi^\pm} = \tfrac{1}{\sqrt2}(\ket{01} \pm \ket{10})$.`,
        T`$\ket{00} = \tfrac{1}{\sqrt2}\big(\ket{\Phi^+} + \ket{\Phi^-}\big)$. Which of these has $XX = +1$?`,
      ],
      solution: () => T`They commute because the two sign changes cancel, $(Z\otimes Z)(X\otimes X) = ZX\otimes ZX = (-XZ)\otimes(-XZ) = (X\otimes X)(Z\otimes Z)$. Their joint eigenbasis is the Bell basis, with $(ZZ, XX)$ equal to $(+1, +1)$ on $\ket{\Phi^+}$, $(+1, -1)$ on $\ket{\Phi^-}$, $(-1, +1)$ on $\ket{\Psi^+}$ and $(-1, -1)$ on $\ket{\Psi^-}$. Since $\ket{00} = \tfrac{1}{\sqrt2}\big(\ket{\Phi^+} + \ket{\Phi^-}\big)$, the outcome $(+1, +1)$ has probability $\tfrac12$.`,
      takeaway: "Commuting observables share an eigenbasis, so measuring both is one measurement. For ZZ and XX it's the Bell basis.",
      check: () => {
        const I4 = eye(4);
        const Pzz = mscale(madd(I4, kron(P.Z, P.Z)), 0.5), Pxx = mscale(madd(I4, kron(P.X, P.X)), 0.5);
        const v = [[1, 0], [0, 0], [0, 0], [0, 0]];
        return { value: apply(mmul(Pxx, Pzz), v).reduce((s, a) => s + abs2(a), 0), tol: 1e-9 };
      },
      followups: [
        {
          id: "zzxx-after",
          title: "What's left",
          teaser: "The state after the measurement.",
          level: 2,
          prompt: () => T`Both outcomes came out $+1$. What is the state of the two qubits now?`,
          answer: {
            type: "choice",
            options: () => [T`$\tfrac{1}{\sqrt2}(\ket{00} + \ket{11})$`, T`$\ket{00}$, unchanged`, T`$\ket{++}$`, T`$\tfrac{1}{\sqrt2}(\ket{01} + \ket{10})$`],
            correct: () => 0,
            why: [null, T`$\ket{00}$ isn't an eigenvector of $X\otimes X$, so the measurement must change it.`, T`$\ket{++}$ has $XX = +1$ but isn't an eigenvector of $Z\otimes Z$.`, T`That state has $ZZ = -1$.`],
          },
          hints: [T`After a projective measurement the state is the projection onto the outcome's eigenspace, renormalized.`],
          solution: () => T`Projecting $\ket{00}$ onto the $(+1, +1)$ eigenspace gives $\tfrac{1}{\sqrt2}\ket{\Phi^+}$, which renormalizes to the Bell state $\ket{\Phi^+}$. Measuring commuting two-qubit observables can create entanglement from a product state, and measuring them without learning the individual qubits is exactly what stabilizer error correction does.`,
          takeaway: "Measuring ZZ and XX projects onto a Bell state.",
        },
      ],
    },

    {
      id: "sqrtx",
      title: "Square roots of NOT",
      level: 2,
      prompt: () => T`How many $2\times2$ unitaries $U$ satisfy $U^2 = X$?`,
      answer: {
        type: "number", int: true,
        value: () => 4,
        traps: [
          { value: () => 1, say: "There is more than one. Look at the choices of eigenvalues." },
          { value: () => 2, say: T`Each of the two eigenvalues of $X$ has two square roots, and the choices are independent.` },
        ],
      },
      hints: [
        T`If $U^2 = X$ then $UX = U^3 = XU$, so $U$ commutes with $X$ and is diagonal in the basis $\ket\pm$, where $X$ has eigenvalues $\pm1$.`,
        T`On $\ket+$, $U$ needs an eigenvalue $u$ with $u^2 = 1$, and on $\ket-$ one with $u^2 = -1$.`,
      ],
      solution: () => T`Since $U$ commutes with $X$ and $X$ has distinct eigenvalues, $U = u_+\ket+\bra+ + u_-\ket-\bra-$ with $u_+ \in \{1, -1\}$ and $u_- \in \{i, -i\}$. That's $4$ square roots. One of them is
      $$\begin{aligned}\sqrt X &= \ket+\bra+ + i\ket-\bra-\\ &= \tfrac12\begin{pmatrix}1 + i & 1 - i\\ 1 - i & 1 + i\end{pmatrix}.\end{aligned}$$
      Up to global phase there are only two different gates, since the choice $(-1, -i)$ is $-1$ times $(1, i)$, and $(-1, i)$ is $-1$ times $(1, -i)$.`,
      takeaway: "Functions of a normal operator act on its eigenvalues. With distinct eigenvalues, a square root is a choice of root for each one.",
      followups: [
        {
          id: "sqrtx-identity",
          title: "Square roots of the identity",
          teaser: "What changes when the eigenvalues repeat?",
          level: 2,
          prompt: () => T`How many $2\times2$ unitaries satisfy $U^2 = I$?`,
          answer: {
            type: "choice",
            options: () => [T`Infinitely many`, T`$2$, namely $\pm I$`, T`$4$`, T`$8$, the Paulis and their negatives`],
            correct: () => 0,
            why: [null, T`Every reflection $2\ket v\bra v - I$ squares to $I$, for any unit vector $\ket v$.`, T`With a repeated eigenvalue the eigenbasis isn't forced, so the count isn't a product of choices.`, T`Those all work, but so does $\hat n\cdot\vec\sigma$ for every unit vector $\hat n$.`],
          },
          hints: [T`$I$ has a repeated eigenvalue, so $U$ doesn't have to be diagonal in any particular basis.`],
          solution: () => T`Infinitely many. $U^2 = I$ means every eigenvalue of $U$ is $\pm1$, in any orthonormal eigenbasis. Besides $\pm I$, every reflection $2\ket v\bra v - I$ works, which is $\hat n\cdot\vec\sigma$ up to sign, a half turn about the axis $\hat n$. Repeated eigenvalues are what make the eigenbasis free.`,
          takeaway: "A repeated eigenvalue leaves the eigenbasis free, so square roots come in continuous families.",
        },
      ],
    },

    {
      id: "fullturn",
      title: "Is a full turn the identity?",
      level: 3,
      prompt: () => T`$R_z(\theta) = e^{-i\theta Z/2}$ rotates the Bloch sphere by $\theta$ about the $z$ axis, so $R_z(2\pi)$ leaves every Bloch vector where it was. You apply $R_z(2\pi)$ to a target qubit only when a control qubit is $\ket1$. The control starts in $\ket+$ and the target in $\ket0$. Afterwards you measure the control in the $\ket\pm$ basis. What is the probability of $\ket+$?`,
      answer: {
        type: "number", abs: 0.005,
        value: () => 0,
        traps: [
          { value: () => 1, say: T`The target's Bloch vector doesn't move, but $R_z(2\pi) = -I$, and controlling it moves that sign onto the control.` },
          { value: () => 0.5, say: "Nothing here is random. Track the sign." },
        ],
      },
      hints: [
        T`$R_z(2\pi) = \cos\pi\,I - i\sin\pi\,Z = -I$.`,
        T`The controlled gate maps $\ket1\ket0 \mapsto -\ket1\ket0$ and leaves $\ket0\ket0$ alone.`,
      ],
      solution: () => T`$R_z(2\pi) = -I$, which on its own is an invisible global phase. Controlled, it maps
      $$\ket+\ket0 \mapsto \tfrac{1}{\sqrt2}\big(\ket0 - \ket1\big)\ket0 = \ket-\ket0,$$
      so the control is now $\ket-$ and the probability of $\ket+$ is $0$. This is the sign that $\mathrm{SU}(2)$ keeps and $\mathrm{SO}(3)$ forgets. Neutron interferometry experiments in 1975 measured it for real spins.`,
      takeaway: T`A global phase becomes observable when the gate is controlled. A $2\pi$ rotation is $-I$.`,
      check: () => {
        // controlled -I on |+>|0>, then probability that the control is |+>
        const CU = mat([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, -1, 0], [0, 0, 0, -1]]);
        const out = apply(CU, [[s2, 0], [0, 0], [s2, 0], [0, 0]]);
        const ampPlus = [0, 1].map((t) => [(out[t][0] + out[2 + t][0]) * s2, (out[t][1] + out[2 + t][1]) * s2]);
        return { value: ampPlus.reduce((s, a) => s + abs2(a), 0), abs: 1e-9 };
      },
      followups: [
        {
          id: "fullturn-twice",
          title: "Two full turns",
          teaser: "How far until it really is the identity?",
          level: 2,
          prompt: () => T`Same experiment with $R_z(4\pi)$. What is the probability of $\ket+$ now?`,
          answer: { type: "number", value: () => 1, traps: [{ value: () => 0, say: T`$R_z(4\pi) = (-I)^2 = I$.` }] },
          hints: [T`$R_z(4\pi) = R_z(2\pi)^2$.`],
          solution: () => T`$R_z(4\pi) = (-I)^2 = I$, so nothing happens and the control stays $\ket+$. In $\mathrm{SU}(2)$ it takes a $720°$ turn to get back to the identity.`,
          takeaway: "In SU(2), a 720° rotation is the identity and a 360° rotation is −I.",
        },
      ],
    },

    {
      id: "heisenberg",
      title: "The singlet's energy",
      level: 3,
      prompt: () => T`Two spins interact by the Hamiltonian $H = X\otimes X + Y\otimes Y + Z\otimes Z$. What is the lowest eigenvalue of $H$, the ground-state energy?`,
      answer: {
        type: "number", int: true,
        value: () => -3,
        traps: [
          { value: () => -1, say: "That's the lowest value of one term. Can all three be −1 in the same state?" },
          { value: () => -2, say: T`That's the minimum of $XX + ZZ$. One state is $-1$ for all three terms at once.` },
        ],
      },
      hints: [
        T`$\text{SWAP} = \tfrac12\big(I\otimes I + X\otimes X + Y\otimes Y + Z\otimes Z\big)$, so $H = 2\,\text{SWAP} - I$.`,
        T`SWAP is $+1$ on symmetric states and $-1$ on the antisymmetric singlet $\tfrac{1}{\sqrt2}(\ket{01} - \ket{10})$.`,
      ],
      solution: () => T`$H = 2\,\text{SWAP} - I$ has eigenvalue $2 - 1 = 1$ on the three symmetric states and $-2 - 1 = -3$ on the singlet $\tfrac{1}{\sqrt2}(\ket{01} - \ket{10})$. The singlet is $-1$ for $XX$, $YY$ and $ZZ$ at once. No product state can do that, since for a product state $\langle X\otimes X\rangle + \langle Y\otimes Y\rangle + \langle Z\otimes Z\rangle = \vec r_A\cdot\vec r_B \ge -1$. So the antiferromagnet's ground state is entangled.`,
      takeaway: T`$XX + YY + ZZ = 2\,\text{SWAP} - I$, and its ground state, the singlet, is entangled.`,
      check: () => ({ value: hermEig(madd(madd(kron(P.X, P.X), kron(P.Y, P.Y)), kron(P.Z, P.Z)))[0], abs: 1e-9 }),
      followups: [
        {
          id: "heisenberg-product",
          title: "Without entanglement",
          teaser: "How low can a product state go?",
          level: 2,
          prompt: () => T`What is the lowest value of $\bra\psi H\ket\psi$ over product states $\ket\psi = \ket a\otimes\ket b$?`,
          answer: { type: "number", int: true, value: () => -1, traps: [{ value: () => -3, say: "That needs the entangled singlet." }] },
          hints: [T`For a product state, $\bra{a}\bra{b}(\sigma_j\otimes\sigma_j)\ket{a}\ket{b} = r_{A,j}\,r_{B,j}$, the product of Bloch components.`],
          solution: () => T`$\langle H\rangle = \vec r_A\cdot\vec r_B$, which is at least $-1$, reached by antipodal Bloch vectors such as $\ket{01}$. The singlet's $-3$ is three times lower, a gap that only entanglement can close.`,
          takeaway: "Product states reach −1, the entangled singlet reaches −3.",
        },
      ],
    },
  ],
};
