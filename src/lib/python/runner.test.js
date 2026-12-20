import { describe, it, expect } from 'vitest';
import { unsupportedImportMessage, runPython } from './runner';

describe('turtle / window modules in the in-app Python', () => {
  it('import turtle gets an honest message, not a traceback', () => {
    const msg = unsupportedImportMessage('import turtle\nturtle.forward(100)');
    expect(msg).toMatch(/Turtle graphics needs a desktop window/);
    expect(msg).toMatch(/cannot run in the in-app Python/);
  });

  it('from turtle import gets the same message', () => {
    expect(unsupportedImportMessage('from turtle import *')).toMatch(/desktop window/);
  });

  it('ordinary code and the word turtle in a string/comment pass', () => {
    expect(unsupportedImportMessage('print("turtle")')).toBe(null);
    expect(unsupportedImportMessage('# import turtle later\nprint(1)')).toBe(null);
    expect(unsupportedImportMessage('import math\nprint(math.pi)')).toBe(null);
  });

  it('runPython refuses turtle code without starting Python', () => {
    const events = [];
    runPython('import turtle', { onEvent: (ev) => events.push(ev) });
    expect(events).toHaveLength(2);
    expect(events[0].type).toBe('err');
    expect(events[0].text).toMatch(/desktop window/);
    expect(events[1]).toEqual({ type: 'done', ok: false });
  });
});
