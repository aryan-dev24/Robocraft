// Merge one class's progress from two devices. Nothing a student has earned
// is ever taken away: XP/streaks take the higher number, finished items are
// unioned, per-item maps keep the better record. In particular mech /
// engineering / quickChecks / shop-owned completions union across devices —
// a newer-but-emptier record must not erase completions (progress "reset").
export const uniq = (a, b) => Array.from(new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]));

export const mergeMissions = (x = {}, y = {}) => {
  const out = {};
  for (const k of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) {
    out[k] = { completed: uniq(x?.[k]?.completed, y?.[k]?.completed) };
  }
  return out;
};

const unionMap = (older, newer) => ({ ...(older || {}), ...(newer || {}) });

export const mergeClass = (a = {}, b = {}) => {
  const newer = (Number(b.updatedAt) || 0) >= (Number(a.updatedAt) || 0) ? b : a;
  const older = newer === b ? a : b;
  const maxNum = (k) => Math.max(Number(a[k]) || 0, Number(b[k]) || 0);
  const bestScores = { ...(older.quizScores || {}), ...(newer.quizScores || {}) };
  for (const [k, v] of Object.entries(older.quizScores || {})) {
    const nv = bestScores[k];
    const score = (x) => (typeof x === 'number' ? x : Number(x?.score) || 0);
    if (score(v) > score(nv)) bestScores[k] = v;
  }
  const quickChecks = unionMap(older.quickChecks, newer.quickChecks);
  for (const [k, v] of Object.entries(older.quickChecks || {})) {
    if (v?.correct && !quickChecks[k]?.correct) quickChecks[k] = v; // a solved check never un-solves
  }
  const engA = a.engineering || {}, engB = b.engineering || {};
  const attempts = {};
  for (const k of new Set([...Object.keys(engA.attempts || {}), ...Object.keys(engB.attempts || {})])) {
    attempts[k] = Math.max(Number(engA.attempts?.[k]) || 0, Number(engB.attempts?.[k]) || 0);
  }
  return {
    ...older,
    ...newer,
    xp: maxNum('xp'),
    coins: maxNum('coins'),
    streak: maxNum('streak'),
    completedLessons: uniq(a.completedLessons, b.completedLessons),
    achievements: uniq(a.achievements, b.achievements),
    bookmarks: uniq(a.bookmarks, b.bookmarks),
    activitiesCompleted: uniq(a.activitiesCompleted, b.activitiesCompleted),
    quizScores: bestScores,
    notes: unionMap(older.notes, newer.notes),
    dailyMissions: mergeMissions(a.dailyMissions, b.dailyMissions),
    weeklyMissions: mergeMissions(a.weeklyMissions, b.weeklyMissions),
    paidKeys: unionMap(older.paidKeys, newer.paidKeys),
    mech: unionMap(older.mech, newer.mech),
    quickChecks,
    engineering: { ...(older.engineering || {}), ...(newer.engineering || {}), solved: uniq(engA.solved, engB.solved), attempts },
    shop: { ...(older.shop || {}), ...(newer.shop || {}), owned: uniq(a.shop?.owned, b.shop?.owned) },
    updatedAt: Math.max(Number(a.updatedAt) || 0, Number(b.updatedAt) || 0),
  };
};
