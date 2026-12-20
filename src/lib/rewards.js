// Pure reward rules (no React), so they can be unit tested.

/**
 * Pay-once bookkeeping. `paidKeys` maps a task key to the day it was paid
 * ("2026-12-20") or to 'ever'. A key pays again only on a later day, and never
 * once it is 'ever'. Entries from other days are dropped, so the record stays small.
 * @returns {{ paid: boolean, next: object }}
 */
export function payOnce(paidKeys, key, today, scope = 'day') {
  const paid = paidKeys || {};
  if (paid[key] === 'ever' || paid[key] === today) return { paid: false, next: paid };
  const next = {};
  for (const [k, v] of Object.entries(paid)) {
    if (v === 'ever' || v === today) next[k] = v;
  }
  next[key] = scope === 'ever' ? 'ever' : today;
  return { paid: true, next };
}

/** A flashcard deck counts as reviewed once the student reaches its last card. */
export function deckDone(index, length) {
  return length > 0 && index >= length - 1;
}

/** Where each Daily Mission row goes. take_quiz is resolved by the screen (it needs a lesson id). */
export const MISSION_TARGETS = {
  complete_lesson: '/learn',
  review_flashcards: '/learn',
  play_activity: '/arena',
  earn_100_xp: '/progress',
};
