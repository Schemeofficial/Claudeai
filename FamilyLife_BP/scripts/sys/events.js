// Hooks every game event the add-on cares about into the right handler.
import { world, system, ItemStack } from "@minecraft/server";
import { ID, PLAYER_PROP } from "../config.js";
import { valid } from "./api.js";
import * as registry from "./registry.js";
import { handleFound, sweepAll, queueLength } from "./swap.js";
import { forgetEntity } from "./scheduler.js";
import { onInteract, onHurt, onDie, lastInteractTick } from "./interact.js";
import { openSettings, openHub } from "./ui.js";
import { forgetPlayer } from "./speech.js";
import { summary } from "./stats.js";
import { onReachedBed } from "./sleep.js";

function giveNotebook(player) {
  try {
    const cont = player.getComponent("minecraft:inventory")?.container;
    if (!cont) return false;
    return cont.addItem(new ItemStack(ID.NOTEBOOK, 1)) === undefined;
  } catch {
    return false;
  }
}

function onScriptEvent(ev) {
  const who = ev.sourceEntity && ev.sourceEntity.typeId === "minecraft:player" ? ev.sourceEntity : null;
  const reply = (text) => {
    if (who) who.sendMessage(text);
    else world.sendMessage(text);
  };
  switch (ev.id) {
    case "fl:give":
      if (who && !giveNotebook(who)) who.sendMessage("§cYour inventory is full.");
      break;
    case "fl:settings":
      if (who) openSettings(who);
      break;
    case "fl:swapnow":
      sweepAll();
      reply("§eFamily Life: §rLooking for villagers to swap...");
      break;
    case "fl:stats":
      for (const l of summary(registry.count(), queueLength())) reply(l);
      break;
    default:
      break;
  }
}

// Subscribe defensively: if one event is missing in some game version, the rest still work.
function sub(label, signal, cb, opts) {
  try {
    if (!signal || typeof signal.subscribe !== "function") {
      console.warn(`[FamilyLife] event "${label}" is not available in this game version`);
      return false;
    }
    if (opts) {
      try {
        signal.subscribe(cb, opts);
        return true;
      } catch {
        /* options not supported here; the handlers filter for themselves */
      }
    }
    signal.subscribe(cb);
    return true;
  } catch (err) {
    console.warn(`[FamilyLife] could not listen to "${label}": ${err}`);
    return false;
  }
}

export function registerEvents() {
  const ae = world.afterEvents;

  sub("entitySpawn", ae.entitySpawn, (ev) => handleFound(ev.entity));
  sub("entityLoad", ae.entityLoad, (ev) => handleFound(ev.entity));
  sub("entityRemove", ae.entityRemove, (ev) => forgetEntity(ev.removedEntityId));
  sub("entityDie", ae.entityDie, (ev) => onDie(ev));
  sub("entityHurt", ae.entityHurt, (ev) => onHurt(ev), { entityTypes: [ID.FAMILY] });
  sub(
    "dataDrivenEntityTrigger",
    ae.dataDrivenEntityTrigger,
    (ev) => {
      if (ev.eventId === "fl:reached_bed" && valid(ev.entity) && ev.entity.typeId === ID.FAMILY) onReachedBed(ev.entity);
    },
    { entityTypes: [ID.FAMILY], eventTypes: ["fl:reached_bed"] }
  );
  sub("playerInteractWithEntity", ae.playerInteractWithEntity, (ev) => onInteract(ev));

  // Using the phone in the air opens the hub (a tap on a person opens that person instead).
  sub("itemUse", ae.itemUse, (ev) => {
    const player = ev.source;
    if (!ev.itemStack || ev.itemStack.typeId !== ID.NOTEBOOK || !valid(player)) return;
    const at = world.getAbsoluteTime();
    system.runTimeout(() => {
      const last = lastInteractTick.get(player.id);
      if (last !== undefined && Math.abs(last - at) <= 3) return;
      openHub(player);
    }, 2);
  });

  sub("playerSpawn", ae.playerSpawn, (ev) => {
    if (!ev.initialSpawn) return;
    const player = ev.player;
    try {
      if (player.getDynamicProperty(PLAYER_PROP.KIT) === true) return;
    } catch {
      return;
    }
    system.runTimeout(() => {
      if (!valid(player)) return;
      if (giveNotebook(player)) {
        player.setDynamicProperty(PLAYER_PROP.KIT, true);
        player.sendMessage(
          "§eFamily Life: §rYou received a Family Phone. Tap a person with it to read their thoughts and message them, or use it in the air for the family list, status and settings."
        );
      }
    }, 40);
  });

  sub("playerLeave", ae.playerLeave, (ev) => forgetPlayer(ev.playerId));
  sub("scriptEventReceive", system.afterEvents && system.afterEvents.scriptEventReceive, onScriptEvent, { namespaces: ["fl"] });
}
