import { describe, it, expect } from 'vitest';
import { daysLeft, todaysPlan, localDay, MAX_CHAPTER_TASKS_PER_DAY } from './examPlan';
import { getAllLessons } from '@/lib/curriculum';

const today = new Date(2026, 11, 20); // 20 Dec 2026, local
const inDays = (n) => localDay(new Date(2026, 11, 20 + n));
const base = (over = {}) => ({
  completedLessons: [], quizScores: {}, flashcardReviews: {},
  examSeason: { name: 'Board exam', date: inDays(20) }, examPlanDone: {}, ...over,
});

describe('daysLeft', () => {
  it('counts whole calendar days, exam today is 0', () => {
    expect(daysLeft(inDays(0), today)).toBe(0);
    expect(daysLeft(inDays(1), today)).toBe(1);
    expect(daysLeft(inDays(30), today)).toBe(30);
    expect(daysLeft(inDays(-1), today)).toBe(-1);
  });
  it('rejects malformed and overflow dates instead of guessing', () => {
    expect(daysLeft('', today)).toBeNull();
    expect(daysLeft(null, today)).toBeNull();
    expect(daysLeft('20-12-2026', today)).toBeNull();
    expect(daysLeft('2026-02-31', today)).toBeNull();
    expect(daysLeft('2026-13-01', today)).toBeNull();
  });
});

describe('todaysPlan on/off', () => {
  it('turned off, missing, past or invalid exam means no plan', () => {
    expect(todaysPlan('class_10', base({ examSeason: null }), today)).toBeNull();
    expect(todaysPlan('class_10', base({ examSeason: { name: 'X', date: inDays(10), enabled: false } }), today)).toBeNull();
    expect(todaysPlan('class_10', base({ examSeason: { name: 'X', date: inDays(-1) } }), today)).toBeNull();
    expect(todaysPlan('class_10', base({ examSeason: { name: 'X', date: 'soon' } }), today)).toBeNull();
    expect(todaysPlan('class_10', {}, today)).toBeNull();
    expect(todaysPlan('class_10', null, today)).toBeNull();
  });
});

describe('todaysPlan maths', () => {
  it('revision days exclude the final 7 calendar days (exam day included)', () => {
    // Exam in 13 days: 7 revision days, then left 6..0 is the paper week.
    const plan = todaysPlan('class_10', base({ examSeason: { name: 'X', date: inDays(13) } }), today);
    expect(plan.left).toBe(13);
    expect(plan.studyDays).toBe(7);
    const total = getAllLessons('class_10').length;
    expect(plan.remaining).toBe(total); // nothing mastered yet
    expect(plan.perDay).toBe(Math.ceil(total / 7));
    // perDay x studyDays covers every remaining chapter; one fewer would not.
    expect(plan.perDay * plan.studyDays).toBeGreaterThanOrEqual(plan.remaining);
    expect((plan.perDay - 1) * plan.studyDays).toBeLessThan(plan.remaining);
  });

  it('chapter tasks shown never exceed the daily cap, and infeasibility is reported', () => {
    const plan = todaysPlan('class_10', base({ examSeason: { name: 'X', date: inDays(13) } }), today);
    const chapters = plan.tasks.filter(t => t.kind === 'chapter');
    expect(chapters.length).toBe(Math.min(plan.perDay, MAX_CHAPTER_TASKS_PER_DAY));
    expect(plan.feasible).toBe(plan.perDay <= MAX_CHAPTER_TASKS_PER_DAY);
  });

  it('final week: no chapter tasks, a full paper instead', () => {
    for (const left of [0, 1, 6]) {
      const plan = todaysPlan('class_10', base({ examSeason: { name: 'X', date: inDays(left) } }), today);
      expect(plan.studyDays).toBe(0);
      expect(plan.perDay).toBe(0);
      expect(plan.tasks.some(t => t.kind === 'chapter')).toBe(false);
      expect(plan.tasks.some(t => t.id === 'paper')).toBe(true);
    }
  });

  it('a comfortable plan is feasible and shows exactly perDay chapters', () => {
    const lessons = getAllLessons('class_10');
    // Master all but 4 lessons (completed + perfect quiz + flashcards = 1.0).
    const mastered = lessons.slice(4);
    const progress = base({
      examSeason: { name: 'X', date: inDays(20) }, // 14 study days
      completedLessons: mastered.map(l => l.id),
      quizScores: Object.fromEntries(mastered.map(l => [l.id, [{ percentage: 100 }]])),
      flashcardReviews: Object.fromEntries(mastered.map(l => [l.id, { seen: 1 }])),
    });
    const plan = todaysPlan('class_10', progress, today);
    expect(plan.remaining).toBe(4);
    expect(plan.perDay).toBe(1); // ceil(4/14)
    expect(plan.feasible).toBe(true);
    expect(plan.tasks.filter(t => t.kind === 'chapter')).toHaveLength(1);
  });
});

describe('auto-mark only on real completion', () => {
  it('opening a lesson does not tick it; completing it does', () => {
    const lessons = getAllLessons('class_10');
    const first = lessons[0];
    const opened = todaysPlan('class_10', base({ recentlyViewed: [first.id] }), today);
    expect(opened.tasks.filter(t => t.kind === 'chapter').every(t => !t.done)).toBe(true);

    // Completed but not mastered (0.45) -> still in the plan, auto-ticked.
    const donePlan = todaysPlan('class_10', base({ completedLessons: [first.id] }), today);
    const task = donePlan.tasks.find(t => t.id === `rev_${first.id}`);
    if (task) expect(task.done).toBe(true);
    // No chapter task is ticked for a lesson that is not completed.
    for (const t of donePlan.tasks.filter(x => x.kind === 'chapter' && x.done)) {
      expect(t.id).toBe(`rev_${first.id}`);
    }
  });

  it('manual ticks for today still count, yesterday\'s do not', () => {
    const plan0 = todaysPlan('class_10', base(), today);
    const id = plan0.tasks[0].id;
    const manual = todaysPlan('class_10', base({ examPlanDone: { [localDay(today)]: [id] } }), today);
    expect(manual.tasks.find(t => t.id === id).done).toBe(true);
    const yesterday = localDay(new Date(2026, 11, 19));
    const stale = todaysPlan('class_10', base({ examPlanDone: { [yesterday]: [id] } }), today);
    expect(stale.tasks.find(t => t.id === id).done).toBe(false);
  });
});
