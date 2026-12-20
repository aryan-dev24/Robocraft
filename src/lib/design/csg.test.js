import { describe, it, expect } from 'vitest';
import { combine, volume } from './csg';
import { makeGroup, objectSoup } from './shapes';

const solid = { id: 'a', type: 'box', size: [40, 40, 20], pos: [0, 0, 0], rot: [0, 0, 0], hole: false, color: '#ef4444' };
const cylHole = { id: 'b', type: 'cylinder', size: [10, 10, 30], pos: [0, 0, 0], rot: [0, 0, 0], hole: true, color: '#64748b' };

describe('hole + group actually cuts', () => {
  it('subtracts a cylinder hole through a box', () => {
    const before = volume(objectSoup(solid));
    expect(before).toBeCloseTo(40 * 40 * 20, 0);
    const grouped = makeGroup([solid, cylHole]);
    const after = volume(objectSoup(grouped));
    const expected = 40 * 40 * 20 - Math.PI * 5 * 5 * 20;
    expect(after).toBeLessThan(before);
    expect(Math.abs(after - expected) / expected).toBeLessThan(0.02);
  });

  it('subtracts a box hole exactly', () => {
    const grouped = makeGroup([solid, { ...cylHole, type: 'box' }]);
    expect(volume(objectSoup(grouped))).toBeCloseTo(40 * 40 * 20 - 10 * 10 * 20, 0);
  });

  it('a hole that misses the solid cuts nothing', () => {
    const grouped = makeGroup([solid, { ...cylHole, pos: [200, 0, 0] }]);
    expect(volume(objectSoup(grouped))).toBeCloseTo(40 * 40 * 20, 0);
  });

  it('combine unions overlapping solids without double-counting', () => {
    const a = objectSoup(solid);
    const b = objectSoup({ ...solid, id: 'c', pos: [20, 5, 5] });
    // Overlap is 20 × 35 × 15; union = 2 boxes − overlap.
    expect(volume(combine([a, b], []))).toBeCloseTo(2 * 40 * 40 * 20 - 20 * 35 * 15, 0);
  });
});
