// Replaces vanilla villagers with family members, a few at a time, without lag.
import { world, system } from "@minecraft/server";
import { ID, VILLAGER_TYPES, DIMENSIONS, KEEP_TAG, TUNING } from "../config.js";
import { valid, hasTag } from "./api.js";
import { getSettings } from "./settings.js";
import { initFamily } from "./family.js";
import { isInitialized } from "./state.js";
import * as registry from "./registry.js";
import { stats } from "./stats.js";

const queue = [];
const queued = new Set();
const failures = new Map();
let running = false;

export function queueLength() {
  return queue.length;
}

export function isVillager(e) {
  try {
    return VILLAGER_TYPES.includes(e.typeId);
  } catch {
    return false;
  }
}

export function enqueueVillager(e) {
  if (!valid(e) || !isVillager(e)) return;
  if (!getSettings().swap) return;
  if (hasTag(e, KEEP_TAG)) return;
  const id = e.id;
  if (queued.has(id)) return;
  if ((failures.get(id) ?? 0) >= TUNING.SWAP_MAX_RETRY) return;
  queued.add(id);
  queue.push({ id, e });
  stats.queued++;
  kick();
}

function fail(id) {
  failures.set(id, (failures.get(id) ?? 0) + 1);
  stats.swapFailed++;
}

function swapOne(id, v) {
  if (!valid(v)) return;
  let dim;
  let loc;
  let rot;
  let baby;
  let name;
  try {
    dim = v.dimension;
    loc = v.location;
    rot = v.getRotation();
    baby = !!v.getComponent("minecraft:is_baby");
    name = v.nameTag;
  } catch {
    return;
  }
  let fam;
  try {
    fam = dim.spawnEntity(ID.FAMILY, loc);
  } catch {
    fail(id); // most likely the chunk is not ready; the villager stays untouched
    return;
  }
  try {
    initFamily(fam, { baby, name });
  } catch (err) {
    console.warn(`[FamilyLife] could not set up new family member: ${err}`);
  }
  try {
    fam.setRotation(rot);
  } catch {
    /* facing is cosmetic */
  }
  try {
    v.remove();
  } catch {
    try {
      fam.remove(); // never leave both a villager and its replacement standing there
    } catch {
      /* nothing more to do */
    }
    fail(id);
    return;
  }
  registry.register(fam);
  stats.swapped++;
}

function* drain() {
  try {
    while (queue.length > 0) {
      const { id, e } = queue.shift();
      queued.delete(id);
      try {
        swapOne(id, e);
      } catch (err) {
        fail(id);
        console.warn(`[FamilyLife] swap failed: ${err}`);
      }
      yield;
    }
  } finally {
    running = false;
  }
}

function kick() {
  if (running) return;
  running = true;
  if (typeof system.runJob === "function") {
    system.runJob(drain());
  } else {
    const pump = () => {
      const g = drain();
      const tick = () => {
        if (g.next().done) return;
        system.runTimeout(tick, 1);
      };
      tick();
    };
    system.run(pump);
  }
}

// Something was loaded or spawned: villagers get queued, family members get registered.
export function handleFound(e) {
  if (!valid(e)) return;
  let type;
  try {
    type = e.typeId;
  } catch {
    return;
  }
  if (type === ID.FAMILY) {
    if (!isInitialized(e)) initFamily(e);
    registry.register(e);
  } else if (VILLAGER_TYPES.includes(type)) {
    enqueueVillager(e);
  }
}

function* sweepGen() {
  for (const dimId of DIMENSIONS) {
    let dim;
    try {
      dim = world.getDimension(dimId);
    } catch {
      continue;
    }
    for (const type of [ID.FAMILY, ...VILLAGER_TYPES]) {
      let found = [];
      try {
        found = dim.getEntities({ type });
      } catch {
        continue;
      }
      for (const e of found) {
        handleFound(e);
        yield;
      }
    }
  }
}

// Look through every loaded dimension (at start-up, or when asked to "swap now").
export function sweepAll() {
  if (typeof system.runJob === "function") system.runJob(sweepGen());
  else for (const _ of sweepGen()) { /* synchronous fallback */ }
}
