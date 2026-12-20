import { describe, it, expect } from 'vitest';
import { mergeClass, mergeProgressMaps, planGuestCarryover } from './mergeProgress';

describe('mergeClass completion union', () => {
  it('newer emptier record does not erase mech/engineering/quickChecks/shop', () => {
    const older = { updatedAt: 1, mech: { gear: 111 }, engineering: { solved: ['a'], attempts: { a: 2 } },
      quickChecks: { q1: { correct: true } }, shop: { owned: ['frame1'], frame: 'frame1' } };
    const newer = { updatedAt: 2, mech: {}, engineering: { solved: ['b'], attempts: { a: 1, b: 1 } },
      quickChecks: { q1: { correct: false }, q2: { correct: true } }, shop: { owned: ['title1'], title: 'title1' } };
    const m = mergeClass(older, newer);
    expect(m.mech).toEqual({ gear: 111 });
    expect(m.engineering.solved.sort()).toEqual(['a', 'b']);
    expect(m.engineering.attempts).toEqual({ a: 2, b: 1 });
    expect(m.quickChecks.q1.correct).toBe(true);
    expect(m.quickChecks.q2.correct).toBe(true);
    expect(m.shop.owned.sort()).toEqual(['frame1', 'title1']);
  });
  it('old saves without new maps still merge', () => {
    expect(mergeClass({ xp: 5 }, { xp: 9 }).xp).toBe(9);
  });
  it('unions lessonDates/flashcards/quiz attempts instead of newer-wins', () => {
    const a = { updatedAt: 1, lessonDates: { l1: '2026-12-18' }, flashcardReviews: { l1: true },
      quizScores: { l1: [{ score: 3, total: 5, percentage: 60, date: '2026-12-18T00:00:00Z' }] } };
    const b = { updatedAt: 2, lessonDates: { l2: '2026-12-19' }, flashcardReviews: { l2: true },
      quizScores: { l1: [{ score: 5, total: 5, percentage: 100, date: '2026-12-19T00:00:00Z' }] } };
    const m = mergeClass(a, b);
    expect(m.lessonDates).toEqual({ l1: '2026-12-18', l2: '2026-12-19' });
    expect(m.flashcardReviews).toEqual({ l1: true, l2: true });
    expect(m.quizScores.l1.map(s => s.score)).toEqual([3, 5]);
  });
  it('paidKeys: ever and the later day win, so nothing pays twice', () => {
    const m = mergeClass(
      { paidKeys: { 'quiz:l1': '2026-12-20', badge: 'ever', old: '2026-12-19' } },
      { paidKeys: { 'quiz:l1': '2026-12-19', badge: '2026-12-20' } });
    expect(m.paidKeys).toEqual({ 'quiz:l1': '2026-12-20', badge: 'ever', old: '2026-12-19' });
  });
  it('period counters: same week/day takes max, later period wins', () => {
    const same = mergeClass(
      { weekId: '2026-12-14', weekXp: 80, xpDay: '2026-12-20', xpToday: 30 },
      { weekId: '2026-12-14', weekXp: 50, xpDay: '2026-12-20', xpToday: 45 });
    expect(same.weekXp).toBe(80);
    expect(same.xpToday).toBe(45);
    const later = mergeClass(
      { weekId: '2026-12-07', weekXp: 500, xpDay: '2026-12-19', xpToday: 90 },
      { weekId: '2026-12-14', weekXp: 20, xpDay: '2026-12-20', xpToday: 5 });
    expect(later).toMatchObject({ weekId: '2026-12-14', weekXp: 20, xpDay: '2026-12-20', xpToday: 5 });
  });
});

describe('mergeProgressMaps', () => {
  it('merges per class and keeps classes only one side has', () => {
    const m = mergeProgressMaps(
      { class_9: { xp: 10, completedLessons: ['a'] }, class_6: { xp: 3 } },
      { class_9: { xp: 4, completedLessons: ['b'] }, class_10: { xp: 7 } });
    expect(m.class_9.xp).toBe(10);
    expect(m.class_9.completedLessons.sort()).toEqual(['a', 'b']);
    expect(m.class_6.xp).toBe(3);
    expect(m.class_10.xp).toBe(7);
  });
});

describe('planGuestCarryover', () => {
  const guest = {
    class_7: {
      updatedAt: 200, xp: 300, coins: 40, streak: 2,
      completedLessons: ['g1', 'shared'], achievements: ['first'], bookmarks: ['g1'],
      activitiesCompleted: ['g1_quiz'],
      dailyMissions: { '2026-12-20': { completed: ['complete_lesson'] } },
      weeklyMissions: { '2026_W51': { completed: ['w_complete_5'] } },
      paidKeys: { 'mission:complete_lesson': '2026-12-20', 'quiz:g1': 'ever' },
      shop: { owned: ['frame1'], frame: 'frame1' },
      notes: { g1: 'guest note', shared: 'guest version' },
      quizScores: { g1: [{ score: 4, total: 5, percentage: 80, date: '2026-12-20T00:00:00Z' }] },
      weekId: '2026-12-14', weekXp: 120,
      examSeason: { name: 'Guest exam', date: '2027-03-01' },
    },
    class_6: { xp: 25, completedLessons: ['young1'] },
  };
  const account = {
    class_7: {
      updatedAt: 100, xp: 150, coins: 90, streak: 5,
      completedLessons: ['a1', 'shared'], achievements: ['streak3'], bookmarks: ['a1'],
      activitiesCompleted: ['a1_quiz'],
      dailyMissions: { '2026-12-20': { completed: ['take_quiz'] } },
      weeklyMissions: { '2026_W51': { completed: ['w_7_day_streak'] } },
      paidKeys: { 'mission:take_quiz': '2026-12-20', 'quiz:g1': '2026-12-19' },
      shop: { owned: ['title1'], title: 'title1', frame: 'frame2' },
      notes: { a1: 'account note', shared: 'account version' },
      quizScores: { a1: [{ score: 5, total: 5, percentage: 100, date: '2026-12-19T00:00:00Z' }] },
      weekId: '2026-12-14', weekXp: 60,
      examSeason: { name: 'Account exam', date: '2027-02-15' },
    },
    class_9: { xp: 500, completedLessons: ['senior1'] },
  };

  it('guest-only: everything carries, guest class is selected', () => {
    const plan = planGuestCarryover({ guestProgress: guest, accountProgress: {}, guestClass: 'class_7', accountClass: null });
    expect(plan.carried).toBe(true);
    expect(plan.clearGuest).toBe(true);
    expect(plan.selectedClass).toBe('class_7');
    expect(plan.progress.class_7).toMatchObject({ xp: 300, coins: 40, completedLessons: ['g1', 'shared'] });
    expect(plan.progress.class_6).toMatchObject({ xp: 25, completedLessons: ['young1'] });
  });

  it('account-only: nothing carried, account untouched', () => {
    const plan = planGuestCarryover({ guestProgress: {}, accountProgress: account, guestClass: null, accountClass: 'class_9' });
    expect(plan.carried).toBe(false);
    expect(plan.selectedClass).toBe('class_9');
    expect(plan.progress).toEqual(account);
  });

  it('no readable guest copy: account untouched and guest not cleared', () => {
    const plan = planGuestCarryover({ guestProgress: null, accountProgress: account, guestClass: 'class_7', accountClass: 'class_9' });
    expect(plan).toMatchObject({ carried: false, clearGuest: false, selectedClass: 'class_9' });
    expect(plan.progress).toEqual(account);
  });

  it('both: unions and maxes, account choices win conflicts', () => {
    const plan = planGuestCarryover({ guestProgress: guest, accountProgress: account, guestClass: 'class_7', accountClass: 'class_9' });
    const m = plan.progress.class_7;
    expect(plan.selectedClass).toBe('class_9'); // account class wins
    expect(m.xp).toBe(300); // max, guest higher
    expect(m.coins).toBe(90); // max, account higher
    expect(m.streak).toBe(5);
    expect(m.weekXp).toBe(120);
    expect(m.completedLessons.sort()).toEqual(['a1', 'g1', 'shared']);
    expect(m.achievements.sort()).toEqual(['first', 'streak3']);
    expect(m.bookmarks.sort()).toEqual(['a1', 'g1']);
    expect(m.activitiesCompleted.sort()).toEqual(['a1_quiz', 'g1_quiz']);
    expect(m.dailyMissions['2026-12-20'].completed.sort()).toEqual(['complete_lesson', 'take_quiz']);
    expect(m.weeklyMissions['2026_W51'].completed.sort()).toEqual(['w_7_day_streak', 'w_complete_5']);
    expect(m.paidKeys).toEqual({
      'mission:complete_lesson': '2026-12-20', 'mission:take_quiz': '2026-12-20', 'quiz:g1': 'ever',
    });
    expect(m.shop.owned.sort()).toEqual(['frame1', 'title1']);
    expect(m.shop.frame).toBe('frame2'); // account equipped item wins
    expect(m.shop.title).toBe('title1');
    expect(m.notes).toEqual({ g1: 'guest note', a1: 'account note', shared: 'account version' });
    expect(Object.keys(m.quizScores).sort()).toEqual(['a1', 'g1']);
    expect(m.examSeason).toEqual({ name: 'Account exam', date: '2027-02-15' });
    // Classes only one side has survive whole.
    expect(plan.progress.class_6).toMatchObject(guest.class_6);
    expect(plan.progress.class_9).toEqual(account.class_9);
  });

  it('idempotent: carrying the same guest copy in again changes nothing', () => {
    const first = planGuestCarryover({ guestProgress: guest, accountProgress: account, guestClass: 'class_7', accountClass: 'class_9' });
    const second = planGuestCarryover({ guestProgress: guest, accountProgress: first.progress, guestClass: 'class_7', accountClass: first.selectedClass });
    expect(second.progress).toEqual(first.progress);
    expect(second.selectedClass).toBe(first.selectedClass);
  });

  it('does not mutate the guest or account inputs', () => {
    const g = JSON.parse(JSON.stringify(guest));
    const a = JSON.parse(JSON.stringify(account));
    planGuestCarryover({ guestProgress: g, accountProgress: a, guestClass: 'class_7', accountClass: 'class_9' });
    expect(g).toEqual(guest);
    expect(a).toEqual(account);
  });
});
