/**
 * Hand-picked seed words used only when Wordnik fails, times out or is offline.
 * A mix of concrete nouns, verbs, adjectives and feelings. Every entry must
 * pass WORD_PATTERN and be unique (enforced by tests).
 */
export const FALLBACK_WORDS: readonly string[] = [
  // concrete nouns: home and everyday objects
  "napkin", "candle", "mirror", "blanket", "teapot", "ladder", "pillow", "lantern",
  "umbrella", "envelope", "button", "scissors", "bucket", "kettle", "doorbell", "wallet",
  "spoon", "chimney", "drawer", "carpet", "curtain", "suitcase", "keyhole", "thimble",
  "matchbox", "compass", "magnet", "clock", "bicycle", "stamp", "ribbon", "notebook",
  "pencil", "eraser", "telescope", "hammock", "anchor", "basket", "saddle", "violin",
  "trumpet", "piano", "drum", "kite", "balloon", "marble", "puzzle", "crayon",
  "helmet", "jacket", "glove", "sock", "scarf", "boot", "necklace", "crown",

  // nature and places
  "orbit", "harvest", "glacier", "volcano", "meadow", "canyon", "desert", "island",
  "river", "forest", "thunder", "lightning", "rainbow", "comet", "eclipse", "tide",
  "pebble", "feather", "acorn", "mushroom", "cactus", "orchid", "willow", "moss",
  "honey", "nectar", "frost", "puddle", "fog", "breeze", "ember", "dune",
  "lagoon", "cliff", "cave", "harbor", "lighthouse", "attic", "basement", "garden",
  "orchard", "market", "library", "museum", "station", "bakery", "circus", "carnival",

  // animals
  "owl", "fox", "whale", "octopus", "sparrow", "tiger", "beetle", "jellyfish",
  "penguin", "camel", "spider", "dolphin", "rabbit", "crow", "moth", "salmon",

  // food
  "lemon", "cinnamon", "bread", "pepper", "pancake", "chocolate", "cherry", "garlic",
  "popcorn", "pickle", "toast", "soup", "mango", "vanilla", "waffle", "pretzel",

  // abstract nouns
  "memory", "secret", "promise", "rumor", "silence", "shadow", "echo", "habit",
  "journey", "riddle", "ritual", "legend", "lullaby","deadline", "freedom", "gravity",
  "rhythm", "balance", "chance", "mystery", "patience", "luck", "wisdom", "home",
  "childhood", "winter", "summer", "midnight", "sunrise", "weekend", "holiday", "birthday",

  // verbs
  "whisper", "wander", "stumble", "giggle", "shiver", "juggle", "borrow", "forgive",
  "melt", "bounce", "climb", "drift", "fold", "gather", "hesitate", "listen",
  "linger", "polish", "scramble", "sketch", "sneeze", "splash", "stretch", "swim",
  "tangle", "travel", "unwrap", "vanish", "wobble", "yawn", "knit", "dance",
  "build", "hide", "chase", "paint", "carve", "breathe", "remember", "forget",

  // adjectives
  "brittle", "fuzzy", "hollow", "golden", "crooked", "sticky", "velvet", "rusty",
  "ancient", "tiny", "enormous", "quiet", "loud", "bitter", "sweet", "salty",
  "frozen", "electric", "gentle", "slippery", "dusty", "shiny", "sharp", "soft",
  "heavy", "empty", "crowded", "wild", "fragile", "bright",

  // feelings
  "jealous", "nostalgic", "curious", "anxious", "proud", "lonely", "grateful", "restless",
  "hopeful", "embarrassed", "brave", "bored", "calm", "giddy", "grumpy", "homesick",
  "joyful", "nervous", "relieved", "shy", "stubborn", "tender", "wistful", "furious",
  "content", "awkward", "eager", "sheepish",
];
