// Small pure helpers shared by the brain and the systems.

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(arr, rng = Math.random) {
  return arr[Math.floor(rng() * arr.length)];
}

export function pickDistinct(arr, n, rng = Math.random) {
  const pool = arr.slice();
  const out = [];
  while (out.length < n && pool.length > 0) {
    out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return out;
}

export function chance(p, rng = Math.random) {
  return rng() < p;
}

// items: [{ w, v }]. Returns v, or undefined if every weight is zero.
export function weighted(items, rng = Math.random) {
  let total = 0;
  for (const it of items) if (it.w > 0) total += it.w;
  if (total <= 0) return undefined;
  let r = rng() * total;
  let last;
  for (const it of items) {
    if (!(it.w > 0)) continue;
    last = it.v;
    r -= it.w;
    if (r <= 0) return it.v;
  }
  return last;
}

// FNV-1a, used to give each person stable personal quirks (bedtime etc.).
export function hash32(str) {
  let h = 0x811c9dc5;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function round1(n) {
  return Math.round(n * 10) / 10;
}

// "2 days ago" style text for a duration in game ticks (24000 ticks = 1 game day).
export function agoText(ticks) {
  if (!(ticks >= 0)) return "some time ago";
  if (ticks < 2400) return "a moment ago";
  if (ticks < 12000) return "earlier today";
  if (ticks < 24000) return "about a day ago";
  const d = Math.floor(ticks / 24000);
  return d === 1 ? "1 day ago" : `${d} days ago`;
}

export function daysBetween(ticks) {
  return Math.floor(Math.max(0, ticks) / 24000);
}

export function titleCase(s) {
  return String(s)
    .replace(/_/g, " ")
    .replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

export function plainName(key) {
  return String(key).replace(/_/g, " ");
}

export function joinList(arr) {
  if (arr.length === 0) return "";
  if (arr.length === 1) return arr[0];
  return `${arr.slice(0, -1).join(", ")} and ${arr[arr.length - 1]}`;
}

// A ten-segment meter. Higher is always better; colour follows the value.
export function bar(pct, width = 10) {
  const p = clamp(Math.round(pct), 0, 100);
  const filled = Math.round((p / 100) * width);
  const colour = p >= 60 ? "§a" : p >= 30 ? "§e" : "§c";
  return `${colour}${"|".repeat(filled)}§8${"|".repeat(width - filled)}§r ${p}%`;
}

export function todOf(absTicks) {
  const m = absTicks % 24000;
  return m < 0 ? m + 24000 : m;
}
