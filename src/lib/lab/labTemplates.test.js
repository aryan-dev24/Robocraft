import { describe, it, expect } from 'vitest';
import { LAB_EXPERIMENTS } from './labExperiments.js';
import { validateCircuit } from './validateLab.js';
import { SimBoard, runSketch } from '@/lib/arduino/runtime.js';

const traffic = LAB_EXPERIMENTS.find(e => e.id === 'traffic_light');

// Build the fully wired traffic light: pin -> resistor -> LED anode, LED cathode -> GND
function trafficCircuit({ leds = ['red', 'yellow', 'green'] } = {}) {
  const pinFor = { red: 'D11', yellow: 'D12', green: 'D13' };
  const parts = [{ id: 'uno', type: 'arduino_uno' }];
  const wires = [];
  leds.forEach(colour => {
    const r = `r_${colour}`, l = `led_${colour}`;
    parts.push({ id: r, type: 'resistor' }, { id: l, type: 'led' });
    wires.push(
      { from: { compId: 'uno', pinId: pinFor[colour] }, to: { compId: r, pinId: 'a' } },
      { from: { compId: r, pinId: 'b' }, to: { compId: l, pinId: 'anode' } },
      { from: { compId: l, pinId: 'cathode' }, to: { compId: 'uno', pinId: 'GND' } },
    );
  });
  return { parts, wires };
}

describe('Traffic Light template', () => {
  it('uses three LEDs on D11 (red), D12 (yellow) and D13 (green)', () => {
    const pins = traffic.required.map(r => r.from.pin).filter(p => p.startsWith('D'));
    expect([...new Set(pins)].sort()).toEqual(['D11', 'D12', 'D13']);
    expect(traffic.components.filter(t => t === 'led')).toHaveLength(3);
  });

  it('is valid when all three LEDs are wired', () => {
    const { parts, wires } = trafficCircuit();
    expect(validateCircuit(traffic, parts, wires).valid).toBe(true);
  });

  it('is not valid when the yellow LED is missing', () => {
    const { parts, wires } = trafficCircuit({ leds: ['red', 'green'] });
    expect(validateCircuit(traffic, parts, wires).valid).toBe(false);
  });

  it('serial output matches the pins the sketch drives, through one full cycle', async () => {
    const board = new SimBoard();
    const seen = [];
    board.onSerial = (line) => seen.push({ line, red: board.out[11], yellow: board.out[12], green: board.out[13] });
    const handle = runSketch(traffic.code(), board, { speed: 1000, maxMs: 12500 });
    await handle.done;

    const expected = [
      ['GREEN - go', { red: 0, yellow: 0, green: 1 }],
      ['YELLOW - slow down', { red: 0, yellow: 1, green: 0 }],
      ['RED - stop', { red: 1, yellow: 0, green: 0 }],
    ];
    expect(seen.slice(0, 3).map(s => s.line)).toEqual(expected.map(e => e[0]));
    seen.slice(0, 3).forEach((s, i) => {
      expect({ red: s.red, yellow: s.yellow, green: s.green }).toEqual(expected[i][1]);
    });
  });
});
