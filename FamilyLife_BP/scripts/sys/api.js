// Thin wrappers over the game API that tolerate version differences.
import { world } from "@minecraft/server";
import { TUNING } from "../config.js";

// isValid is a method in older script versions and a property in 2.x.
export function valid(e) {
  try {
    if (!e) return false;
    const v = e.isValid;
    return typeof v === "function" ? !!e.isValid() : !!v;
  } catch {
    return false;
  }
}

export function nameOf(e) {
  try {
    const n = e.nameTag;
    return typeof n === "string" && n.length > 0 ? n : "Someone";
  } catch {
    return "Someone";
  }
}

export function snapshotPlayers() {
  const out = [];
  for (const p of world.getAllPlayers()) {
    if (!valid(p)) continue;
    try {
      const l = p.location;
      out.push({ player: p, id: p.id, name: p.name, dimId: p.dimension.id, x: l.x, y: l.y, z: l.z });
    } catch {
      /* player is mid-teleport or leaving */
    }
  }
  return out;
}

// Who is near this entity right now.
export function scanPlayers(entity, players) {
  const dimId = entity.dimension.id;
  const l = entity.location;
  let nearest = null;
  let nearDist = Infinity;
  const nearby = [];
  for (const p of players) {
    if (p.dimId !== dimId) continue;
    const dx = p.x - l.x;
    const dy = p.y - l.y;
    const dz = p.z - l.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < nearDist) {
      nearDist = d;
      nearest = p;
    }
    if (d <= TUNING.PRESENCE_DIST) nearby.push({ ...p, dist: d });
  }
  return { nearest, nearDist, nearby };
}

export function hasTag(e, tag) {
  try {
    return e.hasTag(tag);
  } catch {
    return false;
  }
}

export function isCreative(player) {
  try {
    const g = player.getGameMode();
    return String(g).toLowerCase() === "creative";
  } catch {
    return false;
  }
}

// Allowed if the player is an operator, or the only one online (host of a private world).
export function canEditSettings(player) {
  try {
    if (typeof player.isOp === "function") {
      return player.isOp() || world.getAllPlayers().length <= 1;
    }
  } catch {
    /* fall through */
  }
  return true;
}
