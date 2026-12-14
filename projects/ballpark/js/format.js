// Units, number formatting and parsing.
//
// Every answer is stored in a canonical unit (metres, kilograms, km/h, °C,
// ...).  The unit table says how to show it in the metric and imperial
// systems; anything not in the table is a plain noun ("bones", "people")
// shown as-is.

const IMP = (u, f) => ({ u, f });

export const UNITS = {
  m: { dim: "length", base: 1, metric: "m", imp: IMP("ft", 3.28084) },
  km: { dim: "length", base: 1000, metric: "km", imp: IMP("mi", 0.621371) },
  cm: { dim: "length", base: 0.01, metric: "cm", imp: IMP("in", 0.393701) },
  mm: { dim: "length", base: 0.001, metric: "mm", imp: IMP("in", 0.0393701) },
  um: { dim: "length", base: 1e-6, metric: "µm" },
  kg: { dim: "mass", base: 1, metric: "kg", imp: IMP("lb", 2.20462) },
  g: { dim: "mass", base: 0.001, metric: "g", imp: IMP("oz", 0.035274) },
  t: { dim: "mass", base: 1000, metric: "tonnes", imp: IMP("US tons", 1.10231) },
  km2: { dim: "area", base: 1, metric: "km²", imp: IMP("sq mi", 0.386102) },
  m2: { dim: "area", base: 1e-6, metric: "m²", imp: IMP("sq ft", 10.7639) },
  kmh: { dim: "speed", base: 1, metric: "km/h", imp: IMP("mph", 0.621371) },
  kms: { dim: "speed", base: 3600, metric: "km/s", imp: IMP("mi/s", 0.621371) },
  L: { dim: "volume", base: 1, metric: "liters", imp: IMP("gallons", 0.264172) },
  mL: { dim: "volume", base: 0.001, metric: "mL", imp: IMP("fl oz", 0.033814) },
  perkm2: { dim: "density", base: 1, metric: "people per km²", imp: IMP("people per sq mi", 2.58999) },
  C: { dim: "temp", base: 1, metric: "°C", imp: { u: "°F", to: (c) => c * 9 / 5 + 32, from: (f) => (f - 32) * 5 / 9 } },
  USD: { dim: "money", base: 1, metric: "USD" },
  pct: { dim: "pct", base: 1, metric: "%" },
  year: { dim: "year", base: 1, metric: "" },
  s: { dim: "time", base: 1, metric: "s", clock: true },
  minutes: { dim: "time", base: 60, metric: "minutes" },
  hours: { dim: "time", base: 3600, metric: "hours" },
  days: { dim: "time", base: 86400, metric: "days" },
  weeks: { dim: "time", base: 604800, metric: "weeks" },
  months: { dim: "time", base: 2629800, metric: "months" },
  years: { dim: "time", base: 31557600, metric: "years" },
  "years old": { dim: "age", base: 1, metric: "years old" },
};

export const settings = { imperial: false };

// Hand-written text can carry both unit systems: "{{100 km/h ~~ 62 mph}}".
export function localize(text) {
  return String(text ?? "").replace(/\{\{(.*?) ~~ (.*?)\}\}/g, (_, metric, imperial) => (settings.imperial ? imperial : metric));
}

export function unitInfo(code) {
  return UNITS[code] || { dim: "count", base: 1, metric: code, noun: true };
}

// Canonical value -> number in the unit the player sees.
export function toDisplay(v, code) {
  const u = unitInfo(code);
  if (settings.imperial && u.imp) return u.imp.to ? u.imp.to(v) : v * u.imp.f;
  return v;
}

export function fromDisplay(v, code) {
  const u = unitInfo(code);
  if (settings.imperial && u.imp) return u.imp.from ? u.imp.from(v) : v / u.imp.f;
  return v;
}

export function unitLabel(code, v) {
  const u = unitInfo(code);
  if (code === "year" || code === "pct" || code === "USD" || code === "") return "";
  const lab = settings.imperial && u.imp ? u.imp.u : localize(u.metric);
  if (v !== undefined && Math.abs(v) === 1) return singular(lab);
  return lab;
}

function singular(lab) {
  const map = { people: "person", children: "child", feet: "foot", teeth: "tooth", mice: "mouse", geese: "goose" };
  if (map[lab]) return map[lab];
  if (/(ss|us|is)$/.test(lab)) return lab;
  if (/ies$/.test(lab)) return lab.slice(0, -3) + "y";
  if (/(ches|shes|xes|ses)$/.test(lab)) return lab.slice(0, -2);
  if (/s$/.test(lab) && !/[^a-z]s$/i.test(lab.slice(-2))) return lab.slice(0, -1);
  return lab;
}

// Canonical value of `code` in its dimension's base unit, for comparing
// two different questions (km vs m, minutes vs days).
export function toBase(v, code) {
  const u = unitInfo(code);
  return v * (u.base || 1);
}

// ------------------------------------------------------------ formatting

const BIG = [
  [1e18, "quintillion"], [1e15, "quadrillion"], [1e12, "trillion"],
  [1e9, "billion"], [1e6, "million"],
];

const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };

export function sig(v, n) {
  if (v === 0 || !isFinite(v)) return v;
  const d = n - Math.floor(Math.log10(Math.abs(v))) - 1;
  const p = Math.pow(10, d);
  return Math.round(v * p) / p;
}

function trimZeros(s) {
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
}

// Plain number with a sensible number of digits: 384,400 / 5.97 / 0.037.
export function plainNumber(v, digits = 3) {
  const a = Math.abs(v);
  if (a === 0) return "0";
  if (a >= 1000) {
    const r = a >= 1e5 ? Math.round(sig(v, Math.max(digits, 4))) : Math.round(v);
    return r.toLocaleString("en-US");
  }
  const r = sig(v, digits);
  const dec = Math.max(0, digits - 1 - Math.floor(Math.log10(Math.abs(r || 1))));
  return trimZeros(r.toFixed(Math.min(dec, 6)));
}

// "8.2 billion", "211 million", "43,477", "8.07 × 10⁶⁷".
export function friendlyNumber(v, digits = 3) {
  const a = Math.abs(v);
  if (a >= 1e21) {
    const e = Math.floor(Math.log10(a));
    const m = trimZeros((v / Math.pow(10, e)).toFixed(2));
    return `${m} × 10${String(e).split("").map((c) => SUP[c]).join("")}`;
  }
  for (const [n, word] of BIG) {
    if (a >= n * 0.9995) {
      const x = sig(v / n, digits);
      return `${trimZeros(x.toFixed(Math.max(0, digits - 1 - Math.floor(Math.log10(Math.abs(x) || 1)))))} ${word}`;
    }
  }
  return plainNumber(v, a >= 1000 ? 4 : digits);
}

export function formatYear(y) {
  const r = Math.round(y);
  if (r <= 0) return `${Math.max(1, -r)} BC`;  // stored as -44 for 44 BC
  if (r < 1000) return `AD ${r}`;
  return String(r);
}

function formatClock(sec) {
  const s = Math.abs(sec);
  if (s < 60) return `${trimZeros(sig(s, 3).toFixed(2))} s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rest = s - h * 3600 - m * 60;
  const ss = rest % 1 ? rest.toFixed(2).padStart(5, "0") : String(Math.round(rest)).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

// The full display string of a canonical value, with unit.
export function formatValue(v, code, opts = {}) {
  const digits = opts.digits || 3;
  if (code === "year") return formatYear(v);
  const u = unitInfo(code);
  if (u.clock) return formatClock(v);
  const d = toDisplay(v, code);
  if (code === "pct") return `${plainNumber(d, Math.abs(d) < 10 ? 2 : 3)}%`;
  if (code === "USD") {
    const a = Math.abs(d);
    if (a < 1) return `$${trimZeros(sig(d, 2).toFixed(3))}`;
    if (a < 1000) return `$${a % 1 && a < 100 ? d.toFixed(2) : plainNumber(d, 4)}`;
    return `$${friendlyNumber(d, digits)}`;
  }
  // A converted value is only as precise as the conversion: 10,700 m shows
  // as 35,100 ft, not 35,105 ft.
  const converted = settings.imperial && u.imp;
  const num = friendlyNumber(converted ? sig(d, 3) : d, digits);
  const lab = unitLabel(code, d);
  if (!lab) return num;
  const glue = /^[°%]/.test(lab) ? "" : " ";
  return `${num}${glue}${lab}`;
}

// Number part only (for slider tick labels): "1M", "500", "2k".
export function shortNumber(d) {
  d = sig(d, 3); // so 999,999.9 reads as 1M, not 1000k
  const a = Math.abs(d);
  const units = [[1e18, "Qi"], [1e15, "Q"], [1e12, "T"], [1e9, "B"], [1e6, "M"], [1e3, "k"]];
  if (a >= 1e21) {
    const e = Math.round(Math.log10(a));
    return `10${String(e).split("").map((c) => SUP[c]).join("")}`;
  }
  for (const [n, s] of units) {
    if (a >= n) return `${trimZeros(sig(d / n, 2).toString())}${s}`;
  }
  if (a >= 1) return trimZeros(sig(d, 3).toString());
  return trimZeros(sig(d, 2).toString());
}

export function shortValue(v, code) {
  if (code === "year") return formatYear(v);
  const d = toDisplay(v, code);
  if (code === "USD") return "$" + shortNumber(d);
  if (code === "pct") return shortNumber(d) + "%";
  const u = unitInfo(code);
  if (u.clock) return formatClock(v);
  return shortNumber(d);
}

// ------------------------------------------------------------ parsing

const WORDS = {
  k: 1e3, thousand: 1e3, m: 1e6, mm: 1e6, mil: 1e6, mill: 1e6, million: 1e6, millions: 1e6,
  b: 1e9, bn: 1e9, bil: 1e9, billion: 1e9, billions: 1e9, t: 1e12, tn: 1e12, tril: 1e12,
  trillion: 1e12, quadrillion: 1e15, qd: 1e15, quintillion: 1e18, sextillion: 1e21, septillion: 1e24,
  octillion: 1e27, hundred: 100, dozen: 12,
};

// Words that name the question's own unit in either system ("m", "mm", "t",
// "km", "ft", "tonnes"): these must never act as k/m/b/t multipliers.
function unitWords(code) {
  const u = unitInfo(code);
  const out = new Set([String(code).toLowerCase()]);
  for (const lab of [u.metric, u.imp && u.imp.u]) {
    if (lab) String(localize(lab)).toLowerCase().split(/\s+/).forEach((w) => out.add(w));
  }
  return out;
}

// Parse what a player typed into a number in the *display* unit.
// Accepts "8.2b", "8,200,000,000", "8.2 billion", "8.2e9", "3.5x10^6",
// "44 BC", "2:00:35", "$4 million", "71%".  Returns NaN if it cannot.
export function parseInput(text, code) {
  let s = String(text || "").trim().toLowerCase();
  if (!s) return NaN;
  if (code === "year") {
    const bc = /\b(bc|bce|b\.c\.)\b/.test(s);
    s = s.replace(/\b(bc|bce|b\.c\.|ad|ce|a\.d\.)\b/g, "").replace(/[,\s]/g, "");
    if (!/^[-+]?\d+(\.\d+)?$/.test(s)) return NaN;
    const y = parseFloat(s);
    return bc ? -Math.abs(y) : y;
  }
  if (unitInfo(code).clock && s.includes(":")) {
    const parts = s.replace(/[^\d:.]/g, "").split(":").map(Number);
    if (parts.some((p) => !isFinite(p))) return NaN;
    return parts.reduce((acc, p) => acc * 60 + p, 0);
  }
  s = s.replace(/[$€£%]/g, "").replace(/,/g, "").replace(/\s+/g, " ").trim();
  s = s.replace(/(\d)\s*[x×*]\s*10\s*\^\s*(-?\d+)/, "$1e$2").replace(/^10\s*\^\s*(-?\d+)/, "1e$1");
  const m = s.match(/^([-+]?\d*\.?\d+(?:e[-+]?\d+)?)\s*([a-z]*)\b(.*)$/);
  if (!m) return NaN;
  let v = parseFloat(m[1]);
  const word = m[2];
  // "330 m" on a metres question is 330 metres, not 330 million.
  if (word && unitWords(code).has(word)) return v;
  if (word && WORDS[word] !== undefined) {
    v *= WORDS[word];
    const more = m[3].trim().split(" ")[0];
    if (more && WORDS[more] && WORDS[more] >= 1e3) v *= WORDS[more]; // "2 thousand million"
  }
  return v;
}

// Words for how far off a guess was.
export function describeError(guess, answer, code) {
  if (code === "year") {
    const d = Math.round(guess) - Math.round(answer);
    if (d === 0) return "exactly right";
    const n = Math.abs(d);
    return `${n} year${n === 1 ? "" : "s"} too ${d > 0 ? "late" : "early"}`;
  }
  if (code === "pct") {
    const d = guess - answer;
    const n = Math.abs(d);
    if (n < 0.05) return "exactly right";
    return `${plainNumber(n, n < 10 ? 2 : 3)} point${n === 1 ? "" : "s"} too ${d > 0 ? "high" : "low"}`;
  }
  if (code === "C") {
    const d = toDisplay(guess, code) - toDisplay(answer, code);
    if (Math.abs(d) < 0.5) return "exactly right";
    return `${plainNumber(Math.abs(d), 3)}° too ${d > 0 ? "high" : "low"}`;
  }
  if (answer <= 0 || guess <= 0) return guess > answer ? "too high" : "too low";
  const r = guess / answer;
  if (Math.abs(r - 1) < 0.005) return "exactly right";
  if (r >= 2) return `${plainNumber(r, 2)}× too high`;
  if (r <= 0.5) return `${plainNumber(1 / r, 2)}× too low`;
  const p = Math.round(Math.abs(r - 1) * 100);
  return `${p}% too ${r > 1 ? "high" : "low"}`;
}
