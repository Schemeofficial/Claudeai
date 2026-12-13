// Messages sent from the Family Phone: understand them, apply their effect, answer.
import { world } from "@minecraft/server";
import { classify, chatEffect, reply } from "../brain/chat.js";
import { TOPICS } from "../data/chat.js";
import { KIND, addMemory, latest } from "../brain/memory.js";
import { getRel, putRel } from "../brain/relations.js";
import { hunger, tired, comfort } from "../brain/needs.js";
import { styleOf } from "../brain/traits.js";
import { valid, nameOf } from "./api.js";
import { loadState, saveNeeds, saveRel, saveMem, saveMood } from "./state.js";
import { moodFor } from "./mind.js";
import { isAsleep } from "./beds.js";
import { memoFor } from "./speech.js";

const CHAT_COOLDOWN = 60;
const MAX_LEN = 200;
const lastChat = new Map(); // `${player}:${entity}` -> tick

// Reply to a typed message, or to a picked topic when nothing was typed.
export function sendChat(player, entity, rawText, topicIndex = 0) {
  if (!valid(player) || !valid(entity)) return;
  const name = nameOf(entity);
  const text = String(rawText ?? "").trim().slice(0, MAX_LEN);
  let intent = null;
  let shown = text;
  if (text.length > 0) {
    intent = classify(text);
  } else if (topicIndex > 0 && TOPICS[topicIndex]) {
    intent = TOPICS[topicIndex].intent;
    shown = TOPICS[topicIndex].label;
  }
  if (!intent || intent === "empty") {
    player.sendMessage("§7Type a message or pick a topic first.");
    return;
  }
  const st = loadState(entity);
  if (!st) return;
  const now = world.getAbsoluteTime();
  if (isAsleep(entity)) {
    player.sendMessage(`§7${name} is asleep and did not see your message.`);
    return;
  }
  const key = `${player.id}:${entity.id}`;
  if (now - (lastChat.get(key) ?? -1e9) < CHAT_COOLDOWN) {
    player.sendMessage(`§7Give ${name} a moment to reply.`);
    return;
  }
  lastChat.set(key, now);

  const rel = getRel(st.rel, player.id);
  const hurt = latest(st.mem, KIND.HURT);
  const sorry = latest(st.mem, KIND.APOLOGY);
  const hurtRecent = !!hurt && now - hurt.t < 12000 && !(sorry && sorry.t > hurt.t);
  const effect = chatEffect(intent, {
    aff: rel.a,
    fam: rel.f,
    sinceTalk: now - rel.inter,
    hurtRecent,
    warm: st.traits.warmth,
    social: st.traits.social,
  });

  rel.a += effect.aff;
  rel.f += 0.3;
  rel.inter = now;
  putRel(st.rel, rel);
  if (effect.comfort) comfort(st.needs, now, effect.comfort);
  const kind = effect.apology ? KIND.APOLOGY : effect.insult ? KIND.INSULT : KIND.TALK;
  addMemory(st.mem, { t: now, k: kind, p: player.id, v: 1 });
  const mood = moodFor(st, now, rel);
  st.mood = mood.id;
  st.why = mood.why;

  const line = reply(
    intent,
    {
      name,
      playerName: player.name,
      mood: st.mood,
      style: styleOf(st.traits),
      traits: st.traits,
      fam: rel.f,
      aff: rel.a,
      needs: { hunger: hunger(st.needs, now), tired: tired(st.needs, now) },
      likes: st.taste.likes,
      hurtRecent,
    },
    Math.random,
    memoFor(entity.id)
  );

  player.sendMessage(`§7You: ${shown}`);
  player.sendMessage(`§b[Phone] §e${name}§r: ${line}`);
  saveNeeds(entity, st);
  saveRel(entity, st);
  saveMem(entity, st);
  saveMood(entity, st);
}
