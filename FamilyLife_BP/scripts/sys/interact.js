// What happens when a player talks to, feeds, gifts or hurts a family member.
import { world } from "@minecraft/server";
import { ID, TUNING } from "../config.js";
import { clamp } from "../util.js";
import { classifyItem, isUniversalDislike } from "../data/items.js";
import { KIND, addMemory } from "../brain/memory.js";
import { getRel, putRel } from "../brain/relations.js";
import { hunger, feed, comfort } from "../brain/needs.js";
import { ACT } from "../brain/decide.js";
import { valid, isCreative, nameOf } from "./api.js";
import { loadState, saveNeeds, saveRel, saveMem, saveMood, saveAct } from "./state.js";
import { initFamily } from "./family.js";
import { moodFor, ctxFor, setAct } from "./mind.js";
import { line, tell } from "./speech.js";
import { openNotebook } from "./ui.js";
import * as registry from "./registry.js";
import { forgetEntity } from "./scheduler.js";
import { snapshotPlayers } from "./api.js";

export const lastInteractTick = new Map(); // any interaction, used to avoid double menus
const lastHandled = new Map();

function persist(entity, st) {
  saveNeeds(entity, st);
  saveRel(entity, st);
  saveMem(entity, st);
  saveMood(entity, st);
}

function puff(entity, particle) {
  try {
    const l = entity.location;
    entity.dimension.spawnParticle(particle, { x: l.x, y: l.y + 1.9, z: l.z });
  } catch {
    /* particles are cosmetic */
  }
}

function consumeOne(player, typeId) {
  try {
    const cont = player.getComponent("minecraft:inventory")?.container;
    if (!cont) return false;
    const slot = cont.getSlot(player.selectedSlotIndex);
    const cur = slot.getItem();
    if (!cur || cur.typeId !== typeId) return false;
    if (cur.amount > 1) {
      cur.amount -= 1;
      slot.setItem(cur);
    } else {
      slot.setItem(undefined);
    }
    return true;
  } catch {
    return false;
  }
}

function wakeGrumpy(player, entity, st, now, tod) {
  const rel = getRel(st.rel, player.id);
  rel.a -= 1.5;
  rel.seen = now;
  putRel(st.rel, rel);
  setAct(entity, st, ACT.ROAM, now);
  st.mood = "grumpy";
  st.why = "You woke them up.";
  tell(player, entity, line(entity, "woken", ctxFor(st, player, now, tod)));
  persist(entity, st);
}

function talk(player, entity, st, now, tod) {
  const rel = getRel(st.rel, player.id);
  rel.a += now - rel.inter > 2400 ? 1 : 0.2;
  rel.f += 0.5;
  rel.inter = now;
  rel.seen = now;
  putRel(st.rel, rel);
  comfort(st.needs, now, 15);
  addMemory(st.mem, { t: now, k: KIND.TALK, p: player.id, v: 1 });
  const mood = moodFor(st, now, rel);
  st.mood = mood.id;
  st.why = mood.why;
  if (st.act !== ACT.ATTENTIVE) {
    setAct(entity, st, ACT.ATTENTIVE, now);
  } else {
    st.actAt = now; // keep listening a little longer
    saveAct(entity, st);
  }
  tell(player, entity, line(entity, "talk", ctxFor(st, player, now, tod)));
  persist(entity, st);
}

function give(player, entity, st, held, now, tod) {
  const cls = classifyItem(held.typeId);
  if (cls.kind === "unknown") {
    tell(player, entity, line(entity, "gift", ctxFor(st, player, now, tod, { giftKind: "unknown", item: cls.key })));
    return;
  }
  const creative = isCreative(player);
  if (!creative && !consumeOne(player, held.typeId)) {
    player.sendMessage("§7(Could not take the item.)");
    return;
  }
  const rel = getRel(st.rel, player.id);
  const hBefore = hunger(st.needs, now);
  const universal = isUniversalDislike(cls.key);
  const dislikes = universal || st.taste.dislikes.includes(cls.key);
  const likes = !dislikes && st.taste.likes.includes(cls.key);
  const kind = dislikes ? "disliked" : likes ? "liked" : "ok";

  let delta;
  let memKind;
  if (kind === "liked") {
    delta = cls.kind === "treasure" ? 12 : 10;
    memKind = KIND.GIFT_LIKED;
  } else if (kind === "disliked") {
    delta = universal ? -5 : -3;
    memKind = KIND.GIFT_DISLIKED;
  } else {
    delta = cls.kind === "treasure" ? 5 : 3;
    memKind = KIND.GIFT_OK;
  }
  if (cls.kind === "food") {
    feed(st.needs, now, cls.nourish * (kind === "disliked" ? 0.3 : 1));
    if (kind === "ok" && hBefore >= 50) memKind = KIND.FED;
  }
  rel.a += delta;
  rel.f += 1.5;
  rel.inter = now;
  rel.seen = now;
  putRel(st.rel, rel);
  addMemory(st.mem, { t: now, k: memKind, p: player.id, v: Math.round(delta), x: cls.key });
  const mood = moodFor(st, now, rel);
  st.mood = mood.id;
  st.why = mood.why;
  puff(entity, kind === "disliked" ? "minecraft:villager_angry" : "minecraft:heart_particle");
  tell(
    player,
    entity,
    line(entity, "gift", ctxFor(st, player, now, tod, { giftKind: kind, item: cls.key, wasHungry: cls.kind === "food" && hBefore >= 50 }))
  );
  persist(entity, st);
}

export function onInteract(ev) {
  const { player, target } = ev;
  if (!valid(player) || !valid(target) || target.typeId !== ID.FAMILY) return;
  const now = world.getAbsoluteTime();
  lastInteractTick.set(player.id, now);
  const held = ev.beforeItemStack ?? ev.itemStack;
  if (held && held.typeId === ID.NOTEBOOK) {
    openNotebook(player, target);
    return;
  }
  const last = lastHandled.get(player.id);
  if (last !== undefined && now - last < TUNING.TALK_COOLDOWN) return;
  lastHandled.set(player.id, now);

  let st = loadState(target);
  if (!st) {
    initFamily(target);
    st = loadState(target);
    if (!st) return;
  }
  registry.register(target);
  const tod = world.getTimeOfDay();
  if (st.act === ACT.SLEEP) wakeGrumpy(player, target, st, now, tod);
  else if (!held) talk(player, target, st, now, tod);
  else give(player, target, st, held, now, tod);
}

export function onHurt(ev) {
  const e = ev.hurtEntity;
  if (!valid(e) || e.typeId !== ID.FAMILY) return;
  const st = loadState(e);
  if (!st) return;
  const now = world.getAbsoluteTime();
  if (st.act === ACT.SLEEP) setAct(e, st, ACT.ROAM, now); // pain wakes you up
  const src = ev.damageSource ? ev.damageSource.damagingEntity : undefined;
  if (!src || !valid(src) || src.typeId !== "minecraft:player") return;
  const dmg = Number(ev.damage) || 1;
  const rel = getRel(st.rel, src.id);
  rel.a -= clamp(8 + dmg * 2, 8, 30);
  rel.seen = now;
  rel.inter = now;
  putRel(st.rel, rel);
  addMemory(st.mem, { t: now, k: KIND.HURT, p: src.id, v: Math.round(dmg) });
  const mood = moodFor(st, now, rel);
  st.mood = mood.id;
  st.why = mood.why;
  tell(src, e, line(e, "hurt", ctxFor(st, src, now, world.getTimeOfDay())));
  persist(e, st);
}

export function onDie(ev) {
  const e = ev.deadEntity;
  let id;
  let name = "Someone";
  let loc;
  let dimId;
  try {
    if (e.typeId !== ID.FAMILY) return;
    id = e.id;
    name = nameOf(e);
    loc = e.location;
    dimId = e.dimension.id;
  } catch {
    return;
  }
  forgetEntity(id);
  if (!loc) return;
  for (const p of snapshotPlayers()) {
    if (p.dimId !== dimId) continue;
    const d = Math.hypot(p.x - loc.x, p.y - loc.y, p.z - loc.z);
    if (d <= 32) {
      try {
        p.player.sendMessage(`§7${name} has died.`);
      } catch {
        /* player left */
      }
    }
  }
}
