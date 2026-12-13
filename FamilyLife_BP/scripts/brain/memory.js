// A short, compact memory log per person. Old, unimportant memories fall away first.
import { TUNING } from "../config.js";
import { agoText, plainName } from "../util.js";

export const KIND = Object.freeze({
  GIFT_LIKED: "G",
  GIFT_OK: "g",
  GIFT_DISLIKED: "d",
  FED: "F",
  HURT: "H",
  TALK: "T",
  RETURNED: "R",
  APOLOGY: "A",
  INSULT: "I",
});

const IMPORTANCE = { H: 5, G: 4, d: 3, A: 3, I: 3, R: 2, F: 2, g: 1, T: 0 };
const TALK_MERGE = 2400;

function clean(s) {
  return String(s ?? "").replace(/[,;|]/g, "");
}

export function encodeMemories(list) {
  return list
    .map((m) => [Math.round(m.t).toString(36), m.k, clean(m.p), Math.round(m.v), clean(m.x)].join(","))
    .join(";");
}

export function decodeMemories(s) {
  if (typeof s !== "string" || s === "") return [];
  const out = [];
  for (const part of s.split(";")) {
    const f = part.split(",");
    if (f.length < 4) continue;
    const t = parseInt(f[0], 36);
    if (!Number.isFinite(t)) continue;
    out.push({ t, k: f[1], p: f[2], v: Number(f[3]) || 0, x: f[4] || "" });
  }
  return out;
}

// Adds an entry (mutating `list`). Repeated chatting merges into one memory.
export function addMemory(list, entry, cap = TUNING.MEMORY_CAP) {
  if (entry.k === KIND.TALK) {
    for (let i = list.length - 1; i >= 0; i--) {
      const m = list[i];
      if (entry.t - m.t >= TALK_MERGE) break;
      if (m.k === KIND.TALK && m.p === entry.p) {
        m.t = entry.t;
        m.v += 1;
        return list;
      }
    }
  }
  list.push({ t: entry.t, k: entry.k, p: String(entry.p ?? ""), v: entry.v ?? 0, x: entry.x ?? "" });
  while (list.length > cap) {
    let drop = 0;
    let best = Infinity;
    for (let i = 0; i < list.length - 1; i++) {
      const score = (IMPORTANCE[list[i].k] ?? 0) * 1e12 + list[i].t;
      if (score < best) {
        best = score;
        drop = i;
      }
    }
    list.splice(drop, 1);
  }
  return list;
}

// Most recent memory of `kind` (optionally about one player).
export function latest(list, kind, pid) {
  let found;
  for (const m of list) {
    if (m.k !== kind) continue;
    if (pid !== undefined && m.p !== pid) continue;
    if (!found || m.t > found.t) found = m;
  }
  return found;
}

export function describeMemory(m, now) {
  const when = agoText(now - m.t);
  const item = plainName(m.x);
  switch (m.k) {
    case KIND.GIFT_LIKED: return `They loved the ${item} you gave them (${when}).`;
    case KIND.GIFT_OK: return `You gave them ${item} (${when}).`;
    case KIND.GIFT_DISLIKED: return `They did not like the ${item} you offered (${when}).`;
    case KIND.FED: return `You fed them ${item} when they were hungry (${when}).`;
    case KIND.HURT: return `You hurt them (${when}).`;
    case KIND.TALK: return m.v > 1 ? `You chatted ${m.v} times (${when}).` : `You had a chat (${when}).`;
    case KIND.RETURNED: return `You came back after ${m.v} days away (${when}).`;
    case KIND.APOLOGY: return `You apologised (${when}).`;
    case KIND.INSULT: return `You said something unkind (${when}).`;
    default: return `Something happened (${when}).`;
  }
}
