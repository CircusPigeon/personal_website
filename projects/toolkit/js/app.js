// Toolkit: routing and screens (home, topic pages, single problems, practice sets).

import { TOPICS, AREAS, byId, areaOf } from "./topics/index.js?v=4bde1b1e29d3";
import { mountProblem, rich, levelDots, statusIcon } from "./problem.js?v=4bde1b1e29d3";
import { tex, escapeHtml } from "./tex.js?v=4bde1b1e29d3";
import { store, progress } from "./store.js?v=4bde1b1e29d3";
import { watchMath } from "./fitmath.js?v=4bde1b1e29d3";
import { AREA_ICONS } from "./viz/areaicons.js?v=4bde1b1e29d3";
import { LAYOUTS, isPrototype, colourFor, switcher, renderLayout, colourRows } from "./homeproto.js?v=4bde1b1e29d3";

// Home page prototypes, only with ?home=<layout> in the address
const PROTO = (() => { const q = new URLSearchParams(location.search), k = q.get("home"); return LAYOUTS.some(([x]) => x === k) ? { layout: k, colour: colourFor(k, q.get("colour")), open: q.get("open"), bare: q.has("bare") } : null; })();

const screen = document.getElementById("screen");
const keyOf = (t, pr) => `${t.id}/${pr.id}`;
let set = null; // the running practice set

const ICONS = {
  arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};

// ------------------------------------------------------------ boot

async function boot() {
  const k = document.getElementById("katex-js");
  if (!window.katex && k) {
    await new Promise((res) => {
      k.addEventListener("load", res, { once: true });
      k.addEventListener("error", res, { once: true });
      setTimeout(res, 4000);
    });
  }
  window.addEventListener("hashchange", route);
  watchMath();
  route();
}

// ------------------------------------------------------------ routing

// The note on how to type answers only makes sense next to a problem.
const answerHelp = (on) => { document.querySelector(".foot").hidden = !on; };

function route() {
  answerHelp(false);
  const hash = location.hash.replace(/^#\/?/, "");
  const [path, query] = hash.split("?");
  const parts = path.split("/").filter(Boolean);
  const q = new URLSearchParams(query || "");
  const navOn = parts[0] === "practice" ? "practice" : parts.length === 0 || parts[0] === "area" ? "home" : "";
  document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === navOn));
  window.scrollTo(0, 0);

  if (parts[0] === "practice") return parts[1] === "run" ? renderSet() : renderSetup();
  if (parts[0] === "go" && byId[parts[1]]) {
    startSet([parts[1]], [1, 2, 3], Infinity, { ordered: true, title: byId[parts[1]].name });
    return;
  }
  if (parts[0] === "t" && byId[parts[1]]) {
    const t = byId[parts[1]];
    if (parts[2] === "problems") return renderTopic(t, "problems");
    if (parts[2] === "p" && parts[3]) return renderSingle(t, parts[3], q.get("s"));
    return renderTopic(t, "learn");
  }
  // areas merged on 2026-11-03
  const MERGED = { dist: "prob", info: "stat" };
  renderHome(parts[0] === "area" ? MERGED[parts[1]] || parts[1] : null);
}

let placeAreaPanel = null;
window.addEventListener("resize", () => placeAreaPanel && placeAreaPanel());

function setTitle(s) {
  const SYM = { epsilon: "ε", eps: "ε", delta: "δ", lambda: "λ", pi: "π", ell: "ℓ", le: "≤", ge: "≥", cdot: "·", times: "×", infty: "∞" };
  const plain = s && s.replace(/\$/g, "").replace(/\\sqrt\s*/g, "√").replace(/\\(log|ln|exp|det|max|min|Pr)\b/g, "$1").replace(/\\([a-zA-Z]+)/g, (m, c) => SYM[c] || "").replace(/[{}]/g, "");
  document.title = plain ? `${plain} · Toolkit` : "Toolkit";
}

// ------------------------------------------------------------ home

// Problems answered correctly, with or without hints. Seeing the solution doesn't count.
function solvedCount(t) {
  const prog = progress();
  return t.problems.filter((pr) => ["solved", "hinted"].includes(prog[keyOf(t, pr)])).length;
}

function meter(solved, total) {
  return `<span class="meter" role="img" aria-label="${solved} of ${total} problems solved"><i style="width:${total ? (100 * solved) / total : 0}%"></i></span><span class="meter-count">${solved}/${total} solved</span>`;
}

const topicCard = (t) => `
  <a class="topic-card" href="#/t/${t.id}" style="--c:var(--a-${t.area})">
    <span class="topic-name">${tex(t.name)}</span>
    <span class="topic-blurb">${tex(t.blurb)}</span>
    <span class="topic-foot">${meter(solvedCount(t), t.problems.length)}</span>
  </a>`;

// What a search can match, with the TeX markup taken out.
const searchText = (t) => [t.name, t.blurb, t.learn.intro, areaOf(t).name, ...t.learn.facts.map((f) => f.name), ...t.learn.sections.map((s) => s.title), ...t.problems.map((p) => p.title)]
  .join(" ").replace(/\$|\\[a-zA-Z]+|[{}_^]/g, " ").toLowerCase();

function renderHome(focus = null) {
  setTitle("");
  const nProblems = TOPICS.reduce((s, t) => s + t.problems.length, 0);
  const nFollow = TOPICS.reduce((s, t) => s + t.problems.reduce((a, pr) => a + (pr.followups || []).length, 0), 0);
  const areas = AREAS.map((a) => ({ ...a, topics: TOPICS.filter((t) => t.area === a.id) })).filter((a) => a.topics.length);
  screen.innerHTML = `
    <section class="hero">
      <p class="eyebrow">Problems for CS theory students</p>
      <h1>Review and practice the core tools of theory.</h1>
      <p>Each topic recaps the key facts with a worked example and a plot, then gives problems that make you use them.
      Topics run from probability, statistics and Fourier analysis through optimization, codes, graphs, geometry and data structures
      to learning, online, parallel and distributed algorithms, game theory, complexity and quantum computing.
      It assumes you've already seen the material in a course or a book.</p>
      <div class="hero-actions">
        <a class="btn primary big" href="#/practice">Mixed practice ${ICONS.arrow}</a>
      </div>
      <p class="small muted" style="margin-top:14px">${areas.length} areas · ${TOPICS.length} topics · ${nProblems} problems · ${nFollow} follow-ups</p>
    </section>
    <div class="areas-bar">
      <h2>Areas</h2>
      <input class="topic-search" id="topic-search" type="search" placeholder="Search topics" aria-label="Search topics">
    </div>
    <div class="area-grid" id="area-grid">
      ${areas.map((a, i) => `
        <button type="button" class="area-tile" data-area="${a.id}" style="--c:var(--a-${a.id});order:${2 * i}" aria-expanded="false" aria-controls="area-panel">
          <span class="tile-glyph"><svg viewBox="0 0 32 32" aria-hidden="true">${AREA_ICONS[a.id] || ""}</svg></span>
          <span class="tile-count">${a.topics.length} topics</span>
          <span class="tile-name">${a.name}</span>
          <span class="tile-peek">${a.topics.map((t) => tex(t.name)).join(", ")}</span>
          <span class="topic-foot">${meter(a.topics.reduce((n, t) => n + solvedCount(t), 0), a.topics.reduce((n, t) => n + t.problems.length, 0))}</span>
        </button>`).join("")}
      <section class="area-panel" id="area-panel" hidden></section>
    </div>
    <div id="search-results" hidden></div>
    ${PROTO && !PROTO.bare ? switcher(PROTO.layout, PROTO.colour) : ""}`;

  const grid = screen.querySelector("#area-grid");
  const practiceArea = (a) => {
    setupPreset = { title: a.name, sel: a.topics.map((t) => t.id), levels: [1, 2] };
    location.hash = "#/practice";
  };
  const layout = PROTO ? PROTO.layout : "squares", colour = PROTO ? PROTO.colour : "soft";
  if (isPrototype(layout)) {
    placeAreaPanel = renderLayout(layout, colour, grid, {
      areas, tex, topicCard, solved: solvedCount,
      icon: (id) => `<svg viewBox="0 0 32 32" aria-hidden="true">${AREA_ICONS[id] || ""}</svg>`,
      progressOf: (a) => [a.topics.reduce((n, t) => n + solvedCount(t), 0), a.topics.reduce((n, t) => n + t.problems.length, 0)],
      start: focus || PROTO?.open || store.get("home.area", null),
      focus,
      switched: !!PROTO && !PROTO.bare,
      remember: (id) => store.set("home.area", id),
      practice: practiceArea,
    });
  } else {
    if (PROTO) colourRows(PROTO.colour, grid, areas);
    rowsHome(grid, areas, focus, practiceArea);
  }
  searchBox(grid);
}

// The current layout, a list of full-width rows that open a panel of topic cards.
function rowsHome(grid, areas, focus, practiceArea) {
  const panel = grid.querySelector("#area-panel");
  const tiles = [...grid.querySelectorAll(".area-tile")];
  let current = null;

  // The panel opens straight under the row of its tile, however many columns fit.
  const place = () => {
    if (!current || !grid.isConnected) return;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    const i = areas.findIndex((a) => a.id === current);
    panel.style.order = 2 * Math.min((Math.floor(i / cols) + 1) * cols - 1, areas.length - 1) + 1;
  };
  placeAreaPanel = place;

  const open = (id, reveal = false) => {
    current = id;
    store.set("home.area", id);
    tiles.forEach((b) => {
      b.classList.toggle("on", b.dataset.area === id);
      b.setAttribute("aria-expanded", b.dataset.area === id);
    });
    panel.hidden = !id;
    if (!id) return;
    const a = areas.find((x) => x.id === id);
    panel.style.setProperty("--c", `var(--a-${id})`);
    panel.innerHTML = `
      <div class="panel-head">
        <h3>${a.name}</h3>
        <button type="button" class="btn ghost small" id="area-practice">Practice</button>
      </div>
      <div class="topic-grid">${a.topics.map(topicCard).join("")}</div>`;
    panel.querySelector("#area-practice").addEventListener("click", () => practiceArea(a));
    place();
    if (reveal && panel.getBoundingClientRect().bottom > innerHeight) {
      const tile = tiles.find((b) => b.dataset.area === id);
      window.scrollTo({ top: tile.getBoundingClientRect().top + scrollY - 12, behavior: "smooth" });
    }
  };
  tiles.forEach((b) => b.addEventListener("click", () => open(b.dataset.area === current ? null : b.dataset.area, true)));
  const start = focus || store.get("home.area", null);
  if (areas.some((a) => a.id === start)) open(start);
  // Coming from a topic's breadcrumb, go straight to its area.
  if (focus && current === focus) {
    const tile = tiles.find((b) => b.dataset.area === focus);
    window.scrollTo(0, tile.getBoundingClientRect().top + scrollY - 12);
  }
}

function searchBox(grid) {
  const results = screen.querySelector("#search-results");
  const index = TOPICS.map((t) => [t, searchText(t)]);
  screen.querySelector("#topic-search").addEventListener("input", (e) => {
    const words = e.target.value.toLowerCase().split(/\s+/).filter(Boolean);
    grid.hidden = words.length > 0;
    results.hidden = !words.length;
    if (!words.length) return;
    const hits = index.filter(([, text]) => words.every((w) => text.includes(w))).map(([t]) => t);
    results.innerHTML = hits.length ? `<div class="topic-grid">${hits.map(topicCard).join("")}</div>` : `<p class="muted">No topic matches that.</p>`;
  });
}

// ------------------------------------------------------------ topic page

// A book or set of notes, with what to read in it.
const refItem = (r) => `<li>
  <div class="ref-title">${r.url ? `<a href="${r.url}" target="_blank" rel="noopener">${tex(r.title)}</a>` : `<cite>${tex(r.title)}</cite>`}${r.url ? `<span class="ref-free">free online</span>` : ""}</div>
  <div class="ref-by">${r.by}${r.year ? `, ${r.year}` : ""}</div>
  ${r.note ? `<div class="ref-note">${tex(r.note)}</div>` : ""}
</li>`;

function renderTopic(t, tab) {
  setTitle(t.name);
  const area = areaOf(t);
  const L = t.learn;
  screen.innerHTML = `
    <nav class="crumbs"><a href="#/">Areas</a><span>›</span><a href="#/area/${t.area}">${area.name}</a></nav>
    <header class="topic-head" style="--c:var(--a-${t.area})">
      <span class="area-tag"><span class="area-dot"></span>${area.name}</span>
      <h1>${tex(t.name)}</h1>
      <p>${tex(t.blurb)}</p>
    </header>
    <nav class="tabs" style="--c:var(--a-${t.area})">
      <a href="#/t/${t.id}" class="${tab === "learn" ? "on" : ""}">Learn</a>
      <a href="#/t/${t.id}/problems" class="${tab === "problems" ? "on" : ""}">Problems<span class="badge">${t.problems.length}</span></a>
    </nav>
    <div id="tab-body"></div>`;
  const body = document.getElementById("tab-body");
  if (tab === "problems") return renderProblemList(t, body);

  body.innerHTML = `
    <div class="learn" style="--c:var(--a-${t.area})">
      <div class="learn-intro">${rich(L.intro)}</div>
      ${L.facts?.length ? `<details class="card sec facts-box" open>
        <summary><span>Key facts, for quick reference</span></summary>
        <div class="facts">${L.facts.map((f) => `
        <div class="card fact">
          ${f.name ? `<div class="fact-name">${tex(f.name)}</div>` : ""}
          <div class="fact-tex">${tex(f.tex)}</div>
          ${f.when ? `<div class="fact-when">${tex(f.when)}</div>` : ""}
        </div>`).join("")}</div>
      </details>` : ""}
      ${(L.sections || []).map((s) => `
        <details class="card sec"${s.open === false ? "" : " open"}>
          <summary><span>${tex(s.title)}</span></summary>
          <div class="sec-body">${rich(s.body)}</div>
        </details>`).join("")}
      ${L.playground ? `<section class="card playground">
        <h2>${tex(L.playground.title)}</h2>
        <p class="pg-caption">${tex(L.playground.caption || "")}</p>
        <div class="pg-host"></div>
      </section>` : ""}
      ${L.thumbs?.length ? `<section><h2>Rules of thumb</h2><ul class="thumbs">${L.thumbs.map((x) => `<li>${tex(x)}</li>`).join("")}</ul></section>` : ""}
      ${L.uses?.length ? `<section><h2>Where it shows up</h2><ul class="uses">${L.uses.map((x) => `<li>${tex(x)}</li>`).join("")}</ul></section>` : ""}
      ${L.refs?.length ? `<section><h2>Learn it properly</h2><ul class="refs">${L.refs.map(refItem).join("")}</ul></section>` : ""}
      <div class="card learn-cta">
        <p>${t.problems.length} problems use these ideas, in order of difficulty.</p>
        <a class="btn primary" href="#/go/${t.id}">Work through them ${ICONS.arrow}</a>
        <a class="btn ghost" href="#/t/${t.id}/problems">Pick one</a>
      </div>
      ${t.seeAlso?.length ? `<div class="see-also">See also ${t.seeAlso.filter((id) => byId[id]).map((id) => `<a href="#/t/${id}">${tex(byId[id].name)}</a>`).join(" · ")}</div>` : ""}
    </div>`;
  if (L.playground) {
    try {
      L.playground.mount(body.querySelector(".pg-host"));
    } catch (e) {
      console.error(e);
    }
  }
}

// A topic's problems from easiest to trickiest, keeping file order within a level.
const byLevel = (t) => t.problems.map((pr, i) => ({ pr, i })).sort((a, b) => (a.pr.level || 2) - (b.pr.level || 2) || a.i - b.i).map((x) => x.pr);

function renderProblemList(t, body) {
  const prog = progress();
  body.innerHTML = `
    <div class="prob-list-head">
      <p>Green means solved without a hint, amber means solved with a hint or after a wrong multiple-choice pick, and grey means the solution was shown.</p>
      <a class="btn primary small" href="#/go/${t.id}">Work through all ${ICONS.arrow}</a>
    </div>
    <div class="prob-list">${byLevel(t).map((pr) => `
      <a class="prob-row" href="#/t/${t.id}/p/${pr.id}">
        ${statusIcon(prog[keyOf(t, pr)])}
        <span><span class="pr-title">${tex(pr.title)}</span><br><span class="pr-sub">${(pr.followups || []).length ? `${pr.followups.length} follow-up${pr.followups.length > 1 ? "s" : ""}` : "no follow-ups"}</span></span>
        ${levelDots(pr.level || 2)}
      </a>`).join("")}
    </div>`;
}

// ------------------------------------------------------------ single problem

function renderSingle(t, probId, seed) {
  const order = byLevel(t);
  const idx = order.findIndex((pr) => pr.id === probId);
  if (idx < 0) return renderTopic(t, "problems");
  const pr = order[idx];
  answerHelp(true);
  setTitle(pr.title.replace(/\$/g, ""));
  const next = order[idx + 1];
  screen.innerHTML = `
    <nav class="crumbs"><a href="#/">Areas</a><span>›</span><a href="#/t/${t.id}">${tex(t.name)}</a><span>›</span><a href="#/t/${t.id}/problems">Problems</a></nav>
    <div id="phost"></div>
    <div class="next-row">
      <a class="btn ghost" href="#/t/${t.id}">Read the explainer</a>
      ${next ? `<a class="btn primary" href="#/t/${t.id}/p/${next.id}">Next problem ${ICONS.arrow}</a>` : `<a class="btn primary" href="#/t/${t.id}/problems">All problems</a>`}
    </div>`;
  const host = document.getElementById("phost");
  const mount = (s) => {
    host.innerHTML = "";
    mountProblem(host, {
      topic: t, problem: pr, seed: s, key: keyOf(t, pr), baseKey: keyOf(t, pr),
      onReroll: () => mount(undefined),
    });
  };
  mount(seed ? +seed : undefined);
}

// ------------------------------------------------------------ practice sets

const LEVEL_NAMES = [[1, "Warm-up"], [2, "Standard"], [3, "Tricky"]];

// An area's Practice button sets up one visit to the setup page, without touching the saved mixed practice choices.
let setupPreset = null;

function renderSetup() {
  setTitle("Practice");
  const preset = setupPreset;
  setupPreset = null;
  const sel = new Set(preset ? preset.sel : store.get("sel", TOPICS.map((t) => t.id)).filter((id) => byId[id]));
  // Tricky problems are opt-in. (A new key, so earlier saved choices don't keep them on.)
  const levels = new Set(preset ? preset.levels : store.get("levels.v2", [1, 2]));
  let len = preset ? 1 : store.get("len", 5); // null while the box is empty or invalid
  let matchAll = !!preset; // the length follows the number of matching problems
  screen.innerHTML = `
    <section class="card setup">
      <p class="eyebrow">${preset ? preset.title : "Mixed practice"}</p>
      <h1>Build a problem set</h1>
      <p>Problems come from the topics you pick, in mixed order. Ones you have not seen recently come first.</p>
      <div class="setup-row">
        <div class="setup-row-head"><h3>Topics</h3><button class="link-btn" id="all">All</button><button class="link-btn" id="none">None</button></div>
        <div class="area-chips">${AREAS.map((a) => {
          const ts = TOPICS.filter((t) => t.area === a.id);
          if (!ts.length) return "";
          return `<button type="button" class="area-name" data-area="${a.id}" title="Toggle the whole area"><span class="area-dot" style="--c:var(--a-${a.id})"></span>${a.name}</button>
            <div class="chips">${ts.map((t) => `<button type="button" class="chip${sel.has(t.id) ? " on" : ""}" data-t="${t.id}" aria-pressed="${sel.has(t.id)}">${tex(t.short || t.name)}</button>`).join("")}</div>`;
        }).join("")}</div>
      </div>
      <div class="setup-row">
        <div class="setup-row-head"><h3>Difficulty</h3><span class="setup-count">Tricky problems are off unless you turn them on.</span></div>
        <div class="chips" id="levels">${LEVEL_NAMES.map(([l, n]) => `<button type="button" class="chip${levels.has(l) ? " on" : ""}" data-l="${l}" aria-pressed="${levels.has(l)}">${n}</button>`).join("")}</div>
      </div>
      <div class="setup-row">
        <div class="setup-row-head"><h3>Length</h3></div>
        <div class="len-pick">
          <button type="button" class="len-step" data-step="-1" aria-label="One fewer">−</button>
          <input type="number" id="len" min="1" step="1" inputmode="numeric" value="${len}" aria-label="Number of problems">
          <button type="button" class="len-step" data-step="1" aria-label="One more">+</button>
          <span class="len-unit">problems</span>
          <button type="button" class="link-btn" id="lenAll">All that match</button>
        </div>
      </div>
      <div class="setup-foot">
        <span class="setup-count" id="count"></span>
        <button class="btn primary big" id="start">Start ${ICONS.arrow}</button>
      </div>
    </section>`;
  const pool = () => TOPICS.filter((t) => sel.has(t.id)).flatMap((t) => t.problems.filter((pr) => levels.has(pr.level || 2)));
  const paint = () => {
    screen.querySelectorAll("[data-t]").forEach((b) => {
      b.classList.toggle("on", sel.has(b.dataset.t));
      b.setAttribute("aria-pressed", sel.has(b.dataset.t));
    });
    screen.querySelectorAll("[data-l]").forEach((b) => {
      b.classList.toggle("on", levels.has(+b.dataset.l));
      b.setAttribute("aria-pressed", levels.has(+b.dataset.l));
    });
    const n = pool().length;
    if (matchAll) {
      len = Math.max(1, n);
      document.getElementById("len").value = len;
    }
    document.getElementById("lenAll").classList.toggle("on", matchAll);
    document.getElementById("lenAll").setAttribute("aria-pressed", matchAll);
    document.getElementById("count").textContent = !n
      ? "Pick at least one topic and one difficulty."
      : !len
        ? "Enter how many problems you want."
        : `${n} problem${n === 1 ? "" : "s"} match · a set of ${Math.min(n, len)}${len > n ? `, since only ${n} match` : ""}`;
    document.getElementById("start").disabled = n === 0 || !len;
    if (preset) return;
    store.set("sel", [...sel]);
    store.set("levels.v2", [...levels]);
    if (len) store.set("len", len);
  };
  screen.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => {
    const id = b.dataset.t;
    if (sel.has(id)) sel.delete(id); else sel.add(id);
    paint();
  }));
  screen.querySelectorAll("[data-area]").forEach((b) => b.addEventListener("click", () => {
    const ids = TOPICS.filter((t) => t.area === b.dataset.area).map((t) => t.id);
    const allOn = ids.every((id) => sel.has(id));
    ids.forEach((id) => (allOn ? sel.delete(id) : sel.add(id)));
    paint();
  }));
  screen.querySelectorAll("[data-l]").forEach((b) => b.addEventListener("click", () => {
    const l = +b.dataset.l;
    if (levels.has(l)) levels.delete(l); else levels.add(l);
    paint();
  }));
  const lenBox = document.getElementById("len");
  const setLen = (v) => { matchAll = false; len = v; lenBox.value = v; paint(); };
  lenBox.addEventListener("input", () => {
    matchAll = false;
    const v = Number(lenBox.value);
    len = Number.isInteger(v) && v >= 1 ? v : null;
    paint();
  });
  lenBox.addEventListener("keydown", (e) => { if (e.key === "Enter" && !document.getElementById("start").disabled) document.getElementById("start").click(); });
  screen.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => setLen(Math.max(1, (len || 0) + +b.dataset.step))));
  document.getElementById("lenAll").addEventListener("click", () => { matchAll = true; paint(); });
  document.getElementById("all").addEventListener("click", () => { TOPICS.forEach((t) => sel.add(t.id)); paint(); });
  document.getElementById("none").addEventListener("click", () => { sel.clear(); paint(); });
  document.getElementById("start").addEventListener("click", () => startSet([...sel], [...levels], len, { title: preset ? preset.title : "Mixed practice" }));
  paint();
}

function startSet(topicIds, levels, len, { ordered = false, title = "" } = {}) {
  const items = [];
  for (const id of topicIds) {
    const t = byId[id];
    if (!t) continue;
    t.problems.forEach((pr, i) => {
      if (levels.includes(pr.level || 2)) items.push({ t, pr, i });
    });
  }
  let chosen;
  if (ordered) {
    chosen = items.sort((a, b) => (a.pr.level || 2) - (b.pr.level || 2) || a.i - b.i);
  } else {
    const recent = store.get("recent", []);
    const age = (it) => {
      const k = recent.lastIndexOf(keyOf(it.t, it.pr));
      return k < 0 ? -1 : k;
    };
    const shuffled = items.map((it) => ({ it, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.it);
    shuffled.sort((a, b) => age(a) - age(b));
    chosen = interleave(shuffled.slice(0, Math.min(len, shuffled.length)));
  }
  set = {
    title,
    items: chosen.map(({ t, pr }) => ({ t, pr, seed: (Math.random() * 2 ** 32) >>> 0 })),
    index: 0,
    results: [],
    config: { topicIds, levels, len, ordered, title },
  };
  if (location.hash === "#/practice/run") renderSet();
  else location.hash = "#/practice/run";
}

// Spread topics out so the same one rarely comes twice in a row.
function interleave(items) {
  const out = [];
  const rest = items.slice();
  while (rest.length) {
    const last = out.length ? out[out.length - 1].t.id : null;
    const k = rest.findIndex((it) => it.t.id !== last);
    out.push(rest.splice(k < 0 ? 0 : k, 1)[0]);
  }
  return out;
}

function renderSet() {
  if (!set) { location.hash = "#/practice"; return; }
  if (set.index >= set.items.length) return renderSummary();
  answerHelp(true);
  const i = set.index;
  const item = set.items[i];
  setTitle(set.title || "Practice");
  screen.innerHTML = `
    <div class="play-head">
      <span class="eyebrow">${tex(set.title || "Practice")} · problem ${i + 1} of ${set.items.length}</span>
      <div class="pdots${set.items.length > 20 ? " bar" : ""}${set.items.length > 60 ? " dense" : ""}">${set.items.map((_, k) => `<span class="pdot ${k === i ? "current" : set.results[k] || ""}"></span>`).join("")}</div>
      <button class="link-btn" id="end">End set</button>
    </div>
    <div id="phost"></div>
    <div class="next-row" id="next-row"></div>`;
  const remember = () => {
    const recent = store.get("recent", []).filter((k) => k !== keyOf(item.t, item.pr));
    recent.push(keyOf(item.t, item.pr));
    store.set("recent", recent.slice(-80));
  };
  document.getElementById("end").addEventListener("click", () => {
    set.items = set.items.slice(0, set.results[i] ? i + 1 : i);
    if (!set.items.length) { set = null; location.hash = "#/practice"; return; }
    set.index = set.items.length;
    renderSet();
  });
  const host = document.getElementById("phost");
  const showNext = () => {
    const row = document.getElementById("next-row");
    const last = i === set.items.length - 1;
    row.innerHTML = `<button class="btn primary" id="next">${last ? "Finish set" : "Next problem"} ${ICONS.arrow}</button>`;
    document.getElementById("next").addEventListener("click", () => { set.index++; renderSet(); });
  };
  const mount = () => {
    host.innerHTML = "";
    mountProblem(host, {
      topic: item.t, problem: item.pr, seed: item.seed, key: keyOf(item.t, item.pr), baseKey: keyOf(item.t, item.pr),
      onDone: (status) => {
        set.results[i] = status;
        remember();
        const dot = screen.querySelectorAll(".pdot")[i];
        if (dot) dot.className = `pdot current ${status}`;
        showNext();
      },
      onReroll: () => { item.seed = (Math.random() * 2 ** 32) >>> 0; mount(); },
      // Skipping moves on without counting the problem as done anywhere.
      onSkip: set.results[i] ? null : () => {
        set.results[i] = "skipped";
        remember();
        set.index++;
        renderSet();
      },
    });
  };
  mount();
  if (set.results[i]) showNext();
}

function renderSummary() {
  answerHelp(false);
  setTitle("Set finished");
  const n = set.items.length;
  const solved = set.results.filter((s) => s === "solved").length;
  const hinted = set.results.filter((s) => s === "hinted").length;
  const skipped = set.results.filter((s) => s === "skipped").length;
  screen.innerHTML = `
    <section class="card summary">
      <p class="eyebrow">${tex(set.title || "Practice")}</p>
      <div><span class="big">${solved}</span> <span class="of">/ ${n} without help</span></div>
      <p class="muted">${hinted ? `${hinted} more with a hint or a second pick. ` : ""}${skipped ? `${skipped} skipped. ` : ""}Revisit any of them below. Follow-ups stay available on each problem's page.</p>
      <ul class="recap">${set.items.map((it, k) => `
        <li>${statusIcon(set.results[k])}<span><a href="#/t/${it.t.id}/p/${it.pr.id}">${tex(it.pr.title)}</a><br><span class="rt">${tex(it.t.name)}</span></span>${levelDots(it.pr.level || 2)}</li>`).join("")}
      </ul>
      <div class="actions">
        <button class="btn primary" id="again">Another set ${ICONS.arrow}</button>
        <a class="btn ghost" href="#/">Areas</a>
      </div>
    </section>`;
  document.getElementById("again").addEventListener("click", () => {
    const c = set.config;
    startSet(c.topicIds, c.levels, c.len, { ordered: c.ordered, title: c.title });
  });
}

boot();
