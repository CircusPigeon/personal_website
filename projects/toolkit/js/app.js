// Toolkit: routing and screens (home, topic pages, single problems, practice sets).

import { TOPICS, AREAS, byId, areaOf } from "./topics/index.js?v=d4f0b3a368e8";
import { mountProblem, rich, levelDots, statusIcon } from "./problem.js?v=d4f0b3a368e8";
import { tex, escapeHtml } from "./tex.js?v=d4f0b3a368e8";
import { store, progress } from "./store.js?v=d4f0b3a368e8";

const screen = document.getElementById("screen");
const keyOf = (t, pr) => `${t.id}/${pr.id}`;
let set = null; // the running practice set

const ICONS = {
  auto: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
  light: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/></svg>',
  dark: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};

// ------------------------------------------------------------ boot

async function boot() {
  wireTheme();
  const k = document.getElementById("katex-js");
  if (!window.katex && k) {
    await new Promise((res) => {
      k.addEventListener("load", res, { once: true });
      k.addEventListener("error", res, { once: true });
      setTimeout(res, 4000);
    });
  }
  window.addEventListener("hashchange", route);
  route();
}

function wireTheme() {
  const btn = document.getElementById("theme-btn");
  const order = ["auto", "light", "dark"];
  let mode = store.get("theme", "auto");
  const apply = () => {
    if (mode === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = mode;
    btn.innerHTML = ICONS[mode];
    const label = { auto: "Theme follows the system", light: "Light theme", dark: "Dark theme" }[mode];
    btn.title = label;
    btn.setAttribute("aria-label", `${label}. Click to change.`);
  };
  btn.addEventListener("click", () => {
    mode = order[(order.indexOf(mode) + 1) % order.length];
    store.set("theme", mode);
    apply();
  });
  apply();
}

// ------------------------------------------------------------ routing

function route() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [path, query] = hash.split("?");
  const parts = path.split("/").filter(Boolean);
  const q = new URLSearchParams(query || "");
  const navOn = parts[0] === "practice" ? "practice" : parts.length === 0 ? "home" : "";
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
  renderHome();
}

function setTitle(s) {
  document.title = s ? `${s} · Toolkit` : "Toolkit";
}

// ------------------------------------------------------------ home

function topicProgress(t) {
  const prog = progress();
  const c = { solved: 0, hinted: 0, revealed: 0 };
  for (const pr of t.problems) {
    const s = prog[keyOf(t, pr)];
    if (s) c[s]++;
  }
  return c;
}

function meter(t) {
  const c = topicProgress(t);
  const n = t.problems.length || 1;
  const w = (x) => `${(100 * x) / n}%`;
  const done = c.solved + c.hinted + c.revealed;
  return `<span class="meter" aria-label="${done} of ${t.problems.length} done"><i style="width:${w(c.solved)}"></i><i class="h" style="width:${w(c.hinted)}"></i><i class="r" style="width:${w(c.revealed)}"></i></span><span>${done}/${t.problems.length}</span>`;
}

function renderHome() {
  setTitle("");
  const nProblems = TOPICS.reduce((s, t) => s + t.problems.length, 0);
  const nFollow = TOPICS.reduce((s, t) => s + t.problems.reduce((a, pr) => a + (pr.followups || []).length, 0), 0);
  screen.innerHTML = `
    <section class="hero">
      <p class="eyebrow">Problems for theory students</p>
      <h1>The tools that papers use without comment, learned by using them.</h1>
      <p>Concentration bounds, distributions and their limits, estimation, asymptotics, random walks and spectra,
      Fourier analysis, online learning and information theory. Each topic has a short explainer with an interactive
      plot, then problems that make you use it. Most problems end in follow-ups that show something you would
      only notice by working examples.</p>
      <div class="hero-actions">
        <a class="btn primary big" href="#/practice">Mixed practice ${ICONS.arrow}</a>
        <a class="btn ghost big" href="#/t/chernoff">Start with Chernoff</a>
      </div>
      <p class="small muted" style="margin-top:14px">${TOPICS.length} topics · ${nProblems} problems · ${nFollow} follow-ups</p>
    </section>
    ${AREAS.map((a) => {
      const ts = TOPICS.filter((t) => t.area === a.id);
      if (!ts.length) return "";
      return `<section class="area-block">
        <div class="area-head"><span class="area-dot" style="--c:var(--a-${a.id})"></span><h2>${a.name}</h2></div>
        <div class="topic-grid">${ts.map((t) => `
          <a class="topic-card" href="#/t/${t.id}" style="--c:var(--a-${t.area})">
            <span class="topic-name">${tex(t.name)}</span>
            <span class="topic-blurb">${tex(t.blurb)}</span>
            <span class="topic-foot">${meter(t)}</span>
          </a>`).join("")}
        </div></section>`;
    }).join("")}`;
}

// ------------------------------------------------------------ topic page

function renderTopic(t, tab) {
  setTitle(t.name.replace(/\$/g, ""));
  const area = areaOf(t);
  const L = t.learn;
  screen.innerHTML = `
    <nav class="crumbs"><a href="#/">Topics</a><span>›</span><span>${area.name}</span></nav>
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
      ${L.facts?.length ? `<section><h2>Key facts</h2><div class="facts">${L.facts.map((f) => `
        <div class="card fact">
          ${f.name ? `<div class="fact-name">${tex(f.name)}</div>` : ""}
          <div class="fact-tex">${tex(f.tex)}</div>
          ${f.when ? `<div class="fact-when">${tex(f.when)}</div>` : ""}
        </div>`).join("")}</div></section>` : ""}
      ${(L.sections || []).map((s, i) => `
        <details class="card sec"${s.open || i === 0 ? " open" : ""}>
          <summary>${tex(s.title)}</summary>
          <div class="sec-body">${rich(s.body)}</div>
        </details>`).join("")}
      ${L.playground ? `<section class="card playground">
        <h2>${tex(L.playground.title)}</h2>
        <p class="pg-caption">${tex(L.playground.caption || "")}</p>
        <div class="pg-host"></div>
      </section>` : ""}
      ${L.thumbs?.length ? `<section><h2>Rules of thumb</h2><ul class="thumbs">${L.thumbs.map((x) => `<li>${tex(x)}</li>`).join("")}</ul></section>` : ""}
      ${L.uses?.length ? `<section><h2>Where it shows up</h2><ul class="uses">${L.uses.map((x) => `<li>${tex(x)}</li>`).join("")}</ul></section>` : ""}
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

function renderProblemList(t, body) {
  const prog = progress();
  body.innerHTML = `
    <div class="prob-list-head">
      <p>Green means solved on the first try, amber means solved with hints or retries, and grey means the solution was shown.</p>
      <a class="btn primary small" href="#/go/${t.id}">Work through all ${ICONS.arrow}</a>
    </div>
    <div class="prob-list">${t.problems.map((pr) => `
      <a class="prob-row" href="#/t/${t.id}/p/${pr.id}">
        ${statusIcon(prog[keyOf(t, pr)])}
        <span><span class="pr-title">${tex(pr.title)}</span><br><span class="pr-sub">${(pr.followups || []).length ? `${pr.followups.length} follow-up${pr.followups.length > 1 ? "s" : ""}` : "no follow-ups"}</span></span>
        ${levelDots(pr.level || 2)}
      </a>`).join("")}
    </div>`;
}

// ------------------------------------------------------------ single problem

function renderSingle(t, probId, seed) {
  const idx = t.problems.findIndex((pr) => pr.id === probId);
  if (idx < 0) return renderTopic(t, "problems");
  const pr = t.problems[idx];
  setTitle(pr.title.replace(/\$/g, ""));
  const next = t.problems[idx + 1];
  screen.innerHTML = `
    <nav class="crumbs"><a href="#/">Topics</a><span>›</span><a href="#/t/${t.id}">${tex(t.name)}</a><span>›</span><a href="#/t/${t.id}/problems">Problems</a></nav>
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

function renderSetup() {
  setTitle("Practice");
  const sel = new Set(store.get("sel", TOPICS.map((t) => t.id)).filter((id) => byId[id]));
  // Tricky problems are opt-in. (A new key, so earlier saved choices don't keep them on.)
  const levels = new Set(store.get("levels.v2", [1, 2]));
  let len = store.get("len", 5); // null while the box is empty or invalid
  screen.innerHTML = `
    <section class="card setup">
      <p class="eyebrow">Mixed practice</p>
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
    document.getElementById("count").textContent = !n
      ? "Pick at least one topic and one difficulty."
      : !len
        ? "Enter how many problems you want."
        : `${n} problem${n === 1 ? "" : "s"} match · a set of ${Math.min(n, len)}${len > n ? `, since only ${n} match` : ""}`;
    document.getElementById("start").disabled = n === 0 || !len;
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
  const setLen = (v) => { len = v; lenBox.value = v; paint(); };
  lenBox.addEventListener("input", () => {
    const v = Number(lenBox.value);
    len = Number.isInteger(v) && v >= 1 ? v : null;
    paint();
  });
  lenBox.addEventListener("keydown", (e) => { if (e.key === "Enter" && !document.getElementById("start").disabled) document.getElementById("start").click(); });
  screen.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => setLen(Math.max(1, (len || 0) + +b.dataset.step))));
  document.getElementById("lenAll").addEventListener("click", () => setLen(Math.max(1, pool().length)));
  document.getElementById("all").addEventListener("click", () => { TOPICS.forEach((t) => sel.add(t.id)); paint(); });
  document.getElementById("none").addEventListener("click", () => { sel.clear(); paint(); });
  document.getElementById("start").addEventListener("click", () => startSet([...sel], [...levels], len, { title: "Mixed practice" }));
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
  const i = set.index;
  const item = set.items[i];
  setTitle(set.title || "Practice");
  screen.innerHTML = `
    <div class="play-head">
      <span class="eyebrow">${escapeHtml(set.title || "Practice")} · problem ${i + 1} of ${set.items.length}</span>
      <div class="pdots">${set.items.map((_, k) => `<span class="pdot ${k === i ? "current" : set.results[k] || ""}"></span>`).join("")}</div>
      <button class="link-btn" id="end">End set</button>
    </div>
    <div id="phost"></div>
    <div class="next-row" id="next-row"></div>`;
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
        const recent = store.get("recent", []).filter((k) => k !== keyOf(item.t, item.pr));
        recent.push(keyOf(item.t, item.pr));
        store.set("recent", recent.slice(-80));
        const dot = screen.querySelectorAll(".pdot")[i];
        if (dot) dot.className = `pdot current ${status}`;
        showNext();
      },
      onReroll: () => { item.seed = (Math.random() * 2 ** 32) >>> 0; mount(); },
    });
  };
  mount();
  if (set.results[i]) showNext();
}

function renderSummary() {
  setTitle("Set finished");
  const n = set.items.length;
  const solved = set.results.filter((s) => s === "solved").length;
  const hinted = set.results.filter((s) => s === "hinted").length;
  screen.innerHTML = `
    <section class="card summary">
      <p class="eyebrow">${escapeHtml(set.title || "Practice")}</p>
      <div><span class="big">${solved}</span> <span class="of">/ ${n} first try</span></div>
      <p class="muted">${hinted ? `${hinted} more with hints or retries. ` : ""}Revisit any of them below. Follow-ups stay available on each problem's page.</p>
      <ul class="recap">${set.items.map((it, k) => `
        <li>${statusIcon(set.results[k])}<span><a href="#/t/${it.t.id}/p/${it.pr.id}">${tex(it.pr.title)}</a><br><span class="rt">${tex(it.t.name)}</span></span>${levelDots(it.pr.level || 2)}</li>`).join("")}
      </ul>
      <div class="actions">
        <button class="btn primary" id="again">Another set ${ICONS.arrow}</button>
        <a class="btn ghost" href="#/">Topics</a>
      </div>
    </section>`;
  document.getElementById("again").addEventListener("click", () => {
    const c = set.config;
    startSet(c.topicIds, c.levels, c.len, { ordered: c.ordered, title: c.title });
  });
}

boot();
