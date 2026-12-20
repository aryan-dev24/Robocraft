// One timed exam attempt, as a pure reducer. The reducer decides what may change
// at each stage, so the page only has to send actions:
//
//   running  — answers can be typed and MCQs picked. Pause stops the timer AND
//              freezes answers. No marks, no model answers, no live score.
//   review   — entered by Finish (after confirmation) or by time running out.
//              Answers are locked for good. Model answers and MCQ answers appear,
//              and written answers can be self-marked.
//   saved    — entered by "Save score" (after confirmation). Marks are locked
//              for good. The saved score is the score shown.
import { scorePaper } from './paper.js';

export const PHASES = { RUNNING: 'running', REVIEW: 'review', SAVED: 'saved' };

/** Starting state for a paper. Section B is capped at the paper's "attempt any N". */
export function initialAttempt(paper) {
  return {
    phase: PHASES.RUNNING,
    paused: false,
    secs: paper.pattern.minutes * 60,
    endedBy: null,            // 'finish' | 'time' once review starts
    mcq: {},                  // question index -> chosen option index
    short: {},                // short question index -> typed answer
    long: {},                 // 'block-part' key -> typed answer
    selfShort: {},            // short index -> self-mark (review only)
    selfLong: {},             // 'block-part' key -> self-mark (review only)
    maxBlocks: paper.pattern.B.attempt,
  };
}

/** A written answer counts as attempted only with a real attempt typed. */
export const MIN_ATTEMPT_CHARS = 10;
export const isAttempted = (text) => String(text || '').trim().length >= MIN_ATTEMPT_CHARS;

const blockOf = key => Number(String(key).split('-')[0]);

/** Section B blocks that have at least one typed answer. */
export function blocksInUse(longAnswers, exceptKey) {
  return new Set(Object.entries(longAnswers)
    .filter(([k, text]) => k !== exceptKey && String(text || '').trim())
    .map(([k]) => blockOf(k)));
}

/** Can a Section B part be typed into right now? (Used by the page to show the limit.) */
export function canStartLong(state, key) {
  const used = blocksInUse(state.long, key);
  return used.has(blockOf(key)) || used.size < state.maxBlocks;
}

export function attemptReducer(state, action) {
  const running = state.phase === PHASES.RUNNING;
  const open = running && !state.paused;
  switch (action.type) {
    case 'pick':
      if (!open) return state;
      return { ...state, mcq: { ...state.mcq, [action.i]: action.k } };
    case 'typeShort':
      if (!open) return state;
      return { ...state, short: { ...state.short, [action.i]: action.text } };
    case 'typeLong': {
      if (!open) return state;
      if (String(action.text || '').trim() && !canStartLong(state, action.key)) return state;
      return { ...state, long: { ...state.long, [action.key]: action.text } };
    }
    case 'togglePause':
      if (!running) return state;
      return { ...state, paused: !state.paused };
    case 'tick':
      if (!open) return state;
      if (state.secs <= 1) return { ...state, secs: 0, paused: false, phase: PHASES.REVIEW, endedBy: 'time' };
      return { ...state, secs: state.secs - 1 };
    case 'finish':
      if (!running) return state;
      return { ...state, paused: false, phase: PHASES.REVIEW, endedBy: 'finish' };
    case 'selfShort':
      if (state.phase !== PHASES.REVIEW) return state;
      // A blank (or near-blank) answer earns no self-mark, however generous
      // the student feels: self-marking a blank long answer raised a live
      // score from 2 to 4/100 in the 20 Dec re-audit.
      if (!isAttempted(state.short[action.i])) return state;
      return { ...state, selfShort: { ...state.selfShort, [action.i]: action.m } };
    case 'selfLong':
      if (state.phase !== PHASES.REVIEW) return state;
      if (!isAttempted(state.long[action.key])) return state;
      return { ...state, selfLong: { ...state.selfLong, [action.key]: action.m } };
    case 'save':
      if (state.phase !== PHASES.REVIEW) return state;
      return { ...state, phase: PHASES.SAVED };
    default:
      return state;
  }
}

/** What the page may show or do in each state. Everything hidden during running is hidden for a reason. */
export function attemptView(state) {
  const running = state.phase === PHASES.RUNNING;
  const answersOpen = running && !state.paused;
  const reviewing = state.phase === PHASES.REVIEW;
  const showAnswers = !running;
  return {
    running,
    paused: running && state.paused,
    answersOpen,                         // MCQs and typing enabled
    showAnswers,                         // model answers, MCQ answers, answer-key PDF
    canSelfMark: reviewing,              // self-marks enabled
    canSave: reviewing,
    canFinish: running,
    showLiveScore: !running,             // never a score while the timed paper runs
  };
}

/** The score for an attempt: MCQs plus self-marks for genuinely attempted answers only. */
export function attemptScore(paper, state) {
  const shortMarks = Object.fromEntries(Object.entries(state.selfShort || {})
    .filter(([i]) => isAttempted(state.short?.[i])));
  const longMarks = Object.fromEntries(Object.entries(state.selfLong || {})
    .filter(([k]) => isAttempted(state.long?.[k])));
  return scorePaper(paper, { mcqPicks: state.mcq, shortMarks, longMarks });
}

/** The Past papers entry. Its total and max are exactly the score that was shown when saved. */
export function historyEntry(paperNo, score, date = new Date().toISOString()) {
  return { paperNo, total: score.total, max: score.max, date };
}

/**
 * XP for saving an attempt. Only the first save of each paper number earns XP,
 * so retrying a paper cannot farm XP. Returns 0 for a repeat.
 */
export function xpForSave(history, paperNo, score) {
  if ((history || []).some(h => h.paperNo === paperNo)) return 0;
  return Math.round(20 + (score.total / score.max) * 80);
}
