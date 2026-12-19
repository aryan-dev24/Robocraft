import { describe, it, expect } from 'vitest';
import { LAB_EXPERIMENTS } from './labExperiments.js';
import { starterBuild } from './starterBuild.js';
import { validateTemplate } from './validateLab.js';
import { stepSim, createSimState, simInputsFor } from './simulateLab.js';
import { SimBoard, runSketch } from '@/lib/arduino/runtime.js';

const street = LAB_EXPERIMENTS.find(e => e.id === 'ldr_light');
const makeId = () => { let n = 0; return () => `w${n++}`; };
const build = () => {
  const { placed, preWired } = starterBuild(street, makeId());
  return { parts: placed.map(({ id, type }) => ({ id, type })), wires: preWired };
};

describe('Street Light template', () => {
  it('the starter build is a complete, valid circuit', () => {
    const { parts, wires } = build();
    const result = validateTemplate(street, parts, wires);
    expect(result.valid).toBe(true);
    expect(result.componentIssues).toEqual([]);
  });

  it('gives the LED its own resistor, separate from the LDR divider', () => {
    const { parts } = build();
    expect(parts.filter(p => p.type === 'resistor').map(p => p.id)).toEqual(['resistor', 'resistor#1']);
  });

  it('is not valid when the LED is wired straight to D13 without its resistor', () => {
    const { parts, wires } = build();
    const kept = wires.filter(w => w.from.compId !== 'resistor#1' && w.to.compId !== 'resistor#1');
    kept.push({ from: { compId: 'arduino_uno', pinId: 'D13' }, to: { compId: 'led', pinId: 'anode' } });
    const result = validateTemplate(street, parts, kept);
    expect(result.valid).toBe(false);
    expect(result.componentIssues.join(' ')).toMatch(/LED without a resistor/);
  });

  it('uses a light-level slider in the simulation', () => {
    expect(simInputsFor(street)).toEqual({ knob: true });
  });

  it('simulation: low light turns the LED on, bright light turns it off', () => {
    const dark = stepSim(street, {}, createSimState(), { knob: 10 }, 300);
    expect(dark.state.ledOn).toBe(true);
    expect(dark.serial).toMatch(/^Dark/);
    const bright = stepSim(street, {}, createSimState(), { knob: 90 }, 300);
    expect(bright.state.ledOn).toBe(false);
    expect(bright.serial).toMatch(/^Bright/);
  });

  it('sketch: reads the LDR on A0 and drives the LED on D13 from the light level', async () => {
    const run = async (knob) => {
      const board = new SimBoard();
      board.readAnalog = (p) => (p === 14 ? (knob / 100) * 1023 : 0); // 14 = A0
      const lines = [];
      board.onSerial = (line) => lines.push(line);
      const handle = runSketch(street.code(), board, { speed: 1000, maxMs: 400 });
      await handle.done;
      return { first: lines[0], led: board.out[13] };
    };
    const dark = await run(10);
    expect(dark.first).toMatch(/^Dark/);
    expect(dark.led).toBe(1);
    const bright = await run(90);
    expect(bright.first).toMatch(/^Bright/);
    expect(bright.led).toBe(0);
  });
});
