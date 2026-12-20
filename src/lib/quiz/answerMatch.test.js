import { describe, it, expect } from 'vitest';
import { fillMatches, fillCheck, normalizeAnswer } from './answerMatch';
import { getAllLessons, getQuizForLesson, curricula } from '@/lib/curriculum';

describe('numbers are exact', () => {
  it('binary 1011 typed as 10 is wrong, 11 is right', () => {
    expect(fillMatches('10', '11')).toBe(false);
    expect(fillMatches('11', '11')).toBe(true);
    expect(fillMatches('1011', '11')).toBe(false);
  });
  it('no typo tolerance for digits (12 vs 11, 101 vs 100)', () => {
    expect(fillMatches('12', '11')).toBe(false);
    expect(fillMatches('101', '100')).toBe(false);
  });
  it('whitespace and thousands separators do not change the value', () => {
    expect(fillMatches('  11 ', '11')).toBe(true);
    expect(fillMatches('1,024', '1024')).toBe(true);
    expect(fillMatches('1024.0', '1024')).toBe(true);
    expect(fillMatches('1023', '1024')).toBe(false);
  });
});

describe('text matching', () => {
  it('ignores case, spacing and punctuation', () => {
    expect(fillMatches('  SENSE   think-act ', 'Sense-Think-Act')).toBe(true);
    expect(fillMatches('sense think act.', 'Sense-Think-Act')).toBe(true);
    expect(fillMatches('Input/Output device', 'input output device')).toBe(true);
  });
  it('accepts the term with one extra word (Sense-Think-Act Loop)', () => {
    expect(fillMatches('Sense-Think-Act Loop', 'Sense-Think-Act')).toBe(true);
    expect(fillCheck('Sense-Think-Act Loop', 'Sense-Think-Act')).toEqual({ correct: true, almost: false });
  });
  it('marks a partial multi-word term as almost, not correct', () => {
    expect(fillCheck('Sense-Think-Act', 'Sense-Think-Act Loop')).toEqual({ correct: false, almost: true });
    expect(fillMatches('Sense-Think-Act', 'Sense-Think-Act Loop')).toBe(false);
  });
  it('does not accept two extra words or unrelated words', () => {
    expect(fillMatches('Sense-Think-Act is a loop of sensing', 'Sense-Think-Act')).toBe(false);
    expect(fillMatches('motor', 'rotor')).toBe(false);
    expect(fillMatches('sensor', 'censor')).toBe(false);
  });
  it('allows a plural difference for a single word', () => {
    expect(fillMatches('motors', 'motor')).toBe(true);
    expect(fillMatches('sensor', 'sensors')).toBe(true);
  });
  it('allows a small typo in longer text only', () => {
    expect(fillMatches('microcontrollr', 'microcontroller')).toBe(true);
    expect(fillMatches('actuatr', 'actuator')).toBe(true);
    expect(fillMatches('contrl', 'microcontroller')).toBe(false);
  });
  it('empty answers never match', () => {
    expect(fillMatches('', '11')).toBe(false);
    expect(fillMatches('   ', 'binary')).toBe(false);
    expect(normalizeAnswer('  A-B  ')).toBe('a b');
  });
});

describe('audit: every fill-in answer in the curriculum', () => {
  it('each expected answer matches itself, and neighbouring numbers are rejected', () => {
    const problems = [];
    let count = 0;
    for (const classId of Object.keys(curricula)) {
      for (const lesson of getAllLessons(classId)) {
        for (const q of getQuizForLesson(classId, lesson.id)) {
          if (q.type !== 'fill') continue;
          count++;
          if (!fillMatches(q.answer, q.answer)) problems.push(`${classId}/${lesson.id}: "${q.answer}" does not match itself`);
          const n = Number(String(q.answer).replace(/,/g, ''));
          if (/^\d+$/.test(String(q.answer).trim())) {
            if (fillMatches(String(n + 1), q.answer) || fillMatches(String(n - 1), q.answer)) {
              problems.push(`${classId}/${lesson.id}: neighbouring number accepted for "${q.answer}"`);
            }
          }
        }
      }
    }
    expect(count).toBeGreaterThan(0);
    expect(problems).toEqual([]);
  });
});

describe('multi-word tolerance (Sense-Think-Act style)', () => {
  it('accepts hyphens, spaces, case and one extra word either side', () => {
    for (const given of ['Sense-Think-Act', 'sense think act', 'SENSE-THINK-ACT',
      'Sense-Think-Act Loop', 'the Sense-Think-Act', 'sense think act cycle']) {
      expect(fillMatches(given, 'Sense-Think-Act'), given).toBe(true);
    }
  });
  it('rejects a changed word and numeric neighbours', () => {
    expect(fillMatches('Sense-Think-Move', 'Sense-Think-Act')).toBe(false);
    expect(fillMatches('10', '11')).toBe(false);
    expect(fillMatches('12', '11')).toBe(false);
    expect(fillMatches('11.5', '11')).toBe(false);
    expect(fillMatches('-1', '1')).toBe(false);
  });
});
