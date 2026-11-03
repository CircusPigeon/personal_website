// Number formatting for text, ticks and TeX.

const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };

function trim(s) {
  return s.includes(".") && !s.includes("e") ? s.replace(/0+$/, "").replace(/\.$/, "") : s;
}

// toPrecision switches to exponent form when sig is smaller than the number of
// integer digits, as in (150.3).toPrecision(2) = "1.5e+2". Spell those out.
const prec = (x, sig) => { const s = x.toPrecision(sig); return s.includes("e") ? String(+s) : trim(s); };

function split(x, sig) {
  let e = Math.floor(Math.log10(Math.abs(x)));
  let mant = +(x / Math.pow(10, e)).toPrecision(sig);
  if (Math.abs(mant) >= 10) { mant /= 10; e += 1; }
  return { mant: trim(mant.toPrecision(sig)), e };
}

// Plain text, e.g. 0.137, 12,345, 3.73×10⁻⁶
export function fmt(x, sig = 3) {
  if (x == null || Number.isNaN(x)) return "–";
  if (!Number.isFinite(x)) return x > 0 ? "∞" : "−∞";
  if (x === 0) return "0";
  const a = Math.abs(x);
  if (a >= 1e6 || a < 1e-3) {
    const { mant, e } = split(x, sig);
    const pow = `10${String(e).split("").map((c) => SUP[c]).join("")}`;
    return mant === "1" ? pow : mant === "-1" ? `−${pow}` : `${mant}×${pow}`;
  }
  if (Number.isInteger(x)) return x.toLocaleString("en-US");
  if (a >= 1000) return Math.round(x).toLocaleString("en-US");
  return prec(x, sig);
}

// TeX, e.g. 0.1370, 12{,}345, 3.727 \times 10^{-6}
export function fmtTex(x, sig = 4) {
  if (!Number.isFinite(x)) return x > 0 ? "\\infty" : "-\\infty";
  if (x === 0) return "0";
  const a = Math.abs(x);
  if (a >= 1e6 || a < 1e-3) {
    const { mant, e } = split(x, sig);
    return mant === "1" ? `10^{${e}}` : mant === "-1" ? `-10^{${e}}` : `${mant} \\times 10^{${e}}`;
  }
  if (Number.isInteger(x)) return x.toLocaleString("en-US").replace(/,/g, "{,}");
  if (a >= 1000) return (+x.toPrecision(sig + 1)).toLocaleString("en-US", { maximumFractionDigits: 2 }).replace(/,/g, "{,}");
  return prec(x, sig);
}

// Fixed decimals, trimmed: fix(0.10, 3) = "0.1"
export function fix(x, d = 3) {
  return trim(x.toFixed(d));
}

export const pct = (x, d = 1) => `${trim((100 * x).toFixed(d))}%`;
