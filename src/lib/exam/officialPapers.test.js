import { describe, it, expect } from 'vitest';
import { OFFICIAL_PAPERS } from './officialPapers';

describe('official CISCE links in Exam Prep', () => {
  it('every link is https on cisce.org and none is the dead 2025 PDF', () => {
    for (const cls of Object.values(OFFICIAL_PAPERS)) {
      for (const link of cls.links) {
        const url = new URL(link.url);
        expect(url.protocol).toBe('https:');
        expect(url.hostname).toBe('cisce.org');
        expect(link.url).not.toContain('ICSE_2025_SPECIMEN_661_RAI');
      }
    }
    // Class X links the verified official specimen landing page
    expect(OFFICIAL_PAPERS.class_10.links[0].url)
      .toBe('https://cisce.org/specimen-question-papers-icse-class-x-2027/');
  });

  it('Class IX does not claim a CISCE Class IX paper; it points to the labelled Class X specimen', () => {
    expect(OFFICIAL_PAPERS.class_9.note).toBe('Class IX papers are set by your school; see the official Class X specimen for format.');
    expect(OFFICIAL_PAPERS.class_9.links.length).toBeGreaterThan(0);
    for (const link of OFFICIAL_PAPERS.class_9.links) {
      expect(link.label).toMatch(/^Class X specimen/);
    }
  });

  it('Class XI links to the official syllabus, not to a specimen paper', () => {
    const links = OFFICIAL_PAPERS.class_11.links;
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.kind).toBe('syllabus');
      expect(link.label).toMatch(/syllabus/i);
      expect(link.label).not.toMatch(/specimen/i);
    }
  });

  it('no internal TODO text is shown to students', () => {
    for (const cls of Object.values(OFFICIAL_PAPERS)) {
      expect(cls.todo).toBeUndefined();
      expect(JSON.stringify(cls)).not.toMatch(/TODO/);
    }
  });
});
