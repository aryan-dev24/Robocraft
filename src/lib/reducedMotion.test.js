import { describe, it, expect } from 'vitest';
import { prefersReducedMotion, scrollBehavior } from './reducedMotion';

const mm = (matches) => (q) => ({ matches, media: q });

describe('prefersReducedMotion', () => {
  it('reads the media query', () => {
    expect(prefersReducedMotion(mm(true))).toBe(true);
    expect(prefersReducedMotion(mm(false))).toBe(false);
  });
  it('is false when matchMedia is unavailable or throws', () => {
    expect(prefersReducedMotion(() => { throw new Error('no'); })).toBe(false);
  });
  it('picks instant scrolling when reduced', () => {
    expect(scrollBehavior(mm(true))).toBe('auto');
    expect(scrollBehavior(mm(false))).toBe('smooth');
  });
});
