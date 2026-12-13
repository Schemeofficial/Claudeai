// One "thought" for one person. Runs every few seconds per person, never per tick.
import { TUNING } from "../config.js";
import { hash32, daysBetween, chance } from "../util.js";
import { KIND, addMemory } from "../brain/memory.js";
import { getRel, putRel, decayAffection } from "../brain/relations.js";
import { hunger, tired, lonely, feed, comfort, rest, catchUp, mealWindow } from "../brain/needs.js";
import { decideAct, ACT } from "../brain/decide.js";
import { loadState, saveNeeds, saveThink, saveRel, saveMem, saveMood } from "./state.js";
import { initFamily } from "./family.js";
import { moodFor, ctxFor, setAct } from "./mind.js";
import { checkSleeper, noBedUntil } from "./sleep.js";
import { line, tell, ambientAllowed, markSpoke, complaintAllowed, markComplaint } from "./speech.js";

const mealDone = new Map(); // entity id -> last meal window eaten

export function forgetMeals(id) {
  mealDone.delete(id);
}

function autoMeal(id, needs, now, tod) {
  const w = mealWindow(tod);
  if (w < 0) return;
  const key = Math.floor(now / 24000) * 3 + w;
  if (mealDone.get(id) === key) return;
  mealDone.set(id, key);
  if (hunger(needs, now) >= 35) feed(needs, now, TUNING.MEAL_POINTS);
}

// env: { now, tod, settings, scan, lite }
export function think(entity, env) {
  const id = entity.id;
  const st = loadState(entity);
  if (!st) {
    initFamily(entity);
    return;
  }
  const { now, tod, settings: s, scan, lite } = env;
  const needs = st.needs;

  // Meant to be asleep? Make sure they are really in a bed (or give up after a while).
  const asleep = st.act === ACT.SLEEP ? checkSleeper(entity, st, now) : false;

  // Time passing: lazy needs, plus catch-up if they were out of reach for a while.
  const dt = Math.max(0, now - st.think);
  if (dt >= TUNING.CATCHUP_MIN) {
    catchUp(needs, st.think, now, { meals: s.meals });
  } else if (asleep && dt > 0) {
    rest(needs, now, dt, true); // only a real night in a bed restores energy
  }
  if (s.meals && st.act !== ACT.SLEEP) autoMeal(id, needs, now, tod);

  // Who is around: relationships, absence, first meetings.
  let relDirty = false;
  let memDirty = false;
  let greet = null;
  if (!lite && scan) {
    for (const nb of scan.nearby) {
      const rel = getRel(st.rel, nb.id);
      const firstMeet = rel.seen === 0;
      let returnedDays = 0;
      if (!firstMeet && now - rel.seen > TUNING.ABSENCE_TICKS) {
        returnedDays = daysBetween(now - rel.seen);
        rel.a = decayAffection(rel.a, returnedDays);
        addMemory(st.mem, { t: now, k: KIND.RETURNED, p: nb.id, v: returnedDays });
        memDirty = true;
      }
      rel.seen = now;
      rel.f += 0.1;
      putRel(st.rel, rel);
      relDirty = true;
      comfort(needs, now, 1);
      if (!greet && st.act !== ACT.SLEEP && (firstMeet || returnedDays > 0)) {
        greet = firstMeet
          ? { intent: "greet_new", player: nb }
          : { intent: "greet_return", player: nb, days: returnedDays };
      }
    }
  }

  // Mood and activity.
  const focusRel = !lite && scan && scan.nearest ? getRel(st.rel, scan.nearest.id) : null;
  const mood = moodFor(st, now, focusRel);
  if (mood.id !== st.mood || mood.why !== st.why) {
    st.mood = mood.id;
    st.why = mood.why;
    saveMood(entity, st);
  }
  const dec = decideAct({
    tod,
    tired: tired(needs, now),
    hash: hash32(id),
    indep: s.indep,
    act: st.act,
    actAt: st.actAt,
    now,
    nearDist: scan ? scan.nearDist : Infinity,
    familiarity: focusRel ? focusRel.f : 0,
    lonely: lonely(needs, now),
    noSleepUntil: noBedUntil(id),
  });
  if (dec.act !== st.act) setAct(entity, st, dec.act, now);

  // Speaking up (Medium and High independence).
  if (!lite && s.indep >= 1 && st.act !== ACT.SLEEP && scan && scan.nearest && scan.nearDist <= TUNING.GREET_DIST) {
    let msg = greet;
    if (!msg) {
      const target = scan.nearest;
      if (hunger(needs, now) >= 80 && complaintAllowed(id, "h", now)) {
        markComplaint(id, "h", now);
        msg = { intent: "complain_hungry", player: target, ambient: true };
      } else if (tired(needs, now) >= 85 && complaintAllowed(id, "t", now)) {
        markComplaint(id, "t", now);
        msg = { intent: "complain_tired", player: target, ambient: true };
      } else if (s.indep >= 2 && ambientAllowed(id, target.id, now, TUNING.AMBIENT_GAP_HIGH) && chance(0.5)) {
        msg = { intent: "idle", player: target, ambient: true };
      }
    }
    if (msg) {
      const text = line(entity, msg.intent, ctxFor(st, msg.player.player, now, tod, { days: msg.days }));
      tell(msg.player.player, entity, text, !!msg.ambient);
      markSpoke(id, msg.player.id, now);
    }
  }

  saveNeeds(entity, st);
  if (relDirty) saveRel(entity, st);
  if (memDirty) saveMem(entity, st);
  saveThink(entity, now);
}
