import { describe, it, expect } from 'vitest';
import { arenaCodeKey, loadArenaCode, saveArenaCode, resolveInitialCode } from './codeState';
import { TASKS } from './tasks';

const fakeStorage = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

describe('arena per-task code state', () => {
  it('saves each task under its own key with no bleed across tasks', () => {
    const store = fakeStorage();
    saveArenaCode('line', '// line code', store);
    saveArenaCode('maze', '// maze code', store);
    expect(loadArenaCode('line', store)).toBe('// line code');
    expect(loadArenaCode('maze', store)).toBe('// maze code');
    expect(loadArenaCode('edge', store)).toBeNull();
    expect(arenaCodeKey('line')).not.toBe(arenaCodeKey('maze'));
  });

  it('opens with starter code when nothing is saved, saved code when there is', () => {
    const task = TASKS.find((t) => t.id === 'line');
    expect(resolveInitialCode(task, null).code).toBe(task.starter);
    expect(resolveInitialCode(task, '// mine').code).toBe('// mine');
    // A deliberately cleared editor stays cleared.
    expect(resolveInitialCode(task, '').code).toBe('');
  });

  it('flags saved sample solution so it cannot earn XP on reopen', () => {
    const task = TASKS.find((t) => t.id === 'line');
    expect(resolveInitialCode(task, task.solution).usedSolution).toBe(true);
    expect(resolveInitialCode(task, task.starter).usedSolution).toBe(false);
    expect(resolveInitialCode(task, null).usedSolution).toBe(false);
  });

  it('every task has starter code; sample exists except free practice', () => {
    for (const t of TASKS) {
      expect(typeof t.starter, t.id).toBe('string');
      expect(t.starter.trim().length, t.id).toBeGreaterThan(0);
      const { hasSolution } = resolveInitialCode(t, null);
      if (t.id === 'free') expect(hasSolution).toBe(false);
      else {
        expect(hasSolution, t.id).toBe(true);
        expect(t.solution, t.id).not.toBe(t.starter);
      }
    }
  });
});
