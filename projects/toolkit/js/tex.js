// Turns "text with $inline$ and $$display$$ math" into HTML with KaTeX.
// A literal dollar sign is written \$.

export const MACROS = {
  "\\E": "\\mathbb{E}",
  "\\Var": "\\operatorname{Var}",
  "\\Cov": "\\operatorname{Cov}",
  "\\Corr": "\\operatorname{Corr}",
  "\\eps": "\\varepsilon",
  "\\R": "\\mathbb{R}",
  "\\N": "\\mathbb{N}",
  "\\Z": "\\mathbb{Z}",
  "\\C": "\\mathbb{C}",
  "\\F": "\\mathbb{F}",
  "\\Bin": "\\operatorname{Bin}",
  "\\Poi": "\\operatorname{Poi}",
  "\\Geom": "\\operatorname{Geom}",
  "\\Expo": "\\operatorname{Exp}",
  "\\Ber": "\\operatorname{Ber}",
  "\\Unif": "\\operatorname{Unif}",
  "\\Betad": "\\operatorname{Beta}",
  "\\Inf": "\\operatorname{Inf}",
  "\\Stab": "\\operatorname{Stab}",
  "\\NS": "\\operatorname{NS}",
  "\\KL": "D_{\\mathrm{KL}}",
  "\\TV": "d_{\\mathrm{TV}}",
  "\\poly": "\\operatorname{poly}",
  "\\polylog": "\\operatorname{polylog}",
  "\\argmax": "\\operatorname*{arg\\,max}",
  "\\argmin": "\\operatorname*{arg\\,min}",
  "\\one": "\\mathbf{1}",
  "\\tr": "\\operatorname{tr}",
  "\\sgn": "\\operatorname{sgn}",
  "\\Maj": "\\operatorname{Maj}",
  "\\Th": "\\Theta",
  "\\cls": "\\mathsf{#1}",
};

let engine = null;     // katex, once loaded (window.katex in the page, the npm module in tools/)
let strict = false;    // tools/check.mjs turns this on so bad TeX fails loudly

export function setTexEngine(k, opts = {}) {
  engine = k;
  strict = !!opts.strict;
}

const cache = new Map();
// KaTeX's inline HTML ends by closing the last .base box, then .katex-html, then .katex.
const BASE_END = "</span></span></span>";
const TAIL = /(?:[-–'’][A-Za-z]+)?[.,;:!?)\]]*/y;

function render(src, display) {
  const key = (display ? "D" : "I") + src;
  if (cache.has(key)) return cache.get(key);
  const k = engine || (typeof window !== "undefined" ? window.katex : null);
  let html;
  if (!k) {
    html = `<code>${escapeHtml(src)}</code>`;
  } else {
    html = k.renderToString(src, {
      displayMode: display,
      macros: { ...MACROS },
      throwOnError: strict,
      strict: strict ? "error" : "ignore",
      trust: false,
      output: "html",
    });
  }
  // fitmath.js reads the source back to rewrap a display formula that is wider than a phone
  if (display && k) html = html.replace('<span class="katex-display">', `<span class="katex-display" data-tex="${escapeHtml(src)}">`);
  if (k) cache.set(key, html);
  return html;
}

// Top-level spaces become places a line may break, and each word of a top-level \text{...}
// gets its own box, so a long display formula can wrap like a sentence. A formula that is one
// aligned or gathered block becomes its rows, each starting a new line and free to wrap.
const BLOCK_ENV = /^\s*\\begin\{(aligned|gathered)\}([\s\S]*)\\end\{\1\}\s*$/;

function rows(body) {
  const out = [];
  let cur = "", depth = 0;
  for (let i = 0; i < body.length; ) {
    const m = /^\\([A-Za-z]+|.)/.exec(body.slice(i));
    if (m) {
      if (m[1] === "begin" || m[1] === "left") depth++;
      if (m[1] === "end" || m[1] === "right") depth--;
      i += m[0].length;
      if (depth === 0 && m[1] === "\\") { out.push(cur); cur = ""; continue; }
      cur += m[0];
      continue;
    }
    const ch = body[i++];
    if (ch === "{") depth++;
    if (ch === "}") depth--;
    if (!(depth === 0 && ch === "&")) cur += ch;
  }
  return [...out, cur].filter((r) => r.trim());
}

function breakable(src) {
  const env = BLOCK_ENV.exec(src);
  if (env) return rows(env[2]).map(breakable).join(" \\newline ");
  let out = "", depth = 0;
  for (let i = 0; i < src.length; ) {
    const ch = src[i];
    if (ch === "{") { depth++; out += ch; i++; continue; }
    if (ch === "}") { depth--; out += ch; i++; continue; }
    if (ch !== "\\") { out += ch; i++; continue; }
    const m = /^\\([A-Za-z]+|.)/.exec(src.slice(i));
    const cmd = m[1];
    i += m[0].length;
    if (cmd === "begin" || cmd === "left") depth++;
    if (cmd === "end" || cmd === "right") depth--;
    if (depth === 0 && (cmd === "quad" || cmd === "qquad")) { out += "\\quad\\allowbreak "; continue; }
    if (depth === 0 && cmd === "text" && src[i] === "{") {
      let j = i + 1, d = 1;
      while (j < src.length && d) { if (src[j] === "{") d++; else if (src[j] === "}") d--; j++; }
      const words = src.slice(i + 1, j - 1).match(/\s*\S+\s*|\s+/g) || [""];
      out += words.map((w) => `\\text{${w}}`).join("\\allowbreak ");
      i = j;
      continue;
    }
    out += m[0];
  }
  return out;
}

// A display formula set as inline math in display style, which breaks at relations,
// binary operators and the points above.
export function wrappedDisplay(src) {
  return render("\\displaystyle " + breakable(src), false);
}

// **bold** and *italic* in the text between formulas
const md = (t) => t.replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])\*([^*\s][^*\n]*?)\*(?=[\s.,;:)!?]|$)/g, "$1<i>$2</i>");

export function tex(s) {
  if (s == null) return "";
  // Bold can wrap a formula, as in **$k$-wise independent**, so it is handled before the
  // text is split at the formulas. Math never contains **.
  s = String(s).replace(/\*\*([^*\n]+?)\*\*/g, "<b>$1</b>");
  let out = "", buf = "";
  let i = 0;
  const flush = () => { out += md(buf); buf = ""; };
  while (i < s.length) {
    const ch = s[i];
    if (ch === "\\" && s[i + 1] === "$") { buf += "$"; i += 2; continue; }
    if (ch === "$") {
      flush();
      const display = s[i + 1] === "$";
      const open = display ? 2 : 1;
      let close = i + open;
      for (;;) {
        close = s.indexOf(display ? "$$" : "$", close);
        if (close < 0 || s[close - 1] !== "\\") break;
        close += 1;
      }
      if (close < 0) {
        if (strict) throw new Error(`unclosed $ in: ${s.slice(i, i + 60)}`);
        out += s.slice(i);
        break;
      }
      let html = render(s.slice(i + open, close), display);
      i = close + open;
      // Keep the punctuation (or a suffix like "-th") that follows inline math on the same
      // line, by putting it inside the formula's last box, which never breaks.
      TAIL.lastIndex = i;
      const tail = display ? null : TAIL.exec(s);
      if (tail && tail[0] && html.endsWith(BASE_END) && html.includes('class="base"')) {
        html = html.slice(0, -BASE_END.length) + `<span class="tp">${escapeHtml(tail[0])}</span>` + BASE_END;
        i += tail[0].length;
      }
      out += html;
      continue;
    }
    buf += ch;
    i++;
  }
  flush();
  return out;
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
