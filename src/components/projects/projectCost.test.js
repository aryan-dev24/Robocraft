import { describe, it, expect } from 'vitest';
import { projectCost, codePinsMissingFromWiring } from './projectCost';
import { estimateBOM } from '@/lib/prices';
import { curricula } from '@/lib/curriculum';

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
    expect(projectCost({ estimatedCost: '₹500-800', components: ['Mystery part'] }).label).toBe('500–800');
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

describe('project cost audit (every class, every project)', () => {
  it('no hardware project shows an implausibly tiny cost', () => {
    const problems = [];
    for (const [classId, c] of Object.entries(curricula)) {
      for (const p of c.projects || []) {
        const cost = projectCost(p);
        if (cost.source === 'components') {
          if (!(cost.lo <= cost.hi)) problems.push(`${classId}/${p.id}: lo>hi`);
          if (cost.hi <= 100) problems.push(`${classId}/${p.id} ${p.title}: hi=${cost.hi} label=${cost.label}`);
          // Indian grouping once a figure reaches four digits.
          if (cost.hi >= 1000 && !cost.label.includes(',')) problems.push(`${classId}/${p.id}: ungrouped ${cost.label}`);
        } else if (!['No extra parts', 'Cost varies'].includes(cost.label) && !/[\d,]/.test(cost.label)) {
          problems.push(`${classId}/${p.id}: odd label ${cost.label}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('the Class 8 camera prototype is priced in hundreds, not single rupees', () => {
    const p = curricula.class_8.projects.find(x => x.id === 'c8_proj_3');
    const cost = projectCost(p);
    expect(cost.hi).toBeGreaterThan(100);
    expect(cost.label).not.toMatch(/^[0-9]–[0-9]/);
  });

  it('a tiny priced remainder beside unpriced parts is never the headline cost', () => {
    const cost = projectCost({ components: ['LED', 'Mystery vision board'] });
    expect(cost.label).toBe('Cost varies');
    expect(projectCost({ estimatedCost: '₹1000-1500', components: ['LED', 'Mystery board'] }).label).toBe('1,000–1,500');
  });

  it('computer-only projects say no extra parts instead of a fake price', () => {
    const cost = projectCost({ components: ['A computer with Scratch or PictoBlox', 'A microphone or webcam (optional)'] });
    expect(cost.label).toBe('No extra parts');
  });
});
