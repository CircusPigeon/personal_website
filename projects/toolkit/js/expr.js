// Answers are typed as expressions: "1/e", "exp(-12.5)", "C(100,50)/2^100",
// "52*H(52)", "1 - (5/6)^6", "37%". This parses and evaluates them.

import { factorial, choose, harmonic, gamma } from "./num.js?v=4d2ba9affb8a";

const FUNCS = {
  // log is base 2, as in theory papers. ln is the natural log.
  exp: Math.exp, ln: Math.log, log: Math.log2, log2: Math.log2, lg: Math.log2, log10: Math.log10,
  sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round,
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
  C: choose, binom: choose, choose: choose, nCr: choose, fact: factorial, H: harmonic, Gamma: gamma,
  min: Math.min, max: Math.max,
};
const CONSTS = { e: Math.E, pi: Math.PI, "π": Math.PI, phi: (1 + Math.sqrt(5)) / 2, inf: Infinity, gamma: 0.5772156649015329 };

const SYMBOLS = { "×": "*", "·": "*", "⋅": "*", "÷": "/", "−": "-", "–": "-", "√": "sqrt", "**": "^" };

function tokenize(src) {
  const toks = [];
  let s = src.replace(/\*\*|[×·⋅÷−–√]/g, (m) => (SYMBOLS[m] === "sqrt" ? " sqrt " : SYMBOLS[m]));
  s = s.replace(/,(?=\d{3}(\D|$))/g, (m, _g, off) => {
    // "10,000" is a thousands separator unless we are inside a function call like C(10,000)
    const before = s.slice(0, off);
    const depth = (before.match(/\(/g) || []).length - (before.match(/\)/g) || []).length;
    return depth > 0 ? m : "";
  });
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const num = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i));
    if (num) {
      toks.push({ t: "num", v: parseFloat(num[0]) });
      i += num[0].length;
      continue;
    }
    const id = /^[A-Za-zπ_][A-Za-z0-9_]*/.exec(s.slice(i));
    if (id) {
      let name = id[0];
      i += name.length;
      if (!(name in FUNCS) && !(name in CONSTS)) {
        // "ln2" means ln(2); "2pi" is handled by implicit multiplication
        const split = /^([A-Za-z]+?)(\d+(\.\d+)?)$/.exec(name);
        if (split && (split[1] in FUNCS || split[1] in CONSTS)) {
          toks.push({ t: "id", v: split[1] });
          toks.push({ t: "num", v: parseFloat(split[2]) });
          continue;
        }
      }
      toks.push({ t: "id", v: name });
      continue;
    }
    if ("+-*/^()!%,".includes(c)) { toks.push({ t: c }); i++; continue; }
    throw new Error(`unknown symbol "${c}"`);
  }
  return toks;
}

function parse(toks) {
  let pos = 0;
  const peek = () => toks[pos];
  const eat = (t) => {
    const k = toks[pos];
    if (!k || k.t !== t) throw new Error(t === ")" ? "missing )" : `expected ${t}`);
    pos++;
    return k;
  };
  const startsPrimary = (k) => k && (k.t === "num" || k.t === "id" || k.t === "(");

  function expr() {
    let v = term();
    while (peek() && (peek().t === "+" || peek().t === "-")) {
      const op = toks[pos++].t;
      const r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }
  function term() {
    let v = unary();
    for (;;) {
      const k = peek();
      if (k && (k.t === "*" || k.t === "/")) {
        pos++;
        const r = unary();
        v = k.t === "*" ? v * r : v / r;
      } else if (startsPrimary(k)) {
        v *= power(); // implicit multiplication: 2pi, 3(4+1), n ln n
      } else break;
    }
    return v;
  }
  function unary() {
    const k = peek();
    if (k && k.t === "-") { pos++; return -unary(); }
    if (k && k.t === "+") { pos++; return unary(); }
    return power();
  }
  function power() {
    const base = postfix();
    if (peek() && peek().t === "^") {
      pos++;
      return Math.pow(base, unary()); // right-associative; 2^-3 works
    }
    return base;
  }
  function postfix() {
    let v = primary();
    while (peek() && (peek().t === "!" || peek().t === "%")) {
      const op = toks[pos++].t;
      v = op === "!" ? factorial(v) : v / 100;
    }
    return v;
  }
  function primary() {
    const k = peek();
    if (!k) throw new Error("unfinished");
    if (k.t === "num") { pos++; return k.v; }
    if (k.t === "(") {
      pos++;
      const v = expr();
      eat(")");
      return v;
    }
    if (k.t === "id") {
      pos++;
      if (k.v in FUNCS) {
        const f = FUNCS[k.v];
        if (peek() && peek().t === "(") {
          pos++;
          const args = [expr()];
          while (peek() && peek().t === ",") { pos++; args.push(expr()); }
          eat(")");
          return f(...args);
        }
        // "ln 2", "sqrt 2": apply to the next power-level expression
        return f(power());
      }
      if (k.v in CONSTS) return CONSTS[k.v];
      throw new Error(`unknown name "${k.v}"`);
    }
    throw new Error(`unexpected "${k.t}"`);
  }

  const v = expr();
  if (pos < toks.length) throw new Error(`unexpected "${toks[pos].t === "num" ? toks[pos].v : toks[pos].t}"`);
  return v;
}

// Returns { value } or { error }.
export function evaluate(src) {
  const s = String(src || "").trim();
  if (!s) return { error: "" };
  try {
    const value = parse(tokenize(s));
    if (typeof value !== "number" || Number.isNaN(value)) return { error: "not a number" };
    return { value };
  } catch (e) {
    return { error: e.message };
  }
}
