// Keyword check for written answers (Exam Corner and Exam Prep).
//
// This is NOT marking. It shows which key words from the model answer appear
// in the student's answer, and gives a rough score from that. It cannot judge
// meaning or synonyms, so the page calls it a "Keyword check". The AI examiner
// or the teacher gives the real mark.
//
// Rules, all deterministic and all in this one file:
//  - One key-word list per model answer, used for the chips, the score and the
//    feedback. The same call always returns the same list.
//  - Whole words only, compared case-insensitively. "computers" does not credit
//    "computer", and "nonsense" does not credit "sense" (no substring matching).
//  - A word salad (five or more words, no punctuation, almost no small words)
//    earns no credit. Lists with commas and ordinary sentences are checked normally.
import { toPlainText } from '@/components/lesson/RichText';

// Words that are never key words.
const STOP = new Set('which there their these those about after before being between could would should other through during where while under since because using used into from with that this have has were also than then them they what when your yours very more most such only each both many much some same will shall must make made does done like just over onto upon within without'.split(' '));
// Generic nouns that name no concept ("a device that...", "a process of..."). A correct answer need not use them.
const GENERIC = new Set('device devices thing things system systems process processes method methods way ways type types kind kinds example examples information purpose function functions value values part parts item items'.split(' '));

// Ordinary sentence words. A real sentence has plenty of them; a keyword list has none.
const FUNCTION_WORDS = new Set(('a an the is are was were be been being am of to in on at by for with from as and or but nor so if then than that this these those it its they them their there which who when where while because not no do does did has have had can will may also into onto over under about after before between through ' +
  'like such all any each every one some many much more most our your his her him she he we you me us my own same other another both either neither here how why what whose whom whether though although unless until once again just only even still yet too very up down out off away back around along across toward towards against among beyond near above below behind beside get got let might must shall should would could ever never always often whenever whereas thus hence therefore however instead rather else yes').split(' '));

export const MAX_KEYWORDS = 8;
const MIN_LENGTH = 5;
const SALAD_MIN_WORDS = 5;     // shorter answers are never called a word salad
const SALAD_MAX_FUNCTION_SHARE = 0.15;

/** Lower-case whole words of some text (markup and punctuation removed). */
export function wordsOf(text) {
  return (toPlainText(text || '').toLowerCase().match(/[a-z0-9]+/g)) || [];
}

/** The key words of a model answer: most frequent content words, ties broken alphabetically. */
export function keyTerms(model) {
  const freq = {};
  wordsOf(model).forEach(w => {
    if (w.length < MIN_LENGTH || STOP.has(w) || GENERIC.has(w) || FUNCTION_WORDS.has(w) || /^\d+$/.test(w)) return;
    freq[w] = (freq[w] || 0) + 1;
  });
  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .slice(0, MAX_KEYWORDS)
    .map(([w]) => w);
}

/**
 * The words of a student's answer that may earn credit, and how many words were
 * left out as a word salad. A word salad is a run of plain words with no internal
 * punctuation, digits or symbols (a final full stop is ignored) and almost no
 * small words such as "the", "and" or "is". Its words earn nothing, so "sensor detects physical
 * quantities distance" typed on one line cannot score. Answers with commas,
 * full stops between sentences, or ordinary sentence words are checked normally.
 */
export function creditableWords(answer) {
  const text = toPlainText(answer || '').toLowerCase().trim();
  const tokens = text.match(/[a-z0-9]+/g) || [];
  const inner = text.replace(/[.!?]+$/, '');
  const functionShare = tokens.length ? tokens.filter(w => FUNCTION_WORDS.has(w)).length / tokens.length : 0;
  // Only plain words and spaces: any digit or symbol (, . ' = → — ( ) etc.) means a real answer, not a word salad.
  const salad = tokens.length >= SALAD_MIN_WORDS && /^[a-z\s-]+$/.test(inner) && functionShare < SALAD_MAX_FUNCTION_SHARE;
  return salad ? { words: [], listWords: tokens.length } : { words: tokens, listWords: 0 };
}

/**
 * Check one answer against one model answer.
 * Returns { keywords, credited, missing, score, maxMarks, listWords }.
 * credited and missing together always make up keywords (one list, no drift).
 * listWords counts answer words that were not credited because they sit in a word salad.
 * score is null when the model answer has no key words.
 */
export function keywordCheck(model, answer, maxMarks) {
  const keywords = keyTerms(model);
  const { words, listWords } = creditableWords(answer);
  const present = new Set(words);
  const credited = keywords.filter(k => present.has(k));
  const missing = keywords.filter(k => !present.has(k));
  // No key words in the model answer: nothing can be checked, so there is no score.
  const score = keywords.length ? Math.round((credited.length / keywords.length) * maxMarks) : null;
  return { keywords, credited, missing, score, maxMarks, listWords };
}
