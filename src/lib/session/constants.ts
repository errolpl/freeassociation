export const CHAINS_PER_SESSION = 5;
export const ROUNDS_PER_CHAIN = 3;
export const ASSOCIATIONS_PER_ROUND = 3;
export const MAX_ASSOCIATION_LENGTH = 40;

/** Words fetched at session start: 5 seeds + spares for re-rolls. */
export const WORDS_PER_FETCH = 12;
/** Fetch more spares when fewer than this remain. */
export const MIN_SPARES = 2;
