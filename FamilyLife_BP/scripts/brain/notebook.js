// Turns a person's state into the text shown in the Family Notebook. Pure.
import { MOODS } from "./mood.js";
import { traitWords } from "./traits.js";
import { ACT_LABEL } from "./decide.js";
import { hunger, tired, lonely } from "./needs.js";
import { describeMemory } from "./memory.js";
import { getRel, affectionLabel, familiarityLabel } from "./relations.js";
import { bar, joinList, plainName, round1 } from "../util.js";

export function stageLabel(st) {
  if (st.stage === "child") return st.sex === "m" ? "Boy" : "Girl";
  return st.sex === "m" ? "Man" : "Woman";
}

// ctx: { now, playerId, asleep, noBed }
export function buildNotebook(st, ctx) {
  const now = ctx.now;
  const words = traitWords(st.traits);
  const mood = MOODS[st.mood] || MOODS.content;
  const rel = getRel(st.rel, ctx.playerId);
  const met = rel.seen > 0;

  const sections = [];
  sections.push({
    header: "About",
    lines: [
      `${stageLabel(st)}`,
      `Personality: ${words.length ? joinList(words) : "well-balanced"}`,
      `Mood: ${mood.color}${mood.label}§r${st.why ? ` (${st.why})` : ""}`,
    ],
  });
  sections.push({
    header: "Needs",
    lines: [
      `Fullness  ${bar(100 - hunger(st.needs, now))}`,
      `Energy    ${bar(100 - tired(st.needs, now))}`,
      `Company   ${bar(100 - lonely(st.needs, now))}`,
    ],
  });
  sections.push({
    header: "Feelings about you",
    lines: met
      ? [
          `${affectionLabel(rel.a)} (${rel.a >= 0 ? "+" : ""}${round1(rel.a)})`,
          `${familiarityLabel(rel.f)} (${Math.round(rel.f)}%)`,
        ]
      : ["You have not really met yet."],
  });
  const likes = st.taste.likes.map(plainName);
  const dislikes = st.taste.dislikes.map(plainName);
  sections.push({
    header: "Tastes",
    lines: [
      `Loves: ${likes.length ? joinList(likes) : "unknown"}`,
      `Dislikes: ${dislikes.length ? joinList(dislikes) : "unknown"}`,
      "Like everyone, they hate rotten food and raw meat.",
    ],
  });
  const right = [];
  if (st.act === "s") right.push(ctx.asleep ? "Sleeping" : "Heading to bed");
  else right.push(ACT_LABEL[st.act] || ACT_LABEL.r);
  if (ctx.noBed && st.act !== "s") right.push("There is no free bed nearby, so they are staying up.");
  sections.push({ header: "Right now", lines: right });
  return { sections };
}

export function buildMemoryPage(st, ctx, limit = 12) {
  const items = st.mem
    .slice()
    .sort((a, b) => b.t - a.t)
    .slice(0, limit)
    .map((m) => describeMemory(m, ctx.now));
  return items.length > 0 ? items : ["Nothing memorable has happened yet."];
}
