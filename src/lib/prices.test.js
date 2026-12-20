import { describe, it, expect } from 'vitest';
import { affordability, mysteryBoxStats } from './prices';
import { MYSTERY_BOXES } from './gamification';

describe('affordability', () => {
  it('exact balance is affordable, one short is not', () => {
    expect(affordability(50, 50)).toEqual({ affordable: true, need: 0 });
    expect(affordability(49, 50)).toEqual({ affordable: false, need: 1 });
    expect(affordability(0, 300).need).toBe(300);
    expect(affordability(undefined, 10)).toEqual({ affordable: false, need: 10 });
  });
});

describe('mystery box disclosure', () => {
  it('every real box is coin-negative on average and says so in the numbers', () => {
    for (const box of MYSTERY_BOXES) {
      const s = mysteryBoxStats(box);
      expect(s.netCoins).toBeLessThan(0);
      expect(s.expectedCoins).toBeLessThan(box.cost);
      // You can never even break even on coins with the current boxes.
      expect(s.coinRange[1]).toBeLessThan(box.cost);
      expect(s.breakEvenChance).toBe(0);
      expect(s.expectedXp).toBeGreaterThan(0);
    }
  });

  it('expected values are the uniform midpoints', () => {
    const s = mysteryBoxStats(MYSTERY_BOXES[0]); // 50 coins: 10-30 coins + 20-50 XP
    expect(s.expectedCoins).toBe(20);
    expect(s.expectedXp).toBe(35);
    expect(s.netCoins).toBe(-30);
    expect(s.coinRange).toEqual([10, 30]);
    expect(s.xpRange).toEqual([20, 50]);
  });

  it('break-even chance is exact for a box that can pay back', () => {
    const s = mysteryBoxStats({ cost: 20, rewards: [{ type: 'coins', min: 10, max: 30 }] });
    expect(s.breakEvenChance).toBeCloseTo(11 / 21, 10); // 20..30 of 10..30
    expect(s.netCoins).toBe(0);
  });
});
