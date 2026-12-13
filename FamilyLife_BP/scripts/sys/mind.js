// Pieces of thinking shared by the scheduler and by direct interactions.
import { KIND, latest } from "../brain/memory.js";
import { hunger, tired, lonely } from "../brain/needs.js";
import { computeMood } from "../brain/mood.js";
import { styleOf } from "../brain/traits.js";
import { ACT } from "../brain/decide.js";
import { saveAct } from "./state.js";
import { releaseBed } from "./beds.js";

const DAY = 24000;

export function bestAffection(rels) {
  let best = 0;
  for (const r of rels) if (r.a > best) best = r.a;
  return best;
}

// rel: how they feel about the player in focus (or null to use their warmest relationship).
export function moodFor(st, now, rel) {
  let hurt = latest(st.mem, KIND.HURT);
  const sorry = latest(st.mem, KIND.APOLOGY);
  if (hurt && sorry && sorry.t > hurt.t) hurt = undefined; // apologised, so it is forgiven
  const liked = latest(st.mem, KIND.GIFT_LIKED);
  const insult = latest(st.mem, KIND.INSULT);
  return computeMood({
    hunger: hunger(st.needs, now),
    tired: tired(st.needs, now),
    lonely: lonely(st.needs, now),
    affection: rel ? rel.a : bestAffection(st.rel),
    warmth: st.traits.warmth,
    temper: st.traits.temper,
    hurtAgo: hurt ? now - hurt.t : null,
    likedAgo: liked ? now - liked.t : null,
    insultAgo: insult ? now - insult.t : null,
  });
}

// Everything the dialogue composer needs to know right now.
export function ctxFor(st, player, now, tod, extra = {}) {
  const within = (m, span) => (m && now - m.t < span ? m : undefined);
  const ret = latest(st.mem, KIND.RETURNED);
  return {
    playerName: player ? player.name : "friend",
    mood: st.mood,
    style: styleOf(st.traits),
    traits: st.traits,
    tod,
    needs: { hunger: hunger(st.needs, now), tired: tired(st.needs, now), lonely: lonely(st.needs, now) },
    memories: {
      giftLiked: within(latest(st.mem, KIND.GIFT_LIKED), 5 * DAY),
      giftDisliked: within(latest(st.mem, KIND.GIFT_DISLIKED), 5 * DAY),
      fed: within(latest(st.mem, KIND.FED), 3 * DAY),
      hurt: !!within(latest(st.mem, KIND.HURT), 3 * DAY),
      returnedDays: within(ret, 12000) ? ret.v : 0,
    },
    ...extra,
  };
}

const ACT_EVENT = { [ACT.SLEEP]: "fl:set_sleeping", [ACT.ATTENTIVE]: "fl:set_attentive", [ACT.ROAM]: "fl:set_roaming" };

// Switch what the entity is doing: swaps its behaviour component group and saves the choice.
export function setAct(entity, st, act, now) {
  if (st.act === ACT.SLEEP && act !== ACT.SLEEP) releaseBed(entity.id);
  try {
    entity.triggerEvent(ACT_EVENT[act] || ACT_EVENT[ACT.ROAM]);
  } catch (err) {
    console.warn(`[FamilyLife] could not switch activity: ${err}`);
  }
  st.act = act;
  st.actAt = now;
  saveAct(entity, st);
}
