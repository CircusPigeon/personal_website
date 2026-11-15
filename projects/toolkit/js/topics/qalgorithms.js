import { fmtTex as N, fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { controls, stats } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const comma = (x) => Math.round(x).toLocaleString("en-US").replace(/,/g, "{,}");
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const powMod = (a, e, m) => { let r = 1 % m, b = a % m; while (e > 0) { if (e & 1) r = (r * b) % m; b = (b * b) % m; e >>= 1; } return r; };
const order = (a, n) => { let r = 1, x = a % n; while (x !== 1) { x = (x * a) % n; r++; } return r; };
const phi = (r) => { let c = 0; for (let k = 1; k <= r; k++) if (gcd(k, r) === 1) c++; return c; };

// Grover with M marked out of N: success after k iterations, by explicit reflections in the 2D plane
function groverReflect(N, M, k) {
  const th = Math.asin(Math.sqrt(M / N));
  let v = [Math.cos(th), Math.sin(th)]; // (unmarked, marked) components of the uniform state
  const s = [Math.cos(th), Math.sin(th)];
  for (let i = 0; i < k; i++) {
    v = [v[0], -v[1]]; // oracle flips the marked component
    const d = 2 * (v[0] * s[0] + v[1] * s[1]);
    v = [d * s[0] - v[0], d * s[1] - v[1]]; // reflect about the uniform state
  }
  return v[1] ** 2;
}
const groverSuccess = (N, M, k) => Math.sin((2 * k + 1) * Math.asin(Math.sqrt(M / N))) ** 2;
const groverBest = (N, M) => Math.max(0, Math.round(Math.PI / (4 * Math.asin(Math.sqrt(M / N))) - 0.5));
// Grover on an explicit list of amplitudes
function groverList(N, k) {
  let a = new Array(N).fill(1 / Math.sqrt(N));
  for (let i = 0; i < k; i++) {
    a[0] = -a[0];
    const mean = a.reduce((x, y) => x + y, 0) / N;
    a = a.map((x) => 2 * mean - x);
  }
  return a[0] ** 2;
}

const SHOR = [{ n: 15, a: 7 }, { n: 15, a: 2 }, { n: 21, a: 2 }, { n: 21, a: 10 }];

export default {
  id: "qalgorithms",
  name: "Quantum algorithms & BQP",
  short: "Quantum algorithms",
  area: "quantum",
  blurb: T`Phase kickback and the Hadamard transform, Deutsch–Jozsa, Bernstein–Vazirani and Simon, Grover search and why $\sqrt N$ is optimal, Shor's factoring algorithm, and where BQP sits among the classical classes.`,
  seeAlso: ["qubits", "fourier", "dft", "spacetime"],
  learn: {
    intro: T`Quantum algorithms access their input through a unitary **oracle** $O_f\ket x\ket y = \ket x\ket{y\oplus f(x)}$, and the art is arranging for the answer to show up in the amplitudes. Two tricks recur. **Phase kickback** feeds the oracle the target $\ket- = \tfrac{1}{\sqrt2}(\ket0 - \ket1)$ and turns it into a phase, $\ket x \mapsto (-1)^{f(x)}\ket x$. The **Hadamard transform** $H^{\otimes n}$ is the Fourier transform on $\{0,1\}^n$,
    $$H^{\otimes n}\ket x = \frac{1}{\sqrt{2^n}}\sum_y(-1)^{x\cdot y}\ket y,$$
    where $x\cdot y = \sum_ix_iy_i \bmod 2$. Applying it after a phase oracle and measuring samples $y$ with probability $\hat F(y)^2$, where $F = (-1)^f$. Those are the Fourier coefficients from the Boolean Fourier page.

    These give exponential separations in query complexity. **Bernstein–Vazirani** finds a hidden parity, the $s$ in $f(x) = s\cdot x$, with one query instead of $n$, and **Simon's algorithm** finds a hidden XOR mask with about $n$ queries where classical algorithms need about $2^{n/2}$. **Shor's algorithm** replaces $\{0,1\}^n$ by $\Z_N$, finds the period of $x \mapsto a^x \bmod n$ with the quantum Fourier transform, and turns that period into a factor of $n$ in polynomial time.

    For unstructured search there is no exponential speedup. **Grover's algorithm** finds one marked item among $N$ with about $\frac\pi4\sqrt N$ queries, and no quantum algorithm does better. The class of problems quantum computers solve efficiently is **BQP**, which contains BPP and factoring and sits inside PP and PSPACE.`,
    facts: [
      { name: "Phase kickback", tex: T`$$O_f\,\ket x\ket- = (-1)^{f(x)}\ket x\ket-$$`, when: T`Because $\ket{0\oplus f(x)} - \ket{1\oplus f(x)} = \pm(\ket0 - \ket1)$. One query writes all of $f$ into the signs of a superposition.` },
      { name: "Fourier sampling", tex: T`$$H^{\otimes n}\Big(2^{-n/2}\sum_x(-1)^{f(x)}\ket x\Big) = \sum_y\hat F(y)\ket y, \qquad F = (-1)^f$$`, when: T`Measuring returns $y$ with probability $\hat F(y)^2$, and Parseval makes these add to $1$. For $f(x) = s\cdot x$ the only coefficient is at $y = s$, which is Bernstein–Vazirani.` },
      { name: "Grover's algorithm", tex: T`$$\sin\theta = \sqrt{M/N}, \qquad \Pr[\text{success after } k \text{ iterations}] = \sin^2\big((2k + 1)\theta\big)$$`, when: T`Each iteration rotates the state by $2\theta$ toward the $M$ marked items, so about $\frac\pi4\sqrt{N/M}$ iterations suffice. Running longer overshoots.` },
      { name: "Search lower bound", tex: T`$$\text{any quantum algorithm for search needs } \Omega(\sqrt N) \text{ queries}$$`, when: T`Bennett, Bernstein, Brassard and Vazirani. Each query moves little amplitude onto any one item. So treating an NP problem as a black box gains at most a square root.` },
      { name: "Quantum Fourier transform", tex: T`$$\mathrm{QFT}_N\ket x = \frac{1}{\sqrt N}\sum_{y\in\Z_N}e^{2\pi ixy/N}\ket y$$`, when: T`It takes $O((\log N)^2)$ gates for $N = 2^n$. On a superposition with period $r$ dividing $N$, measuring the QFT gives a uniformly random multiple of $N/r$.` },
      { name: "Shor's reduction", tex: T`$$a^r \equiv 1 \pmod n,\ r \text{ even},\ a^{r/2} \not\equiv -1 \implies \gcd\big(a^{r/2} \pm 1, n\big) \text{ are proper factors}$$`, when: T`For odd $n$ with at least two distinct prime factors, a random $a$ coprime to $n$ works with probability at least $\tfrac12$. The quantum computer finds the order $r$.` },
      { name: "Universal gates and Solovay–Kitaev", tex: T`$$\{H, T, \text{CNOT}\} \text{ is universal}, \qquad O\big(\log^c(1/\eps)\big) \text{ gates approximate any one-qubit gate to } \eps$$`, when: T`Products of $H$ and $T$ are dense in the one-qubit gates up to phase, and CNOT supplies entanglement. Solovay and Kitaev showed the approximation is efficient, with $c \approx 4$ in their argument and the optimal $O(\log(1/\eps))$ for $H$ and $T$ by number theory, so BQP doesn't depend on the gate set.` },
      { name: "Where BQP sits", tex: T`$$\cls{BPP} \subseteq \cls{BQP} \subseteq \cls{PP} \subseteq \cls{PSPACE}$$`, when: T`BQP is decision problems solved by uniform polynomial-size circuits with error at most $\tfrac13$, amplified by majority vote. BPP is the classical version, randomized polynomial time with error at most $\tfrac13$, and PP allows any error below $\tfrac12$. Factoring is in BQP, and relative to an oracle BQP is not contained in the polynomial hierarchy, the classes built from NP by alternating quantifiers (Raz and Tal).` },
    ],
    sections: [
      {
        title: "Worked example, Grover on four items",
        body: T`Take $N = 4$ with one marked item. The uniform superposition has amplitudes $(\tfrac12, \tfrac12, \tfrac12, \tfrac12)$.
        <ul>
          <li><b>Oracle.</b> Flip the sign of the marked amplitude, giving $(\tfrac12, \tfrac12, \tfrac12, -\tfrac12)$.</li>
          <li><b>Diffusion.</b> Reflect each amplitude about the mean, $a \mapsto 2\bar a - a$. The mean is $\tfrac14$, so the unmarked amplitudes become $\tfrac12 - \tfrac12 = 0$ and the marked one becomes $\tfrac12 + \tfrac12 = 1$.</li>
        </ul>
        One query finds the item with certainty, where a classical algorithm needs $2.25$ queries on average. In the rotation picture, $\sin\theta = \tfrac12$, so $\theta = 30°$, and one iteration turns $30°$ into $3\theta = 90°$. A second iteration would overshoot to $150°$, success probability $\tfrac14$.`,
      },
      {
        title: "Why Grover's algorithm is a rotation",
        body: T`Let $\ket{\text{good}}$ be the uniform superposition over the $M$ marked items and $\ket{\text{bad}}$ over the rest. The starting state is $\ket s = \sin\theta\ket{\text{good}} + \cos\theta\ket{\text{bad}}$ with $\sin\theta = \sqrt{M/N}$, and everything stays in the plane of these two vectors.

        The oracle flips the sign of the good component, which is a reflection about $\ket{\text{bad}}$. The diffusion step $2\ket s\bra s - I$ is a reflection about $\ket s$. Two reflections about lines at angle $\theta$ compose to a rotation by $2\theta$, so after $k$ iterations the state is at angle $(2k + 1)\theta$ from $\ket{\text{bad}}$, and the success probability is $\sin^2((2k + 1)\theta)$. Reaching $90°$ takes $k \approx \frac{\pi}{4\theta} \approx \frac\pi4\sqrt{N/M}$.`,
      },
      {
        title: "Simon's algorithm",
        body: T`$f$ on $\{0,1\}^n$ is two-to-one, with $f(x) = f(x\oplus s)$ for a hidden $s \ne 0$. Query the oracle on the uniform superposition and measure the output register. You see some value $f(x_0)$, and the input register collapses to $\tfrac{1}{\sqrt2}(\ket{x_0} + \ket{x_0\oplus s})$. Apply $H^{\otimes n}$. The amplitude of $y$ is proportional to $(-1)^{x_0\cdot y}\big(1 + (-1)^{s\cdot y}\big)$, which vanishes unless $s\cdot y = 0$. So each run gives a uniformly random $y$ orthogonal to $s$. After about $n$ runs you have $n - 1$ independent equations, and Gaussian elimination over $\F_2$ gives $s$.

        Classically, $s$ is revealed only by a collision $f(x) = f(x')$, and $q$ random queries find one with probability about $q^2/2^{n+1}$. So classical algorithms need about $2^{n/2}$ queries, and Simon's exponential gap inspired Shor.`,
      },
      {
        title: "Shor's algorithm",
        body: T`To factor an odd $n$ that isn't a prime power, pick a random $a$ coprime to $n$ and let $r$ be its **order**, the smallest $r > 0$ with $a^r \equiv 1 \pmod n$. If $r$ is even and $x = a^{r/2} \not\equiv -1$, then $x^2 \equiv 1$ means $n$ divides $(x - 1)(x + 1)$ but neither factor alone, so $\gcd(x - 1, n)$ is a proper factor. For example $n = 15$ and $a = 7$ give powers $7, 4, 13, 1$, so $r = 4$, $x = 4$, and $\gcd(3, 15) = 3$, $\gcd(5, 15) = 5$.

        Finding $r$ is the quantum part. The function $x \mapsto a^x \bmod n$ has period $r$. Evaluate it on a uniform superposition of $x \in \Z_Q$ with $Q \approx n^2$ a power of $2$, measure the output, and the input collapses to a periodic superposition. Its quantum Fourier transform is concentrated near multiples of $Q/r$, so the measured $y$ satisfies $y/Q \approx k/r$, and continued fractions recover $r$, or a divisor of it, from a few samples. With fast modular arithmetic the whole algorithm takes $O((\log n)^3)$ gates.`,
      },
      {
        title: "Where BQP sits",
        body: T`BQP is defined with circuits from a fixed **universal gate set**, such as $H$, $T = \operatorname{diag}(1, e^{i\pi/4})$ and CNOT. Any unitary on $n$ qubits factors into CNOTs and one-qubit gates, and products of $H$ and $T$ come arbitrarily close to any one-qubit gate. The **Solovay–Kitaev theorem** says they do so efficiently. A gate can be approximated to accuracy $\eps$ with $O(\log^c(1/\eps))$ gates from any universal set closed under inverses, so a circuit of $m$ gates can be compiled into any other gate set with only a $\polylog(m)$ factor of overhead, keeping the total error small. That is why the definition of BQP doesn't depend on the gate set.
        <ul>
          <li><b>BPP ⊆ BQP.</b> A Hadamard gate followed by measurement is a fair coin, and Toffoli gates simulate any classical circuit reversibly.</li>
          <li><b>BQP ⊆ PP.</b> An output amplitude is a sum over exponentially many paths through the circuit, each easy to compute. Counting the positive and negative contributions is a GapP function, a difference of two counts of accepting paths, which PP can compare against a threshold (Adleman, DeMarrais and Huang).</li>
          <li><b>BQP ⊆ PSPACE.</b> The same path sum can be evaluated one path at a time in polynomial space.</li>
          <li><b>Oracle evidence.</b> Simon's problem separates BQP from BPP relative to an oracle, Grover's lower bound shows NP is not in BQP relative to an oracle, and Raz and Tal found an oracle problem in BQP outside the whole polynomial hierarchy.</li>
        </ul>
        Error reduction works as for BPP. Repeat $k$ times and take the majority, and the error falls like $e^{-\Omega(k)}$.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>More iterations is not better.</b> Grover's success probability oscillates, and overshooting $\frac\pi4\sqrt{N/M}$ makes it worse.</li>
          <li><b>Unknown number of solutions.</b> If $M$ is unknown, choose a random number of iterations from a growing range, or estimate $M$ first by amplitude estimation.</li>
          <li><b>Queries are not time.</b> The oracle has to be built as a reversible circuit, and loading classical data into superposition isn't free.</li>
          <li><b>Exponential speedups need structure.</b> Bernstein–Vazirani, Simon and Shor exploit hidden linear or periodic structure. Plain search gets a square root and no more.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Grover's success probability",
      caption: T`Each dot is the probability of measuring a marked item after $k$ Grover iterations, $\sin^2((2k+1)\theta)$ with $\sin\theta = \sqrt{M/N}$. The vertical line is $k \approx \frac\pi4\sqrt{N/M}$. Past it the state rotates beyond the marked items and the success probability falls again. The last stat is how many classical queries give the same chance.`,
      mount(el) {
        let n = 8, M = 1;
        controls(el, [
          { id: "n", type: "range", label: "qubits n", min: 2, max: 20, step: 1, value: n, fmt: (v) => `N = ${comma(2 ** v)}` },
          { id: "M", type: "seg", label: "marked M", options: [[1, "1"], [2, "2"], [4, "4"], [16, "16"]], value: M },
        ], (v) => { n = v.n; M = +v.M; draw(); });
        const c = chart(el, { height: 250, x: { min: 0, max: 10 }, y: { min: 0, max: 1 }, series: [] });
        const st = stats(el, [{ id: "k", label: "Best k" }, { id: "p", label: "Success at best k" }, { id: "cl", label: "Classical queries, same chance" }]);
        function draw() {
          const Nn = 2 ** n, m = Math.min(M, Nn / 2), kb = groverBest(Nn, m), kmax = Math.max(4, Math.ceil(2.2 * kb + 2));
          const step = Math.max(1, Math.ceil(kmax / 220)), data = [];
          for (let k = 0; k <= kmax; k += step) data.push([k, groverSuccess(Nn, m, k)]);
          c.update({
            x: { min: 0, max: kmax, label: "Grover iterations k", name: "k", int: true },
            y: { min: 0, max: 1.02, label: "Pr[marked]", fmt: (v) => fmt(v) },
            series: [{ label: "success probability", color: "var(--s1)", type: kmax <= 60 ? "dots" : "line", r: 3.5, width: 2, data }],
            marks: [{ type: "vline", x: kb, label: `k = ${comma(kb)}`, color: "var(--ink-2)", width: 1 }],
          });
          const pb = groverSuccess(Nn, m, kb);
          // without replacement, q queries miss all m marked items with probability about (1 - q/N)^m
          const q = Math.ceil(Nn * (1 - Math.pow(1 - Math.min(pb, 0.999999), 1 / m)));
          st.update({ k: comma(kb), p: fmt(pb, 3), cl: comma(q) });
        }
        draw();
      },
    },
    thumbs: [
      T`Look for a hidden subgroup. Periods, XOR masks and parities are where exponential quantum speedups come from.`,
      T`For unstructured search, budget $\sqrt N$, and stop on time. Overshooting is as bad as stopping early.`,
      T`Phase kickback plus Hadamards reads out Fourier coefficients. If the function's spectrum is concentrated, one or a few samples reveal it.`,
      T`To argue a quantum lower bound, ask how much amplitude one query can move. That is the idea behind the hybrid argument of Bennett, Bernstein, Brassard and Vazirani, and behind the polynomial and adversary methods.`,
    ],
    uses: [
      T`<b>Cryptography.</b> Shor breaks RSA and elliptic-curve cryptography, which is why standards are moving to lattice-based schemes. Grover halves the effective key length of symmetric ciphers.`,
      T`<b>Amplitude amplification and estimation.</b> Grover's idea speeds up any algorithm with a small success probability, and quadratically speeds up Monte Carlo estimation.`,
      T`<b>Hidden subgroup problems.</b> Abelian groups are solved by Fourier sampling. The dihedral and symmetric groups, which would give lattice problems and graph isomorphism, remain open.`,
      T`<b>Query complexity.</b> The polynomial and adversary methods give tight quantum lower bounds, such as $\Omega(N^{1/3})$ for finding a collision.`,
    ],
    refs: [
      { title: "Quantum Computation and Quantum Information", by: "Michael Nielsen and Isaac Chuang", year: 2010, note: T`Chapter 5 covers the quantum Fourier transform, phase estimation and Shor's algorithm, and chapter 6 covers Grover's algorithm and its optimality.` },
      { title: "Quantum Computing, Lecture Notes", by: "Ronald de Wolf", year: 2023, url: "https://arxiv.org/abs/1907.09415", note: T`Free lecture notes with a chapter each on Simon, the Fourier transform, Shor, Grover and query lower bounds.` },
      { title: "Introduction to Quantum Information Science, Lecture Notes", by: "Scott Aaronson", year: 2018, url: "https://www.scottaaronson.com/qclec.pdf", note: T`Lecture notes that explain Grover, Shor and BQP informally, with attention to what speedups are possible.` },
    ],
  },

  problems: [
    {
      id: "groverkey",
      title: "Brute-forcing a key",
      level: 1,
      gen: (r) => ({ b: r.pick([40, 60, 80]) }),
      prompt: (p) => T`A cipher has a $${p.b}$-bit key, and testing a candidate key is a circuit you can run reversibly. Classical brute force tries about $2^{${p.b - 1}}$ keys on average. About how many oracle calls does Grover's algorithm need to find the key with high probability?`,
      answer: {
        type: "number", approx: true,
        value: (p) => (Math.PI / 4) * 2 ** (p.b / 2),
        traps: [
          { value: (p) => 2 ** (p.b / 2), say: T`That's $\sqrt N$. The number of iterations has a factor $\frac\pi4$.` },
          { value: (p) => 2 ** (p.b - 1), say: "That's the classical average." },
        ],
      },
      hints: [T`Grover finds one marked item among $N$ in about $\frac\pi4\sqrt N$ iterations.`, (p) => T`Here $N = 2^{${p.b}}$, so $\sqrt N = 2^{${p.b / 2}}$.`],
      solution: (p) => T`$\frac\pi4\cdot2^{${p.b / 2}} \approx ${N((Math.PI / 4) * 2 ** (p.b / 2), 3)}$, the square root of the classical cost. The iterations are sequential, and Grover parallelizes badly, since splitting the search over $m$ machines only shortens each one's run by $\sqrt m$.`,
      takeaway: T`Grover takes about $\frac\pi4\sqrt N$ iterations, a square-root speedup.`,
      followups: [
        {
          id: "groverkey-double",
          title: "Doubling the key",
          teaser: "The standard fix.",
          level: 1,
          prompt: () => T`How long a key gives Grover as much work as classical brute force on a $128$-bit key?`,
          answer: { type: "number", int: true, value: () => 256 },
          hints: [T`You need $\sqrt{2^k} = 2^{128}$.`],
          solution: () => T`$2^{k/2} = 2^{128}$ gives $k = 256$. That's why AES-256 is considered safe against quantum computers, while RSA of any practical size is not, since Shor's speedup is exponential.`,
          takeaway: "Doubling a symmetric key length undoes Grover.",
        },
      ],
    },

    {
      id: "dj",
      title: "Constant or balanced?",
      level: 1,
      gen: (r) => ({ n: r.pick([10, 20]) }),
      prompt: (p) => T`A function $f : \{0,1\}^{${p.n}} \to \{0,1\}$ is promised to be either constant or balanced, meaning exactly half its inputs map to $1$. A deterministic classical algorithm must always answer correctly. How many queries does it need in the worst case? The Deutsch–Jozsa algorithm needs one.`,
      answer: {
        type: "number", int: true,
        value: (p) => 2 ** (p.n - 1) + 1,
        traps: [
          { value: (p) => 2 ** (p.n - 1), say: "If all of those answers agree, the function could still be balanced, with every unseen input mapping the other way." },
          { value: () => 2, say: "Two equal answers don't rule out a balanced function." },
        ],
      },
      hints: [T`Picture an adversary who answers $0$ for as long as that stays consistent with a balanced function.`],
      solution: (p) => T`Until $2^{${p.n - 1}}$ answers have all agreed, the function might be balanced, with the unseen half mapping the other way. One more query settles it, so $2^{${p.n - 1}} + 1 = ${comma(2 ** (p.n - 1) + 1)}$. Quantumly, phase kickback and $H^{\otimes n}$ put amplitude $\E_x\big[(-1)^{f(x)}\big]$ on $\ket{0\cdots0}$, which is $\pm1$ for constant $f$ and $0$ for balanced $f$.`,
      takeaway: "Deutsch–Jozsa beats deterministic algorithms exponentially.",
      followups: [
        {
          id: "dj-random",
          title: "Allowing a little error",
          teaser: "What if randomness is allowed?",
          level: 2,
          prompt: () => T`Now a randomized algorithm may err with probability at most $\tfrac1{1000}$. It queries uniformly random inputs and answers "constant" if every answer agrees. How many queries suffice?`,
          answer: { type: "number", int: true, value: () => 11 },
          hints: [T`If $f$ is balanced, $k$ random answers all agree with probability $2\cdot2^{-k} = 2^{1-k}$.`],
          solution: () => T`$2^{1 - k} \le 10^{-3}$ first holds at $k = 11$, whatever $n$ is. So the exponential gap is only against deterministic algorithms. Bernstein–Vazirani gives a gap against randomized ones too, and Simon an exponential one.`,
          takeaway: "Against randomized algorithms, Deutsch–Jozsa's advantage disappears.",
        },
      ],
    },

    {
      id: "bv",
      title: "Learning a hidden parity",
      level: 1,
      gen: (r) => ({ n: r.pick([16, 32, 64]) }),
      prompt: (p) => T`An oracle computes $f(x) = s\cdot x \bmod 2$ for an unknown $s \in \{0,1\}^{${p.n}}$. A classical algorithm queries $f$ on inputs of its choice. How many queries does a deterministic classical algorithm need to determine $s$?`,
      answer: {
        type: "number", int: true,
        value: (p) => p.n,
        traps: [
          { value: (p) => Math.log2(p.n), say: T`Each answer is a single bit, and there are $2^n$ possible values of $s$.` },
          { value: () => 1, say: "That's the quantum algorithm." },
        ],
      },
      hints: [T`Querying the unit vector $e_i$ reveals $s_i$. Could fewer queries ever be enough?`, (p) => T`Each answer is one bit, and there are $2^{${p.n}}$ possible values of $s$.`],
      solution: (p) => T`$${p.n}$ queries suffice, one per unit vector, and are needed, since $k$ one-bit answers distinguish at most $2^k$ values of $s$. Randomness doesn't help much either. Quantumly, one query makes $2^{-n/2}\sum_x(-1)^{s\cdot x}\ket x$, and $H^{\otimes n}$ turns that into exactly $\ket s$.`,
      takeaway: T`Bernstein–Vazirani learns $s$ with one query, against $n$ classically.`,
      followups: [
        {
          id: "bv-flip",
          title: "An extra constant",
          teaser: "What does a global sign do?",
          level: 2,
          prompt: () => T`You run Bernstein–Vazirani on $f(x) = (s\cdot x) \oplus 1$ instead. What does it output?`,
          answer: {
            type: "choice",
            options: () => [T`$s$`, T`the complement of $s$`, "a uniformly random string", T`$0^n$`],
            correct: () => 0,
            why: [null, T`The extra $1$ multiplies every amplitude by $-1$, which is a global phase.`, "The output is still deterministic.", T`That would happen if $f$ were constant.`],
          },
          hints: [T`$(-1)^{s\cdot x\oplus1} = -(-1)^{s\cdot x}$.`],
          solution: () => T`The state is $-2^{-n/2}\sum_x(-1)^{s\cdot x}\ket x$, the same as before up to a global phase, so the output is still $s$.`,
          takeaway: "Global phases never change measurement results.",
        },
      ],
    },

    {
      id: "grover4",
      title: "Grover on four items",
      level: 2,
      prompt: () => T`A list has $N = 4$ items, one of them marked. Grover's algorithm starts in the uniform superposition, then applies the oracle, which flips the sign of the marked item's amplitude, and the diffusion step, which reflects every amplitude about the mean, $a \mapsto 2\bar a - a$. After one iteration, what is the probability of measuring the marked item?`,
      answer: {
        type: "number",
        value: () => 1,
        traps: [{ value: () => 0.25, say: "That's before any iteration." }, { value: () => 0.5, say: "Compute the new amplitudes exactly." }],
      },
      hints: [T`Start with amplitudes $(\tfrac12, \tfrac12, \tfrac12, \tfrac12)$. The oracle makes the marked one $-\tfrac12$.`, T`The mean is now $\tfrac14$. Reflect each amplitude about it.`],
      solution: () => T`The unmarked amplitudes become $2\cdot\tfrac14 - \tfrac12 = 0$ and the marked one $2\cdot\tfrac14 + \tfrac12 = 1$, so the marked item is found with certainty. In the rotation picture $\sin\theta = \tfrac12$, so $\theta = 30°$, and one iteration turns $30°$ into $90°$.`,
      takeaway: "With $N = 4$, one Grover iteration finds the marked item for sure.",
      check: () => ({ value: groverList(4, 1), tol: 1e-9 }),
      followups: [
        {
          id: "grover4-again",
          title: "One more iteration",
          teaser: "Keep going?",
          level: 2,
          prompt: () => T`You run a second iteration anyway. What is the probability of the marked item now?`,
          answer: { type: "number", value: () => 0.25, traps: [{ value: () => 1, say: "Another iteration keeps rotating, past the marked state." }] },
          hints: [T`The state is at $90°$, and another iteration adds $60°$.`],
          solution: () => T`$\sin^2 150° = \tfrac14$. Directly, the amplitudes $(0, 0, 0, 1)$ become $(0, 0, 0, -1)$, then the mean $-\tfrac14$ reflects them to $(-\tfrac12, -\tfrac12, -\tfrac12, \tfrac12)$. Grover's algorithm overshoots.`,
          takeaway: "Grover's success probability oscillates. Stop at the right iteration.",
          check: () => ({ value: groverList(4, 2), tol: 1e-9 }),
        },
      ],
    },

    {
      id: "shorfactor",
      title: "Factoring with an order",
      level: 2,
      gen: (r) => r.pick(SHOR),
      prompt: (p) => T`To factor $n = ${p.n}$, Shor's algorithm picks $a = ${p.a}$ and uses the quantum computer to find the order $r$ of $a$, the smallest $r > 0$ with $a^r \equiv 1 \pmod{${p.n}}$. Then it computes $\gcd(a^{r/2} - 1, n)$. Find $r$ by hand. Which factor of $${p.n}$ does the gcd give?`,
      answer: {
        type: "number", int: true,
        value: (p) => gcd(powMod(p.a, order(p.a, p.n) / 2, p.n) - 1, p.n),
        traps: [{ value: (p) => gcd(powMod(p.a, order(p.a, p.n) / 2, p.n) + 1, p.n), say: T`That's $\gcd(a^{r/2} + 1, n)$, the other factor.` }],
      },
      hints: [
        (p) => T`List the powers of $${p.a}$ mod $${p.n}$ until you reach $1$.`,
        (p) => T`$r = ${order(p.a, p.n)}$, so $a^{r/2} = ${p.a}^{${order(p.a, p.n) / 2}} \equiv ${powMod(p.a, order(p.a, p.n) / 2, p.n)} \pmod{${p.n}}$.`,
      ],
      solution: (p) => {
        const r = order(p.a, p.n), x = powMod(p.a, r / 2, p.n), pw = Array.from({ length: r }, (_, i) => powMod(p.a, i + 1, p.n));
        return T`The powers of $${p.a}$ mod $${p.n}$ are $${pw.join(", ")}$, so $r = ${r}$ and $x = a^{r/2} \equiv ${x}$. Since $x^2 \equiv 1$, $${p.n}$ divides $(x - 1)(x + 1) = ${x - 1}\cdot${x + 1}$ but neither factor alone, so $\gcd(${x - 1}, ${p.n}) = ${gcd(x - 1, p.n)}$ and $\gcd(${x + 1}, ${p.n}) = ${gcd(x + 1, p.n)}$. The classical steps are easy. Finding $r$ for a $2048$-bit $n$ is what needs the quantum computer.`;
      },
      takeaway: T`An even order $r$ with $a^{r/2} \not\equiv -1$ gives factors $\gcd(a^{r/2} \pm 1, n)$.`,
      followups: [
        {
          id: "shorfactor-good",
          title: "How often a random a works",
          teaser: "Not every a helps.",
          level: 2,
          prompt: () => T`For $n = 15$, choose $a$ uniformly from the numbers in $\{1, \dots, 14\}$ coprime to $15$. What is the probability that its order $r$ is even and $a^{r/2} \not\equiv -1 \pmod{15}$?`,
          answer: { type: "number", value: () => 0.75 },
          hints: [T`The candidates are $1, 2, 4, 7, 8, 11, 13, 14$. Find each order.`, T`$a = 1$ has odd order $1$, and $a = 14 \equiv -1$ has order $2$ with $a^1 \equiv -1$.`],
          solution: () => T`The orders are $1, 4, 2, 4, 4, 2, 4, 2$ for $a = 1, 2, 4, 7, 8, 11, 13, 14$. Only $a = 1$ (odd order) and $a = 14$ ($a^{r/2} \equiv -1$) fail, so $6$ of $8$ work, probability $\tfrac34$. For any odd $n$ with $k$ distinct prime factors the failure probability is at most $2^{1-k}$, by the Chinese remainder theorem.`,
          takeaway: "A random a works with probability at least 1/2, so a few tries suffice.",
          check: () => {
            const good = [1, 2, 4, 7, 8, 11, 13, 14].filter((a) => { const r = order(a, 15); return r % 2 === 0 && powMod(a, r / 2, 15) !== 14; }).length;
            return { value: good / 8, tol: 1e-9 };
          },
        },
      ],
    },

    {
      id: "shorsample",
      title: "Reading a period off the QFT",
      level: 2,
      gen: (r) => ({ r: r.pick([6, 10, 12, 15]) }),
      prompt: (p) => T`Shor's algorithm prepares a superposition over $\Z_{60}$ that is periodic with period $r = ${p.r}$, applies the quantum Fourier transform and measures. The outcome is a uniformly random multiple of $60/${p.r} = ${60 / p.r}$. Seeing outcome $m$, you guess that the period is $60/\gcd(m, 60)$. What is the probability that the guess is $${p.r}$?`,
      answer: {
        type: "number",
        value: (p) => phi(p.r) / p.r,
        traps: [{ value: (p) => 1 / p.r, say: "Many multiples work, not just one." }, { value: () => 1, say: T`Outcome $0$, for instance, gives the guess $1$.` }],
      },
      hints: [
        (p) => T`Write $m = k\cdot${60 / p.r}$ with $k$ uniform in $\{0, \dots, ${p.r - 1}\}$. Then $60/\gcd(m, 60) = ${p.r}/\gcd(k, ${p.r})$.`,
        (p) => T`So the guess is right exactly when $\gcd(k, ${p.r}) = 1$.`,
      ],
      solution: (p) => T`The guess is right when $k$ is coprime to $${p.r}$, which happens for $\varphi(${p.r}) = ${phi(p.r)}$ of the $${p.r}$ values, probability $${N(phi(p.r) / p.r, 3)}$. In general $\varphi(r)/r$ is at least about $1/\log\log r$, so a few repetitions find $r$. When $r$ doesn't divide the transform size, continued fractions recover $k/r$ from the measured fraction.`,
      takeaway: T`One sample after the quantum Fourier transform reveals the period with probability $\varphi(r)/r$, where $\varphi$ is Euler's totient function.`,
      check: (p) => { let ok = 0; for (let k = 0; k < p.r; k++) if (60 / gcd(k * (60 / p.r), 60) === p.r) ok++; return { value: ok / p.r, tol: 1e-9 }; },
      followups: [
        {
          id: "shorsample-two",
          title: "Two samples",
          teaser: "Combine two guesses.",
          level: 2,
          prompt: () => T`You take two independent samples and output the least common multiple of the two guesses. What is the probability that this is the true period?`,
          answer: { type: "number", value: (p) => { let ok = 0; for (let a = 0; a < p.r; a++) for (let b = 0; b < p.r; b++) if (gcd(gcd(a, b), p.r) === 1) ok++; return ok / (p.r * p.r); } },
          hints: [(p) => T`The lcm of $${p.r}/\gcd(k_1, ${p.r})$ and $${p.r}/\gcd(k_2, ${p.r})$ is $${p.r}$ exactly when $\gcd(k_1, k_2, ${p.r}) = 1$.`, T`For each prime $q$ dividing the period, both $k_i$ are multiples of $q$ with probability $1/q^2$, independently across primes.`],
          solution: (p) => {
            const ps = [2, 3, 5].filter((q) => p.r % q === 0);
            const v = ps.reduce((s, q) => s * (1 - 1 / (q * q)), 1);
            return T`The answer is $${ps.map((q) => `\\big(1 - \\tfrac1{${q * q}}\\big)`).join("")} = ${N(v, 3)}$, a big improvement on one sample. Combining a handful of samples finds the period with high probability.`;
          },
          takeaway: "Combining samples by lcm finds the period quickly.",
          check: (p) => { let ok = 0; const g = (k) => p.r / gcd(k, p.r); const lcm = (a, b) => (a * b) / gcd(a, b); for (let a = 0; a < p.r; a++) for (let b = 0; b < p.r; b++) if (lcm(g(a), g(b)) === p.r) ok++; return { value: ok / (p.r * p.r), tol: 1e-9 }; },
        },
      ],
    },

    {
      id: "simon",
      title: "Simon's problem, classically",
      level: 2,
      gen: (r) => ({ n: r.pick([40, 64]) }),
      prompt: (p) => T`$f : \{0,1\}^{${p.n}} \to \{0,1\}^{${p.n}}$ satisfies $f(x) = f(x')$ exactly when $x' = x$ or $x' = x\oplus s$, for a hidden $s \ne 0$. A classical algorithm queries uniformly random inputs and looks for a collision, which reveals $s = x\oplus x'$. After about how many queries does the expected number of colliding pairs reach $1$?`,
      answer: {
        type: "number", approx: true,
        value: (p) => Math.sqrt(2 * (2 ** p.n - 1)),
        traps: [
          { value: (p) => 2 ** (p.n / 2), say: T`Count the pairs. $q$ queries give about $q^2/2$ pairs, not $q^2$.` },
          { value: (p) => 2 ** (p.n - 1), say: "Random queries collide much sooner than that, by the birthday bound." },
        ],
      },
      hints: [(p) => T`$q$ queries give $\binom q2 \approx q^2/2$ pairs, and a given pair collides with probability $\frac{1}{2^{${p.n}} - 1}$.`, (p) => T`Set $\frac{q^2}{2}\cdot2^{-${p.n}} = 1$.`],
      solution: (p) => T`$q \approx \sqrt{2\cdot2^{${p.n}}} = 2^{${(p.n + 1) / 2}} \approx ${N(Math.sqrt(2 * (2 ** p.n - 1)), 3)}$. Every classical algorithm, adaptive or not, needs $\Omega(2^{n/2})$ queries, while Simon's algorithm needs about $n$, an exponential separation relative to an oracle.`,
      takeaway: T`Classically, Simon's problem costs about $2^{n/2}$ queries, by the birthday bound.`,
      followups: [
        {
          id: "simon-runs",
          title: "The quantum side",
          teaser: "How many runs of Simon's algorithm?",
          level: 2,
          prompt: (p) => T`Each run of Simon's algorithm returns a uniformly random $y$ with $y\cdot s = 0$, a uniform element of a space of dimension $${p.n - 1}$ over $\F_2$. You need $${p.n - 1}$ linearly independent ones. What is the expected number of runs?`,
          answer: { type: "number", approx: true, value: (p) => { let e = 0; for (let m = 1; m <= p.n - 1; m++) e += 1 / (1 - 2 ** -m); return e; } },
          hints: [T`With $j$ independent vectors in hand, a new uniform vector of an $m$-dimensional space falls outside their span with probability $1 - 2^{j - m}$.`, T`So the expected number is $\sum_{d=1}^{m}\frac{1}{1 - 2^{-d}} = m + \sum_{d=1}^m\frac{1}{2^d - 1}$, and $\sum_{d\ge1}\frac{1}{2^d - 1} \approx 1.61$.`],
          solution: (p) => T`About $${p.n - 1} + 1.61 \approx ${N(p.n + 0.607, 3)}$ runs. Each is one query, so Simon's algorithm finds $s$ with about $n$ queries and polynomial time.`,
          takeaway: T`Simon's algorithm needs $n + O(1)$ runs on average.`,
        },
      ],
    },

    {
      id: "gatecount",
      title: "How many gates make a rotation?",
      level: 2,
      gen: (r) => r.pick([{ e: 3, g: 2 }, { e: 6, g: 2 }, { e: 3, g: 8 }]),
      prompt: (p) => T`Every one-qubit gate must be approximated to within $\eps = 10^{-${p.e}}$ by a product of $L$ gates, each chosen from a fixed set of $${p.g}$ gates${p.g === 2 ? T`, say $H$ and $T$` : ""}. By counting how many different products there are, and how many balls of radius $\eps$ it takes to cover the one-qubit gates, a $3$-dimensional space, at least about how large must $L$ be?`,
      answer: {
        type: "number", approx: true, tol: 0.05,
        value: (p) => (3 * p.e * Math.log2(10)) / Math.log2(p.g),
        traps: [{ value: (p) => (p.e * Math.log2(10)) / Math.log2(p.g), say: T`The space is $3$-dimensional, so covering it at scale $\eps$ takes about $(1/\eps)^3$ balls, not $1/\eps$.` }],
      },
      hints: [(p) => T`There are at most $${p.g}^L$ products of length $L$.`, T`Covering a $3$-dimensional space at scale $\eps$ takes about $(1/\eps)^3$ balls, and each product can serve as the centre of only one.`],
      solution: (p) => T`You need $${p.g}^L \gtrsim 10^{${3 * p.e}}$, so $L \gtrsim \frac{${3 * p.e}\log_2 10}{\log_2 ${p.g}} \approx ${N((3 * p.e * Math.log2(10)) / Math.log2(p.g), 3)}$. So $\Omega(\log(1/\eps))$ gates are necessary. Solovay–Kitaev gets within a power, $O(\log^c(1/\eps))$, for any universal gate set, and for $H$ and $T$ the number-theoretic algorithm of Ross and Selinger uses about $3\log_2(1/\eps)$ $T$ gates, essentially matching this count.`,
      takeaway: T`Approximating a one-qubit gate to $\epsilon$ needs $\Omega(\log\frac1\epsilon)$ gates, by counting, and Solovay–Kitaev gives polylog.`,
    },

    {
      id: "groverwrong",
      title: "Grover with the wrong count",
      level: 3,
      prompt: () => T`You run Grover's algorithm on $N = 2^{20}$ items for the $804 \approx \frac\pi4\sqrt N$ iterations that are optimal for one marked item. In fact $4$ items are marked. What is the probability of measuring a marked item?`,
      answer: {
        type: "number", abs: 0.01,
        value: () => groverSuccess(2 ** 20, 4, 804),
        traps: [
          { value: () => 1, say: "More marked items speed up the rotation, so it overshoots." },
          { value: () => 0.5, say: T`Find the angle. With $4$ marked items, $\theta$ doubles.` },
        ],
      },
      hints: [T`With $M$ marked items, $\sin\theta = \sqrt{M/N}$, so for small angles $\theta$ doubles when $M$ goes from $1$ to $4$.`, T`After $k$ iterations the success probability is $\sin^2((2k+1)\theta)$. With twice the angle, the state has turned about $180°$ instead of $90°$.`],
      solution: () => T`The state ends up at about $(2\cdot804 + 1)\cdot\frac{2}{1024} \approx 3.1426$ radians, almost exactly $\pi$, so the success probability is about $10^{-6}$. Four times as many solutions made the search fail. When $M$ is unknown, the fix is to choose the number of iterations at random from a growing range (Boyer, Brassard, Høyer and Tapp), or to estimate $M$ first with amplitude estimation.`,
      takeaway: "Grover's algorithm overshoots when more items are marked than assumed. Its success isn't monotone.",
      check: () => ({ value: groverReflect(2 ** 20, 4, 804), abs: 1e-6 }),
      followups: [
        {
          id: "groverwrong-two",
          title: "Two marked items",
          teaser: "Somewhere in between.",
          level: 2,
          prompt: () => T`Same run, but $2$ items are marked. What is the probability of measuring a marked item?`,
          answer: { type: "number", approx: true, value: () => groverSuccess(2 ** 20, 2, 804) },
          hints: [T`$\theta$ grows by $\sqrt2$, so the final angle is about $\sqrt2\cdot90° \approx 127°$.`],
          solution: () => T`About $\sin^2 127° \approx ${N(groverSuccess(2 ** 20, 2, 804), 2)}$, worse than it should be but not a disaster. The success probability depends on $M$ through $\sin^2\big(\frac\pi2\sqrt M\big)$ for this fixed iteration count.`,
          takeaway: "With a fixed iteration count, success depends sharply on the number of marked items.",
          check: () => ({ value: groverReflect(2 ** 20, 2, 804), tol: 1e-6 }),
        },
      ],
    },

    {
      id: "collision",
      title: "Finding a collision faster than search",
      level: 2,
      prompt: () => T`A function on $N = 10^9$ inputs is two-to-one, and you want a collision. A quantum strategy queries $k$ random inputs classically and stores their outputs, then runs Grover's search over the other inputs for one whose output is already stored. Roughly which $k$ minimizes the total number of queries?`,
      answer: {
        type: "number", approx: true,
        value: () => 1000,
        traps: [{ value: () => Math.sqrt(1e9), say: "That's the classical birthday bound. Balance the two parts." }],
      },
      hints: [
        T`Each stored output has exactly one other preimage, so about $k$ of the $N$ inputs are marked for the search.`,
        T`Grover finds one of $k$ marked items among $N$ in about $\sqrt{N/k}$ queries. Balance that against the $k$ classical queries.`,
        T`$k = \sqrt{N/k}$ gives $k^{3/2} = \sqrt N$, so $k = N^{1/3}$.`,
      ],
      solution: () => T`$k = N^{1/3} = 1000$, for about $2000$ queries in total, against about $\sqrt N \approx 31{,}600$ classically. This is the algorithm of Brassard, Høyer and Tapp, and Aaronson and Shi proved $\Omega(N^{1/3})$ is optimal. Finding a collision is quantumly easier than search, $N^{1/3}$ against $\sqrt N$, which matters for hash functions.`,
      takeaway: T`Quantum collision finding takes $N^{1/3}$ queries, and that's optimal.`,
    },
  ],
};
