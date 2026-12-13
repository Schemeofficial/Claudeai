// Family Life: shared constants. Pure data, no game imports.

export const ID = Object.freeze({
  FAMILY: "fl:family_member",
  NOTEBOOK: "fl:family_notebook",
});

// Vanilla villager type ids that get swapped for family members.
export const VILLAGER_TYPES = Object.freeze(["minecraft:villager_v2", "minecraft:villager"]);
export const DIMENSIONS = Object.freeze(["overworld", "nether", "the_end"]);

// Tag that exempts a villager from the swap (/tag @e[type=villager,c=1] add fl_keep).
export const KEEP_TAG = "fl_keep";

export const BED_BLOCK = "minecraft:bed";

export const TIME = Object.freeze({
  DAY: 24000,
  NIGHT_START: 13000,
  NIGHT_END: 23000,
});

// Dynamic property keys stored on each family member.
export const PROP = Object.freeze({
  VERSION: "fl:v",
  SEX: "fl:sex",
  STAGE: "fl:stage",
  TRAITS: "fl:traits",
  TASTE: "fl:taste",
  ATE: "fl:ate",
  AWAKE: "fl:awake",
  SOCIAL: "fl:social",
  THINK: "fl:think",
  ACT: "fl:act",
  ACT_AT: "fl:act_at",
  MOOD: "fl:mood",
  WHY: "fl:why",
  REL: "fl:rel",
  MEM: "fl:mem",
});

// World-level settings keys.
export const WORLD_PROP = Object.freeze({
  SWAP: "fl:s_swap",
  INDEP: "fl:s_indep",
  MEALS: "fl:s_meals",
  PERF: "fl:s_perf",
});

// Player-level key: has the starter notebook been handed out?
export const PLAYER_PROP = Object.freeze({ KIT: "fl:kit" });

export const DEFAULT_SETTINGS = Object.freeze({ swap: true, indep: 1, meals: true, perf: 0 });

export const INDEPENDENCE = Object.freeze([
  "Gentle: daily routines only",
  "Medium: greets you, notices, chats",
  "High: speaks up on their own",
]);

// Performance profiles: how many family members may think per scheduler step,
// the time budget per step in ms, and a multiplier on the think cadence.
export const PERF = Object.freeze([
  Object.freeze({ name: "Balanced", perStep: 4, budgetMs: 1, cadence: 1 }),
  Object.freeze({ name: "Light (older phones)", perStep: 2, budgetMs: 1, cadence: 2 }),
  Object.freeze({ name: "Rich (strong devices)", perStep: 8, budgetMs: 2, cadence: 0.5 }),
]);

// Which skin_id range belongs to which model. Matches the resource pack.
export const LOOKS = Object.freeze({
  man: Object.freeze({ from: 0, count: 9 }),
  woman: Object.freeze({ from: 9, count: 9 }),
  boy: Object.freeze({ from: 18, count: 2 }),
  girl: Object.freeze({ from: 20, count: 2 }),
});

export const TUNING = Object.freeze({
  SCHEMA: 1,
  STEP_TICKS: 2,
  NEAR_DIST: 32,
  MID_DIST: 64,
  THINK_NEAR: 80,
  THINK_MID: 240,
  THINK_FAR: 800,
  CATCHUP_MIN: 2400,
  HUNGER_FULL: 24000,
  TIRED_FULL: 20000,
  SOCIAL_FULL: 72000,
  MEAL_POINTS: 45,
  MEMORY_CAP: 20,
  REL_CAP: 8,
  ABSENCE_TICKS: 24000,
  PRESENCE_DIST: 10,
  GREET_DIST: 10,
  ATTENTIVE_DIST: 6,
  ATTENTIVE_TICKS: 240,
  ATTENTIVE_COOLDOWN: 600,
  WAKE_GRACE: 600,
  SEEK_TIMEOUT: 500,
  NOBED_BACKOFF: 3000,
  BED_SCAN_NEAR: 2,
  BED_SCAN_WIDE: 10,
  BED_TOP: 0.5625,
  LYING_YAW_OFFSET: 0,
  TALK_COOLDOWN: 30,
  UI_COOLDOWN: 10,
  AMBIENT_GAP_MED: 2400,
  AMBIENT_GAP_HIGH: 1200,
  PLAYER_AMBIENT_GAP: 400,
  COMPLAIN_GAP: 7200,
  SLEEP_RATE_BED: 2,
  SLEEP_RATE_REST: 0.5,
  SWAP_MAX_RETRY: 3,
});
