import { describe, it, expect } from 'vitest';
import { gradeAttempt, keywordHit, neededPoints, MAX_ATTEMPTS, MIN_WORDS } from './challengeScore';
import { ENGINEERING_CHALLENGES } from '@/lib/curriculum/engineeringChallenges';

const CH = ENGINEERING_CHALLENGES.find(c => c.id === 'ch_ultrasonic_drift');
const REASON = CH.levels[1]; // type 'reason'
const MCQ = CH.levels[0];    // type 'mcq', answer 1

describe('keyword matching', () => {
  it('matches whole words and word starts for longer keywords', () => {
    expect(keywordHit('add a filter to the readings', 'filter')).toBe(true);
    expect(keywordHit('the filtering step', 'filter')).toBe(true);
    expect(keywordHit('a decoupling capacitor', 'decoupl')).toBe(true);
  });
  it('short keywords must be whole words', () => {
    expect(keywordHit('the kiss of the robot', 'ki')).toBe(false);
    expect(keywordHit('set ki gain', 'ki')).toBe(true);
  });
  it('random letters match nothing', () => {
    expect(keywordHit('asdf qwer zxcv', 'power')).toBe(false);
  });
});

describe('reasoning levels', () => {
  it('"asdf" (the reported bug) covers nothing and is not solved', () => {
    const r = gradeAttempt(REASON, { answer: 'asdf' }, CH);
    expect(r.covered.length).toBe(0);
    expect(r.solved).toBe(false);
    expect(r.total).toBe(4);
    expect(r.needed).toBe(2);
  });
  it('long gibberish with no key points is not solved', () => {
    const r = gradeAttempt(REASON, { answer: 'asdf qwer zxcv uiop hjkl bnm asdf qwer zxcv' }, CH);
    expect(r.solved).toBe(false);
  });
  it('a real answer that covers two key points is solved', () => {
    const answer = 'The sensor may be getting electrical noise, so I would check the power supply and add a filter to smooth the readings.';
    const r = gradeAttempt(REASON, { answer }, CH);
    expect(r.covered.length).toBeGreaterThanOrEqual(2);
    expect(r.solved).toBe(true);
  });
  it('one key point is not enough (below the threshold)', () => {
    const answer = 'I would start by checking the power supply carefully and then testing the wiring again.';
    const r = gradeAttempt(REASON, { answer }, CH);
    expect(r.covered.length).toBe(1);
    expect(r.solved).toBe(false);
  });
  it('a very short answer cannot solve even with a keyword', () => {
    expect(gradeAttempt(REASON, { answer: 'power filter' }, CH).solved).toBe(false);
    expect(MIN_WORDS).toBeGreaterThan(2);
  });
  it('threshold is half the key points, rounded up', () => {
    expect(neededPoints(4)).toBe(2);
    expect(neededPoints(3)).toBe(2);
    expect(neededPoints(5)).toBe(3);
  });
});

describe('multiple-choice level', () => {
  it('only the correct option solves it', () => {
    expect(gradeAttempt(MCQ, { selected: 1 }, CH)).toMatchObject({ solved: true, correct: true });
    expect(gradeAttempt(MCQ, { selected: 0 }, CH)).toMatchObject({ solved: false, correct: false });
    expect(gradeAttempt(MCQ, { selected: null }, CH).solved).toBe(false);
  });
});

it('gives a fixed number of attempts', () => {
  expect(MAX_ATTEMPTS).toBe(3);
});
