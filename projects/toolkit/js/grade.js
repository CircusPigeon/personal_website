// Grading for numeric answers, shared by the problem card and tools/check.mjs.
//
// A problem marks its answer `approx` when people reach it with rounded logs,
// Stirling or a stated approximation. Those accept 3% (an integer answer 0.5%,
// or its own slack if larger). Every answer also counts as right when it is the
// target correctly rounded to the digits typed, with at least two significant
// figures, so "0.69" is right for 0.6882 and "13800" for 13816.

export const APPROX_TOL = 0.03;

export const relTol = (ans) => (ans.approx ? Math.max(ans.tol ?? 0, APPROX_TOL) : ans.tol ?? 0.01);
export const intSlack = (ans, target) => Math.max(ans.slack || 0, ans.approx ? 0.005 * Math.abs(target) : 0);
export const absTol = (ans, target) => Math.max(ans.abs || 0, relTol(ans) * Math.abs(target));

// Half a unit in the last typed digit, or null if the input isn't a plain
// decimal with two or more significant figures.
function typedHalfUnit(raw) {
  const m = /^\s*-?(\d*)(?:\.(\d*))?\s*(%?)\s*$/.exec(raw ?? "");
  if (!m || !(m[1] || m[2])) return null;
  const whole = m[1].replace(/^0+/, "");
  const frac = m[2] ?? "";
  let sig, exp;
  if (m[2] !== undefined) {
    sig = (whole + frac).replace(/^0+/, "").length;
    exp = -frac.length;
  } else {
    const core = whole.replace(/0+$/, "");
    sig = core.length;
    exp = whole.length - core.length;
  }
  if (sig < 2) return null;
  return (0.5 * 10 ** exp) / (m[3] ? 100 : 1);
}

export function isRight(ans, v, p, raw) {
  const target = ans.value(p);
  if (ans.int) return Math.abs(v - target) <= intSlack(ans, target) + 1e-9 && Math.abs(v - Math.round(v)) < 1e-9;
  if (Math.abs(v - target) <= absTol(ans, target) + 1e-12) return true;
  const half = typedHalfUnit(raw);
  return half != null && Math.abs(v - target) <= half * (1 + 1e-9);
}

export function isClose(ans, v, p) {
  const target = ans.value(p);
  if (ans.int) return Math.abs(v - target) <= Math.max(2, 0.05 * Math.abs(target));
  return Math.abs(v - target) <= Math.max(10 * absTol(ans, target), 0.1 * Math.abs(target));
}
