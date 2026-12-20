// Fill-in answer matching for quizzes and fill-the-blank games.
//
// Rules (see answerMatch.test.js for the cases that drove them):
// - Numbers must be equal as numbers. "10" never matches "11", and there is
//   no typo tolerance for digits. Commas and a trailing ".0" are ignored.
// - Text is compared after lower-casing, turning hyphens, slashes and
//   underscores into spaces, and dropping other punctuation. Case, spacing and
//   punctuation differences never count.
// - Typo tolerance applies only to longer text (8+ characters) and only one or
//   two edits, so short words such as "motor" and "rotor" stay distinct.
// - A plural "s" difference is accepted for a single word ("motors" / "motor").
// - A multi-word term also accepts the term with ONE extra word after or before
//   it ("Sense-Think-Act Loop" for "Sense-Think-Act"). When the typed answer is
//   only part of a multi-word term, the result is "almost" so the UI can say so.

const NUMBER_RE = /^[+-]?\d+(\.\d+)?$/;

export function normalizeAnswer(raw) {
  return String(raw ?? '')
    .toLowerCase()
    .replace(/[-_/]/g, ' ')
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// The numeric value of a typed or expected answer, or null when it is not a
// plain number. "1,024" and "1024.0" both read as 1024.
function numericOf(raw) {
  const t = String(raw ?? '').replace(/,/g, '').trim();
  return NUMBER_RE.test(t) ? Number(t) : null;
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m || !n) return Math.max(m, n);
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

// True when `run` appears as a contiguous block of tokens inside `tokens`.
function containsRun(tokens, run) {
  if (run.length === 0 || run.length > tokens.length) return false;
  for (let i = 0; i + run.length <= tokens.length; i++) {
    if (run.every((t, k) => tokens[i + k] === t)) return true;
  }
  return false;
}

/**
 * Check a typed fill-in answer against the expected answer.
 * @returns {{ correct: boolean, almost: boolean }}
 *   almost = true when the typed answer is a part of a multi-word expected term
 *   (for example "Sense-Think-Act" for "Sense-Think-Act Loop"). It is not correct.
 */
export function fillCheck(given, expected) {
  const none = { correct: false, almost: false };
  const gRaw = String(given ?? ''), eRaw = String(expected ?? '');
  const g = normalizeAnswer(gRaw), e = normalizeAnswer(eRaw);
  if (!g || !e) return none;

  // Numbers: exact numeric equality only.
  const gn = numericOf(gRaw), en = numericOf(eRaw);
  if (en !== null || gn !== null) {
    return { correct: gn !== null && en !== null && gn === en, almost: false };
  }

  if (g === e) return { correct: true, almost: false };

  const gt = g.split(' '), et = e.split(' ');

  // One single-word plural difference ("motors" / "motor").
  if (gt.length === 1 && et.length === 1 && (g === e + 's' || e === g + 's')) {
    return { correct: true, almost: false };
  }

  // Multi-word term with one extra word around it.
  if (et.length >= 2 && gt.length === et.length + 1 && containsRun(gt, et)) {
    return { correct: true, almost: false };
  }

  // Typo tolerance for longer text only.
  if (e.length >= 8) {
    const tol = e.length >= 16 ? 2 : 1;
    if (levenshtein(g, e) <= tol) return { correct: true, almost: false };
  }

  // Only part of a multi-word term ("Sense-Think-Act" for "Sense-Think-Act Loop").
  if (gt.length >= 2 && gt.length < et.length && containsRun(et, gt)) {
    return { correct: false, almost: true };
  }

  return none;
}

export function fillMatches(given, expected) {
  return fillCheck(given, expected).correct;
}
