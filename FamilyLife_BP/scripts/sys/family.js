// Creating a brand-new family member (or giving a spawn-egg one its personality).
import { world } from "@minecraft/server";
import { TUNING, LOOKS } from "../config.js";
import { pick } from "../util.js";
import { MALE_NAMES, FEMALE_NAMES } from "../data/names.js";
import { rollTraits, rollTastes } from "../brain/traits.js";
import { freshNeeds } from "../brain/needs.js";
import { isInitialized, writeAll } from "./state.js";
import * as registry from "./registry.js";

// Names already used by loaded family members, so neighbours are easy to tell apart.
function usedNames() {
  const used = new Set();
  for (const id of registry.ids()) {
    try {
      const e = registry.get(id);
      if (e && e.nameTag) used.add(e.nameTag);
    } catch {
      /* unloaded */
    }
  }
  return used;
}

function pickName(sex, rng) {
  const pool = sex === "m" ? MALE_NAMES : FEMALE_NAMES;
  const used = usedNames();
  const fresh = pool.filter((n) => !used.has(n));
  return pick(fresh.length > 0 ? fresh : pool, rng);
}

export function modelFor(stage, sex) {
  if (stage === "child") return sex === "m" ? "boy" : "girl";
  return sex === "m" ? "man" : "woman";
}

// opts: { baby, name, rng }
export function initFamily(e, opts = {}) {
  if (isInitialized(e)) return false;
  const rng = opts.rng || Math.random;
  const now = world.getAbsoluteTime();
  const sex = rng() < 0.5 ? "m" : "f";
  const stage = opts.baby ? "child" : "adult";
  const look = LOOKS[modelFor(stage, sex)];
  try {
    e.setProperty("fl:look", look.from + Math.floor(rng() * look.count));
  } catch (err) {
    console.warn(`[FamilyLife] could not set look: ${err}`);
  }
  const given = typeof opts.name === "string" ? opts.name.trim() : "";
  try {
    e.nameTag = given || pickName(sex, rng);
  } catch {
    /* name tags are cosmetic */
  }
  writeAll(
    e,
    {
      sex,
      stage,
      traits: rollTraits(rng),
      taste: rollTastes(rng),
      needs: freshNeeds(now, rng),
      think: now,
      act: "r",
      actAt: now,
      mood: "content",
      why: "",
      rel: [],
      mem: [],
    },
    TUNING.SCHEMA
  );
  if (stage === "child") {
    try {
      e.triggerEvent("fl:become_child");
    } catch (err) {
      console.warn(`[FamilyLife] could not apply child stage: ${err}`);
    }
  }
  return true;
}
