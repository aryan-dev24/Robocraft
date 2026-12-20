import { describe, it, expect, vi } from 'vitest';
import { keyActivate } from './keyActivate';

describe('keyActivate', () => {
  it('activates on Enter and Space, preventing scroll', () => {
    const fn = vi.fn();
    const h = keyActivate(fn);
    const e1 = { key: 'Enter', preventDefault: vi.fn() };
    const e2 = { key: ' ', preventDefault: vi.fn() };
    h(e1); h(e2);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(e1.preventDefault).toHaveBeenCalled();
    expect(e2.preventDefault).toHaveBeenCalled();
  });
  it('ignores other keys', () => {
    const fn = vi.fn();
    keyActivate(fn)({ key: 'Tab', preventDefault: vi.fn() });
    keyActivate(fn)({ key: 'a', preventDefault: vi.fn() });
    expect(fn).not.toHaveBeenCalled();
  });
});
