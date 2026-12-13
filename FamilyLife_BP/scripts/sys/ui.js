// Screens: the Family Phone (hub, family list, status, messages) and the person pages.
import { world, system } from "@minecraft/server";
import { ActionFormData, ModalFormData, FormCancelationReason } from "@minecraft/server-ui";
import { INDEPENDENCE, PERF, TUNING } from "../config.js";
import { TOPICS } from "../data/chat.js";
import { buildNotebook, buildMemoryPage } from "../brain/notebook.js";
import { sortEntries, directoryLabel, paginate, buildStatus } from "../brain/status.js";
import { hunger, tired, lonely } from "../brain/needs.js";
import { valid, nameOf, canEditSettings } from "./api.js";
import { loadState } from "./state.js";
import { getSettings, saveSettings } from "./settings.js";
import { sweepAll } from "./swap.js";
import { isAsleep } from "./beds.js";
import { noBedUntil } from "./sleep.js";
import { sendChat } from "./chat.js";
import * as registry from "./registry.js";

const lastOpen = new Map();

function sleepTicks(n) {
  return new Promise((resolve) => system.runTimeout(resolve, n));
}

// A form shown right after chat or another screen closes comes back as "UserBusy". Retry briefly.
async function showWithRetry(form, player, tries = 30) {
  for (let i = 0; i < tries; i++) {
    if (!valid(player)) return undefined;
    let res;
    try {
      res = await form.show(player);
    } catch {
      return undefined;
    }
    if (!res.canceled || res.cancelationReason !== FormCancelationReason.UserBusy) return res;
    await sleepTicks(5);
  }
  return undefined;
}

// Entry points ignore a second open within a moment (the game can report one tap twice).
function tooSoon(player) {
  const now = world.getAbsoluteTime();
  const last = lastOpen.get(player.id);
  lastOpen.set(player.id, now);
  return last !== undefined && now - last < TUNING.UI_COOLDOWN;
}

// Uses the structured form elements when this game version has them, plain text otherwise.
function addSections(form, sections) {
  const rich = typeof form.header === "function" && typeof form.label === "function" && typeof form.divider === "function";
  if (rich) {
    sections.forEach((s, i) => {
      form.header(s.header);
      for (const l of s.lines) form.label(l);
      if (i < sections.length - 1) form.divider();
    });
  } else {
    form.body(sections.map((s) => `§l${s.header}§r\n${s.lines.join("\n")}`).join("\n\n"));
  }
}

// Everyone currently loaded, with what the phone needs to show about them.
function gather(player) {
  const out = [];
  const now = world.getAbsoluteTime();
  let dimId = null;
  let pl = null;
  try {
    dimId = player.dimension.id;
    pl = player.location;
  } catch {
    /* player is mid-teleport */
  }
  for (const id of registry.ids()) {
    const e = registry.get(id);
    if (!e || !valid(e)) continue;
    const st = loadState(e);
    if (!st) continue;
    let dist = null;
    try {
      if (pl && e.dimension.id === dimId) {
        const l = e.location;
        dist = Math.hypot(l.x - pl.x, l.y - pl.y, l.z - pl.z);
      }
    } catch {
      /* unloaded */
    }
    out.push({
      entity: e,
      name: nameOf(e),
      mood: st.mood,
      asleep: isAsleep(e),
      hunger: hunger(st.needs, now),
      tired: tired(st.needs, now),
      lonely: lonely(st.needs, now),
      dist,
    });
  }
  return out;
}

// ---------------------------------------------------------------- the phone

export async function openHub(player) {
  if (!valid(player) || tooSoon(player)) return;
  await showHub(player);
}

async function showHub(player) {
  const people = gather(player);
  const form = new ActionFormData().title("§lFamily Phone");
  addSections(form, [
    { header: "Home", lines: [people.length === 0 ? "Nobody is around yet." : `${people.length} ${people.length === 1 ? "person" : "people"} loaded`] },
  ]);
  const actions = [];
  form.button("Family");
  actions.push(() => showDirectory(player, 0, "view"));
  form.button("Send a message");
  actions.push(() => showDirectory(player, 0, "message"));
  form.button("Family status");
  actions.push(() => showStatus(player));
  if (canEditSettings(player)) {
    form.button("Settings");
    actions.push(() => openSettings(player));
  }
  form.button("Close");
  const res = await showWithRetry(form, player);
  if (res && !res.canceled && res.selection !== undefined && actions[res.selection]) await actions[res.selection]();
}

async function showDirectory(player, page, mode) {
  const sorted = sortEntries(gather(player));
  const pg = paginate(sorted, page, 8);
  const form = new ActionFormData().title(mode === "message" ? "Send a message" : "Family");
  addSections(form, [
    {
      header: mode === "message" ? "Who do you want to message?" : "Everyone loaded, nearest first",
      lines: [sorted.length === 0 ? "Nobody is around right now." : `Page ${pg.page + 1} of ${pg.pages}`],
    },
  ]);
  const actions = [];
  for (const e of pg.items) {
    form.button(directoryLabel(e));
    actions.push(() => (mode === "message" ? showMessage(player, e.entity) : showNotebook(player, e.entity)));
  }
  if (pg.page > 0) {
    form.button("◀ Previous");
    actions.push(() => showDirectory(player, pg.page - 1, mode));
  }
  if (pg.page < pg.pages - 1) {
    form.button("Next ▶");
    actions.push(() => showDirectory(player, pg.page + 1, mode));
  }
  form.button("Back to phone");
  actions.push(() => showHub(player));
  const res = await showWithRetry(form, player);
  if (res && !res.canceled && res.selection !== undefined && actions[res.selection]) await actions[res.selection]();
}

async function showStatus(player) {
  const form = new ActionFormData().title("Family status");
  addSections(form, buildStatus(gather(player)));
  form.button("Back to phone");
  form.button("Close");
  const res = await showWithRetry(form, player);
  if (res && !res.canceled && res.selection === 0) await showHub(player);
}

// ---------------------------------------------------------------- one person

export async function openNotebook(player, entity) {
  if (!valid(player) || !valid(entity) || tooSoon(player)) return;
  await showNotebook(player, entity);
}

async function showNotebook(player, entity) {
  if (!valid(player) || !valid(entity)) return;
  const st = loadState(entity);
  if (!st) return;
  const now = world.getAbsoluteTime();
  const nb = buildNotebook(st, { now, playerId: player.id, asleep: isAsleep(entity), noBed: noBedUntil(entity.id) > now });
  const form = new ActionFormData().title(`§l${nameOf(entity)}`);
  addSections(form, nb.sections);
  form.button("Message");
  form.button("Memories");
  form.button("Close");
  const res = await showWithRetry(form, player);
  if (!res || res.canceled) return;
  if (res.selection === 0) await showMessage(player, entity);
  else if (res.selection === 1) await showMemories(player, entity);
}

async function showMemories(player, entity) {
  if (!valid(player) || !valid(entity)) return;
  const st = loadState(entity);
  if (!st) return;
  const lines = buildMemoryPage(st, { now: world.getAbsoluteTime() });
  const form = new ActionFormData().title(`${nameOf(entity)}'s memories`);
  addSections(form, [{ header: "Remembers", lines }]);
  form.button("Back");
  form.button("Close");
  const res = await showWithRetry(form, player);
  if (res && !res.canceled && res.selection === 0) await showNotebook(player, entity);
}

async function showMessage(player, entity) {
  if (!valid(player) || !valid(entity)) return;
  const form = new ModalFormData().title(`Message ${nameOf(entity)}`);
  form.textField("Type a message", "Say anything...", { defaultValue: "" });
  form.dropdown("...or pick a topic", TOPICS.map((t) => t.label), { defaultValueIndex: 0 });
  form.submitButton("Send");
  const res = await showWithRetry(form, player);
  if (!res || res.canceled || !res.formValues) return;
  const [text, topic] = res.formValues;
  sendChat(player, entity, typeof text === "string" ? text : "", Number(topic) || 0);
}

// ---------------------------------------------------------------- settings

export async function openSettings(player) {
  if (!valid(player)) return;
  if (!canEditSettings(player)) {
    player.sendMessage("§cOnly an operator can change Family Life settings.");
    return;
  }
  const s = getSettings();
  const form = new ModalFormData().title("Family Life: Settings");
  form.toggle("Replace villagers with family members", { defaultValue: s.swap });
  form.dropdown("How independent are they?", INDEPENDENCE.slice(), { defaultValueIndex: s.indep });
  form.toggle("Family cooks for themselves", { defaultValue: s.meals });
  form.dropdown("Performance", PERF.map((p) => p.name), { defaultValueIndex: s.perf });
  form.toggle("Swap existing villagers now", { defaultValue: false });
  form.submitButton("Save");
  const res = await showWithRetry(form, player);
  if (!res || res.canceled || !res.formValues) return;
  const [swap, indep, meals, perf, swapNow] = res.formValues;
  saveSettings({ swap: !!swap, indep: Number(indep) || 0, meals: !!meals, perf: Number(perf) || 0 });
  player.sendMessage("§eFamily Life: §rSettings saved.");
  if (swapNow && swap) {
    sweepAll();
    player.sendMessage("§eFamily Life: §rLooking for villagers to swap...");
  }
}
