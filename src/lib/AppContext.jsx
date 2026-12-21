import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import { backend } from '@/api/client';
import { getLevel, checkBadges, XP_REWARDS, DAILY_MISSIONS, WEEKLY_MISSIONS, recordMission, openMysteryBox, MYSTERY_BOXES, localDay, REWARD_SHOP, equippedItems, weekId, weeklyChallengeStatus } from '@/lib/gamification';
import { getAllLessons } from '@/lib/curriculum';
import { MAX_ATTEMPTS } from '@/lib/engineering/challengeScore';
import { useAuth } from '@/lib/AuthContext';
import { scheduleReminders, scheduleStreakWarnings, showWebStreakWarning } from '@/lib/reminders';
import { toast } from '@/components/ui/use-toast';
import { payOnce, awardDailyMissions } from '@/lib/rewards';
import { mergeProgressMaps, planGuestCarryover } from '@/lib/mergeProgress';
import { isLeaderboardClass } from '@/lib/leaderboardEligibility';
import { capturePendingInvite, recordActivation } from '@/lib/invite';

const AppContext = createContext();

// Storage can be full, or blocked entirely in a locked-down WebView. Progress
// also lives in memory and on the server, so a failed write must never take the
// screen down with it.
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
const lsRemove = (k) => { try { localStorage.removeItem(k); } catch { /* blocked */ } };
const lsJson = (k) => {
  const raw = lsGet(k);
  if (raw == null) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch { return null; }
};

const localDayOf = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export const AppProvider = ({ children }) => {
  const { user, isGuest, authChecked, logout: authLogout } = useAuth();
  const [selectedClass, setSelectedClass] = useState(null);
  const [progress, setProgress] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [badgePopup, setBadgePopup] = useState(null);
  const [levelPopup, setLevelPopup] = useState(null);
  const syncTimeoutRef = useRef(null);
  // Always-current progress. Several updates run back-to-back in one action
  // (XP, lesson, streak, mission); reading React state would give each one the
  // same stale copy and only the last write would survive.
  const progressRef = useRef({});

  const storageKey = (uid) => `robocraft_progress_${uid || 'guest'}`;
  const classKey = (uid) => `robocraft_class_${uid || 'guest'}`;

  // Load progress when auth state is resolved
  useEffect(() => {
    if (!authChecked) return;

    const signedIn = !!user?.id && !isGuest;
    const uid = signedIn ? user.id : 'guest';

    // What this device has, and what the server has. A student who studied
    // offline on their phone and then opened the app on a tablet must not lose
    // either side, so the two are merged rather than one replacing the other.
    const localProgress = lsJson(storageKey(uid)) || {};

    const serverData = (signedIn && user.robocraft_data) ? user.robocraft_data : null;
    const serverProgress = serverData?.progress || {};

    let loadedProgress = mergeProgressMaps(localProgress, serverProgress);
    let loadedClass = serverData?.selectedClass || lsGet(classKey(uid)) || null;

    // Guest -> signed-in carryover: progress earned as a guest on this device
    // (robocraft_progress_guest) is merged into the account instead of being
    // left behind under the guest key. Unions/maxes only — account progress
    // and choices are never overwritten. The guest copy is removed only after
    // the merged copy is safely written under the account key, so a failed
    // write loses nothing and the next sign-in retries the same merge.
    let clearGuest = false;
    if (signedIn) {
      const plan = planGuestCarryover({
        guestProgress: lsJson(storageKey('guest')),
        accountProgress: loadedProgress,
        guestClass: lsGet(classKey('guest')),
        accountClass: loadedClass,
      });
      loadedProgress = plan.progress;
      loadedClass = plan.selectedClass;
      clearGuest = plan.clearGuest;
    }

    // Write the merged copy straight back so this device is whole even offline.
    const wrote = lsSet(storageKey(uid), JSON.stringify(loadedProgress));
    if (loadedClass) lsSet(classKey(uid), loadedClass);
    if (clearGuest && wrote) {
      lsRemove(storageKey('guest'));
      lsRemove(classKey('guest'));
    }

    setSelectedClass(loadedClass);
    progressRef.current = loadedProgress;
    setProgress(loadedProgress);
    setIsLoading(false);

    // Invite loop: capture a friend's invite link on arrival, now that
    // progress is loaded so "already activated" is truthful. Existing
    // users and self-invites capture nothing (invite.js self-guards).
    // Then strip src/ref so copying the address bar later does not
    // re-share someone else's code.
    try {
      const alreadyActivated = Object.values(loadedProgress || {}).some(cp =>
        (cp?.completedLessons?.length || 0) > 0 || Object.keys(cp?.quizScores || {}).length > 0);
      capturePendingInvite({ search: window.location.search, alreadyActivated });
      const url = new URL(window.location.href);
      if (url.searchParams.has('src') || url.searchParams.has('ref')) {
        url.searchParams.delete('src');
        url.searchParams.delete('ref');
        window.history.replaceState(null, '', url.toString());
      }
    } catch { /* invite capture must never block the app */ }
  }, [user, isGuest, authChecked]);

  // Debounced server sync for authenticated users (cross-device persistence)
  useEffect(() => {
    if (isLoading || !user || isGuest) return;

    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(async () => {
      try {
        await backend.auth.updateMe({
          robocraft_data: { selectedClass, progress }
        });
      } catch {}
    }, 3000);

    return () => { if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current); };
  }, [progress, selectedClass, isLoading, user, isGuest]);

  // Reward Shop colour theme for the current class.
  const currentProgress = selectedClass ? progress[selectedClass] : null;
  const accentValue = equippedItems(currentProgress).accent?.value || 'cyan';
  useEffect(() => {
    const root = document.documentElement;
    if (accentValue === 'cyan') root.removeAttribute('data-accent');
    else root.setAttribute('data-accent', accentValue);
  }, [accentValue]);

  // Weekly leaderboard: share this week's XP (nickname only) for signed-in
  // students in Classes 9–11. Classes 6–8 are not published at all (the
  // Firestore rules reject them) — the Leaderboard screen explains that.
  const weekXpNow = currentProgress && currentProgress.weekId === weekId() ? currentProgress.weekXp || 0 : 0;
  const avatarEmoji = equippedItems(currentProgress).avatar?.emoji;
  useEffect(() => {
    if (isLoading || !user || isGuest || !isLeaderboardClass(selectedClass) || weekXpNow <= 0) return;
    const t = setTimeout(() => {
      import('@/api/leaderboard')
        .then(m => m.publishScore({ classId: selectedClass, week: weekId(), weekXp: weekXpNow, avatar: avatarEmoji }))
        .catch(() => {});
    }, 4000);
    return () => clearTimeout(t);
  }, [weekXpNow, avatarEmoji, selectedClass, isLoading, user, isGuest]);

  // Daily reminders (Android app): reschedule on open and once the student has
  // studied today, so today's reminder is skipped after they've done a lesson.
  const studiedToday = !!currentProgress && (currentProgress.lastStreakDate === localDay() || (currentProgress.xpDay === localDay() && (currentProgress.xpToday || 0) > 0));
  useEffect(() => {
    if (isLoading) return;
    scheduleReminders(studiedToday);
  }, [studiedToday, isLoading]);

  // Streak warnings: up to four before midnight while the streak is at risk.
  // Android schedules them on the phone; web/PC shows them while the app is open.
  const currentStreak = currentProgress?.streak || 0;
  const hasProgress = !!currentProgress;
  useEffect(() => {
    if (isLoading || !hasProgress) return;
    scheduleStreakWarnings(currentStreak, studiedToday);
    const t = setInterval(() => showWebStreakWarning(currentStreak, studiedToday), 60000);
    return () => clearInterval(t);
  }, [currentStreak, studiedToday, isLoading, hasProgress]);

  const selectClass = (classId) => {
    const uid = user?.id || 'guest';
    setSelectedClass(classId);
    lsSet(classKey(uid), classId);
  };

  // Every field a screen might read, with a safe empty value.
  const emptyProgress = () => ({
    completedLessons: [],
    quizScores: {},
    xp: 0,
    coins: 0,
    streak: 0,
    bookmarks: [],
    notes: {},
    achievements: [],
    recentlyViewed: [],
    flashcardReviews: {},
    activitiesCompleted: [],
    dailyMissions: {},
    weeklyMissions: {},
    lastActiveDate: null,
    lastStreakDate: null,
  });

  // Saved progress is merged ON TOP of those defaults rather than replacing
  // them. Data written by an older version, or synced from another device,
  // can be missing a field, and `progress.bookmarks.includes(...)` on an
  // undefined value takes the whole screen down.
  const getProgressForClass = (classId) => {
    const stored = progressRef.current[classId];
    if (!stored || typeof stored !== 'object') return emptyProgress();
    const base = emptyProgress();
    const out = { ...base, ...stored };
    for (const [k, v] of Object.entries(base)) {
      if (Array.isArray(v) && !Array.isArray(out[k])) out[k] = [];
      else if (v !== null && typeof v === 'object' && (out[k] === null || typeof out[k] !== 'object')) out[k] = {};
      else if (typeof v === 'number' && typeof out[k] !== 'number') out[k] = v;
    }
    return out;
  };

  const updateProgress = (classId, updates) => {
    const classProgress = getProgressForClass(classId);
    const newClassProgress = { ...classProgress, ...updates };
    newClassProgress.updatedAt = Date.now();
    const newProgress = { ...progressRef.current, [classId]: newClassProgress };
    progressRef.current = newProgress;
    setProgress(newProgress);
    const uid = user?.id || 'guest';
    lsSet(storageKey(uid), JSON.stringify(newProgress));
    return newClassProgress;
  };

  const addXP = (classId, amount) => {
    const classProgress = getProgressForClass(classId);
    const oldXp = classProgress.xp || 0;
    const oldLevel = getLevel(oldXp);
    const newXp = oldXp + amount;
    const newLevel = getLevel(newXp);
    const day = localDay();
    const xpToday = (classProgress.xpDay === day ? classProgress.xpToday || 0 : 0) + amount;
    const wk = weekId();
    const weekXp = (classProgress.weekId === wk ? classProgress.weekXp || 0 : 0) + amount;
    updateProgress(classId, { xp: newXp, xpDay: day, xpToday, weekId: wk, weekXp });
    if (newLevel.levelNumber > oldLevel.levelNumber) {
      setLevelPopup(newLevel.current);
    }
    return newXp;
  };

  // ── Rewards ledger ──────────────────────────────────────────────────────
  // Every XP or coin payout goes through grant() (or itemise(), for a payout
  // already applied). Each payout queues one line, and the lines from one
  // action show together in one toast, so no reward is silent.
  // grantOnce() pays a key once per day (or for good with 'ever'), so repeating
  // an action cannot farm XP or coins.
  const payoutQueue = useRef([]);
  const payoutTimer = useRef(null);
  const flushPayouts = () => {
    const items = payoutQueue.current;
    payoutQueue.current = [];
    payoutTimer.current = null;
    if (!items.length) return;
    const xp = items.reduce((s, i) => s + (i.xp || 0), 0);
    const coins = items.reduce((s, i) => s + (i.coins || 0), 0);
    const parts = (i) => [i.xp ? `+${i.xp} XP` : null, i.coins ? `+${i.coins} coins` : null].filter(Boolean).join(', ');
    toast({
      title: [xp ? `+${xp} XP` : null, coins ? `+${coins} coins` : null].filter(Boolean).join(' · ') || 'Saved',
      description: (
        <div className="space-y-0.5">
          {items.map((i, k) => (
            <div key={k}>{i.label}{parts(i) ? `: ${parts(i)}` : ''}{i.note ? ` (${i.note})` : ''}</div>
          ))}
        </div>
      ),
    });
  };
  const itemise = (item) => {
    payoutQueue.current.push(item);
    if (!payoutTimer.current) payoutTimer.current = setTimeout(flushPayouts, 0);
  };
  const grant = (classId, { xp = 0, coins = 0, label }) => {
    if (xp > 0) addXP(classId, xp);
    if (coins > 0) updateProgress(classId, { coins: (getProgressForClass(classId).coins || 0) + coins });
    if (xp > 0 || coins > 0) itemise({ label, xp, coins });
    return { xp, coins };
  };
  const grantOnce = (classId, key, opts, scope = 'day') => {
    const { paid, next } = payOnce(getProgressForClass(classId).paidKeys, key, localDay(), scope);
    if (!paid) {
      if (opts.notePaid) itemise({ label: opts.label, xp: 0, coins: 0, note: 'already paid today' });
      return { paid: false, xp: 0, coins: 0 };
    }
    updateProgress(classId, { paidKeys: next });
    return { paid: true, ...grant(classId, opts) };
  };

  const checkAndAwardBadges = (classId) => {
    const classProgress = getProgressForClass(classId);
    const allLessons = getAllLessons(classId);
    const { achievements, newBadges } = checkBadges(classProgress, classId, allLessons);
    if (newBadges.length > 0) {
      updateProgress(classId, { achievements });
      grant(classId, { xp: XP_REWARDS.BADGE_EARN * newBadges.length, label: `Achievement: ${newBadges.map(b => b.name || b.id || b).join(', ')}` });
      setBadgePopup(newBadges);
    }
  };

  const updateStreak = (classId) => {
    const classProgress = getProgressForClass(classId);
    const today = localDay();
    if (classProgress.lastStreakDate === today) return;
    const yesterday = localDay(-1);
    const newStreak = classProgress.lastStreakDate === yesterday ? (classProgress.streak || 0) + 1 : 1;
    updateProgress(classId, { streak: newStreak, lastStreakDate: today });
  };

  const recordDailyMission = (classId, missionId) => {
    // Pure, idempotent award: completion + paidKeys are written BEFORE the
    // payout XP lands, so the earn-100 check inside the same call (and any
    // later call today) can never pay a mission twice.
    const { progress: next, payouts } = awardDailyMissions(
      getProgressForClass(classId), missionId, localDay(), DAILY_MISSIONS);
    if (!payouts.length) return;
    updateProgress(classId, { dailyMissions: next.dailyMissions, paidKeys: next.paidKeys });
    payouts.forEach(p => grant(classId, p));
    // Mission XP itself may cross 100 today: one follow-up check, still
    // idempotent because earn_100_xp is now recorded if it paid.
    const again = awardDailyMissions(getProgressForClass(classId), null, localDay(), DAILY_MISSIONS);
    if (again.payouts.length) {
      updateProgress(classId, { dailyMissions: again.progress.dailyMissions, paidKeys: again.progress.paidKeys });
      again.payouts.forEach(p => grant(classId, p));
    }
  };

  const recordWeeklyMission = (classId, missionId) => {
    const classProgress = getProgressForClass(classId);
    const { progress: updated, awarded } = recordMission(classProgress, missionId, 'weekly');
    if (awarded) {
      const mission = WEEKLY_MISSIONS.find(m => m.id === missionId);
      if (mission) {
        updateProgress(classId, updated);
        grant(classId, { xp: mission.xp, coins: mission.coins, label: `Weekly mission: ${mission.name}` });
      }
    }
  };

  // Weekly missions: 5 lessons this week, a 7-day streak, three 100% quizzes this week.
  const checkWeeklyMissions = (classId) => {
    const cp = getProgressForClass(classId);
    const weekStart = localDay(-((new Date().getDay() + 6) % 7)); // Monday
    const lessonsThisWeek = Object.values(cp.lessonDates || {}).filter(d => d >= weekStart).length;
    const perfectThisWeek = Object.values(cp.quizScores || {}).flat()
      .filter(s => s.percentage === 100 && s.date && localDayOf(s.date) >= weekStart).length;
    if (lessonsThisWeek >= 5) recordWeeklyMission(classId, 'w_complete_5');
    if ((cp.streak || 0) >= 7) recordWeeklyMission(classId, 'w_7_day_streak');
    if (perfectThisWeek >= 3) recordWeeklyMission(classId, 'w_perfect_3');
  };

  const markLessonComplete = (classId, lessonId) => {
    const classProgress = getProgressForClass(classId);
    if (!classProgress.completedLessons.includes(lessonId)) {
      addXP(classId, XP_REWARDS.LESSON_COMPLETE);
      itemise({ label: 'Lesson complete', xp: XP_REWARDS.LESSON_COMPLETE, coins: 10 });
      const coins = (classProgress.coins || 0) + 10;
      updateProgress(classId, {
        completedLessons: [...classProgress.completedLessons, lessonId],
        lessonDates: { ...(classProgress.lessonDates || {}), [lessonId]: localDay() },
        coins,
        lastActiveDate: new Date().toISOString()
      });
      updateStreak(classId);
      recordDailyMission(classId, 'complete_lesson');
      checkWeeklyMissions(classId);
      setTimeout(() => checkAndAwardBadges(classId), 100);
      // Invite activation: completing a lesson is what earns the inviter
      // credit (server-verified later); clicks/signups never reach here.
      try { recordActivation({ type: 'lesson', accountId: (!isGuest && user?.id) || null }); } catch { /* never block learning */ }
    }
  };

  const toggleBookmark = (classId, lessonId) => {
    const classProgress = getProgressForClass(classId);
    const bookmarks = classProgress.bookmarks.includes(lessonId)
      ? classProgress.bookmarks.filter(id => id !== lessonId)
      : [...classProgress.bookmarks, lessonId];
    updateProgress(classId, { bookmarks });
  };

  const saveNote = (classId, lessonId, note) => {
    const classProgress = getProgressForClass(classId);
    updateProgress(classId, { notes: { ...classProgress.notes, [lessonId]: note } });
  };

  const recordQuizScore = (classId, lessonId, score, total) => {
    const classProgress = getProgressForClass(classId);
    const percentage = Math.round((score / total) * 100);
    const prevScores = classProgress.quizScores[lessonId] || [];
    const xpGain = score * XP_REWARDS.QUIZ_QUESTION + (percentage === 100 ? XP_REWARDS.QUIZ_PERFECT : 0);
    // Every attempt is saved; the XP and coins are paid once per lesson per day.
    grantOnce(classId, `quiz:${lessonId}`, { xp: xpGain, coins: score * 2, label: `Quiz ${score}/${total}`, notePaid: true });
    updateProgress(classId, {
      quizScores: { ...classProgress.quizScores, [lessonId]: [...prevScores, { score, total, percentage, date: new Date().toISOString() }] },
      lastActiveDate: new Date().toISOString()
    });
    updateStreak(classId);
    recordDailyMission(classId, 'take_quiz');
    checkWeeklyMissions(classId);
    setTimeout(() => checkAndAwardBadges(classId), 100);
    // Invite activation: completing a quiz also counts (one claim per
    // device; recordActivation self-guards repeats and self-invites).
    try { recordActivation({ type: 'quiz', accountId: (!isGuest && user?.id) || null }); } catch { /* never block learning */ }
  };

  const addRecentlyViewed = (classId, lessonId) => {
    const classProgress = getProgressForClass(classId);
    const recent = [lessonId, ...classProgress.recentlyViewed.filter(id => id !== lessonId)].slice(0, 10);
    updateProgress(classId, { recentlyViewed: recent });
  };

  const recordFlashcardReview = (classId, lessonId) => {
    const classProgress = getProgressForClass(classId);
    const reviews = { ...(classProgress.flashcardReviews || {}) };
    if (!reviews[lessonId]) {
      reviews[lessonId] = true;
      updateProgress(classId, { flashcardReviews: reviews });
      grant(classId, { xp: XP_REWARDS.FLASHCARD_REVIEW, coins: 5, label: 'Flashcard deck reviewed' });
      recordDailyMission(classId, 'review_flashcards');
      setTimeout(() => checkAndAwardBadges(classId), 100);
    }
  };

  // Quick Check: one record per question (key = lesson + question text). Wrong
  // picks are kept so the card reopens as it was left. XP is paid once, on the
  // first correct answer, so retrying a question cannot farm it.
  const recordQuickCheck = (classId, key, picked, correct) => {
    const cp = getProgressForClass(classId);
    const qc = cp.quickChecks || {};
    const prev = qc[key];
    if (prev && prev.correct) return { xp: 0 };
    const next = { picked, correct: !!correct, tries: (prev?.tries || 0) + 1, xpAwarded: !!correct };
    updateProgress(classId, { quickChecks: { ...qc, [key]: next } });
    const xp = correct ? XP_REWARDS.QUICK_CHECK : 0;
    if (xp) grant(classId, { xp, label: 'Quick Check answer' });
    return { xp };
  };

  // Engineering Challenges: count attempts (capped at MAX_ATTEMPTS) and pay the
  // XP once, on the first solve. reset clears the attempts, not the solve.
  const recordChallengeAttempt = (classId, challengeId, { solved = false, reset = false, title } = {}) => {
    const cp = getProgressForClass(classId);
    const eng = cp.engineering || { solved: [] };
    const attempts = { ...(eng.attempts || {}) };
    if (reset) {
      delete attempts[challengeId];
      updateProgress(classId, { engineering: { ...eng, attempts } });
      return { xp: 0, firstSolve: false, blocked: false };
    }
    const alreadySolved = (eng.solved || []).includes(challengeId);
    if (!alreadySolved && (attempts[challengeId] || 0) >= MAX_ATTEMPTS) {
      return { xp: 0, firstSolve: false, blocked: true };
    }
    attempts[challengeId] = (attempts[challengeId] || 0) + 1;
    const firstSolve = !!solved && !alreadySolved;
    const nextSolved = firstSolve ? [...(eng.solved || []), challengeId] : (eng.solved || []);
    updateProgress(classId, { engineering: { ...eng, solved: nextSolved, attempts } });
    recordDailyMission(classId, 'play_activity');
    const xp = firstSolve ? XP_REWARDS.CHALLENGE_SOLVED : 0;
    if (xp) grant(classId, { xp, label: `Engineering challenge solved: ${title || challengeId}` });
    return { xp, firstSolve, blocked: false };
  };

  const recordActivityComplete = (classId, lessonId, activityType) => {
    const classProgress = getProgressForClass(classId);
    const activityKey = `${lessonId}_${activityType}`;
    const activities = classProgress.activitiesCompleted || [];
    if (!activities.includes(activityKey)) {
      updateProgress(classId, { activitiesCompleted: [...activities, activityKey] });
      grant(classId, { xp: XP_REWARDS.ACTIVITY_COMPLETE, coins: 8, label: `Activity: ${activityType}` });
      recordDailyMission(classId, 'play_activity');
      setTimeout(() => checkAndAwardBadges(classId), 100);
    }
  };

  const spendCoins = (classId, amount) => {
    const classProgress = getProgressForClass(classId);
    if ((classProgress.coins || 0) >= amount) {
      updateProgress(classId, { coins: classProgress.coins - amount });
      return true;
    }
    return false;
  };

  const buyMysteryBox = (classId, boxId) => {
    const classProgress = getProgressForClass(classId);
    const coins = classProgress.coins || 0;
    const box = MYSTERY_BOXES.find(b => b.id === boxId);
    if (!box || coins < box.cost) return null;
    updateProgress(classId, { coins: coins - box.cost });
    const rewards = openMysteryBox(boxId);
    if (!rewards) return null;
    let xpGain = 0;
    let coinGain = 0;
    rewards.forEach(r => {
      if (r.type === 'xp') xpGain += r.amount;
      if (r.type === 'coins') coinGain += r.amount;
    });
    grant(classId, { xp: xpGain, coins: coinGain, label: `Mystery box: ${box.name || box.id}` });
    return { rewards, box };
  };

  // Weekly challenge reward (once per week).
  const claimWeeklyChallenge = (classId) => {
    const cp = getProgressForClass(classId);
    const st = weeklyChallengeStatus(cp);
    if (!st.done || st.claimed) return null;
    updateProgress(classId, { challengeClaimed: weekId() + ':' + st.challenge.id });
    grant(classId, { xp: st.challenge.xp, coins: st.challenge.coins, label: `Weekly challenge: ${st.challenge.name}` });
    return st.challenge;
  };

  // Reward Shop: buy (if needed) and equip an item. Returns 'equipped' | 'bought' | null.
  const buyOrEquipItem = (classId, itemId) => {
    const item = REWARD_SHOP.find(i => i.id === itemId);
    if (!item) return null;
    const cp = getProgressForClass(classId);
    const shop = cp.shop || {};
    const owned = shop.owned || [];
    const isOwned = item.cost === 0 || owned.includes(itemId);
    if (!isOwned) {
      if ((cp.coins || 0) < item.cost) return null;
      updateProgress(classId, { coins: (cp.coins || 0) - item.cost, shop: { ...shop, owned: [...owned, itemId], [item.type]: itemId } });
      return 'bought';
    }
    updateProgress(classId, { shop: { ...shop, [item.type]: itemId } });
    return 'equipped';
  };

  const getDailyMissions = (classId) => {
    const classProgress = getProgressForClass(classId);
    const today = localDay();
    const todayMissions = (classProgress.dailyMissions && classProgress.dailyMissions[today]) || { completed: [] };
    return DAILY_MISSIONS.map(m => ({ ...m, done: todayMissions.completed.includes(m.id) }));
  };

  const getWeeklyMissions = (classId) => {
    const classProgress = getProgressForClass(classId);
    const d = new Date();
    const y = d.getFullYear();
    const start = new Date(y, 0, 1);
    const week = Math.ceil(((d - start) / 86400000 + start.getDay() + 1) / 7);
    const weekId = `${y}_W${week}`;
    const weekMissions = (classProgress.weeklyMissions && classProgress.weeklyMissions[weekId]) || { completed: [] };
    return WEEKLY_MISSIONS.map(m => ({ ...m, done: weekMissions.completed.includes(m.id) }));
  };

  const logout = () => {
    setSelectedClass(null);
    progressRef.current = {};
    setProgress({});
    setIsLoading(true);
    authLogout();
  };

  return (
    <AppContext.Provider value={{
      user, isGuest, selectedClass, isLoading,
      selectClass, getProgressForClass, updateProgress,
      markLessonComplete, toggleBookmark, saveNote,
      recordQuizScore, recordQuickCheck, recordChallengeAttempt, addRecentlyViewed, logout,
      recordFlashcardReview, recordActivityComplete, addXP, grant, grantOnce, itemise, recordDailyMission, spendCoins,
      badgePopup, setBadgePopup, levelPopup, setLevelPopup,
      checkAndAwardBadges, getDailyMissions, getWeeklyMissions, buyMysteryBox, buyOrEquipItem, claimWeeklyChallenge,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};