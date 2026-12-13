// Understanding a typed message (English plus some Tagalog), and answering it. Pure.
import { C } from "../data/chat.js";
import { MOODS } from "./mood.js";
import { D } from "../data/dialogue.js";
import { plainName } from "../util.js";
import { createMemo } from "./dialogue.js";

// Order matters only for ties: earlier rules win.
const RULES = [
  { id: "sorry", w: 3, words: ["sorry", "apologize", "apologise", "forgive me", "forgive", "my bad", "pasensya", "pasensiya", "patawad", "patawarin"] },
  { id: "insult", w: 3, words: ["stupid", "idiot", "ugly", "hate you", "dumb", "shut up", "useless", "annoying", "loser", "tanga", "bobo", "pangit", "ang pangit", "ayoko sayo", "inis ako sayo"] },
  { id: "love", w: 3, words: ["love you", "i love", "i like you", "miss you", "care about you", "mahal kita", "namimiss kita", "gusto kita", "mahal"] },
  { id: "name", w: 3, words: ["your name", "who are you", "whats your name", "sino ka", "anong pangalan", "ano pangalan mo", "ano pangalan"] },
  { id: "howareyou", w: 3, words: ["how are you", "how are u", "howre you", "how do you feel", "you ok", "you okay", "are you okay", "how you doing", "hows it going", "how is it going", "kumusta ka", "kamusta ka", "okay ka lang", "ok ka lang", "kumusta", "kamusta"] },
  { id: "thanks", w: 2, words: ["thank", "thanks", "thx", "appreciate", "salamat", "maraming salamat"] },
  { id: "goodnight", w: 3, words: ["goodnight", "good night", "sleep well", "sweet dreams", "sleep tight", "matulog ka na", "tulog na"] },
  { id: "bye", w: 2, words: ["bye", "goodbye", "see you", "see ya", "take care", "paalam", "ingat ka", "ingat"] },
  { id: "compliment", w: 2, words: ["pretty", "beautiful", "handsome", "smart", "kind", "nice", "great", "amazing", "awesome", "good job", "well done", "cool", "talented", "wonderful", "lovely", "ganda", "maganda", "gwapo", "guwapo", "galing", "magaling", "mabait"] },
  { id: "day", w: 2, words: ["your day", "what did you do", "what are you doing", "whats up", "what have you been up", "anong ginagawa mo", "ano ginagawa mo", "ano balita"] },
  { id: "favorite", w: 2, words: ["favorite", "favourite", "what do you like", "what do you love", "what do you want", "gift", "present", "paborito", "gusto mo", "ano gusto mo", "anong gusto mo"] },
  { id: "hungry", w: 2, words: ["hungry", "eat", "eaten", "food", "lunch", "dinner", "breakfast", "meal", "gutom", "kain", "kumain", "nakakain"] },
  { id: "tired", w: 2, words: ["tired", "sleepy", "sleep", "rest", "nap", "exhausted", "antok", "pagod", "tulog", "inaantok"] },
  { id: "joke", w: 2, words: ["joke", "funny", "laugh", "make me laugh", "patawa", "biro", "tawa"] },
  { id: "help", w: 1, words: ["help", "follow me", "come with me", "come here", "tulong", "halika", "sama ka"] },
  { id: "greet", w: 1, words: ["hi", "hello", "hey", "hiya", "yo", "sup", "good morning", "good afternoon", "good evening", "magandang umaga", "magandang hapon", "magandang gabi", "uy", "oy", "musta"] },
];

export function normalize(text) {
  return ` ${String(text || "")
    .toLowerCase()
    .replace(/['\u2019`]/g, "")
    .replace(/[^a-z0-9\u00f1]+/g, " ")
    .trim()} `;
}

// -> intent id, or "unknown" for text we do not understand, or "empty".
export function classify(text) {
  const t = normalize(text);
  if (t.trim() === "") return "empty";
  let best = null;
  let bestScore = 0;
  for (const rule of RULES) {
    let hits = 0;
    for (const w of rule.words) if (t.includes(` ${normalize(w).trim()} `)) hits++;
    const score = hits * rule.w;
    if (score > bestScore) {
      best = rule.id;
      bestScore = score;
    }
  }
  return best || "unknown";
}

// What a message does to the relationship. ctx: { aff, fam, sinceTalk, hurtRecent, warm, social }
export function chatEffect(intent, ctx) {
  const fresh = ctx.sinceTalk > 2400;
  switch (intent) {
    case "greet": return { aff: fresh ? 0.3 : 0, comfort: 5 };
    case "howareyou": return { aff: 0.8, comfort: 10 };
    case "day": return { aff: 0.5, comfort: 8 };
    case "thanks": return { aff: 0.8, comfort: 3 };
    case "compliment": return { aff: fresh ? 1.5 : 0.3, comfort: 3 };
    case "love":
      if (ctx.aff >= 30) return { aff: 2, comfort: 15 };
      if (ctx.aff >= 10) return { aff: 0.5, comfort: 5 };
      return { aff: -0.5, comfort: 0 };
    case "sorry":
      return ctx.hurtRecent ? { aff: 4, comfort: 5, apology: true } : { aff: 0.5, comfort: 0 };
    case "insult": return { aff: -4, comfort: 0, insult: true };
    case "joke": return { aff: ctx.warm >= 50 || ctx.social >= 50 ? 1 : 0.2, comfort: 8 };
    case "favorite": return { aff: 0.5, comfort: 5 };
    case "goodnight": return { aff: 0.5, comfort: 3 };
    case "bye": return { aff: 0.2, comfort: 0 };
    case "name": return { aff: 0.3, comfort: 3 };
    case "hungry":
    case "tired": return { aff: 0.3, comfort: 3 };
    default: return { aff: 0, comfort: 0 };
  }
}

function choose(pool, key, rng, memo) {
  const fresh = [];
  for (let i = 0; i < pool.length; i++) if (!memo.recent.includes(`${key}:${i}`)) fresh.push(i);
  const list = fresh.length > 0 ? fresh : pool.map((_, i) => i);
  const i = list[Math.floor(rng() * list.length)];
  memo.recent.push(`${key}:${i}`);
  if (memo.recent.length > 24) memo.recent.shift();
  return pool[i];
}

function closeness(fam, aff) {
  if (fam >= 40 && aff >= 25) return "close";
  if (fam >= 8 || aff >= 10) return "friendly";
  return "stranger";
}

// ctx: { name, playerName, mood, style, traits, fam, aff, needs:{hunger,tired}, likes, hurtRecent }
export function reply(intent, ctx, rng = Math.random, memo = createMemo()) {
  const style = ctx.style || "neutral";
  const mood = ctx.mood || "content";
  const slots = { name: ctx.name || "Someone", player: ctx.playerName || "friend", item: "that" };
  const parts = [];
  const pick = (pool, key) => parts.push(choose(pool, key, rng, memo));
  const upset = mood === "angry" || mood === "scared";

  if (upset && intent !== "sorry" && intent !== "insult") {
    pick(C.coldShoulder[mood], `cold.${mood}`);
  } else {
    // Sometimes their mood colours the start of the reply.
    if (!upset && mood !== "content" && mood !== "happy" && intent !== "howareyou" && intent !== "sorry" && intent !== "insult" && rng() < 0.25) {
      pick(D.opener[mood] || D.opener.content, `opener.${mood}`);
    }
    switch (intent) {
      case "greet": pick(C.greet[style], `greet.${style}`); break;
      case "howareyou": pick(C.howareyou[MOODS[mood] ? mood : "content"], `how.${mood}`); break;
      case "day": pick(C.day, "day"); break;
      case "thanks": pick(C.thanks[style], `thanks.${style}`); break;
      case "love": pick(C.love[closeness(ctx.fam, ctx.aff)], `love.${closeness(ctx.fam, ctx.aff)}`); break;
      case "sorry":
        if (ctx.hurtRecent) pick(C.sorry.forgive[style], `sorry.${style}`);
        else pick(C.sorry.nothing, "sorry.none");
        break;
      case "compliment": pick(C.compliment[style], `comp.${style}`); break;
      case "insult": pick(C.insult[style], `insult.${style}`); break;
      case "hungry": pick(ctx.needs && ctx.needs.hunger >= 55 ? C.hungry.yes : C.hungry.no, "hungry"); break;
      case "tired": pick(ctx.needs && ctx.needs.tired >= 60 ? C.tired.yes : C.tired.no, "tired"); break;
      case "goodnight": pick(C.goodnight[style], `night.${style}`); break;
      case "bye": pick(C.bye[style], `bye.${style}`); break;
      case "name": pick(C.name, "name"); break;
      case "favorite": {
        const likes = ctx.likes && ctx.likes.length > 0 ? ctx.likes : ["a quiet day"];
        slots.item = plainName(likes[Math.floor(rng() * likes.length)]);
        pick(C.favorite, "fav");
        break;
      }
      case "joke": {
        const warmLaugh = (ctx.traits ? ctx.traits.warmth : 50) >= 50 || (ctx.traits ? ctx.traits.social : 50) >= 50;
        pick(warmLaugh ? C.joke.laugh : C.joke.groan, warmLaugh ? "joke.laugh" : "joke.groan");
        break;
      }
      case "help": pick(C.help, "help"); break;
      default: pick(C.unknown, "unknown");
    }
    const known = intent !== "unknown" && intent !== "insult" && intent !== "sorry";
    if (known && !upset && rng() < 0.35) {
      const c = closeness(ctx.fam, ctx.aff);
      pick(C.tail[c], `tail.${c}`);
    }
  }
  return parts
    .join(" ")
    .replace(/\{(\w+)\}/g, (_, k) => (slots[k] !== undefined ? String(slots[k]) : ""))
    .replace(/\s{2,}/g, " ")
    .trim();
}
