import { world } from "@minecraft/server";
import { WORLD_PROP, DEFAULT_SETTINGS, PERF, INDEPENDENCE } from "../config.js";

let cache = null;

function readBool(key, d) {
  const v = world.getDynamicProperty(key);
  return typeof v === "boolean" ? v : d;
}
function readInt(key, d, max) {
  const v = world.getDynamicProperty(key);
  return typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v))) : d;
}

function read() {
  return {
    swap: readBool(WORLD_PROP.SWAP, DEFAULT_SETTINGS.swap),
    indep: readInt(WORLD_PROP.INDEP, DEFAULT_SETTINGS.indep, INDEPENDENCE.length - 1),
    meals: readBool(WORLD_PROP.MEALS, DEFAULT_SETTINGS.meals),
    perf: readInt(WORLD_PROP.PERF, DEFAULT_SETTINGS.perf, PERF.length - 1),
  };
}

export function getSettings() {
  if (!cache) {
    try {
      cache = read();
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }
  return cache;
}

export function saveSettings(patch) {
  const next = { ...getSettings(), ...patch };
  next.indep = Math.max(0, Math.min(INDEPENDENCE.length - 1, Math.round(next.indep)));
  next.perf = Math.max(0, Math.min(PERF.length - 1, Math.round(next.perf)));
  world.setDynamicProperty(WORLD_PROP.SWAP, !!next.swap);
  world.setDynamicProperty(WORLD_PROP.INDEP, next.indep);
  world.setDynamicProperty(WORLD_PROP.MEALS, !!next.meals);
  world.setDynamicProperty(WORLD_PROP.PERF, next.perf);
  cache = next;
  return next;
}
