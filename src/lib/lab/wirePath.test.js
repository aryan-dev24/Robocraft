import { describe, it, expect } from 'vitest';
import { wirePath, stubEnd, STUB } from './wirePath.js';
import { LAB_EXPERIMENTS } from './labExperiments.js';
import { getDef, pinLocalPos } from './labComponents.js';
import { starterBuild } from './starterBuild.js';

describe('wire routing endpoints', () => {
  it('HC-SR04 TRIG and ECHO wires end on their own pins, not VCC', () => {
    const def = getDef('ultrasonic');
    const vcc = pinLocalPos(def, 'VCC');
    const trig = pinLocalPos(def, 'TRIG');
    const echo = pinLocalPos(def, 'ECHO');
    // distinct, ordered pin coordinates along the bottom edge
    expect(vcc.x).toBeLessThan(trig.x);
    expect(trig.x).toBeLessThan(echo.x);
    expect(echo.x - trig.x).toBeGreaterThanOrEqual(20);
    const uno = { x: 420, y: 160 };
    const off = { x: 620, y: 160 };
    const at = (p) => ({ x: off.x + p.x, y: off.y + p.y });
    const trigPath = wirePath(uno, 'top', at(trig), 'bottom');
    const echoPath = wirePath({ x: 446, y: 160 }, 'top', at(echo), 'bottom');
    // final segment is the vertical stub into the exact pin
    expect(trigPath.endsWith(`L ${at(trig).x} ${at(trig).y}`)).toBe(true);
    expect(echoPath.endsWith(`L ${at(echo).x} ${at(echo).y}`)).toBe(true);
    expect(stubEnd(at(trig), 'bottom')).toEqual({ x: at(trig).x, y: at(trig).y + STUB });
    expect(stubEnd(at(echo), 'bottom').x).not.toBe(stubEnd(at(trig), 'bottom').x);
  });

  it('every template wire endpoint is a real pin with distinct coordinates per part', () => {
    for (const exp of LAB_EXPERIMENTS) {
      const { placed, preWired } = starterBuild(exp, () => Math.random().toString(36).slice(2));
      const byId = Object.fromEntries(placed.map(p => [p.id, p]));
      const seenByComp = {};
      for (const w of preWired) {
        for (const end of [w.from, w.to]) {
          const comp = byId[end.compId];
          expect(comp, `${exp.id}: ${end.compId}`).toBeTruthy();
          const def = getDef(comp.type);
          const pos = pinLocalPos(def, end.pinId);
          expect(pos, `${exp.id}: ${comp.type}.${end.pinId}`).not.toBeNull();
          const key = `${end.compId}:${end.pinId}`;
          const coord = `${pos.x},${pos.y}`;
          // two different pins of the same part never share a coordinate
          const prev = Object.entries(seenByComp[end.compId] || {})
            .find(([pin, c]) => c === coord && pin !== end.pinId);
          expect(prev, `${exp.id}: ${key} shares coordinate with ${prev?.[0]}`).toBeUndefined();
          (seenByComp[end.compId] ||= {})[end.pinId] = coord;
        }
      }
    }
  });
});
