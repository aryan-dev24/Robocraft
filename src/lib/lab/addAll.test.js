import { describe, it, expect } from 'vitest';
import { planAddAll } from './addAll.js';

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
});
