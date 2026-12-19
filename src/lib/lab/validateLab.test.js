import { describe, it, expect } from 'vitest';
import { LAB_EXPERIMENTS } from './labExperiments.js';
import { validateCircuit } from './validateLab.js';

const blink = LAB_EXPERIMENTS.find(e => e.id === 'led_blink');

// Correct LED-blink wiring: D13 -> resistor -> LED anode, LED cathode -> GND
const correctWires = [
  { from: { compId: 'uno', pinId: 'D13' }, to: { compId: 'res1', pinId: 'a' } },
  { from: { compId: 'res1', pinId: 'b' }, to: { compId: 'led1', pinId: 'anode' } },
  { from: { compId: 'led1', pinId: 'cathode' }, to: { compId: 'uno', pinId: 'GND' } },
];
const baseParts = [
  { id: 'uno', type: 'arduino_uno' },
  { id: 'res1', type: 'resistor' },
  { id: 'led1', type: 'led' },
];

describe('validateCircuit (lab): LED blink', () => {
  it('is valid when the template wiring is complete', () => {
    const r = validateCircuit(blink, baseParts, correctWires);
    expect(r.valid).toBe(true);
  });

  it('is NOT valid when an extra OLED is placed but not wired', () => {
    const parts = [...baseParts, { id: 'oled1', type: 'oled' }];
    const r = validateCircuit(blink, parts, correctWires);
    expect(r.valid).toBe(false);
    expect(r.componentIssues.join(' ')).toMatch(/OLED/);
  });

  it('is NOT valid when a required wire is missing', () => {
    const r = validateCircuit(blink, baseParts, correctWires.slice(0, 2));
    expect(r.valid).toBe(false);
  });
});
