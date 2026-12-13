// Needs are lazy: we store timestamps, never per-tick counters.
// hunger/tiredness/loneliness are computed on demand from "when did they last ...".
import { TUNING } from "../config.js";
import { clamp } from "../util.js";

export const MEAL_TICKS = Object.freeze([1000, 6000, 11000]);

export function hunger(n, now) {
  return clamp(((now - n.ate) / TUNING.HUNGER_FULL) * 100, 0, 100);
}
export function tired(n, now) {
  return clamp(((now - n.awake) / TUNING.TIRED_FULL) * 100, 0, 100);
}
export function lonely(n, now) {
  return clamp(((now - n.social) / TUNING.SOCIAL_FULL) * 100, 0, 100);
}

// Remove `points` of hunger by moving the "last ate" timestamp forward.
export function feed(n, now, points) {
  const h2 = Math.max(0, hunger(n, now) - points);
  n.ate = Math.round(now - (h2 / 100) * TUNING.HUNGER_FULL);
}

export function comfort(n, now, points) {
  const l2 = Math.max(0, lonely(n, now) - points);
  n.social = Math.round(now - (l2 / 100) * TUNING.SOCIAL_FULL);
}

// Sleeping removes tiredness faster than time adds it (bed) or slower (just resting).
export function rest(n, now, dt, inBed) {
  const r = inBed ? TUNING.SLEEP_RATE_BED : TUNING.SLEEP_RATE_REST;
  n.awake = Math.min(now, Math.round(n.awake + dt * (1 + r)));
}

export function freshNeeds(now, rng = Math.random) {
  return {
    ate: Math.round(now - (2000 + rng() * 6000)),
    awake: Math.round(now - (1000 + rng() * 5000)),
    social: Math.round(now - (4000 + rng() * 16000)),
  };
}

const MAX_SPAN = 24000 * 400;

// Game ticks in (from, to] that fall inside the night window (13000..23000 of each day).
export function nightOverlap(from, to) {
  if (to <= from) return 0;
  if (to - from > MAX_SPAN) from = to - MAX_SPAN;
  let total = 0;
  for (let d = Math.floor(from / 24000); d <= Math.floor(to / 24000); d++) {
    const a = d * 24000 + 13000;
    const b = d * 24000 + 23000;
    total += Math.max(0, Math.min(to, b) - Math.max(from, a));
  }
  return total;
}

// Number of meal times in (from, to].
export function mealsBetween(from, to) {
  if (to <= from) return 0;
  if (to - from > MAX_SPAN) from = to - MAX_SPAN;
  let count = 0;
  for (let d = Math.floor(from / 24000); d <= Math.floor(to / 24000); d++) {
    for (const m of MEAL_TICKS) {
      const t = d * 24000 + m;
      if (t > from && t <= to) count++;
    }
  }
  return count;
}

// They were out of reach (unloaded chunk) from `from` to `to`. Assume they lived normally.
export function catchUp(n, from, to, opts = {}) {
  const night = nightOverlap(from, to);
  if (night > 0) rest(n, to, night * 0.85, true);
  if (opts.meals) {
    const m = mealsBetween(from, to);
    if (m > 0) feed(n, to, Math.min(100, m * TUNING.MEAL_POINTS));
  }
  n.social = Math.max(n.social, to - Math.round(TUNING.SOCIAL_FULL * 0.4));
}

// Which meal window (if any) a time of day falls in: 0, 1, 2 or -1.
export function mealWindow(tod) {
  for (let i = 0; i < MEAL_TICKS.length; i++) {
    if (tod >= MEAL_TICKS[i] && tod < MEAL_TICKS[i] + 1000) return i;
  }
  return -1;
}
