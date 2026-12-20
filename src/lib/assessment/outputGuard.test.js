import { describe, it, expect } from 'vitest';
import {
  DRAFT_DISCLOSURE, OUTPUT_NOT_RECORDED, isErrorOutput, safeOutput, applyRunResult,
  missingIdentity, identityGate, needsOverwriteConfirm, shouldApplyGenerated,
  cleanProgramTitle, numberPrograms, classNameFor, defaultClassName, isPracticeOnlyClass,
} from './outputGuard';
import { TOPIC_BANK, bankFor } from './topicBank';
import { ASSIGNMENTS, assignmentsFor } from './assignments';

describe('traceback / error output detection', () => {
  it('detects a full Python traceback', () => {
    expect(isErrorOutput('Traceback (most recent call last):\n  File "<exec>", line 2, in <module>\nNameError: name \'x\' is not defined')).toBe(true);
  });
  it('detects the in-app runner cleaned error', () => {
    expect(isErrorOutput('Your code, line 3\n    print(y)\nNameError: name \'y\' is not defined')).toBe(true);
    expect(isErrorOutput('SyntaxError: invalid syntax')).toBe(true);
    expect(isErrorOutput('Enter a number: 0\nZeroDivisionError: division by zero')).toBe(true);
  });
  it('detects Arduino/runner error lines and timeouts', () => {
    expect(isErrorOutput('Error: pin 13 is not defined')).toBe(true);
    expect(isErrorOutput('Stopped: your program ran for more than 20 seconds.')).toBe(true);
    expect(isErrorOutput('Python could not start. Check your internet connection and try again.')).toBe(true);
  });
  it('does not flag ordinary output', () => {
    expect(isErrorOutput('27 is an Odd number')).toBe(false);
    expect(isErrorOutput('Error handling is important in programs')).toBe(false);
    expect(isErrorOutput('')).toBe(false);
    expect(isErrorOutput(null)).toBe(false);
    expect(isErrorOutput('(no output)')).toBe(false);
  });
  it('safeOutput replaces traceback/blank with the honest not-recorded note', () => {
    expect(safeOutput('Traceback (most recent call last):\nValueError: bad')).toBe(OUTPUT_NOT_RECORDED);
    expect(safeOutput('')).toBe(OUTPUT_NOT_RECORDED);
    expect(safeOutput('Result = 4.0')).toBe('Result = 4.0');
  });
  it('a failed run keeps the previous output and records nothing new', () => {
    const r = applyRunResult('old output', { output: '', error: 'NameError: x' });
    expect(r).toEqual({ output: 'old output', error: 'NameError: x' });
    const r2 = applyRunResult('', { output: 'Traceback (most recent call last):\nTypeError: nope', error: '' });
    expect(r2.output).toBe('');
    expect(r2.error).toContain('TypeError');
    // a previously saved traceback is not kept either
    expect(applyRunResult('ValueError: old', { output: '', error: 'NameError: x' }).output).toBe('');
    expect(applyRunResult('old', { output: 'new output', error: '' })).toEqual({ output: 'new output', error: '' });
  });
});

describe('blank identity gate', () => {
  it('lists blank name/school/roll', () => {
    expect(missingIdentity({ name: '', school: '  ', roll: '' })).toEqual(['Name', 'School', 'Roll no.']);
    expect(missingIdentity({ name: 'A', school: 'S', roll: '7' })).toEqual([]);
    expect(missingIdentity(undefined)).toEqual(['Name', 'School', 'Roll no.']);
  });
  it('blocks export until blank identity is explicitly confirmed', () => {
    expect(identityGate({ name: '', school: 'S', roll: '1' })).toEqual({ missing: ['Name'], needsConfirm: true, allowed: false });
    expect(identityGate({ name: '', school: 'S', roll: '1' }, true).allowed).toBe(true);
    expect(identityGate({ name: 'A', school: 'S', roll: '1' })).toEqual({ missing: [], needsConfirm: false, allowed: true });
  });
});

describe('overwrite / cancel guard', () => {
  it('only replace-over-existing needs confirmation', () => {
    expect(needsOverwriteConfirm('replace', true)).toBe(true);
    expect(needsOverwriteConfirm('replace', false)).toBe(false);
    expect(needsOverwriteConfirm('append', true)).toBe(false);
  });
  it('cancelled or empty generation is never applied', () => {
    expect(shouldApplyGenerated({ items: [{}] }, { aborted: true })).toBe(false);
    expect(shouldApplyGenerated({ items: [{}], cancelled: true }, null)).toBe(false);
    expect(shouldApplyGenerated({ items: [] }, null)).toBe(false);
    expect(shouldApplyGenerated({ items: [{}] }, { aborted: false })).toBe(true);
  });
});

describe('program numbering: single source, array order', () => {
  it('numbers 1..n uniquely, ignoring stale stored numbers and title prefixes', () => {
    const items = [
      { title: 'Program 7: Alpha', programNo: 7 },
      { title: '8. Beta', programNo: 8 },
      { title: 'Program 7: Gamma', programNo: 7 }, // duplicate stored number
      { title: 'Delta' },
    ];
    const numbered = numberPrograms(items);
    expect(numbered.map((p) => p.programNo)).toEqual([1, 2, 3, 4]);
    expect(numbered.map((p) => p.title)).toEqual(['Alpha', 'Beta', 'Gamma', 'Delta']);
    expect(new Set(numbered.map((p) => p.programNo)).size).toBe(4);
  });
  it('keeps programs 7 and 8 in array order (no swap)', () => {
    const items = Array.from({ length: 10 }, (_, i) => ({ title: `Topic ${i + 1}` }));
    const numbered = numberPrograms(items);
    expect(numbered[6]).toMatchObject({ programNo: 7, title: 'Topic 7' });
    expect(numbered[7]).toMatchObject({ programNo: 8, title: 'Topic 8' });
    expect(numbered.map((p) => p.programNo)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });
  it('cleanProgramTitle leaves ordinary titles alone', () => {
    expect(cleanProgramTitle('3D robot arm')).toBe('3D robot arm');
    expect(cleanProgramTitle('Even or odd number')).toBe('Even or odd number');
    expect(cleanProgramTitle('Q. 4 - Loops')).toBe('Loops');
  });
  it('topic bank and assignment bank have unique titles/ids and number cleanly', () => {
    expect(new Set(TOPIC_BANK.map((p) => p.title)).size).toBe(TOPIC_BANK.length);
    expect(new Set(ASSIGNMENTS.map((a) => a.id)).size).toBe(ASSIGNMENTS.length);
    for (const cls of ['class_9', 'class_10', 'class_11']) {
      const pool = assignmentsFor(cls);
      expect(numberPrograms(pool).map((p) => p.programNo)).toEqual(pool.map((_, i) => i + 1));
    }
    const bank = bankFor('15 page file with if else programs');
    expect(bank[0].topic).toBe('ifelse');
    expect(numberPrograms(bank).map((p) => p.programNo)).toEqual(bank.map((_, i) => i + 1));
    // order is exactly bank order — nothing re-sorted or swapped
    expect(numberPrograms(bank).map((p) => p.title)).toEqual(bank.map((p) => p.title));
  });
});

describe('class default', () => {
  it('maps Classes 6–11 including VI/VII/VIII', () => {
    expect(['class_6', 'class_7', 'class_8', 'class_9', 'class_10', 'class_11'].map(classNameFor))
      .toEqual(['VI', 'VII', 'VIII', 'IX', 'X', 'XI']);
    expect(classNameFor(null)).toBe('');
  });
  it('defaults only when blank, never overwriting a user-entered class', () => {
    expect(defaultClassName('class_7', '')).toBe('VII');
    expect(defaultClassName('class_6', '  ')).toBe('VI');
    expect(defaultClassName('class_7', 'IX')).toBe('IX'); // existing saved value untouched
    expect(defaultClassName(null, '')).toBe('');
  });
  it('flags Classes 6–8 as practice-only', () => {
    expect(['class_6', 'class_7', 'class_8'].every(isPracticeOnlyClass)).toBe(true);
    expect(['class_9', 'class_10', 'class_11', null].some(isPracticeOnlyClass)).toBe(false);
  });
});

describe('disclosure wording', () => {
  it('is the exact own-work disclosure', () => {
    expect(DRAFT_DISCLOSURE).toBe(
      "Draft generated with RoboCraft help — write, run and verify this yourself before submission; follow your school's rules",
    );
  });
});
