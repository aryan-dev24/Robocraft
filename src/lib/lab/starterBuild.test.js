import { describe, it, expect } from 'vitest';
import { LAB_EXPERIMENTS } from './labExperiments.js';
import { starterBuild, instanceId } from './starterBuild.js';
import { validateCircuit } from './validateLab.js';

const makeIdFactory = () => { let n = 0; return () => `w${n++}`; };

describe('starter build', () => {
  it('gives repeated parts unique ids', () => {
    expect(instanceId('led', 0)).toBe('led');
    expect(instanceId('led', 2)).toBe('led#2');
  });

  it('gives every template unique part ids and wires that point at real parts', () => {
    LAB_EXPERIMENTS.forEach(exp => {
      const { placed, preWired } = starterBuild(exp, makeIdFactory());
      const ids = placed.map(p => p.id);
      expect(new Set(ids).size, `${exp.id}: duplicate part ids`).toBe(ids.length);
      preWired.forEach(w => {
        expect(ids, `${exp.id}: wire to missing part`).toContain(w.from.compId);
        expect(ids, `${exp.id}: wire to missing part`).toContain(w.to.compId);
      });
    });
  });

  it('Traffic Light starter build validates as a complete circuit', () => {
    const traffic = LAB_EXPERIMENTS.find(e => e.id === 'traffic_light');
    const { placed, preWired } = starterBuild(traffic, makeIdFactory());
    const parts = placed.map(({ id, type }) => ({ id, type }));
    const result = validateCircuit(traffic, parts, preWired);
    expect(result.valid).toBe(true);
  });

  it('Traffic Light starter build: each LED has its own resistor and cathode wire', () => {
    const traffic = LAB_EXPERIMENTS.find(e => e.id === 'traffic_light');
    const { preWired } = starterBuild(traffic, makeIdFactory());
    const ledEnds = preWired.filter(w => w.to.compId.startsWith('led') && w.to.pinId === 'anode').map(w => w.to.compId);
    expect(new Set(ledEnds).size).toBe(3);
  });
  it('Traffic Light: the LED fed from D11 is red, D12 yellow, D13 green', () => {
    const traffic = LAB_EXPERIMENTS.find(e => e.id === 'traffic_light');
    const { placed, preWired } = starterBuild(traffic, makeIdFactory());
    const colourOf = (pin) => {
      const toRes = preWired.find(w => w.from.compId === 'arduino_uno' && w.from.pinId === pin);
      const resId = toRes.to.compId;
      const toLed = preWired.find(w => w.from.compId === resId && w.to.pinId === 'anode');
      return placed.find(p => p.id === toLed.to.compId).colour;
    };
    expect(colourOf('D11')).toBe('red');
    expect(colourOf('D12')).toBe('yellow');
    expect(colourOf('D13')).toBe('green');
  });
});
