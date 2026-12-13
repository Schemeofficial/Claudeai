// How one person feels about each player they have met (a few players at most).
import { TUNING } from "../config.js";
import { clamp } from "../util.js";

function clean(s) {
  return String(s ?? "").replace(/[,;|]/g, "");
}
const r1 = (n) => Math.round(n * 10) / 10;

export function encodeRels(list) {
  return list
    .map((r) =>
      [clean(r.p), r1(r.a), r1(r.f), Math.round(r.seen).toString(36), Math.round(r.inter).toString(36), Math.round(r.greet).toString(36)].join(",")
    )
    .join(";");
}

export function decodeRels(s) {
  if (typeof s !== "string" || s === "") return [];
  const out = [];
  for (const part of s.split(";")) {
    const f = part.split(",");
    if (f.length < 6) continue;
    out.push({
      p: f[0],
      a: Number(f[1]) || 0,
      f: Number(f[2]) || 0,
      seen: parseInt(f[3], 36) || 0,
      inter: parseInt(f[4], 36) || 0,
      greet: parseInt(f[5], 36) || 0,
    });
  }
  return out;
}

// Returns the stored record, or a fresh stranger record (not yet in the list).
export function getRel(list, pid) {
  return list.find((r) => r.p === pid) ?? { p: pid, a: 0, f: 0, seen: 0, inter: 0, greet: 0 };
}

export function putRel(list, rel, cap = TUNING.REL_CAP) {
  rel.a = clamp(rel.a, -100, 100);
  rel.f = clamp(rel.f, 0, 100);
  if (!list.includes(rel)) {
    const i = list.findIndex((r) => r.p === rel.p);
    if (i >= 0) list[i] = rel;
    else list.push(rel);
  }
  while (list.length > cap) {
    let drop = -1;
    let worst = Infinity;
    for (let i = 0; i < list.length; i++) {
      if (list[i] === rel) continue;
      const score = list[i].f * 1000 + list[i].seen / 1e6;
      if (score < worst) {
        worst = score;
        drop = i;
      }
    }
    if (drop < 0) break;
    list.splice(drop, 1);
  }
  return list;
}

export function affectionLabel(a) {
  if (a <= -50) return "Hostile";
  if (a < -15) return "Wary";
  if (a < 15) return "Neutral";
  if (a < 40) return "Friendly";
  if (a < 70) return "Close";
  return "Devoted";
}

export function familiarityLabel(f) {
  if (f < 3) return "Just met";
  if (f < 25) return "Acquainted";
  if (f < 60) return "Familiar";
  return "Like family";
}

// Being away cools warm feelings a little for each day beyond the first.
export function decayAffection(a, days) {
  if (days <= 1) return a;
  const step = 1.5 * (days - 1);
  if (a > 0) return Math.max(0, a - step);
  if (a < 0) return Math.min(0, a + step * 0.5);
  return a;
}
