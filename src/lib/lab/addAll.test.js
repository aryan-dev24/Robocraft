import { describe, it, expect } from 'vitest';
import { planAddAll, layoutBuild } from './addAll.js';
import { makeSafeBuild } from './safeBuild.js';
import { getDef } from './labComponents.js';

describe('Add All plan', () => {
  it('adds the whole recommendation to an empty project', () => {
    expect(planAddAll([], ['arduino_uno', 'led', 'resistor'])).toEqual({
      add: ['arduino_uno', 'led', 'resistor'], skipped: [],
    });
  });

  it('does not add a second board when one is already on the canvas', () => {
    const plan = planAddAll(['arduino_uno', 'led'], ['arduino_uno', 'led', 'resistor']);
    expect(plan.add).toEqual(['resistor']);
    expect(plan.skipped).toEqual(['arduino_uno', 'led']);
  });

  it('tops up a repeated part to the requested count, no more', () => {
    // one LED already placed, two requested -> only one more
    const plan = planAddAll(['led'], ['led', 'led']);
    expect(plan.add).toEqual(['led']);
    expect(plan.skipped).toEqual(['led']);
  });

  it('adds nothing when everything requested is already there', () => {
    const plan = planAddAll(['arduino_uno', 'servo'], ['servo', 'arduino_uno']);
    expect(plan.add).toEqual([]);
    expect(plan.skipped).toEqual(['servo', 'arduino_uno']);
  });

  it('never duplicates when Add All is pressed twice', () => {
    const first = planAddAll([], ['arduino_uno', 'led']);
    const second = planAddAll([...[], ...first.add], ['arduino_uno', 'led']);
    expect(second.add).toEqual([]);
  });
  it('layoutBuild places a wired build with no Uno overlap (audit Add All)', () => {
    const safe = makeSafeBuild({
      prompt: 'Build a smart dustbin',
      types: ['arduino_uno', 'ultrasonic', 'led', 'buzzer', 'aa_battery'],
      boardType: 'arduino_uno', plan: [],
    });
    expect(safe.ok).toBe(true);
    let n = 0;
    const { placed, wires } = layoutBuild(safe.types, safe.guide, () => `id${n++}`);
    expect(placed).toHaveLength(safe.types.length);
    expect(wires).toHaveLength(safe.guide.length);
    const board = placed[0];
    const bw = getDef(board.type).w, bh = getDef(board.type).h;
    for (const part of placed.slice(1)) {
      const d = getDef(part.type);
      const overlap = part.x < board.x + bw && part.x + d.w > board.x && part.y < board.y + bh && part.y + d.h > board.y;
      expect(overlap, `${part.type} overlaps the Uno`).toBe(false);
    }
    // every wire endpoint references a placed part
    const ids = new Set(placed.map(p => p.id));
    wires.forEach(w => { expect(ids.has(w.from.compId)).toBe(true); expect(ids.has(w.to.compId)).toBe(true); });
  });
});
