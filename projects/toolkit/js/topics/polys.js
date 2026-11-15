import { rng as makeRng } from "../num.js?v=4e31681f51bf";
import { controls, stats, div } from "../widgets.js?v=4e31681f51bf";

const T = String.raw;
const mod = (a, p) => ((a % p) + p) % p;
const comma = (x) => x.toLocaleString("en-US").replace(/,/g, "{,}");
const powMod = (a, e, p) => { let r = 1, b = mod(a, p); while (e > 0) { if (e & 1) r = (r * b) % p; b = (b * b) % p; e >>= 1; } return r; };
const inverse = (a, p) => { for (let x = 1; x < p; x++) if ((a * x) % p === 1) return x; return NaN; };
const evalPoly = (c, x, p) => c.reduceRight((acc, ci) => mod(acc * x + ci, p), 0); // c[i] is the coefficient of x^i
const SUP = ["", "", "²", "³", "⁴", "⁵"];
const showPoly = (c) => {
  const terms = [];
  for (let i = c.length - 1; i >= 0; i--) {
    if (!c[i]) continue;
    const k = c[i] === 1 && i > 0 ? "" : String(c[i]);
    terms.push(i === 0 ? String(c[i]) : `${k}x${SUP[i]}`);
  }
  return terms.length ? terms.join(" + ") : "0";
};

export default {
  id: "polys",
  name: "Polynomials over finite fields",
  short: "Polynomials",
  area: "algebra",
  blurb: "Arithmetic mod a prime, why a degree-$d$ polynomial has at most $d$ roots, interpolation, and the Schwartz–Zippel lemma behind fingerprinting and identity testing.",
  seeAlso: ["codes", "linearcodes", "smallbias", "dft"],
  learn: {
    intro: T`For a prime $p$, the integers mod $p$ form a **field** $\F_p$. You can add, subtract and multiply as usual, and every nonzero element has a multiplicative inverse, so you can also divide. Over a field, polynomials behave the way they do over the reals, and one fact does most of the work.
    $$\text{A nonzero polynomial of degree } d \text{ has at most } d \text{ roots.}$$
    Two consequences follow. Two different polynomials of degree at most $d$ agree on at most $d$ points, since their difference has at most $d$ roots. And $d + 1$ points determine a polynomial of degree at most $d$, which is **interpolation**.

    The **Schwartz–Zippel lemma** extends the root bound to many variables. The **total degree** of a polynomial in several variables is the largest total exponent of any of its terms, so $x^2y^3 + x$ has total degree $5$. If $P(x_1, \dots, x_n)$ is a nonzero polynomial of total degree $d$ and each $x_i$ is drawn uniformly from a finite set $S$, then $P$ vanishes with probability at most $d/|S|$. For example, $xy - 1$ has total degree $2$, so a random point of $\F_{101}^2$ is a root with probability at most $\frac2{101}$. So to test whether a complicated polynomial is identically zero, you don't expand it. You evaluate it at one random point.

    This gives some of the most useful randomized algorithms in TCS. Compare two huge files by sending one number. Test whether a graph has a perfect matching with one determinant. Share a secret among $n$ people so that any $k$ of them can recover it and any $k - 1$ learn nothing.`,
    facts: [
      { name: "Inverses mod a prime", tex: T`$$\begin{gathered} a^{p-1} \equiv 1 \pmod p \ \text{ for } a \not\equiv 0 \\ \implies a^{-1} \equiv a^{p-2} \pmod p \end{gathered}$$`, when: T`The first line is Fermat's little theorem, and dividing it by $a$ gives the second. So an inverse is a power, which repeated squaring computes quickly. For example, mod $7$ the inverse of $3$ is $3^5 = 243 \equiv 5$, and indeed $3 \cdot 5 = 15 \equiv 1$.` },
      { name: "Fields of other sizes", tex: T`$$\begin{gathered} \text{a field with } q \text{ elements exists} \\ \iff q = p^k \text{ for a prime } p \end{gathered}$$`, when: T`For $k \ge 2$ this field $\F_q$ is not the integers mod $q$, because those have zero divisors. Mod $4$, $2 \cdot 2 \equiv 0$, so $2$ has no inverse. Instead $\F_4$ is the polynomials over $\F_2$ taken modulo $x^2 + x + 1$. Its elements are $0$, $1$, $x$ and $x + 1$, and $x(x + 1) = 1$.` },
      { name: "Roots", tex: T`$$P \ne 0,\ \deg P \le d \implies |\{x : P(x) = 0\}| \le d$$`, when: T`Only over a field. Mod $6$, the degree-$2$ polynomial $x^2 + x$ has four roots.` },
      { name: "Interpolation", tex: T`$$P(x) = \sum_{i=0}^{d} y_i\prod_{j \ne i}\frac{x - x_j}{x_i - x_j}$$`, when: T`The unique polynomial of degree at most $d$ through $d + 1$ points with distinct $x_i$.` },
      { name: "Schwartz–Zippel", tex: T`$$\Pr_{r \in S^n}\big[P(r) = 0\big] \le \frac{d}{|S|}$$`, when: T`For a nonzero polynomial of total degree $d$ in $n$ variables. Independent repetitions multiply the error.` },
      { name: "Fingerprinting", tex: T`$$a \ne b \implies \Pr_{r \in \F_p}\big[A(r) = B(r)\big] \le \frac{n - 1}{p}$$`, when: T`For strings $a, b$ of length $n$ read as polynomials $A(x) = \sum_i a_ix^i$ of degree less than $n$.` },
    ],
    sections: [
      {
        title: "Worked example, interpolation mod 7",
        body: T`Find the polynomial $P(x) = ax^2 + bx + c$ over $\F_7$ with $P(0) = 1$, $P(1) = 3$ and $P(2) = 0$.
        <ul>
          <li>$P(0) = c = 1$.</li>
          <li>$P(1) = a + b + 1 = 3$, so $a + b = 2$.</li>
          <li>$P(2) = 4a + 2b + 1 = 0$, so $4a + 2b = -1 \equiv 6$, and dividing by $2$ gives $2a + b = 3$.</li>
        </ul>
        Subtracting, $a = 1$ and then $b = 1$, so $P(x) = x^2 + x + 1$. Check $P(2) = 4 + 2 + 1 = 7 \equiv 0$. Now $P(3) = 13 \equiv 6$. A faster route to $P(3)$ uses the fact that the third finite difference of a quadratic is zero, $P(3) - 3P(2) + 3P(1) - P(0) = 0$, which gives $P(3) = 1 - 9 + 0 \equiv 6$ directly.`,
      },
      {
        title: T`Arithmetic modulo a prime, and why degree limits roots`,
        body: T`$\F_p$ is the integers $0, \dots, p - 1$ with arithmetic modulo a prime $p$. Addition, subtraction and multiplication work as usual. Division works too, because every nonzero $a$ has an inverse. Fermat's little theorem gives $a^{p-1} = 1$, so $a^{-1} = a^{p-2}$, which is fast to compute by repeated squaring. With a composite modulus this fails. Modulo $6$ we have $2\cdot3 = 0$, so $2$ has no inverse.

        Having division is what makes polynomials behave. If $f(r) = 0$, long division gives $f(x) = (x - r)g(x)$ with $g$ of one lower degree. Repeating this shows that a nonzero polynomial of degree $d$ has at most $d$ roots. So two different polynomials of degree at most $d$ agree on at most $d$ points, since their difference has at most $d$ roots.

        That single fact powers this whole topic. It says a polynomial of degree $d$ is determined by any $d + 1$ of its values, which gives interpolation, secret sharing and Reed–Solomon codes. It also says that two different polynomials disagree almost everywhere, which is why comparing them at one random point works.

        To find the polynomial through given points, build one that's $1$ at a chosen point and $0$ at the others, $\ell_i(x) = \prod_{j\ne i}\frac{x - x_j}{x_i - x_j}$. Then $\sum_iy_i\ell_i(x)$ passes through every point. That's Lagrange interpolation.`,
      },
      {
        title: "Why Schwartz–Zippel holds",
        body: T`In one variable it is the root bound. A nonzero polynomial of degree $d$ has at most $d$ roots in $S$, so a uniform $r \in S$ is a root with probability at most $d/|S|$.

        For more variables, write $P$ as a polynomial in $x_1$ whose coefficients are polynomials in the other variables, and let $x_1^k\,Q(x_2, \dots, x_n)$ be the top term with $Q \ne 0$. Then $Q$ has total degree at most $d - k$, so by induction $Q(r_2, \dots, r_n) = 0$ with probability at most $(d - k)/|S|$. If $Q$ is not zero, what's left is a nonzero polynomial of degree $k$ in $x_1$, which vanishes with probability at most $k/|S|$. A union bound gives $d/|S|$.`,
      },
      {
        title: "Slips to watch for",
        body: T`<ul>
          <li><b>The modulus must be prime.</b> Mod $6$ there are zero divisors, $2 \cdot 3 = 0$, and $x^2 + x = x(x + 1)$ vanishes at $0, 2, 3, 5$.</li>
          <li><b>Use the total degree.</b> In Schwartz–Zippel, $d$ is the largest $i_1 + \dots + i_n$ over the monomials, not the degree in one variable.</li>
          <li><b>The set has to be big.</b> The bound $d/|S|$ is useless unless $|S| > d$. Pick $S$, or the field, larger than the degree, usually much larger.</li>
          <li><b>It only bounds false agreement.</b> If $P$ really is zero it always evaluates to zero. The error is one-sided.</li>
        </ul>`,
      },
    ],
    playground: {
      title: T`Two polynomials agree in at most $d$ places`,
      caption: T`Each dot is a point $(x, y)$ in $\F_p \times \F_p$. Blue dots are the graph of $P$ and orange dots the graph of $Q$, two different random polynomials of degree at most $d$. Where they meet, the dot is purple. They can meet at most $d$ times, because $P - Q$ is a nonzero polynomial of degree at most $d$. So a random $x$ tells them apart with probability at least $1 - d/p$.`,
      mount(el) {
        const r = makeRng();
        let p = 11, d = 2, P, Q;
        const coeffs = () => Array.from({ length: d + 1 }, () => Math.floor(r() * p));
        const fresh = () => { do { P = coeffs(); Q = coeffs(); } while (P.every((c, i) => c === Q[i])); };
        fresh();
        controls(el, [
          { id: "p", type: "seg", label: "p", options: [[7, "7"], [11, "11"], [13, "13"], [17, "17"]], value: p },
          { id: "d", type: "range", label: "degree d", min: 1, max: 5, value: d },
          { id: "new", type: "button", label: "New pair", primary: true, onClick: () => { fresh(); draw(); } },
        ], (v) => { p = +v.p; d = v.d; fresh(); draw(); });
        const eq = div(el, "viz-caption");
        const host = div(el, "");
        const st = stats(el, [{ id: "agree", label: "Points where P = Q" }, { id: "bound", label: "At most" }, { id: "pr", label: "Pr[agree at a random x]" }]);
        function draw() {
          eq.innerHTML = `P(x) = ${showPoly(P)} &nbsp;&nbsp; Q(x) = ${showPoly(Q)} &nbsp; (mod ${p})`;
          const W = 330, pad = 22, cell = (W - pad - 6) / p;
          const X = (x) => pad + (x + 0.5) * cell, Y = (y) => W - pad - (y + 0.5) * cell;
          let h = "", agree = 0;
          for (let x = 0; x < p; x++) {
            h += `<text x="${X(x)}" y="${W - 6}" text-anchor="middle" style="font-size:10px;fill:var(--ink-3)">${x}</text>`;
            h += `<text x="${pad - 6}" y="${Y(x) + 3}" text-anchor="end" style="font-size:10px;fill:var(--ink-3)">${x}</text>`;
            for (let y = 0; y < p; y++) h += `<circle cx="${X(x)}" cy="${Y(y)}" r="1.4" style="fill:var(--chart-axis)"/>`;
          }
          const rad = Math.max(3.2, cell * 0.32);
          for (let x = 0; x < p; x++) {
            const a = evalPoly(P, x, p), b = evalPoly(Q, x, p);
            if (a === b) { agree++; h += `<circle cx="${X(x)}" cy="${Y(a)}" r="${rad * 1.35}" style="fill:var(--s7)"/>`; continue; }
            h += `<circle cx="${X(x)}" cy="${Y(a)}" r="${rad}" style="fill:var(--s1)"/><circle cx="${X(x)}" cy="${Y(b)}" r="${rad}" style="fill:var(--s2)"/>`;
          }
          host.innerHTML = `<svg class="pic" viewBox="0 0 ${W} ${W}" style="max-width:360px;margin:0 auto;display:block">${h}</svg>`;
          st.update({ agree: String(agree), bound: `${d}, the degree`, pr: `${agree}/${p} ≤ ${d}/${p}` });
        }
        draw();
      },
    },
    thumbs: [
      T`To test whether two expressions are equal as polynomials, evaluate both at a random point of a large field. One evaluation catches a difference with probability at least $1 - d/|S|$.`,
      T`$d + 1$ values pin down a degree-$d$ polynomial, and $d$ values leave it completely free at any other point. That's the whole idea of secret sharing and of Reed–Solomon codes.`,
      T`When a randomized algorithm needs a large field, take a prime a bit larger than the degree times $1/\text{error}$.`,
      T`Encoding data as a polynomial turns "these strings differ somewhere" into "this polynomial is nonzero", which a random point detects.`,
    ],
    uses: [
      T`<b>Identity testing.</b> Checking whether a determinant, a product of matrices or an arithmetic circuit is identically zero, with no deterministic polynomial-time algorithm known in general.`,
      T`<b>Matchings.</b> A graph has a perfect matching exactly when its Tutte matrix has a nonzero determinant, which gives fast randomized and parallel matching algorithms.`,
      T`<b>Fingerprinting and communication.</b> Equality of $n$-bit strings with $O(\log n)$ bits of communication, and string matching by rolling hashes (Karp–Rabin).`,
      T`<b>Codes and cryptography.</b> Reed–Solomon codes, Shamir secret sharing, $k$-wise independent hashing, and the polynomial checks inside PCPs and interactive proofs.`,
    ],
    refs: [
      { title: "Probability and Computing", by: "Michael Mitzenmacher and Eli Upfal", year: 2017, note: T`Chapter 1 opens with verifying polynomial identities by random evaluation, and builds probability around it.` },
      { title: "Randomized Algorithms", by: "Rajeev Motwani and Prabhakar Raghavan", year: 1995, note: T`Chapter 7 covers algebraic techniques, including Schwartz–Zippel, fingerprinting and matchings via determinants.` },
      { title: "A Computational Introduction to Number Theory and Algebra", by: "Victor Shoup", year: 2008, url: "https://shoup.net/ntb/", note: T`Finite fields, polynomial arithmetic and interpolation, with algorithms and proofs.` },
    ],
  },

  problems: [
    {
      id: "inverse",
      title: T`Dividing mod $p$`,
      level: 1,
      gen: (r) => r.pick([{ p: 7, a: 3 }, { p: 11, a: 2 }, { p: 13, a: 5 }, { p: 7, a: 2 }, { p: 11, a: 4 }]),
      prompt: (p) => T`In $\F_{${p.p}}$, the integers mod $${p.p}$, what is the inverse of $${p.a}$? Give the number $x$ in $\{1, \dots, ${p.p - 1}\}$ with $${p.a}x \equiv 1$.`,
      answer: { type: "number", int: true, value: (p) => inverse(p.a, p.p), traps: [{ value: (p) => p.p - p.a, say: T`That's the additive inverse, the $x$ with $a + x \equiv 0$.` }] },
      hints: [(p) => T`Look for a multiple of $${p.a}$ that is one more than a multiple of $${p.p}$.`],
      solution: (p) => T`$${p.a}\cdot${inverse(p.a, p.p)} = ${p.a * inverse(p.a, p.p)} = ${Math.floor((p.a * inverse(p.a, p.p)) / p.p)}\cdot${p.p} + 1$, so the inverse is $${inverse(p.a, p.p)}$. Because $${p.p}$ is prime, every nonzero element has an inverse, and that's what makes $\F_{${p.p}}$ a field.`,
      takeaway: "Mod a prime, every nonzero number has an inverse.",
      followups: [
        {
          id: "inverse-fermat",
          title: "A big power",
          teaser: "Fermat's little theorem shortens exponents.",
          level: 1,
          prompt: (p) => T`What is $${p.a}^{100} \bmod ${p.p}$?`,
          answer: { type: "number", int: true, value: (p) => powMod(p.a, 100, p.p) },
          hints: [(p) => T`By Fermat, $${p.a}^{${p.p - 1}} \equiv 1$, so you can reduce the exponent mod $${p.p - 1}$.`, (p) => T`$100 = ${Math.floor(100 / (p.p - 1))}\cdot${p.p - 1} + ${100 % (p.p - 1)}$.`],
          solution: (p) => T`$${p.a}^{100} = \big(${p.a}^{${p.p - 1}}\big)^{${Math.floor(100 / (p.p - 1))}}\cdot ${p.a}^{${100 % (p.p - 1)}} \equiv ${p.a}^{${100 % (p.p - 1)}} \equiv ${powMod(p.a, 100, p.p)}$. Exponents live mod $p - 1$, which is also why $a^{p-2}$ is the inverse of $a$.`,
          takeaway: T`Exponents can be reduced mod $p - 1$.`,
        },
      ],
    },

    {
      id: "interp",
      title: "Three points determine a quadratic",
      level: 2,
      gen: (r) => {
        const c = [r.int(0, 6), r.int(0, 6), r.int(1, 6)];
        return { c, v: [0, 1, 2].map((x) => evalPoly(c, x, 7)) };
      },
      prompt: (p) => T`$P$ is a polynomial of degree at most $2$ over $\F_7$ with $P(0) = ${p.v[0]}$, $P(1) = ${p.v[1]}$ and $P(2) = ${p.v[2]}$. What is $P(3)$, as a number from $0$ to $6$?`,
      answer: { type: "number", int: true, value: (p) => evalPoly(p.c, 3, 7) },
      hints: [T`Either solve for the coefficients, or use the shortcut that the third difference of a quadratic is zero.`, T`$P(3) - 3P(2) + 3P(1) - P(0) = 0$, so $P(3) = P(0) - 3P(1) + 3P(2)$, reduced mod $7$.`],
      solution: (p) => T`$P(3) = P(0) - 3P(1) + 3P(2) = ${p.v[0]} - ${3 * p.v[1]} + ${3 * p.v[2]} = ${p.v[0] - 3 * p.v[1] + 3 * p.v[2]} \equiv ${evalPoly(p.c, 3, 7)} \pmod 7$. Solving for the coefficients gives the same answer, $P(x) = ${showPoly(p.c.map((x) => x)).replace(/x²/g, "x^2")}$. Three values determine a quadratic, so the fourth is forced.`,
      takeaway: T`$d + 1$ values determine a polynomial of degree at most $d$.`,
      followups: [
        {
          id: "interp-count",
          title: "Only two points",
          teaser: "What if you know less?",
          level: 1,
          prompt: (p) => T`How many polynomials of degree at most $2$ over $\F_7$ satisfy just $P(0) = ${p.v[0]}$ and $P(1) = ${p.v[1]}$?`,
          answer: { type: "number", int: true, value: () => 7, traps: [{ value: () => 1, say: "Two points don't determine a quadratic." }] },
          hints: [T`Any value of $P(2)$ gives three points, and three points give exactly one quadratic.`],
          solution: () => T`$7$, one for each possible value of $P(2)$. Knowing two values of a quadratic tells you nothing at all about a third point. Shamir's secret sharing hides the secret $P(0)$ this way, from anyone holding too few shares.`,
          takeaway: T`$d$ values of a polynomial of degree at most $d$ leave any other value completely free.`,
        },
        {
          id: "interp-mod6",
          title: "Not a field",
          teaser: "What breaks without a prime?",
          level: 2,
          prompt: () => T`Work mod $6$ instead. How many $x \in \{0, 1, \dots, 5\}$ satisfy $x^2 + x \equiv 0 \pmod 6$?`,
          answer: { type: "number", int: true, value: () => 4, traps: [{ value: () => 2, say: "That's what a field would allow. Try all six values." }] },
          hints: [T`$x^2 + x = x(x + 1)$. Try each $x$.`],
          solution: () => T`$x = 0, 2, 3, 5$ all work, since $x(x + 1)$ is $0, 6, 12, 30$, all multiples of $6$. A degree-$2$ polynomial with four roots is possible because mod $6$ there are zero divisors, $2 \cdot 3 = 0$. Over a field, $ab = 0$ forces $a = 0$ or $b = 0$, and that's where the root bound comes from.`,
          takeaway: "The root bound needs a field. Composite moduli break it.",
        },
      ],
    },

    {
      id: "sz",
      title: "Schwartz–Zippel",
      level: 1,
      gen: (r) => r.pick([{ d: 10, S: 1000, k: 3 }, { d: 4, S: 100, k: 5 }, { d: 20, S: 1000, k: 4 }, { d: 3, S: 30, k: 6 }]),
      prompt: (p) => T`$P$ is a nonzero polynomial in many variables with total degree $${p.d}$. You set each variable independently to a uniform element of a set $S$ with $|S| = ${comma(p.S)}$. At most what is the probability that $P$ evaluates to $0$?`,
      answer: { type: "number", value: (p) => p.d / p.S, traps: [{ value: (p) => 1 / p.S, say: "The degree matters. A nonzero polynomial can vanish on up to $d/|S|$ of the points." }] },
      hints: [T`The bound is $d/|S|$, whatever the number of variables.`],
      solution: (p) => T`$\frac{${p.d}}{${comma(p.S)}} = ${p.d / p.S}$. The number of variables doesn't appear at all, which is what makes the lemma so useful for polynomials too big to write down.`,
      takeaway: T`A nonzero polynomial of degree $d$ vanishes at a random point with probability at most $d/|S|$.`,
      followups: [
        {
          id: "sz-repeat",
          title: "Repeat until sure",
          teaser: "Drive the error down.",
          level: 1,
          prompt: () => T`You repeat with independent random points, and declare $P$ to be zero only if it vanishes every time. How many repetitions make the chance of being fooled at most $10^{-6}$?`,
          answer: { type: "number", int: true, value: (p) => p.k },
          hints: [(p) => T`After $k$ independent tries the error is at most $(${p.d / p.S})^k$.`],
          solution: (p) => T`You need $(${p.d / p.S})^k \le 10^{-6}$, and the smallest such $k$ is $${p.k}$. A larger $S$ would also work, often better, since it costs only a few more bits per number.`,
          takeaway: "Independent repetitions multiply a one-sided error.",
        },
      ],
    },

    {
      id: "fingerprint",
      title: "Comparing two huge files",
      level: 2,
      gen: (r) => r.pick([{ ne: 6, pe: 9 }, { ne: 6, pe: 12 }, { ne: 9, pe: 12 }]),
      prompt: (p) => T`Alice and Bob each hold a file of $n = 10^{${p.ne}}$ bits. They read their files as polynomials $A$ and $B$ of degree less than $n$ over $\F_q$, for a prime $q$ just above $10^{${p.pe}}$. Alice picks a uniform $r \in \F_q$ and sends $r$ and $A(r)$. If the files differ, at most what is the chance that $B(r) = A(r)$?`,
      answer: { type: "number", approx: true, value: (p) => 10 ** (p.ne - p.pe) },
      hints: [T`$A - B$ is a nonzero polynomial of degree less than $n$. How many roots can it have?`],
      solution: (p) => T`$A - B$ has fewer than $n$ roots, so a uniform $r$ is one of them with probability below $\frac{n}{q} \approx \frac{10^{${p.ne}}}{10^{${p.pe}}} = 10^{${p.ne - p.pe}}$. Bob compares and is fooled only that rarely.`,
      takeaway: "Fingerprints compare long strings with a few numbers.",
      followups: [
        {
          id: "fingerprint-bits",
          title: "How much is sent?",
          teaser: "Count the bits.",
          level: 1,
          prompt: (p) => T`About how many bits does Alice send, for $r$ and $A(r)$ together?`,
          answer: { type: "number", approx: true, value: (p) => 2 * p.pe * Math.log2(10) },
          hints: [(p) => T`Each element of $\F_q$ takes about $\log_2 q \approx ${p.pe} \log_2 10$ bits, and $\log_2 10 \approx 3.32$.`],
          solution: (p) => T`Two field elements of about $\log_2 10^{${p.pe}} \approx ${Math.round(p.pe * Math.log2(10))}$ bits each, so about $${Math.round(2 * p.pe * Math.log2(10))}$ bits, against $10^{${p.ne}}$ bits to send the whole file. Any deterministic protocol for equality needs $n$ bits, so randomness is exponentially cheaper here.`,
          takeaway: T`Randomized equality testing costs $O(\log n)$ bits instead of $n$.`,
        },
      ],
    },

    {
      id: "matching-ones",
      title: "Matchings from a determinant",
      level: 2,
      prompt: () => T`A bipartite graph has a perfect matching exactly when the determinant of its Edmonds matrix, with a variable $x_{ij}$ in place of each edge and $0$ elsewhere, is not identically zero. Why not simply set every $x_{ij} = 1$ and check whether that number is nonzero?`,
      answer: {
        type: "choice",
        options: () => [T`The determinant adds the matchings with signs, so they can cancel. For the $4$-cycle it gives $1 - 1 = 0$`, "It would work, but it is slower than plugging in random values", T`The determinant of a $0/1$ matrix is always $0$ or $\pm1$`, "It would count the matchings, and counting takes exponential time"],
        correct: () => 0,
        why: [null, T`It isn't slower, it's wrong. Try the $4$-cycle.`, T`$0/1$ matrices can have large determinants, and that isn't the issue anyway.`, "The determinant takes polynomial time. It's the permanent that counts matchings."],
      },
      hints: [T`Expand the determinant as a signed sum over permutations. Each perfect matching gives one term.`, T`Try the $4$-cycle, whose $2\times2$ biadjacency matrix is all ones.`],
      solution: () => T`$\det = \sum_\sigma \operatorname{sgn}(\sigma)\prod_i x_{i\sigma(i)}$, with one term for each perfect matching. With every variable equal to $1$ the terms are $\pm1$ and can cancel. The $4$-cycle has two perfect matchings, yet $\det\begin{pmatrix}1&1\\1&1\end{pmatrix} = 0$. As polynomials, different matchings give different monomials, which can't cancel, so the symbolic determinant is nonzero. Random values from a set $S$ keep it nonzero with probability at least $1 - n/|S|$ by Schwartz–Zippel. The permanent adds the same terms without signs and does count the matchings, but computing it is #P-hard.`,
      takeaway: "A determinant adds matchings with signs, so plug in random values, not ones, to avoid cancellation.",
    },

    {
      id: "secret",
      title: "Sharing a secret",
      level: 1,
      gen: (r) => ({ q: r.pick([97, 101, 257]) }),
      prompt: (p) => T`To share a secret $s \in \F_{${p.q}}$ so that any $3$ people can recover it, pick a random polynomial $P$ of degree at most $2$ with $P(0) = s$, and give person $i$ the share $P(i)$. Two people pool their shares. How many values of the secret are consistent with what they know?`,
      answer: { type: "number", int: true, value: (p) => p.q, traps: [{ value: () => 1, say: "Two points don't determine a quadratic." }] },
      hints: [T`For each candidate secret $s$, is there a quadratic through $(0, s)$ and the two shares?`],
      solution: (p) => T`All $${p.q}$ of them. For each candidate $s$, the three points $(0, s)$ and the two shares determine exactly one quadratic, and they were all equally likely. So two shares reveal nothing about $s$, while any three determine $P$ and hence $s = P(0)$.`,
      takeaway: T`Threshold $k$ means a polynomial of degree $k - 1$, and $k - 1$ shares reveal nothing.`,
      followups: [
        {
          id: "secret-three",
          title: "A third share",
          teaser: "One more person joins.",
          level: 1,
          prompt: () => T`A third person joins with their share. Now how many secrets are consistent?`,
          answer: { type: "number", int: true, value: () => 1 },
          hints: [T`Three points determine a polynomial of degree at most $2$.`],
          solution: () => T`Exactly $1$. Interpolating through the three shares gives $P$, and then $s = P(0)$. Going from two shares to three takes the group from knowing nothing to knowing everything.`,
          takeaway: "The $k$-th share takes you from no information to full information.",
        },
      ],
    },
    {
      id: "irreducible",
      title: "Quadratics with no roots",
      level: 2,
      gen: (r) => ({ p: r.pick([5, 7, 11]) }),
      prompt: (p) => T`How many monic quadratics $x^2 + bx + c$ over $\F_{${p.p}}$ have no root in $\F_{${p.p}}$?`,
      answer: {
        type: "number", int: true,
        value: (p) => (p.p * (p.p - 1)) / 2,
        traps: [{ value: (p) => (p.p * (p.p + 1)) / 2, say: "That's the number that do have a root." }],
      },
      hints: [T`Count the ones with a root instead. Each is $(x - a)(x - b)$ for an unordered pair $\{a, b\}$, possibly with $a = b$.`, (p) => T`There are $\binom{${p.p}}{2} + ${p.p}$ such pairs, out of $${p.p}^2$ monic quadratics.`],
      solution: (p) => T`$${p.p}^2 - \frac{${p.p}\cdot${p.p + 1}}{2} = \frac{${p.p}\cdot${p.p - 1}}{2} = ${(p.p * (p.p - 1)) / 2}$. A quadratic with no root is irreducible, and any one of them builds the field $\F_{${p.p * p.p}}$ as $\F_{${p.p}}[x]/(x^2 + bx + c)$. In general about a $\frac1d$ fraction of monic polynomials of degree $d$ are irreducible, the polynomial version of the prime number theorem, so random search finds them fast.`,
      takeaway: T`About half of monic quadratics over $\F_p$ are irreducible, and about $\frac1d$ in degree $d$.`,
      check: (p) => { let c = 0; for (let b = 0; b < p.p; b++) for (let cc = 0; cc < p.p; cc++) { let root = false; for (let x = 0; x < p.p; x++) if ((x * x + b * x + cc) % p.p === 0) root = true; if (!root) c++; } return { value: c, tol: 1e-9 }; },
    },
    {
      id: "rootsofunity",
      title: T`Roots of unity mod $p$`,
      level: 2,
      gen: (r) => r.pick([{ p: 13, k: 3 }, { p: 11, k: 3 }, { p: 17, k: 4 }, { p: 23, k: 6 }, { p: 19, k: 6 }]),
      prompt: (p) => T`How many $x \in \F_{${p.p}}$ satisfy $x^{${p.k}} = 1$?`,
      answer: {
        type: "number", int: true,
        value: (p) => { const g = (a, b) => (b ? g(b, a % b) : a); return g(p.k, p.p - 1); },
        traps: [{ value: (p) => p.k, say: T`A polynomial of degree $k$ has at most $k$ roots, but it can have fewer.` }],
      },
      hints: [
        T`The nonzero elements of $\F_p$ form a cyclic group of order $p - 1$ under multiplication, generated by some $g$.`,
        T`$x = g^a$ satisfies $x^k = 1$ exactly when $p - 1$ divides $ak$.`,
      ],
      solution: (p) => { const g = (a, b) => (b ? g(b, a % b) : a); const d = g(p.k, p.p - 1); return T`In a cyclic group of order $${p.p - 1}$, the solutions of $x^{${p.k}} = 1$ form the subgroup of order $\gcd(${p.k}, ${p.p - 1}) = ${d}$. So there are $${d}$. The cyclic structure of $\F_p^\times$ is what makes the number-theoretic transform work. Taking $p - 1$ divisible by a large power of $2$, like $p = 998{,}244{,}353 = 119\cdot2^{23} + 1$, gives the roots of unity an FFT needs.`; },
      takeaway: T`$x^k = 1$ has exactly $\gcd(k, p - 1)$ solutions in $\F_p$, because $\F_p^\times$ is cyclic.`,
      check: (p) => { let c = 0; for (let x = 1; x < p.p; x++) { let y = 1; for (let i = 0; i < p.k; i++) y = (y * x) % p.p; if (y === 1) c++; } return { value: c, tol: 1e-9 }; },
    },
    {
      id: "countirred",
      title: "How many irreducible polynomials?",
      level: 3,
      gen: (r) => r.pick([{ q: 2, d: 6 }, { q: 3, d: 4 }]),
      prompt: (p) => T`How many monic irreducible polynomials of degree $${p.d}$ are there over $\F_{${p.q}}$?`,
      answer: {
        type: "number", int: true,
        value: (p) => (p.q === 2 ? 9 : 18),
        traps: [{ value: (p) => Math.round((p.q ** p.d - p.q) / p.d), say: (p) => T`Removing only the elements of $\F_{${p.q}}$ isn't enough. Elements of every proper subfield of $\F_{${p.q}^{${p.d}}}$ have minimal polynomials of smaller degree.` }],
      },
      hints: [
        (p) => T`Each element of $\F_{${p.q}^{${p.d}}}$ has a minimal polynomial over $\F_{${p.q}}$ whose degree divides $${p.d}$, and each monic irreducible of degree $e \mid ${p.d}$ has $e$ distinct roots there. So $x^{${p.q}^{${p.d}}} - x$ is the product of all monic irreducibles of degree dividing $${p.d}$.`,
        (p) => T`Comparing degrees gives $${p.q}^{${p.d}} = \sum_{e \mid ${p.d}} e\,N_e$, where $N_e$ counts the irreducibles of degree $e$. Find $N_1, N_2, \ldots$ in turn.`,
      ],
      solution: (p) => (p.q === 2
        ? T`$N_1 = 2$. Then $4 = N_1 + 2N_2$ gives $N_2 = 1$, $8 = N_1 + 3N_3$ gives $N_3 = 2$, and $64 = N_1 + 2N_2 + 3N_3 + 6N_6 = 10 + 6N_6$ gives $N_6 = 9$.`
        : T`$N_1 = 3$. Then $9 = N_1 + 2N_2$ gives $N_2 = 3$, and $81 = N_1 + 2N_2 + 4N_4 = 9 + 4N_4$ gives $N_4 = 18$.`)
        + T` In general $N_d = \frac1d\sum_{e\mid d}\mu(e)\,q^{d/e} \approx \frac{q^d}{d}$, so a random monic polynomial of degree $d$ is irreducible with probability about $\frac1d$. That's why the standard way to build $\F_{q^d}$, trying random polynomials until one is irreducible, takes about $d$ tries.`,
      takeaway: T`$x^{q^d} - x$ is the product of the monic irreducibles of degree dividing $d$, so about $\frac{q^d}{d}$ of them have degree exactly $d$.`,
      check: (p) => {
        const { q, d } = p;
        const all = (deg) => { const out = []; for (let k = 0; k < q ** deg; k++) { const c = []; let x = k; for (let i = 0; i < deg; i++) { c.push(x % q); x = Math.floor(x / q); } c.push(1); out.push(c); } return out; };
        const divides = (g, f) => { const r = f.slice(), m = g.length - 1; for (let i = r.length - 1; i >= m; i--) { const c = r[i]; if (!c) continue; for (let j = 0; j <= m; j++) r[i - m + j] = (((r[i - m + j] - c * g[j]) % q) + q) % q; } return r.every((x) => x === 0); };
        const small = []; for (let e = 1; e <= d / 2; e++) small.push(...all(e));
        return { value: all(d).filter((f) => !small.some((g) => divides(g, f))).length, tol: 1e-9 };
      },
    },
  ],
};
