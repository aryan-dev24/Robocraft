import { describe, it, expect } from 'vitest';
import { generateQuizForLesson } from './quizGenerator';
import { dedupeMatchPairs, generateMatchGame } from './flashcardData';
import { class6Data } from './class6';
import { class7Data } from './class7';
import { class8Data } from './class8';
import { curricula, getAllLessons } from './index';

const JUNIOR = [class6Data, class7Data, class8Data];
const META = /key idea in|also covers which|teaches you to|covered in this lesson|according to this lesson/i;

describe('generated quiz: no meta questions about the lesson itself', () => {
  for (const data of JUNIOR) {
    const lessons = data.subjects.flatMap(s => s.lessons);
    for (const lesson of lessons) {
      it(`${lesson.id} (${lesson.title}) has content questions, no meta MCQs`, () => {
        const quiz = generateQuizForLesson(lesson, lessons);
        expect(quiz.length).toBeGreaterThan(0);
        for (const q of quiz) {
          expect(q.q, q.q).not.toMatch(META);
          if (q.type === 'mcq') {
            expect(q.options.length).toBeGreaterThanOrEqual(3);
            expect(new Set(q.options.map(o => o.toLowerCase().trim())).size).toBe(q.options.length);
            expect(q.options[q.answer]).toBeTruthy();
          }
        }
      });
    }
  }
});

describe('match pairs dedupe', () => {
  it('drops duplicate lefts, duplicate rights and echoes', () => {
    const pairs = dedupeMatchPairs([
      { left: 'Sensor', right: 'Measures distance' },
      { left: 'sensor', right: 'Something else entirely' },
      { left: 'Actuator', right: 'Measures distance' },
      { left: 'Motor', right: 'Motor' },
      { left: 'Servo', right: 'Turns to a set angle' },
      { left: '', right: 'No left side' },
    ]);
    expect(pairs).toEqual([
      { left: 'Sensor', right: 'Measures distance' },
      { left: 'Servo', right: 'Turns to a set angle' },
    ]);
  });

  it('generated match games never repeat a side (Classes 6–8)', () => {
    for (const data of JUNIOR) {
      const lessons = data.subjects.flatMap(s => s.lessons);
      for (const lesson of lessons) {
        const pairs = generateMatchGame(lesson, generateQuizForLesson(lesson, lessons));
        const lefts = pairs.map(p => p.left.toLowerCase().trim());
        const rights = pairs.map(p => p.right.toLowerCase().trim());
        expect(new Set(lefts).size, lesson.id).toBe(lefts.length);
        expect(new Set(rights).size, lesson.id).toBe(rights.length);
      }
    }
  });

  it('quiz top-up cannot add a pair whose answer is already used', () => {
    const lesson = { id: 'x', title: 'X', theory: '', keyConcepts: [] };
    const quiz = [
      { type: 'mcq', q: 'First question?', options: ['Same answer', 'a', 'b', 'c'], answer: 0 },
      { type: 'mcq', q: 'Second question?', options: ['Same answer', 'a', 'b', 'c'], answer: 0 },
      { type: 'mcq', q: 'First question?', options: ['Other answer', 'a', 'b', 'c'], answer: 0 },
    ];
    expect(generateMatchGame(lesson, quiz)).toHaveLength(1);
  });
});

describe('generated quiz quality (all classes)', () => {
  it('definition MCQs do not label the correct option with the term asked', () => {
    const problems = [];
    for (const classId of Object.keys(curricula)) {
      const lessons = getAllLessons(classId);
      for (const lesson of lessons) {
        for (const q of generateQuizForLesson(lesson, lessons)) {
          const m = q.q.match(/^Which statement describes "(.+)"\?$/);
          if (!m) continue;
          const term = m[1].toLowerCase();
          q.options.forEach((o) => {
            if (o.toLowerCase().startsWith(`${term}:`)) problems.push(`${classId}/${lesson.id}: labelled option "${o}"`);
          });
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('mapping true/false questions are not all true', () => {
    let sawFalse = false;
    for (const classId of Object.keys(curricula)) {
      const lessons = getAllLessons(classId);
      for (const lesson of lessons) {
        for (const q of generateQuizForLesson(lesson, lessons)) {
          if (q.type === 'tf' && q.q.includes('→') && q.answer === false) sawFalse = true;
        }
      }
    }
    expect(sawFalse).toBe(true);
  });
});
