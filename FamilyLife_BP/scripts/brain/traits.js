import { clamp, pickDistinct } from "../util.js";
import { LIKE_POOL, DISLIKE_POOL } from "../data/items.js";

export const TRAIT_KEYS = Object.freeze(["warmth", "temper", "social", "diligence", "curiosity"]);

// Random mix, bell-shaped around 50 so most people are balanced and a few stand out.
export function rollTraits(rng = Math.random) {
  const t = {};
  for (const k of TRAIT_KEYS) t[k] = Math.round(clamp((rng() + rng()) * 50, 5, 95));
  return t;
}

export function encodeTraits(t) {
  return TRAIT_KEYS.map((k) => Math.round(clamp(Number(t[k]) || 0, 0, 100))).join(".");
}

export function decodeTraits(s) {
  const parts = typeof s === "string" ? s.split(".") : [];
  const out = {};
  TRAIT_KEYS.forEach((k, i) => {
    const n = parts[i] === undefined || parts[i] === "" ? NaN : Number(parts[i]);
    out[k] = Number.isFinite(n) ? clamp(n, 0, 100) : 50;
  });
  return out;
}

// Kids take after their parents with a little mutation. Used from Phase 3 (life stages).
export function inheritTraits(a, b, rng = Math.random) {
  const t = {};
  for (const k of TRAIT_KEYS) {
    const base = ((a[k] ?? 50) + (b[k] ?? 50)) / 2;
    t[k] = Math.round(clamp(base + (rng() - 0.5) * 30, 5, 95));
  }
  return t;
}

// How they talk: warm, cold, or neutral.
export function styleOf(t) {
  if (t.warmth <= 35 || t.temper >= 78) return "cold";
  if (t.warmth >= 62) return "warm";
  return "neutral";
}

const WORDS = [
  { key: "warmth", hi: "warm-hearted", lo: "reserved" },
  { key: "temper", hi: "short-tempered", lo: "easygoing" },
  { key: "social", hi: "outgoing", lo: "shy" },
  { key: "diligence", hi: "hardworking", lo: "laid-back" },
  { key: "curiosity", hi: "curious", lo: "practical" },
];

// Up to three descriptive words, most extreme traits first.
export function traitWords(t) {
  return WORDS.map((w) => ({ w, d: Math.abs(t[w.key] - 50) }))
    .filter((x) => x.d >= 15)
    .sort((a, b) => b.d - a.d)
    .slice(0, 3)
    .map((x) => (t[x.w.key] >= 50 ? x.w.hi : x.w.lo));
}

export function rollTastes(rng = Math.random) {
  const likes = pickDistinct(LIKE_POOL, 2, rng);
  const dislikes = pickDistinct(
    DISLIKE_POOL.filter((k) => !likes.includes(k)),
    1,
    rng
  );
  return { likes, dislikes };
}

export function encodeTastes(t) {
  return `${t.likes.join(",")}|${t.dislikes.join(",")}`;
}

export function decodeTastes(s) {
  if (typeof s !== "string" || !s.includes("|")) return { likes: [], dislikes: [] };
  const [l, d] = s.split("|");
  return {
    likes: l ? l.split(",").filter(Boolean) : [],
    dislikes: d ? d.split(",").filter(Boolean) : [],
  };
}
