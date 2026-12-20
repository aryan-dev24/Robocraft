import { describe, it, expect } from 'vitest';
import { selectLessonWidget } from './widgetSelect';
import { class6Data } from '@/lib/curriculum/class6';
import { class7Data } from '@/lib/curriculum/class7';
import { class8Data } from '@/lib/curriculum/class8';
import { class9Data } from '@/lib/curriculum/class9';
import { class10Data } from '@/lib/curriculum/class10';
import { class11Data } from '@/lib/curriculum/class11';
import { NEW_LESSONS } from '@/lib/curriculum/newLessons';

const ALL = [class6Data, class7Data, class8Data, class9Data, class10Data, class11Data]
  .flatMap(d => [
    ...d.subjects.flatMap(s => s.lessons),
    ...Object.values(NEW_LESSONS[d.id] || {}).flat(),
  ]);
const byId = Object.fromEntries(ALL.map(l => [l.id, l]));
const widgetOf = (id) => {
  expect(byId[id], `lesson ${id} exists in curriculum`).toBeTruthy();
  return selectLessonWidget(byId[id]);
};

describe('widget bleed: lessons that must NOT get a simulator', () => {
  it.each([
    ['c6_r_6', 'Block-Based Algorithms: Loops and Conditions'],
    ['c6_c_2', 'Repeat and Decide in Blocks'],
    ['c7_c_1', 'Variables and Nested Loops'],
    ['c7_c_2', 'Drawing Patterns with Loops'],
    ['c8_p_3', 'Conditions and Loops in Python'],
    ['c9_p_7', 'Control Statements'],
    ['c9_p_4', 'Variables'],
    ['c8_p_2', 'Variables and Simple Arithmetic'],
    ['c9_p_11', 'Number Programs: Prime, HCF and LCM'],
    ['c11_r_7', 'Project Management'],
    ['c11_app_1', 'Manipulators'],
    ['c7_a_3', 'Bias in Data'],
    ['c11_app_3', 'Drones'],
    ['c6_r_1', 'What is a Robot?'],
    ['c11_r_2', 'What is a Robot?'],
    ['c10_p_1', 'Lists'],
    ['c8_p_4', 'Lists and Functions'],
    ['c6_r_5', 'Gears: Changing Speed and Force'],
    ['c6_r_4', 'DC Motors and Direction'],
    ['c11_e_1', 'Motors'],
    ['c9_r_11', 'Actuators'],
    ['c10_r_8', 'Actuators'],
    ['c10_r_10', 'Integrating Sensors, Actuators & Controllers'],
    ['c7_r_1', 'Analog and Digital Signals'],
    ['c8_r_1', 'Architecture of a Microcontroller Board'],
    ['c10_p_6', 'NumPy'],
    ['c11_e_5', 'Power Requirements'],
    ['c9_p_3', 'Data Types'],
    ['c9_p_10', 'Errors in Python: Syntax, Runtime and Logical'],
  ])('%s (%s) gets no widget', (id, title) => {
    expect(byId[id].title).toBe(title);
    expect(widgetOf(id)).toBe(null);
  });
});

describe('widget bleed: the right simulator on its own topic', () => {
  it.each([
    ['c11_e_6', 'pid'],        // Control Systems (PID controller)
    ['c8_r_2', 'pwm'],         // PWM: Controlling Speed with Pulses
    ['c7_r_5', 'pwm'],         // Servo Motors: Turning to an Angle
    ['c11_e_3', 'battery'],    // Batteries
    ['c11_e_2', 'sensor'],     // Sensors
    ['c10_r_7', 'sensor'],     // Sensors in Robotics
    ['c7_r_2', 'sensor'],      // IR Sensors
    ['c7_r_3', 'sensor'],      // Ultrasonic Sensors
    ['c8_r_5', 'sensor'],      // Reading Sensor Thresholds
    ['c9_r_16', 'sensor'],     // Sensors: Contact and Non-Contact
    ['c11_c_1', 'boolean'],    // Boolean Operators
    ['c9_c_3', 'boolean'],     // Logic Gates
    ['c9_c_4', 'boolean'],     // Truth Tables
  ])('%s gets the %s widget', (id, want) => {
    expect(widgetOf(id)).toBe(want);
  });

  it('every lesson that gets a widget names that topic in its title', () => {
    const topicWord = {
      pid: /\b(pid|control systems?|closed[- ]loop|feedback)\b/i,
      pwm: /\b(pwm|servo)\b/i,
      battery: /\bbatter/i,
      sensor: /\bsensors?\b/i,
      boolean: /\b(boolean|logic gates?|truth tables?)\b/i,
    };
    for (const lesson of ALL) {
      const w = selectLessonWidget(lesson);
      if (w) expect(topicWord[w].test(lesson.title), `${lesson.id} "${lesson.title}" -> ${w}`).toBe(true);
    }
  });
});
