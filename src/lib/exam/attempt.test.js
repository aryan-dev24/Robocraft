import { describe, it, expect } from 'vitest';
import { buildPaper } from './paper.js';
import { attemptReducer, initialAttempt, attemptView, attemptScore, historyEntry, xpForSave, canStartLong, PHASES } from './attempt.js';
import { MCQ_BANK } from '@/lib/curriculum/mcqBank.js';

const paper = buildPaper('class_9', 1);
const run = (s, ...actions) => actions.reduce(attemptReducer, s);
const start = () => initialAttempt(paper);
const correct = (i) => paper.sectionA.mcqs[i].answer;
const wrong = (i) => (paper.sectionA.mcqs[i].answer + 1) % paper.sectionA.mcqs[i].options.length;
const blockKeys = (bi) => paper.sectionB[bi].parts.map((_, pi) => `${bi}-${pi}`);

describe('before Finish: the timed paper is locked against marking', () => {
  it('shows no model answers, no self-mark, no answer key and no live score while running', () => {
    const v = attemptView(start());
    expect(v.running).toBe(true);
    expect(v.showAnswers).toBe(false);
    expect(v.canSelfMark).toBe(false);
    expect(v.canSave).toBe(false);
    expect(v.showLiveScore).toBe(false);
  });

  it('ignores self-marks while the paper is running', () => {
    const s = start();
    expect(run(s, { type: 'selfShort', i: 0, m: 2 })).toBe(s);
    expect(run(s, { type: 'selfLong', key: '0-0', m: 5 })).toBe(s);
  });

  it('ignores a save while the paper is running', () => {
    const s = start();
    expect(run(s, { type: 'save' })).toBe(s);
  });
});

describe('after Finish: inputs are locked for that attempt', () => {
  const finished = () => run(start(), { type: 'pick', i: 0, k: correct(0) }, { type: 'typeShort', i: 0, text: 'AI is smart' }, { type: 'finish' });

  it('moves to review and locks answers, but shows the model answers and allows self-marks', () => {
    const s = finished();
    expect(s.phase).toBe(PHASES.REVIEW);
    expect(s.endedBy).toBe('finish');
    const v = attemptView(s);
    expect(v.answersOpen).toBe(false);
    expect(v.showAnswers).toBe(true);
    expect(v.canSelfMark).toBe(true);
  });

  it('refuses picks, typing and a second finish (answers cannot change after Finish)', () => {
    const s = finished();
    expect(run(s, { type: 'pick', i: 0, k: wrong(0) }).mcq).toEqual(s.mcq);
    expect(run(s, { type: 'pick', i: 1, k: 0 }).mcq).toEqual(s.mcq);
    expect(run(s, { type: 'typeShort', i: 0, text: 'changed after Finish' })).toBe(s);
    expect(run(s, { type: 'typeLong', key: '0-0', text: 'new text' })).toBe(s);
    expect(run(s, { type: 'finish' })).toBe(s);
    expect(run(s, { type: 'tick' })).toBe(s);
  });

  it('after save, marks are locked too and the score cannot change', () => {
    const reviewed = run(finished(), { type: 'selfShort', i: 0, m: 2 }, { type: 'save' });
    expect(reviewed.phase).toBe(PHASES.SAVED);
    const before = attemptScore(paper, reviewed);
    const after = run(reviewed, { type: 'selfShort', i: 0, m: 0 }, { type: 'selfLong', key: '0-0', m: 5 }, { type: 'save' });
    expect(after).toBe(reviewed);
    expect(attemptScore(paper, after)).toEqual(before);
    expect(attemptView(after).canSelfMark).toBe(false);
  });
});

describe('timer and pause', () => {
  it('counts down one second per tick while running', () => {
    const s = run(start(), { type: 'tick' }, { type: 'tick' });
    expect(s.secs).toBe(paper.pattern.minutes * 60 - 2);
  });

  it('pause freezes the timer and answering, and resume lets both continue', () => {
    let s = run(start(), { type: 'tick' }, { type: 'togglePause' });
    expect(attemptView(s).paused).toBe(true);
    const frozen = s.secs;
    s = run(s, { type: 'tick' }, { type: 'tick' });
    expect(s.secs).toBe(frozen);
    expect(run(s, { type: 'pick', i: 0, k: 0 }).mcq).toEqual({});
    s = run(s, { type: 'togglePause' }, { type: 'tick' }, { type: 'pick', i: 0, k: 0 });
    expect(s.secs).toBe(frozen - 1);
    expect(s.mcq).toEqual({ 0: 0 });
  });

  it('time running out ends the paper: answers lock and review starts', () => {
    let s = { ...start(), secs: 2 };
    s = run(s, { type: 'tick' });
    expect(s.phase).toBe(PHASES.RUNNING);
    s = run(s, { type: 'tick' });
    expect(s.phase).toBe(PHASES.REVIEW);
    expect(s.endedBy).toBe('time');
    expect(s.secs).toBe(0);
    expect(run(s, { type: 'pick', i: 0, k: 0 })).toBe(s);
  });
});

describe('Section B: attempt any N', () => {
  it('allows only N blocks to be started; a further block is refused', () => {
    let s = start();
    for (let bi = 0; bi < paper.pattern.B.attempt; bi++) s = run(s, { type: 'typeLong', key: blockKeys(bi)[0], text: 'answer' });
    const extra = blockKeys(paper.pattern.B.attempt)[0];
    expect(canStartLong(s, extra)).toBe(false);
    expect(run(s, { type: 'typeLong', key: extra, text: 'sixth' }).long[extra]).toBeUndefined();
  });

  it('still lets a started block be continued, and clearing a block frees a slot', () => {
    let s = start();
    for (let bi = 0; bi < paper.pattern.B.attempt; bi++) s = run(s, { type: 'typeLong', key: blockKeys(bi)[0], text: 'answer' });
    expect(run(s, { type: 'typeLong', key: blockKeys(0)[1], text: 'second part of block 1' }).long[blockKeys(0)[1]]).toBe('second part of block 1');
    s = run(s, { type: 'typeLong', key: blockKeys(0)[0], text: '' });
    expect(canStartLong(s, blockKeys(paper.pattern.B.attempt)[0])).toBe(true);
  });
});

describe('score persistence', () => {
  const marked = () => run(start(),
    { type: 'pick', i: 0, k: correct(0) }, { type: 'pick', i: 1, k: correct(1) },
    { type: 'finish' }, { type: 'selfShort', i: 0, m: 2 }, { type: 'selfLong', key: '0-0', m: 4 });

  it('the Past papers entry equals the score shown at save, and survives a reload', () => {
    const s = marked();
    const shown = attemptScore(paper, s);
    const entry = historyEntry(1, shown, '2026-12-20T00:00:00.000Z');
    expect(entry.total).toBe(shown.total);
    expect(entry.max).toBe(shown.max);
    const reloaded = JSON.parse(JSON.stringify([entry]))[0];
    expect(reloaded.total).toBe(shown.total);
    expect(reloaded.max).toBe(shown.max);
  });

  it('counts only MCQs and self-marks: the typed text itself earns nothing', () => {
    const s = run(start(), { type: 'typeShort', i: 0, text: 'a long correct looking answer' }, { type: 'finish' });
    expect(attemptScore(paper, s).total).toBe(0);
  });

  it('XP is awarded once per paper number, so a retry earns nothing', () => {
    const score = attemptScore(paper, marked());
    expect(xpForSave([], 1, score)).toBeGreaterThan(0);
    expect(xpForSave([historyEntry(1, score)], 1, score)).toBe(0);
    expect(xpForSave([historyEntry(2, score)], 1, score)).toBeGreaterThan(0);
  });
});

describe('the answer key is locked until Finish', () => {
  it('the MCQ answer index and explanation are only shown when showAnswers is true', () => {
    expect(attemptView(start()).showAnswers).toBe(false);
    expect(attemptView(run(start(), { type: 'finish' })).showAnswers).toBe(true);
  });
});

describe('the 1 KB question', () => {
  it('has one correct option (1024 bytes) and no plausible-looking copy of the wrong "1024 KB" distractor', () => {
    const all = Object.values(MCQ_BANK).flat();
    const q = all.find(x => x.q === '1 KB equals:');
    expect(q).toBeTruthy();
    expect(q.options[q.answer]).toBe('1024 bytes');
    expect(q.options).not.toContain('1024 KB');
    expect(q.options.filter(o => o === '1024 bytes')).toHaveLength(1);
  });
});

describe('blank answers cannot be self-marked (audit score inflation)', () => {
  it('self-marking a blank long answer does not change the score', () => {
    const s = run(start(), { type: 'pick', i: 0, k: correct(0) }, { type: 'finish' });
    const before = attemptScore(paper, s).total;
    const after = run(s, { type: 'selfLong', key: '0-0', m: 2 }, { type: 'selfShort', i: 0, m: 2 });
    expect(after.selfLong).toEqual({});
    expect(attemptScore(paper, after).total).toBe(before);
  });
  it('a near-blank answer (under the minimum) earns no self-mark; a real attempt does', () => {
    const s = run(start(),
      { type: 'typeLong', key: '0-0', text: 'robot' },
      { type: 'typeLong', key: '0-1', text: 'A sensor measures distance using ultrasonic echoes.' },
      { type: 'finish' });
    const marked = run(s, { type: 'selfLong', key: '0-0', m: 2 }, { type: 'selfLong', key: '0-1', m: 2 });
    expect(marked.selfLong['0-0']).toBeUndefined();
    expect(marked.selfLong['0-1']).toBe(2);
  });
});
