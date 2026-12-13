// Item knowledge for gifts and feeding. Keys are item ids without the "minecraft:" prefix.

// Nourishment: how many hunger points a food removes (0-100 scale).
export const FOODS = Object.freeze({
  bread: 30, apple: 15, baked_potato: 30, potato: 8, carrot: 12, golden_carrot: 40, beetroot: 8,
  melon_slice: 10, sweet_berries: 10, glow_berries: 10, cookie: 10, pumpkin_pie: 30, cake: 35,
  mushroom_stew: 35, rabbit_stew: 50, beetroot_soup: 30, suspicious_stew: 20, honey_bottle: 20,
  dried_kelp: 8, golden_apple: 40,
  cooked_beef: 45, cooked_porkchop: 45, cooked_chicken: 35, cooked_mutton: 40, cooked_rabbit: 35,
  cooked_salmon: 35, cooked_cod: 30,
  beef: 12, porkchop: 12, chicken: 10, mutton: 12, rabbit: 10, salmon: 10, cod: 8, tropical_fish: 5,
  rotten_flesh: 5, spider_eye: 4, poisonous_potato: 4, pufferfish: 3,
});

// Everyone finds these unpleasant.
export const UNIVERSAL_DISLIKES = Object.freeze([
  "rotten_flesh", "spider_eye", "poisonous_potato", "pufferfish",
  "beef", "porkchop", "chicken", "mutton", "rabbit", "salmon", "cod", "tropical_fish",
]);
const UNIVERSAL_SET = new Set(UNIVERSAL_DISLIKES);

export const FLOWERS = Object.freeze([
  "dandelion", "poppy", "blue_orchid", "allium", "azure_bluet", "red_tulip", "orange_tulip",
  "white_tulip", "pink_tulip", "oxeye_daisy", "cornflower", "lily_of_the_valley", "sunflower",
  "lilac", "rose_bush", "peony",
]);
const FLOWER_SET = new Set(FLOWERS);

export const TREASURES = Object.freeze([
  "emerald", "diamond", "gold_ingot", "lapis_lazuli", "amethyst_shard", "book", "writable_book",
]);
const TREASURE_SET = new Set(TREASURES);

// What a person can randomly come to love or personally dislike.
export const LIKE_POOL = Object.freeze([
  "bread", "apple", "baked_potato", "golden_carrot", "melon_slice", "sweet_berries", "cookie",
  "pumpkin_pie", "cake", "rabbit_stew", "honey_bottle", "cooked_beef", "cooked_porkchop",
  "cooked_chicken", "cooked_salmon",
  ...FLOWERS,
  "emerald", "amethyst_shard", "book",
]);

export const DISLIKE_POOL = Object.freeze([
  "dried_kelp", "beetroot", "beetroot_soup", "suspicious_stew", "mushroom_stew",
  "cooked_cod", "melon_slice", "sweet_berries", "potato", "carrot",
]);

export function itemKey(typeId) {
  return typeof typeId === "string" ? typeId.replace(/^minecraft:/, "") : "";
}

export function isUniversalDislike(key) {
  return UNIVERSAL_SET.has(key);
}

// -> { kind: "food" | "flower" | "treasure" | "unknown", key, nourish }
export function classifyItem(typeId) {
  const key = itemKey(typeId);
  if (!key) return { kind: "unknown", key: "", nourish: 0 };
  if (Object.prototype.hasOwnProperty.call(FOODS, key)) {
    return { kind: "food", key, nourish: FOODS[key] };
  }
  if (FLOWER_SET.has(key)) return { kind: "flower", key, nourish: 0 };
  if (TREASURE_SET.has(key)) return { kind: "treasure", key, nourish: 0 };
  return { kind: "unknown", key, nourish: 0 };
}
