import { describe, it, expect } from 'vitest';
import { outputPasses, missingRequirement, outputLines } from './taskCheck';

const INTRO = { mode: 'exact', lines: ['*', 'I love Python'] };
const ODD = { input: '17', lines: ['Odd'] };

describe('intro task: name line and "I love Python" on the next line', () => {
  it('passes a name then the line, in order', () => {
    expect(outputPasses('Aarav\nI love Python\n', INTRO)).toBe(true);
  });
  it('fails the reported case: only print("I love Python")', () => {
    expect(outputPasses('I love Python\n', INTRO)).toBe(false);
  });
  it('fails when the lines are in the wrong order', () => {
    expect(outputPasses('I love Python\nAarav\n', INTRO)).toBe(false);
  });
  it('fails when the name slot just repeats the fixed line', () => {
    expect(outputPasses('I love Python\nI love Python\n', INTRO)).toBe(false);
  });
  it('fails when there is an extra line in exact mode', () => {
    expect(outputPasses('Aarav\nI love Python\nbye\n', INTRO)).toBe(false);
  });
  it('fails an empty name line', () => {
    expect(outputPasses('   \nI love Python\n', INTRO)).toBe(false);
  });
});

describe('if/else task: the output must follow the input', () => {
  it('passes the right branch for the typed number (echoed prompt above)', () => {
    expect(outputPasses('Number: 17\nOdd\n', ODD)).toBe(true);
  });
  it('fails a hard-coded "Odd" on the even test input', () => {
    const even = { input: '4', lines: ['Even'] };
    expect(outputPasses('Number: 4\nOdd\n', even)).toBe(false);
  });
  it('fails a hard-coded "Odd" on a negative even test input', () => {
    expect(outputPasses('Number: 0\nOdd\n', { input: '0', lines: ['Even'] })).toBe(false);
  });
  it('requires an if statement', () => {
    const req = [{ re: '\\bif\\b', msg: 'Use an if statement.' }];
    expect(missingRequirement('print("Odd")', req)).toBe('Use an if statement.');
    expect(missingRequirement('n = int(input())\nif n % 2:\n    print("Odd")', req)).toBe(null);
  });
});

describe('other checks', () => {
  it('matches a literal inside a longer line (Good Evening Sir)', () => {
    expect(outputPasses('Hour (0-23): 18\nGood Evening Sir\n', { input: '18', lines: ['Good Evening'] })).toBe(true);
  });
  it('a sum with two inputs must be right for both', () => {
    const t1 = { input: '12\n30', lines: ['42'] };
    const t2 = { input: '5\n7', lines: ['12'] };
    expect(outputPasses('First: 12\nSecond: 30\n42\n', t1)).toBe(true);
    expect(outputPasses('First: 5\nSecond: 7\n42\n', t2)).toBe(false);
  });
  it('the Please-enter message must not appear for a number', () => {
    const t = { input: '8', lines: ['*'], not: ['Please enter a number'] };
    expect(outputPasses('Number: 8\nPlease enter a number\n', t)).toBe(false);
    expect(outputPasses('Number: 8\nDouble is 16\n', t)).toBe(true);
  });
  it('a test with no expected lines only needs some output', () => {
    expect(outputPasses('', { lines: [] })).toBe(false);
    expect(outputPasses('hello', { lines: [] })).toBe(true);
  });
  it('outputLines drops blank lines and trims spaces', () => {
    expect(outputLines('  a \r\n\n b\n')).toEqual(['a', 'b']);
  });
});

describe('exact mode: the whole line must match, not a substring', () => {
  const SUM = { mode: 'exact', lines: ['5050'] };
  it('passes the exact output', () => {
    expect(outputPasses('5050\n', SUM)).toBe(true);
  });
  it('fails a longer number containing the answer', () => {
    expect(outputPasses('50500\n', SUM)).toBe(false);
  });
  it('fails extra words on the line and extra lines', () => {
    expect(outputPasses('Sum is 5050\n', SUM)).toBe(false);
    expect(outputPasses('5050\ndone\n', SUM)).toBe(false);
  });
  it('forbidden constructs are rejected (recursion without **)', () => {
    const req = [{ forbid: '\\*\\*', msg: 'Do not use **.' }];
    expect(missingRequirement('print(2 ** 10)', req)).toBe('Do not use **.');
    expect(missingRequirement('def power(b, e):\n    return b * power(b, e - 1)', req)).toBe(null);
  });
});
