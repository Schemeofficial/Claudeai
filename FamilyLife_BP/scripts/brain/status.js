// Family overview and directory helpers for the Family Phone. Pure.
import { MOODS } from "./mood.js";

// entries: [{ name, mood, asleep, hunger, tired, lonely, dist }] (dist is null across dimensions)
export function sortEntries(entries) {
  return entries.slice().sort((a, b) => {
    const da = a.dist === null || a.dist === undefined ? 1e9 : a.dist;
    const db = b.dist === null || b.dist === undefined ? 1e9 : b.dist;
    return da - db || a.name.localeCompare(b.name);
  });
}

export function directoryLabel(e) {
  const m = MOODS[e.mood] || MOODS.content;
  const where = e.dist === null || e.dist === undefined ? "elsewhere" : `${Math.round(e.dist)} m`;
  return `§l${e.name}§r  ${e.asleep ? "§9Asleep§r" : `${m.color}${m.label}§r`}  §8${where}`;
}

export function paginate(list, page, size = 8) {
  const pages = Math.max(1, Math.ceil(list.length / size));
  const p = Math.min(Math.max(0, page), pages - 1);
  return { page: p, pages, items: list.slice(p * size, p * size + size) };
}

export function buildStatus(entries) {
  const n = entries.length;
  if (n === 0) {
    return [{ header: "Family", lines: ["Nobody is around right now. Family members show up here once they are loaded."] }];
  }
  const asleep = entries.filter((e) => e.asleep).length;
  const counts = new Map();
  for (const e of entries) if (!e.asleep) counts.set(e.mood, (counts.get(e.mood) || 0) + 1);
  const moodLine = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id, c]) => `${(MOODS[id] || MOODS.content).label} ${c}`)
    .join("  ·  ");
  const overview = [`${n} ${n === 1 ? "person" : "people"} loaded`, `${asleep} asleep, ${n - asleep} awake`];
  if (moodLine) overview.push(moodLine);

  const needs = [];
  const add = (list, label, key, min) => {
    for (const e of list.filter((x) => !x.asleep && x[key] >= min).sort((a, b) => b[key] - a[key]).slice(0, 3)) {
      needs.push(`${e.name}: ${label} (${Math.round(e[key])}%)`);
    }
  };
  add(entries, "very hungry", "hunger", 70);
  add(entries, "worn out", "tired", 80);
  add(entries, "lonely", "lonely", 80);
  return [
    { header: "Overview", lines: overview },
    { header: "Needs attention", lines: needs.length > 0 ? needs : ["Everyone is doing fine."] },
  ];
}
