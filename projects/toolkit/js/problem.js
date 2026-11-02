// The problem card: prompt, answer box (expression or multiple choice), hints,
// targeted feedback for common wrong answers, the worked solution with its
// picture, and the chain of follow-ups.
//
// A problem is a plain object (see js/topics/*.js):
//   { id, title, level, gen(r, parent), prompt(p), figure(el, p),
//     answer: { type: "number", value(p), tol, abs, int, slack, approx, unit, note, traps: [{ value(p), say }] }
//           | { type: "choice", options(p), correct(p), why: [..] or why(p) => [..] },
//     hints: [p => ...], solution(p), visual(el, p), takeaway, followups: [problem, ...] }

import { tex, escapeHtml } from "./tex.js?v=b72e1a2f49b1";
import { evaluate } from "./expr.js?v=b72e1a2f49b1";
import { fmt } from "./format.js?v=b72e1a2f49b1";
import { rng } from "./num.js?v=b72e1a2f49b1";
import { record } from "./store.js?v=b72e1a2f49b1";
import { isRight, isClose } from "./grade.js?v=b72e1a2f49b1";

const val = (x, p) => (typeof x === "function" ? x(p) : x);
const LEVELS = { 1: "Warm-up", 2: "Standard", 3: "Tricky" };
const KEYS = "ABCDEFGH";

// Blank lines separate paragraphs unless the text already has paragraph markup.
// A list or table inside a paragraph becomes its own block, so the text after it
// is a paragraph too rather than loose text.
const BLOCK = /<(ul|ol|div|table)\b[\s\S]*?<\/\1>/gi;
function blocks(b) {
  const out = [];
  let last = 0;
  for (const m of b.matchAll(BLOCK)) {
    const before = b.slice(last, m.index).trim();
    if (before) out.push(`<p>${before}</p>`);
    out.push(m[0]);
    last = m.index + m[0].length;
  }
  const rest = b.slice(last).trim();
  if (rest) out.push(`<p>${rest}</p>`);
  return out.join("");
}
export function para(s) {
  if (!s) return "";
  s = String(s).trim();
  if (/^<(p|h\d)/i.test(s)) return s;
  return s.split(/\n\s*\n/).map(blocks).join("");
}
export const rich = (s) => tex(para(s));

export function levelDots(level) {
  return `<span class="level" title="${LEVELS[level] || ""}">${[1, 2, 3].map((i) => `<i class="${i <= level ? "on" : ""}"></i>`).join("")}<span class="level-name">${LEVELS[level] || ""}</span></span>`;
}

export function statusIcon(status) {
  const check = '<svg viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-5"/></svg>';
  const dash = '<svg viewBox="0 0 12 12"><path d="M3 6h6"/></svg>';
  return `<span class="status ${status || ""}" ${status === "skipped" ? 'title="Skipped"' : ""}>${status === "skipped" ? dash : status ? check : ""}</span>`;
}

export function showAnswer(ans, p) {
  if (ans.type === "choice") return null;
  if (ans.show) return ans.show(p);
  const v = ans.value(p);
  return ans.int ? fmt(Math.round(v)) : fmt(v, 4);
}

// opts: { topic, problem, seed, key, onDone(status), chain: { list, index }, parent, onReroll }
export function mountProblem(host, opts) {
  const { topic, problem } = opts;
  const r = rng(opts.seed ?? undefined);
  const p = problem.gen ? problem.gen(r, opts.parent || {}) : { ...(opts.parent || {}) };
  const isFu = !!opts.chain && opts.chain.index >= 0;
  const ans = problem.answer;

  const card = document.createElement("article");
  card.className = "card pcard enter";
  card.style.setProperty("--c", `var(--a-${topic.area})`);
  const fuTotal = isFu ? opts.chain.list.length : 0;
  card.innerHTML = `
    <div class="pmeta">
      ${isFu ? `<span class="fu-label">Follow-up ${opts.chain.index + 1} of ${fuTotal}</span>` : `<a class="pill" href="#/t/${topic.id}">${escapeHtml(topic.name)}</a>`}
      ${levelDots(problem.level || 2)}
      <span class="spacer"></span>
      ${topic.learn?.facts?.length ? '<button type="button" class="link-btn" data-act="facts" aria-expanded="false" title="The topic\'s key formulas (doesn\'t count as a hint)">Key facts</button>' : ""}
      ${!isFu && problem.gen && opts.onReroll ? '<button type="button" class="link-btn" data-act="reroll" title="Same problem, new numbers">New numbers</button>' : ""}
    </div>
    <div class="peek" hidden></div>
    <h2 class="ptitle">${tex(problem.title)}</h2>
    <div class="prompt">${rich(problem.prompt(p))}</div>
    ${problem.figure ? '<div class="figure"></div>' : ""}
    <div class="answer"></div>
    <div class="pactions"></div>
    <div class="feedback" role="status"></div>
    <div class="hints"></div>
    <div class="solution-host"></div>`;
  host.appendChild(card);
  const $ = (s) => card.querySelector(s);
  // follow-ups stack up below the main card, each in its own wrapper
  let fuHost = opts.fuHost;
  if (!fuHost) {
    fuHost = document.createElement("div");
    fuHost.className = "fu-host";
    host.appendChild(fuHost);
  }

  if (problem.figure) safe(() => problem.figure($(".figure"), p));
  const reroll = $('[data-act="reroll"]');
  if (reroll) reroll.addEventListener("click", () => opts.onReroll());
  // A formula sheet: the topic's key facts, on demand. Not counted as a hint.
  const factsBtn = $('[data-act="facts"]');
  if (factsBtn) factsBtn.addEventListener("click", () => {
    const peek = $(".peek");
    if (!peek.innerHTML) {
      peek.innerHTML = `<div class="peek-head">Key facts for ${tex(topic.name)} <a href="#/t/${topic.id}">explainer</a></div>` + topic.learn.facts.map((f) => `
        <div class="peek-fact">${f.name ? `<div class="fact-name">${tex(f.name)}</div>` : ""}<div class="fact-tex">${tex(f.tex)}</div>${f.when ? `<div class="fact-when">${tex(f.when)}</div>` : ""}</div>`).join("");
    }
    peek.hidden = !peek.hidden;
    factsBtn.setAttribute("aria-expanded", String(!peek.hidden));
    factsBtn.textContent = peek.hidden ? "Key facts" : "Hide key facts";
  });

  let attempts = 0, hintsUsed = 0, done = false;
  const hints = (problem.hints || []).map((hh) => val(hh, p));
  const fb = $(".feedback");
  const say = (cls, html) => {
    fb.className = `feedback show ${cls}`;
    fb.innerHTML = tex(html);
  };
  const shake = () => {
    card.classList.remove("shake", "enter");
    void card.offsetWidth;
    card.classList.add("shake");
  };

  // ---------------------------------------------------------------- answer UI
  const actions = $(".pactions");
  let input = null, field = null, choiceBtns = [];
  if (ans.type === "number") {
    $(".answer").innerHTML = `
      <label class="field"><input type="text" inputmode="text" autocomplete="off" spellcheck="false"
        placeholder="${ans.placeholder || "A number or expression, e.g. 1/9 or exp(-2)"}" aria-label="Your answer">
        <span class="eq" aria-live="polite"></span>${ans.unit ? `<span class="unit">${escapeHtml(val(ans.unit, p))}</span>` : ""}</label>
      ${ans.note ? `<p class="answer-note">${tex(val(ans.note, p))}</p>` : ""}`;
    field = $(".field");
    input = field.querySelector("input");
    const eq = field.querySelector(".eq");
    input.addEventListener("input", () => {
      field.classList.remove("wrong");
      const ev = evaluate(input.value);
      const plain = /^\s*-?\d*\.?\d+\s*$/.test(input.value);
      if (ev.error === "") { eq.textContent = ""; eq.className = "eq"; }
      else if (ev.error) { eq.textContent = "…"; eq.className = "eq err"; }
      else { eq.textContent = plain ? "" : `= ${fmt(ev.value, 5)}`; eq.className = "eq"; }
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); check(); }
    });
  } else {
    const options = ans.options(p);
    const order = ans.shuffle ? r.shuffle(options.map((_, i) => i)) : options.map((_, i) => i);
    const cols = options.every((o) => String(o).length < 40) && options.length === 4 ? " cols-2" : "";
    $(".answer").innerHTML = `<div class="choices${cols}">${order.map((i, k) =>
      `<button type="button" class="choice" data-i="${i}"><span class="key">${KEYS[k]}</span><span>${tex(options[i])}</span></button>`).join("")}</div>`;
    choiceBtns = [...card.querySelectorAll(".choice")];
    choiceBtns.forEach((b) => b.addEventListener("click", () => pick(+b.dataset.i, b)));
  }

  const checkBtn = ans.type === "number" ? button(actions, "Check", "primary", check) : null;
  const hintBtn = hints.length ? button(actions, hintLabel(), "ghost", showHint) : null;
  const grow = document.createElement("span");
  grow.className = "grow";
  actions.appendChild(grow);
  const revealBtn = button(actions, "Solution", "ghost", () => {
    if (done) return;
    finish("revealed");
  });
  const skipBtn = opts.onSkip && !isFu ? button(actions, "Skip", "ghost", () => { if (!done) opts.onSkip(); }) : null;

  function hintLabel() {
    return `Hint ${hintsUsed + 1 <= hints.length ? `${hintsUsed + 1}/${hints.length}` : ""}`;
  }
  function showHint() {
    if (hintsUsed >= hints.length) return;
    const d = document.createElement("div");
    d.className = "hint";
    d.dataset.n = hintsUsed + 1;
    d.innerHTML = rich(hints[hintsUsed]);
    $(".hints").appendChild(d);
    hintsUsed++;
    if (hintsUsed >= hints.length) { hintBtn.disabled = true; hintBtn.textContent = "Hints used"; }
    else hintBtn.textContent = hintLabel();
  }

  // Green unless a hint was used, or a multiple-choice pick was wrong first (retrying
  // among a few options is close to guessing). Typed answers can be retried freely.
  const isLate = () => hintsUsed > 0 || (ans.type === "choice" && attempts > 0);
  const correctMsg = () => (hintsUsed > 0 ? `<b>Correct</b>, with ${hintsUsed === 1 ? "a hint" : "hints"}.`
    : ans.type === "choice" && attempts > 0 ? "<b>Correct</b>, though not on the first pick." : "<b>Correct.</b>");

  function check() {
    if (done) return;
    const ev = evaluate(input.value);
    if (ev.error === "") { input.focus(); return; }
    if (ev.error) { say("wrong", `I can't read that (${escapeHtml(ev.error)}).`); return; }
    const v = ev.value;
    if (isRight(ans, v, p, input.value)) {
      const late = isLate();
      field.classList.add(late ? "late" : "right");
      say(late ? "late" : "right", `${correctMsg()} ${ans.int ? "" : `The answer is ${showAnswer(ans, p)}.`}`);
      finish(late ? "hinted" : "solved");
      return;
    }
    attempts++;
    field.classList.add("wrong");
    shake();
    const trap = (ans.traps || []).find((t) => {
      const tv = t.value(p);
      return Number.isFinite(tv) && Math.abs(v - tv) <= Math.max(1e-12, (t.tol ?? 0.01) * Math.abs(tv)) && !isRight(ans, tv, p);
    });
    // Say which way to go instead of echoing the number back. "Much" when off by a factor of 10.
    const target = ans.value(p);
    const way = target > v ? "larger" : "smaller";
    const far = v !== 0 && target !== 0 && Math.sign(v) === Math.sign(target) && Math.max(v / target, target / v) >= 10;
    if (trap) say("close", `<b>Not this one.</b> ${val(trap.say, p)}`);
    else if (isClose(ans, v, p)) say("close", `<b>Close</b>, but the answer is a little ${way}. ${ans.int ? "It's an exact integer." : "Check a constant or a rounding step."}`);
    else say("wrong", `<b>Not quite.</b> The answer is ${far ? "much " : ""}${way}.${attempts >= 2 && hintsUsed < hints.length ? " A hint might help." : ""}`);
  }

  function pick(i, btn) {
    if (done) return;
    if (i === ans.correct(p)) {
      const late = isLate();
      btn.classList.add(late ? "late" : "right");
      say(late ? "late" : "right", correctMsg());
      finish(late ? "hinted" : "solved");
      return;
    }
    attempts++;
    btn.classList.add("wrong");
    btn.disabled = true;
    shake();
    const whys = typeof ans.why === "function" ? ans.why(p) : ans.why;
    const why = whys && whys[i];
    say("wrong", why ? `<b>Not quite.</b> ${val(why, p)}` : "<b>Not quite.</b> Try another.");
  }

  // ---------------------------------------------------------------- solution
  function finish(status) {
    done = true;
    if (checkBtn) checkBtn.disabled = true;
    if (hintBtn) hintBtn.disabled = true;
    revealBtn.disabled = true;
    if (skipBtn) skipBtn.remove(); // once it's done, the practice set shows "Next problem" instead
    if (input) input.readOnly = true;
    if (ans.type === "choice") {
      const c = ans.correct(p);
      choiceBtns.forEach((b) => {
        b.disabled = true;
        if (+b.dataset.i === c && !b.classList.contains("late")) b.classList.add("right");
      });
    }
    if (status === "revealed") {
      fb.className = "feedback";
      if (input && !input.value) input.placeholder = "";
    }
    if (opts.key) record(opts.key, status);
    const shown = showAnswer(ans, p);
    const sol = document.createElement("section");
    sol.className = "solution in";
    sol.innerHTML = `<h3>Solution${shown ? `<span class="ans">The answer is ${shown}</span>` : ""}</h3>
      <div class="sol-body">${rich(problem.solution(p))}</div>
      ${problem.visual ? '<div class="visual"></div>' : ""}
      ${problem.takeaway ? `<div class="takeaway"><b>Takeaway.</b> ${tex(val(problem.takeaway, p))}</div>` : ""}`;
    $(".solution-host").appendChild(sol);
    if (problem.visual) safe(() => problem.visual(sol.querySelector(".visual"), p));
    nextFollowup();
    if (opts.onDone) opts.onDone(status);
  }

  // The follow-up chain: each card offers the next one when it is finished.
  function nextFollowup() {
    const chain = opts.chain || { list: problem.followups || [], index: -1 };
    const list = isFu ? chain.list : (problem.followups || []);
    const idx = isFu ? chain.index + 1 : 0;
    if (!list || idx >= list.length) return;
    const fu = list[idx];
    const cta = document.createElement("div");
    cta.className = "fu-cta";
    cta.innerHTML = `<span class="teaser">${tex(val(fu.teaser || fu.title, p))}</span>`;
    const b = button(cta, `Follow-up${list.length > 1 ? ` ${idx + 1}/${list.length}` : ""} →`, "primary", () => {
      cta.remove();
      const wrap = document.createElement("div");
      wrap.className = "fu-wrap";
      fuHost.appendChild(wrap);
      mountProblem(wrap, {
        topic, problem: fu, parent: p, seed: (r() * 2 ** 32) >>> 0,
        key: opts.baseKey ? `${opts.baseKey}/f${idx + 1}` : null,
        baseKey: opts.baseKey,
        chain: { list, index: idx },
        fuHost,
      });
      wrap.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    b.classList.add("small");
    $(".solution-host").appendChild(cta);
  }

  if (input && !opts.noFocus && !isFu) setTimeout(() => input.focus({ preventScroll: true }), 50);
  return { card, params: p };
}

function button(parent, label, kind, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `btn ${kind}`;
  b.innerHTML = label;
  b.addEventListener("click", onClick);
  parent.appendChild(b);
  return b;
}

function safe(fn) {
  try {
    fn();
  } catch (e) {
    console.error(e);
  }
}
