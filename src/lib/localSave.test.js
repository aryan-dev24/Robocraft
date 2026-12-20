import { describe, it, expect } from 'vitest';
import { loadRecords, saveRecord, deleteRecord } from './localSave.js';

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    map,
  };
}

describe('guest local saves', () => {
  it('a saved build persists and reloads (guest, no prompt, no account)', () => {
    const st = fakeStorage();
    const rec = { id: 'b1', name: 'Smart dustbin', components: [{ id: 'c1', type: 'arduino_uno' }], wires: [] };
    const res = saveRecord('robocraft_lab_builds', rec, st);
    expect(res.ok).toBe(true);
    // simulate reload: fresh read from the same storage
    expect(loadRecords('robocraft_lab_builds', st)).toEqual([rec]);
  });

  it('saving the same id replaces, not duplicates; old-format records still load', () => {
    const st = fakeStorage({ robocraft_designs: JSON.stringify([{ id: 'd1', name: 'Old', objects: [] }]) });
    expect(loadRecords('robocraft_designs', st)).toHaveLength(1);
    saveRecord('robocraft_designs', { id: 'd1', name: 'New name', objects: [{ id: 'o1' }] }, st);
    const list = loadRecords('robocraft_designs', st);
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('New name');
  });

  it('storage refusal is reported, not silent', () => {
    const st = { getItem: () => null, setItem: () => { throw new Error('full'); } };
    expect(saveRecord('k', { id: 'x' }, st).ok).toBe(false);
    expect(loadRecords('k', null)).toEqual([]);
    expect(loadRecords('k', fakeStorage({ k: 'not json' }))).toEqual([]);
  });

  it('delete removes only the named record', () => {
    const st = fakeStorage();
    saveRecord('k', { id: 'a' }, st); saveRecord('k', { id: 'b' }, st);
    expect(deleteRecord('k', 'a', st)).toEqual([{ id: 'b' }]);
    expect(loadRecords('k', st)).toEqual([{ id: 'b' }]);
  });
});
