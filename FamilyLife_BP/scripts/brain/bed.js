// Pure geometry for lying down on a bed. A bed is two blocks (head + foot); a person lies on the
// middle of the pair, head at the pillow end, so they are centred on both blocks.
import { TUNING } from "../config.js";

// a/b: { x, y, z, head?: boolean }. Returns the middle of the bed, the facing, and a unique key.
export function spotFromHalves(a, b, dimId = "") {
  if (!b) {
    return { x: a.x + 0.5, y: a.y + TUNING.BED_TOP, z: a.z + 0.5, yaw: normYaw(TUNING.LYING_YAW_OFFSET), key: `${dimId}|${a.x},${a.y},${a.z}` };
  }
  let head;
  let foot;
  if (a.head === true && b.head !== true) {
    head = a;
    foot = b;
  } else if (b.head === true && a.head !== true) {
    head = b;
    foot = a;
  } else {
    head = b; // unknown which end is which: pick one consistently
    foot = a;
  }
  // They lie with their feet towards the foot of the bed, so they face from head to foot.
  const fx = foot.x - head.x;
  const fz = foot.z - head.z;
  const yaw = normYaw((Math.atan2(-fx, fz) * 180) / Math.PI + TUNING.LYING_YAW_OFFSET);
  return {
    x: (a.x + b.x) / 2 + 0.5,
    y: Math.max(a.y, b.y) + TUNING.BED_TOP,
    z: (a.z + b.z) / 2 + 0.5,
    yaw,
    key: `${dimId}|${Math.min(a.x, b.x)},${Math.min(a.y, b.y)},${Math.min(a.z, b.z)}`,
  };
}

export function normYaw(y) {
  let v = ((y + 180) % 360 + 360) % 360 - 180;
  if (v === -180) v = 180;
  return Math.round(v * 10) / 10;
}

// Which neighbouring block is the other half? Prefer the one with the opposite head bit.
export function pickPartner(self, neighbours) {
  if (neighbours.length === 0) return undefined;
  if (self.head !== undefined) {
    const opposite = neighbours.filter((n) => n.head !== undefined && n.head !== self.head);
    if (opposite.length >= 1) return opposite[0];
  }
  return neighbours[0];
}
