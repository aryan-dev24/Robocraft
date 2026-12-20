import { describe, it, expect } from 'vitest';
import {
  gruebler, fourBar, grashof, sliderCrank, sliderStroke, sliderRange,
  quickReturnRatio, fk2R, ik2R, gearTrain, gearChallengeOk,
  angularSwingDeg, validArcDeg,
} from './mechanisms';

const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

describe('gruebler', () => {
  it('four-bar and slider-crank have 1 DOF', () => {
    expect(gruebler(4, 4)).toBe(1);
  });
  it('cam with flat follower: higher pair counts once', () => {
    expect(gruebler(3, 2, 1)).toBe(1);
  });
  it('triangle truss is a structure', () => {
    expect(gruebler(3, 3)).toBe(0);
  });
});

describe('fourBar', () => {
  const L = { a: 30, b: 90, c: 70, d: 80 };
  it('keeps every link length at every crank angle', () => {
    for (let i = 0; i < 360; i += 7) {
      const s = fourBar(L, (i * Math.PI) / 180);
      expect(s.locked).toBe(false);
      expect(dist(s.A, s.B)).toBeCloseTo(L.a, 9);
      expect(dist(s.B, s.C)).toBeCloseTo(L.b, 9);
      expect(dist(s.D, s.C)).toBeCloseTo(L.c, 9);
      expect(dist(s.A, s.D)).toBeCloseTo(L.d, 9);
    }
  });
  it('reports locked when the coupler cannot reach', () => {
    const s = fourBar({ a: 120, b: 10, c: 10, d: 10 }, Math.PI);
    expect(s.locked).toBe(true);
    expect(s.C).toBeNull();
  });
  it('default lab linkage is a crank-rocker swinging under the 80° challenge', () => {
    expect(grashof(L).type).toBe('Crank-rocker');
    const outs = [];
    for (let i = 0; i < 360; i += 2) outs.push(fourBar(L, (i * Math.PI) / 180).out);
    expect(angularSwingDeg(outs)).toBeGreaterThan(50);
    expect(angularSwingDeg(outs)).toBeLessThan(80);
  });
});

describe('grashof', () => {
  it('classifies by where the shortest link sits', () => {
    expect(grashof({ a: 30, b: 90, c: 70, d: 80 }).type).toBe('Crank-rocker');
    expect(grashof({ a: 90, b: 70, c: 80, d: 30 }).type).toBe('Double-crank (drag link)');
    expect(grashof({ a: 70, b: 30, c: 80, d: 90 }).type).toBe('Double-rocker (Grashof)');
    expect(grashof({ a: 80, b: 30, c: 40, d: 60 }).type).toBe('Triple-rocker (non-Grashof)');
    expect(grashof({ a: 30, b: 50, c: 60, d: 40 }).type).toBe('Change-point');
  });
});

describe('angularSwingDeg', () => {
  it('does not inflate a swing crossing the ±180° line', () => {
    const deg = (d) => (d * Math.PI) / 180;
    expect(angularSwingDeg([deg(170), deg(180), deg(-170)])).toBeCloseTo(20, 9);
    expect(angularSwingDeg([deg(10), deg(40), deg(25)])).toBeCloseTo(30, 9);
    expect(angularSwingDeg([])).toBe(0);
  });
});

describe('validArcDeg', () => {
  it('finds a rocking arc that wraps past 0°', () => {
    // valid at 350°, 0°, 10° (step 10°), jammed elsewhere
    const valid = Array.from({ length: 36 }, (_, i) => i >= 35 || i <= 1);
    expect(validArcDeg(valid, 10)).toEqual([350, 370]);
  });
  it('finds a plain arc and the empty case', () => {
    const valid = Array.from({ length: 36 }, (_, i) => i >= 5 && i <= 9);
    expect(validArcDeg(valid, 10)).toEqual([50, 90]);
    expect(validArcDeg(Array(36).fill(false), 10)).toBeNull();
  });
});

describe('slider-crank', () => {
  it('slider stays on its guide line with the rod length preserved', () => {
    const P = { r: 30, l: 90, e: 20 };
    for (let i = 0; i < 360; i += 11) {
      const s = sliderCrank(P, (i * Math.PI) / 180);
      expect(s.locked).toBe(false);
      expect(s.C[1]).toBe(20);
      expect(dist(s.B, s.C)).toBeCloseTo(90, 9);
    }
  });
  it('range extremes match a numeric sweep, including offset', () => {
    for (const P of [{ r: 30, l: 90, e: 0 }, { r: 60, l: 110, e: 40 }, { r: 40, l: 100, e: -25 }]) {
      let xmin = Infinity, xmax = -Infinity;
      for (let i = 0; i < 7200; i++) {
        const { x } = sliderCrank(P, (i / 7200) * Math.PI * 2);
        xmin = Math.min(xmin, x); xmax = Math.max(xmax, x);
      }
      const range = sliderRange(P);
      expect(range.xmin).toBeCloseTo(xmin, 2);
      expect(range.xmax).toBeCloseTo(xmax, 2);
      expect(sliderStroke(P)).toBeCloseTo(xmax - xmin, 2);
    }
  });
  it('in-line stroke is exactly twice the crank; too-short rod has no stroke', () => {
    expect(sliderStroke({ r: 40, l: 90, e: 0 })).toBe(80);
    expect(sliderRange({ r: 60, l: 70, e: 40 })).toBeNull();
    expect(sliderStroke({ r: 60, l: 70, e: 40 })).toBeNull();
  });
  it('quick-return ratio is 1 in line and > 1 for either offset sign', () => {
    expect(quickReturnRatio({ r: 30, l: 90, e: 0 })).toBe(1);
    const plus = quickReturnRatio({ r: 30, l: 90, e: 20 });
    const minus = quickReturnRatio({ r: 30, l: 90, e: -20 });
    expect(plus).toBeGreaterThan(1);
    expect(minus).toBeCloseTo(plus, 12);
    // numeric check: crank angles at the two slider extremes split the turn
    const P = { r: 30, l: 90, e: 20 };
    let lo = [Infinity, 0], hi = [-Infinity, 0];
    for (let i = 0; i < 36000; i++) {
      const th = (i / 36000) * Math.PI * 2;
      const { x } = sliderCrank(P, th);
      if (x < lo[0]) lo = [x, th];
      if (x > hi[0]) hi = [x, th];
    }
    const arc = Math.abs(hi[1] - lo[1]);
    const numeric = Math.max(arc, Math.PI * 2 - arc) / Math.min(arc, Math.PI * 2 - arc);
    expect(plus).toBeCloseTo(numeric, 2);
  });
});

describe('2R arm', () => {
  it('IK round-trips through FK for both elbow solutions', () => {
    for (const elbowUp of [true, false]) {
      const { t1, t2 } = ik2R(80, 60, 90, 60, elbowUp);
      const { E, T } = fk2R(80, 60, t1, t2);
      expect(T[0]).toBeCloseTo(90, 9);
      expect(T[1]).toBeCloseTo(60, 9);
      expect(dist([0, 0], E)).toBeCloseTo(80, 9);
      expect(dist(E, T)).toBeCloseTo(60, 9);
    }
  });
  it('elbow-up really puts the elbow above the shoulder→target line', () => {
    const up = ik2R(80, 60, 90, 60, true);
    const down = ik2R(80, 60, 90, 60, false);
    expect(fk2R(80, 60, up.t1, up.t2).E[1]).toBeGreaterThan(fk2R(80, 60, down.t1, down.t2).E[1]);
  });
  it('unreachable targets return null', () => {
    expect(ik2R(80, 60, 200, 0)).toBeNull();
    expect(ik2R(80, 60, 5, 0)).toBeNull(); // inside |L1 − L2|
  });
});

describe('gears', () => {
  it('ratio multiplies per pair and direction flips per mesh', () => {
    expect(gearTrain([[12, 36]])).toEqual({ ratio: 3, outputDirection: -1 });
    expect(gearTrain([[12, 36], [12, 24]])).toEqual({ ratio: 6, outputDirection: 1 });
  });
  it('challenge needs 6:1, same direction, AND the stated 300 rpm motor', () => {
    expect(gearChallengeOk({ ratio: 6, outputDirection: 1, rpm: 300 })).toBe(true);
    expect(gearChallengeOk({ ratio: 6, outputDirection: 1, rpm: 200 })).toBe(false);
    expect(gearChallengeOk({ ratio: 6, outputDirection: -1, rpm: 300 })).toBe(false);
    expect(gearChallengeOk({ ratio: 9, outputDirection: 1, rpm: 300 })).toBe(false);
  });
  it('lab defaults do not pre-solve the challenge', () => {
    // defaults in MechanismLab GearsTab: a=12, b=36, c=12, d=36, 200 rpm
    const { ratio, outputDirection } = gearTrain([[12, 36], [12, 36]]);
    expect(gearChallengeOk({ ratio, outputDirection, rpm: 200 })).toBe(false);
    expect(gearChallengeOk({ ratio, outputDirection, rpm: 300 })).toBe(false);
  });
});
