// Builds lines from pieces (opener + core + closer) so a few hundred pieces
// give thousands of different replies. Pure: pass your own rng for tests.
import { D } from "../data/dialogue.js";
import { weighted, plainName } from "../util.js";

export function createMemo() {
  return { recent: [] };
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

export function todPeriod(tod) {
  if (tod >= 23000 || tod < 5000) return "morning";
  if (tod < 11500) return "day";
  if (tod < 14000) return "evening";
  return "night";
}

function fill(text, slots) {
  return text.replace(/\{(\w+)\}/g, (_, k) => (slots[k] !== undefined ? String(slots[k]) : ""));
}

function pickTopic(ctx, rng) {
  const mood = ctx.mood;
  const m = ctx.memories || {};
  const n = ctx.needs || {};
  const t = ctx.traits || {};
  const c = [];

  if (m.hurt) c.push({ w: mood === "angry" || mood === "scared" ? 10 : 4, v: { pool: D.memory.hurt, key: "mem.hurt" } });
  if (mood === "angry" || mood === "scared") return weighted(c, rng) ?? { pool: D.memory.hurt, key: "mem.hurt" };

  if (m.giftLiked) c.push({ w: 4, v: { pool: D.memory.giftLiked, key: "mem.liked", item: m.giftLiked.x } });
  if (m.giftDisliked) c.push({ w: 3, v: { pool: D.memory.giftDisliked, key: "mem.disliked", item: m.giftDisliked.x } });
  if (m.fed) c.push({ w: 3, v: { pool: D.memory.fed, key: "mem.fed", item: m.fed.x } });
  if (m.returnedDays) c.push({ w: 4, v: { pool: D.memory.returned, key: "mem.returned", days: m.returnedDays } });

  const boost = mood === "hungry" || mood === "tired" || mood === "lonely" ? 2 : 1;
  if (n.hunger >= 55) c.push({ w: 3 * boost, v: { pool: D.need.hungry, key: "need.hungry" } });
  if (n.tired >= 60) c.push({ w: 3 * boost, v: { pool: D.need.tired, key: "need.tired" } });
  if (n.lonely >= 55) c.push({ w: 3 * boost, v: { pool: D.need.lonely, key: "need.lonely" } });

  const period = todPeriod(ctx.tod ?? 0);
  c.push({ w: 2, v: { pool: D.time[period], key: `time.${period}` } });

  const traitPools = [
    ["curious", t.curiosity >= 65], ["diligent", t.diligence >= 65], ["social", t.social >= 65],
    ["shy", t.social <= 35], ["lazy", t.diligence <= 35], ["temper", t.temper >= 65], ["warm", t.warmth >= 65],
  ];
  for (const [name, on] of traitPools) if (on) c.push({ w: 1.5, v: { pool: D.trait[name], key: `trait.${name}` } });

  c.push({ w: 2, v: { pool: D.small, key: "small" } });
  return weighted(c, rng);
}

// intent: talk | idle | gift | hurt | greet_new | greet_return | complain_hungry | complain_tired | woken
// ctx: { name, playerName, mood, style, traits, tod, needs, memories, item, giftKind, wasHungry, days }
export function speak(intent, ctx, rng = Math.random, memo = createMemo()) {
  const slots = {
    name: ctx.name || "Someone",
    player: ctx.playerName || "friend",
    item: ctx.item ? plainName(ctx.item) : "that",
    days: ctx.days ?? 1,
  };
  const style = ctx.style || "neutral";
  const parts = [];
  const closer = (p) => {
    if (rng() < p) parts.push(choose(D.closer[style], `closer.${style}`, rng, memo));
  };

  switch (intent) {
    case "talk": {
      parts.push(choose(D.opener[ctx.mood] || D.opener.content, `opener.${ctx.mood}`, rng, memo));
      const topic = pickTopic(ctx, rng);
      if (topic.item) slots.item = plainName(topic.item);
      if (topic.days) slots.days = topic.days;
      parts.push(choose(topic.pool, topic.key, rng, memo));
      closer(0.45);
      break;
    }
    case "idle": {
      const topic = pickTopic({ ...ctx, mood: ctx.mood === "angry" || ctx.mood === "scared" ? "content" : ctx.mood }, rng);
      if (topic.item) slots.item = plainName(topic.item);
      if (topic.days) slots.days = topic.days;
      parts.push(choose(topic.pool, topic.key, rng, memo));
      closer(0.25);
      break;
    }
    case "gift": {
      const kind = ctx.giftKind === "liked" || ctx.giftKind === "disliked" || ctx.giftKind === "unknown" ? ctx.giftKind : "ok";
      parts.push(choose(D.gift[kind], `gift.${kind}`, rng, memo));
      if (kind !== "unknown" && kind !== "disliked" && ctx.wasHungry && rng() < 0.6) {
        parts.push(choose(D.gift.fedSuffix, "gift.fed", rng, memo));
      }
      if (kind === "liked") closer(0.25);
      break;
    }
    case "hurt":
      parts.push(choose(D.hurt[ctx.mood === "scared" ? "scared" : "angry"], `hurt.${ctx.mood}`, rng, memo));
      break;
    case "greet_new":
      parts.push(choose(D.greetNew, "greet.new", rng, memo));
      closer(0.3);
      break;
    case "greet_return": {
      const d = ctx.days ?? 1;
      const bucket = d >= 4 ? "long" : d >= 2 ? "mid" : "short";
      parts.push(choose(D.greetReturn[bucket], `greet.${bucket}`, rng, memo));
      closer(0.3);
      break;
    }
    case "complain_hungry":
      parts.push(choose(D.complain.hungry, "complain.hungry", rng, memo));
      break;
    case "complain_tired":
      parts.push(choose(D.complain.tired, "complain.tired", rng, memo));
      break;
    case "woken":
      parts.push(choose(D.woken, "woken", rng, memo));
      break;
    default:
      parts.push(choose(D.small, "small", rng, memo));
  }
  return fill(parts.join(" "), slots).replace(/\s{2,}/g, " ").trim();
}
