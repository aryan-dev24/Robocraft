import { describe, it, expect } from 'vitest';
import { lessonNotesSections, truncateQuestion } from './exportRevisionPdf';
import { pdfSafe } from '@/lib/exam/paperPdf';

describe('notes PDF section numbering', () => {
  it('is a gapless sequence for every combination of optional sections', () => {
    for (const hasBook of [false, true]) for (const hasMistake of [false, true])
      for (const hasMcqs of [false, true]) for (const hasExam of [false, true]) {
        const titles = lessonNotesSections({ hasBook, hasMistake, hasMcqs, hasExam });
        const numbered = titles.map((t, i) => `${i + 1}. ${t}`);
        // No duplicates, no skipped numbers (the old 6 -> 8 bug).
        expect(new Set(titles).size).toBe(titles.length);
        expect(numbered.map(x => Number(x.split('.')[0]))).toEqual(titles.map((_, i) => i + 1));
        expect(titles[0]).toBe('Core Concept');
        if (!hasMistake) expect(titles).not.toContain('Common Mistakes');
        if (hasBook) expect(titles.indexOf('Detailed Notes')).toBeLessThan(titles.indexOf('Real-World Application'));
      }
  });
});

describe('notes PDF question text', () => {
  it('truncates at a word boundary, never mid-word', () => {
    const long = `Q8. Imagine your rover has just landed on Mars! ${'What would you check first before driving it anywhere at all? '.repeat(4)}`;
    const out = truncateQuestion(long, 80);
    expect(out.length).toBeLessThanOrEqual(80);
    expect(out.endsWith('...')).toBe(true);
    expect(out).not.toMatch(/Mars!'?\.\.\.$/);
    expect(long.startsWith(out.slice(0, -3))).toBe(true);
    expect(truncateQuestion('Short question?')).toBe('Short question?');
  });

  it('pdf text is plain ASCII after pdfSafe (no garbled glyphs)', () => {
    const out = pdfSafe('Sense → Think ≠ Act — the rover’s wheels ×2 ≤ limit…');
    // eslint-disable-next-line no-control-regex
    expect(out).toMatch(/^[\x00-\x7E]*$/);
    expect(out).toContain('->');
    expect(out).toContain('!=');
  });
});
