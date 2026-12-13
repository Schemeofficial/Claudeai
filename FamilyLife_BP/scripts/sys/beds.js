// Finding a bed, claiming it (one person per bed) and lying down on it.
// This does not rely on Minecraft's villager-only sleep goal, so it works in any world with a bed.
import { BED_BLOCK, TUNING } from "../config.js";
import { spotFromHalves, pickPartner } from "../brain/bed.js";
import { valid } from "./api.js";
import * as registry from "./registry.js";

const claims = new Map(); // bed key -> entity id
const owned = new Map(); // entity id -> bed key

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Asleep for real (the entity AI reached a bed and lay down)?
export function isAsleep(entity) {
  try {
    const v = entity.getProperty("fl:asleep");
    if (typeof v === "boolean") return v;
  } catch {
    /* property not readable */
  }
  return entity.isSleeping === true;
}

function bedAt(dim, x, y, z) {
  try {
    const b = dim.getBlock({ x, y, z });
    return b && b.typeId === BED_BLOCK ? b : undefined;
  } catch {
    return undefined; // chunk not loaded
  }
}

function half(b) {
  let head;
  try {
    head = b.permutation.getState("head_piece_bit");
  } catch {
    /* state not available */
  }
  return { x: b.x, y: b.y, z: b.z, head: typeof head === "boolean" ? head : undefined };
}

function spotOf(dim, b) {
  const h = half(b);
  const neighbours = [];
  for (const [dx, dz] of SIDES) {
    const n = bedAt(dim, h.x + dx, h.y, h.z + dz);
    if (n) neighbours.push(half(n));
  }
  return spotFromHalves(h, pickPartner(h, neighbours), dim.id);
}

// Beds within `r` blocks, nearest first, each bed (two blocks) listed once.
function scanBeds(dim, loc, r) {
  const bx = Math.floor(loc.x);
  const by = Math.floor(loc.y);
  const bz = Math.floor(loc.z);
  const found = new Map();
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const b = bedAt(dim, bx + dx, by + dy, bz + dz);
        if (!b) continue;
        const spot = spotOf(dim, b);
        const d = dx * dx + dz * dz + dy * dy;
        const prev = found.get(spot.key);
        if (!prev || d < prev.d) found.set(spot.key, { spot, d });
      }
    }
  }
  return [...found.values()].sort((a, b) => a.d - b.d).map((x) => x.spot);
}

function claimIsLive(entityId) {
  const e = registry.get(entityId);
  return !!e && valid(e) && isAsleep(e);
}

function isFree(spot, selfId) {
  const owner = claims.get(spot.key);
  return owner === undefined || owner === selfId || !claimIsLive(owner);
}

export function findSpot(dim, loc, selfId) {
  for (const r of [TUNING.BED_SCAN_NEAR, TUNING.BED_SCAN_WIDE]) {
    for (const spot of scanBeds(dim, loc, r)) if (isFree(spot, selfId)) return spot;
  }
  return null;
}

export function releaseBed(id) {
  const key = owned.get(id);
  if (key !== undefined && claims.get(key) === id) claims.delete(key);
  owned.delete(id);
}

export function hasBed(id) {
  return owned.has(id);
}

// Lie down on a free bed near the entity. Returns false when there is none.
export function placeInBed(entity) {
  const id = entity.id;
  const spot = findSpot(entity.dimension, entity.location, id);
  if (!spot) return false;
  releaseBed(id);
  claims.set(spot.key, id);
  owned.set(id, spot.key);
  const at = { x: spot.x, y: spot.y, z: spot.z };
  try {
    entity.teleport(at, { rotation: { x: 0, y: spot.yaw }, keepVelocity: false });
  } catch {
    try {
      entity.teleport(at);
      entity.setRotation({ x: 0, y: spot.yaw });
    } catch (err) {
      console.warn(`[FamilyLife] could not move into bed: ${err}`);
    }
  }
  return true;
}
