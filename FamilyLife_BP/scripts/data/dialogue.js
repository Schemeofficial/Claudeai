// All scripted lines live here so they can grow without touching code.
// Slots: {name} the speaker, {player} the person spoken to, {item} an item, {days} a day count.

export const D = Object.freeze({
  opener: {
    content: ["Hm?", "Oh, hello.", "Hey there.", "Good to see you."],
    happy: ["Oh! Hi, {player}!", "There you are!", "I was hoping you'd stop by.", "Hey, {player}! You look well."],
    delighted: [
      "You have no idea how happy I am right now!", "This is the best day!",
      "Ha! I can't stop smiling.", "Oh, {player}, you're the best.",
    ],
    hungry: [
      "Ugh, my stomach is growling.", "Hi... sorry, I'm starving.", "Hey. Got anything to eat?",
      "I can't think straight, I'm so hungry.",
    ],
    tired: [
      "*yawns* Oh, hi.", "I'm so tired, {player}.", "Mm... hello. I can barely keep my eyes open.",
      "Sorry, I'm running on fumes.",
    ],
    lonely: [
      "Oh, {player}... I'm glad you're here.", "It's been so quiet lately.",
      "I've missed having someone to talk to.", "Finally, a friendly face.",
    ],
    grumpy: ["What is it?", "Not the best time, {player}.", "Hmph.", "Ugh, what now?"],
    scared: [
      "P-please don't hurt me again.", "I... I don't feel safe around you right now.",
      "Keep your distance, please.", "Are you going to swing at me again?",
    ],
    angry: [
      "You've got some nerve.", "Don't you dare come near me.", "I haven't forgotten what you did.",
      "Back off, {player}!",
    ],
  },

  time: {
    morning: [
      "The morning light is lovely today.", "A new day. Anything could happen.",
      "Smells like breakfast somewhere. Or maybe I'm just hungry.",
    ],
    day: [
      "It's a good day for getting things done.", "The sun's high. Perfect time to stretch your legs.",
      "I could use a little shade, honestly.",
    ],
    evening: [
      "The sky's turning colors again.", "Evenings like this make me want to sit and do nothing at all.",
      "We should think about heading home soon.",
    ],
    night: [
      "It's late. Shouldn't you be resting?", "The stars are out. I don't mind the quiet.",
      "Watch out for monsters out there.",
    ],
  },

  need: {
    hungry: [
      "I could really use a bite to eat.", "If you happen to have some bread or an apple...",
      "Not to be rude, but I'm famished.",
    ],
    tired: [
      "I think I need to lie down soon.", "My eyelids feel like stone.",
      "I'd trade a diamond for a nap right now.",
    ],
    lonely: [
      "It gets quiet when you're away.", "I like it when you stop by. Don't stay away too long.",
      "I talk to myself a lot when you're gone, you know.",
    ],
  },

  memory: {
    giftLiked: [
      "I still think about the {item} you gave me. Thank you.",
      "That {item}... best surprise I've had in a while.",
      "You remembered what I like. That meant something.",
    ],
    giftDisliked: [
      "About that {item}... let's not do that again.",
      "I'm still trying to forget that {item}.",
      "Please, no more {item}.",
    ],
    fed: [
      "Thanks for the {item} earlier. I won't forget it.",
      "You fed me when I needed it most.",
      "I haven't forgotten your kindness with the {item}.",
    ],
    hurt: [
      "You hurt me. I haven't forgotten.", "I'm still sore about earlier.",
      "I'm trying to forgive you. It's not easy.",
    ],
    returned: [
      "You were gone {days} days. I counted.", "It's been {days} days since I last saw you!",
      "I wondered where you were these {days} days.",
    ],
  },

  small: [
    "Do you ever wonder who built the first village?", "Funny how a quiet day can feel so full.",
    "I've been thinking about planting something by the house.", "Sometimes I just like watching the clouds.",
    "Have you noticed how everyone seems to know each other here?",
    "There's something comforting about a warm bed and a roof.", "I keep meaning to organize my things.",
    "Do you ever think about what's beyond the mountains?", "I made up a little song today. It's not very good.",
    "The days feel shorter than they used to.", "I wonder what the neighbors are cooking tonight.",
    "I counted the stars last night. I lost track around forty.",
  ],

  trait: {
    curious: ["Ever dig so deep you hear something hum back?", "I want to see what's past the next hill."],
    diligent: ["So much to do, so little daylight.", "A tidy home makes a tidy mind."],
    social: ["I love it when the whole family sits together.", "Let's gather everyone for a meal sometime."],
    shy: ["Honestly, I prefer quiet. But you're easy to talk to.", "Crowds make me tired. This is nice."],
    lazy: ["Chores can wait. Naps can't.", "Five more minutes of rest never hurt anyone."],
    temper: ["Don't get me started on creepers.", "I swear, if one more zombie wanders by..."],
    warm: ["I hope you're taking care of yourself.", "You can always tell me what's on your mind."],
  },

  closer: {
    warm: ["Take care of yourself, okay?", "I'm always glad to see you.", "Come by again soon.", "Stay safe out there."],
    neutral: ["Anyway.", "That's all, I suppose.", "Well, back to it.", "Let's leave it at that."],
    cold: ["Don't make a big deal of it.", "Whatever. Moving on.", "Hmph. That's enough talking.", "Don't read into it."],
  },

  gift: {
    liked: [
      "{item}?! You remembered! Thank you!", "Oh, my favorite: {item}! You're wonderful.",
      "I love {item}. How did you know?", "This is perfect. Thank you, {player}.",
    ],
    ok: [
      "Thank you for the {item}.", "Oh, {item}. That's kind of you.",
      "I'll make good use of it.", "Much appreciated.",
    ],
    disliked: [
      "Er... {item}? Not my favorite.", "I'd rather not take the {item}, to be honest.",
      "Is that supposed to be a gift? Ugh.", "Please... not {item}.",
    ],
    fedSuffix: ["That really hit the spot.", "I feel so much better now.", "My stomach thanks you."],
    unknown: [
      "I'm not sure what to do with that.", "That's... interesting. I'll pass for now.",
      "Hm, I don't think that's for me.", "Where did you even find that?",
    ],
  },

  hurt: {
    angry: ["Ow! What is wrong with you?!", "Hit me again and see what happens!", "That hurt, {player}!"],
    scared: ["Ow! P-please stop!", "Why did you do that?!", "Don't hurt me!"],
  },

  greetNew: [
    "Oh, hello! I'm {name}. Nice to meet you.", "Hi there. I'm {name}. I don't think we've met.",
    "You must be new around here. I'm {name}.", "Hello! {name}, at your service.",
  ],

  greetReturn: {
    short: ["Back again already? Good.", "Oh, there you are, {player}.", "Good to see you again."],
    mid: [
      "{days} days! Where have you been?", "You were gone {days} days. I noticed.",
      "Welcome back. I was starting to worry.",
    ],
    long: [
      "{days} days... I thought you'd forgotten about us.", "Is that really you? It's been {days} days!",
      "I almost gave up waiting. Welcome back.",
    ],
  },

  complain: {
    hungry: [
      "I'm really hungry, {player}.", "Is there any food around? I'm famished.",
      "My stomach's been growling for ages.", "Could you spare a bite?", "I haven't eaten in so long.",
    ],
    tired: [
      "I really need to rest.", "I can barely stand, {player}.", "I think I need to sleep.",
      "I'm exhausted.", "Is it bedtime yet?",
    ],
  },

  woken: [
    "Mmh... five more minutes...", "Huh? What? Is it morning?", "Why... why are you poking me?",
    "*groggy mumbling*",
  ],
});
