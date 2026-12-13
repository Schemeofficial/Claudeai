// Speaking: composing lines, rate limits so nobody floods the chat, and delivery.
import { TUNING } from "../config.js";
import { createMemo, speak } from "../brain/dialogue.js";
import { nameOf } from "./api.js";

const memos = new Map();
const entityLast = new Map(); // entity id -> tick it last spoke unprompted
const playerLast = new Map(); // player id -> tick they last heard an unprompted line
const complaints = new Map(); // `${entity id}:${kind}` -> tick

export function memoFor(id) {
  let m = memos.get(id);
  if (!m) {
    m = createMemo();
    memos.set(id, m);
  }
  return m;
}

export function forget(id) {
  memos.delete(id);
  entityLast.delete(id);
  complaints.delete(`${id}:h`);
  complaints.delete(`${id}:t`);
}

export function line(entity, intent, ctx) {
  return speak(intent, { ...ctx, name: nameOf(entity) }, Math.random, memoFor(entity.id));
}

export function tell(player, entity, text, ambient = false) {
  try {
    player.sendMessage(`§e${nameOf(entity)}§r: ${ambient ? "§7" : ""}${text}`);
  } catch {
    /* player left */
  }
}

export function ambientAllowed(entityId, playerId, now, minGap) {
  if (now - (entityLast.get(entityId) ?? -1e9) < minGap) return false;
  if (now - (playerLast.get(playerId) ?? -1e9) < TUNING.PLAYER_AMBIENT_GAP) return false;
  return true;
}

export function markSpoke(entityId, playerId, now) {
  entityLast.set(entityId, now);
  playerLast.set(playerId, now);
}

export function complaintAllowed(entityId, kind, now) {
  return now - (complaints.get(`${entityId}:${kind}`) ?? -1e9) >= TUNING.COMPLAIN_GAP;
}

export function markComplaint(entityId, kind, now) {
  complaints.set(`${entityId}:${kind}`, now);
}

export function forgetPlayer(playerId) {
  playerLast.delete(playerId);
}
