// Pure rules for what a client accepts from the room. No DOM, no network, so
// node --test can check them (test/protocol.test.mjs).
//
// Trust model: the host's browser runs the game and every other client renders
// the state it broadcasts. Anyone in the room can send a "state" message, so a
// client binds to one host (the peer named in the invite link, or else the
// first host it hears from) and then ignores every other sender. Whatever it
// accepts is coerced to plain types first, because parts of it are written
// into the page.

export const MAX_PLAYERS = 5;
export const ANSWER_GRACE_MS = 1500;

// A finite number, or the default.
export const num = (v, d = 0) => {
  if (v === null || v === undefined || v === "" || typeof v === "boolean") return d;
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};
const str = (v, max = 400) => (v === null || v === undefined ? "" : String(v)).slice(0, max);
const bool = (v) => v === true;
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);

// Should a client take this state message from this sender?
// bound: the host this client already trusts ("" until bound).
export function acceptState(msg, senderId, bound, localRevision) {
  if (!isObj(msg) || !msg.hostId || msg.hostId !== senderId) return false;
  if (bound && senderId !== bound) return false;
  return num(msg.revision) > localRevision;
}

function cleanAnswer(a) {
  if (!isObj(a)) return null;
  const out = {
    display: str(a.display, 120), mode: str(a.mode, 16),
    points: num(a.points), base: num(a.base), bonus: num(a.bonus), speed: num(a.speed),
    confidence: bool(a.confidence), correct: bool(a.correct), locked: bool(a.locked),
  };
  if (isObj(a.input)) {
    out.input = {};
    for (const k of ["value", "lo", "hi"]) if (a.input[k] !== undefined) out.input[k] = num(a.input[k], NaN);
    if (a.input.choice !== undefined) out.input.choice = str(a.input.choice, 16);
  }
  return out;
}
function cleanAnswers(map) {
  const out = {};
  if (!isObj(map)) return out;
  for (const [id, a] of Object.entries(map)) {
    if (id === "__proto__") continue;
    const clean = cleanAnswer(a);
    if (clean) out[str(id, 80)] = clean;
  }
  return out;
}
function cleanPublicQuestion(q) {
  if (!isObj(q)) return null;
  return { c: str(q.c, 80), f: str(q.f, 80), q: str(q.q, 600), l: str(q.l, 300), u: str(q.u, 40), reasoning: bool(q.reasoning) };
}
const cleanPerson = (p) => ({ id: str(p && p.id, 80), name: str(p && p.name, 18) });

// Coerce a received state to the shapes the renderer expects. Returns a new
// object, or null when the message is not a usable state at all.
export function sanitizeState(s, categories = null) {
  if (!isObj(s) || !Array.isArray(s.players) || s.players.length > MAX_PLAYERS) return null;
  const allowed = categories ? new Set(categories) : null;
  const players = s.players.filter(isObj).map((p) => ({
    ...cleanPerson(p),
    vote: (Array.isArray(p.vote) ? p.vote : []).map((c) => str(c, 40)).filter((c) => !allowed || allowed.has(c)).slice(0, 3),
    ready: bool(p.ready), score: num(p.score), confidenceUsed: bool(p.confidenceUsed),
  }));
  const out = {
    hostId: str(s.hostId, 80), revision: num(s.revision), sentAt: num(s.sentAt, NaN),
    status: ["lobby", "game", "finished"].includes(s.status) ? s.status : "lobby",
    phase: str(s.phase, 16), code: str(s.code, 6),
    players, mode: str(s.mode, 16), pace: str(s.pace, 16),
    selectionRevision: num(s.selectionRevision),
    categories: (Array.isArray(s.categories) ? s.categories : []).map((c) => str(c, 80)).slice(0, 20),
    round: Math.max(0, Math.floor(num(s.round))),
    matchType: s.matchType === "coop" ? "coop" : "competitive",
    teamTarget: num(s.teamTarget, 400) > 0 ? num(s.teamTarget, 400) : 400,
    teamScore: num(s.teamScore),
    matchPlayers: (Array.isArray(s.matchPlayers) ? s.matchPlayers : []).filter(isObj).slice(0, MAX_PLAYERS).map(cleanPerson),
    answers: cleanAnswers(s.answers),
    history: (Array.isArray(s.history) ? s.history : []).filter(isObj).slice(0, 20).map((h) => ({
      id: str(h.id, 40), pairId: h.pairId == null ? null : str(h.pairId, 40),
      mode: str(h.mode, 16), question: str(h.question, 600), category: str(h.category, 80),
      answer: num(h.answer), pairAnswer: h.pairAnswer == null ? null : num(h.pairAnswer),
      scores: cleanAnswers(h.scores), teamPoints: num(h.teamPoints),
      unit: str(h.unit, 40), label: str(h.label, 300), source: str(h.source, 600), note: str(h.note, 2000),
      pairLabel: str(h.pairLabel, 300), pairUnit: str(h.pairUnit, 40),
      pairSource: str(h.pairSource, 600), pairNote: str(h.pairNote, 2000),
    })),
    customTopic: null, question: null, reveal: null,
  };
  if (isObj(s.customTopic)) {
    const t = s.customTopic;
    out.customTopic = { topic: str(t.topic, 80), status: ["loading", "ready", "error"].includes(t.status) ? t.status : "error",
      origin: str(t.origin, 16), count: num(t.count), message: str(t.message, 300) };
  }
  if (isObj(s.question)) {
    const q = s.question, main = cleanPublicQuestion(q.q);
    if (main) {
      out.question = {
        round: num(q.round), mode: str(q.mode, 16), q: main, pair: cleanPublicQuestion(q.pair),
        line: q.line == null ? null : num(q.line), startedAt: num(q.startedAt), duration: Math.max(0, num(q.duration)),
        deadline: q.deadline == null ? null : num(q.deadline), speedBonus: bool(q.speedBonus),
        players: (Array.isArray(q.players) ? q.players : []).filter(isObj).slice(0, MAX_PLAYERS).map(cleanPerson),
      };
    }
  }
  if (isObj(s.reveal)) {
    const r = s.reveal;
    out.reveal = {
      answer: num(r.answer), pairAnswer: r.pairAnswer == null ? null : num(r.pairAnswer), line: r.line == null ? null : num(r.line),
      source: str(r.source, 600), note: str(r.note, 2000), pairSource: str(r.pairSource, 600), pairNote: str(r.pairNote, 2000),
    };
  }
  if (out.status === "game" && (!out.question || (out.phase === "reveal" && !out.reveal))) return null;
  return out;
}
// The question's deadline on this client's own clock. Both deadline and
// sentAt come from the host's clock, so a skewed client clock cancels out and
// only the one-way network delay remains.
export function localDeadline(deadline, sentAt, now) {
  if (deadline == null || !Number.isFinite(deadline)) return null;
  if (!Number.isFinite(sentAt)) return deadline;
  return now + (deadline - sentAt);
}
