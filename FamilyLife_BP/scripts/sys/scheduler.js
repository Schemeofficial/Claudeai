// Decides who thinks when. Nearby people think often, far-away ones rarely, and the whole
// thing stops early if it ever runs past its time budget, so it can never lag the game.
import { world, system } from "@minecraft/server";
import { TUNING, PERF } from "../config.js";
import { getSettings } from "./settings.js";
import * as registry from "./registry.js";
import { valid, scanPlayers, snapshotPlayers } from "./api.js";
import { think, forgetMeals } from "./think.js";
import { forget } from "./speech.js";
import { releaseBed } from "./beds.js";
import { forgetSleep } from "./sleep.js";
import { recordStep } from "./stats.js";

const nextAt = new Map();
let cursor = 0;

export function forgetEntity(id) {
  nextAt.delete(id);
  forgetMeals(id);
  forget(id);
  releaseBed(id);
  forgetSleep(id);
  registry.remove(id);
}

function cadenceFor(tier, perf) {
  const base = tier === "near" ? TUNING.THINK_NEAR : tier === "mid" ? TUNING.THINK_MID : TUNING.THINK_FAR;
  return Math.max(10, Math.round(base * perf.cadence));
}

export function step() {
  const t0 = Date.now();
  const ids = registry.ids();
  const n = ids.length;
  if (n === 0) return;
  const settings = getSettings();
  const perf = PERF[settings.perf] || PERF[0];
  const now = world.getAbsoluteTime();
  const tod = world.getTimeOfDay();
  let players = null;
  let done = 0;

  for (let k = 0; k < n && done < perf.perStep; k++) {
    cursor = (cursor + 1) % n;
    const id = ids[cursor];
    let due = nextAt.get(id);
    if (due === undefined) {
      due = now + Math.floor(Math.random() * TUNING.THINK_NEAR);
      nextAt.set(id, due);
    }
    if (now < due) continue;
    const entity = registry.get(id);
    if (!entity || !valid(entity)) {
      forgetEntity(id);
      continue;
    }
    try {
      if (!players) players = snapshotPlayers();
      const scan = scanPlayers(entity, players);
      const tier = scan.nearDist <= TUNING.NEAR_DIST ? "near" : scan.nearDist <= TUNING.MID_DIST ? "mid" : "far";
      think(entity, { now, tod, settings, scan, lite: tier === "far" });
      nextAt.set(id, now + cadenceFor(tier, perf));
    } catch (err) {
      nextAt.set(id, now + TUNING.THINK_MID);
      console.warn(`[FamilyLife] think failed: ${err}`);
    }
    done++;
    if (Date.now() - t0 >= perf.budgetMs) break;
  }
  recordStep(Date.now() - t0, done);
}

export function startScheduler() {
  system.runInterval(step, TUNING.STEP_TICKS);
}
