// Family Life: entry point.
import { world, system } from "@minecraft/server";
import { registerEvents } from "./sys/events.js";
import { startScheduler } from "./sys/scheduler.js";
import { sweepAll } from "./sys/swap.js";

let booted = false;

function boot() {
  if (booted) return;
  booted = true;
  try {
    registerEvents();
    startScheduler();
    sweepAll();
    console.warn("[FamilyLife] ready");
  } catch (err) {
    console.warn(`[FamilyLife] failed to start: ${err}${err && err.stack ? `\n${err.stack}` : ""}`);
  }
}

if (world.afterEvents && world.afterEvents.worldLoad) world.afterEvents.worldLoad.subscribe(boot);
else system.run(boot);
