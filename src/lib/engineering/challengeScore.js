// Scoring for Engineering Challenges. Pure functions, no React.
//
// A reasoning answer is solved when it covers at least `neededPoints(total)`
// of the challenge's key points (half of them, rounded up; 2 of 4 today).
// A keyword counts only as a whole word, or as the start of a longer word for
// keywords of 4+ letters ("filter" also matches "filtering"). Short keywords
// such as "ki" must match a whole word, so random letters cannot score.
// An answer must also have at least MIN_WORDS words. "asdf" never solves.
// A multiple-choice level is solved only by the correct option.

export const MAX_ATTEMPTS = 3;
export const MIN_WORDS = 8;

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function keywordHit(answer, keyword) {
  const text = String(answer || '').toLowerCase();
  const k = String(keyword || '').toLowerCase().trim();
  if (!k) return false;
  const re = k.length < 4
    ? new RegExp(`(^|[^a-z0-9])${escapeRe(k)}($|[^a-z0-9])`)
    : new RegExp(`(^|[^a-z0-9])${escapeRe(k)}`);
  return re.test(text);
}

export function neededPoints(total) {
  return Math.ceil(total / 2);
}

export function wordCount(answer) {
  return String(answer || '').trim().split(/\s+/).filter(w => /[a-z]/i.test(w)).length;
}

/**
 * Grade one attempt at a challenge level.
 * @param {{type: string, answer?: number}} stage  the level being answered
 * @param {{answer?: string, selected?: number|null}} attempt
 * @param {{missed?: {point: string, keywords: string[]}[]}} challenge
 */
export function gradeAttempt(stage, attempt, challenge) {
  if (stage.type === 'mcq') {
    const correct = attempt.selected === stage.answer;
    return { solved: correct, correct, covered: [], total: 0, needed: 0, words: 0 };
  }
  const missed = challenge.missed || [];
  const words = wordCount(attempt.answer);
  const covered = missed.filter(m => (m.keywords || []).some(k => keywordHit(attempt.answer, k)));
  const needed = neededPoints(missed.length);
  const solved = words >= MIN_WORDS && covered.length >= needed;
  return { solved, correct: null, covered, total: missed.length, needed, words };
}
