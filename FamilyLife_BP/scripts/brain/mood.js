export const MOODS = Object.freeze({
  content: { label: "Content", color: "§7" },
  happy: { label: "Happy", color: "§a" },
  delighted: { label: "Delighted", color: "§d" },
  hungry: { label: "Hungry", color: "§6" },
  tired: { label: "Tired", color: "§9" },
  lonely: { label: "Lonely", color: "§b" },
  grumpy: { label: "Grumpy", color: "§e" },
  scared: { label: "Scared", color: "§5" },
  angry: { label: "Angry", color: "§c" },
});

// i: { hunger, tired, lonely, affection, warmth, temper, hurtAgo, likedAgo }
// hurtAgo / likedAgo / insultAgo are ticks since the event, or null if it never happened.
// An apology after a hurt is handled by the caller (it passes hurtAgo = null).
export function computeMood(i) {
  if (i.hurtAgo !== null && i.hurtAgo < 3000) {
    return i.temper >= 55
      ? { id: "angry", why: "You hurt them a moment ago." }
      : { id: "scared", why: "You hurt them and they are frightened." };
  }
  if (i.insultAgo !== undefined && i.insultAgo !== null && i.insultAgo < 2400) {
    return { id: "grumpy", why: "You said something unkind." };
  }
  if (i.hunger >= 85) return { id: "hungry", why: "They have not eaten in a long while." };
  if (i.tired >= 85) return { id: "tired", why: "They are worn out." };
  if (i.likedAgo !== null && i.likedAgo < 2400) {
    return { id: "delighted", why: "You gave them something they love." };
  }
  if (i.lonely >= 80) return { id: "lonely", why: "They have been alone for too long." };
  if (i.hunger >= 70) return { id: "hungry", why: "Their stomach is growling." };
  if (i.tired >= 70) return { id: "tired", why: "They are getting sleepy." };
  if (i.temper >= 70 && (i.hunger >= 50 || i.tired >= 50)) {
    return { id: "grumpy", why: "A short temper and a rough day." };
  }
  if (i.hunger >= 50 && i.tired >= 50) return { id: "grumpy", why: "Hungry and tired at once." };
  if (i.lonely >= 60) return { id: "lonely", why: "They miss company." };
  if (i.affection >= 35 || (i.warmth >= 65 && i.affection >= 10)) {
    return { id: "happy", why: "They are fond of you." };
  }
  return { id: "content", why: "Nothing is bothering them." };
}
