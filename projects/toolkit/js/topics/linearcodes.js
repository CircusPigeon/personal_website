import { controls, stats, div } from "../widgets.js?v=e86075434947";

const T = String.raw;
const comma = (x) => x.toLocaleString("en-US").replace(/,/g, "{,}");

// Binary words as bitmasks. The minimum weight of a nonzero word w with H w = 0,
// where cols[i] is column i of H as a bitmask, found by trying every word.
const popcount = (x) => { let c = 0; while (x) { c += x & 1; x >>>= 1; } return c; };
function minWeight(cols) {
  let best = Infinity;
  for (let w = 1; w < 1 << cols.length; w++) {
    let syn = 0;
    for (let i = 0; i < cols.length; i++) if ((w >> i) & 1) syn ^= cols[i];
    if (syn === 0) best = Math.min(best, popcount(w));
  }
  return best;
}
const codewords = (cols) => {
  const out = [];
  for (let w = 0; w < 1 << cols.length; w++) {
    let syn = 0;
    for (let i = 0; i < cols.length; i++) if ((w >> i) & 1) syn ^= cols[i];
    if (syn === 0) out.push(w);
  }
  return out;
};
const HAMMING_COLS = [1, 2, 3, 4, 5, 6, 7];

// Hamming(7,4) with positions 1..7: data at 3, 5, 6, 7 and parity at 1, 2, 4.
// A word is a codeword exactly when the XOR of the positions holding a 1 is 0.
const DATA = [3, 5, 6, 7];
const syndrome = (w) => { let s = 0; for (let i = 1; i <= 7; i++) if (w[i]) s ^= i; return s; };
function encode(msg) {
  const w = new Array(8).fill(0);
  DATA.forEach((pos, j) => { w[pos] = msg[j]; });
  const s = syndrome(w);
  w[1] = s & 1; w[2] = (s >> 1) & 1; w[4] = (s >> 2) & 1;
  return w;
}

export default {
  id: "linearcodes",
  name: "Linear and algebraic codes",
  short: "Linear codes",
  area: "algebra",
  blurb: "Codes that are subspaces. Generator and parity-check matrices, syndromes, Hamming codes, Reed–Solomon codes from polynomials, the Hadamard code and dual codes.",
  seeAlso: ["codes", "polys", "smallbias", "pcp"],
  learn: {
    intro: T`A code over the field $\F_q$ with $q$ elements is **linear** if the sum of two codewords, and any multiple of one, is again a codeword. The codewords then form a subspace of $\F_q^n$ of some dimension $k$, so there are $q^k$ of them. A linear code of length $n$, dimension $k$ and distance $d$ is called an $[n, k, d]_q$ code. For example, the binary words of length $3$ with an even number of $1$s, which are $000$, $011$, $101$ and $110$, form a $[3, 2, 2]_2$ code, since the XOR of two words of even weight has even weight.

    Linearity makes a code easy to describe and to use. A **generator matrix** $G$, whose rows are a basis of the code, encodes a message $x$ as $xG$. A **parity-check matrix** $H$ satisfies $Hc^\top = 0$ exactly for the codewords $c$, so checking a word takes one matrix product. And decoding can start from the **syndrome** $Hr^\top$ of a received word $r$, which depends only on the error and not on which codeword was sent. The section on matrices below works through both for the code above.

    Algebra supplies the best constructions. **Hamming codes** choose $H$ so that every single error has its own syndrome. **Reed–Solomon codes** send the values of a polynomial, and since two different low-degree polynomials can't agree in many places, they reach the largest distance the Singleton bound allows. The **Hadamard code** lists every parity of the message. It's hugely redundant, but any one message bit can be recovered by reading just two positions, which is the seed of PCPs and property testing.`,
    facts: [
      { name: "Generator and parity-check matrices", tex: T`$$\begin{aligned} C &= \{\,xG : x \in \F_q^k\,\} \\ C &= \{\,c \in \F_q^n : Hc^\top = 0\,\} \end{aligned}$$`, when: T`Messages $x$ and codewords $c$ are row vectors, as usual in coding theory. The generator matrix $G$ is $k \times n$ with a basis of $C$ as its rows, so $xG$ is a codeword of length $n$. The parity-check matrix $H$ is $(n - k) \times n$, and $c$ is a codeword exactly when $Hc^\top = 0$. Every linear code has both matrices, neither is unique, and they satisfy $GH^\top = 0$.` },
      { name: "Distance of a linear code", tex: T`$$\begin{gathered} d = \min_{c \in C,\ c \ne 0}\operatorname{wt}(c) \\ = \text{fewest dependent columns of } H \end{gathered}$$`, when: T`Here $\operatorname{wt}(c)$ is the weight of $c$, its number of nonzero positions. The distance between $c$ and $c'$ is $\operatorname{wt}(c - c')$, and $c - c'$ is itself a codeword.` },
      { name: "Syndrome decoding", tex: T`$$H(c + e)^\top = He^\top$$`, when: T`The syndrome of a received word depends only on the error $e$. A table from each syndrome to the most likely error decodes any linear code, though the table has $q^{n-k}$ entries.` },
      { name: "Hamming codes", tex: T`$$\big[2^m - 1,\ 2^m - 1 - m,\ 3\big]_2$$`, when: T`The parity-check matrix has every nonzero vector of length $m$ as a column, so every single error has its own syndrome. The balls of radius $1$ around the codewords fill the whole space, which makes Hamming codes perfect.` },
      { name: "Reed–Solomon codes", tex: T`$$[n, k, n - k + 1]_q \quad \text{for } q \ge n$$`, when: T`Evaluate the message polynomial, of degree below $k$, at $n$ distinct points of $\F_q$. They meet the Singleton bound, and the Berlekamp–Welch algorithm corrects up to half the distance in polynomial time.` },
      { name: "Dual codes", tex: T`$$\begin{gathered} C^\perp = \{\,y : y\cdot c = 0 \text{ for all } c \in C\,\} \\ \dim C^\perp = n - k \end{gathered}$$`, when: T`A generator matrix of $C$ is a parity-check matrix of $C^\perp$, and the other way round. The dual of the even-weight code is the repetition code $\{000, 111\}$.` },
    ],
    sections: [
      {
        title: "Worked example, the Hamming(7,4) code",
        body: T`Number the $7$ positions $1$ to $7$. A word is a codeword exactly when the XOR of the positions holding a $1$, written in binary, is $000$. Positions $3, 5, 6, 7$ carry the $4$ message bits, and positions $1, 2, 4$ are set to make the XOR zero.
        <ul>
          <li><b>Encoding $1011$.</b> The message puts $1$s at positions $3, 6, 7$, and $3 \oplus 6 \oplus 7 = 011 \oplus 110 \oplus 111 = 010$. Setting position $2$ to $1$ cancels it, so the codeword is $0110011$.</li>
          <li><b>One error.</b> Flip position $5$ to get $0110111$. The XOR of the $1$ positions is now $2 \oplus 3 \oplus 5 \oplus 6 \oplus 7 = 5$. This **syndrome** is the position of the error, so the decoder flips position $5$ back.</li>
          <li><b>Two errors.</b> Flip positions $1$ and $2$ instead, and the syndrome is $1 \oplus 2 = 3$. The decoder confidently "fixes" position $3$ and outputs the wrong message, as distance $3$ predicts.</li>
        </ul>
        The code is perfect. Its $2^4 = 16$ codewords, each with the $1 + 7 = 8$ words within distance $1$, cover all $2^7 = 128$ words exactly once.`,
      },
      {
        title: "Generator and parity-check matrices",
        body: T`For the even-weight code of length $3$, the generator matrix $G = \begin{pmatrix} 1 & 0 & 1 \\ 0 & 1 & 1 \end{pmatrix}$ sends the message $x_1x_2$ to $x_1\,x_2\,(x_1 \oplus x_2)$, and the parity-check matrix is the single row $H = \begin{pmatrix} 1 & 1 & 1 \end{pmatrix}$, which checks that the bits add up to $0$.

        <b>Why rows?</b> Coding theory writes words as row vectors, read left to right like the strings they are. Then the rows of $G$ are codewords themselves, and $xG$ is the combination of those rows with coefficients $x_1, \dots, x_k$. With column vectors the same code would be $\{G^\top x\}$, and only the transposes move.

        <b>Distance is the smallest weight.</b> The **weight** $\operatorname{wt}(c)$ of a word is its number of nonzero positions. Codewords $c$ and $c'$ are at distance $\operatorname{wt}(c - c')$, and $c - c'$ is a codeword too, so the distance is the smallest weight of a nonzero codeword. The even-weight code has distance $2$.

        <b>Reading distance off $H$.</b> $Hc^\top$ is the combination of the columns of $H$ with coefficients from $c$, so a codeword of weight $w$ is a set of $w$ columns that combine to $0$. The distance is the fewest columns of $H$ that are linearly dependent. Over $\F_2$ that means the fewest columns that add up to zero.

        <b>Hamming codes again.</b> The XOR rule in the worked example is a parity-check matrix in disguise. Column $i$ of its $3 \times 7$ matrix is $i$ written in binary.
        $$H = \begin{pmatrix} 0&0&0&1&1&1&1 \\ 0&1&1&0&0&1&1 \\ 1&0&1&0&1&0&1 \end{pmatrix}$$
        No column is zero and no two are equal, so no one or two columns add up to zero, but columns $1$, $2$ and $3$ do. So the distance is exactly $3$. A received word $r = c + e_i$ with one error, where $e_i$ has a single $1$ at position $i$, has syndrome $Hr^\top = He_i^\top$, which is column $i$, the binary address of the error.`,
      },
      {
        title: "Reed–Solomon codes from polynomials",
        body: T`Over a field $\F_q$ with $q \ge n$, treat the message $(m_0, \dots, m_{k-1})$ as the polynomial $m(x) = \sum_i m_ix^i$ of degree less than $k$, and send its values at $n$ distinct points $\alpha_1, \dots, \alpha_n$.

        Two different messages give polynomials whose difference is nonzero with degree less than $k$, so it has at most $k - 1$ roots. The two codewords therefore agree in at most $k - 1$ positions and differ in at least $n - k + 1$. That meets the Singleton bound, so no code with the same $n$ and $k$ has larger distance. The code is linear, since adding two message polynomials adds their values. Erasures are easy too. Any $k$ surviving values determine $m$ by interpolation. Correcting errors takes more work, but the Berlekamp–Welch algorithm does it efficiently up to half the distance, and Guruswami–Sudan list decoding goes further.`,
      },
      {
        title: "The Hadamard code and dual codes",
        body: T`The **Hadamard code** encodes $x \in \F_2^k$ as the list of all $2^k$ parities $\langle x, a\rangle = \sum_ix_ia_i \bmod 2$, one for each $a \in \F_2^k$. It's linear, with rate only $\frac k{2^k}$, but its codewords are as far apart as binary codes with many codewords can be. Its other strength is locality. Since $\langle x, a\rangle = \langle x, a + b\rangle \oplus \langle x, b\rangle$, any single parity can be recovered from two other positions, even when some positions are corrupted. That's the starting point of linearity testing and of the proof of the PCP theorem.

        The **dual code** $C^\perp$ of a linear code $C$ is the set of words orthogonal to every codeword. A generator matrix of $C$ is a parity-check matrix of $C^\perp$, so taking the dual swaps the two descriptions, and its dimension is $n - k$. For example, the dual of the even-weight code is the repetition code $\{000, 111\}$. The dual of a Hamming code is closely related to the Hadamard code, as one of the problems shows.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>Rate counts symbols.</b> A Reed–Solomon code over $\F_{256}$ has symbols of $8$ bits, so "$16$ errors" means $16$ corrupted bytes, however many bits are wrong in each.</li>
          <li><b>Reed–Solomon needs a big alphabet.</b> It needs $q \ge n$, so over bits it isn't available. Binary codes can't meet the Singleton bound except in trivial cases.</li>
          <li><b>Unique decoding stops at half the distance.</b> Beyond that, list decoding returns a short list of candidates, which is often enough in complexity theory.</li>
          <li><b>Matrices aren't unique.</b> Many generator and parity-check matrices describe the same code. Compare the codes, not the matrices.</li>
        </ul>`,
      },
    ],
    playground: {
      title: "Send a message through Hamming(7,4)",
      caption: T`Pick a $4$-bit message, then click bits of the received word to corrupt them. The decoder computes the syndrome, the XOR of the positions holding a $1$, and flips that position. With one error it always recovers the message. With two errors the syndrome points at the wrong position, and the decoder makes things worse.`,
      mount(el) {
        let msg = [1, 0, 1, 1], flips = new Set();
        controls(el, [
          { id: "clear", type: "button", label: "Clear errors", onClick: () => { flips.clear(); draw(); } },
          { id: "new", type: "button", label: "Random message", primary: true, onClick: () => { msg = msg.map(() => (Math.random() < 0.5 ? 1 : 0)); flips.clear(); draw(); } },
        ]);
        const host = div(el, "");
        const st = stats(el, [{ id: "err", label: "Errors" }, { id: "syn", label: "Syndrome" }, { id: "dec", label: "Decoded message" }, { id: "ok", label: "Result" }]);
        const box = (bit, opts = {}) => `<button type="button" ${opts.attr || ""} style="display:inline-grid;place-items:center;width:34px;height:34px;margin:2px;border-radius:8px;font:700 0.95rem var(--display);cursor:${opts.click ? "pointer" : "default"};color:var(--ink);background:${opts.bg || "var(--card-2)"};border:2px solid ${opts.border || "var(--line)"}">${bit}</button>`;
        const tint = (pos) => (DATA.includes(pos) ? "color-mix(in srgb, var(--s1) 22%, var(--card))" : "color-mix(in srgb, var(--s2) 22%, var(--card))");
        const row = (label, inner) => `<div style="margin:6px 0"><div class="viz-caption" style="margin-bottom:2px">${label}</div><div>${inner}</div></div>`;
        function draw() {
          const sent = encode(msg);
          const recv = sent.slice();
          flips.forEach((i) => { recv[i] ^= 1; });
          const s = syndrome(recv);
          const fixed = recv.slice();
          if (s) fixed[s] ^= 1;
          const out = DATA.map((pos) => fixed[pos]);
          const good = out.every((b, j) => b === msg[j]);
          const pos = [1, 2, 3, 4, 5, 6, 7];
          host.innerHTML =
            row("Message (click to change)", msg.map((b, j) => box(b, { click: true, attr: `data-m="${j}"`, bg: tint(DATA[j]) })).join("")) +
            row("Codeword sent, positions 1 to 7 (orange = check bits)", pos.map((i) => box(sent[i], { bg: tint(i) })).join("")) +
            row("Received (click to corrupt a bit)", pos.map((i) => box(recv[i], { click: true, attr: `data-r="${i}"`, border: flips.has(i) ? "var(--bad)" : null })).join("")) +
            row("After the decoder flips the syndrome position", pos.map((i) => box(fixed[i], { border: s === i ? "var(--accent)" : null })).join(""));
          host.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => { msg[+b.dataset.m] ^= 1; draw(); }));
          host.querySelectorAll("[data-r]").forEach((b) => b.addEventListener("click", () => { const i = +b.dataset.r; if (flips.has(i)) flips.delete(i); else flips.add(i); draw(); }));
          st.update({
            err: String(flips.size),
            syn: s ? `${s.toString(2).padStart(3, "0")} = position ${s}` : "000, no error seen",
            dec: out.join(""),
            ok: good ? (flips.size ? "recovered" : "no errors") : "wrong message",
          });
        }
        draw();
      },
    },
    thumbs: [
      T`For a linear code, the distance is the minimum weight of a nonzero codeword, which is the fewest columns of $H$ that add up to zero. You never need to compare pairs.`,
      "The syndrome only sees the error. Design the parity-check matrix $H$ so that the errors you care about have different syndromes.",
      T`Polynomials make great codes. Two low-degree polynomials can't agree in many places, which is exactly a distance guarantee.`,
      "Redundancy can buy locality. The Hadamard code is wasteful, but it lets you read off any parity from two positions.",
    ],
    uses: [
      T`<b>Storage and transmission.</b> Reed–Solomon codes protect QR codes, RAID arrays and deep-space links, and low-density parity-check (LDPC) and polar codes, also linear, run Wi-Fi and 5G.`,
      T`<b>PCPs and property testing.</b> Locally testable and decodable codes, like the Hadamard and Reed–Muller codes, are what make proofs checkable by a few random queries.`,
      T`<b>Pseudorandomness.</b> Small-bias spaces are linear codes with all weights near $\tfrac12$, and list-decodable codes give extractors and hardness amplification.`,
      T`<b>Cryptography.</b> Secret sharing is a Reed–Solomon code in disguise, and the McEliece cryptosystem rests on the hardness of decoding a random-looking linear code.`,
    ],
    refs: [
      { title: "Essential Coding Theory", by: "Venkatesan Guruswami, Atri Rudra and Madhu Sudan", year: 2023, url: "https://cse.buffalo.edu/faculty/atri/courses/coding-theory/book/", note: T`A textbook written for computer scientists, covering linear codes, Hamming and Reed–Solomon codes, and their decoding up to list decoding.` },
      { title: "The Theory of Error-Correcting Codes", by: "Florence MacWilliams and Neil Sloane", year: 1977, note: T`The classic reference on linear and algebraic codes, including dual codes and weight distributions.` },
    ],
  },

  problems: [
    {
      id: "syndrome",
      title: "Find the error",
      teaser: "Decode a Hamming(7,4) word.",
      level: 1,
      gen: (r) => {
        const msg = Array.from({ length: 4 }, () => (r() < 0.5 ? 1 : 0));
        const w = encode(msg), e = r.int(1, 7);
        w[e] ^= 1;
        return { e, ones: [1, 2, 3, 4, 5, 6, 7].filter((i) => w[i]) };
      },
      prompt: (p) => T`In the Hamming$(7,4)$ code, a $7$-bit word is a codeword exactly when the XOR of the positions holding a $1$ is $0$. You receive a word with $1$s at ${p.ones.length > 1 ? "positions" : "position"} $${p.ones.join(", ")}$ and $0$s elsewhere. Exactly one bit is wrong. Which position?`,
      answer: { type: "number", int: true, value: (p) => p.e },
      hints: [T`XOR the positions, written in binary. For example $3 \oplus 5 = 011 \oplus 101 = 110 = 6$.`, T`A codeword gives $0$. Flipping position $i$ changes the XOR by exactly $i$.`],
      solution: (p) => T`The XOR is $${p.ones.join(" \\oplus ")} = ${p.e}$, in binary $${p.e.toString(2).padStart(3, "0")}$. A codeword would give $0$, and flipping position $i$ changes the XOR by $i$, so the error is at position $${p.e}$.`,
      takeaway: "In a Hamming code the syndrome is the binary address of the error.",
    },

    {
      id: "oddcols",
      title: "Odd columns",
      level: 2,
      prompt: () => T`A binary code has a $4 \times 8$ parity-check matrix whose columns are the $8$ vectors of length $4$ with an odd number of $1$s, namely the $4$ of weight $1$ and the $4$ of weight $3$. What is its minimum distance?`,
      answer: {
        type: "number", int: true, value: () => 4,
        traps: [{ value: () => 3, say: "In a Hamming code three columns add up to zero. Check whether three of these can." }],
      },
      hints: [
        T`The distance is the fewest columns that add up to zero. No column is zero and no two are equal, so it's at least $3$.`,
        T`What is the parity of the weight of a sum of three vectors of odd weight? Then look for four columns that do add up to zero.`,
      ],
      solution: () => T`Adding vectors over $\F_2$ adds their weights mod $2$, so a sum of three odd-weight vectors has odd weight and can't be zero. No two columns are equal and none is zero either, so the distance is at least $4$. Four columns do add up to zero, for example $1000 + 0100 + 0010 + 1110 = 0000$. So the distance is $4$. This is the extended Hamming code, which adds an overall parity bit to Hamming$(7,4)$ and turns its distance $3$ into $4$, so it corrects one error and also detects two.`,
      takeaway: T`Restricting the columns of $H$ to odd weight rules out three columns summing to zero, which raises the distance from $3$ to $4$.`,
      check: () => ({ value: minWeight([1, 2, 4, 8, 7, 11, 13, 14]), tol: 1e-9 }),
      followups: [
        {
          id: "oddcols-size",
          title: "How many codewords?",
          teaser: "Dimension from rank.",
          level: 1,
          prompt: () => T`How many codewords does this code have?`,
          answer: { type: "number", int: true, value: () => 16, traps: [{ value: () => 256, say: T`That's every word of length $8$. Only the ones with $Hc^\top = 0$ are codewords.` }] },
          hints: [T`The codewords are the solutions of $Hc^\top = 0$, a subspace of dimension $n - \operatorname{rank}H$.`, T`The columns include the four vectors of weight $1$, so what is the rank of $H$?`],
          solution: () => T`The four weight-$1$ columns already span $\F_2^4$, so $H$ has rank $4$. The code has dimension $8 - 4 = 4$ and $2^4 = 16$ codewords. It's an $[8, 4, 4]_2$ code.`,
          takeaway: T`A parity-check matrix of full rank $r$ leaves a code of dimension $n - r$.`,
          check: () => ({ value: codewords([1, 2, 4, 8, 7, 11, 13, 14]).length, tol: 1e-9 }),
        },
      ],
    },

    {
      id: "weight3",
      title: "Counting the lightest codewords",
      level: 3,
      prompt: () => T`How many codewords of Hamming$(7,4)$ have weight exactly $3$? Use the parity-check matrix whose column $i$ is $i$ written in binary.`,
      answer: {
        type: "number", int: true, value: () => 7,
        traps: [
          { value: () => 35, say: T`That's every choice of $3$ positions out of $7$. Only the triples whose columns add up to zero are codewords.` },
          { value: () => 21, say: "That counts pairs of columns. Each codeword of weight 3 contains three pairs." },
        ],
      },
      hints: [
        T`A word of weight $3$ is a codeword exactly when its three columns add up to zero, which means $i \oplus j \oplus k = 0$ for its positions.`,
        T`Pick any two positions $i \ne j$. Is there always a third position that completes them, and is it different from both?`,
        T`Count the pairs, then ask how many pairs each such triple contains.`,
      ],
      solution: () => T`Positions $i, j, k$ form a codeword exactly when $i \oplus j \oplus k = 0$, that is $k = i \oplus j$. For any two distinct positions, $i \oplus j$ is nonzero and differs from both, so every pair lies in exactly one such triple. There are $\binom72 = 21$ pairs and each triple contains $3$ of them, so there are $7$ codewords of weight $3$. These seven triples are the lines of the Fano plane, the smallest projective plane, in which every two points lie on exactly one line.`,
      takeaway: T`Codewords of weight $w$ are sets of $w$ columns of $H$ adding up to zero. For Hamming$(7,4)$ the seven weight-$3$ codewords are the lines of the Fano plane.`,
      check: () => ({ value: codewords(HAMMING_COLS).filter((w) => popcount(w) === 3).length, tol: 1e-9 }),
      followups: [
        {
          id: "weight4",
          title: "The rest of the weights",
          teaser: "One codeword gives you all the others.",
          level: 2,
          prompt: () => T`How many codewords of Hamming$(7,4)$ have weight exactly $4$?`,
          answer: { type: "number", int: true, value: () => 7, traps: [{ value: () => 8, say: "The 16 codewords also include 0000000 and 1111111. Those have weights 0 and 7." }] },
          hints: [T`Is the all-ones word $1111111$ a codeword? Add up all seven columns.`, T`If it is, adding it to a codeword flips every bit, turning weight $w$ into $7 - w$.`],
          solution: () => T`The seven columns add up to $1 \oplus 2 \oplus \dots \oplus 7 = 0$, so $1111111$ is a codeword. Adding it complements a word, so the codewords of weight $4$ are exactly the complements of the $7$ of weight $3$. The full weight distribution is $1$, $7$, $7$, $1$ at weights $0$, $3$, $4$, $7$, which adds up to the $16$ codewords.`,
          takeaway: "When the all-ones word is a codeword, the weight distribution is symmetric.",
          check: () => ({ value: codewords(HAMMING_COLS).filter((w) => popcount(w) === 4).length, tol: 1e-9 }),
        },
        {
          id: "simplex",
          title: "The dual of the Hamming code",
          teaser: "A code where every distance is the same.",
          level: 2,
          prompt: () => T`The three rows of the Hamming$(7,4)$ parity-check matrix generate its dual code, with $8$ codewords of length $7$. What is the weight of each nonzero codeword?`,
          answer: { type: "number", int: true, value: () => 4, traps: [{ value: () => 3, say: "That's the distance of the Hamming code itself. The dual is a different code." }] },
          hints: [
            T`A codeword of the dual is $yH$ for some $y \in \F_2^3$. Its entry at position $i$ is the parity $\langle y, a_i\rangle$, where $a_i$ is $i$ in binary.`,
            T`The $a_i$ are the $7$ nonzero vectors of $\F_2^3$. For $y \ne 0$, on how many of all $8$ vectors is $\langle y, a\rangle = 1$?`,
          ],
          solution: () => T`The codeword for $y \ne 0$ lists $\langle y, a\rangle$ over the $7$ nonzero $a \in \F_2^3$. A nonzero linear function is $1$ on exactly half of $\F_2^3$, $4$ vectors, and the missing $a = 0$ would give $0$ anyway. So every nonzero codeword has weight $4$, and every two codewords are at distance exactly $4$. This is the simplex code. Adding back the position for $a = 0$ gives the Hadamard code, so the dual of a Hamming code is a Hadamard code with one coordinate removed.`,
          takeaway: T`The dual of the Hamming code is the simplex code, with every nonzero weight equal to $2^{m-1}$.`,
          check: () => {
            // Rows of H as 7-bit words, and the weights of all their nonzero combinations.
            const rows = [0, 1, 2].map((b) => HAMMING_COLS.reduce((w, c, i) => w | (((c >> b) & 1) << i), 0));
            const ws = new Set();
            for (let y = 1; y < 8; y++) { let w = 0; for (let b = 0; b < 3; b++) if ((y >> b) & 1) w ^= rows[b]; ws.add(popcount(w)); }
            return { value: ws.size === 1 ? [...ws][0] : -1, tol: 1e-9 };
          },
        },
      ],
    },

    {
      id: "rs",
      title: "A Reed–Solomon code",
      level: 1,
      gen: (r) => r.pick([{ n: 255, k: 223 }, { n: 7, k: 3 }, { n: 10, k: 4 }, { n: 255, k: 239 }]),
      prompt: (p) => T`A Reed–Solomon code sends messages of $k = ${p.k}$ symbols as codewords of $n = ${p.n}$ symbols, by evaluating a polynomial of degree less than $k$ at $n$ points. What is its minimum distance?`,
      answer: { type: "number", int: true, value: (p) => p.n - p.k + 1, traps: [{ value: (p) => p.n - p.k, say: T`Two different polynomials of degree less than $k$ agree in at most $k - 1$ places, not $k$.` }] },
      hints: [T`Two different message polynomials have a nonzero difference of degree less than $k$. How many roots can it have?`],
      solution: (p) => T`Different codewords agree in at most $k - 1 = ${p.k - 1}$ positions, so they differ in at least $${p.n} - ${p.k - 1} = ${p.n - p.k + 1}$. That meets the Singleton bound exactly.${p.n === 255 && p.k === 223 ? " This [255, 223] code is the deep-space standard, used since the Voyager missions." : ""}`,
      takeaway: T`Reed–Solomon codes have distance $n - k + 1$, the best possible.`,
      followups: [
        {
          id: "rs-errors",
          title: "How many errors?",
          teaser: "Turn distance into corrections.",
          level: 1,
          prompt: () => T`How many symbol errors can this code correct?`,
          answer: { type: "number", int: true, value: (p) => Math.floor((p.n - p.k) / 2), traps: [{ value: (p) => p.n - p.k, say: "That's the number of erasures it can fill in." }] },
          hints: [T`$\lfloor (d - 1)/2 \rfloor$ with $d = n - k + 1$.`],
          solution: (p) => T`$\lfloor(${p.n - p.k + 1} - 1)/2\rfloor = ${Math.floor((p.n - p.k) / 2)}$ errors, or $${p.n - p.k}$ erasures. Each error costs two check symbols, one to find it and one to fix it.`,
          takeaway: "Each corrected error costs two redundant symbols.",
        },
      ],
    },

    {
      id: "hadamard",
      title: "The Hadamard code",
      level: 2,
      gen: (r) => ({ k: r.pick([8, 10, 16]) }),
      prompt: (p) => T`The Hadamard code encodes $x \in \{0, 1\}^{${p.k}}$ as the list of all $2^{${p.k}}$ parities $\langle x, a\rangle \bmod 2$, one for each $a \in \{0, 1\}^{${p.k}}$. What is its minimum distance?`,
      answer: { type: "number", int: true, value: (p) => 2 ** (p.k - 1), traps: [{ value: (p) => p.k, say: T`The codewords are $2^k$ bits long, and different messages differ in a constant fraction of them.` }] },
      hints: [T`The code is linear, so look at the weight of the codeword of a nonzero $x$.`, T`For $x \ne 0$, $\langle x, a\rangle$ is $1$ for exactly half of all $a$.`],
      solution: (p) => T`For $x \ne 0$ the parity $\langle x, a\rangle$ is a nonconstant linear function of $a$, so it's $1$ for exactly half of the $2^{${p.k}}$ choices. The distance is $2^{${p.k - 1}} = ${comma(2 ** (p.k - 1))}$, relative distance $\tfrac12$, the best possible for binary codes with many codewords. The price is the rate, only $${p.k}/2^{${p.k}}$.`,
      takeaway: "The Hadamard code has relative distance 1/2 and exponentially small rate.",
      followups: [
        {
          id: "hadamard-local",
          title: "Decoding with two queries",
          teaser: "Recover one bit from a corrupted codeword.",
          level: 2,
          gen: (r, parent) => ({ ...parent, delta: r.pick([0.05, 0.1, 0.02]) }),
          prompt: (p) => T`A Hadamard codeword has a $${p.delta}$ fraction of its positions corrupted. To recover $\langle x, a\rangle$, pick a uniform $b$ and output the XOR of the received bits at positions $a + b$ and $b$. At most what is the probability that the answer is wrong?`,
          answer: { type: "number", value: (p) => 2 * p.delta, traps: [{ value: (p) => p.delta, say: "Two positions are queried, and either one could be corrupted." }] },
          hints: [T`$\langle x, a + b\rangle \oplus \langle x, b\rangle = \langle x, a\rangle$. The answer can only be wrong if one of the two queried positions is corrupted.`, T`Each queried position is uniformly random on its own.`],
          solution: (p) => T`Each of $a + b$ and $b$ is a uniform position, so each is corrupted with probability $${p.delta}$, and by a union bound the answer is wrong with probability at most $${2 * p.delta}$. This is local decoding. Any single bit of the message, or any parity of it, is recoverable from just two queries, which is the seed of linearity testing and PCPs.`,
          takeaway: "The Hadamard code is locally decodable with two queries.",
        },
      ],
    },
  ],
};
