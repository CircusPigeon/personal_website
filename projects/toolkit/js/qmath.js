// Small complex linear algebra for the quantum topics: complex numbers as [re, im],
// matrices as arrays of rows, and eigenvalues of Hermitian matrices.

export const C = (re, im = 0) => [re, im];
export const cadd = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const csub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
export const cscale = (a, s) => [a[0] * s, a[1] * s];
export const conj = (a) => [a[0], -a[1]];
export const abs2 = (a) => a[0] * a[0] + a[1] * a[1];
export const cexp = (t) => [Math.cos(t), Math.sin(t)]; // e^{it}

// Matrices with complex entries. Real numbers are promoted.
const cx = (v) => (Array.isArray(v) ? v : [v, 0]);
export const mat = (rows) => rows.map((r) => r.map(cx));
export const zeros = (n, m = n) => Array.from({ length: n }, () => Array.from({ length: m }, () => [0, 0]));
export const eye = (n) => zeros(n).map((r, i) => r.map((v, j) => (i === j ? [1, 0] : v)));
export function mmul(A, B) {
  const n = A.length, m = B[0].length, k = B.length;
  const out = zeros(n, m);
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    let s = [0, 0];
    for (let t = 0; t < k; t++) s = cadd(s, cmul(A[i][t], B[t][j]));
    out[i][j] = s;
  }
  return out;
}
export const dagger = (A) => A[0].map((_, j) => A.map((r) => conj(r[j])));
export const madd = (A, B) => A.map((r, i) => r.map((v, j) => cadd(v, B[i][j])));
export const mscale = (A, s) => A.map((r) => r.map((v) => (Array.isArray(s) ? cmul(v, s) : cscale(v, s))));
export const trace = (A) => A.reduce((s, r, i) => cadd(s, r[i]), [0, 0]);
export function kron(A, B) {
  const out = zeros(A.length * B.length, A[0].length * B[0].length);
  for (let i = 0; i < A.length; i++) for (let j = 0; j < A[0].length; j++)
    for (let k = 0; k < B.length; k++) for (let l = 0; l < B[0].length; l++)
      out[i * B.length + k][j * B[0].length + l] = cmul(A[i][j], B[k][l]);
  return out;
}
// |v><v| for a column vector given as an array of complex numbers
export const outer = (v, w = v) => v.map((a) => w.map((b) => cmul(a, conj(b))));
export const apply = (A, v) => A.map((r) => r.reduce((s, a, j) => cadd(s, cmul(a, v[j])), [0, 0]));
export const inner = (v, w) => v.reduce((s, a, i) => cadd(s, cmul(conj(a), w[i])), [0, 0]); // <v|w>

// Partial trace of a matrix on systems of dimension dA * dB.
export function ptraceB(M, dA, dB) {
  const out = zeros(dA);
  for (let i = 0; i < dA; i++) for (let j = 0; j < dA; j++)
    for (let b = 0; b < dB; b++) out[i][j] = cadd(out[i][j], M[i * dB + b][j * dB + b]);
  return out;
}
export function ptraceA(M, dA, dB) {
  const out = zeros(dB);
  for (let i = 0; i < dB; i++) for (let j = 0; j < dB; j++)
    for (let a = 0; a < dA; a++) out[i][j] = cadd(out[i][j], M[a * dB + i][a * dB + j]);
  return out;
}
// Partial transpose on the second system.
export function ptransposeB(M, dA, dB) {
  const out = zeros(dA * dB);
  for (let a = 0; a < dA; a++) for (let b = 0; b < dB; b++)
    for (let a2 = 0; a2 < dA; a2++) for (let b2 = 0; b2 < dB; b2++)
      out[a * dB + b][a2 * dB + b2] = M[a * dB + b2][a2 * dB + b];
  return out;
}

// Eigenvalues of a real symmetric matrix by Jacobi rotations.
export function symEig(S) {
  const n = S.length, a = S.map((r) => r.slice());
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-22) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-15) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) {
        const akp = a[k][p], akq = a[k][q];
        a[k][p] = c * akp - s * akq;
        a[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < n; k++) {
        const apk = a[p][k], aqk = a[q][k];
        a[p][k] = c * apk - s * aqk;
        a[q][k] = s * apk + c * aqk;
      }
    }
  }
  return a.map((r, i) => r[i]).sort((x, y) => x - y);
}
// Eigenvalues of a Hermitian matrix H = A + iB, from the real symmetric [[A, -B], [B, A]],
// whose spectrum is H's with every eigenvalue doubled.
export function hermEig(H) {
  const n = H.length, R = Array.from({ length: 2 * n }, () => new Array(2 * n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const [re, im] = H[i][j];
    R[i][j] = re; R[i + n][j + n] = re;
    R[i][j + n] = -im; R[i + n][j] = im;
  }
  return symEig(R).filter((_, i) => i % 2 === 0);
}
// Trace norm of a Hermitian matrix, the sum of its absolute eigenvalues.
export const traceNorm = (H) => hermEig(H).reduce((s, x) => s + Math.abs(x), 0);
// von Neumann entropy in bits
export const entropy = (rho) => hermEig(rho).reduce((s, x) => (x > 1e-12 ? s - x * Math.log2(x) : s), 0);

export const PAULI = {
  I: mat([[1, 0], [0, 1]]),
  X: mat([[0, 1], [1, 0]]),
  Y: mat([[0, [0, -1]], [[0, 1], 0]]),
  Z: mat([[1, 0], [0, -1]]),
};
export const H = mat([[Math.SQRT1_2, Math.SQRT1_2], [Math.SQRT1_2, -Math.SQRT1_2]]);
export const ket = (...amps) => amps.map(cx);
// real qubit state at angle t (radians) in the x-z plane of amplitudes
export const realState = (t) => [[Math.cos(t), 0], [Math.sin(t), 0]];
// Bloch vector of a pure qubit state [a, b]
export function bloch([a, b]) {
  const ab = cmul(conj(a), b);
  return [2 * ab[0], 2 * ab[1], abs2(a) - abs2(b)];
}

// n-qubit state vectors (arrays of 2^n complex amplitudes, qubit 0 the most significant bit)
export const basisState = (n, x = 0) => Array.from({ length: 1 << n }, (_, i) => (i === x ? [1, 0] : [0, 0]));
export function gate1(state, U, q, n) {
  const out = state.map((a) => a.slice()), bit = 1 << (n - 1 - q);
  for (let i = 0; i < state.length; i++) {
    if (i & bit) continue;
    const a = state[i], b = state[i | bit];
    out[i] = cadd(cmul(U[0][0], a), cmul(U[0][1], b));
    out[i | bit] = cadd(cmul(U[1][0], a), cmul(U[1][1], b));
  }
  return out;
}
// U on qubit t when qubit c is 1
export function controlled(state, U, c, t, n) {
  const cb = 1 << (n - 1 - c), tb = 1 << (n - 1 - t), out = state.map((a) => a.slice());
  for (let i = 0; i < state.length; i++) {
    if (!(i & cb) || i & tb) continue;
    const a = state[i], b = state[i | tb];
    out[i] = cadd(cmul(U[0][0], a), cmul(U[0][1], b));
    out[i | tb] = cadd(cmul(U[1][0], a), cmul(U[1][1], b));
  }
  return out;
}
// probability that qubit q reads b
export const probBit = (state, q, n, b = 1) => state.reduce((s, a, i) => (((i >> (n - 1 - q)) & 1) === b ? s + abs2(a) : s), 0);
