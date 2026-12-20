import { describe, it, expect } from 'vitest';
import { payOnce, deckDone, MISSION_TARGETS, awardDailyMissions } from './rewards';
import { DAILY_MISSIONS } from './gamification';

describe('pay once per day', () => {
  it('exam plan: mark, unmark and re-mark the same task pays once that day', () => {
    let keys = {};
    const a = payOnce(keys, 'plan:task_1', '2026-12-20'); expect(a.paid).toBe(true); keys = a.next;
    // unmark + re-mark does not call payOnce as a paid event: a second call the same day is refused
    const b = payOnce(keys, 'plan:task_1', '2026-12-20'); expect(b.paid).toBe(false);
    const c = payOnce(keys, 'plan:task_1', '2026-12-20'); expect(c.paid).toBe(false);
  });
  it('a different task on the same day still pays', () => {
    const a = payOnce({ 'plan:task_1': '2026-12-20' }, 'plan:task_2', '2026-12-20');
    expect(a.paid).toBe(true);
  });
  it('the same task pays again on the next day', () => {
    expect(payOnce({ 'plan:task_1': '2026-12-20' }, 'plan:task_1', '2026-12-21').paid).toBe(true);
  });
  it('an "ever" key never pays again', () => {
    expect(payOnce({ 'x': 'ever' }, 'x', '2027-01-01').paid).toBe(false);
  });
  it('drops entries from other days when it writes, so the record stays small', () => {
    const { next } = payOnce({ old: '2026-12-01', keep: 'ever', today: '2026-12-20' }, 'new', '2026-12-20');
    expect(next).toEqual({ keep: 'ever', today: '2026-12-20', new: '2026-12-20' });
  });
  it('reads old progress that has no paidKeys yet', () => {
    expect(payOnce(undefined, 'quiz:c9_a_1', '2026-12-20')).toEqual({ paid: true, next: { 'quiz:c9_a_1': '2026-12-20' } });
  });
  it('quiz retakes on the same day pay once per lesson', () => {
    const first = payOnce({}, 'quiz:c9_a_1', '2026-12-20');
    expect(payOnce(first.next, 'quiz:c9_a_1', '2026-12-20').paid).toBe(false);
    expect(payOnce(first.next, 'quiz:c9_a_2', '2026-12-20').paid).toBe(true);
  });
});

describe('Card Master: full deck only', () => {
  it('a deck is done only on its last card', () => {
    expect(deckDone(0, 5)).toBe(false);
    expect(deckDone(1, 5)).toBe(false); // card 2 of 5 is not the full deck
    expect(deckDone(3, 5)).toBe(false);
    expect(deckDone(4, 5)).toBe(true);
  });
  it('a one-card deck counts when it is shown', () => {
    expect(deckDone(0, 1)).toBe(true);
  });
  it('an empty deck never counts', () => {
    expect(deckDone(0, 0)).toBe(false);
  });
});

describe('Daily Missions: every row has a definition and a target', () => {
  it('each mission has a plain-words description', () => {
    for (const m of DAILY_MISSIONS) expect(m.desc, m.id).toBeTruthy();
  });
  it('each mission except take_quiz has a route', () => {
    for (const m of DAILY_MISSIONS) {
      if (m.id === 'take_quiz') continue;
      expect(MISSION_TARGETS[m.id], m.id).toMatch(/^\//);
    }
  });
});

describe('daily missions pay once per day (audit duplicate)', () => {
  const today = '2026-12-20';
  it('earn-100 pays once across two XP sources and a reload', () => {
    // flashcard deck crosses 100 XP today: review + earn-100 pay
    let progress = { xpDay: today, xpToday: 120, dailyMissions: {}, paidKeys: {} };
    const first = awardDailyMissions(progress, 'review_flashcards', today, DAILY_MISSIONS);
    expect(first.payouts.map(p => p.id).sort()).toEqual(['earn_100_xp', 'review_flashcards']);
    progress = JSON.parse(JSON.stringify(first.progress)); // reload
    progress.xpToday += 25; // wrong challenge attempt still grants play_activity
    const second = awardDailyMissions(progress, 'play_activity', today, DAILY_MISSIONS);
    expect(second.payouts.map(p => p.id)).toEqual(['play_activity']); // no second earn-100
    const third = awardDailyMissions(second.progress, 'play_activity', today, DAILY_MISSIONS);
    expect(third.payouts).toEqual([]);
  });
  it('either record alone (completed list or paidKeys) blocks a second payout', () => {
    const onlyList = { xpDay: today, xpToday: 150, dailyMissions: { [today]: { completed: ['earn_100_xp'] } } };
    expect(awardDailyMissions(onlyList, null, today, DAILY_MISSIONS).payouts).toEqual([]);
    const onlyKeys = { xpDay: today, xpToday: 150, paidKeys: { 'mission:earn_100_xp': today } };
    expect(awardDailyMissions(onlyKeys, null, today, DAILY_MISSIONS).payouts).toEqual([]);
  });
  it('missions pay again the next day', () => {
    const progress = { xpDay: '2026-12-21', xpToday: 130, dailyMissions: { [today]: { completed: ['earn_100_xp'] } }, paidKeys: { 'mission:earn_100_xp': today } };
    expect(awardDailyMissions(progress, null, '2026-12-21', DAILY_MISSIONS).payouts.map(p => p.id)).toEqual(['earn_100_xp']);
  });
});
