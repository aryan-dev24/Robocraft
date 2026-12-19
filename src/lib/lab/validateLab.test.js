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

// ---- Per-part checks (item 19): each placed part is checked on its own ----
import { starterBuild as _starter } from './starterBuild.js';
import { LAB_EXPERIMENTS as _EXP } from './labExperiments.js';
describe('Per-part validation', () => {
  const traffic = _EXP.find(e => e.id === 'traffic_light');
  const ids = () => { let n = 0; return () => `w${n++}`; };
  const fullBuild = () => {
    const { placed, preWired } = _starter(traffic, ids());
    return { parts: placed.map(({ id, type, colour }) => ({ id, type, colour })), wires: preWired };
  };

  it('an unwired part is reported by name', () => {
    const { parts, wires } = fullBuild();
    const result = validateCircuit(traffic, [...parts, { id: 'spare', type: 'led' }], wires);
    expect(result.valid).toBe(false);
    expect(result.componentIssues.join(' ')).toMatch(/LED is not connected to anything/);
  });

  it('a partly wired part names the connection it still needs', () => {
    const { parts, wires } = fullBuild();
    // drop the yellow LED's cathode-to-GND wire, keep its anode wire
    const kept = wires.filter(w => !(w.from.compId === 'led#1' && w.from.pinId === 'cathode'));
    const result = validateCircuit(traffic, parts, kept);
    expect(result.valid).toBe(false);
    expect(result.componentIssues.join(' ')).toMatch(/LED \(yellow\): connect Cathode .* to Arduino Uno GND/);
  });

  it('two LEDs of the same type do not satisfy each other: the yellow requirement needs the yellow LED', () => {
    const { parts, wires } = fullBuild();
    // move the D12 wire onto the red LED's resistor instead of the yellow one
    const bad = wires.map(w => (w.from.compId === 'arduino_uno' && w.from.pinId === 'D12')
      ? { ...w, to: { compId: 'resistor', pinId: 'a' } } : w);
    const result = validateCircuit(traffic, parts, bad);
    expect(result.valid).toBe(false);
  });

  it('a wire from the first resistor into the second LED is marked incorrect', () => {
    const { parts, wires } = fullBuild();
    // the red path's anode wire lands on the second LED (yellow) instead of the first (red)
    const moved = wires.map(w => (w.to.compId === 'led' && w.to.pinId === 'anode')
      ? { ...w, to: { compId: 'led#1', pinId: 'anode' } } : w);
    const result = validateCircuit(traffic, parts, moved);
    expect(result.valid).toBe(false);
    expect(result.wireResults.some(w => w.status === 'incorrect')).toBe(true);
  });
});
