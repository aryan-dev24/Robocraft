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

/**
 * Award a daily mission (plus the earn-100-XP mission when today's XP has
 * crossed 100) exactly once per day. Pure: takes progress, returns the next
 * progress and the payouts to grant. Idempotent across repeated calls,
 * XP sources and reloads — completion is recorded in BOTH
 * dailyMissions[today].completed and paidKeys, and either record alone
 * blocks a second payout (older saves may have only one of them).
 */
export function awardDailyMissions(progress, missionId, today, missions) {
  let next = progress || {};
  const payouts = [];
  const tryAward = (id) => {
    const mission = missions.find(m => m.id === id);
    if (!mission) return;
    const completed = next.dailyMissions?.[today]?.completed || [];
    const key = `mission:${id}`;
    if (completed.includes(id) || next.paidKeys?.[key] === today || next.paidKeys?.[key] === 'ever') return;
    next = {
      ...next,
      dailyMissions: { ...(next.dailyMissions || {}), [today]: { completed: [...completed, id] } },
      paidKeys: { ...(next.paidKeys || {}), [key]: today },
    };
    payouts.push({ id, xp: mission.xp, coins: mission.coins, label: `Daily mission: ${mission.name}` });
  };
  if (missionId) tryAward(missionId);
  if (next.xpDay === today && (next.xpToday || 0) >= 100) tryAward('earn_100_xp');
  return { progress: next, payouts };
}
