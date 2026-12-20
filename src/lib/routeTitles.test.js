import { describe, it, expect } from 'vitest';
import { titleForPath, DEFAULT_TITLE } from './routeTitles';

describe('titleForPath', () => {
  it('keeps the brand title on home', () => {
    expect(titleForPath('/')).toBe(DEFAULT_TITLE);
    expect(titleForPath('')).toBe(DEFAULT_TITLE);
  });
  it('names main routes', () => {
    expect(titleForPath('/learn')).toBe('Learn · RoboCraft');
    expect(titleForPath('/lab')).toBe('Circuit Lab · RoboCraft');
    expect(titleForPath('/settings/')).toBe('Settings · RoboCraft');
  });
  it('names parameterised routes by section', () => {
    expect(titleForPath('/lesson/c9_r_1')).toBe('Lesson · RoboCraft');
    expect(titleForPath('/quiz/c9_r_1')).toBe('Quiz · RoboCraft');
    expect(titleForPath('/project/line-follower')).toBe('Project · RoboCraft');
    expect(titleForPath('/python-course/project/calc')).toBe('Python project · RoboCraft');
    expect(titleForPath('/python-course/learn')).toBe('Python course · RoboCraft');
  });
  it('falls back for unknown routes', () => {
    expect(titleForPath('/nope')).toBe('Page not found · RoboCraft');
  });
});
