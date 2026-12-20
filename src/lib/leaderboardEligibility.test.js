import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  LEADERBOARD_CLASSES, isLeaderboardClass, leaderboardNotice, leaderboardPublishData,
} from './leaderboardEligibility';

describe('leaderboard eligibility', () => {
  it('Classes 9-11 are eligible; 6-8 and other tracks are not', () => {
    for (const c of ['class_9', 'class_10', 'class_11']) expect(isLeaderboardClass(c)).toBe(true);
    for (const c of ['class_6', 'class_7', 'class_8', 'python', '', null, undefined]) {
      expect(isLeaderboardClass(c)).toBe(false);
    }
  });

  it('stays in step with the class list in backend/firestore.rules', () => {
    const rules = readFileSync(new URL('../../backend/firestore.rules', import.meta.url), 'utf8');
    const m = /request\.resource\.data\.classId in \[([^\]]+)\]/.exec(rules);
    expect(m).toBeTruthy();
    const ruleClasses = [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]);
    expect([...LEADERBOARD_CLASSES].sort()).toEqual(ruleClasses.sort());
  });

  it('notice explains Classes 9-11 for 6-8, and is null when eligible', () => {
    expect(leaderboardNotice('class_9')).toBeNull();
    for (const c of ['class_6', 'class_7', 'class_8']) {
      expect(leaderboardNotice(c)).toContain('leaderboard is for Classes 9–11');
      expect(leaderboardNotice(c)).toContain('not published');
    }
    expect(leaderboardNotice('class_7')).toContain('Class 7');
    expect(leaderboardNotice('python')).toContain('Classes 9–11');
  });
});

describe('leaderboardPublishData', () => {
  const me = { nickname: 'SwiftBot42', hidden: false, group: '' };
  it('builds the rules-shaped document for an eligible class', () => {
    const data = leaderboardPublishData({ me, classId: 'class_10', week: '2026-W51', weekXp: 120.6, avatar: '🦾' });
    expect(data).toMatchObject({
      nickname: 'SwiftBot42', avatar: '🦾', classId: 'class_10',
      board: 'class_10_2026-W51', weekXp: 121, group: '', hidden: false,
    });
    expect(Object.keys(data).sort()).toEqual(
      ['avatar', 'board', 'classId', 'group', 'hidden', 'nickname', 'updated', 'weekXp']);
  });
  it('returns null for Classes 6-8 so nothing is ever written', () => {
    for (const c of ['class_6', 'class_7', 'class_8', 'python']) {
      expect(leaderboardPublishData({ me, classId: c, week: 'w', weekXp: 50 })).toBeNull();
    }
    expect(leaderboardPublishData({ me: null, classId: 'class_9', week: 'w', weekXp: 1 })).toBeNull();
  });
  it('hidden students publish to no board; XP is clamped to the rules range', () => {
    const data = leaderboardPublishData({ me: { ...me, hidden: true }, classId: 'class_9', week: 'w', weekXp: 999999 });
    expect(data.board).toBe('');
    expect(data.weekXp).toBe(50000);
    expect(leaderboardPublishData({ me, classId: 'class_9', week: 'w', weekXp: -5 }).weekXp).toBe(0);
  });
});
