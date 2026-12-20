import { describe, it, expect } from 'vitest';
import { offlineDesign, makeTask, kindsFromCode, normalizeRoverPins, ROVER_PINS, KINDS } from './customRobot';

// Pins named in a wiring table, e.g. "D9", "D5 (PWM)", "A4" -> "9","5","A4".
const wiringPins = (task) => task.plan.wiring
  .flatMap((w) => String(w.to).match(/\bD(\d+)\b|\b(A\d)\b/g) || [])
  .map((p) => p.replace(/^D/, ''));

// Pin constants declared in the sketch: const int NAME = value
const codePins = (code) => Object.fromEntries(
  String(code).split('\n').filter((l) => /const int/.test(l))
    .flatMap((l) => [...l.matchAll(/([A-Z_]+)\s*=\s*(A\d+|\d+)/g)].map((m) => [m[1], m[2]])),
);

describe('generated robot: code pins match the wiring guide', () => {
  const prompts = [
    'a line follower for my school project',
    'a security robot that sounds an alarm',
    'a robot that explores a room without bumping',
    'a maze runner',
    'an edge detector for the table',
    'a smooth pid line follower',
    'something that drives around',
  ];

  it.each(prompts)('offline design for "%s" is self-consistent', (prompt) => {
    const task = makeTask(offlineDesign(prompt), 123);
    const declared = codePins(task.starter);
    // Every standard constant the code declares uses the wiring-guide pin.
    for (const [name, pin] of Object.entries(declared)) {
      if (ROVER_PINS[name]) expect(pin, `${prompt}: ${name}`).toBe(ROVER_PINS[name]);
    }
    // Every part the wiring guide lists is a part the code really uses,
    // and its pins appear in the wiring table.
    const used = kindsFromCode(task.starter);
    expect(task.plan.kinds).toEqual(used);
    const pins = wiringPins(task);
    for (const kind of used) {
      for (const [, to] of KINDS[kind].wiring) {
        const m = String(to).match(/^D(\d+)$|^(A\d)$/);
        if (m) expect(pins, `${prompt}: ${kind} ${to}`).toContain(m[1] || m[2]);
      }
    }
  });

  it('arm design wiring matches the arm sketch pins', () => {
    const task = makeTask(offlineDesign('a robotic arm that picks up objects'), 124);
    expect(task.body).toBe('arm');
    const declared = codePins(task.starter);
    expect(declared).toMatchObject({ BASE_PIN: '3', SHOULDER_PIN: '5', ELBOW_PIN: '6', GRIP_PIN: '11', TRIG: '9', ECHO: '10', LED: '13', BUZZER: 'A4' });
    const pins = wiringPins(task);
    for (const pin of ['3', '5', '6', '11', '9', '10', '13', 'A4']) expect(pins).toContain(pin);
  });

  it('rewrites invented pin numbers back to the standard map', () => {
    const code = 'const int TRIG = 7, ECHO = 8, LED = 2, BUZZER = A1;\nvoid loop() { digitalWrite(LED, HIGH); }';
    const out = normalizeRoverPins(code);
    expect(codePins(out)).toMatchObject({ TRIG: '9', ECHO: '10', LED: '13', BUZZER: 'A4' });
  });

  it('detects parts from raw pin numbers, not only named constants', () => {
    const code = `void loop() {
      digitalWrite(13, HIGH);
      int a = digitalRead(2);
      int b = analogRead(A1);
      long t = pulseIn(10, HIGH);
    }`;
    expect(kindsFromCode(code)).toEqual(expect.arrayContaining(['led', 'ir', 'line_array', 'ultrasonic']));
    // analogRead on a non-array pin is not a line array
    expect(kindsFromCode('void loop() { int x = analogRead(A4); }')).not.toContain('line_array');
  });
});
