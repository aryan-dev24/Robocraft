import { describe, it, expect } from 'vitest';
import { makeSafeBuild, describeStep } from './safeBuild.js';
import { assignWiring } from './freeBuild.js';
import { getDef } from './labComponents.js';

const pinTypeOf = (type, pinId) => getDef(type)?.pins.find(p => p.id === pinId)?.type;

describe('Build Anything safety', () => {
  it('smart dustbin: the AI list has no servo and no resistor; the build adds both and is safe', () => {
    const r = makeSafeBuild({
      prompt: 'Build a smart dustbin',
      types: ['arduino_uno', 'ultrasonic', 'led'],
      boardType: 'arduino_uno',
      plan: ['Mount the ultrasonic sensor on the lid', 'Connect the servo to pin 9', 'Turn on the LED when the bin opens'],
    });
    expect(r.ok).toBe(true);
    expect(r.types).toEqual(expect.arrayContaining(['arduino_uno', 'ultrasonic', 'led', 'servo', 'resistor']));
    expect(r.notes.join(' ')).toMatch(/servo/);
    // the LED is never wired straight to a pin: the board pin goes to a resistor first
    const ledAnode = r.guide.find(g => g.compType === 'led' && g.compPin === 'anode');
    expect(ledAnode.boardPin).toBeUndefined();
    expect(ledAnode.from).toEqual({ compType: 'resistor', compPin: 'b', inst: 0 });
    // steps naming parts that are on the list are kept
    expect(r.plan.length).toBe(3);
  });

  it('an LED cathode always returns to GND, never a digital pin', () => {
    const r = makeSafeBuild({ prompt: 'Build a traffic light', types: ['arduino_uno', 'led', 'led'], boardType: 'arduino_uno', plan: [] });
    expect(r.ok).toBe(true);
    const cathodes = r.guide.filter(g => g.compType === 'led' && g.compPin === 'cathode');
    expect(cathodes).toHaveLength(2);
    cathodes.forEach(g => expect(g.boardPin).toBe('GND'));
  });

  it('a servo gets the 5V rail, even when a sensor already uses 5V', () => {
    const r = makeSafeBuild({ prompt: 'Build a smart dustbin', types: ['arduino_uno', 'ultrasonic'], boardType: 'arduino_uno', plan: [] });
    expect(r.ok).toBe(true);
    const servoVcc = r.guide.find(g => g.compType === 'servo' && g.compPin === 'VCC');
    expect(servoVcc.boardPin).toBe('5V');
  });

  it('sensors never use the serial pins D0 or D1', () => {
    const r = makeSafeBuild({ prompt: 'Build a smart dustbin', types: ['arduino_uno', 'ultrasonic'], boardType: 'arduino_uno', plan: [] });
    expect(r.ok).toBe(true);
    const sensorPins = r.guide.filter(g => g.compType === 'ultrasonic' && g.boardPin).map(g => g.boardPin);
    expect(sensorPins.length).toBeGreaterThan(0);
    sensorPins.forEach(p => expect(['D0', 'D1']).not.toContain(p));
  });

  it('power only goes to power pins: every 5V-type pin of a part lands on 5V or 3V3', () => {
    const r = makeSafeBuild({ prompt: 'Build a smart dustbin', types: ['arduino_uno', 'ultrasonic', 'led'], boardType: 'arduino_uno', plan: [] });
    r.guide.filter(g => g.boardPin && pinTypeOf(g.compType, g.compPin) === 'power').forEach(g => {
      expect(['5V', '3V3']).toContain(g.boardPin);
    });
  });

  it('obstacle robot: a DC motor wired straight to the board is refused with a clear reason', () => {
    const r = makeSafeBuild({
      prompt: 'Build an obstacle avoiding robot',
      types: ['arduino_uno', 'ir_sensor', 'dc_motor'],
      boardType: 'arduino_uno',
      plan: ['Wire the IR sensor', 'Wire the motor'],
    });
    expect(r.ok).toBe(false);
    expect(r.refusal).toMatch(/could not make a safe wiring/);
    expect(r.refusal).toMatch(/Motor/);
  });

  it('temperature monitor (audit example): refused honestly - no temperature sensor in the catalog', () => {
    const r = makeSafeBuild({
      prompt: 'Build a temperature monitoring system',
      types: ['arduino_uno', 'aa_battery', 'lcd', 'led', 'buzzer'],
      boardType: 'arduino_uno',
      plan: ['Connect the temperature sensor (not listed, use external)', 'Wire the LCD'],
    });
    expect(r.ok).toBe(false);
    expect(r.refusal).toMatch(/temperature sensor/i);
  });

  it('smart dustbin (audit example): battery never wired to a digital pin', () => {
    const r = makeSafeBuild({
      prompt: 'Build a smart dustbin',
      types: ['arduino_uno', 'ultrasonic', 'servo', 'led', 'buzzer', 'aa_battery', 'breadboard'],
      boardType: 'arduino_uno',
      plan: ['Put the parts on a breadboard', 'Connect the battery'],
    });
    expect(r.ok).toBe(true);
    expect(r.types).not.toContain('aa_battery');
    expect(r.types).not.toContain('breadboard');
    // no guide step lands on a battery, and no D-pin feeds a power source
    expect(r.guide.some(g => /battery/.test(g.compType))).toBe(false);
    expect(r.plan.join(' ')).not.toMatch(/breadboard|battery/i);
    expect(r.notes.join(' ')).toMatch(/5V rail/);
  });

  it('I2C LCD gets SDA on A4 and SCL on A5, never silently missing', () => {
    const r = makeSafeBuild({
      prompt: 'Build a distance display',
      types: ['arduino_uno', 'ultrasonic', 'lcd'],
      boardType: 'arduino_uno', plan: [],
    });
    expect(r.ok).toBe(true);
    expect(r.guide.find(g => g.compType === 'lcd' && g.compPin === 'SDA')?.boardPin).toBe('A4');
    expect(r.guide.find(g => g.compType === 'lcd' && g.compPin === 'SCL')?.boardPin).toBe('A5');
  });

  it('two LEDs get two resistors, one each, and both LEDs keep their own link', () => {
    const r = makeSafeBuild({ prompt: 'Build a traffic light', types: ['arduino_uno', 'led', 'led'], boardType: 'arduino_uno', plan: [] });
    expect(r.ok).toBe(true);
    expect(r.types.filter(t => t === 'resistor')).toHaveLength(2);
    const links = r.guide.filter(g => g.from).map(g => g.inst).sort();
    expect(links).toEqual([0, 1]);
  });

  it('refuses a board that is not a board', () => {
    expect(makeSafeBuild({ types: ['led'], boardType: 'led', plan: [] }).ok).toBe(false);
  });

  it('describeStep formats a board step and a resistor-to-LED step', () => {
    expect(describeStep({ compType: 'servo', compPin: 'SIG', boardPin: 'D9' })).toEqual({ from: 'D9', to: `${getDef('servo').name} SIG` });
    const link = describeStep({ compType: 'led', compPin: 'anode', from: { compType: 'resistor', compPin: 'b' } });
    expect(link.from).toBe(`${getDef('resistor').name} b`);
    expect(link.to).toBe(`${getDef('led').name} anode`);
  });

  it('assignWiring never gives a sensor a serial pin when another pin is free', () => {
    const guide = assignWiring(['arduino_uno', 'ultrasonic'], 'arduino_uno');
    guide.filter(g => g.compType === 'ultrasonic' && g.boardPin).forEach(g => expect(['D0', 'D1']).not.toContain(g.boardPin));
  });
});
