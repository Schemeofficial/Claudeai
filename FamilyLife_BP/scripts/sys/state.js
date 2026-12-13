// Reading and writing a person's saved state (entity dynamic properties).
import { PROP } from "../config.js";
import { decodeTraits, encodeTraits, decodeTastes, encodeTastes } from "../brain/traits.js";
import { decodeMemories, encodeMemories } from "../brain/memory.js";
import { decodeRels, encodeRels } from "../brain/relations.js";

const str = (v, d) => (typeof v === "string" ? v : d);
const num = (v, d) => (typeof v === "number" && Number.isFinite(v) ? v : d);

export function isInitialized(e) {
  return typeof e.getDynamicProperty(PROP.VERSION) === "number";
}

export function loadState(e) {
  if (!isInitialized(e)) return null;
  const needs = {
    ate: num(e.getDynamicProperty(PROP.ATE), 0),
    awake: num(e.getDynamicProperty(PROP.AWAKE), 0),
    social: num(e.getDynamicProperty(PROP.SOCIAL), 0),
  };
  return {
    sex: str(e.getDynamicProperty(PROP.SEX), "m"),
    stage: str(e.getDynamicProperty(PROP.STAGE), "adult"),
    traits: decodeTraits(e.getDynamicProperty(PROP.TRAITS)),
    taste: decodeTastes(e.getDynamicProperty(PROP.TASTE)),
    needs,
    think: num(e.getDynamicProperty(PROP.THINK), 0),
    act: str(e.getDynamicProperty(PROP.ACT), "r"),
    actAt: num(e.getDynamicProperty(PROP.ACT_AT), 0),
    mood: str(e.getDynamicProperty(PROP.MOOD), "content"),
    why: str(e.getDynamicProperty(PROP.WHY), ""),
    rel: decodeRels(str(e.getDynamicProperty(PROP.REL), "")),
    mem: decodeMemories(str(e.getDynamicProperty(PROP.MEM), "")),
    _orig: { ...needs },
  };
}

export function saveNeeds(e, st) {
  const o = st._orig;
  if (st.needs.ate !== o.ate) e.setDynamicProperty(PROP.ATE, st.needs.ate);
  if (st.needs.awake !== o.awake) e.setDynamicProperty(PROP.AWAKE, st.needs.awake);
  if (st.needs.social !== o.social) e.setDynamicProperty(PROP.SOCIAL, st.needs.social);
  st._orig = { ...st.needs };
}

export function saveThink(e, now) {
  e.setDynamicProperty(PROP.THINK, Math.round(now));
}
export function saveRel(e, st) {
  e.setDynamicProperty(PROP.REL, encodeRels(st.rel));
}
export function saveMem(e, st) {
  e.setDynamicProperty(PROP.MEM, encodeMemories(st.mem));
}
export function saveMood(e, st) {
  e.setDynamicProperty(PROP.MOOD, st.mood);
  e.setDynamicProperty(PROP.WHY, st.why);
}
export function saveAct(e, st) {
  e.setDynamicProperty(PROP.ACT, st.act);
  e.setDynamicProperty(PROP.ACT_AT, Math.round(st.actAt));
}

// First-time write of everything.
export function writeAll(e, st, version) {
  e.setDynamicProperty(PROP.SEX, st.sex);
  e.setDynamicProperty(PROP.STAGE, st.stage);
  e.setDynamicProperty(PROP.TRAITS, encodeTraits(st.traits));
  e.setDynamicProperty(PROP.TASTE, encodeTastes(st.taste));
  e.setDynamicProperty(PROP.ATE, st.needs.ate);
  e.setDynamicProperty(PROP.AWAKE, st.needs.awake);
  e.setDynamicProperty(PROP.SOCIAL, st.needs.social);
  e.setDynamicProperty(PROP.THINK, Math.round(st.think));
  saveAct(e, st);
  saveMood(e, st);
  saveRel(e, st);
  saveMem(e, st);
  e.setDynamicProperty(PROP.VERSION, version);
}
