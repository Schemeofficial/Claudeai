// What a person chooses to do. Movement itself is handled natively by the entity's AI;
// this only picks the high-level activity: roam, pay attention, or sleep.
import { TUNING } from "../config.js";

export const ACT = Object.freeze({ ROAM: "r", ATTENTIVE: "a", SLEEP: "s" });

export const ACT_LABEL = Object.freeze({ r: "Going about their day", a: "Paying attention to you", s: "Sleeping" });

// Personal quirks from a stable hash: some people turn in early, some stay up.
export function bedtime(h) {
  return 13000 + (h % 2400);
}
export function waketime(h) {
  return 22000 + ((h >>> 8) % 1800);
}

// i: { tod, tired, hash, indep, act, actAt, now, nearDist, familiarity, lonely, noSleepUntil }
export function decideAct(i) {
  const bed = bedtime(i.hash);
  const wake = waketime(i.hash);
  const inWindow = i.tod >= bed && i.tod < wake;

  if (i.act === ACT.SLEEP) {
    if (inWindow) {
      if (i.tired <= 3 && i.tod >= 20000) return { act: ACT.ROAM, why: "They are fully rested." };
      return { act: ACT.SLEEP, why: "It is the middle of the night." };
    }
    // Outside the night window this is a nap.
    if (i.tired > 25 && i.now - i.actAt < 6000) return { act: ACT.SLEEP, why: "Taking a nap." };
    return { act: ACT.ROAM, why: "They woke up refreshed." };
  }

  // Someone who was just woken (noise, pain) stays up for a moment instead of dropping straight back off.
  const justWoke = i.act === ACT.ROAM && i.now - i.actAt < TUNING.WAKE_GRACE;
  const noBed = i.now < (i.noSleepUntil ?? 0); // looked for a bed and found none free
  if (inWindow && i.tired >= 30 && !justWoke && !noBed) return { act: ACT.SLEEP, why: "It is bedtime and they are tired." };
  if (i.indep >= 1 && !inWindow && i.tired >= 92 && !noBed) return { act: ACT.SLEEP, why: "Too exhausted to go on: a nap." };

  if (i.act === ACT.ATTENTIVE && i.now - i.actAt < TUNING.ATTENTIVE_TICKS) {
    return { act: ACT.ATTENTIVE, why: "Listening to you." };
  }
  // After a spell of attention they go back to their day for a while before looking up again.
  const rested = i.act !== ACT.ROAM || i.now - i.actAt >= TUNING.ATTENTIVE_COOLDOWN;
  if (
    i.indep >= 1 &&
    rested &&
    i.nearDist <= TUNING.ATTENTIVE_DIST &&
    (i.familiarity >= 15 || i.lonely >= 50) &&
    i.act !== ACT.ATTENTIVE
  ) {
    return { act: ACT.ATTENTIVE, why: i.lonely >= 50 ? "Glad of company." : "Pleased you are near." };
  }
  return { act: ACT.ROAM, why: "Going about their day." };
}
