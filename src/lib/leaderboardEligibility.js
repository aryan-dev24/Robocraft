// Which classes the weekly leaderboard covers (pure, unit tested).
//
// The Firestore rules (backend/firestore.rules) only accept leaderboard
// entries for Classes 9–11 — a Class 6–8 (or Python track) publish was
// rejected by the server and, because the auto-publish swallowed errors,
// failed silently while the student saw an empty board. The client now
// checks eligibility first: ineligible classes never attempt a publish and
// the Leaderboard screen says plainly that the board is for Classes 9–11.
// Widening this needs the rules changed AND deployed by the owner; until
// then this list must stay in step with the rules.

export const LEADERBOARD_CLASSES = ['class_9', 'class_10', 'class_11'];

export const isLeaderboardClass = (classId) => LEADERBOARD_CLASSES.includes(classId);

const classLabel = (classId) => {
  const m = /^class_(\d+)$/.exec(String(classId || ''));
  return m ? `Class ${m[1]}` : null;
};

/** Explanation for an ineligible class, or null when the class is eligible. */
export function leaderboardNotice(classId) {
  if (isLeaderboardClass(classId)) return null;
  const label = classLabel(classId);
  return label
    ? `The leaderboard is for Classes 9–11, so ${label} scores are not published. Your XP, streak and weekly challenge still count on this device.`
    : 'The leaderboard is for Classes 9–11, so scores from this track are not published. Your XP, streak and weekly challenge still count on this device.';
}

export const boardId = (classId, week) => `${classId}_${week}`;

/**
 * The Firestore document for a publish, or null when the class is not
 * eligible — callers must not write anything in that case.
 */
export function leaderboardPublishData({ me, classId, week, weekXp, avatar } = {}) {
  if (!me || !isLeaderboardClass(classId)) return null;
  return {
    nickname: me.nickname,
    avatar: String(avatar || '🤖').slice(0, 8),
    classId,
    board: me.hidden ? '' : boardId(classId, week),
    weekXp: Math.max(0, Math.min(50000, Math.round(weekXp || 0))),
    group: me.group || '',
    hidden: !!me.hidden,
    updated: new Date().toISOString(),
  };
}
