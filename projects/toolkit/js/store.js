// localStorage with a prefix, and quiet failure when storage is blocked.

const PREFIX = "toolkit.";

export const store = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem(PREFIX + key);
      return v == null ? fallback : JSON.parse(v);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* private mode or full: progress just isn't kept */
    }
  },
};

// Progress per problem: "solved" (no hints, and multiple choice right on the first pick) > "hinted" > "revealed".
const RANK = { revealed: 1, hinted: 2, solved: 3 };

export function progress() {
  return store.get("progress", {});
}
export function record(key, status) {
  const p = progress();
  if (!p[key] || RANK[status] > RANK[p[key]]) {
    p[key] = status;
    store.set("progress", p);
  }
}
export function statusOf(key) {
  return progress()[key] || null;
}
