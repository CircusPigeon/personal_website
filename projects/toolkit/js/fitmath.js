// Keeps each inline formula on one line when it fits the column it sits in, so prose never
// breaks in the middle of an equation. A formula wider than its column breaks at relations.

const BLOCK = new Set(["block", "list-item", "flex", "grid", "flow-root", "table-caption"]);

// width available to a formula: the content box of the nearest block around it
function room(el) {
  for (let a = el.parentElement; a; a = a.parentElement) {
    const cs = getComputedStyle(a);
    if (cs.display === "table-cell") return (a.closest("table")?.parentElement?.clientWidth || innerWidth) * 0.6;
    if (BLOCK.has(cs.display)) return a.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  }
  return innerWidth;
}

// KaTeX may break after any top-level relation or operator. For a formula too wide to keep
// whole, glue the pieces between relations together where they fit, so it breaks at = or <=
// the way TeX prefers, and only falls back to breaking at + or - inside a piece that can't fit.
function pieces(el, limit) {
  const groups = [];
  let cur = [], w = 0;
  const close = () => { if (cur.length > 1 && w <= limit) groups.push(cur); cur = []; w = 0; };
  for (const b of el.querySelectorAll(":scope > .katex-html > .base")) {
    cur.push(b);
    w += b.getBoundingClientRect().width;
    const last = [...b.children].reverse().find((c) => !c.classList.contains("mspace") && !c.classList.contains("tp"));
    if (last?.classList.contains("mrel")) close();
  }
  close();
  return groups;
}

function fit() {
  const els = [...document.querySelectorAll(".katex:not([data-fit])")]
    .filter((el) => !el.closest(".katex-display") && el.getClientRects().length);
  if (!els.length) return;
  // reads, then writes, then reads, then writes, so the page lays out twice at most
  const limits = els.map(room);
  els.forEach((el) => el.classList.add("nw"));
  const widths = els.map((el) => el.getBoundingClientRect().width);
  const glue = els.map((el, i) => (widths[i] > limits[i] + 0.5 ? pieces(el, limits[i]) : null));
  els.forEach((el, i) => {
    if (glue[i]) {
      el.classList.remove("nw");
      for (const g of glue[i]) {
        const span = document.createElement("span");
        span.className = "nwc";
        g[0].before(span);
        span.append(...g);
      }
    }
    el.dataset.fit = "";
  });
}

// measure everything again, after the column width or the fonts change
const refit = () => {
  document.querySelectorAll(".katex[data-fit]").forEach((el) => {
    el.classList.remove("nw");
    el.querySelectorAll(".nwc").forEach((span) => span.replaceWith(...span.childNodes));
    delete el.dataset.fit;
  });
  fit();
};

export function watchMath(root = document.body) {
  // new formulas, and hidden ones that become visible. Observer callbacks run before the
  // next paint, so a formula never shows up broken first.
  new MutationObserver(fit).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "open", "hidden"] });
  let w = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth === w) return;
    w = innerWidth;
    refit();
  });
  document.fonts?.addEventListener?.("loadingdone", refit);
  fit();
}
