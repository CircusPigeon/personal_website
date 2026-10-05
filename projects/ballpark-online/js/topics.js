// Topic packs come from the saved bank or a server that researches sources.
// The browser never receives an OpenAI API key.

const MIN_QUESTIONS = 5;
const RESEARCH_TIMEOUT = 120000;
const UNITS = new Set([
  "m", "km", "cm", "mm", "kg", "g", "t", "km2", "m2", "kmh", "kms",
  "L", "mL", "C", "USD", "pct", "s", "minutes", "hours", "days", "weeks", "months", "years",
  "people", "items", "objects", "steps", "frames", "songs", "episodes", "characters",
  "pages", "books", "players", "teams", "seats", "copies", "words", "bytes", "bits",
  "pixels", "blocks", "balls", "animals", "trees", "cells", "teaspoons", "charges",
  "times", "possibilities", "combinations", "points",
]);
const STOP_WORDS = new Set((
  "a an and are as at be by for from in is it of on or the to with about facts fact " +
  "questions question topic topics trivia knowledge popular interesting"
).split(" "));

function cleanTopic(value) {
  if (typeof value !== "string") return "";
  return value.normalize("NFKC").replace(/[\u0000-\u001F\u007F\u200B-\u200D\uFEFF]/g, " ")
    .replace(/\s+/g, " ").trim();
}
function normalizedText(value) {
  return String(value || "").normalize("NFKD").replace(/[\u0300-\u036F]/g, "")
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
}
function validTopic(topic) { return topic.length >= 3 && topic.length <= 80 && /[\p{L}\p{N}]/u.test(topic); }
function result(status, topic, message, questions = []) { return { status, topic, message, questions }; }
function topicProblem(topic) {
  return result("insufficient", topic, "Choose a specific topic between 3 and 80 characters.");
}
function usefulLocalQuestion(q) {
  if (!q || typeof q.q !== "string" || typeof q.l !== "string" || !Number.isFinite(q.a)) return false;
  if (q.u === "year" || q.u === "years old") return false;
  if (/^wb-|^(?:runtime|deathage)(?:-|$)/.test(String(q.f || ""))) return false;
  // Dates reward recall rather than an estimate players can reason toward.
  return !/\b(?:what year|which year|when was|when were|when did|date of|year of)\b/i.test(q.q);
}

export function findSavedTopic(bank, value, min = MIN_QUESTIONS) {
  const topic = cleanTopic(value);
  if (!validTopic(topic)) return topicProblem(topic);
  const phrase = normalizedText(topic);
  const terms = [...new Set(phrase.split(" ").filter(t => t.length > 1 && !STOP_WORDS.has(t)))];
  if (!terms.length) return result("insufficient", topic, "Choose a more specific subject, such as pizza, basketball, or movies.");
  const required = Number.isInteger(min) ? Math.max(MIN_QUESTIONS, min) : MIN_QUESTIONS;
  const prompts = new Set();
  const questions = [];
  for (const q of (bank && Array.isArray(bank.items) ? bank.items : [])) {
    if (!usefulLocalQuestion(q)) continue;
    const text = normalizedText(q.q + " " + q.l);
    const words = new Set(text.split(" "));
    const categoryMatch = normalizedText(q.c) === phrase;
    const phraseMatch = (" " + text + " ").includes(" " + phrase + " ");
    if (!categoryMatch && !phraseMatch && !terms.every(t => words.has(t))) continue;
    const key = normalizedText(q.q);
    if (prompts.has(key)) continue;
    prompts.add(key);
    questions.push({ ...q, c: topic });
  }
  if (questions.length < required) {
    return result("insufficient", topic,
      "The saved bank has " + questions.length + " suitable question" + (questions.length === 1 ? "" : "s") +
      " for this topic. At least " + required + " are needed. Try a broader topic or research it live.");
  }
  return result("ready", topic, questions.length + " saved questions are ready.", questions);
}

function boundedText(value, min, max) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text.length >= min && text.length <= max && !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text) ? text : null;
}
function publicSource(value) {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return null;
    if (!host.includes(".") || host.includes(":") || host.startsWith("[") || /^\d+(?:\.\d+){3}$/.test(host)) return null;
    if (/(?:^|\.)(?:localhost|local|internal|test|invalid|example)$/.test(host)) return null;
    return url.href;
  } catch (_) { return null; }
}
function questionId(text) {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") return "topic-" + crypto.randomUUID();
  if (globalThis.crypto && typeof globalThis.crypto.getRandomValues === "function") {
    return "topic-" + [...crypto.getRandomValues(new Uint32Array(4))].map(n => n.toString(16).padStart(8, "0")).join("");
  }
  // A deterministic hash also works in browsers without Web Crypto.
  let a = 2166136261, b = 5381;
  for (const char of text) {
    a = Math.imul(a ^ char.codePointAt(0), 16777619);
    b = Math.imul(b, 33) ^ char.codePointAt(0);
  }
  return "topic-" + (a >>> 0).toString(16).padStart(8, "0") + (b >>> 0).toString(16).padStart(8, "0");
}
function researchedQuestion(value, topic) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const question = boundedText(value.question, 30, 420);
  const label = boundedText(value.label, 3, 80);
  const note = boundedText(value.note, 25, 600);
  const sourceTitle = boundedText(value.sourceTitle, 3, 120);
  const sourceUrl = publicSource(value.sourceUrl);
  const answer = value.answer;
  if (!question || !label || !note || !sourceTitle || !sourceUrl || !UNITS.has(value.unit)) return null;
  if (typeof answer !== "number" || !Number.isFinite(answer) || answer <= 0 || answer > 1e15) return null;
  if (value.unit === "pct" && answer > 100) return null;
  if (/\b(?:what year|which year|when was|when were|when did|date of|year of)\b/i.test(question)) return null;
  return {
    id: questionId(topic + "\n" + question + "\n" + sourceUrl), c: topic, f: "custom-research", q: question, l: label,
    a: answer, u: value.unit, s: sourceTitle + " — " + sourceUrl, n: note, h: "", r: 0, ai: true,
  };
}

export async function researchTopic(endpoint, value, { signal } = {}) {
  const topic = cleanTopic(value);
  if (!validTopic(topic)) return topicProblem(topic);
  if (typeof endpoint !== "string" || !endpoint.trim()) {
    return result("error", topic, "Live research is not connected yet. Choose a saved topic for now.");
  }
  let url;
  try {
    url = new URL(endpoint.trim(), globalThis.location && location.href);
    if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password) throw new Error("Invalid endpoint");
  } catch (_) {
    return result("error", topic, "The live research address is invalid. Choose a saved topic for now.");
  }
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal && signal.aborted) throw new DOMException("Research cancelled", "AbortError");
  if (signal) signal.addEventListener("abort", cancel, { once: true });
  const timeout = setTimeout(cancel, RESEARCH_TIMEOUT);
  try {
    const response = await fetch(url.href, {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      credentials: "omit", body: JSON.stringify({ topic }), signal: controller.signal,
    });
    if (response.status === 422) {
      const declaredLength = Number(response.headers.get("Content-Length") || 0);
      if (declaredLength <= 8192) {
        const text = await response.text();
        if (text.length <= 8192) {
          try {
            const data = JSON.parse(text);
            const message = boundedText(data && data.message, 1, 600);
            if (data && typeof data === "object" && !Array.isArray(data) && data.status === "insufficient" &&
                cleanTopic(data.topic).toLowerCase() === topic.toLowerCase() && message) {
              return result("insufficient", topic, message);
            }
          } catch (_) { /* An invalid service response cannot approve a topic. */ }
        }
      }
      return result("error", topic, "The research service returned an unusable response. Try again or choose another topic.");
    }
    if (!response.ok) {
      const message = response.status === 429
        ? "Live research is busy or has reached its limit. Try again later or choose a saved topic."
        : "The research service could not complete this request. Try again or choose a saved topic.";
      return result("error", topic, message);
    }
    let data;
    try { data = await response.json(); }
    catch (error) {
      if (controller.signal.aborted) throw error;
      return result("error", topic, "The research service returned an unreadable pack. Try again or choose another topic.");
    }
    if (!data || typeof data !== "object" || Array.isArray(data) ||
        !["ready", "insufficient"].includes(data.status) ||
        cleanTopic(data.topic).toLowerCase() !== topic.toLowerCase() ||
        !Array.isArray(data.questions) || data.questions.length > 8 ||
        typeof data.message !== "string" || data.message.length > 600) {
      return result("error", topic, "The research service returned an unusable pack. Try again or choose another topic.");
    }
    if (data.status === "insufficient") {
      return result("insufficient", topic, data.message.trim() || "There were not enough well-supported questions. Choose a broader topic.");
    }
    const prompts = new Set();
    const questions = data.questions.map(q => researchedQuestion(q, topic)).filter(q => {
      if (!q) return false;
      const key = normalizedText(q.q);
      if (prompts.has(key)) return false;
      prompts.add(key);
      return true;
    });
    if (questions.length < MIN_QUESTIONS) {
      return result("insufficient", topic, "Research did not produce five distinct, well-supported questions. Try a broader or different topic.");
    }
    return result("ready", topic, data.message.trim() || questions.length + " researched questions are ready.", questions);
  } catch (error) {
    if (signal && signal.aborted) throw new DOMException("Research cancelled", "AbortError");
    if (controller.signal.aborted) {
      return result("error", topic, "Research took too long. Try again or choose a broader topic.");
    }
    return result("error", topic, "Could not reach the research service. Check your connection or choose a saved topic.");
  } finally {
    clearTimeout(timeout);
    if (signal) signal.removeEventListener("abort", cancel);
  }
}
