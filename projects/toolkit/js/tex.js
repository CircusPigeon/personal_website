// Turns "text with $inline$ and $$display$$ math" into HTML with KaTeX.
// A literal dollar sign is written \$.

export const MACROS = {
  "\\E": "\\mathbb{E}",
  "\\Var": "\\operatorname{Var}",
  "\\Cov": "\\operatorname{Cov}",
  "\\eps": "\\varepsilon",
  "\\R": "\\mathbb{R}",
  "\\N": "\\mathbb{N}",
  "\\Z": "\\mathbb{Z}",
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
  if (k) cache.set(key, html);
  return html;
}

// **bold** and *italic* in the text between formulas
const md = (t) => t.replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])\*([^*\s][^*\n]*?)\*(?=[\s.,;:)!?]|$)/g, "$1<i>$2</i>");

export function tex(s) {
  if (s == null) return "";
  s = String(s);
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
      out += render(s.slice(i + open, close), display);
      i = close + open;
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
