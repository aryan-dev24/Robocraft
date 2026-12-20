// Merge one class's progress from two devices. Nothing a student has earned
// is ever taken away: XP/streaks take the higher number, finished items are
// unioned, per-item maps keep the better record. In particular mech /
// engineering / quickChecks / shop-owned completions union across devices —
// a newer-but-emptier record must not erase completions (progress "reset").
//
// The same merge carries guest progress into an account on first sign-in
// (planGuestCarryover below): guest work is unioned/maxed in, account
// choices win conflicts, and merging twice changes nothing.
export const uniq = (a, b) => Array.from(new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]));

export const mergeMissions = (x = {}, y = {}) => {
  const out = {};
  for (const k of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) {
    out[k] = { completed: uniq(x?.[k]?.completed, y?.[k]?.completed) };
  }
  return out;
};

const unionMap = (older, newer) => ({ ...(older || {}), ...(newer || {}) });
const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** paidKeys: 'ever' beats a day, a later day beats an earlier one. */
export const mergePaidKeys = (x = {}, y = {}) => {
  const out = {};
  for (const k of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) {
    const a = x?.[k], b = y?.[k];
    out[k] = a === 'ever' || b === 'ever' ? 'ever' : [a, b].filter(Boolean).sort().at(-1);
  }
  return out;
};

/** Quiz attempts per lesson: union both histories, never drop an attempt. */
const mergeQuizScores = (x = {}, y = {}) => {
  const out = {};
  for (const k of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) {
    const a = x?.[k], b = y?.[k];
    if (Array.isArray(a) || Array.isArray(b)) {
      const seen = new Set();
      out[k] = [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]
        .filter(attempt => {
          const key = JSON.stringify(attempt);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .sort((p, q) => String(p?.date || '').localeCompare(String(q?.date || ''))
          || (Number(p?.score) || 0) - (Number(q?.score) || 0));
    } else {
      const score = (v) => (typeof v === 'number' ? v : Number(v?.score) || 0);
      out[k] = score(a) >= score(b) ? a : b;
    }
  }
  return out;
};

/** A per-period counter (today's XP, this week's XP): later period wins,
 *  same period takes the higher count. Period keys are YYYY-MM-DD. */
const mergePeriod = (a, b, periodKey, valueKey) => {
  const pa = String(a?.[periodKey] || ''), pb = String(b?.[periodKey] || '');
  if (pa && pa === pb) return { [periodKey]: pa, [valueKey]: Math.max(Number(a[valueKey]) || 0, Number(b[valueKey]) || 0) };
  const winner = pb > pa ? b : a;
  return { [periodKey]: winner?.[periodKey] || null, [valueKey]: Number(winner?.[valueKey]) || 0 };
};

const mergeLessonDates = (x = {}, y = {}) => {
  const out = {};
  for (const k of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) {
    out[k] = [x?.[k], y?.[k]].filter(Boolean).sort().at(-1);
  }
  return out;
};

const mergeExamPlanDone = (x = {}, y = {}) => {
  const out = {};
  for (const k of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) {
    out[k] = uniq(x?.[k], y?.[k]);
  }
  return out;
};

const mergeProblemStats = (x = {}, y = {}) => {
  const out = {};
  for (const k of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) {
    const a = x?.[k] || {}, b = y?.[k] || {};
    out[k] = {
      ...a, ...b,
      tries: Math.max(Number(a.tries) || 0, Number(b.tries) || 0),
      correct: Math.max(Number(a.correct) || 0, Number(b.correct) || 0),
      last: Math.max(Number(a.last) || 0, Number(b.last) || 0),
    };
  }
  return out;
};

const mergeExamHistory = (a, b) => {
  const seen = new Set();
  return [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]
    .filter(entry => {
      const key = JSON.stringify(entry);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((p, q) => String(q?.date || q?.at || '').localeCompare(String(p?.date || p?.at || '')))
    .slice(0, 30);
};

export const mergeClass = (a = {}, b = {}) => {
  a = isMap(a) ? a : {};
  b = isMap(b) ? b : {};
  const newer = (Number(b.updatedAt) || 0) >= (Number(a.updatedAt) || 0) ? b : a;
  const older = newer === b ? a : b;
  const maxNum = (k) => Math.max(Number(a[k]) || 0, Number(b[k]) || 0);
  const maxDate = (k) => [a[k], b[k]].filter(Boolean).sort().at(-1) || null;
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
    quizScores: mergeQuizScores(a.quizScores, b.quizScores),
    notes: unionMap(older.notes, newer.notes),
    dailyMissions: mergeMissions(a.dailyMissions, b.dailyMissions),
    weeklyMissions: mergeMissions(a.weeklyMissions, b.weeklyMissions),
    paidKeys: mergePaidKeys(a.paidKeys, b.paidKeys),
    mech: unionMap(older.mech, newer.mech),
    quickChecks,
    engineering: { ...(older.engineering || {}), ...(newer.engineering || {}), solved: uniq(engA.solved, engB.solved), attempts },
    shop: { ...(older.shop || {}), ...(newer.shop || {}), owned: uniq(a.shop?.owned, b.shop?.owned) },
    lessonDates: mergeLessonDates(a.lessonDates, b.lessonDates),
    flashcardReviews: unionMap(older.flashcardReviews, newer.flashcardReviews),
    recentlyViewed: uniq(newer.recentlyViewed, older.recentlyViewed).slice(0, 10),
    lastActiveDate: maxDate('lastActiveDate'),
    lastStreakDate: maxDate('lastStreakDate'),
    ...mergePeriod(a, b, 'xpDay', 'xpToday'),
    ...mergePeriod(a, b, 'weekId', 'weekXp'),
    // A claimed weekly challenge stays claimed (the key starts with its week).
    challengeClaimed: [a.challengeClaimed, b.challengeClaimed].filter(Boolean).sort().at(-1) || null,
    examPlanDone: mergeExamPlanDone(a.examPlanDone, b.examPlanDone),
    problemStats: mergeProblemStats(a.problemStats, b.problemStats),
    examHistory: mergeExamHistory(a.examHistory, b.examHistory),
    srs: unionMap(older.srs, newer.srs),
    updatedAt: Math.max(Number(a.updatedAt) || 0, Number(b.updatedAt) || 0),
  };
};

/** Merge two whole progress maps ({ classId: classProgress }). */
export const mergeProgressMaps = (a = {}, b = {}) => {
  const out = {};
  for (const classId of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
    const x = a?.[classId], y = b?.[classId];
    out[classId] = isMap(x) && isMap(y) ? mergeClass(x, y) : (isMap(x) ? x : y);
  }
  return out;
};

// Fields mergeClass already unions/maxes; everything else on the account
// record is a choice (equipped items, exam date, saved build…) that guest
// data must not overwrite.
const MERGED_KEYS = new Set([
  'xp', 'coins', 'streak', 'completedLessons', 'achievements', 'bookmarks',
  'activitiesCompleted', 'quizScores', 'notes', 'dailyMissions', 'weeklyMissions',
  'paidKeys', 'mech', 'quickChecks', 'engineering', 'shop', 'lessonDates',
  'flashcardReviews', 'recentlyViewed', 'lastActiveDate', 'lastStreakDate',
  'xpDay', 'xpToday', 'weekId', 'weekXp', 'challengeClaimed', 'examPlanDone',
  'problemStats', 'examHistory', 'srs', 'updatedAt',
]);

const isEmptyValue = (v) => v == null || v === ''
  || (Array.isArray(v) && v.length === 0)
  || (isMap(v) && Object.keys(v).length === 0);

const carryClass = (guest, account) => {
  const merged = mergeClass(guest, account);
  for (const [k, v] of Object.entries(account)) {
    if (!MERGED_KEYS.has(k) && !isEmptyValue(v)) merged[k] = v;
  }
  // Account's own note / equipped items / recent list win their conflicts;
  // guest entries the account does not have are kept.
  merged.notes = { ...(guest.notes || {}), ...(account.notes || {}) };
  const { owned: _guestOwned, ...guestShop } = guest.shop || {};
  const { owned: _accountOwned, ...accountShop } = account.shop || {};
  merged.shop = { ...guestShop, ...accountShop, owned: merged.shop.owned };
  merged.recentlyViewed = uniq(account.recentlyViewed, guest.recentlyViewed).slice(0, 10);
  return merged;
};

/**
 * Plan merging this device's guest progress into a signed-in account.
 * Pure: the caller persists `progress` under the account key and only then,
 * if `clearGuest`, removes the guest copy — so a failed write loses nothing
 * and the next sign-in simply plans the same merge again (idempotent).
 *
 * `guestProgress: null` means no readable guest copy (absent or corrupt):
 * nothing is carried and nothing is cleared.
 */
export function planGuestCarryover({ guestProgress, accountProgress, guestClass, accountClass } = {}) {
  const account = isMap(accountProgress) ? accountProgress : {};
  const selectedClass = accountClass || guestClass || null;
  if (!isMap(guestProgress)) {
    return { progress: account, selectedClass: accountClass || null, carried: false, clearGuest: false };
  }
  const guestClasses = Object.keys(guestProgress).filter(k => isMap(guestProgress[k]));
  const carried = guestClasses.length > 0 || !!guestClass;
  const progress = { ...account };
  for (const classId of guestClasses) {
    // Guest-only classes go through the same merge (against empty) so the
    // result is normalised and a repeat carryover is a true no-op.
    progress[classId] = carryClass(guestProgress[classId], isMap(account[classId]) ? account[classId] : {});
  }
  return { progress, selectedClass, carried, clearGuest: true };
}
