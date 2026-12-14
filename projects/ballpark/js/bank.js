// The question bank: loading, picking, and pairing.
//
// Picking is two-level so no topic swamps the rest: choose a category
// (weighted by the square root of its size), then a family within it (same),
// then a question -- well-known items (low fame rank r) are likelier.
// Years and ages come up less often (their answers are boxed into a narrow
// range, so they make weaker estimation questions), and Mental Math more.
// Seen questions are remembered per browser so repeats only come once a
// topic is exhausted.

import { toBase, localize } from "./format.js?v=ae8e746f2df6";
import { error, kind, NOW } from "./scale.js?v=ae8e746f2df6";

export const CATEGORIES = [
  { id: "Mental Math", icon: "calc" },
  { id: "Geography", icon: "globe" },
  { id: "Countries", icon: "flag" },
  { id: "History", icon: "scroll" },
  { id: "People", icon: "person" },
  { id: "Pop Culture", icon: "film" },
  { id: "Science", icon: "flask" },
  { id: "Space", icon: "planet" },
  { id: "Animals", icon: "paw" },
  { id: "Human Body", icon: "heart" },
  { id: "Landmarks", icon: "tower" },
  { id: "Sports", icon: "ball" },
  { id: "Money", icon: "coin" },
  { id: "Food", icon: "fork" },
  { id: "Everyday", icon: "home" },
  { id: "Wildcard", icon: "sparkles" },
];

const store = {
  get(k, d) { try { const v = localStorage.getItem("ballpark." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("ballpark." + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
};
export { store };

const SEEN_LIMIT = 6000;

const CATEGORY_WEIGHT = { "Mental Math": 2.2, "Wildcard": 1.8 };
// "Boxed" questions have answers everyone knows lie in a narrow band
// (years, ages, life expectancy, film running times).
const BOXED_UNITS = new Set(["year", "years old"]);
const BOXED_FAMILIES = new Set(["wb-life", "runtime", "deathage"]);
const BOXED_WEIGHT = 0.25;
const boxed = (q) => BOXED_UNITS.has(q.u) || BOXED_FAMILIES.has(q.f);
const famWeight = (l) => Math.sqrt(l.length) * (boxed(l[0]) ? BOXED_WEIGHT : 1);

function weightedPick(arr, w, rng) {
  let total = 0;
  for (const x of arr) total += w(x);
  let r = rng() * total;
  for (const x of arr) {
    r -= w(x);
    if (r <= 0) return x;
  }
  return arr[arr.length - 1];
}

export class Bank {
  constructor(data) {
    const F = data.fields;
    this.items = data.items.map((row) => {
      const o = {};
      F.forEach((f, i) => { o[f] = row[i]; });
      return o;
    });
    this.byId = new Map(this.items.map((q) => [q.id, q]));
    this.seen = new Set(store.get("seen", []));
    this.recentFams = [];
  }

  get size() { return this.items.length; }

  count(cats) {
    return this.items.filter((q) => cats.has(q.c)).length;
  }

  // Another Bank (Online keeps one per custom topic) or another tab may have
  // added ids since this one loaded, so merge with what is stored rather
  // than overwriting it.
  markSeen(q) {
    if (!q || q.ai || q.id == null) return;
    this.seen.add(q.id);
    const stored = new Set(store.get("seen", []));
    for (const id of this.seen) stored.add(id);
    // Keep the stored list bounded.
    let arr = [...stored];
    if (arr.length > SEEN_LIMIT) arr = arr.slice(-SEEN_LIMIT);
    store.set("seen", arr);
    this.seen = new Set(arr);
  }

  // Pick one question matching `accept`, from enabled categories.
  pick(cats, rng = Math.random, accept = () => true, avoid = new Set()) {
    let pool = this.items.filter((q) => cats.has(q.c) && !avoid.has(q.id) && accept(q));
    if (!pool.length) return null;
    let fresh = pool.filter((q) => !this.seen.has(q.id));
    if (!fresh.length) {
      // Everything here has been seen: forget these and start over.
      const stored = new Set(store.get("seen", []));
      for (const id of this.seen) stored.add(id);
      pool.forEach((q) => stored.delete(q.id));
      this.seen = stored;
      store.set("seen", [...stored]);
      fresh = pool;
    }
    const byCat = new Map();
    for (const q of fresh) {
      if (!byCat.has(q.c)) byCat.set(q.c, new Map());
      const fams = byCat.get(q.c);
      if (!fams.has(q.f)) fams.set(q.f, []);
      fams.get(q.f).push(q);
    }
    // A category's weight is the square root of its size, with year and age
    // questions counted at a quarter: History, mostly dates, comes up less.
    const cat = weightedPick([...byCat.keys()], (c) => {
      let n = 0;
      byCat.get(c).forEach((l) => { n += l.length * (boxed(l[0]) ? BOXED_WEIGHT : 1); });
      return Math.sqrt(n) * (CATEGORY_WEIGHT[c] || 1);
    }, rng);
    const fams = [...byCat.get(cat).entries()];
    const recent = new Set(this.recentFams);
    const fam = weightedPick(fams, ([f, l]) => famWeight(l) * (recent.has(f) && fams.length > 1 ? 0.15 : 1), rng);
    const q = weightedPick(fam[1], (x) => 1 - 0.8 * (x.r || 0), rng);
    this.recentFams.push(q.f);
    if (this.recentFams.length > 3) this.recentFams.shift();
    return q;
  }

  // A partner for "which is bigger?": comparable units, not so close that
  // rounding in the data could flip it, and not so far apart that it is
  // obvious.  `maxGap` is the widest allowed difference in orders of
  // magnitude (0.48 is 3x); the game narrows it as a streak grows.
  partner(a, cats, rng = Math.random, avoid = new Set(), maxGap = 0.48) {
    const ka = compareKey(a);
    const va = toBase(a.a, a.u);
    const good = (b) => {
      if (b.id === a.id || avoid.has(b.id) || !cats.has(b.c)) return false;
      if (compareKey(b) !== ka || related(a, b)) return false;
      if (kind(a.u) === "year") {
        return Math.abs(a.a - b.a) >= 3 && error(a.a, b.a, "year") <= maxGap;
      }
      const vb = toBase(b.a, b.u);
      if (va <= 0 || vb <= 0) return false;
      const e = Math.abs(Math.log10(va / vb));
      return e >= 0.06 && e <= maxGap;
    };
    const same = this.items.filter((b) => b.f === a.f && good(b));
    const other = this.items.filter((b) => b.f !== a.f && good(b));
    let pool = same.length && (rng() < 0.7 || !other.length) ? same : other;
    if (!pool.length) return null;
    const fresh = pool.filter((b) => !this.seen.has(b.id));
    if (fresh.length) pool = fresh;
    return weightedPick(pool, (x) => 1 - 0.8 * (x.r || 0), rng);
  }
}

// Questions compare only when they share a unit: both in years, both in km,
// both counting people.  Days against years, or people against consoles,
// is not a fair "which is bigger?".
export function compareKey(q) {
  return q.u;
}

// Two facts about the same thing ("bones in the body" vs "bones in the hand",
// "deaths on the Titanic" vs "people aboard the Titanic") usually answer
// themselves, so they are never paired.  Words that only say what kind of
// quantity it is (population, height ...) do not count as a shared subject.
const GENERIC_WORDS = new Set(("the of in a an to from per and on at by for with as is its one all each every " +
  "how many much what which who when where population height length area width weight distance number share " +
  "age time year years days hours minutes speed capacity people total average world worldwide largest longest " +
  "tallest highest biggest first came out was born opened founded began launched released became took place " +
  "about gdp person living cities towns using internet aged under over life expectancy running").split(" "));

function words(label) {
  return new Set(localize(label).toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]/g, " ").split(/\s+/)
    .filter((w) => w.length > 2 && !GENERIC_WORDS.has(w)).map((w) => w.replace(/s$/, "")));
}

function related(a, b) {
  const wa = words(a.l);
  for (const w of words(b.l)) if (wa.has(w)) return true;
  return false;
}

// ------------------------------------------------------------ AI questions

// A small queue of freshly generated questions from the optional worker
// (worker/ in this repo).  They are checked for shape before use.
export class AiSource {
  constructor(endpoint) {
    this.endpoint = endpoint;
    this.queue = [];
    this.pending = null;
    this.failed = 0;
  }

  get ready() { return this.queue.length > 0; }

  async refill(cats) {
    if (this.pending || this.failed > 2) return this.pending;
    const topics = [...cats];
    this.pending = fetch(this.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topics, count: 6, avoid: this.queue.map((q) => q.q) }),
    }).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((js) => {
        const good = (js.questions || []).map(validateAi).filter(Boolean);
        this.queue.push(...good);
        this.failed = 0;
      })
      .catch(() => { this.failed++; })
      .finally(() => { this.pending = null; });
    return this.pending;
  }

  take(accept = () => true) {
    const i = this.queue.findIndex(accept);
    return i < 0 ? null : this.queue.splice(i, 1)[0];
  }
}

function validateAi(x) {
  if (!x || typeof x.question !== "string" || typeof x.answer !== "number" || !isFinite(x.answer)) return null;
  const unit = typeof x.unit === "string" ? x.unit : "";
  const k = kind(unit);
  if (k === "log" && x.answer <= 0) return null;
  if ((k === "log" || k === "pct") && x.answer < 4) return null; // tiny answers make poor questions
  if (k === "pct" && (x.answer <= 0 || x.answer >= 100)) return null;
  if (k === "year" && (x.answer < -3000 || x.answer > NOW)) return null;
  const cat = CATEGORIES.some((c) => c.id === x.category) ? x.category : "Everyday";
  return {
    id: "ai-" + Math.random().toString(36).slice(2, 10),
    c: cat, f: "ai", q: x.question.slice(0, 200), l: String(x.label || x.question).slice(0, 90),
    a: x.answer, u: unit, s: String(x.source || "AI-generated").slice(0, 80),
    n: String(x.note || "").slice(0, 200), h: "", r: 0, ai: true,
  };
}
