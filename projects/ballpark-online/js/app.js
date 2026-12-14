import { Bank, CATEGORIES, store } from "/projects/ballpark/js/bank.js?v=ae8e746f2df6";
import { settings, formatValue, unitLabel, parseInput, fromDisplay, localize, describeError } from "/projects/ballpark/js/format.js?v=ae8e746f2df6";
import { guessScore, rangeScore, threshold, kind } from "/projects/ballpark/js/scale.js?v=ae8e746f2df6";
import { sfx, unlock, isMuted, setMuted } from "/projects/ballpark/js/sound.js?v=ae8e746f2df6";
import { CUSTOM_TOPIC_ENDPOINT } from "./config.js?v=ae8e746f2df6";
import { findSavedTopic, researchTopic } from "./topics.js?v=ae8e746f2df6";
import { acceptState, sanitizeState, localDeadline, ANSWER_GRACE_MS } from "./protocol.js?v=ae8e746f2df6";

const $ = (s, root = document) => root.querySelector(s);
const screen = $("#screen");
const ROUND_COUNT = 5;
const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MODES = {
  mix: { name: "Party Mix", desc: "A different way to estimate each question." },
  guess: { name: "Closest Guess", desc: "Everyone estimates the same surprising fact." },
  range: { name: "Range", desc: "Cover the answer with the tightest range you dare." },
  hilo: { name: "Higher or Lower", desc: "Call whether the answer beats the mystery line." },
  compare: { name: "Which Is Bigger?", desc: "Pick which of two facts has the larger value." },
};
const MIX_ORDER = ["guess", "hilo", "range", "compare", "guess"];
const PACES = {
  relaxed: { name: "Relaxed", seconds: 60, speed: false, desc: "60 seconds · accuracy points" },
  thoughtful: { name: "Thinking time", seconds: 90, speed: false, desc: "90 seconds · accuracy points" },
  fast: { name: "Quick fire", seconds: 35, speed: true, desc: "35 seconds · up to 10 speed points" },
  untimed: { name: "No timer", seconds: 0, speed: false, desc: "Reveal together or when the host is ready" },
};
const TEAM_GOALS = { 300: "Warm-up", 400: "Team challenge", 500: "Expert" };
const ICONS = {
  trophy: '<path d="M8 3h8v6a4 4 0 0 1-8 0V3Z"/><path d="M8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4M12 13v6m-4 2h8"/>',
  team: '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m1-16a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 4v2"/>',
  token: '<circle cx="12" cy="12" r="9"/><path d="m12 6 1.8 3.6 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4L6.2 10l4-.6L12 6Z"/>',
};
function icon(name, className) { return '<svg class="' + className + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[name] + '</svg>'; }

let bank = null, trystero = null, room = null, isHost = false;
let selfId = "", roomCode = "", myName = "", hostId = "";
let state = null, secret = null, draftVote = new Set(), draftReady = false, draftTouched = false;
let stateAction = null, intentAction = null;
let localRevision = 0, toastTimer = 0, questionTimer = 0;
let topicDraft = "", topicRequest = null, topicPack = null, topicBank = null;
let confidenceArmed = false, confidenceRound = -1, topicPanelOpen = false;
let sentRound = -1, sentTime = 0;
settings.imperial = store.get("imperial", /^en-US$/i.test(navigator.language || ""));

function esc(v) {
  return String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
function cleanName(value) {
  return String(value || "").normalize("NFKC").replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/\s+/g, " ").trim().slice(0, 18).trim();
}
function nameKey(value) { return cleanName(value).toLowerCase(); }
function sourceMarkup(source) {
  const text = String(source || "Ballpark fact bank");
  const match = text.match(/https:\/\/[^\s)]+/);
  if (!match) return esc(text);
  const label = text.slice(0, match.index).replace(/[\s—:]+$/, "") || "View source";
  return '<a href="' + esc(match[0]) + '" target="_blank" rel="noopener noreferrer">' + esc(label) + '</a>';
}
function showToast(text) {
  const el = $("#toast");
  el.textContent = text;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
}
function player(id) { return state && state.players.find(p => p.id === id); }
function me() { return player(selfId); }
function modeLabel(id) { return (MODES[id] || MODES.guess).name; }
function isCoop() { return !!state && state.matchType === "coop"; }
function paceDescription(id) {
  const pace = PACES[id] || PACES.relaxed;
  return isCoop() && pace.seconds ? pace.seconds + " seconds · team accuracy points" : pace.desc;
}
function unitHint(code) { return unitLabel(code) ? " (" + unitLabel(code) + ")" : ""; }
function comparisonContext(q) {
  return q.reasoning ? '<span class="pick-context">' + esc(localize(q.q)) + '</span>' : "";
}
function activeTopic() { return state.customTopic && state.customTopic.status === "ready"; }
function lobbyReady(p) { return p.ready && (activeTopic() || p.vote.length > 0); }
function answerStatus() {
  return answeredCount() + " of " + state.players.length + " answered" + (isCoop() ? " · talk it through, then lock in" : state.question.speedBonus ? " · a good early answer earns a small bonus" : " · take time to reason it out");
}
// localDeadline is the host's deadline moved onto this client's clock.
function questionDeadline(q) { return q.localDeadline ?? q.deadline; }
function questionTimeLeft(q) {
  return q.duration ? Math.max(0, Math.ceil((questionDeadline(q) - Date.now()) / 1000)) : null;
}
function resetLobbyReadiness() {
  state.selectionRevision = (state.selectionRevision || 0) + 1;
  state.players.forEach(p => { p.ready = false; });
  draftReady = false; draftTouched = false;
}
async function prepareTopic(live) {
  if (!isHost || !state || state.status !== "lobby" || topicRequest) return;
  const topic = topicDraft.normalize("NFKC").replace(/\s+/g, " ").trim();
  if (topic.length < 3 || topic.length > 80) { showToast("Use a topic between 3 and 80 characters."); return; }
  if (live && !CUSTOM_TOPIC_ENDPOINT) { showToast("Live research is not connected yet. Try saved questions."); return; }
  const lobby = state, controller = new AbortController();
  topicRequest = controller; topicPack = null; topicBank = null;
  resetLobbyReadiness();
  state.customTopic = { topic, status: "loading", origin: live ? "research" : "saved" };
  broadcast();
  try {
    const result = live ? await researchTopic(CUSTOM_TOPIC_ENDPOINT, topic, { signal: controller.signal }) : findSavedTopic(bank, topic);
    if (controller.signal.aborted || state !== lobby || state.status !== "lobby") return;
    if (result.status === "ready") {
      topicPack = result.questions;
      const fields = Object.keys(topicPack[0]);
      topicBank = new Bank({ fields, items: topicPack.map(q => fields.map(f => q[f])) });
      state.customTopic = { topic: result.topic, status: "ready", count: topicPack.length, origin: live ? "research" : "saved" };
    } else {
      state.customTopic = { topic, status: "error", message: result.message || "There aren't enough good questions for this topic. Try a broader one." };
    }
  } catch (error) {
    if (controller.signal.aborted || state !== lobby) return;
    state.customTopic = { topic, status: "error", message: error.message || "Research couldn't finish. Try again or choose another topic." };
  } finally {
    if (topicRequest === controller) {
      topicRequest = null;
      if (state === lobby) broadcast();
    }
  }
}
function clearTopic() {
  if (!isHost || !state || state.status !== "lobby") return;
  if (topicRequest) topicRequest.abort();
  topicRequest = null; topicPack = null; topicBank = null;
  state.customTopic = null; resetLobbyReadiness(); broadcast();
}

function paintTopbar() {
  const sound = $("#sound-btn"), units = $("#units-btn");
  sound.innerHTML = isMuted()
    ? '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/></svg>';
  sound.setAttribute("aria-label", isMuted() ? "Turn sound on" : "Turn sound off");
  units.innerHTML = '<span class="seg' + (settings.imperial ? "" : " on") + '">Metric</span><span class="seg' + (settings.imperial ? " on" : "") + '">Imperial</span>';
  units.setAttribute("aria-label", settings.imperial ? "Units: imperial. Switch to metric" : "Units: metric. Switch to imperial");
}
$("#sound-btn").addEventListener("click", () => {
  unlock(); setMuted(!isMuted()); paintTopbar(); sfx.toggle(!isMuted());
});
$("#units-btn").addEventListener("click", () => {
  settings.imperial = !settings.imperial;
  store.set("imperial", settings.imperial);
  paintTopbar(); render();
});
$("#home-btn").addEventListener("click", () => leaveRoom(true));
paintTopbar();

function renderHome(message, retryCode = "") {
  state = null;
  screen.innerHTML =
    '<div class="online-shell">' +
      '<section class="online-hero"><p class="eyebrow-online">A tiny party game with huge numbers</p>' +
        '<h1 class="online-title">Bring your best guess.</h1>' +
        '<p class="online-subtitle">A friendly estimation game for 2–5 players. Pick your topics together, then compete for the podium or team up to beat a shared target.</p>' +
        '<div class="pill-list"><span class="pill"><strong>' + (bank ? bank.size.toLocaleString() : "Thousands of") + '</strong> questions</span><span class="pill">4 ways to play</span><span class="pill">Phones and computers</span></div>' +
      '</section>' +
      '<div class="home-grid" style="margin-top:18px">' +
        '<section class="panel"><h2>Start a room</h2><p>One person hosts. Share the room code with your friends.</p>' +
          '<label class="entry-label" for="player-name">Your name</label><input class="text-entry" id="player-name" maxlength="18" autocomplete="nickname" value="' + esc(store.get("online-name", "")) + '" placeholder="What should we call you?">' +
          '<button class="online-btn full" data-action="create" style="margin-top:12px">Create a room</button>' +
          '<p class="inline-note">Free to play in a browser. No accounts or installs.</p></section>' +
        '<section class="panel"><h2>Join friends</h2><p>Enter the six-character code from your host.</p>' +
          '<form id="join-form"><label class="entry-label" for="room-code">Room code</label><input class="text-entry" id="room-code" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="ABC123" value="' + esc(retryCode || new URLSearchParams(location.search).get("room") || "") + '">' +
          '<button class="online-btn secondary full" type="submit" style="margin-top:12px">Join room</button></form>' +
          '<p class="inline-note">Everyone joins from their own phone or computer.</p></section>' +
      '</div>' + (message ? '<section class="panel error-card" style="margin-top:16px"><p class="error-message">' + esc(message) + '</p></section>' : "") +
      '<p class="inline-note" style="text-align:center;margin:18px 0">Familiar facts and surprising estimates. Pick your categories and play together.</p>' +
    '</div>';
}

function roomId(code) { return "ballpark-online-v3-" + code.toLowerCase(); }
async function connect(code, host) {
  const inputName = $("#player-name");
  myName = cleanName(inputName ? inputName.value : store.get("online-name", ""));
  if (!myName) { showToast("Add your name first."); return; }
  store.set("online-name", myName);
  roomCode = code.toUpperCase();
  isHost = host;
  localRevision = 0;
  screen.innerHTML = '<div class="loading"><div class="spinner"></div>Connecting to room ' + esc(roomCode) + '...</div>';
  try {
    if (!bank) {
      const response = await fetch(new URL("/projects/ballpark/data/bank.json?v=ae8e746f2df6", import.meta.url));
      if (!response.ok) throw new Error("Question bank did not load");
      bank = new Bank(await response.json());
    }
    if (!trystero) trystero = await import("https://esm.run/trystero@0.25.4");
    selfId = trystero.selfId;
    // An invite link names its host (?h=), so a joiner trusts only that peer.
    const invite = new URLSearchParams(location.search);
    const invitedHost = invite.get("room") && invite.get("room").toUpperCase() === roomCode ? (invite.get("h") || "") : "";
    hostId = host ? selfId : invitedHost;
    // The password is a fixed app-wide value, not a credential: it only keeps
    // this app's rooms apart from other Trystero apps. The room code is the secret.
    room = trystero.joinRoom(
      { appId: "com.ballpark.online", password: "ballpark-friends-v1" },
      roomId(roomCode),
      { onJoinError: () => showToast("A direct connection failed. Try again or use a different network.") }
    );
    stateAction = room.makeAction("state");
    intentAction = room.makeAction("intent");
    stateAction.onMessage = (msg, meta) => {
      if (!msg || meta.peerId === selfId) return;
      if (isHost) return;
      if (msg.kind === "reject") {
        if (msg.hostId !== meta.peerId || (hostId && hostId !== meta.peerId)) return;
        const retryCode = roomCode;
        leaveRoom(true);
        renderHome(msg.text || "This room is not accepting players.", retryCode);
        const name = $("#player-name");
        if (name) { name.focus(); name.select(); }
        return;
      }
      // Bind to one host and ignore state from anyone else in the room.
      if (!acceptState(msg, meta.peerId, hostId, localRevision)) return;
      const clean = sanitizeState(msg, CATEGORIES.map(c => c.id));
      if (!clean) return;
      hostId = clean.hostId;
      localRevision = clean.revision;
      const oldStatus = state && state.status;
      if (clean.question) clean.question.localDeadline = localDeadline(clean.question.deadline, clean.sentAt, Date.now());
      if (sentRound === clean.round && state && state.phase === "question") {
        if (clean.answers[selfId]) { showToast("Answer locked in!"); sentRound = -1; }
        else if (clean.phase !== "question") { showToast("Your answer arrived after the reveal."); sentRound = -1; }
      }
      const oldPhase = state && state.phase;
      state = clean;
      // The host marks questions as seen in its own browser; joiners do it
      // at the reveal, for questions from the shared bank.
      if (state.phase === "reveal" && oldPhase === "question" && state.history.length) {
        const h = state.history.at(-1);
        for (const id of [h.id, h.pairId]) if (id && bank && bank.byId.has(id)) bank.markSeen({ id });
      }
      if (state.status === "lobby" && oldStatus === "finished") {
        draftReady = false; draftTouched = false; draftVote = new Set();
        confidenceArmed = false; confidenceRound = -1;
      }
      if (state.status === "lobby" && !draftTouched && me()) {
        draftVote = new Set(me().vote || []);
        draftReady = !!me().ready;
      }
      render();
    };
    intentAction.onMessage = (msg, meta) => {
      if (isHost) hostIntent(meta.peerId, msg);
    };
    room.onPeerJoin = peerId => {
      if (isHost) {
        if (state && state.status === "lobby") broadcast();
      } else if (intentAction) {
        intentAction.send({ type: "hello", name: myName }, { target: peerId });
      }
    };
    room.onPeerLeave = peerId => {
      if (isHost && state) {
        state.players = state.players.filter(p => p.id !== peerId);
        if (state.phase === "question" && state.players.every(p => state.answers[p.id])) revealQuestion();
        else broadcast();
      } else if (peerId === hostId) {
        leaveRoom(true);
        renderHome("The host left the room. Create a new room to keep playing.");
      } else render();
    };
    if (host) {
      state = {
        hostId: selfId, revision: 0, status: "lobby", code: roomCode,
        players: [{ id: selfId, name: myName, vote: [], ready: false, score: 0, confidenceUsed: false }],
        mode: "mix", pace: "relaxed", customTopic: null, selectionRevision: 0, categories: [], round: 0, phase: "lobby", question: null,
        matchType: "competitive", teamTarget: 400, teamScore: 0, matchPlayers: [], answers: {}, history: [],
      };
      draftVote = new Set(); draftReady = false; draftTouched = false;
      render(); broadcast();
    } else {
      renderWaiting();
      const peers = Object.keys(room.getPeers());
      peers.forEach(peerId => intentAction.send({ type: "hello", name: myName }, { target: peerId }));
    }
    const url = new URL(location.href);
    url.searchParams.set("room", roomCode);
    if (host || !invitedHost) url.searchParams.delete("h");
    if (host) url.searchParams.set("h", selfId);
    history.replaceState({}, "", url);
  } catch (error) {
    room = null;
    renderHome("Could not connect. Check your internet connection and try again.");
  }
}
function renderWaiting() {
  screen.innerHTML = '<div class="online-shell"><section class="panel waiting-card"><div class="waiting-ball">⚾</div><h2>Looking for the host...</h2><p>Room <b>' + esc(roomCode) + '</b> · Waiting for the lobby to arrive.</p><button class="online-btn secondary" data-action="leave">Cancel</button></section></div>';
}
function broadcast() {
  if (!isHost || !state || !stateAction) return;
  state.revision = ++localRevision;
  const shared = JSON.parse(JSON.stringify(state));
  shared.sentAt = Date.now(); // lets each client move the deadline onto its own clock
  if (state.phase === "question") {
    shared.answers = Object.fromEntries(Object.keys(state.answers).map(id => [id, { locked: true }]));
  }
  stateAction.send(shared);
  render();
}
function sendIntent(message) {
  if (isHost) hostIntent(selfId, message);
  else if (intentAction && hostId) intentAction.send(message, { target: hostId });
}
function hostIntent(peerId, message) {
  if (!message || !state) return;
  if (message.type === "hello") {
    const reject = text => stateAction && stateAction.send({ kind: "reject", hostId: selfId, text }, { target: peerId });
    if (state.status !== "lobby") {
      reject("This game has already started.");
      return;
    }
    const name = cleanName(message.name);
    if (!name) { reject("Please enter a name to join the lobby."); return; }
    if (state.players.some(p => p.id !== peerId && nameKey(p.name) === nameKey(name))) {
      reject('The name “' + name + '” is already taken in this lobby. Choose a different name and join again.');
      return;
    }
    if (!player(peerId)) {
      if (state.players.length >= 5) {
        reject("That room already has five players.");
        return;
      }
      state.players.push({ id: peerId, name, vote: [], ready: false, score: 0, confidenceUsed: false });
    } else {
      player(peerId).name = name;
    }
    broadcast(); return;
  }
  if (!state.players.some(p => p.id === peerId)) return;
  if (message.type === "vote" && state.status === "lobby") {
    if (message.selectionRevision !== state.selectionRevision || (state.customTopic && state.customTopic.status === "loading")) return;
    const p = player(peerId);
    p.vote = CATEGORIES.map(c => c.id).filter(id => Array.isArray(message.vote) && message.vote.includes(id)).slice(0, 3);
    p.ready = !!message.ready && (activeTopic() || p.vote.length > 0); broadcast(); return;
  }
  if (message.type === "mode" && state.status === "lobby" && peerId === state.hostId && MODES[message.mode]) {
    state.mode = message.mode; broadcast(); return;
  }
  if (message.type === "pace" && state.status === "lobby" && peerId === state.hostId && PACES[message.pace]) {
    state.pace = message.pace; broadcast(); return;
  }
  if (message.type === "match-type" && state.status === "lobby" && peerId === state.hostId && ["competitive", "coop"].includes(message.matchType)) {
    state.matchType = message.matchType; broadcast(); return;
  }
  if (message.type === "team-goal" && state.status === "lobby" && peerId === state.hostId && Object.hasOwn(TEAM_GOALS, message.target)) {
    state.teamTarget = Number(message.target); broadcast(); return;
  }
  if (message.type === "start" && state.status === "lobby" && peerId === state.hostId) {
    const ready = state.players.length >= 2 && state.players.every(lobbyReady) && !(state.customTopic && state.customTopic.status === "loading");
    if (!ready) { showToast("Everyone needs to confirm their categories or custom topic first."); return; }
    const votes = {};
    state.players.forEach(p => p.vote.forEach(c => votes[c] = (votes[c] || 0) + 1));
    state.categories = activeTopic() ? [state.customTopic.topic] : Object.keys(votes).sort((a, b) => votes[b] - votes[a]);
    state.players.forEach(p => { p.score = 0; p.confidenceUsed = false; });
    state.teamScore = 0; state.matchPlayers = state.players.map(p => ({ id: p.id, name: p.name }));
    confidenceArmed = false; confidenceRound = -1;
    state.history = []; state.round = 0; state.status = "game"; state.phase = "question";
    launchQuestion(); return;
  }
  if (message.type === "answer" && state.status === "game" && state.phase === "question") {
    // A little grace for answers sent just before the deadline that arrive after it.
    if (state.question.duration && Date.now() >= state.question.deadline + ANSWER_GRACE_MS) { revealQuestion(); return; }
    if (message.round !== state.round) return;
    const p = player(peerId);
    if (!p || state.answers[peerId]) return;
    const a = message.answer || {};
    let base = 0, correct = false, display = "", input = null;
    if (secret.mode === "guess") {
      const v = Number(a.value);
      if (!Number.isFinite(v)) return;
      base = guessScore(v, secret.q.a, secret.q.u); correct = base >= 99; display = formatValue(v, secret.q.u); input = { value: v };
    } else if (secret.mode === "range") {
      const lo = Number(a.lo), hi = Number(a.hi);
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi < lo) return;
      base = rangeScore(lo, hi, secret.q.a, secret.q.u); correct = base > 0; display = formatValue(lo, secret.q.u) + " – " + formatValue(hi, secret.q.u); input = { lo, hi };
    } else if (secret.mode === "hilo") {
      if (a.choice !== "higher" && a.choice !== "lower") return;
      correct = (secret.q.a > secret.line) === (a.choice === "higher");
      base = correct ? 100 : 0; display = a.choice === "higher" ? "Higher" : "Lower"; input = { choice: a.choice };
    } else {
      if (a.choice !== "left" && a.choice !== "right") return;
      const leftWins = secret.q.u === "year" ? secret.q.a <= secret.pair.a : secret.q.a >= secret.pair.a;
      correct = leftWins === (a.choice === "left");
      base = correct ? 100 : 0; display = a.choice === "left" ? "Left" : "Right"; input = { choice: a.choice };
    }
    const elapsed = Math.max(0, (Date.now() - state.question.startedAt) / 1000);
    const speed = state.question.speedBonus && base > 0 ? Math.max(0, Math.round(10 * (1 - elapsed / state.question.duration))) : 0;
    const confidence = message.confidence === true && !p.confidenceUsed;
    const bonus = confidence ? base : 0;
    if (confidence) p.confidenceUsed = true;
    const points = base + bonus + speed;
    state.answers[peerId] = { display, points, base, bonus, confidence, speed, correct, input, mode: secret.mode };
    if (state.players.every(x => state.answers[x.id])) revealQuestion();
    else broadcast();
  }
  if (message.type === "reveal" && state.status === "game" && state.phase === "question" && peerId === state.hostId && message.round === state.round && !state.question.duration) {
    revealQuestion(); return;
  }
  if (message.type === "next" && state.status === "game" && state.phase === "reveal" && peerId === state.hostId && message.round === state.round) {
    if (state.round + 1 >= ROUND_COUNT) {
      state.status = "finished"; state.phase = "finished"; broadcast();
    } else {
      state.round += 1; launchQuestion();
    }
    return;
  }
  if (message.type === "rematch" && state.status === "finished" && peerId === state.hostId) {
    state.status = "lobby"; state.phase = "lobby"; state.round = 0;
    state.categories = []; state.question = null; state.answers = {}; state.history = [];
    state.customTopic = null; topicPack = null; topicBank = null;
    state.selectionRevision += 1;
    state.teamScore = 0; state.matchPlayers = [];
    state.players.forEach(p => { p.score = 0; p.ready = false; p.vote = []; p.confidenceUsed = false; });
    confidenceArmed = false; confidenceRound = -1;
    draftReady = false; draftVote = new Set(); draftTouched = false; broadcast();
  }
}
function publicQuestion(q) {
  // No bank id: it would let anyone look the answer up in bank.json.
  return { c: q.c, f: q.f, q: q.q, l: q.l, u: q.u, reasoning: !!q.ai || !!(q.n && q.n.startsWith("Calculation:")) };
}
function launchQuestion() {
  clearTimeout(questionTimer);
  const cats = new Set(state.categories);
  const avoid = new Set(state.history.flatMap(x => [x.id, x.pairId].filter(Boolean)));
  const source = activeTopic() ? topicBank : bank;
  const q = source.pick(cats, Math.random, () => true, avoid);
  if (!q) { state.status = "finished"; state.phase = "finished"; broadcast(); return; }
  source.markSeen(q);
  let gameMode = state.mode === "mix" ? MIX_ORDER[state.round] : state.mode, pair = null, line = null;
  if (gameMode === "compare") {
    // A comparison consumes an extra prompt. Reserve one for every later round.
    const available = source.items.filter(item => cats.has(item.c) && !avoid.has(item.id)).length;
    pair = available > ROUND_COUNT - state.round ? source.partner(q, cats, Math.random, avoid) : null;
    if (!pair) gameMode = "guess";
    else source.markSeen(pair);
  }
  if (gameMode === "hilo") {
    // Round the line in metric, not in whatever units the host's toggle shows:
    // most of the bank is metric, and every player sees the same line.
    const imperial = settings.imperial;
    settings.imperial = false;
    try { line = threshold(q.a, q.u); } finally { settings.imperial = imperial; }
  }
  secret = { q, pair, line, mode: gameMode };
  const pace = PACES[state.pace] || PACES.relaxed, startedAt = Date.now();
  state.question = {
    round: state.round, mode: gameMode, q: publicQuestion(q),
    pair: pair ? publicQuestion(pair) : null, line: line,
    startedAt, duration: pace.seconds, deadline: pace.seconds ? startedAt + pace.seconds * 1000 : null, speedBonus: pace.speed && !isCoop(),
    players: state.players.map(p => ({ id: p.id, name: p.name })),
  };
  state.phase = "question"; state.answers = {};
  broadcast();
  if (pace.seconds) questionTimer = setTimeout(revealQuestion, pace.seconds * 1000 + ANSWER_GRACE_MS);
}
function revealQuestion() {
  if (!isHost || !state || state.phase !== "question" || !secret) return;
  clearTimeout(questionTimer);
  state.players.forEach(p => { p.score += state.answers[p.id] ? state.answers[p.id].points : 0; });
  const participants = state.question.players;
  const teamPoints = isCoop() ? Math.round(participants.reduce((sum, p) => sum + (state.answers[p.id]?.points || 0), 0) / participants.length) : 0;
  state.teamScore += teamPoints;
  state.phase = "reveal";
  state.reveal = {
    answer: secret.q.a, pairAnswer: secret.pair ? secret.pair.a : null,
    line: secret.line, source: secret.q.s || "", note: secret.q.n || "",
    pairSource: secret.pair ? secret.pair.s : "", pairNote: secret.pair ? secret.pair.n : "",
  };
  state.history.push({
    id: secret.q.id, pairId: secret.pair ? secret.pair.id : null, mode: secret.mode, question: secret.q.q, category: secret.q.c,
    answer: secret.q.a, pairAnswer: secret.pair ? secret.pair.a : null,
    scores: JSON.parse(JSON.stringify(state.answers)),
    teamPoints,
    unit: secret.q.u, label: secret.q.l, source: secret.q.s, note: secret.q.n,
    pairLabel: secret.pair ? secret.pair.l : "", pairUnit: secret.pair ? secret.pair.u : "",
    pairSource: secret.pair ? secret.pair.s : "", pairNote: secret.pair ? secret.pair.n : "",
  });
  broadcast();
}

function render() {
  if (!state) return renderHome();
  if (state.status === "lobby") return renderLobby();
  if (state.status === "finished") return renderFinished();
  if (state.phase === "reveal") return renderReveal();
  return renderQuestion();
}
function playerRows() {
  return state.players.slice().sort((a, b) => b.score - a.score).map(p =>
    '<div class="player-row"><span class="player-dot"></span><span class="player-name">' + esc(p.name) + (p.id === state.hostId ? ' <span class="player-meta">HOST</span>' : "") + '</span>' +
    '<span class="player-meta">' + esc(p.score) + ' pts</span></div>'
  ).join("");
}
function shareRoom() {
  const url = new URL(location.href); url.searchParams.set("room", roomCode);
  if (state && state.hostId) url.searchParams.set("h", state.hostId);
  if (navigator.share) navigator.share({ title: "Join my Ballpark room", text: "Let's play Ballpark Online. Room code: " + roomCode, url: url.href }).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(url.href).then(() => showToast("Invite link copied.")).catch(() => showToast("Room code: " + roomCode));
  else showToast("Room code: " + roomCode);
}
function topicPanel(host) {
  const topic = state.customTopic;
  const busy = topic && topic.status === "loading";
  const status = !topic ? "Pick a theme your friends know. Saved topics search the existing bank for free." : busy
    ? (topic.origin === "research" ? "Researching " : "Finding saved questions for ") + topic.topic + "… Everyone can wait in the lobby."
    : topic.status === "ready" ? topic.count + " questions ready about “" + topic.topic + "”. Everyone needs to confirm this topic before the host starts."
    : topic.message;
  return '<section class="topic-panel"><h3>Custom topic</h3><p class="inline-note" role="status">' + esc(status) + '</p>' +
    (host ? '<form id="topic-form"><label class="entry-label" for="custom-topic">Play a custom topic instead of category picks</label><input class="text-entry" id="custom-topic" maxlength="80" minlength="3" value="' + esc(topicDraft) + '" placeholder="e.g. space, dinosaurs, football"' + (busy ? ' disabled' : '') + '><div class="action-row"><button class="online-btn soft" type="submit"' + (busy ? ' disabled' : '') + '>Find saved questions</button><button class="online-btn secondary" type="button" data-action="research-topic"' + (busy || !CUSTOM_TOPIC_ENDPOINT ? ' disabled' : '') + '>Research a new topic</button></div></form>' +
      (!CUSTOM_TOPIC_ENDPOINT ? '<p class="inline-note">Live research is not connected yet. Saved topics work now.</p>' : '<p class="inline-note">New research can take a minute or two. We need at least five sourced estimation questions; weak topics will ask you to choose another.</p>') +
      (topic ? '<button class="online-btn secondary" data-action="clear-topic" style="margin-top:10px">' + (busy ? 'Cancel' : 'Use category picks') + '</button>' : '') : '') + '</section>';
}
function renderLobby() {
  const focused = document.activeElement;
  const focusId = screen.contains(focused) ? focused.id : "";
  const selection = focusId === "custom-topic" ? [focused.selectionStart, focused.selectionEnd] : null;
  const host = selfId === state.hostId;
  const votes = {};
  state.players.forEach(p => p.vote.forEach(c => votes[c] = (votes[c] || 0) + 1));
  const picks = draftVote;
  const categories = CATEGORIES.map(c =>
    '<button class="category-vote' + (picks.has(c.id) ? " picked" : "") + '" data-action="pick-category" data-category="' + esc(c.id) + '" aria-pressed="' + picks.has(c.id) + '"' + (draftReady ? " disabled" : "") + '>' +
      esc(c.id) + '<span class="vote-count">' + (votes[c.id] || 0) + ' friend' + ((votes[c.id] || 0) === 1 ? "" : "s") + '</span></button>'
  ).join("");
  const custom = activeTopic(), loadingTopic = state.customTopic && state.customTopic.status === "loading";
  const readyCount = state.players.filter(lobbyReady).length;
  const everyoneReady = state.players.length >= 2 && readyCount === state.players.length && !loadingTopic;
  const pool = Object.keys(votes).sort((a, b) => votes[b] - votes[a]);
  const modes = Object.keys(MODES).map(id =>
    '<button id="mode-' + id + '" class="mode-choice' + (state.mode === id ? " active" : "") + '" aria-pressed="' + (state.mode === id) + '" data-action="mode" data-mode="' + id + '"' + (!host ? " disabled" : "") + '><b>' + esc(MODES[id].name) + '</b><span>' + esc(MODES[id].desc) + '</span></button>'
  ).join("");
  const paces = Object.keys(PACES).map(id => '<button id="pace-' + id + '" class="mode-choice' + (state.pace === id ? ' active' : '') + '" aria-pressed="' + (state.pace === id) + '" data-action="pace" data-pace="' + id + '"><b>' + esc(PACES[id].name) + '</b><span>' + esc(paceDescription(id)) + '</span></button>').join('');
  const matchTypes = '<div class="match-picker" role="group" aria-label="Match style">' + [["competitive", "Competitive", "Best guesses take the podium.", "trophy"], ["coop", "Cooperative", "One team. One shared target.", "team"]].map(([id, name, desc, glyph]) => '<button id="match-' + id + '" class="match-choice' + (state.matchType === id ? ' selected' : '') + '" aria-pressed="' + (state.matchType === id) + '" data-action="match-type" data-match-type="' + id + '">' + icon(glyph, "match-icon") + '<span><b>' + name + '</b><small>' + desc + '</small></span></button>').join('') + '</div>';
  const goals = '<div class="coop-goals" role="group" aria-label="Team target">' + Object.keys(TEAM_GOALS).map(target => '<button id="goal-' + target + '" class="goal-choice' + (state.teamTarget === Number(target) ? ' selected' : '') + '" aria-pressed="' + (state.teamTarget === Number(target)) + '" data-action="team-goal" data-target="' + target + '"><b>' + target + ' pts</b><small>' + TEAM_GOALS[target] + '</small></button>').join('') + '</div>';
  screen.innerHTML =
    '<div class="online-shell">' +
      '<div class="room-topline"><div><p class="eyebrow-online">The lobby</p><div class="room-status">' + readyCount + ' of ' + state.players.length + ' players ready · ' + state.players.length + '/5 spots</div></div>' +
        '<button class="room-code" data-action="share" title="Share invite link">' + esc(roomCode) + ' <small>share</small></button></div>' +
      '<div class="lobby-grid"><section class="lobby-main panel"><div class="section-label"><h2>' + (custom ? esc(state.customTopic.topic) : "Choose your categories") + '</h2><small>' + (custom ? "A custom topic showdown" : "Pick up to 3 · then lock them in") + '</small></div>' +
        (custom ? '<p>Everyone plays the same custom topic. Confirm when you’re ready.</p>' : '<div class="category-grid">' + categories + '</div>') +
        '<button class="online-btn soft" data-action="lock-vote"' + (draftReady || (!custom && !picks.size) || loadingTopic ? " disabled" : "") + '>' + (draftReady ? "Ready!" : custom ? "Ready for this topic" : "Lock in my picks") + '</button>' +
        (draftReady ? ' <button class="online-btn secondary" data-action="edit-vote">' + (custom ? "Not ready yet" : "Change my picks") + '</button>' : '') +
        (!custom ? '<p class="inline-note">Your group’s votes decide the fact pool. A category picked by even one friend makes the cut.</p><div class="vote-summary">' + (pool.length ? pool.map(c => '<span class="vote-chip">' + esc(c) + ' · ' + votes[c] + '</span>').join("") : '<span class="inline-note">Your group has not picked any categories yet.</span>') + '</div>' : '') +
        '<details class="extra-topics" id="custom-topic-options"' + (topicPanelOpen || state.customTopic ? ' open' : '') + '><summary>Play a custom topic <small>Optional</small></summary>' + topicPanel(host) + '</details>' +
        (host ? '<section class="settings-block"><div class="settings-heading"><h3>Play against or with your friends</h3></div>' + matchTypes +
          (isCoop() ? '<div class="settings-heading"><h3>Choose your team target</h3></div>' + goals + '<p class="rules-note">Talk it through, then each player submits. The round’s average adds to your team score. Confidence boosts count; speed points are off.</p>' : '<p class="rules-note">Every player gets one confidence token to double an answer’s accuracy points.</p>') + '</section>' +
          '<section class="settings-block"><div class="settings-heading"><h3>Ways to play</h3></div><div class="mode-picker">' + modes + '</div></section>' +
          '<section class="settings-block"><div class="settings-heading"><h3>Thinking time</h3></div><div class="mode-picker">' + paces + '</div></section>' +
          '<button class="online-btn full" data-action="start"' + (!everyoneReady ? " disabled" : "") + '>' + (isCoop() ? 'Start the team challenge' : 'Start 5-question showdown') + '</button>' +
          '<p class="inline-note">' + (everyoneReady ? "Everyone’s in. Let’s play!" : "At least two players must be ready. Everyone in the room needs to confirm.") + '</p><p class="inline-note">If no fair comparison is available, that question uses Closest Guess.</p>'
          : '<section class="waiting-card"><div class="waiting-ball">⚾</div><b>' + (isCoop() ? 'One team · ' + esc(state.teamTarget) + '-point target' : 'Competitive showdown') + '</b><p>' + esc(modeLabel(state.mode)) + ' · ' + esc(paceDescription(state.pace)) + '</p><p>' + (isCoop() ? 'Discuss each question together. Everyone’s score helps the team.' : 'One confidence token each. Save it for a guess you believe in.') + '</p></section>') +
      '</section><aside class="lobby-side panel"><h2>Players</h2><div class="player-list">' +
        state.players.map(p => '<div class="player-row"><span class="player-dot"></span><span class="player-name">' + esc(p.name) + (p.id === state.hostId ? ' <span class="player-meta">HOST</span>' : "") + '</span><span class="player-meta">' + (p.ready ? "Ready" : "Picking") + '</span></div>').join("") +
      '</div><button class="online-btn secondary full" data-action="share" style="margin-top:16px">Invite friends</button>' +
      '<p class="inline-note">A room supports up to five players. Each person locks in an answer; everyone reveals together.</p></aside></div></div>';
  if (focusId) {
    const restored = document.getElementById(focusId);
    if (restored && !restored.disabled) {
      restored.focus({ preventScroll: true });
      if (selection) restored.setSelectionRange(...selection);
    }
  }
}
function answeredCount() { return Object.keys(state.answers || {}).length; }
function confidenceControl(answered) {
  const spent = !!me()?.confidenceUsed, played = answered && confidenceArmed;
  const armed = played || (!spent && confidenceArmed);
  const title = played ? "Confidence token played" : spent ? "Confidence token used" : armed ? "Confidence token armed" : "Feeling confident?";
  const detail = played ? "Your accuracy points will be doubled." : spent ? "You get a fresh token next match." : armed ? "Double accuracy when you lock in. Tap to save it." : answered ? "Saved for a later question." : "Use your one token to double this answer’s accuracy points.";
  return '<button type="button" id="confidence-toggle" class="confidence-card' + (armed ? ' armed' : '') + (spent && !played ? ' spent' : '') + (answered ? ' locked' : '') + '" data-action="confidence" aria-pressed="' + armed + '" aria-describedby="confidence-hint"' + (spent || answered ? ' disabled' : '') + '><span class="confidence-coin">' + icon("token", "") + '</span><span class="confidence-copy"><b>' + title + '</b><small>' + detail + '</small></span><span class="confidence-state">' + (armed ? '×2' : spent ? 'Used' : '1 left') + '</span></button><p class="confidence-hint" id="confidence-hint">' + (armed && !answered ? 'Your token is spent only when this answer locks in. A miss can still earn zero.' : 'Once per match · accuracy only · no extra speed points') + '</p>';
}
function teamProgress(compact = false) {
  // Numbers only: these are written into the page unescaped below.
  const score = Number(state.teamScore) || 0, target = Number(state.teamTarget) || 400, won = score >= target;
  const percent = Math.min(100, score / target * 100);
  const left = ROUND_COUNT - state.history.length;
  const caption = won ? (left ? "Target reached! Keep going and see how high you can score." : (score - target) + " points beyond your target · all five questions complete") : left ? (target - score) + ' points to go · ' + left + ' question' + (left === 1 ? '' : 's') + ' left' : (target - score) + " points short of the target. Ready for another try?";
  return '<section class="team-progress' + (compact ? ' compact' : '') + (won ? ' won' : '') + '" aria-label="Team progress"><div class="team-progress-head"><span>' + (won ? 'Goal achieved' : 'Our team target') + '</span><strong>' + score + '<small>/ ' + target + '</small></strong></div><div class="team-meter" role="progressbar" aria-label="Team score" aria-valuemin="0" aria-valuemax="' + target + '" aria-valuenow="' + Math.min(target, score) + '" aria-valuetext="' + score + ' of ' + target + ' team points"><span style="width:' + percent + '%"></span></div><p class="team-progress-caption">' + caption + '</p><div class="team-round-dots" aria-label="Points per question">' + Array.from({ length: ROUND_COUNT }, (_, i) => '<span' + (state.history[i] ? ' class="' + (state.history[i].teamPoints >= target / ROUND_COUNT ? 'achieved' : 'missed') + '"' : '') + '>Q' + (i + 1) + (state.history[i] ? ' · +' + esc(state.history[i].teamPoints) : '') + '</span>').join('') + '</div></section>';
}
function liveScores() {
  if (!isCoop()) return scoreRows(false);
  return '<div class="team-contributions">' + state.players.map(p => '<div class="score-row"><span class="score-name">' + esc(p.name) + '<small class="result-detail">' + (state.answers[p.id] ? 'Locked in' : 'Thinking…') + '</small></span><span class="score-total">' + esc(p.score) + ' pts</span></div>').join('') + '</div>';
}
function resultFeedback(answer) {
  if (!answer) return "No answer";
  const unit = state.question.q.u, actual = state.reveal.answer;
  if (answer.mode === "guess") return describeError(Number(answer.input.value), actual, unit);
  if (answer.mode === "range") return answer.base > 0 ? "Your range caught it" : "The answer was outside your range";
  return answer.correct ? "Correct pick" : "Missed this one";
}
function roundWinners() {
  const results = state.players.filter(p => state.answers[p.id]);
  if (!results.length) return "No answers this round";
  const best = Math.max(...results.map(p => state.answers[p.id].points));
  if (!best) return "No points this round. A fresh chance is next.";
  const names = results.filter(p => state.answers[p.id].points === best).map(p => p.name);
  return names.join(" & ") + (names.length > 1 ? " share this round · " : " wins this round · ") + best + " pts"; // escaped by the caller
}
function scoreRows(reveal) {
  const roster = isCoop() && reveal ? state.question.players : state.players.slice().sort((a, b) => b.score - a.score);
  return roster.map(p => {
    const answer = state.answers[p.id];
    let guess = answer ? "Locked in" : "Thinking...";
    if (reveal) {
      guess = answer ? answer.display : "No answer";
      if (answer && answer.input && answer.mode === "guess") guess = formatValue(Number(answer.input.value), state.question.q.u);
      if (answer && answer.input && answer.mode === "range") guess = formatValue(Number(answer.input.lo), state.question.q.u) + " – " + formatValue(Number(answer.input.hi), state.question.q.u);
    }
    return '<div class="score-row"><span class="score-name">' + esc(p.name) + (reveal && answer?.confidence ? '<span class="token-badge">×2 confidence</span>' : '') + '</span>' +
      '<span class="result-guess">' + esc(guess) + (reveal ? '<small class="result-detail">' + esc(resultFeedback(answer)) + '</small>' : '') + (reveal && answer ? '<small class="result-detail">' + esc(answer.base) + ' accuracy' + (answer.confidence ? ' + ' + esc(answer.bonus) + ' confidence' : '') + (answer.speed ? ' + ' + esc(answer.speed) + ' speed' : '') + '</small>' : '') + '</span>' +
      '<span class="score-total">' + esc(reveal ? (answer ? "+" + answer.points : "—") : p.score + " pts") + '</span></div>';
  }).join("");
}
function answerField(id, label) {
  return '<label class="entry-label" for="' + id + '">' + label + '</label><input class="number-entry" id="' + id + '" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. 2.5 million" required>' + previewLine(id);
}
// Echoes what a typed answer will be read as ("= 330 m"), as Solo does.
function previewLine(id) { return '<div class="preview" id="' + id + '-preview" aria-live="polite"></div>'; }
function updatePreview(input) {
  const out = document.getElementById(input.id + "-preview");
  if (!out || !state || !state.question) return;
  const unit = state.question.q.u, text = input.value.trim();
  if (!text) { out.textContent = ""; return; }
  const v = parseDisplay(text, unit);
  if (!Number.isFinite(v) || (kind(unit) === "log" && v <= 0)) { out.textContent = "Can't read that number"; return; }
  out.textContent = /[a-z:]/i.test(text) ? "= " + formatValue(v, unit) : "";
}
function renderQuestion() {
  const q = state.question;
  if (!q) return renderWaiting();
  const answered = !!state.answers[selfId];
  if (confidenceRound !== state.round) { confidenceRound = state.round; confidenceArmed = false; }
  const viewKey = state.round + ":" + q.q.q + ":" + settings.imperial;
  // Peer answers update the status without replacing anyone's in-progress input.
  if (screen.dataset.question === viewKey && screen.dataset.answered === String(answered) && $("#timer-value")) {
    $("#answered-status").textContent = answerStatus();
    $("#live-scores").innerHTML = liveScores();
    return;
  }
  screen.dataset.question = viewKey;
  screen.dataset.answered = String(answered);
  const timeLeft = questionTimeLeft(q);
  let controls = "";
  if (!answered) {
    if (q.mode === "guess") {
      controls = '<form id="answer-form" data-mode="guess" class="entry-block">' + answerField("guess-value", "Your best guess" + unitHint(q.q.u)) +
        '<button class="online-btn full" style="margin-top:12px">Lock in my guess</button></form>';
    } else if (q.mode === "range") {
      controls = '<form id="answer-form" data-mode="range" class="entry-block"><span class="entry-label">Set your range' + unitHint(q.q.u) + '</span><div class="range-inputs">' +
        '<div><label class="entry-label" for="range-low">Low</label><input class="number-entry" id="range-low" type="text" inputmode="decimal" autocomplete="off" placeholder="Low" required>' + previewLine("range-low") + '</div>' +
        '<span class="range-dash">to</span><div><label class="entry-label" for="range-high">High</label><input class="number-entry" id="range-high" type="text" inputmode="decimal" autocomplete="off" placeholder="High" required>' + previewLine("range-high") + '</div></div>' +
        '<button class="online-btn full" style="margin-top:12px">Lock in my range</button></form>';
    } else if (q.mode === "hilo") {
      controls = '<p class="line-value">' + esc(formatValue(q.line, q.q.u)) + '</p><div class="choice-grid">' +
        '<button class="choice-big" data-action="answer-choice" data-choice="lower">Lower</button><button class="choice-big" data-action="answer-choice" data-choice="higher">Higher</button></div>';
    } else {
      controls = '<p class="question-hint">' + (q.q.u === "year" ? "Which happened earlier?" : "Which fact has the bigger number?") + '</p><div class="question-partner">' +
        '<button class="pick-card" data-action="answer-choice" data-choice="left"><b>' + esc(localize(q.q.l)) + '</b>' + comparisonContext(q.q) + '<small>' + esc(q.q.c) + '</small></button><span class="vs-mark">OR</span>' +
        '<button class="pick-card" data-action="answer-choice" data-choice="right"><b>' + esc(localize(q.pair.l)) + '</b>' + comparisonContext(q.pair) + '<small>' + esc(q.pair.c) + '</small></button></div>';
    }
  } else {
    controls = '<section class="waiting-card"><div class="waiting-ball">🔒</div><b>Your answer is locked in.</b><p>Reveal when everyone has made a call.</p></section>';
  }
  const prompt = q.mode === "compare" ? (q.q.u === "year" ? "Which Happened Earlier?" : "Which Is Bigger?") : esc(localize(q.q.q));
  screen.innerHTML =
    '<div class="online-shell"><div class="room-topline"><div class="qprogress">Question ' + esc(state.round + 1) + ' of ' + ROUND_COUNT + ' · ' + esc(modeLabel(q.mode)) + (isCoop() ? '<span class="match-kicker">Co-op</span>' : '') + '</div>' +
      '<div class="timer-pill' + (timeLeft !== null && timeLeft <= 8 ? " low" : "") + '" id="timer-pill">⏱ <span id="timer-value">' + (timeLeft === null ? "No timer" : timeLeft + "s") + '</span></div></div>' +
      '<div class="lobby-grid"><section class="question-card"><span class="question-category">' + esc(q.q.c) + '</span><h1 class="question-title">' + prompt + '</h1>' +
        (q.mode === "hilo" ? '<p class="question-hint">Is the answer higher or lower than this number?</p>' : "") +
        (isCoop() ? '<p class="question-hint">Think out loud together. Each guess helps the team.</p>' : '') +
        '<div id="confidence-control">' + confidenceControl(answered) + '</div>' + controls + '<div class="answer-status"><span id="answered-status">' + esc(answerStatus()) + '</span></div>' +
        (!q.duration && selfId === state.hostId ? '<button class="online-btn secondary" data-action="reveal" style="margin-top:12px">Reveal answers</button><p class="inline-note">Unanswered guesses score zero. Otherwise reveal happens when everyone locks in.</p>' : '') + '</section>' +
        '<aside class="scoreboard-card">' + (isCoop() ? teamProgress(true) + '<h3>Team contributions</h3><p class="inline-note">Round averages, including confidence boosts, earn team points.</p>' : '<h3>Live scoreboard</h3>') + '<div id="live-scores">' + liveScores() + '</div></aside></div></div>';
}
function renderReveal() {
  const q = state.question, r = state.reveal;
  const last = state.round + 1 >= ROUND_COUNT;
  const advance = selfId === state.hostId
    ? '<button class="online-btn full" data-action="next" style="margin-top:18px">' + (last ? (isCoop() ? "See team result" : "See final scores") : "Next question") + '</button><p class="inline-note">Take your time. Everyone moves on when you click.</p>'
    : '<p class="inline-note" style="margin-top:18px">Waiting for ' + esc(player(state.hostId).name) + ' to ' + (last ? "show the final scores" : "start the next question") + '.</p>';
  screen.innerHTML =
    '<div class="online-shell"><div class="room-topline"><div class="qprogress">Question ' + esc(state.round + 1) + ' revealed · ' + esc(modeLabel(q.mode)) + '</div><div class="room-status">' + esc(state.round + 1) + ' / ' + ROUND_COUNT + '</div></div>' +
      '<div class="lobby-grid"><section class="question-card"><span class="question-category">' + esc(q.q.c) + '</span><h2 class="question-title">' + esc(localize(q.q.q)) + '</h2>' +
        '<div class="reveal-answer"><strong>' + esc(formatValue(r.answer, q.q.u)) + '</strong><span>' + esc(localize(q.q.l)) + '</span></div>' +
        (r.note ? '<p class="question-hint">' + esc(localize(r.note)) + '</p>' : "") +
        '<p class="inline-note">Source: ' + sourceMarkup(r.source) + '</p>' +
        (r.pairAnswer != null ? '<p class="question-hint">' + esc(localize(q.pair.l)) + ': ' + esc(formatValue(r.pairAnswer, q.pair.u)) + '</p>' +
          (r.pairNote ? '<p class="question-hint">' + esc(localize(r.pairNote)) + '</p>' : "") + '<p class="inline-note">Source: ' + sourceMarkup(r.pairSource) + '</p>' : "") + advance + '</section>' +
        '<aside class="scoreboard-card">' + (isCoop() ? teamProgress(true) + '<h3>Everyone’s estimates</h3><p class="round-winner">+' + esc(state.history.at(-1).teamPoints) + ' team points this round</p>' : '<h3>Round results</h3><p class="round-winner">' + esc(roundWinners()) + '</p>') + scoreRows(true) + '</aside></div></div>';
}
function renderPodium(ranked) {
  const places = [];
  ranked.forEach((p, i) => {
    const place = ranked.findIndex(other => other.score === p.score) + 1;
    if (place > 3) return;
    let group = places.find(g => g.place === place);
    if (!group) {
      group = { place, score: p.score, players: [] };
      places.push(group);
    }
    group.players.push(p);
  });
  const medals = ["🥇", "🥈", "🥉"];
  const colors = ["gold", "silver", "bronze"];
  const labels = ["1st", "2nd", "3rd"];
  return '<ol class="podium" aria-label="Winners podium">' + places.map(g =>
    '<li class="podium-place podium-' + colors[g.place - 1] + '">' +
      '<span class="podium-medal" aria-hidden="true">' + medals[g.place - 1] + '</span>' +
      '<div class="podium-players">' + g.players.map(p => '<span class="podium-name' + (p.id === selfId ? ' me' : '') + '">' + esc(p.name) + (p.id === selfId ? ' <small>(you)</small>' : '') + '</span>').join('') + '</div>' +
      '<span class="podium-score">' + esc(g.score) + ' pts</span>' +
      '<div class="podium-step"><strong>' + (g.players.length > 1 ? 'Tied ' : '') + labels[g.place - 1] + '</strong></div>' +
    '</li>'
  ).join('') + '</ol>';
}
function matchRecap() {
  return '<section class="match-recap"><h3>The facts you played</h3>' + state.history.map((h, i) => '<details><summary>Q' + (i + 1) + ' · ' + esc(localize(h.label || h.question)) + '</summary><p>' + esc(localize(h.question)) + '</p><strong>' + esc(formatValue(h.answer, h.unit)) + '</strong>' + (h.note ? '<p>' + esc(localize(h.note)) + '</p>' : '') + '<p class="inline-note">Source: ' + sourceMarkup(h.source) + '</p>' + (h.pairAnswer != null ? '<p>' + esc(localize(h.pairLabel)) + ': <strong>' + esc(formatValue(h.pairAnswer, h.pairUnit)) + '</strong></p>' + (h.pairNote ? '<p>' + esc(localize(h.pairNote)) + '</p>' : '') + '<p class="inline-note">Source: ' + sourceMarkup(h.pairSource) + '</p>' : '') + '</details>').join('') + '</section>';
}
function rematchActions() {
  return '<div class="action-row"><button class="online-btn" data-action="rematch"' + (selfId !== state.hostId ? ' disabled' : '') + '>Play again</button><button class="online-btn secondary" data-action="share">Share invite</button></div><p class="inline-note">' + (selfId !== state.hostId ? 'The host can start the rematch from this screen.' : 'Same friends, new facts. Everyone will pick categories again.') + '</p><button class="online-btn secondary" data-action="leave" style="margin-top:10px">Back to home</button>';
}
function renderCoopFinished() {
  const won = state.teamScore >= state.teamTarget;
  screen.innerHTML = '<div class="online-shell"><section class="final-card"><div class="team-finish-banner ' + (won ? 'achieved' : 'close') + '">' + icon(won ? 'trophy' : 'team', 'team-trophy') + '<p class="eyebrow-online">Five questions · one team</p><h2>' + (won ? 'Your team nailed it!' : 'One more try?') + '</h2><p>' + (won ? 'You cleared your ' + esc(state.teamTarget) + '-point target together. Every guess counted.' : 'You earned ' + esc(state.teamScore) + ' team points—' + esc(state.teamTarget - state.teamScore) + ' short of the target. Bring those new instincts into the rematch.') + '</p><div class="team-members">' + state.matchPlayers.map(p => '<span' + (p.id === selfId ? ' class="me"' : '') + '>' + esc(p.name) + '</span>').join('') + '</div></div>' + teamProgress() + '<section class="team-contributions"><h3>Everyone helped</h3><p class="inline-note">Individual points before the team average. Confidence tokens doubled accuracy points.</p>' + state.matchPlayers.map(p => '<div class="score-row"><span class="score-name">' + esc(p.name) + '</span><span class="score-total">' + state.history.reduce((sum, h) => sum + (Number(h.scores[p.id]?.points) || 0), 0) + ' pts</span></div>').join('') + '</section>' + matchRecap() + rematchActions() + '</section></div>';
}
function renderFinished() {
  if (isCoop()) return renderCoopFinished();
  const ranked = state.players.slice().sort((a, b) => b.score - a.score);
  const winner = ranked[0], tied = ranked.length > 1 && ranked[1].score === winner.score;
  const rows = ranked.map(p => '<div class="final-row' + (p.id === selfId ? " me" : "") + '"><b>' + (ranked.findIndex(other => other.score === p.score) + 1) + '. ' + esc(p.name) + '</b>' +
    state.history.map(h => '<span class="final-mark">' + esc(h.scores[p.id] ? h.scores[p.id].points : 0) + '</span>').join("") +
    '<strong class="final-total">' + esc(p.score) + ' pts</strong></div>').join("");
  screen.innerHTML =
    '<div class="online-shell"><section class="final-card"><div class="champion"><div class="champion-emoji">' + (tied ? "🤝" : "🏆") + '</div>' +
      '<p class="eyebrow-online">Five-question showdown · ' + esc(modeLabel(state.mode)) + '</p><h2>' + (tied ? "It’s a tie!" : esc(winner.name) + " takes the crown!") + '</h2>' +
      '<p>Topics your group chose: ' + esc(state.categories.join(", ")) + '</p></div>' +
      renderPodium(ranked) +
      '<div class="final-grid"><div class="final-row"><b>Player</b>' + state.history.map((_, i) => '<span class="final-mark">Q' + (i + 1) + '</span>').join("") + '<strong class="final-total">Total</strong></div>' + rows + '</div>' +
      matchRecap() +
      '<div class="action-row"><button class="online-btn" data-action="rematch"' + (selfId !== state.hostId ? " disabled" : "") + '>Play again</button><button class="online-btn secondary" data-action="share">Share invite</button></div>' +
      (selfId !== state.hostId ? '<p class="inline-note">The host can start the rematch from this screen.</p>' : '<p class="inline-note">Same friends, new facts. Everyone will pick categories again.</p>') +
      '<button class="online-btn secondary" data-action="leave" style="margin-top:10px">Back to home</button></section></div>';
}
function parseDisplay(text, unit) {
  const parsed = parseInput(text, unit);
  return unit === "year" ? parsed : fromDisplay(parsed, unit);
}
function submitAnswer(answer) {
  if (!state || state.phase !== "question" || state.answers[selfId]) return;
  if (state.question.duration && Date.now() >= questionDeadline(state.question)) { showToast("Time is up. Waiting for the reveal."); return; }
  if (sentRound === state.round && Date.now() - sentTime < 3000) return; // already on its way
  sendIntent({ type: "answer", answer, round: state.round, confidence: confidenceArmed });
  if (isHost) showToast("Answer locked in!");
  else { sentRound = state.round; sentTime = Date.now(); showToast("Sent…"); }
  render();
}
screen.addEventListener("submit", event => {
  if (!["join-form", "answer-form", "topic-form"].includes(event.target.id)) return;
  event.preventDefault();
  if (event.target.id === "topic-form") { topicDraft = $("#custom-topic").value; prepareTopic(false); return; }
  if (event.target.id === "join-form") {
    const code = ($("#room-code").value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const name = $("#player-name");
    if (!name || !name.value.trim()) { showToast("Add your name first."); return; }
    if (code.length !== 6) { showToast("Enter the six-letter room code."); return; }
    connect(code, false); return;
  }
  const mode = event.target.dataset.mode, unit = state.question.q.u;
  if (mode === "guess") {
    const value = parseDisplay($("#guess-value").value, unit);
    if (!Number.isFinite(value)) { showToast("Enter a number we can read."); return; }
    submitAnswer({ value });
  } else {
    const lo = parseDisplay($("#range-low").value, unit), hi = parseDisplay($("#range-high").value, unit);
    if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi < lo) { showToast("Enter a valid low and high value."); return; }
    submitAnswer({ lo, hi });
  }
});
screen.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  sfx.click();
  if (action === "create") {
    const name = $("#player-name");
    if (!name || !name.value.trim()) { showToast("Add your name first."); name && name.focus(); return; }
    let code = "";
    for (let i = 0; i < 6; i++) code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
    connect(code, true);
  } else if (action === "leave") leaveRoom(true);
  else if (action === "share") shareRoom();
  else if (action === "confidence") {
    if (!state || state.phase !== "question" || state.answers[selfId] || me()?.confidenceUsed) return;
    confidenceArmed = !confidenceArmed;
    $("#confidence-control").innerHTML = confidenceControl(false);
    $("#confidence-toggle").focus({ preventScroll: true });
  } else if (action === "match-type") {
    if (selfId === state.hostId) sendIntent({ type: "match-type", matchType: button.dataset.matchType });
  } else if (action === "team-goal") {
    if (selfId === state.hostId) sendIntent({ type: "team-goal", target: Number(button.dataset.target) });
  }
  else if (action === "pick-category") {
    const id = button.dataset.category;
    if (draftReady) return;
    if (draftVote.has(id)) draftVote.delete(id);
    else if (draftVote.size < 3) draftVote.add(id);
    else { showToast("Pick up to three categories."); return; }
    draftTouched = true;
    renderLobby();
  } else if (action === "lock-vote") {
    if (!activeTopic() && !draftVote.size) { showToast("Pick at least one category."); return; }
    draftReady = true; draftTouched = false;
    sendIntent({ type: "vote", vote: Array.from(draftVote), ready: true, selectionRevision: state.selectionRevision });
  } else if (action === "edit-vote") {
    draftReady = false; draftTouched = false;
    sendIntent({ type: "vote", vote: Array.from(draftVote), ready: false, selectionRevision: state.selectionRevision });
  } else if (action === "research-topic") {
    topicDraft = $("#custom-topic").value; prepareTopic(true);
  } else if (action === "clear-topic") clearTopic();
  else if (action === "pace") {
    if (selfId === state.hostId) sendIntent({ type: "pace", pace: button.dataset.pace });
  } else if (action === "mode") {
    if (selfId !== state.hostId) return;
    sendIntent({ type: "mode", mode: button.dataset.mode });
  } else if (action === "start") {
    if (selfId === state.hostId) sendIntent({ type: "start" });
  } else if (action === "next") {
    if (selfId === state.hostId) sendIntent({ type: "next", round: state.round });
  } else if (action === "reveal") {
    if (selfId === state.hostId) sendIntent({ type: "reveal", round: state.round });
  } else if (action === "answer-choice") {
    const mode = state.question.mode;
    submitAnswer({ choice: button.dataset.choice });
  } else if (action === "rematch") {
    if (selfId === state.hostId) sendIntent({ type: "rematch" });
  }
});
screen.addEventListener("input", event => {
  if (event.target.id === "custom-topic") topicDraft = event.target.value;
  if (["guess-value", "range-low", "range-high"].includes(event.target.id)) updatePreview(event.target);
});
screen.addEventListener("toggle", event => {
  if (event.target.id === "custom-topic-options") topicPanelOpen = event.target.open;
}, true);
function leaveRoom(goHome) {
  clearTimeout(questionTimer);
  if (topicRequest) topicRequest.abort();
  topicRequest = null; topicPack = null; topicBank = null; topicDraft = "";
  confidenceArmed = false; confidenceRound = -1; topicPanelOpen = false;
  if (room) { try { room.leave(); } catch (_) {} }
  room = null; stateAction = null; intentAction = null;
  state = null; secret = null; isHost = false; hostId = ""; sentRound = -1;
  draftReady = false; draftVote = new Set(); draftTouched = false; localRevision = 0;
  if (goHome) {
    const url = new URL(location.href); url.searchParams.delete("room"); url.searchParams.delete("h"); history.replaceState({}, "", url);
    renderHome();
  }
}
setInterval(() => {
  const value = $("#timer-value");
  if (!value || !state || !state.question) return;
  const left = questionTimeLeft(state.question);
  value.textContent = left === null ? "No timer" : left + "s";
  const pill = $("#timer-pill");
  if (pill) pill.classList.toggle("low", left !== null && left <= 8);
}, 500);

async function boot() {
  try {
  const response = await fetch(new URL("/projects/ballpark/data/bank.json?v=ae8e746f2df6", import.meta.url));
    bank = new Bank(await response.json());
    renderHome();
  } catch (_) {
    screen.innerHTML = '<div class="loading">The question bank could not load. Serve this folder over HTTP (for example, with <code>python -m http.server</code>).</div>';
  }
}
boot();
