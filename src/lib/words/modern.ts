/**
 * Hand-picked slang and modern words. Wordnik's dictionary filters screen
 * these out, so a few are mixed into every /api/words response (see
 * getWords). Every entry must pass WORD_PATTERN and be unique (enforced by
 * tests). Edit freely: this is meant to stay current.
 */
export const MODERN_WORDS: readonly string[] = [
  // slang
  "rizz", "delulu", "sus", "mid", "slay", "yeet", "stan", "simp",
  "cringe", "flex", "lowkey", "highkey", "bussin", "no-cap", "drip", "goat",
  "ick", "rent-free", "npc", "aura", "glow-up", "based", "sheesh", "bet",
  "snatched", "tea", "shook", "extra", "basic", "savage", "bae", "hangry",
  "unhinged", "feral", "iconic", "slaps", "valid", "boujee", "thirsty", "receipts",
  "bruh", "oof", "yikes", "mood", "smol", "chonky", "doggo", "cheugy",
  "sigma", "ate", "periodt", "vibe", "vibe-check", "hot-take",

  // internet and tech culture
  "doomscroll", "ghosting", "catfish", "clickbait", "rage-bait", "viral", "meme", "selfie",
  "hashtag", "emoji", "influencer", "unboxing", "podcast", "livestream", "algorithm", "deepfake",
  "chatbot", "finsta", "photobomb", "troll", "ratio", "fomo", "yolo", "hype",
  "metaverse", "crypto", "dupe", "haul", "binge-watch", "touch-grass",

  // modern life and relationships
  "situationship", "gaslight", "gatekeep", "girlboss", "adulting", "humblebrag", "mansplain", "red-flag",
  "green-flag", "beige-flag", "side-quest", "villain-era", "girl-dinner", "nepo-baby", "brain-rot", "bed-rotting",
  "quiet-quitting", "staycation", "glamping", "cottagecore", "aesthetic", "vaporwave", "normcore", "doomer",
  "zoomer", "boomer", "millennial", "tradwife",
];
