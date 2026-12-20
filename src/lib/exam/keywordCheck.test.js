import { describe, it, expect } from 'vitest';
import { keyTerms, keywordCheck, creditableWords } from './keywordCheck.js';

const SENSOR_MODEL = 'A sensor is a device that detects physical quantities such as light, heat or distance and converts them into electrical signals.';
const ROBOT_MODEL = 'A robot senses its surroundings with sensors, processes the data with a controller, and acts with motors.';

describe('key words', () => {
  it('come from the model answer, without stop words, and are the same every time', () => {
    const a = keyTerms(SENSOR_MODEL);
    expect(a).toEqual(keyTerms(SENSOR_MODEL));
    expect(a).toEqual(expect.arrayContaining(['sensor', 'detects', 'physical', 'quantities', 'distance', 'converts', 'electrical', 'signals']));
    expect(a).not.toContain('device');
    expect(a.length).toBeLessThanOrEqual(8);
  });
});

describe('keyword check: correct answers', () => {
  it('a correct, concise answer scores full marks', () => {
    const r = keywordCheck(SENSOR_MODEL, 'A sensor detects physical quantities like light or distance and converts them into electrical signals.', 2);
    expect(r.listWords).toBe(0);
    expect(r.score).toBe(2);
    expect(r.missing).toHaveLength(0);
  });

  it('a concise correct answer in plain words scores full marks when it uses the key words', () => {
    const r = keywordCheck(ROBOT_MODEL, 'The robot senses surroundings with sensors and processes them in a controller that drives motors.', 5);
    expect(r.missing).toHaveLength(0);
    expect(r.score).toBe(5);
  });

  it('a correct concise answer scores at least as much as keyword-stuffed gibberish', () => {
    const concise = keywordCheck(ROBOT_MODEL, 'A robot senses surroundings with sensors, processes data in a controller and acts with motors.', 5);
    const stuffed = keywordCheck(ROBOT_MODEL, 'surroundings controller processes sensors motors senses robot', 5);
    expect(concise.score).toBeGreaterThanOrEqual(stuffed.score);
    expect(concise.score).toBeGreaterThan(0);
  });
});

describe('keyword check: gibberish and stuffing', () => {
  it('a keyword-stuffed list of words earns no key-word credit and scores 0', () => {
    const r = keywordCheck(SENSOR_MODEL, 'sensor detects physical quantities distance converts electrical signals', 2);
    expect(r.listWords).toBeGreaterThan(0);
    expect(r.credited).toHaveLength(0);
    expect(r.score).toBe(0);
  });

  it('gibberish padded with key words and filler nouns scores 0', () => {
    const r = keywordCheck(SENSOR_MODEL, 'sensor detects physical quantities banana elephant distance converts electrical signals purple table', 5);
    expect(r.listWords).toBeGreaterThan(0);
    expect(r.score).toBe(0);
  });

  it('the regression probe of random look-alike words scores 0 key words (substring probe)', () => {
    const r = keywordCheck(ROBOT_MODEL, 'antirobotic nonsense sensei procession degreeholder machinegun', 5);
    expect(r.credited).toEqual([]);
    expect(r.score).toBe(0);
  });

  it('nonsense words that contain key words still earn nothing', () => {
    expect(creditableWords('nonsense sensei procession').words).toEqual(['nonsense', 'sensei', 'procession']);
    const r = keywordCheck(ROBOT_MODEL, 'A nonsense sensei is a procession of motors.', 5);
    expect(r.credited).toEqual(['motors']);
  });
});

describe('keyword check: whole-word matching', () => {
  it('whole words only: "computers" does not credit "computer"', () => {
    const model = 'A computer is a machine that processes data using instructions.';
    const r = keywordCheck(model, 'Computers are machines that process data quickly.', 2);
    expect(r.keywords).toContain('computer');
    expect(r.credited).not.toContain('computer');
    expect(r.missing).toContain('computer');
  });

  it('whole words only: a longer word does not credit a shorter key word inside it', () => {
    const model = 'Motors spin because current flows through the coil.';
    const r = keywordCheck(model, 'The motorcycle has a coiled spring and current flows through it.', 2);
    expect(r.credited).toContain('current');
    expect(r.credited).not.toContain('coil');
  });
});

describe('keyword check: one list for chips, score and feedback', () => {
  it('credited plus missing is exactly the key words', () => {
    const r = keywordCheck(SENSOR_MODEL, 'A sensor detects light and converts it.', 2);
    expect([...r.credited, ...r.missing].sort()).toEqual([...r.keywords].sort());
  });

  it('re-checking an edited answer gives a fresh result (no stale score)', () => {
    const before = keywordCheck(SENSOR_MODEL, 'A sensor is a thing.', 2);
    const after = keywordCheck(SENSOR_MODEL, 'A sensor detects physical quantities and converts them into electrical signals.', 2);
    expect(after.score).toBeGreaterThan(before.score);
    expect(after.credited.length).toBeGreaterThan(before.credited.length);
  });
});

// Every written exam question in the textbook: typing the model answer back in must score full marks.
import c9ai from '@/lib/curriculum/textbook/c9_ai.js';
import c9robotics from '@/lib/curriculum/textbook/c9_robotics.js';
import c9python from '@/lib/curriculum/textbook/c9_python.js';
import c10 from '@/lib/curriculum/textbook/c10.js';
import c11 from '@/lib/curriculum/textbook/c11.js';
import newLessons from '@/lib/curriculum/textbook/new_lessons.js';

function examItems(node, out = []) {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) { node.forEach(n => examItems(n, out)); return out; }
  if (node.exam && typeof node.exam === 'object') {
    (node.exam.short || []).forEach(q => out.push({ ...q, marks: 2 }));
    (node.exam.long || []).forEach(q => out.push({ ...q, marks: 5 }));
  }
  Object.values(node).forEach(v => examItems(v, out));
  return out;
}

describe('keyword check on the real textbook', () => {
  it('typing a model answer back in scores full marks for every written question', () => {
    const items = [c9ai, c9robotics, c9python, c10, c11, newLessons].flatMap(t => examItems(t));
    expect(items.length).toBeGreaterThan(20);
    expect(items.filter(q => keywordCheck(q.a, q.a, q.marks).keywords.length > 0).length).toBeGreaterThan(20);
    const failures = items
      .map(q => ({ q: q.q, r: keywordCheck(q.a, q.a, q.marks) }))
      .filter(({ r }) => r.keywords.length > 0 && r.score !== r.maxMarks)
      .map(({ q, r }) => `${q} -> ${r.score}/${r.maxMarks} listWords=${r.listWords} missing=${r.missing.join(',')}`);
    expect(failures).toEqual([]);
  });
});
