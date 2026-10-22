// Numerics shared by the problems, the playgrounds and tools/check.mjs.
// Nothing here touches the DOM, so the checker can import it under Node.

export const GAMMA = 0.5772156649015329; // Euler–Mascheroni
export const LN2 = Math.LN2;

// ------------------------------------------------------------ random numbers

// mulberry32: small, fast, seedable. Problems draw their parameters from it so
// a seed reproduces a problem exactly.
export function rng(seed = (Math.random() * 2 ** 32) >>> 0) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r = () => next();
  r.seed = seed;
  r.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));        // inclusive
  r.pick = (arr) => arr[Math.floor(next() * arr.length)];
  r.shuffle = (arr) => {
    const a2 = arr.slice();
    for (let i = a2.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [a2[i], a2[j]] = [a2[j], a2[i]];
    }
    return a2;
  };
  r.normal = () => {
    let u = 0;
    while (u === 0) u = next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * next());
  };
  r.exp = (rate = 1) => -Math.log(1 - next()) / rate;
  r.bern = (p) => next() < p;
  r.binom = (n, p) => {
    if (p <= 0) return 0;
    if (p >= 1) return n;
    if (n < 40) { let s = 0; for (let i = 0; i < n; i++) if (next() < p) s++; return s; }
    const m = Math.floor((n + 1) * p);
    return fromMode(next, m, Math.exp(binomLogPmf(n, p, m)), (k) => ((n - k) / (k + 1)) * (p / (1 - p)), 0, n);
  };
  r.poisson = (lam) => {
    if (lam <= 0) return 0;
    const m = Math.floor(lam);
    return fromMode(next, m, Math.exp(poissonLogPmf(lam, m)), (k) => lam / (k + 1), 0, Infinity);
  };
  return r;
}

// Exact inverse-transform sampling for a unimodal pmf, searching outward from
// the mode m: pm = P(m), up(k) = P(k+1)/P(k). Takes O(standard deviation) steps.
function fromMode(next, m, pm, up, lo0, hi0) {
  let u = next() - pm;
  if (u <= 0) return m;
  let lo = m, hi = m, plo = pm, phi = pm;
  for (let guard = 0; guard < 1e7; guard++) {
    if (hi < hi0) { phi *= up(hi); hi++; u -= phi; if (u <= 0) return hi; }
    if (lo > lo0) { plo /= up(lo - 1); lo--; u -= plo; if (u <= 0) return lo; }
    if ((hi >= hi0 || phi < 1e-300) && (lo <= lo0 || plo < 1e-300)) break;
  }
  return m;
}

// ------------------------------------------------------------ factorials and friends

const FACT = [1];
for (let i = 1; i <= 170; i++) FACT[i] = FACT[i - 1] * i;
const LFACT = [0];
for (let i = 1; i <= 2000; i++) LFACT[i] = LFACT[i - 1] + Math.log(i);

// Lanczos approximation (g = 7), good to ~15 digits for x > 0.
const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
export function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1;
  let a = LANCZOS[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += LANCZOS[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
export function gamma(x) {
  if (Number.isInteger(x) && x >= 1 && x <= 171) return FACT[x - 1];
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x));
  return Math.exp(lgamma(x));
}
export function factorial(n) {
  if (Number.isInteger(n) && n >= 0) return n <= 170 ? FACT[n] : Infinity;
  return gamma(n + 1);
}
export function lfact(n) {
  return Number.isInteger(n) && n >= 0 && n <= 2000 ? LFACT[n] : lgamma(n + 1);
}
export function logChoose(n, k) {
  if (k < 0 || k > n) return -Infinity;
  return lfact(n) - lfact(k) - lfact(n - k);
}
export function choose(n, k) {
  if (k < 0 || k > n) return 0;
  if (!Number.isInteger(n) || !Number.isInteger(k)) return Math.exp(logChoose(n, k));
  k = Math.min(k, n - k);
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return c < 2 ** 53 ? Math.round(c) : c;
}

export function harmonic(n) {
  if (n <= 0) return 0;
  if (n <= 100000 && Number.isInteger(n)) {
    let s = 0;
    for (let k = n; k >= 1; k--) s += 1 / k; // small terms first
    return s;
  }
  const n2 = n * n;
  return Math.log(n) + GAMMA + 1 / (2 * n) - 1 / (12 * n2) + 1 / (120 * n2 * n2);
}
export function harmonic2(n) { // sum of 1/k^2
  let s = 0;
  for (let k = Math.min(n, 1e6); k >= 1; k--) s += 1 / (k * k);
  return s;
}

// log(sum(exp(xs))) without overflow
export function logSumExp(xs) {
  let m = -Infinity;
  for (const x of xs) if (x > m) m = x;
  if (m === -Infinity) return -Infinity;
  let s = 0;
  for (const x of xs) s += Math.exp(x - m);
  return m + Math.log(s);
}

// ------------------------------------------------------------ distributions

export function binomLogPmf(n, p, k) {
  if (k < 0 || k > n) return -Infinity;
  if (p === 0) return k === 0 ? 0 : -Infinity;
  if (p === 1) return k === n ? 0 : -Infinity;
  return logChoose(n, k) + k * Math.log(p) + (n - k) * Math.log1p(-p);
}
export const binomPmf = (n, p, k) => Math.exp(binomLogPmf(n, p, k));
// log Pr[Bin(n,p) >= k]
export function binomLogTailGE(n, p, k) {
  k = Math.max(0, Math.ceil(k));
  if (k > n) return -Infinity;
  const terms = [];
  for (let j = k; j <= n; j++) {
    const t = binomLogPmf(n, p, j);
    terms.push(t);
    if (j > n * p && terms.length > 50 && t < terms[0] - 50) break;
  }
  return logSumExp(terms);
}
export const binomTailGE = (n, p, k) => Math.exp(binomLogTailGE(n, p, k));
// Pr[Bin(n,p) <= k]
export function binomCdf(n, p, k) {
  k = Math.floor(k);
  if (k < 0) return 0;
  if (k >= n) return 1;
  const terms = [];
  for (let j = 0; j <= k; j++) terms.push(binomLogPmf(n, p, j));
  return Math.min(1, Math.exp(logSumExp(terms)));
}

export function poissonLogPmf(lam, k) {
  if (k < 0) return -Infinity;
  if (lam === 0) return k === 0 ? 0 : -Infinity;
  return -lam + k * Math.log(lam) - lfact(k);
}
export const poissonPmf = (lam, k) => Math.exp(poissonLogPmf(lam, k));
export function poissonTailGE(lam, k) {
  if (k <= 0) return 1;
  let s = 0;
  for (let j = 0; j < k; j++) s += poissonPmf(lam, j);
  if (s < 0.5) return 1 - s;
  // sum the tail directly when it is small, so it keeps its relative accuracy
  const terms = [];
  for (let j = k; j < k + 400 + 20 * lam; j++) {
    const t = poissonLogPmf(lam, j);
    terms.push(t);
    if (t < terms[0] - 40) break;
  }
  return Math.exp(logSumExp(terms));
}

// Complementary error function; fractional error below 1.2e-7 everywhere
// (Numerical Recipes, erfcc), which keeps relative accuracy far into the tail.
export function erfc(x) {
  const z = Math.abs(x);
  const t = 1 / (1 + 0.5 * z);
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? r : 2 - r;
}
export const normalCdf = (x) => 0.5 * erfc(-x / Math.SQRT2);
export const normalTail = (x) => 0.5 * erfc(x / Math.SQRT2); // Pr[Z >= x]
export const normalPdf = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);

// Acklam's inverse normal CDF (relative error < 1.2e-9).
export function normalQuantile(p) {
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const lo = 0.02425;
  if (p < lo) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  if (p > 1 - lo) return -normalQuantile(1 - p);
  const q = p - 0.5, r = q * q;
  return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
}

// Beta(a, b) density and CDF (the CDF by Simpson's rule; plenty for plots and problems).
export function betaPdf(a, b, x) {
  if (x <= 0 || x >= 1) {
    if (x === 0 && a === 1) return b;
    if (x === 1 && b === 1) return a;
    return 0;
  }
  return Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log1p(-x) - (lgamma(a) + lgamma(b) - lgamma(a + b)));
}
export function betaCdf(a, b, x, steps = 2000) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  // substitute x = t^(1/a) near 0 would be nicer; plain Simpson on a fine grid is enough here
  const h = x / steps;
  let s = betaPdf(a, b, 1e-12) + betaPdf(a, b, x);
  for (let i = 1; i < steps; i++) s += (i % 2 ? 4 : 2) * betaPdf(a, b, i * h);
  return Math.min(1, (s * h) / 3);
}

// ------------------------------------------------------------ information

export const log2 = Math.log2;
export function h2(p) { // binary entropy in bits
  if (p <= 0 || p >= 1) return 0;
  return -p * Math.log2(p) - (1 - p) * Math.log2(1 - p);
}
export function entropy(ps, base = 2) {
  let s = 0;
  for (const p of ps) if (p > 0) s -= p * Math.log(p);
  return s / Math.log(base);
}
export function klBern(q, p) { // D(q || p) in nats
  const t = (a, b) => (a === 0 ? 0 : a * Math.log(a / b));
  return t(q, p) + t(1 - q, 1 - p);
}

// Huffman code lengths for probabilities ps (returns array of lengths).
export function huffmanLengths(ps) {
  const n = ps.length;
  if (n === 1) return [1];
  let nodes = ps.map((p, i) => ({ p, leaves: [i] }));
  const len = new Array(n).fill(0);
  while (nodes.length > 1) {
    nodes.sort((a, b) => a.p - b.p || a.leaves[0] - b.leaves[0]);
    const [x, y] = nodes.splice(0, 2);
    for (const i of x.leaves) len[i]++;
    for (const i of y.leaves) len[i]++;
    nodes.push({ p: x.p + y.p, leaves: x.leaves.concat(y.leaves) });
  }
  return len;
}

// ------------------------------------------------------------ linear algebra

// Eigen-decomposition of a symmetric matrix by cyclic Jacobi rotations.
// Returns { values (ascending), vectors (vectors[k] is the k-th eigenvector) }.
export function symEigen(M) {
  const n = M.length;
  const A = M.map((r) => r.slice());
  const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j];
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = A[p][q];
        if (Math.abs(apq) < 1e-300) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * apq);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k][p], akq = A[k][q];
          A[k][p] = c * akp - s * akq;
          A[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k], aqk = A[q][k];
          A[p][k] = c * apk - s * aqk;
          A[q][k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k][p], vkq = V[k][q];
          V[k][p] = c * vkp - s * vkq;
          V[k][q] = s * vkp + c * vkq;
        }
      }
    }
  }
  const order = A.map((r, i) => i).sort((i, j) => A[i][i] - A[j][j]);
  return {
    values: order.map((i) => A[i][i]),
    vectors: order.map((i) => V.map((row) => row[i])),
  };
}

// ------------------------------------------------------------ Boolean Fourier analysis

export function popcount(x) {
  let c = 0;
  while (x) { x &= x - 1; c++; }
  return c;
}
// f is an array of length 2^n with values in R, indexed by a bitmask b where
// bit i set means x_i = -1. Returns fhat indexed by the bitmask of S.
export function walsh(f) {
  const a = f.slice();
  const N = a.length;
  for (let h = 1; h < N; h <<= 1) {
    for (let i = 0; i < N; i += h << 1) {
      for (let j = i; j < i + h; j++) {
        const x = a[j], y = a[j + h];
        a[j] = x + y;
        a[j + h] = x - y;
      }
    }
  }
  return a.map((v) => v / N);
}

// ------------------------------------------------------------ small helpers

export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export const range = (a, b, step = 1) => {
  const out = [];
  for (let x = a; step > 0 ? x <= b + 1e-12 : x >= b - 1e-12; x += step) out.push(+x.toFixed(12));
  return out;
};
export const sum = (xs) => xs.reduce((s, x) => s + x, 0);
export const mean = (xs) => sum(xs) / xs.length;

// Expected number of fair-coin flips until the pattern (a string of H/T) first appears:
// the sum of 2^k over every k where the length-k prefix equals the length-k suffix.
export function patternWait(pattern, alphabet = 2) {
  let s = 0;
  for (let k = 1; k <= pattern.length; k++) {
    if (pattern.slice(0, k) === pattern.slice(pattern.length - k)) s += Math.pow(alphabet, k);
  }
  return s;
}
