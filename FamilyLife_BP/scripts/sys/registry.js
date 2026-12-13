// Every loaded family member, by entity id. Entries are pruned lazily when they turn invalid.
import { valid } from "./api.js";

const map = new Map();
let idsCache = null;

export function register(e) {
  if (!valid(e)) return;
  map.set(e.id, e);
  idsCache = null;
}

export function remove(id) {
  if (map.delete(id)) idsCache = null;
}

export function get(id) {
  return map.get(id);
}

export function ids() {
  if (!idsCache) idsCache = Array.from(map.keys());
  return idsCache;
}

export function count() {
  return map.size;
}

export function clear() {
  map.clear();
  idsCache = null;
}
