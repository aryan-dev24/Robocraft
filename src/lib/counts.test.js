import { describe, it, expect } from 'vitest';
import { curricula } from '@/lib/curriculum';
import { LESSONS, PROJECTS } from '@/lib/pycourse/course';
import {
  CLASS_IDS, classCounts, lessonsForClass, topicsForClass, projectsForClass,
  totalLessons, totalTopics, totalProjects, classCount,
  pythonLessonCount, pythonProjectCount,
} from './counts';

describe('counts derive from the curriculum arrays', () => {
  it('covers every class in the curriculum, Classes 6-11', () => {
    expect(CLASS_IDS).toEqual(Object.keys(curricula));
    expect(classCount).toBe(6);
    expect(CLASS_IDS).toEqual(['class_6', 'class_7', 'class_8', 'class_9', 'class_10', 'class_11']);
  });

  it('per-class lessons/topics/projects match the raw arrays', () => {
    for (const id of CLASS_IDS) {
      const rawLessons = curricula[id].subjects.reduce((s, sub) => s + sub.lessons.length, 0);
      expect(lessonsForClass(id)).toBe(rawLessons);
      expect(topicsForClass(id)).toBe(curricula[id].subjects.length);
      expect(projectsForClass(id)).toBe((curricula[id].projects || []).length);
      expect(lessonsForClass(id)).toBeGreaterThan(0);
    }
  });

  it('totals are the sum of the per-class counts, nothing understated', () => {
    expect(totalLessons).toBe(classCounts.reduce((s, c) => s + c.lessons, 0));
    expect(totalTopics).toBe(classCounts.reduce((s, c) => s + c.topics, 0));
    expect(totalProjects).toBe(classCounts.reduce((s, c) => s + c.projects, 0));
    expect(totalLessons).toBeGreaterThan(100);
  });

  it('python counts match the Python course arrays', () => {
    expect(pythonLessonCount).toBe(LESSONS.length);
    expect(pythonProjectCount).toBe(PROJECTS.length);
    expect(pythonLessonCount).toBeGreaterThan(0);
  });

  it('unknown class counts are zero, not a crash', () => {
    expect(lessonsForClass('class_99')).toBe(0);
    expect(topicsForClass('class_99')).toBe(0);
    expect(projectsForClass('class_99')).toBe(0);
  });
});
