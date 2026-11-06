// Prototype layouts for the list of areas on the home page, for comparing designs. They're turned
// on with ?home=<layout>&colour=<scheme> in the address and aren't linked from the site.

export const LAYOUTS = [
  ["rows", "Rows (now)"],
  ["squares", "Squares"],
  ["groups", "Groups"],
  ["wheel", "Wheel"],
  ["tabs", "Tabs"],
  ["index", "Index"],
];
export const COLOURS = [["soft", "Soft"], ["spectrum", "Spectrum"], ["themes", "By theme"], ["none", "None"]];
const DEFAULT_COLOUR = { rows: "spectrum", squares: "soft", groups: "themes", wheel: "spectrum", tabs: "spectrum", index: "themes" };

const SHORT = {
  asym: "Asymptotics", opt: "Optimization", prob: "Probability", conc: "Concentration", stat: "Statistics",
  four: "Fourier", algebra: "Algebra & codes", graph: "Graphs", geom: "Geometry", ds: "Data structures",
  alg: "Algorithms", models: "Models of computation", game: "Game theory", cplx: "Complexity", beyond: "Beyond NP",
  lower: "Lower bounds", quantum: "Quantum",
};

const GROUPS = [
  ["Foundations", ["asym", "opt"]],
  ["Probability", ["prob", "conc", "stat"]],
  ["Analysis & algebra", ["four", "algebra"]],
  ["Structures", ["graph", "geom", "ds"]],
  ["Algorithms", ["alg", "models", "game"]],
  ["Complexity", ["cplx", "beyond", "lower", "quantum"]],
];

const CSS = `
.hp-host.hp-switched { margin-bottom: 110px; }
#hp-switch { position: fixed; left: 50%; bottom: 12px; transform: translateX(-50%); z-index: 50; display: grid; gap: 3px; width: max-content; max-width: calc(100vw - 20px);
  padding: 5px; border-radius: 14px; background: color-mix(in srgb, var(--card) 92%, transparent); border: 1px solid var(--line); box-shadow: var(--shadow-lift); backdrop-filter: blur(8px); }
#hp-switch div { display: flex; gap: 2px; align-items: center; overflow-x: auto; scrollbar-width: none; }
#hp-switch span { flex: none; width: 52px; font: 700 0.62rem var(--display); color: var(--ink-3); padding-left: 6px; text-transform: uppercase; letter-spacing: 0.08em; }
#hp-switch a { flex: none; padding: 5px 9px; border-radius: 9px; font: 600 0.8rem var(--display); color: var(--ink-2); text-decoration: none; white-space: nowrap; }
#hp-switch a.on { background: var(--accent); color: #fff; }
.hp-ico, .hp-hubico { display: block; color: var(--c); flex: none; }
.hp-ico svg, .hp-spoke svg, .hp-hubico svg { display: block; width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

/* the topics of one area, as rows */
.hp-panel { --c: var(--accent); padding: 6px; border-radius: 18px; border: 1.5px solid color-mix(in srgb, var(--c) 45%, var(--line));
  background: color-mix(in srgb, var(--c) 6%, var(--bg)); animation: panel-in 0.18s ease-out; min-width: 0; }
.hp-squares > .hp-panel, .hp-group > .hp-panel { grid-column: 1 / -1; }
.hp-panel[hidden] { display: none; }
@media (prefers-reduced-motion: reduce) { .hp-panel { animation: none; } }
.hp-phead { display: flex; align-items: center; gap: 10px; padding: 8px 8px 10px 10px; }
.hp-phead .hp-ico { width: 26px; height: 26px; }
.hp-phead h3 { flex: 1; margin: 0; font-size: 1.08rem; }
.hp-list { display: grid; background: var(--card); border: 1px solid var(--line); border-radius: 13px; overflow: hidden; }
.hp-row { --c: var(--accent); display: grid; grid-template-columns: minmax(0, 1fr) auto 14px; align-items: center; gap: 12px; padding: 11px 12px 11px 14px;
  color: var(--ink); text-decoration: none; border-top: 1px solid var(--line); position: relative; }
.hp-row:first-child { border-top: 0; }
@media (hover: hover) { .hp-row:hover { background: color-mix(in srgb, var(--c) 8%, var(--card)); } }
.hp-rowname { display: block; font: 700 0.98rem/1.25 var(--display); letter-spacing: -0.015em; }
.hp-rowblurb { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-top: 2px; font-size: 0.84rem; line-height: 1.4; color: var(--ink-2); }
.hp-rowmeta { display: flex; align-items: center; gap: 8px; font-size: 0.74rem; color: var(--ink-3); white-space: nowrap; font-variant-numeric: tabular-nums; }
.hp-rowmeta .hp-bar { width: 44px; flex: none; }
.hp-chev { width: 14px; height: 14px; color: var(--ink-3); }
.hp-chev svg { display: block; width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.hp-bar { height: 4px; border-radius: 99px; background: var(--track); overflow: hidden; }
.hp-bar i { display: block; height: 100%; background: var(--accent); }
@media (max-width: 520px) { .hp-rowmeta .hp-bar { display: none; } .hp-row { gap: 10px; } }
@media (min-width: 760px) { .hp-rowblurb { -webkit-line-clamp: 1; } }

/* squares */
.hp-squares { display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 10px; }
.hp-sq { --c: var(--accent); aspect-ratio: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 9px; padding: 10px 8px;
  text-align: center; font: inherit; color: var(--ink); cursor: pointer; border-radius: 22px; border: 1px solid color-mix(in srgb, var(--c) 28%, var(--line));
  background: linear-gradient(170deg, color-mix(in srgb, var(--c) 16%, var(--card)), var(--card)); box-shadow: var(--shadow); transition: transform 0.18s, box-shadow 0.18s, border-color 0.18s; }
@media (hover: hover) { .hp-sq:hover { transform: translateY(-2px); box-shadow: var(--shadow-lift); border-color: color-mix(in srgb, var(--c) 60%, var(--line)); } }
.hp-sq.on { border-color: var(--c); box-shadow: 0 0 0 2px var(--c), var(--shadow); }
.hp-sq .hp-ico { width: 36px; height: 36px; }
.hp-sqname { font: 700 0.84rem/1.15 var(--display); letter-spacing: -0.01em; text-wrap: balance; }
.hp-sqn { font-size: 0.68rem; color: var(--ink-3); margin-top: -4px; }
.hp-soft .hp-sq { border-color: var(--line); background: linear-gradient(170deg, color-mix(in srgb, var(--c) 10%, var(--card)), var(--card) 75%); }
@media (hover: hover) { .hp-soft .hp-sq:hover { border-color: color-mix(in srgb, var(--c) 55%, var(--line)); } }
.hp-soft .hp-sq.on { border-color: var(--c); background: linear-gradient(170deg, color-mix(in srgb, var(--c) 22%, var(--card)), var(--card) 80%); }
@media (min-width: 640px) { .hp-squares { grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: 12px; } .hp-sq .hp-ico { width: 40px; height: 40px; } .hp-sqname { font-size: 0.9rem; } }

/* groups */
.hp-groups { display: grid; gap: 20px; }
.hp-group { display: grid; gap: 9px; }
.hp-gh { margin: 0; font: 700 0.72rem var(--display); letter-spacing: 0.1em; text-transform: uppercase; color: var(--ink-3); }
.hp-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.hp-chip { --c: var(--accent); display: inline-flex; align-items: center; gap: 9px; padding: 7px 11px 7px 8px; border-radius: 999px; cursor: pointer;
  font: 600 0.92rem var(--display); letter-spacing: -0.01em; color: var(--ink); border: 1px solid color-mix(in srgb, var(--c) 35%, var(--line));
  background: linear-gradient(100deg, color-mix(in srgb, var(--c) 22%, var(--card)), var(--card)); box-shadow: var(--shadow); transition: transform 0.18s, border-color 0.18s; }
@media (hover: hover) { .hp-chip:hover { transform: translateY(-1px); border-color: var(--c); } }
.hp-chip.on { border-color: var(--c); box-shadow: 0 0 0 1.5px var(--c); background: color-mix(in srgb, var(--c) 30%, var(--card)); }
.hp-chip .hp-ico { width: 24px; height: 24px; }
.hp-n { font: 600 0.7rem var(--body); color: var(--ink-3); background: var(--card-2); border: 1px solid var(--line); border-radius: 99px; padding: 0 6px; }
@media (min-width: 760px) {
  .hp-group { grid-template-columns: 170px minmax(0, 1fr); align-items: start; column-gap: 16px; }
  .hp-gh { padding-top: 13px; }
}

/* wheel */
.hp-wheelwrap { display: grid; gap: 16px; }
.hp-wheel { position: relative; width: min(100%, 440px); aspect-ratio: 1; margin: 0 auto; }
.hp-ring { position: absolute; inset: 0; width: 100%; height: 100%; }
.hp-ring circle { fill: none; stroke: var(--line); stroke-width: 0.6; }
.hp-spoke { --c: var(--accent); position: absolute; width: 13%; aspect-ratio: 1; transform: translate(-50%, -50%); border-radius: 50%; padding: 2.5%;
  color: var(--c); cursor: pointer; border: 1.5px solid color-mix(in srgb, var(--c) 45%, var(--line)); background: color-mix(in srgb, var(--c) 14%, var(--card));
  box-shadow: var(--shadow); transition: transform 0.18s, background 0.18s, color 0.18s; }
@media (hover: hover) { .hp-spoke:hover { transform: translate(-50%, -50%) scale(1.08); border-color: var(--c); } }
.hp-spoke.on { background: var(--c); color: var(--card); border-color: var(--c); transform: translate(-50%, -50%) scale(1.1); }
.hp-hub { --c: var(--accent); position: absolute; left: 50%; top: 50%; width: 54%; transform: translate(-50%, -50%);
  display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px; }
.hp-hubico { width: 40px; height: 40px; }
.hp-hubname { font: 700 clamp(1rem, 4.4vw, 1.3rem)/1.2 var(--display); letter-spacing: -0.02em; text-wrap: balance; }
.hp-hubmeta { font-size: 0.78rem; color: var(--ink-3); }
@media (min-width: 900px) {
  .hp-wheelwrap { grid-template-columns: 400px minmax(0, 1fr); align-items: start; }
  .hp-wheel { width: 400px; position: sticky; top: 16px; }
}

/* tabs */
.hp-tabs { display: grid; gap: 12px; min-width: 0; }
.hp-rail { display: flex; gap: 6px; overflow-x: auto; scroll-snap-type: x proximity; padding: 2px 2px 10px; min-width: 0; }
.hp-tab { --c: var(--accent); flex: none; scroll-snap-align: start; width: 84px; display: flex; flex-direction: column; align-items: center; gap: 6px;
  padding: 10px 6px 9px; border-radius: 14px; font: 600 0.72rem/1.15 var(--display); color: var(--ink-2); text-align: center; cursor: pointer;
  border: 1px solid var(--line); background: var(--card); box-shadow: var(--shadow); }
.hp-tab .hp-ico { width: 28px; height: 28px; }
.hp-tab.on { color: var(--ink); border-color: var(--c); background: color-mix(in srgb, var(--c) 20%, var(--card)); box-shadow: inset 0 -3px 0 var(--c), var(--shadow); }
@media (min-width: 860px) {
  .hp-tabs { grid-template-columns: 230px minmax(0, 1fr); align-items: start; gap: 18px; }
  .hp-rail { flex-direction: column; overflow: visible; padding: 0; gap: 3px; position: sticky; top: 16px; }
  .hp-tab { width: auto; flex-direction: row; gap: 10px; padding: 8px 12px; font-size: 0.9rem; text-align: left; box-shadow: none; border-color: transparent; background: none; }
  .hp-tab .hp-ico { width: 22px; height: 22px; }
  .hp-tab.on { background: color-mix(in srgb, var(--c) 18%, var(--card)); border-color: color-mix(in srgb, var(--c) 50%, var(--line)); box-shadow: inset 3px 0 0 var(--c); }
}

/* index */
.hp-index { columns: 1; column-gap: 14px; }
.hp-ix { --c: var(--accent); break-inside: avoid; margin: 0 0 14px; border-radius: 16px; overflow: hidden; background: var(--card); box-shadow: var(--shadow);
  border: 1px solid color-mix(in srgb, var(--c) 30%, var(--line)); }
.hp-ixh { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-bottom: 1px solid color-mix(in srgb, var(--c) 22%, var(--line));
  background: linear-gradient(100deg, color-mix(in srgb, var(--c) 24%, var(--card)), var(--card) 80%); }
.hp-ixh .hp-ico { width: 24px; height: 24px; }
.hp-ixname { flex: 1; font: 700 0.98rem/1.2 var(--display); letter-spacing: -0.015em; }
.hp-ixp { font: 600 0.74rem var(--display); color: var(--ink-2); background: var(--card); border: 1px solid var(--line); border-radius: 8px; padding: 3px 8px; cursor: pointer; }
.hp-ix ul { list-style: none; margin: 0; padding: 4px 0; }
.hp-ix li a { display: flex; align-items: baseline; gap: 10px; padding: 6px 12px; color: var(--ink); text-decoration: none; font-size: 0.92rem; line-height: 1.3; }
@media (hover: hover) { .hp-ix li a:hover { background: color-mix(in srgb, var(--c) 10%, var(--card)); } }
.hp-ixt { flex: 1; min-width: 0; }
.hp-ixs { font-size: 0.72rem; color: var(--ink-3); font-variant-numeric: tabular-nums; white-space: nowrap; }
@media (min-width: 640px) { .hp-index { columns: 2; } }
@media (min-width: 980px) { .hp-index { columns: 3; } }
`;

const CHEVRON = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';

function style() {
  if (document.getElementById("hp-style")) return;
  const s = document.createElement("style");
  s.id = "hp-style";
  s.textContent = CSS;
  document.head.appendChild(s);
}

export const colourFor = (layout, asked) => (COLOURS.some(([k]) => k === asked) ? asked : DEFAULT_COLOUR[layout] || "spectrum");

export function switcher(layout, colour) {
  const link = (l, c) => `?home=${l}&colour=${c}#/`;
  return `<nav id="hp-switch" aria-label="Home prototypes">
    <div><span>Layout</span>${LAYOUTS.map(([k, label]) => `<a href="${link(k, colourFor(k))}" class="${k === layout ? "on" : ""}">${label}</a>`).join("")}</div>
    <div><span>Colour</span>${COLOURS.map(([k, label]) => `<a href="${link(layout, k)}" class="${k === colour ? "on" : ""}">${label}</a>`).join("")}</div>
  </nav>`;
}

// The colour scheme works by redefining the area colours inside the prototype only.
function applyColour(host, colour, areas) {
  const ids = areas.map((a) => a.id);
  if (colour === "none") ids.forEach((id) => host.style.setProperty(`--a-${id}`, "var(--ink-2)"));
  if (colour === "themes") {
    for (const [, group] of GROUPS) {
      const lead = group.find((id) => ids.includes(id));
      group.forEach((id) => { if (id !== lead) host.style.setProperty(`--a-${id}`, `var(--a-${lead})`); });
    }
  }
}

const pct = (a, ctx) => { const [s, n] = ctx.progressOf(a); return n ? (100 * s) / n : 0; };

const topicRow = (t, ctx) => `
  <a class="hp-row" href="#/t/${t.id}" style="--c:var(--a-${t.area})">
    <span><span class="hp-rowname">${ctx.tex(t.name)}</span><span class="hp-rowblurb">${ctx.tex(t.blurb)}</span></span>
    <span class="hp-rowmeta"><span class="hp-bar"><i style="width:${t.problems.length ? (100 * ctx.solved(t)) / t.problems.length : 0}%"></i></span>${ctx.solved(t)}/${t.problems.length}</span>
    <span class="hp-chev">${CHEVRON}</span>
  </a>`;

function fillPanel(panel, a, ctx) {
  panel.style.setProperty("--c", `var(--a-${a.id})`);
  panel.innerHTML = `
    <div class="hp-phead"><span class="hp-ico">${ctx.icon(a.id)}</span><h3>${a.name}</h3><button type="button" class="btn ghost small hp-practice">Practice</button></div>
    <div class="hp-list">${a.topics.map((t) => topicRow(t, ctx)).join("")}</div>`;
  panel.querySelector(".hp-practice").addEventListener("click", () => ctx.practice(a));
}

// Your idea: a grid of rounded squares, with the topics of the chosen one listed as rows under its row.
function squares(host, ctx) {
  const { areas } = ctx;
  host.innerHTML = `<div class="hp-squares">${areas.map((a, i) => `
    <button type="button" class="hp-sq" data-area="${a.id}" style="--c:var(--a-${a.id});order:${2 * i}" aria-expanded="false" title="${a.name}">
      <span class="hp-ico">${ctx.icon(a.id)}</span>
      <span class="hp-sqname">${SHORT[a.id] || a.name}</span>
      <span class="hp-sqn">${a.topics.length} topics</span>
    </button>`).join("")}
    <section class="hp-panel" hidden></section></div>`;
  const grid = host.firstElementChild, panel = grid.querySelector(".hp-panel"), btns = [...grid.querySelectorAll(".hp-sq")];
  let cur = null;
  const place = () => {
    if (!cur || !grid.isConnected) return;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    const i = areas.findIndex((a) => a.id === cur);
    panel.style.order = 2 * Math.min((Math.floor(i / cols) + 1) * cols - 1, areas.length - 1) + 1;
  };
  const open = (id) => {
    cur = id;
    ctx.remember(id);
    btns.forEach((b) => { b.classList.toggle("on", b.dataset.area === id); b.setAttribute("aria-expanded", b.dataset.area === id); });
    panel.hidden = !id;
    if (!id) return;
    fillPanel(panel, areas.find((a) => a.id === id), ctx);
    place();
  };
  btns.forEach((b) => b.addEventListener("click", () => open(b.dataset.area === cur ? null : b.dataset.area)));
  if (areas.some((a) => a.id === ctx.start)) open(ctx.start);
  if (ctx.focus && cur === ctx.focus) {
    const b = btns.find((x) => x.dataset.area === cur);
    window.scrollTo(0, b.getBoundingClientRect().top + scrollY - 12);
  }
  return place;
}

// Areas grouped into a few themes, each a line of compact chips.
function groups(host, ctx) {
  const by = Object.fromEntries(ctx.areas.map((a) => [a.id, a]));
  const listed = new Set(GROUPS.flatMap(([, ids]) => ids));
  const extra = ctx.areas.filter((a) => !listed.has(a.id)).map((a) => a.id);
  const all = extra.length ? [...GROUPS, ["More", extra]] : GROUPS;
  host.innerHTML = `<div class="hp-groups">${all.map(([title, ids]) => `
    <section class="hp-group">
      <h3 class="hp-gh">${title}</h3>
      <div class="hp-chips">${ids.filter((id) => by[id]).map((id) => `
        <button type="button" class="hp-chip" data-area="${id}" style="--c:var(--a-${id})" aria-expanded="false">
          <span class="hp-ico">${ctx.icon(id)}</span><span>${by[id].name}</span><span class="hp-n">${by[id].topics.length}</span>
        </button>`).join("")}</div>
    </section>`).join("")}</div>`;
  const panel = document.createElement("section");
  panel.className = "hp-panel";
  panel.hidden = true;
  const chips = [...host.querySelectorAll(".hp-chip")];
  let cur = null;
  const open = (id) => {
    cur = id;
    ctx.remember(id);
    chips.forEach((c) => { c.classList.toggle("on", c.dataset.area === id); c.setAttribute("aria-expanded", c.dataset.area === id); });
    panel.hidden = !id;
    if (!id) return;
    chips.find((c) => c.dataset.area === id).closest(".hp-group").appendChild(panel);
    fillPanel(panel, by[id], ctx);
  };
  chips.forEach((c) => c.addEventListener("click", () => open(c.dataset.area === cur ? null : c.dataset.area)));
  if (by[ctx.start]) open(ctx.start);
}

// The icons around a colour wheel, in the same order as the colours. The middle names the
// area under the pointer, and its topics sit below the wheel, or beside it on a wide screen.
function wheel(host, ctx) {
  const { areas } = ctx, n = areas.length;
  host.innerHTML = `<div class="hp-wheelwrap">
    <div class="hp-wheel">
      <svg class="hp-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="41"/></svg>
      ${areas.map((a, i) => { const t = -Math.PI / 2 + (2 * Math.PI * i) / n; return `<button type="button" class="hp-spoke" data-area="${a.id}" style="--c:var(--a-${a.id});left:${(50 + 41 * Math.cos(t)).toFixed(2)}%;top:${(50 + 41 * Math.sin(t)).toFixed(2)}%" aria-label="${a.name}" title="${a.name}">${ctx.icon(a.id)}</button>`; }).join("")}
      <div class="hp-hub" aria-live="polite"></div>
    </div>
    <section class="hp-panel"></section>
  </div>`;
  const hub = host.querySelector(".hp-hub"), panel = host.querySelector(".hp-panel"), spokes = [...host.querySelectorAll(".hp-spoke")];
  let cur = areas.some((a) => a.id === ctx.start) ? ctx.start : areas[0].id;
  const showHub = (id) => {
    const a = areas.find((x) => x.id === id), [s, m] = ctx.progressOf(a);
    hub.style.setProperty("--c", `var(--a-${id})`);
    hub.innerHTML = `<span class="hp-hubico">${ctx.icon(id)}</span><span class="hp-hubname">${a.name}</span><span class="hp-hubmeta">${a.topics.length} topics · ${s}/${m} solved</span>`;
  };
  const open = (id) => {
    cur = id;
    ctx.remember(id);
    spokes.forEach((b) => b.classList.toggle("on", b.dataset.area === id));
    showHub(id);
    fillPanel(panel, areas.find((a) => a.id === id), ctx);
  };
  spokes.forEach((b) => {
    b.addEventListener("click", () => open(b.dataset.area));
    b.addEventListener("mouseenter", () => showHub(b.dataset.area));
    b.addEventListener("mouseleave", () => showHub(cur));
  });
  open(cur);
}

// A strip of tabs, which becomes a side rail on a wide screen, with one area's topics shown at a time.
function tabs(host, ctx) {
  const { areas } = ctx;
  host.innerHTML = `<div class="hp-tabs">
    <nav class="hp-rail" role="tablist" aria-label="Areas">${areas.map((a) => `
      <button type="button" role="tab" class="hp-tab" data-area="${a.id}" style="--c:var(--a-${a.id})" aria-selected="false">
        <span class="hp-ico">${ctx.icon(a.id)}</span><span>${SHORT[a.id] || a.name}</span>
      </button>`).join("")}</nav>
    <section class="hp-panel" role="tabpanel"></section>
  </div>`;
  const rail = host.querySelector(".hp-rail"), panel = host.querySelector(".hp-panel"), btns = [...rail.querySelectorAll(".hp-tab")];
  const open = (id, scroll = false) => {
    ctx.remember(id);
    btns.forEach((b) => { b.classList.toggle("on", b.dataset.area === id); b.setAttribute("aria-selected", b.dataset.area === id); });
    fillPanel(panel, areas.find((a) => a.id === id), ctx);
    const b = btns.find((x) => x.dataset.area === id);
    // keep the chosen tab in the middle of the strip when the strip scrolls
    if (scroll && rail.scrollWidth > rail.clientWidth) rail.scrollTo({ left: b.offsetLeft - rail.offsetLeft - (rail.clientWidth - b.offsetWidth) / 2, behavior: scroll });
  };
  btns.forEach((b) => b.addEventListener("click", () => open(b.dataset.area, "smooth")));
  open(areas.some((a) => a.id === ctx.start) ? ctx.start : areas[0].id, "instant");
}

// Everything at once, like a table of contents, in as many columns as fit.
function index(host, ctx) {
  host.innerHTML = `<div class="hp-index">${ctx.areas.map((a) => `
    <section class="hp-ix" style="--c:var(--a-${a.id})">
      <div class="hp-ixh"><span class="hp-ico">${ctx.icon(a.id)}</span><span class="hp-ixname">${a.name}</span><button type="button" class="hp-ixp" data-area="${a.id}">Practice</button></div>
      <ul>${a.topics.map((t) => `<li><a href="#/t/${t.id}"><span class="hp-ixt">${ctx.tex(t.name)}</span><span class="hp-ixs">${ctx.solved(t)}/${t.problems.length}</span></a></li>`).join("")}</ul>
    </section>`).join("")}</div>`;
  host.querySelectorAll(".hp-ixp").forEach((b) => b.addEventListener("click", () => ctx.practice(ctx.areas.find((a) => a.id === b.dataset.area))));
}

const RENDER = { squares, groups, wheel, tabs, index };
export const isPrototype = (k) => k in RENDER;

export function renderLayout(kind, colour, host, ctx) {
  style();
  host.className = `hp-host${ctx.switched ? " hp-switched" : ""}${colour === "soft" ? " hp-soft" : ""}`;
  applyColour(host, colour, ctx.areas);
  return RENDER[kind](host, ctx) || null;
}

// The current rows can take a colour scheme too.
export function colourRows(colour, host, areas) {
  style();
  applyColour(host, colour, areas);
}
