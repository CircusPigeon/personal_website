import { fmt } from "../format.js?v=4e31681f51bf";
import { chart } from "../plot.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;

const NN = 32;
const PRESETS = {
  cos3: { label: "cosine, frequency 3", f: (x) => Math.cos((2 * Math.PI * 3 * x) / NN) },
  tones: { label: "two cosines, 3 and 8", f: (x) => Math.cos((2 * Math.PI * 3 * x) / NN) + 0.5 * Math.cos((2 * Math.PI * 8 * x) / NN) },
  box4: { label: "box of width 4", f: (x) => (x < 4 ? 1 : 0) },
  box8: { label: "box of width 8", f: (x) => (x < 8 ? 1 : 0) },
  box16: { label: "box of width 16", f: (x) => (x < 16 ? 1 : 0) },
  comb4: { label: "every 4th point", f: (x) => (x % 4 === 0 ? 1 : 0) },
  comb8: { label: "every 8th point", f: (x) => (x % 8 === 0 ? 1 : 0) },
  spike: { label: "a single spike", f: (x) => (x === 0 ? 1 : 0) },
  const: { label: "constant", f: () => 1 },
  noisy: { label: "cosine plus noise", f: null },
};

// O(N^2) is plenty for N = 32
function dft(f) {
  const N = f.length, re = new Array(N).fill(0), im = new Array(N).fill(0);
  for (let k = 0; k < N; k++) for (let x = 0; x < N; x++) {
    const t = (2 * Math.PI * k * x) / N;
    re[k] += f[x] * Math.cos(t);
    im[k] -= f[x] * Math.sin(t);
  }
  return { re, im, mag: re.map((r, k) => Math.hypot(r, im[k])) };
}

const nextPow2 = (m) => 2 ** Math.ceil(Math.log2(m));
const bin4 = (x) => x.toString(2).padStart(4, "0");
const bitrev4 = (x) => parseInt(bin4(x).split("").reverse().join(""), 2);
const comma = (x) => x.toLocaleString("en-US").replace(/,/g, "{,}");

export default {
  id: "dft",
  name: "The discrete Fourier transform & FFT",
  short: "DFT & FFT",
  area: "four",
  blurb: T`Fourier analysis on the cyclic group, the convolution theorem, the $O(N\log N)$ algorithm, and fast polynomial multiplication.`,
  seeAlso: ["fourier", "smallbias", "sums"],
  learn: {
    intro: T`For a function $f : \Z_N \to \mathbb{C}$ on the integers mod $N$, let $\omega = e^{2\pi i/N}$ and define
    $$\hat f(k) = \sum_{x=0}^{N-1} f(x)\,\omega^{-kx},$$
    and recover $f$ with the inverse transform
    $$f(x) = \frac1N\sum_{k=0}^{N-1}\hat f(k)\,\omega^{kx}.$$
    The functions $x \mapsto \omega^{kx}$ are the **characters** of $\Z_N$, waves that wind around the circle $k$ times. They are orthogonal, so $\hat f(k)$ measures how much of frequency $k$ is in $f$, and the second formula rebuilds $f$ from its frequencies.

    The transform turns **convolution** $(f * g)(x) = \sum_y f(y)\,g(x - y)$ into pointwise multiplication, $\widehat{f * g} = \hat f\cdot\hat g$. For example, convolving the coefficient list $(1, 1)$ of $1 + x$ with itself gives $(1, 2, 1)$, the coefficients of $(1 + x)^2$. Convolution is what happens when you multiply polynomials, add independent random variables or slide a pattern along a string, so all of those become cheap once the transform is cheap.

    Computing all $N$ values of $\hat f$ directly takes $N^2$ operations. The **fast Fourier transform** does it in $O(N\log N)$ by splitting $f$ into its even and odd positions, transforming each half, and combining them. That one algorithm is behind fast multiplication of polynomials and integers, signal processing, and much more.`,
    facts: [
      { name: "Convolution theorem", tex: T`$$\widehat{f * g}(k) = \hat f(k)\,\hat g(k)$$`, when: T`Convolution on $\Z_N$ is cyclic. For ordinary (linear) convolution, pad with zeros so nothing wraps around.` },
      { name: "Parseval", tex: T`$$\sum_x |f(x)|^2 = \frac1N\sum_k|\hat f(k)|^2$$`, when: T`With this normalization the $1/N$ sits on the frequency side. Other books split it as $1/\sqrt N$ on each side.` },
      { name: "Shift and modulation", tex: T`$$f(x - s) \;\longmapsto\; \omega^{-ks}\hat f(k), \qquad \omega^{ax}f(x) \;\longmapsto\; \hat f(k - a)$$`, when: T`Shifting $f$ only changes phases, so $|\hat f|$ is shift-invariant. Multiplying by a wave shifts the spectrum.` },
      { name: "The FFT", tex: T`$$T(N) = 2\,T(N/2) + O(N) = O(N\log N), \qquad \tfrac N2\log_2 N \text{ butterflies}$$`, when: "For $N$ a power of $2$. Each butterfly combines one even-half value and one odd-half value with one multiplication by a root of unity." },
      { name: "Uncertainty principle", tex: T`$$|\mathrm{supp}\,f| \cdot |\mathrm{supp}\,\hat f| \ge N$$`, when: T`For nonzero $f$, where $\mathrm{supp}\,f$ is the set of points where $f$ isn't zero. Equality holds for indicators of subgroups, such as the multiples of $d$ when $d$ divides $N$.` },
    ],
    sections: [
      {
        title: "Worked example, a transform of length 4",
        body: T`Take $N = 4$, so $\omega = i$ and $\omega^{-k x} = (-i)^{kx}$. For $f = (1, 1, 0, 0)$,
        <ul>
          <li>$\hat f(0) = 1 + 1 = 2$, the sum of the values.</li>
          <li>$\hat f(1) = 1 + 1\cdot(-i) = 1 - i$.</li>
          <li>$\hat f(2) = 1 + 1\cdot(-1) = 0$. Frequency $2$ alternates signs, $(+1, -1, +1, -1)$, and $f$ is balanced against it.</li>
          <li>$\hat f(3) = 1 + 1\cdot i = 1 + i$, the complex conjugate of $\hat f(1)$, as it must be for real $f$.</li>
        </ul>
        Parseval checks out, since $\sum|f|^2 = 2$ and $\tfrac14(4 + 2 + 0 + 2) = 2$. A handy shortcut is that $\hat f(0)$ is always the sum of the values and $\hat f(N/2)$ is the alternating sum.`,
      },
      {
        title: T`Why roots of unity`,
        body: T`The discrete Fourier transform of $(f_0, \dots, f_{N-1})$ is $\hat f(k) = \sum_jf_j\omega^{-jk}$ with $\omega = e^{2\pi i/N}$. A better way to see it is as evaluation. Treat the $f_j$ as the coefficients of a polynomial $f(x) = \sum_jf_jx^j$. Then the transform evaluates $f$ at the $N$ points $\omega^{-k}$, the $N$-th roots of unity.

        Those points are chosen for two properties. First, their powers cancel. For $k \ne 0$, $\sum_{j<N}\omega^{jk} = \frac{\omega^{kN} - 1}{\omega^k - 1} = 0$, which you can picture as $N$ arrows spaced evenly around a circle. So the vectors $(\omega^{jk})_j$ are orthogonal, and the transform is inverted by nearly the same formula, $f_j = \frac1N\sum_k\hat f(k)\omega^{jk}$.

        Second, squaring them gives half as many points. Squaring the $N$-th roots of unity gives the $\frac N2$-th roots, each one twice. That's what makes the FFT's recursion work, because the two half-size problems need evaluation at only half as many points. Arbitrary points have no such structure, and evaluating at them would take $N^2$ steps.

        As for what it means, $\hat f(k)$ measures how much of the pure wave $\omega^{jk}$ is in the signal, where $k$ is the number of cycles the wave makes along the sequence.`,
      },
      {
        title: "How the FFT works",
        body: T`Split $f$ into even positions $e(y) = f(2y)$ and odd positions $o(y) = f(2y + 1)$, each of length $N/2$. Since $\omega^2$ is a primitive $(N/2)$-th root of unity, meaning its powers give all of them,
        $$\hat f(k) = \hat e(k) + \omega^{-k}\,\hat o(k), \qquad \hat f\big(k + \tfrac N2\big) = \hat e(k) - \omega^{-k}\,\hat o(k).$$
        So two transforms of length $N/2$, plus $N/2$ multiplications by $\omega^{-k}$ (each one used twice, with a plus and a minus sign), give the transform of length $N$. This pair of outputs is a **butterfly**. Recursing gives $\log_2 N$ levels of $N/2$ butterflies each.

        For $N = 1024$ that is $512 \cdot 10 = 5120$ butterflies, against about a million multiplications for the direct formula.`,
      },
      {
        title: "Multiplying polynomials",
        body: T`A polynomial of degree $d$ is determined by its values at $d + 1$ points. To multiply $a(x)$ of degree $d_1$ by $b(x)$ of degree $d_2$,
        <ul>
          <li>pad both coefficient lists with zeros to a length $N \ge d_1 + d_2 + 1$, a power of $2$,</li>
          <li>evaluate both at the $N$-th roots of unity with two FFTs (evaluating at $\omega^{-k}$ is exactly $\hat a(k)$),</li>
          <li>multiply the values pointwise, and</li>
          <li>interpolate with one inverse FFT.</li>
        </ul>
        That's $O(N\log N)$ instead of $O(d_1 d_2)$. Integers work the same way, with digits as coefficients, followed by carrying.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Wraparound.</b> The DFT computes cyclic convolution. Without enough zero padding, the coefficient of $x^{j+N}$ gets added to the coefficient of $x^j$.</li>
          <li><b>Conventions.</b> Books differ on the sign in the exponent and on where the $\tfrac1N$ goes. Pick one and stay with it.</li>
          <li><b>Real inputs.</b> For real $f$, $\hat f(N - k)$ is the conjugate of $\hat f(k)$, so a cosine at frequency $a$ shows up at both $k = a$ and $k = N - a$.</li>
          <li><b>Rounding.</b> Floating-point FFTs give products with small errors. For integer multiplication, round at the end, and make sure the coefficients stay small enough for the precision.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Time and frequency",
      caption: T`Pick a signal on $\Z_{32}$. The left chart is $f(x)$ and the right one is $|\hat f(k)|$. A cosine becomes two spikes, at $k$ and $32 - k$. A narrow box has a wide spectrum and a wide box a narrow one. A comb with spacing $d$ becomes a comb with spacing $32/d$, which makes the uncertainty principle an equality. Shifting the signal changes only the phases, so the magnitudes stay put.`,
      mount(el) {
        let key = "box8", shift = 0, noise = [];
        const fresh = () => { noise = Array.from({ length: NN }, () => 0.6 * (Math.random() - 0.5)); };
        fresh();
        controls(el, [
          { id: "sig", type: "select", label: "signal", options: Object.entries(PRESETS).map(([k, v]) => [k, v.label]), value: key },
          { id: "s", type: "range", label: "shift by", min: 0, max: NN - 1, value: 0 },
        ], (v, id) => { if (id === "sig") { key = v.sig; if (key === "noisy") fresh(); } shift = v.s; draw(); });
        const row = div(el, "viz-row");
        const left = div(row, ""), right = div(row, "");
        div(left, "viz-caption", "f(x)");
        const c1 = chart(left, { height: 210, x: { min: -0.6, max: NN - 0.4, int: true }, y: { min: -1.6, max: 1.6 }, series: [] });
        div(right, "viz-caption", "|f̂(k)|");
        const c2 = chart(right, { height: 210, x: { min: -0.6, max: NN - 0.4, int: true }, y: { min: 0, max: 32 }, series: [] });
        const st = stats(el, [{ id: "sf", label: "Support of f" }, { id: "sh", label: "Support of f̂" }, { id: "prod", label: "Product, at least 32" }, { id: "pars", label: "Σ|f|² and (1/N)Σ|f̂|²" }]);
        function draw() {
          const g = PRESETS[key].f || ((x) => Math.cos((2 * Math.PI * 4 * x) / NN) + noise[x]);
          const f = Array.from({ length: NN }, (_, x) => g((((x - shift) % NN) + NN) % NN));
          const { mag } = dft(f);
          const top = Math.max(...mag);
          c1.update({ y: { min: Math.min(-0.2, ...f) * 1.15, max: Math.max(0.2, ...f) * 1.15 }, series: [{ label: "f", color: "var(--s1)", type: "bars", step: 1, data: f.map((v, x) => [x, v]) }] });
          c2.update({ y: { min: 0, max: top * 1.12 || 1 }, series: [{ label: "|f̂|", color: "var(--a-four)", type: "bars", step: 1, data: mag.map((v, k) => [k, v]) }] });
          const sf = f.filter((v) => Math.abs(v) > 1e-9).length, sh = mag.filter((v) => v > 1e-6).length;
          st.update({
            sf: String(sf), sh: String(sh), prod: String(sf * sh),
            pars: `${fmt(f.reduce((s, v) => s + v * v, 0), 3)} and ${fmt(mag.reduce((s, v) => s + v * v, 0) / NN, 3)}`,
          });
        }
        draw();
      },
    },
    thumbs: [
      T`Convolution in one domain is multiplication in the other. When you see a sum over $y$ of $f(y)\,g(x - y)$, think of the Fourier transform.`,
      T`$\hat f(0)$ is the sum of $f$, and $\hat f(N/2)$ is the alternating sum. Both are quick sanity checks.`,
      T`Narrow in one domain means wide in the other. A spike has a flat spectrum, and a constant has a single spike at $k = 0$.`,
      T`Periodic structure with period $d$ shows up as peaks at multiples of $N/d$. That's how Shor's algorithm finds periods.`,
    ],
    uses: [
      T`<b>Fast multiplication.</b> Polynomials of degree $n$ in $O(n\log n)$, and $n$-bit integers in $O(n\log n)$ bit operations by Harvey and van der Hoeven.`,
      T`<b>String matching with wildcards.</b> Matching a pattern with don't-care symbols against a text reduces to a few convolutions, so $O(n\log n)$.`,
      T`<b>Sums of random variables.</b> The distribution of a sum of independent integer variables is a convolution, so many-fold sums are fast to compute.`,
      T`<b>Signals and compression.</b> Filtering, spectral analysis, and the discrete cosine transform inside JPEG and MP3.`,
      T`<b>Quantum algorithms.</b> The quantum Fourier transform is the heart of Shor's factoring algorithm, which finds the period of $x \mapsto a^x \bmod n$.`,
    ],
    refs: [
      { title: "Introduction to Algorithms", by: "Thomas Cormen, Charles Leiserson, Ronald Rivest and Clifford Stein", year: 2022, note: T`The chapter on polynomials and the FFT develops the transform as evaluation at roots of unity, with the butterfly circuit.` },
      { title: "Algorithms", by: "Sanjoy Dasgupta, Christos Papadimitriou and Umesh Vazirani", year: 2006, note: T`Chapter 2 ends with a clear, short derivation of the FFT for polynomial multiplication.` },
    ],
  },

  problems: [
    {
      id: "dft4",
      title: "The middle frequency",
      level: 1,
      gen: (r) => {
        const v = Array.from({ length: 4 }, () => r.int(0, 6));
        if (v[0] - v[1] + v[2] - v[3] === v[0] + v[1] + v[2] + v[3]) v[1] = v[1] + 1;
        return { v };
      },
      prompt: (p) => T`On $\Z_4$, let $f = (${p.v.join(", ")})$, meaning $f(0) = ${p.v[0]}$, $f(1) = ${p.v[1]}$ and so on. Using $\hat f(k) = \sum_x f(x)\,\omega^{-kx}$ with $\omega = i$, what is $\hat f(2)$?`,
      answer: {
        type: "number", int: true, value: (p) => p.v[0] - p.v[1] + p.v[2] - p.v[3],
        traps: [{ value: (p) => p.v[0] + p.v[1] + p.v[2] + p.v[3], say: T`That's $\hat f(0)$, the plain sum.` }],
      },
      hints: [T`$\omega^{-2x} = i^{-2x} = (-1)^x$.`],
      solution: (p) => T`$\omega^{-2x} = (-1)^x$, so $\hat f(2) = ${p.v[0]} - ${p.v[1]} + ${p.v[2]} - ${p.v[3]} = ${p.v[0] - p.v[1] + p.v[2] - p.v[3]}$, the alternating sum. Frequency $N/2$ is the fastest wave there is, flipping sign at every step.`,
      takeaway: T`$\hat f(0)$ is the sum and $\hat f(N/2)$ is the alternating sum.`,
      followups: [
        {
          id: "dft4-one",
          title: "The first frequency",
          teaser: "Now with a complex answer.",
          level: 1,
          prompt: (p) => T`For the same $f = (${p.v.join(", ")})$, what is $|\hat f(1)|^2$?`,
          answer: { type: "number", int: true, value: (p) => (p.v[0] - p.v[2]) ** 2 + (p.v[3] - p.v[1]) ** 2 },
          hints: [T`$\omega^{-x}$ takes the values $1, -i, -1, i$ for $x = 0, 1, 2, 3$.`, (p) => T`So $\hat f(1) = (${p.v[0]} - ${p.v[2]}) + i\,(${p.v[3]} - ${p.v[1]})$.`],
          solution: (p) => T`$\hat f(1) = ${p.v[0]} - ${p.v[1]}i - ${p.v[2]} + ${p.v[3]}i = ${p.v[0] - p.v[2]} ${p.v[3] - p.v[1] < 0 ? "-" : "+"} ${Math.abs(p.v[3] - p.v[1])}i$, so $|\hat f(1)|^2 = ${(p.v[0] - p.v[2]) ** 2} + ${(p.v[3] - p.v[1]) ** 2} = ${(p.v[0] - p.v[2]) ** 2 + (p.v[3] - p.v[1]) ** 2}$.`,
          takeaway: T`For $N = 4$, $\hat f(1) = (f(0) - f(2)) + i\,(f(3) - f(1))$.`,
        },
        {
          id: "dft4-parseval",
          title: "All four at once",
          teaser: "Parseval without computing every coefficient.",
          level: 1,
          prompt: (p) => T`For the same $f$, what is $\sum_{k=0}^{3}|\hat f(k)|^2$?`,
          answer: {
            type: "number", int: true, value: (p) => 4 * p.v.reduce((s, x) => s + x * x, 0),
            traps: [{ value: (p) => p.v.reduce((s, x) => s + x * x, 0), say: T`With this normalization Parseval has a factor of $N$.` }],
          },
          hints: [T`$\sum_k|\hat f(k)|^2 = N\sum_x|f(x)|^2$.`],
          solution: (p) => T`By Parseval, $\sum_k|\hat f(k)|^2 = 4\sum_x f(x)^2 = 4 \cdot ${p.v.reduce((s, x) => s + x * x, 0)} = ${4 * p.v.reduce((s, x) => s + x * x, 0)}$. The factor $4$ is $N$, because the characters $\omega^{kx}$ each have squared length $N$.`,
          takeaway: T`$\sum|\hat f|^2 = N\sum|f|^2$ with the unnormalized transform.`,
        },
      ],
    },

    {
      id: "bitrev",
      title: "Where does each entry end up?",
      level: 2,
      gen: (r) => ({ x: r.pick([1, 2, 3, 5, 7, 11, 12, 13]) }),
      prompt: (p) => T`A radix-$2$ FFT of length $N = 16$ splits $f(0), \dots, f(15)$ into the even-indexed entries and the odd-indexed entries, keeping the even ones first. It splits each half the same way, by even and odd position within that half, until single entries are left. Counting positions from $0$, where in the final order does $f(${p.x})$ end up?`,
      answer: {
        type: "number", int: true, value: (p) => bitrev4(p.x),
        traps: [{ value: (p) => p.x, say: "That's where it started. Each split moves it." }],
      },
      hints: [
        T`The first split puts $f(x)$ in the first half exactly when $x$ is even. So the lowest bit of $x$ decides the highest bit of the position.`,
        T`Inside the even half, $f(2j)$ sits at index $j$. So the next bit of $x$ decides the next bit of the position, and so on.`,
        (p) => T`Write $${p.x} = ${bin4(p.x)}_2$ and read its bits backwards.`,
      ],
      solution: (p) => T`Each split reads the lowest remaining bit of the index and turns it into the next bit of the position, from the top down. So the position is the index with its $4$ bits reversed, and $${p.x} = ${bin4(p.x)}_2$ lands at $${bin4(bitrev4(p.x))}_2 = ${bitrev4(p.x)}$. This is the bit-reversal permutation. An iterative FFT puts its input in this order first, so that every butterfly can then work in place on neighbouring blocks.`,
      takeaway: "The recursion of the FFT reads its input in bit-reversed order.",
      followups: [
        {
          id: "bitrev-fixed",
          title: "Entries that stay put",
          teaser: "Which indices does the reversal leave alone?",
          level: 1,
          prompt: () => T`Still with $N = 16$, how many of the entries $f(0), \dots, f(15)$ end up in the same position they started in?`,
          answer: { type: "number", int: true, value: () => 4, traps: [{ value: () => 2, say: T`$0000_2$ and $1111_2$ aren't the only ones.` }] },
          hints: [T`$f(x)$ stays put when the $4$ bits of $x$ read the same backwards.`, T`Such a pattern is fixed by its first two bits.`],
          solution: () => T`$f(x)$ stays put exactly when $x$ is a palindrome in binary. A $4$-bit palindrome is determined by its first two bits, so there are $2^2 = 4$ of them, namely $0$, $6 = 0110_2$, $9 = 1001_2$ and $15$. For $N = 2^e$ there are $2^{\lceil e/2\rceil}$.`,
          takeaway: "Bit reversal fixes exactly the indices whose binary digits form a palindrome.",
        },
        {
          id: "bitrev-pad",
          title: "Padding to a power of two",
          teaser: "Why can't you just add zeros?",
          level: 2,
          prompt: () => T`You want the length-$1000$ DFT of some data, so you pad it with $24$ zeros and run a radix-$2$ FFT of length $1024$. What do the $1024$ outputs give you?`,
          answer: {
            type: "choice",
            options: () => [T`A transform at the frequencies $k/1024$, which are not the frequencies $k/1000$ you wanted`, T`The $1000$ values you wanted, followed by $24$ zeros`, T`The $1000$ values you wanted, each multiplied by $1000/1024$`, T`The $1000$ values you wanted, with the last $24$ wrapped around`],
            correct: () => 0,
            why: [null, "The extra zeros are in the input. They don't turn into zeros in the output.", "It isn't a rescaling. Every output is a sum against a different wave.", "Wraparound comes from a length that's too short, and this one is longer."],
          },
          hints: [T`The length-$1024$ transform sums $f(x)\,e^{-2\pi i kx/1024}$. The length-$1000$ one sums $f(x)\,e^{-2\pi i kx/1000}$.`],
          solution: () => T`The padded transform is $\sum_{x<1000} f(x)\,e^{-2\pi i kx/1024}$, so it measures the data against waves of frequency $k/1024$ cycles per sample. The DFT you wanted uses $k/1000$. These are two different samplings of the same smooth curve, and they agree only at the $8$ frequencies that are multiples of $1/8$. Padding is fine for convolution, where only the product of two transforms matters, but to get a DFT of length $1000$ itself you need an FFT that handles the factors $2^3 \cdot 5^3$, or Bluestein's trick.`,
          takeaway: T`Zero-padding changes the frequency grid. It is right for convolution but not for computing a DFT of a given length.`,
        },
      ],
    },

    {
      id: "polymul",
      title: "How long should the FFT be?",
      level: 2,
      gen: (r) => r.pick([{ a: 100, b: 60 }, { a: 300, b: 200 }, { a: 63, b: 64 }, { a: 1000, b: 24 }]),
      prompt: (p) => T`You multiply a polynomial of degree $${p.a}$ by one of degree $${p.b}$ using FFTs, padding both to the same length $N$, a power of $2$. What is the smallest $N$ that avoids wraparound?`,
      answer: {
        type: "number", int: true, value: (p) => nextPow2(p.a + p.b + 1),
        traps: [
          { value: (p) => nextPow2(Math.max(p.a, p.b) + 1), say: "The product has higher degree than either factor." },
          { value: (p) => nextPow2(p.a + p.b), say: T`A polynomial of degree $d$ has $d + 1$ coefficients.` },
        ],
      },
      hints: [(p) => T`The product has degree $${p.a + p.b}$, so how many coefficients?`],
      solution: (p) => T`The product has degree $${p.a} + ${p.b} = ${p.a + p.b}$, so $${p.a + p.b + 1}$ coefficients, and the smallest power of $2$ that is at least $${p.a + p.b + 1}$ is $${nextPow2(p.a + p.b + 1)}$.${p.a + p.b + 1 === nextPow2(p.a + p.b + 1) ? " It fits exactly, with no room to spare." : ""}${p.a + p.b + 1 === 1025 ? " Here it's easy to be off by one, since 1024 is one short." : ""}`,
      takeaway: T`Pad to at least $d_1 + d_2 + 1$, the number of coefficients of the product.`,
      followups: [
        {
          id: "polymul-wrap",
          title: "Too short",
          teaser: "What goes wrong without padding?",
          level: 2,
          prompt: () => T`If you use a length $N$ smaller than the number of coefficients of the product, what do you get?`,
          answer: {
            type: "choice",
            options: () => [T`Each coefficient of $x^j$ has the coefficient of $x^{j+N}$ (and of $x^{j+2N}, \dots$) added to it`, "The top coefficients are cut off and the rest are correct", "The FFT fails to run", "Random noise in every coefficient"],
            correct: () => 0,
            why: [null, "Nothing is lost. The high coefficients fold back onto the low ones.", "It runs fine and returns the cyclic convolution.", "The error is exact and structured, not random."],
          },
          hints: [T`At an $N$-th root of unity, $x^N = 1$.`],
          solution: () => T`At the $N$-th roots of unity $x^N = 1$, so $x^{j+N}$ and $x^j$ take the same values and can't be told apart. The result is the product reduced mod $x^N - 1$, the cyclic convolution, in which each high coefficient wraps around onto a low one.`,
          takeaway: T`The DFT multiplies polynomials mod $x^N - 1$.`,
        },
        {
          id: "polymul-digits",
          title: "Big integers",
          teaser: "How large can the coefficients get?",
          level: 2,
          prompt: () => T`To multiply two $1000$-digit numbers, write each as a polynomial with its decimal digits as coefficients and multiply the polynomials before carrying. What is the largest a coefficient of the product can be?`,
          answer: { type: "number", int: true, value: () => 81000, traps: [{ value: () => 81, say: "Each coefficient of the product sums many digit products." }, { value: () => 9000, say: "The products are digit times digit, up to 81 each." }] },
          hints: [T`The middle coefficient sums $1000$ products of two digits.`],
          solution: () => T`The coefficient of $x^{999}$ is $\sum_{j} a_j b_{999-j}$, a sum of $1000$ products of two digits, each at most $81$. So it can be as large as $81{,}000$. Floating-point FFTs have to get every coefficient right to within $\tfrac12$ before rounding, which limits how many digits can share a coefficient.`,
          takeaway: "Before carrying, product coefficients can reach (number of terms) × 81.",
        },
      ],
    },

    {
      id: "conv",
      title: "Two dice as a convolution",
      level: 1,
      gen: (r) => ({ x: r.int(2, 8) }),
      prompt: (p) => T`On $\Z_{16}$, let $f$ be the indicator of $\{0, 1, 2, 3, 4, 5\}$. What is $(f * f)(${p.x})$, where $(f * g)(x) = \sum_y f(y)\,g(x - y)$?`,
      answer: { type: "number", int: true, value: (p) => Math.min(p.x + 1, 11 - p.x) },
      hints: [(p) => T`$(f * f)(${p.x})$ counts pairs $(y, z)$ with $y, z \in \{0, \dots, 5\}$ and $y + z = ${p.x}$.`],
      solution: (p) => T`It counts the pairs of values in $\{0, \dots, 5\}$ that add to $${p.x}$, and there are $${Math.min(p.x + 1, 11 - p.x)}$. This is the number of ways two dice show a total of $${p.x + 2}$. No wraparound happens, since the largest sum is $10 < 16$.`,
      visual: (el, p) => chart(el, {
        height: 200,
        x: { min: -0.6, max: 15.6, int: true, label: "x" },
        y: { min: 0, max: 7 },
        series: [{ label: "(f ∗ f)(x)", color: "var(--a-four)", type: "bars", step: 1, data: Array.from({ length: 16 }, (_, x) => [x, x <= 10 ? Math.min(x + 1, 11 - x) : 0]) }],
        marks: [{ type: "vline", x: p.x, color: "var(--s2)", dash: "3 3" }],
      }),
      takeaway: "The distribution of a sum of independent variables is the convolution of their distributions.",
      followups: [
        {
          id: "conv-hat",
          title: "The transform of the convolution",
          teaser: T`Check the convolution theorem at $k = 0$.`,
          level: 1,
          prompt: () => T`What is $\widehat{f * f}(0)$?`,
          answer: { type: "number", int: true, value: () => 36, traps: [{ value: () => 6, say: T`That's $\hat f(0)$. The convolution theorem squares it.` }] },
          hints: [T`$\widehat{f * f}(0) = \hat f(0)^2$, and $\hat f(0)$ is the sum of $f$.`],
          solution: () => T`$\hat f(0) = 6$, so $\widehat{f * f}(0) = 6^2 = 36$. Directly, it's the sum of $f * f$, which counts all $6 \cdot 6$ pairs.`,
          takeaway: T`At $k = 0$ the convolution theorem says the total of $f * g$ is the total of $f$ times the total of $g$.`,
        },
        {
          id: "conv-wrap",
          title: "A smaller circle",
          teaser: T`The same convolution on $\Z_8$.`,
          level: 2,
          prompt: () => T`Now work on $\Z_8$ instead, with $f$ still the indicator of $\{0, \dots, 5\}$. What is $(f * f)(1)$?`,
          answer: { type: "number", int: true, value: () => 4, traps: [{ value: () => 2, say: T`On $\Z_8$, sums of $9$ also count, since $9 \equiv 1$.` }] },
          hints: [T`Mod $8$, which ordinary sums of two values in $\{0, \dots, 5\}$ are $\equiv 1$?`],
          solution: () => T`Mod $8$, the sums $1$ and $9$ both count. Sum $1$ comes from $(0, 1)$ and $(1, 0)$, and sum $9$ from $(4, 5)$ and $(5, 4)$, so $(f * f)(1) = 4$. That's the wraparound you get from an FFT that is too short.`,
          takeaway: T`On $\Z_N$, sums that differ by $N$ land in the same place.`,
        },
      ],
    },

    {
      id: "subgroup",
      title: "A comb and its spectrum",
      level: 2,
      gen: (r) => r.pick([{ N: 60, d: 5 }, { N: 48, d: 6 }, { N: 64, d: 8 }, { N: 100, d: 4 }]),
      prompt: (p) => T`On $\Z_{${p.N}}$, let $f$ be the indicator of the multiples of $${p.d}$, so $f$ is $1$ at $0, ${p.d}, ${2 * p.d}, \dots$ and $0$ elsewhere. For how many $k \in \Z_{${p.N}}$ is $\hat f(k) \ne 0$?`,
      answer: {
        type: "number", int: true, value: (p) => p.d,
        traps: [{ value: (p) => p.N / p.d, say: T`That's the support of $f$ itself. The spectrum is supported on multiples of $N/d$.` }],
      },
      hints: [
        (p) => T`$\hat f(k) = \sum_{j=0}^{${p.N / p.d - 1}} \omega^{-${p.d}jk}$ is a geometric series in $\omega^{-${p.d}k}$.`,
        (p) => T`It is $${p.N / p.d}$ when $\omega^{${p.d}k} = 1$, and $0$ otherwise.`,
      ],
      solution: (p) => T`$\hat f(k)$ sums $\omega^{-${p.d}jk}$ over $j = 0, \dots, ${p.N / p.d - 1}$. If $${p.N / p.d}$ divides $k$, every term is $1$ and the sum is $${p.N / p.d}$. Otherwise it is a full geometric series of a nontrivial root of unity, which is $0$. The multiples of $${p.N / p.d}$ in $\Z_{${p.N}}$ number $${p.d}$. So $|\mathrm{supp}\,f| \cdot |\mathrm{supp}\,\hat f| = ${p.N / p.d} \cdot ${p.d} = ${p.N}$, exactly the uncertainty bound.`,
      takeaway: T`A subgroup of size $N/d$ has a spectrum on a subgroup of size $d$, making the uncertainty principle tight.`,
      followups: [
        {
          id: "subgroup-tight",
          title: "Squeezing both sides",
          teaser: "How small can the two supports be together?",
          level: 2,
          prompt: (p) => T`Could a nonzero function on $\Z_{${p.N}}$ be supported on $${Math.floor(Math.sqrt(p.N)) - 2}$ points and have a transform supported on $${Math.floor(Math.sqrt(p.N)) - 2}$ points?`,
          answer: {
            type: "choice",
            options: (p) => [T`No, because $${(Math.floor(Math.sqrt(p.N)) - 2) ** 2} < ${p.N}$`, "Yes, take a shifted comb", "Yes, any function supported on few points works", T`Only if $N$ is prime`],
            correct: () => 0,
            why: [null, "Shifting changes phases, not supports. The product of supports is still $N$ for a comb.", T`A spike has a single point of support but a spectrum on all $N$ frequencies.`, T`For prime $N$ the bound is even stronger. The supports must add to more than $N$.`],
          },
          hints: [T`Compare the product of the two supports with $N$.`],
          solution: (p) => T`No. The uncertainty principle says $|\mathrm{supp}\,f| \cdot |\mathrm{supp}\,\hat f| \ge ${p.N}$, and $${Math.floor(Math.sqrt(p.N)) - 2}^2 = ${(Math.floor(Math.sqrt(p.N)) - 2) ** 2}$ is too small. For prime $N$, Tao proved the stronger bound $|\mathrm{supp}\,f| + |\mathrm{supp}\,\hat f| \ge N + 1$.`,
          takeaway: "A function and its transform can't both be concentrated.",
        },
      ],
    },

    {
      id: "shift",
      title: "Shifting a signal",
      level: 1,
      prompt: () => T`Let $g(x) = f(x - 3)$ on $\Z_N$. How does $|\hat g(k)|$ compare with $|\hat f(k)|$?`,
      answer: {
        type: "choice",
        options: () => [T`They are equal for every $k$`, T`$|\hat g(k)| = |\hat f(k - 3)|$`, T`$|\hat g(k)| = 3\,|\hat f(k)|$`, T`It depends on $f$`],
        correct: () => 0,
        why: [null, T`That's what multiplying $f$ by a wave does. Shifting $f$ changes phases.`, "Shifting doesn't change the size of anything.", T`It holds for every $f$.`],
      },
      hints: [T`Substitute $y = x - 3$ in $\sum_x f(x - 3)\,\omega^{-kx}$.`],
      solution: () => T`With $y = x - 3$, $\hat g(k) = \sum_y f(y)\,\omega^{-k(y + 3)} = \omega^{-3k}\hat f(k)$. Multiplying by a root of unity doesn't change the absolute value, so $|\hat g(k)| = |\hat f(k)|$. The magnitudes say which frequencies are present, and the phases say where things are.`,
      takeaway: "A shift multiplies each coefficient by a phase, so the magnitude spectrum doesn't see shifts.",
      followups: [
        {
          id: "shift-mod",
          title: "Multiplying by a wave",
          teaser: "The dual operation.",
          level: 1,
          prompt: () => T`Now let $h(x) = \omega^{5x} f(x)$. What is $\hat h(k)$?`,
          answer: {
            type: "choice",
            options: () => [T`$\hat f(k - 5)$`, T`$\hat f(k + 5)$`, T`$\omega^{5k}\hat f(k)$`, T`$\omega^{-5k}\hat f(k)$`],
            correct: () => 0,
            why: [null, T`Check the sign. $\omega^{5x}\omega^{-kx} = \omega^{-(k - 5)x}$.`, T`That would be a shift of $f$, not a multiplication by a wave.`, T`That's a shift of $f$ by $-5$.`],
          },
          hints: [T`Combine $\omega^{5x}\,\omega^{-kx}$ into one power.`],
          solution: () => T`$\hat h(k) = \sum_x f(x)\,\omega^{5x}\omega^{-kx} = \sum_x f(x)\,\omega^{-(k - 5)x} = \hat f(k - 5)$. Multiplying by a wave of frequency $5$ moves the whole spectrum up by $5$, which is how AM radio moves a signal to its carrier frequency.`,
          takeaway: "Shift in time is a phase in frequency, and a phase in time is a shift in frequency.",
        },
      ],
    },
    {
      id: "rootsfilter",
      title: "Subsets with sum divisible by 3",
      level: 3,
      prompt: () => T`How many subsets of $\{1, 2, \dots, 12\}$ have a sum divisible by $3$? The empty set counts.`,
      answer: {
        type: "number", int: true,
        value: () => 1376,
        traps: [{ value: () => 1365, say: T`Close to a third of $4096$, but not exactly. The Fourier terms at the other frequencies aren't zero.` }],
      },
      hints: [
        T`With $\omega = e^{2\pi i/3}$, the count is $\frac13\sum_{j=0}^{2}\prod_{k=1}^{12}\big(1 + \omega^{jk}\big)$, the inverse DFT on $\Z_3$ at $0$ of the subset-sum distribution.`,
        T`Four of the numbers are in each residue class mod $3$, and $(1 + \omega)(1 + \omega^2) = 1$.`,
      ],
      solution: () => T`For $j = 0$ the product is $2^{12} = 4096$. For $j = 1$ it is $2^4\big((1 + \omega)(1 + \omega^2)\big)^4 = 16$, and the same for $j = 2$. So the count is $\frac{4096 + 16 + 16}{3} = 1376$. This roots-of-unity filter is the DFT on $\Z_3$ applied to a generating function, and the same trick counts subsets by sum mod any $m$.`,
      takeaway: "Roots-of-unity filters count by residue using the DFT.",
      check: () => { let c = 0; for (let s = 0; s < 4096; s++) { let t = 0; for (let k = 0; k < 12; k++) if (s >> k & 1) t += k + 1; if (t % 3 === 0) c++; } return { value: c, tol: 1e-9 }; },
    },
  ],
};
