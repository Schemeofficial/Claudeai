// The sleep routine's decisions: what to do when someone reaches a bed, or never finds one.
import { world } from "@minecraft/server";
import { TUNING } from "../config.js";
import { ACT } from "../brain/decide.js";
import { valid } from "./api.js";
import { loadState } from "./state.js";
import { setAct } from "./mind.js";
import { isAsleep, placeInBed, hasBed } from "./beds.js";

const noBed = new Map(); // entity id -> tick until which they will not look for a bed again

export function noBedUntil(id) {
  return noBed.get(id) ?? 0;
}

export function forgetSleep(id) {
  noBed.delete(id);
}

// No bed to be had: stay up (and be a bit grumpy about it), and try again later.
export function giveUp(entity, st, now) {
  noBed.set(entity.id, now + TUNING.NOBED_BACKOFF);
  setAct(entity, st, ACT.ROAM, now);
}

// The entity AI says it reached a bed. Lie down on it, or give up if every bed is taken.
export function onReachedBed(entity, stIn) {
  if (!valid(entity)) return;
  const st = stIn || loadState(entity);
  if (!st) return;
  const now = world.getAbsoluteTime();
  if (st.act !== ACT.SLEEP) {
    setAct(entity, st, ACT.ROAM, now); // a stale signal: put them back on their feet
    return;
  }
  if (!placeInBed(entity)) giveUp(entity, st, now);
}

// Checked on each thought while someone is meant to be asleep. True once they are really asleep.
export function checkSleeper(entity, st, now) {
  if (isAsleep(entity)) {
    if (!hasBed(entity.id)) onReachedBed(entity, st); // missed the signal: place them now
    return st.act === ACT.SLEEP;
  }
  if (now - st.actAt > TUNING.SEEK_TIMEOUT) giveUp(entity, st, now); // never found a bed
  return false;
}
