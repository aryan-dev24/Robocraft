import { describe, it, expect } from 'vitest';
import { mergeClass } from './mergeProgress';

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
});
