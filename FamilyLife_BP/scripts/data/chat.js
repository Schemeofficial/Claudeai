// Lines for typed and picked messages (the Family Phone). Slots: {name} {player} {item}.
// Each intent has warm / neutral / cold versions, so the same message gets a different reply
// from a kind person and a prickly one.

export const C = Object.freeze({
  greet: {
    warm: ["Hi, {player}! So nice to hear from you.", "Hello! You made my day.", "Hey you! I was just thinking about you."],
    neutral: ["Hello.", "Hi there.", "Oh, hey."],
    cold: ["...Yes?", "What do you want?", "Hm. Hello, I suppose."],
  },

  // "How are you?" is answered according to their mood right now.
  howareyou: {
    content: ["I'm doing alright. Nothing to complain about.", "Pretty calm today, thanks for asking.", "Fine. Just taking it easy."],
    happy: ["Really good, actually! Thanks for asking.", "I'm in a great mood today!", "Happy! It's a good day."],
    delighted: ["Over the moon! I can't stop grinning.", "Wonderful! Better than I've been in days!", "Ask me later and I'll still be smiling."],
    hungry: ["Honestly? Starving.", "My stomach is doing most of the talking right now.", "Hungry. Very, very hungry."],
    tired: ["Exhausted. I could sleep standing up.", "Tired, if I'm honest.", "I need a bed, and soon."],
    lonely: ["A little lonely. It's nice that you asked.", "Quiet. Too quiet, to be honest.", "Better now that you're talking to me."],
    grumpy: ["Not great.", "Cranky. Don't take it personally.", "I've had better days."],
    scared: ["Shaken up, to be honest.", "Not good. I'm still afraid.", "I don't feel safe right now."],
    angry: ["How do you think I am?!", "Angry. Still.", "Not talking about it."],
  },

  day: [
    "Same as always: wandering, thinking, getting hungry.", "Not much. Walked around, watched the clouds.",
    "I've been keeping busy. You?", "Quiet, mostly. I like quiet days.", "I tidied up a bit and daydreamed a lot.",
    "Just the usual routine. It's comforting, really.",
  ],

  thanks: {
    warm: ["You're very welcome!", "Anytime, {player}. Truly.", "It was my pleasure."],
    neutral: ["No problem.", "Sure thing.", "Don't mention it."],
    cold: ["Yes, well. Fine.", "Mm. Okay.", "You don't have to thank me."],
  },

  love: {
    close: ["I... feel the same way. More than I say.", "You mean a lot to me, {player}.", "That made my heart skip."],
    friendly: ["That's very sweet of you.", "Aw. I like you too, as a friend.", "You're sweet. I'm blushing."],
    stranger: ["That's... awfully sudden.", "We've barely talked, {player}!", "Uh. Let's get to know each other first."],
  },

  sorry: {
    forgive: {
      warm: ["Okay. Thank you for saying it. I forgive you.", "It means a lot that you apologised.", "I accept your apology."],
      neutral: ["Fine. Just don't do it again.", "Apology accepted. Mostly.", "I'll think about it."],
      cold: ["Words are cheap.", "Hmph. We'll see.", "Don't think one 'sorry' fixes everything."],
    },
    nothing: ["Sorry for what? You haven't done anything.", "No need to apologise, {player}.", "Huh? Okay, but I'm not sure what for."],
  },

  compliment: {
    warm: ["Oh stop it, you're making me blush!", "That's so kind of you to say.", "You're sweet. Thank you!"],
    neutral: ["Thanks. I appreciate it.", "Hm. Thank you.", "That's nice to hear."],
    cold: ["Flattery won't get you far.", "I know.", "...Thanks, I guess."],
  },

  insult: {
    warm: ["That really hurt, {player}.", "Why would you say that to me?", "I didn't expect that from you."],
    neutral: ["That wasn't nice.", "Wow. Okay.", "Is that what you think of me?"],
    cold: ["Say that again and see what happens.", "Get lost.", "You're not exactly a delight yourself."],
  },

  hungry: {
    yes: ["Now that you mention it, yes. Do you have any food?", "Starving, actually.", "I could really use a meal."],
    no: ["I'm all right, thanks. I've eaten.", "Not hungry right now.", "I had something earlier, thank you."],
  },

  tired: {
    yes: ["Very. I'm longing for a bed.", "I could sleep for a week.", "Yes... I should lie down soon."],
    no: ["Not at all, I feel well rested.", "I'm wide awake.", "No, I slept well."],
  },

  goodnight: {
    warm: ["Goodnight, {player}. Sleep well!", "Sweet dreams. See you tomorrow.", "Night night! Rest up."],
    neutral: ["Goodnight.", "Sleep well.", "See you in the morning."],
    cold: ["Mm. Goodnight.", "Yes, yes. Goodnight.", "Fine. Goodnight."],
  },

  bye: {
    warm: ["Bye! Come back soon.", "Take care out there!", "Stay safe, {player}."],
    neutral: ["See you.", "Bye.", "Later."],
    cold: ["Finally.", "Bye.", "Don't let the door hit you."],
  },

  name: ["I'm {name}. Did you forget already?", "It's {name}.", "{name}. Nice to hear from you."],

  favorite: [
    "I really like {item}. Just saying.", "If you're asking about gifts... {item} would make me happy.",
    "{item}. Definitely {item}.",
  ],

  joke: {
    laugh: ["Ha! That was actually good.", "Hahaha, okay, that got me.", "I'm laughing. Don't tell anyone."],
    groan: ["...That was terrible.", "Please never tell that one again.", "I've heard better from a creeper."],
  },

  help: [
    "I'd love to help, but I can't do that yet.", "Maybe someday. For now I can only chat and look after myself.",
    "Sorry, that's beyond me for now.",
  ],

  unknown: [
    "Hm? I didn't quite catch that.", "I'm not sure what you mean.", "Could you say that another way?",
    "Sorry, I got lost there. You could ask how I am, or what I like.", "You can say hello, ask about my day, or tell me a joke.",
  ],

  // Hurt or frightened people keep their distance, whatever you write (except an apology).
  coldShoulder: {
    angry: ["I don't want to talk to you.", "Leave me alone.", "Not now."],
    scared: ["P-please just leave me be.", "I... don't know what to say to you.", "Can we not talk right now?"],
  },

  tail: {
    stranger: ["Anyway, nice to meet you properly.", "We should talk more.", "I don't know you well yet."],
    friendly: ["Good to chat with you.", "Don't be a stranger.", "Thanks for talking to me."],
    close: ["I always like hearing from you.", "Talk to me anytime.", "You know I'm here."],
  },
});

// Picking a topic from the list (for people who would rather not type).
export const TOPICS = Object.freeze([
  { label: "(type your own message)", intent: null },
  { label: "Say hello", intent: "greet" },
  { label: "How are you?", intent: "howareyou" },
  { label: "Ask about their day", intent: "day" },
  { label: "Ask what they like", intent: "favorite" },
  { label: "Give a compliment", intent: "compliment" },
  { label: "Say thank you", intent: "thanks" },
  { label: "Say sorry", intent: "sorry" },
  { label: "Tell a joke", intent: "joke" },
  { label: "Say goodnight", intent: "goodnight" },
]);
