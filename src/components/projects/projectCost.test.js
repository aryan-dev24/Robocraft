import { describe, it, expect } from 'vitest';
import { projectCost, codePinsMissingFromWiring } from './projectCost';
import { estimateBOM } from '@/lib/prices';

describe('projectCost is a single source', () => {
  it('displayed range equals the itemised component total', () => {
    const project = {
      estimatedCost: '₹50-100', // stale hand-written figure, must not win
      components: ['Arduino Uno', 'LED', '220 ohm resistor', 'Jumper Wires'],
    };
    const bom = estimateBOM(project.components);
    const cost = projectCost(project);
    expect(cost.source).toBe('components');
    expect(cost.lo).toBe(bom.lo);
    expect(cost.hi).toBe(bom.hi);
    expect(cost.label).toContain(bom.lo.toLocaleString('en-IN'));
    expect(cost.label).toContain(bom.hi.toLocaleString('en-IN'));
  });

  it('projects with no estimatedCost still show a cost', () => {
    const cost = projectCost({ components: ['Two DC motors with wheels', 'Battery holder', 'Switch'] });
    expect(cost.label).not.toBe('');
    expect(cost.hi).toBeGreaterThan(0);
  });

  it('falls back to estimatedCost only when nothing can be priced', () => {
    expect(projectCost({ estimatedCost: '₹500-800', components: ['Mystery part'] }).label).toBe('500-800');
    expect(projectCost({ components: [] }).label).toBe('Cost varies');
  });

  it('accepts component objects as generated projects use', () => {
    const cost = projectCost({ components: [{ name: 'Arduino Uno' }, { name: 'HC-SR04 ultrasonic sensor' }] });
    expect(cost.hi).toBeGreaterThan(0);
  });
});

describe('generated code pins vs wiring guide', () => {
  const wiring = [
    { controllerPin: 'D9', component: 'HC-SR04', componentPin: 'TRIG' },
    { controllerPin: 'D10', component: 'HC-SR04', componentPin: 'ECHO' },
    { controllerPin: 'D13', component: 'LED', componentPin: 'Anode' },
    { controllerPin: 'A0', component: 'IR sensor', componentPin: 'OUT' },
  ];

  it('consistent code reports nothing missing', () => {
    const code = `const int TRIG = 9, ECHO = 10, LED = 13;
      void setup() { pinMode(TRIG, OUTPUT); pinMode(LED, OUTPUT); }
      void loop() { digitalWrite(LED, HIGH); int v = analogRead(A0); long t = pulseIn(ECHO, HIGH); }`;
    expect(codePinsMissingFromWiring(code, wiring)).toEqual([]);
  });

  it('flags a pin the code drives but the guide never wires', () => {
    const code = `const int BUZZER = 8;
      void setup() { pinMode(BUZZER, OUTPUT); }
      void loop() { tone(BUZZER, 1000); digitalWrite(13, HIGH); }`;
    expect(codePinsMissingFromWiring(code, wiring)).toEqual(['8']);
  });

  it('treats A0 and 14 as the same pin', () => {
    expect(codePinsMissingFromWiring('void loop() { int v = analogRead(14); }', wiring)).toEqual([]);
  });

  it('no guide or no code means nothing to flag', () => {
    expect(codePinsMissingFromWiring('', wiring)).toEqual([]);
    expect(codePinsMissingFromWiring('void loop() { digitalWrite(8, HIGH); }', [])).toEqual([]);
  });
});
