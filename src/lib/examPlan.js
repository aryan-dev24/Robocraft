// Exam-season planner: given the exam date, spread the chapters that still need
// work over the days left, keep the last week for full papers, and build a short
// checklist for today.
import { getAllLessons } from '@/lib/curriculum';
import { lessonMastery } from '@/lib/adaptive';
import { dueCards } from '@/lib/srs';

export const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Whole calendar days from today (local) to the exam date. Computed on UTC
// midnights of the local calendar dates so a DST change in between can never
// make it 6.96 or 7.04 days. Invalid / malformed dates return null (plan off).
export function daysLeft(examDate, today = new Date()) {
  if (typeof examDate !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(examDate);
  if (!m) return null;
  const examUtc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  // Reject overflow dates like 2026-02-31, which Date.UTC would roll over.
  const check = new Date(examUtc);
  if (check.getUTCFullYear() !== Number(m[1]) || check.getUTCMonth() !== Number(m[2]) - 1 || check.getUTCDate() !== Number(m[3])) return null;
  const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((examUtc - todayUtc) / 86400000);
}

// Chapters shown per day at most. If more than this would be needed to finish
// in time, perDay reports the real number needed and `feasible` is false —
// the plan never quietly promises fewer chapters than the maths requires.
export const MAX_CHAPTER_TASKS_PER_DAY = 3;

export function todaysPlan(classId, progress, today = new Date()) {
  const exam = progress?.examSeason;
  // Turned off (no exam, or explicitly disabled) or already over: no plan.
  if (!exam || exam.enabled === false) return null;
  const left = daysLeft(exam.date, today);
  if (left === null || left < 0) return null;

  const lessons = getAllLessons(classId);
  // chapters ordered weakest first
  const ranked = lessons.map(l => ({ l, m: lessonMastery(l, progress) })).sort((a, b) => a.m - b.m);
  const toRevise = ranked.filter(x => x.m < 0.7);

  // The final 7 calendar days (exam day included: left 0..6) are for papers,
  // so chapter revision gets the days before that: left - 6 of them, today
  // included. E.g. exam in 13 days -> 7 revision days, then the paper week.
  const inFinalWeek = left <= 6;
  const studyDays = inFinalWeek ? 0 : left - 6;
  const perDay = studyDays > 0 ? Math.ceil(toRevise.length / studyDays) : 0;
  const chapterTasksToday = Math.min(perDay, MAX_CHAPTER_TASKS_PER_DAY, toRevise.length);
  const feasible = perDay <= MAX_CHAPTER_TASKS_PER_DAY;

  const completed = new Set(progress.completedLessons || []);
  const tasks = [];
  toRevise.slice(0, chapterTasksToday).forEach(({ l }) => tasks.push({
    id: `rev_${l.id}`,
    kind: 'chapter',
    label: `Revise: ${l.title}`,
    to: `/lesson/${l.id}`,
    // Auto-marked only on real completion: the lesson itself is completed.
    // Merely opening it (recentlyViewed) never ticks the plan.
    autoDone: completed.has(l.id),
  }));
  const due = dueCards(classId, progress).cards.length;
  if (due) tasks.push({ id: 'srs', kind: 'srs', label: `Spaced review (${due} cards)`, to: '/revision', autoDone: false });
  if (left <= 14) {
    if (inFinalWeek || left % 2 === 0) tasks.push({ id: 'paper', kind: 'paper', label: inFinalWeek ? 'Full sample paper (timed)' : 'Section A practice paper', to: '/exam', autoDone: false });
  } else {
    tasks.push({ id: 'questions', kind: 'questions', label: 'Write 3 long answers from the question bank', to: '/exam', autoDone: false });
  }
  if (classId !== 'class_9' && !inFinalWeek && left % 3 === 0) tasks.push({ id: 'numericals', kind: 'numericals', label: '10 numericals', to: '/problems', autoDone: false });

  const done = (progress.examPlanDone || {})[localDay(today)] || [];
  return {
    left,
    exam,
    tasks: tasks.map(t => ({ ...t, done: t.autoDone || done.includes(t.id) })),
    remaining: toRevise.length,
    perDay,
    studyDays,
    feasible,
  };
}
