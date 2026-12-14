// Ballpark: screens and game modes.

import { Bank, AiSource, CATEGORIES, store } from "./bank.js?v=ae8e746f2df6";
import { Slider } from "./slider.js?v=ae8e746f2df6";
import { sfx, unlock, isMuted, setMuted } from "./sound.js?v=ae8e746f2df6";
import {
  settings, localize, formatValue, unitLabel, unitInfo, toDisplay, fromDisplay, parseInput,
  describeError, friendlyNumber, plainNumber, formatYear, toBase,
} from "./format.js?v=ae8e746f2df6";
import {
  T, Tinv, kind, standardWindow, guessScore, rangeScore, rangePoints, inRange,
  threshold,
} from "./scale.js?v=ae8e746f2df6";
import { AI_ENDPOINT } from "./config.js?v=ae8e746f2df6";
import {
  CalibrationLog, ROTATION, intervalScore, calibPoints, makeRecord, chartSVG, advice, byCategory,
} from "./calibration.js?v=ae8e746f2df6";

const $ = (sel, root = document) => root.querySelector(sel);
const screen = $("#screen");
const ROUND = 5;
const LIVES = 3;

const MODES = {
  guess: {
    name: "Closest Guess", short: "Guess", color: "guess",
    blurb: "Guess the number. Closer guesses score more.",
    rules: "5 questions",
  },
  range: {
    name: "Range", short: "Range", color: "range",
    blurb: "Give a range. Narrower ranges score more, if the answer is inside.",
    rules: "5 questions",
  },
  hilo: {
    name: "Higher or Lower", short: "Higher/Lower", color: "hilo",
    blurb: "Is the answer higher or lower than the number shown?",
    rules: "3 lives",
  },
  compare: {
    name: "Which Is Bigger?", short: "Compare", color: "compare",
    blurb: "Two statistics. Figure out which one is bigger.",
    rules: "3 lives",
  },
  calib: {
    name: "Calibrate", short: "Calibrate", color: "calib",
    blurb: "Give a 50%, 80% or 90% range. Learn whether your 90% really means 90%.",
    rules: "5 questions",
  },
};
// Modes played as five questions with a 0-100 score each.
const counted = (mode) => mode === "guess" || mode === "range" || mode === "calib";

const ICONS = {
  guess: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" class="fill"/></svg>',
  range: '<svg viewBox="0 0 24 24"><path d="M3 12h18"/><path d="M7 7v10M17 7v10"/><path d="M4 9l-1 3 1 3M20 9l1 3-1 3"/></svg>',
  hilo: '<svg viewBox="0 0 24 24"><path d="M8 20V5M4 9l4-4 4 4"/><path d="M16 4v15M12 15l4 4 4-4"/></svg>',
  calib: '<svg viewBox="0 0 24 24"><path d="M4 20h16"/><path d="M4 20 20 4" stroke-dasharray="2 3"/><circle cx="8" cy="15" r="1.6" class="fill"/><circle cx="13" cy="12" r="1.6" class="fill"/><circle cx="17" cy="6" r="1.6" class="fill"/></svg>',
  compare: '<svg viewBox="0 0 24 24"><path d="M12 4v16M6 20h12"/><path d="M4 8h16"/><path d="M4 8l-2.5 6a3 3 0 0 0 5 0L4 8zM20 8l-2.5 6a3 3 0 0 0 5 0L20 8z"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-9.2-8.6C1.2 8.3 3 4.5 6.6 4.5c2.1 0 3.6 1.2 5.4 3.2 1.8-2 3.3-3.2 5.4-3.2 3.6 0 5.4 3.8 3.8 6.9C19 15.6 12 20 12 20z"/></svg>',
  soundOn: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>',
  soundOff: '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v6.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V12"/></svg>',
};

// ------------------------------------------------------------ state

let bank = null;
let ai = null;
const prefs = {
  cats: new Set(store.get("cats", CATEGORIES.map((c) => c.id))),
  ai: store.get("ai", false),
};
settings.imperial = store.get("imperial", /^en-US$/i.test(navigator.language || ""));

// Keyed by round length, so old 10-question bests do not linger.
const bestKey = (mode) => (counted(mode) ? `best.${mode}.${ROUND}` : `best.${mode}`);
const calibLog = new CalibrationLog(store);
const best = (mode) => store.get(bestKey(mode), 0);
const setBest = (mode, v) => store.set(bestKey(mode), v);

let game = null;     // current round
let view = null;     // current question's controls
let busy = false;

// ------------------------------------------------------------ boot

async function boot() {
  wireTopbar();
  screen.innerHTML = '<div class="loading"><div class="spinner"></div>Loading questions...</div>';
  try {
    // Relative to this script, not the page, so the game also works when the
    // page lives elsewhere (the website serves it from /ballpark).
    const res = await fetch(new URL("/projects/ballpark/data/bank.json?v=ae8e746f2df6", import.meta.url));
    bank = new Bank(await res.json());
  } catch (e) {
    screen.innerHTML = '<div class="loading">Could not load the question bank. If you opened this file directly, serve the folder over http instead (for example <code>python -m http.server</code>).</div>';
    return;
  }
  if (AI_ENDPOINT) ai = new AiSource(AI_ENDPOINT);
  renderHome();
}

function wireTopbar() {
  $("#home-btn").addEventListener("click", () => {
    sfx.click();
    if (game && !game.over && game.history.length && !confirm("Leave this round?")) return;
    game = null;
    renderHome();
  });
  const snd = $("#sound-btn");
  const paintSound = () => {
    snd.innerHTML = isMuted() ? ICONS.soundOff : ICONS.soundOn;
    snd.setAttribute("aria-label", isMuted() ? "Turn sound on" : "Turn sound off");
    snd.title = isMuted() ? "Sound off" : "Sound on";
  };
  snd.addEventListener("click", () => {
    unlock();
    setMuted(!isMuted());
    paintSound();
    sfx.toggle(!isMuted());
  });
  paintSound();
  const units = $("#units-btn");
  const paintUnits = () => {
    units.innerHTML = `<span class="seg${settings.imperial ? "" : " on"}">Metric</span><span class="seg${settings.imperial ? " on" : ""}">Imperial</span>`;
    units.setAttribute("aria-label", settings.imperial ? "Units: imperial. Switch to metric" : "Units: metric. Switch to imperial");
  };
  units.addEventListener("click", () => {
    settings.imperial = !settings.imperial;
    store.set("imperial", settings.imperial);
    paintUnits();
    sfx.toggle(settings.imperial);
    if (view && view.refreshUnits) view.refreshUnits();
    refreshText();
  });
  paintUnits();
  document.addEventListener("pointerdown", unlock, { once: true });
  document.addEventListener("keydown", onKey);
}

function onKey(e) {
  if (!game || !view) return;
  if (e.target.tagName === "INPUT" && e.key !== "Enter") return;
  if (e.key === "Enter") {
    if (e.target.tagName === "BUTTON") return; // the button handles its own Enter
    const btn = $("#go");
    if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
    return;
  }
  if (view.onKey) view.onKey(e);
}

// ------------------------------------------------------------ home

function renderHome() {
  // Leaving mid-question: tear down the slider and its ResizeObserver.
  if (view && view.destroy) view.destroy();
  view = null;
  document.body.dataset.mode = "";
  screen.innerHTML = `
    <section class="home">
      <div class="modes">
        ${Object.entries(MODES).map(([id, m]) => `
          <button class="mode-card c-${m.color}" data-mode="${id}">
            <span class="mode-icon">${ICONS[id]}</span>
            <span class="mode-name">${m.name}</span>
            <span class="mode-blurb">${m.blurb}</span>
            <span class="mode-foot"><span>${m.rules}</span>${best(id) ? `<span class="mode-best">Best ${best(id)}</span>` : ""}</span>
          </button>`).join("")}
      </div>
      <div class="topics">
        <div class="topics-head">
          <h2>Topics</h2>
          <button class="link" id="topics-all">All</button>
          <button class="link" id="topics-none">None</button>
        </div>
        <div class="chips">
          ${CATEGORIES.map((c) => `<button class="chip${prefs.cats.has(c.id) ? " on" : ""}" data-cat="${c.id}" aria-pressed="${prefs.cats.has(c.id)}">${c.id}</button>`).join("")}
        </div>
        <p class="topics-count" id="topics-count" aria-live="polite"></p>
      </div>
      ${calibLog.records.length ? `<p class="calib-link"><button class="link" id="calib-stats">Your calibration (${calibLog.records.length} ranges)</button></p>` : ""}
      ${ai ? `
      <label class="ai-toggle">
        <input type="checkbox" id="ai-on" ${prefs.ai ? "checked" : ""}>
        <span class="switch"></span>
        <span><b>AI questions</b> Mix in questions written by AI. They are not fact-checked.</span>
      </label>` : ""}
    </section>`;
  const updateCount = () => {
    const c = bank.count(prefs.cats);
    $("#topics-count").textContent = `${c.toLocaleString()} questions selected · ${bank.size.toLocaleString()} in the full bank`;
    screen.querySelectorAll(".mode-card").forEach((b) => { b.disabled = c === 0; });
  };
  updateCount();
  screen.querySelectorAll(".mode-card").forEach((b) => b.addEventListener("click", () => {
    sfx.click();
    startRound(b.dataset.mode);
  }));
  screen.querySelectorAll(".chip").forEach((b) => b.addEventListener("click", () => {
    const c = b.dataset.cat;
    if (prefs.cats.has(c)) prefs.cats.delete(c); else prefs.cats.add(c);
    b.classList.toggle("on", prefs.cats.has(c));
    b.setAttribute("aria-pressed", prefs.cats.has(c));
    store.set("cats", [...prefs.cats]);
    sfx.toggle(prefs.cats.has(c));
    updateCount();
  }));
  $("#topics-all").addEventListener("click", () => {
    CATEGORIES.forEach((c) => prefs.cats.add(c.id));
    store.set("cats", [...prefs.cats]);
    renderHome();
  });
  $("#topics-none").addEventListener("click", () => {
    prefs.cats.clear();
    store.set("cats", []);
    renderHome();
  });
  const statsBtn = $("#calib-stats");
  if (statsBtn) statsBtn.addEventListener("click", () => { sfx.click(); renderCalibStats(); });
  const aiBox = $("#ai-on");
  if (aiBox) aiBox.addEventListener("change", () => {
    prefs.ai = aiBox.checked;
    store.set("ai", prefs.ai);
    sfx.toggle(prefs.ai);
    if (prefs.ai) ai.refill(prefs.cats);
  });
}

// ------------------------------------------------------------ rounds

function startRound(mode) {
  game = {
    mode, index: 0, score: 0, lives: LIVES, streak: 0,
    history: [], used: new Set(), over: false, rng: Math.random,
  };
  if (prefs.ai && ai) ai.refill(prefs.cats);
  document.body.dataset.mode = MODES[mode].color;
  nextQuestion();
}

function pickQuestion(accept = () => true) {
  if (prefs.ai && ai) {
    if (ai.queue.length < 3) ai.refill(prefs.cats);
    if (game.rng() < 0.35) {
      const q = ai.take((x) => prefs.cats.has(x.c) && accept(x));
      if (q) return q;
    }
  }
  return bank.pick(prefs.cats, game.rng, accept, game.used);
}

function nextQuestion() {
  busy = false;
  if (view && view.destroy) view.destroy();
  view = null;
  const m = game.mode;
  if (counted(m) && game.index >= ROUND) return finishRound();
  if ((m === "hilo" || m === "compare") && game.lives <= 0) return finishRound();
  let q = null, partner = null;
  if (m === "compare") {
    for (let i = 0; i < 30 && !partner; i++) {
      q = pickQuestion((x) => !x.ai);
      if (!q) break;
      partner = bank.partner(q, prefs.cats, game.rng, game.used, difficulty().max);
      if (!partner) game.used.add(q.id);
    }
    if (!partner) return noQuestions();
  } else {
    q = pickQuestion();
    if (!q) return noQuestions();
  }
  game.used.add(q.id);
  if (partner) game.used.add(partner.id);
  game.q = q;
  renderPlay(q, partner);
}

// Higher or Lower and Which Is Bigger? get harder together as a streak
// grows: the line and the answer (or the two facts) start up to 3x apart,
// then 2x after five right and about 1.6x after ten.  In orders of magnitude.
function difficulty() {
  if (game.streak < 5) return { min: 0.1, max: 0.48 };
  if (game.streak < 10) return { min: 0.06, max: 0.3 };
  return { min: 0.04, max: 0.2 };
}

function noQuestions() {
  screen.innerHTML = `<div class="loading">No questions match these topics for this mode. <button class="btn primary" id="home">Pick topics</button></div>`;
  $("#home").addEventListener("click", () => { game = null; renderHome(); });
}

// ------------------------------------------------------------ play screen

function headerHTML() {
  const m = MODES[game.mode];
  const streakMode = game.mode === "hilo" || game.mode === "compare";
  const progress = streakMode
    ? `<div class="lives" aria-label="${game.lives} lives left">${[0, 1, 2].map((i) => `<span class="life${i < game.lives ? "" : " lost"}">${ICONS.heart}</span>`).join("")}</div>`
    : `<div class="dots" aria-label="Question ${game.index + 1} of ${ROUND}">${Array.from({ length: ROUND }, (_, i) => {
        const h = game.history[i];
        const cls = h ? " " + tierClass(h.score) : i === game.index ? " current" : "";
        return `<span class="dot${cls}"></span>`;
      }).join("")}</div>`;
  return `
    <div class="play-head">
      <button class="icon-btn quit" id="quit" aria-label="Quit this round">${ICONS.close}</button>
      <div class="play-title">
        <span class="play-mode">${m.name}</span>
        ${progress}
      </div>
      <div class="play-score"><span class="lbl">${streakMode ? "Correct" : "Score"}</span><b id="score-num">${streakMode ? game.streak : game.score}</b></div>
    </div>`;
}

function tierClass(score) {
  if (score >= 75) return "t-great";
  if (score >= 40) return "t-good";
  if (score >= 10) return "t-meh";
  return "t-bad";
}

function catPill(q) {
  return `<span class="cat-pill">${q.c}</span>${q.ai ? '<span class="ai-badge" title="Written by AI, not fact-checked">AI</span>' : ""}`;
}

function renderPlay(q, partner) {
  const m = game.mode;
  const qText = m === "compare" ? (kind(q.u) === "year" ? "Which came first?" : "Which is bigger?") : q.q;
  screen.innerHTML = `
    <section class="play">
      ${headerHTML()}
      <article class="qcard" id="qcard">
        <div class="qmeta">${m === "compare" ? (q.c === partner.c ? `<span class="cat-pill">${q.c}</span>` : "") : catPill(q)}</div>
        <h2 class="qtext">${m === "compare" ? esc(qText) : tx(qText)}</h2>
        ${q.h && m !== "compare" ? `<p class="qhint">${tx(q.h)}</p>` : ""}
        <div class="area" id="area"></div>
        <div class="reveal" id="reveal" hidden></div>
      </article>
      <div class="actions" id="actions"></div>
    </section>`;
  $("#quit").addEventListener("click", () => {
    sfx.click();
    if (game.history.length && !confirm("Quit this round? Your progress will be lost.")) return;
    game = null;
    renderHome();
  });
  const area = $("#area");
  if (m === "guess") view = guessView(q, area);
  else if (m === "range") view = rangeView(q, area);
  else if (m === "calib") view = rangeView(q, area, { conf: ROTATION[game.index % ROTATION.length] });
  else if (m === "hilo") view = hiloView(q, area);
  else view = compareView(q, partner, area);
  $("#qcard").classList.add("enter");
}

// Question text in the current units ({{metric ~~ imperial}} in the bank),
// marked so a units switch can redraw it in place.
function tx(raw) {
  return `<span class="lx" data-raw="${esc(raw)}">${esc(localize(raw))}</span>`;
}

function refreshText() {
  document.querySelectorAll(".lx").forEach((el) => { el.textContent = localize(el.dataset.raw); });
}

function esc(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function sourceMarkup(source) {
  const text = String(source || "Ballpark fact bank");
  const match = text.match(/https:\/\/[^\s)]+/);
  if (!match) return esc(text);
  const label = text.slice(0, match.index).replace(/[\s—:]+$/, "") || "View source";
  return `<a href="${esc(match[0])}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
}

// Text for the input box: "211 million", "1912", "44 BC", "2:00:35".
function inputText(v, code) {
  if (code === "year") return formatYear(v);
  const u = unitInfo(code);
  if (u.clock) return formatValue(v, code).replace(/ s$/, "");
  const d = toDisplay(v, code);
  return Math.abs(d) >= 1e6 ? friendlyNumber(d, 3) : plainNumber(d, 4);
}

function numberField(code, id, placeholder) {
  const pre = code === "USD" ? '<span class="affix pre">$</span>' : "";
  const lab = code === "pct" ? "%" : unitLabel(code);
  const post = lab ? `<span class="affix post" data-unit>${esc(lab)}</span>` : "";
  return `<label class="field">${pre}<input id="${id}" type="text" inputmode="text" autocomplete="off" spellcheck="false" enterkeyhint="done" placeholder="${placeholder}">${post}</label>`;
}

function goButton(label, disabled) {
  $("#actions").innerHTML = `<button class="btn primary big" id="go" ${disabled ? "disabled" : ""}>${label}</button>`;
  return $("#go");
}

// ---------------------------------------------------------- closest guess

function guessView(q, area) {
  const code = q.u;
  area.innerHTML = `
    <div class="entry">
      ${numberField(code, "guess-in", code === "year" ? "e.g. 1850" : code === "pct" ? "e.g. 40" : "e.g. 2.5 million")}
      <div class="preview" id="preview"></div>
    </div>
    <div class="slider-host" id="sl"></div>`;
  const input = $("#guess-in");
  const preview = $("#preview");
  let touched = false;
  let guess = null; // canonical; from whichever control was used last
  const go = goButton("Guess", true);
  const slider = new Slider($("#sl"), {
    code, window: standardWindow(code),
    onTick: (p) => sfx.tick(p),
    onInput: (vals) => {
      touched = true;
      guess = vals[0];
      input.value = inputText(vals[0], code);
      input.classList.remove("bad");
      preview.textContent = "";
      ready();
    },
  });
  const ready = () => { go.disabled = !touched; };
  input.addEventListener("input", () => {
    sfx.type();
    const d = parseInput(input.value, code);
    if (!input.value.trim()) { preview.textContent = ""; touched = false; ready(); return; }
    if (!isFinite(d) || (kind(code) === "log" && d <= 0)) {
      preview.textContent = "Can't read that number";
      input.classList.add("bad");
      touched = false;
      ready();
      return;
    }
    input.classList.remove("bad");
    const v = code === "year" ? d : fromDisplay(d, code);
    guess = v;
    slider.setValue(0, v);
    // Only echo the number back when the typing was shorthand ("2.5m").
    preview.textContent = /[a-z:]/i.test(input.value) ? "= " + formatValue(v, code) : "";
    touched = true;
    ready();
  });
  setTimeout(() => { if (matchMedia("(hover: hover)").matches) input.focus({ preventScroll: true }); }, 60);

  go.addEventListener("click", async () => {
    if (busy || !touched) return;
    busy = true;
    const g = guess, round = game;
    input.disabled = true;
    sfx.submit();
    const score = guessScore(g, q.a, code);
    const tier = tierClass(score);
    await slider.reveal(q.a, tier);
    if (game !== round) return; // the round was left during the animation
    record({ q, guess: g, score });
    const off = describeError(g, q.a, code);
    showReveal(q, {
      score, tier, from: g,
      detail: `You guessed ${esc(formatValue(g, code))}${off === "exactly right" ? ", exactly right" : ` (${off})`}`,
    });
  });

  return {
    destroy: () => slider.destroy(),
    refreshUnits() {
      const u = $("[data-unit]", area);
      if (u) u.textContent = unitLabel(code);
      if (touched && guess != null) input.value = inputText(guess, code);
      slider.render();
    },
    onKey(e) {
      if (e.key === "+" || e.key === "=") slider.zoom(0.5);
      if (e.key === "-" || e.key === "_") slider.zoom(2);
    },
  };
}

// ---------------------------------------------------------- range

// Range, or with opts.conf (Calibrate) a range at a stated confidence,
// scored by the interval score (js/calibration.js) instead of rangePoints.
function rangeView(q, area, opts = {}) {
  const code = q.u;
  const conf = opts.conf || null;
  const pct = conf ? Math.round(conf * 100) : 0;
  area.innerHTML = `
    ${conf ? `<p class="level-chip">Give a <b>${pct}%</b> range: you think there is a ${pct}% chance the answer is inside.</p>` : ""}
    <div class="slider-host" id="sl"></div>
    <div class="range-entry">
      ${numberField(code, "lo-in", "Low")}
      <span class="to">to</span>
      ${numberField(code, "hi-in", "High")}
    </div>
    <p class="range-info" id="range-info"></p>`;
  const lo = $("#lo-in"), hi = $("#hi-in"), info = $("#range-info");
  const go = goButton("Submit", false);
  const slider = new Slider($("#sl"), {
    code, range: true, window: standardWindow(code),
    onTick: (p) => sfx.tick(p),
    onInput: (vals, i) => {
      (i === 0 ? lo : hi).value = inputText(vals[i], code);
      if (i === 0 && !hi.value) hi.value = inputText(vals[1], code);
      if (i === 1 && !lo.value) lo.value = inputText(vals[0], code);
      update();
    },
  });
  lo.value = inputText(slider.values[0], code);
  hi.value = inputText(slider.values[1], code);
  const update = () => {
    const [a, b] = slider.values;
    if (conf) {
      const mid = Tinv((T(a, code) + T(b, code)) / 2, code);
      const pts = calibPoints(intervalScore(a, b, mid, code, conf));
      info.innerHTML = `<b>${pts}</b> point${pts === 1 ? "" : "s"} if the answer is inside. Outside, points fall ${Math.round(2 / (1 - conf))}× as fast as widening costs.`;
      return;
    }
    const pts = rangePoints(a, b, code);
    info.innerHTML = `<b>${pts}</b> point${pts === 1 ? "" : "s"} if the answer is inside`;
  };
  update();
  const typed = (inp, i) => () => {
    sfx.type();
    const d = parseInput(inp.value, code);
    if (!isFinite(d) || (kind(code) === "log" && d <= 0)) { inp.classList.add("bad"); return; }
    inp.classList.remove("bad");
    slider.setValue(i, code === "year" ? d : fromDisplay(d, code));
    // setValue may reorder the thumbs; keep the boxes in step.
    const [a, b] = slider.values;
    if (document.activeElement !== lo) lo.value = inputText(a, code);
    if (document.activeElement !== hi) hi.value = inputText(b, code);
    update();
  };
  lo.addEventListener("input", typed(lo, 0));
  hi.addEventListener("input", typed(hi, 1));

  go.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    lo.disabled = hi.disabled = true;
    sfx.submit();
    const [a, b] = slider.values;
    let score = rangeScore(a, b, q.a, code);
    if (conf) {
      const rec = makeRecord(q, a, b, conf);
      score = calibPoints(rec.is);
      if (!q.ai) calibLog.add(rec);
    }
    const hit = inRange(a, b, q.a, code), round = game;
    await slider.reveal(q.a, hit ? "hit" : "miss");
    if (game !== round) return; // the round was left during the animation
    record({ q, lo: a, hi: b, score, hit, conf });
    const where = hit ? "Inside" : q.a < a ? "Below" : "Above";
    showReveal(q, {
      score, tier: hit ? tierClass(Math.max(score, 40)) : "t-bad", from: hit ? (a + b) / 2 : q.a < a ? a : b,
      detail: `${where} your ${conf ? pct + "% " : ""}range of ${esc(formatValue(a, code))} to ${esc(formatValue(b, code))}`,
    });
  });

  return {
    destroy: () => slider.destroy(),
    refreshUnits() {
      area.querySelectorAll("[data-unit]").forEach((u) => { u.textContent = unitLabel(code); });
      lo.value = inputText(slider.values[0], code);
      hi.value = inputText(slider.values[1], code);
      slider.render();
      update();
    },
    onKey(e) {
      if (e.key === "+" || e.key === "=") slider.zoom(0.5);
      if (e.key === "-" || e.key === "_") slider.zoom(2);
    },
  };
}

// ---------------------------------------------------------- higher / lower

function hiloView(q, area) {
  const code = q.u;
  const line = threshold(q.a, code, game.rng, difficulty());
  const isYear = kind(code) === "year";
  const render = () => {
    area.innerHTML = `
      <p class="line-q">${isYear ? "Before or after" : "More or less than"}</p>
      <div class="line-val" id="line-val">${esc(formatValue(line, code))}</div>
      <div class="choice-row">
        <button class="choice down" data-c="lo"><span class="ci">${ICONS.down}</span>${isYear ? "Before" : "Less"}</button>
        <button class="choice up" data-c="hi"><span class="ci">${ICONS.up}</span>${isYear ? "After" : "More"}</button>
      </div>`;
    area.querySelectorAll(".choice").forEach((b) => b.addEventListener("click", () => choose(b.dataset.c)));
  };
  render();
  $("#actions").innerHTML = "";

  const choose = (c) => {
    if (busy) return;
    busy = true;
    const right = (c === "hi") === (q.a > line);
    area.querySelectorAll(".choice").forEach((b) => {
      b.disabled = true;
      if (b.dataset.c === c) b.classList.add("picked", right ? "right" : "wrong");
    });
    streakResult(right, { q, line, choice: c });
    showReveal(q, {
      verdict: right ? "Correct" : "Wrong",
      score: right ? 1 : 0, tier: right ? "t-great" : "t-bad", from: line, streak: true,
    });
  };
  return {
    refreshUnits() { $("#line-val").textContent = formatValue(line, code); },
    onKey(e) {
      if (busy) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") choose("lo");
      if (e.key === "ArrowRight" || e.key === "ArrowUp") choose("hi");
    },
  };
}

function compareDetail(w, l, isYear) {
  if (isYear) {
    const gap = Math.abs(Math.round(w.a) - Math.round(l.a));
    return `${tx(w.l)} first, by ${gap} year${gap === 1 ? "" : "s"}.`;
  }
  const r = toBase(w.a, w.u) / toBase(l.a, l.u);
  const by = r >= 1.995 ? `${plainNumber(r, 2)} times as big` : `${Math.round((r - 1) * 100)}% bigger`;
  return `${tx(w.l)} is ${by}.`;
}

// ---------------------------------------------------------- compare

function compareView(a, b, area) {
  const isYear = kind(a.u) === "year";
  // The winner: earlier year, or bigger value in comparable base units.
  const va = toBase(a.a, a.u), vb = toBase(b.a, b.u);
  const aWins = isYear ? a.a < b.a : va > vb;
  const card = (q, side) => `
    <button class="pick" data-side="${side}">
      <span class="pick-label">${tx(q.l)}</span>
      ${q.n && q.n.startsWith("Calculation:") ? `<span class="pick-context">${tx(q.q)}</span>` : ""}
      ${q.h ? `<span class="pick-hint">${tx(q.h)}</span>` : ""}
      <span class="pick-val" data-val></span>
    </button>`;
  area.innerHTML = `<div class="pick-row">${card(a, "a")}<span class="vs">vs</span>${card(b, "b")}</div>`;
  $("#actions").innerHTML = "";
  const choose = async (side) => {
    if (busy) return;
    busy = true;
    const right = (side === "a") === aWins;
    const cards = area.querySelectorAll(".pick");
    cards.forEach((c) => {
      c.disabled = true;
      const mine = c.dataset.side === side;
      const winner = (c.dataset.side === "a") === aWins;
      if (mine) c.classList.add("picked");
      c.classList.add(winner ? "winner" : "loser");
      if (mine) c.classList.add(right ? "right" : "wrong");
    });
    streakResult(right, { q: a, partner: b, choice: side });
    const [ca, cb] = cards;
    countUp($("[data-val]", ca), a.a, a.u, null);
    countUp($("[data-val]", cb), b.a, b.u, null);
    const w = aWins ? a : b, l = aWins ? b : a;
    showReveal(a, {
      verdict: right ? "Correct" : "Wrong",
      score: right ? 1 : 0, tier: right ? "t-great" : "t-bad", streak: true, noNumber: true,
      detail: compareDetail(w, l, isYear),
      notes: [a, b],
    });
  };
  area.querySelectorAll(".pick").forEach((c) => c.addEventListener("click", () => choose(c.dataset.side)));
  return {
    refreshUnits() {
      area.querySelectorAll(".pick").forEach((c, i) => {
        const q = i ? b : a;
        const v = $("[data-val]", c);
        if (v.textContent) v.textContent = formatValue(q.a, q.u);
      });
    },
    onKey(e) {
      if (busy) return;
      if (e.key === "ArrowLeft") choose("a");
      if (e.key === "ArrowRight") choose("b");
    },
  };
}

// ---------------------------------------------------------- shared reveal

function record(h) {
  game.history.push(h);
  game.score += h.score || 0;
  if (!h.q.ai) bank.markSeen(h.q);
  if (h.partner && !h.partner.ai) bank.markSeen(h.partner);
}

function streakResult(right, h) {
  record({ ...h, score: right ? 1 : 0, right });
  if (right) {
    game.streak++;
    sfx.streak(game.streak);
  } else {
    game.lives--;
    sfx.lifeLost();
    setTimeout(() => sfx.wrong(), 120);
    const lost = document.querySelectorAll(".life:not(.lost)");
    const last = lost[lost.length - 1];
    if (last) { last.classList.add("lost", "pop"); }
    $("#qcard").classList.add("shake");
  }
  bump($("#score-num"), game.streak);
}

function bump(elm, v) {
  if (!elm) return;
  elm.textContent = v;
  elm.classList.remove("bump");
  void elm.offsetWidth;
  elm.classList.add("bump");
}

function showReveal(q, r) {
  const box = $("#reveal");
  const notes = r.notes || [q];
  const sameSource = notes.length > 1 && notes.every((x) => x.s === notes[0].s);
  const noteHTML = notes.map((x) => (x.n ? `<p class="note">${notes.length > 1 ? `<b>${tx(x.l)}.</b> ` : ""}${tx(x.n)}</p>` : "")).join("")
    + (sameSource
      ? `<p class="source">Source: ${sourceMarkup(notes[0].s)}</p>`
      : notes.map((x) => `<p class="source">${notes.length > 1 ? tx(x.l) + ": " : ""}Source: ${sourceMarkup(x.s)}${x.ai ? " (written by AI, not fact-checked)" : ""}</p>`).join(""));
  // Guesses and ranges lead with the answer and the points; the right/wrong
  // modes lead with the verdict.
  const head = r.streak
    ? `<div class="verdict ${r.tier}"><span class="verdict-text">${r.verdict}</span></div>
       ${r.noNumber ? "" : `<div class="truth"><span class="truth-lbl">Answer</span><span class="truth-num" id="truth-num"></span></div>`}`
    : `<div class="truth ${r.tier}"><span class="truth-lbl">Answer</span><span class="truth-num" id="truth-num"></span>
         <span class="pts">${r.score < 0 ? "" : "+"}<span id="pts">0</span></span></div>`;
  box.innerHTML = `
    ${head}
    ${r.detail ? `<p class="detail">${r.detail}</p>` : ""}
    ${noteHTML}`;
  box.hidden = false;
  box.classList.add("in");
  $("#qcard").classList.add("revealed", r.tier);
  if (!r.noNumber) countUp($("#truth-num"), q.a, q.u, r.from);
  if (!r.streak) {
    countNum($("#pts"), r.score, 700);
    setTimeout(() => sfx.result(r.score), 160);
    const total = game.score;
    setTimeout(() => bump($("#score-num"), total), 500);
    if (r.score >= 100) setTimeout(() => confetti($("#qcard")), 200);
    const dots = document.querySelectorAll(".dot");
    if (dots[game.index]) dots[game.index].className = "dot " + tierClass(r.score);
  } else if (r.score) {
    setTimeout(() => sfx.right(), 60);
  }
  const last = isLast();
  const go = goButton(last ? "See results" : "Next question", false);
  go.addEventListener("click", () => {
    sfx.whoosh();
    game.index++;
    nextQuestion();
  });
  setTimeout(() => go.focus({ preventScroll: true }), 50);
  box.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function isLast() {
  if (counted(game.mode)) return game.index + 1 >= ROUND;
  return game.lives <= 0;
}

// Animate a displayed value from `from` to `to` through the question's scale.
function countUp(elm, to, code, from) {
  if (!elm) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const x1 = T(to, code);
  let x0 = from == null ? x1 - (kind(code) === "year" ? 0.6 : 1.5) : T(from, code);
  if (!isFinite(x0)) x0 = x1;
  const dur = reduce ? 0 : 900;
  const t0 = performance.now();
  let lastBeat = -1;
  const step = (now) => {
    const t = dur ? Math.min(1, (now - t0) / dur) : 1;
    const e = 1 - Math.pow(1 - t, 3);
    const v = t >= 1 ? to : Tinv(x0 + (x1 - x0) * e, code);
    elm.textContent = formatValue(v, code);
    const beat = Math.floor(e * 12);
    if (beat !== lastBeat && t < 1) { lastBeat = beat; sfx.count(beat, 12); }
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function countNum(elm, to, dur) {
  if (!elm) return;
  const t0 = performance.now();
  const step = (now) => {
    const t = Math.min(1, (now - t0) / dur);
    elm.textContent = Math.round(to * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function confetti(host) {
  if (!host || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const colors = ["var(--guess)", "var(--range)", "var(--hilo)", "var(--compare)", "var(--good)"];
  const layer = document.createElement("div");
  layer.className = "confetti";
  for (let i = 0; i < 36; i++) {
    const s = document.createElement("span");
    s.style.background = colors[i % colors.length];
    s.style.left = 50 + (Math.random() - 0.5) * 30 + "%";
    s.style.setProperty("--dx", (Math.random() - 0.5) * 520 + "px");
    s.style.setProperty("--dy", -(120 + Math.random() * 260) + "px");
    s.style.setProperty("--r", Math.random() * 720 - 360 + "deg");
    s.style.animationDelay = Math.random() * 80 + "ms";
    layer.appendChild(s);
  }
  host.appendChild(layer);
  setTimeout(() => layer.remove(), 1600);
}

// ------------------------------------------------------------ summary

function recapRow(h) {
  const q = h.q;
  let yours = "", score = "";
  if (h.lo !== undefined) {
    yours = `${h.conf ? Math.round(h.conf * 100) + "%: " : ""}${formatValue(h.lo, q.u)} to ${formatValue(h.hi, q.u)}`;
    score = h.score;
  } else if (h.guess !== undefined) {
    yours = formatValue(h.guess, q.u);
    score = h.score;
  } else if (h.partner) {
    const p = h.partner;
    const picked = h.choice === "a" ? q : p;
    yours = `You picked ${localize(picked.l)}`;
    return `<li class="${h.right ? "t-great" : "t-bad"}"><span class="r-q">${tx(q.l)} <i>vs</i> ${tx(p.l)}</span>
      <span class="r-a">${esc(formatValue(q.a, q.u))} vs ${esc(formatValue(p.a, p.u))}</span><span class="r-you">${esc(yours)}</span>
      <span class="r-s">${h.right ? "✓" : "✗"}</span></li>`;
  } else {
    const isYear = kind(q.u) === "year";
    yours = `You said ${h.choice === "hi" ? (isYear ? "after" : "more than") : isYear ? "before" : "less than"} ${formatValue(h.line, q.u)}`;
    return `<li class="${h.right ? "t-great" : "t-bad"}"><span class="r-q">${tx(q.q)}</span>
      <span class="r-a">${esc(formatValue(q.a, q.u))}</span><span class="r-you">${esc(yours)}</span>
      <span class="r-s">${h.right ? "✓" : "✗"}</span></li>`;
  }
  return `<li class="${tierClass(score)}"><span class="r-q">${tx(q.q)}</span>
    <span class="r-a">${esc(formatValue(q.a, q.u))}</span><span class="r-you">You: ${esc(yours)}</span>
    <span class="r-s">${score}</span></li>`;
}

const EMOJI = { "t-great": "🟩", "t-good": "🟨", "t-meh": "🟧", "t-bad": "🟥" };

function finishRound() {
  game.over = true;
  if (view && view.destroy) view.destroy();
  view = null;
  const m = game.mode;
  const streakMode = m === "hilo" || m === "compare";
  // Calibrate can lose points on a question; the round total stops at 0.
  const total = streakMode ? game.history.filter((h) => h.right).length : Math.max(0, game.score);
  const bestRun = total;
  const prev = best(m);
  const isBest = bestRun > prev;
  if (isBest) setBest(m, bestRun);
  const grid = game.history.map((h) => (streakMode ? (h.right ? "✅" : "❌") : EMOJI[tierClass(h.score)])).join("");
  const recap = game.history.map(recapRow);
  const bestLine = isBest && prev ? "New best" : prev ? `Best ${Math.max(prev, total)}` : "";
  const headline = streakMode
    ? `<div class="final"><span class="final-num">${total}</span><span class="final-of">correct</span></div>`
    : `<div class="final"><span class="final-num" id="final-num">0</span><span class="final-of">/ ${ROUND * 100}</span></div>`;
  screen.innerHTML = `
    <section class="summary">
      <p class="eyebrow">${MODES[m].name}</p>
      ${headline}
      ${bestLine ? `<p class="best-line">${bestLine}</p>` : ""}
      <ol class="recap">${recap.join("")}</ol>
      ${m === "calib" ? calibPanel() : ""}
      <div class="actions">
        <button class="btn ghost" id="share">${ICONS.share} Share</button>
        <button class="btn primary" id="again">Play again</button>
        <button class="btn ghost" id="home">Home</button>
      </div>
    </section>`;
  if (!streakMode) countNum($("#final-num"), total, 1100);
  setTimeout(() => (streakMode && total < 3 ? sfx.gameOver() : sfx.fanfare()), 150);
  if (isBest && total >= (streakMode ? 5 : ROUND * 50)) setTimeout(() => confetti($(".summary")), 350);
  const mode = m;
  $("#again").addEventListener("click", () => { sfx.click(); startRound(mode); });
  $("#home").addEventListener("click", () => { sfx.click(); game = null; renderHome(); });
  $("#share").addEventListener("click", () => {
    const text = streakMode
      ? `Ballpark · ${MODES[mode].name}: ${total} right\n${grid}`
      : `Ballpark · ${MODES[mode].name}: ${total}/${ROUND * 100}\n${grid}`;
    share(text);
  });
}

// ------------------------------------------------------------ calibration

const pctText = (x) => Math.round(x * 100) + "%";

function calibPanel(withCategories = false) {
  const sum = calibLog.summary();
  const tip = advice(sum);
  const rows = sum.rows.map((r) => `<tr><td>${pctText(r.level)}</td>
      <td>${r.n ? `${r.hits} of ${r.n}` : "–"}</td>
      <td>${r.n ? `${pctText(r.lo)} to ${pctText(r.hi)}` : "–"}</td>
      <td>${r.n ? `${Math.pow(10, r.meanWidth).toFixed(1)}×` : "–"}</td></tr>`).join("");
  const cats = withCategories ? byCategory(calibLog.records) : [];
  return `
    <section class="calib-panel">
      <h3>Your calibration</h3>
      <div class="calib-body">
        <figure class="calib-fig">${chartSVG(sum)}<figcaption>Stated confidence (across) against how often the answer was inside (up). On the dashed line is calibrated; below it is overconfident.</figcaption></figure>
        <table class="calib-table">
          <thead><tr><th>Stated</th><th>Inside</th><th>True rate, 95% range</th><th>Typical spread</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      ${tip ? `<p class="calib-advice">${esc(tip)}</p>` : ""}
      ${cats.length ? `<table class="calib-table calib-cats"><thead><tr><th>Topic</th><th>Ranges</th><th>Inside</th><th>Stated</th></tr></thead><tbody>
        ${cats.map((c) => `<tr><td>${esc(c.cat)}</td><td>${c.n}</td><td>${pctText(c.rate)}</td><td>${pctText(c.stated)}</td></tr>`).join("")}</tbody></table>` : ""}
    </section>`;
}

function renderCalibStats() {
  if (view && view.destroy) view.destroy();
  view = null;
  document.body.dataset.mode = "calib";
  screen.innerHTML = `
    <section class="summary">
      <p class="eyebrow">Calibrate</p>
      ${calibPanel(true)}
      <div class="actions">
        <button class="btn ghost" id="csv">Copy CSV</button>
        <button class="btn primary" id="play">Play Calibrate</button>
        <button class="btn ghost" id="reset">Reset</button>
        <button class="btn ghost" id="home">Home</button>
      </div>
    </section>`;
  $("#csv").addEventListener("click", async () => {
    sfx.click();
    try { await navigator.clipboard.writeText(calibLog.csv()); toast("CSV copied"); } catch (e) { toast("Could not copy"); }
  });
  $("#play").addEventListener("click", () => { sfx.click(); startRound("calib"); });
  $("#reset").addEventListener("click", () => {
    if (!confirm("Delete your calibration history in this browser?")) return;
    calibLog.clear();
    renderHome();
  });
  $("#home").addEventListener("click", () => { sfx.click(); renderHome(); });
}

async function share(text) {
  sfx.click();
  try {
    if (navigator.share && matchMedia("(hover: none)").matches) {
      await navigator.share({ text });
      return;
    }
    await navigator.clipboard.writeText(text);
    toast("Copied to clipboard");
  } catch (e) {
    toast("Could not copy");
  }
}

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add("out"), 1400);
  setTimeout(() => t.remove(), 1800);
}

boot();
