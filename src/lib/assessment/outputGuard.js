// Pure guards for the practical-file practice draft: error output must never
// be recorded or printed as a program's output, program numbering comes from
// array position only, blank identity needs an explicit confirm, replacing a
// file needs a confirm, and the class default follows the selected class.

export const DRAFT_DISCLOSURE =
  "Draft generated with RoboCraft help — write, run and verify this yourself before submission; follow your school's rules";

export const OUTPUT_NOT_RECORDED =
  '(Output not recorded — run this program yourself and write down the output you get.)';

const EXCEPTIONS = [
  'SyntaxError', 'IndentationError', 'TabError', 'NameError', 'UnboundLocalError',
  'TypeError', 'ValueError', 'ZeroDivisionError', 'IndexError', 'KeyError',
  'AttributeError', 'ImportError', 'ModuleNotFoundError', 'RuntimeError',
  'RecursionError', 'EOFError', 'KeyboardInterrupt', 'StopIteration',
  'AssertionError', 'FileNotFoundError', 'PermissionError', 'OverflowError',
  'MemoryError', 'NotImplementedError', 'OSError', 'IOError',
].join('|');

const ERROR_PATTERNS = [
  /Traceback \(most recent call last\)/,
  /File "[^"]+", line \d+/,
  /\bYour code, line \d+/,
  new RegExp(`^\\s*(?:${EXCEPTIONS})(?::|\\s*$)`, 'm'),
  /^Error: /m, // Arduino simulator / runner error line
  /^Stopped:/m, // run killed (timeout / stopped by hand)
  /Python could not start|Python needs the internet|Another program is still running/,
];

/** True when text is a Python traceback / runner error, not program output. */
export function isErrorOutput(text) {
  if (!text || !String(text).trim()) return false;
  const t = String(text);
  return ERROR_PATTERNS.some((re) => re.test(t));
}

/** Output safe to print in the PDF: error text becomes an honest note. */
export function safeOutput(output, fallback = OUTPUT_NOT_RECORDED) {
  if (!output || !String(output).trim() || isErrorOutput(output)) return fallback;
  return String(output);
}

/**
 * Apply a run result ({ output, error }) to the previously recorded output.
 * A failed run records nothing: the previous output (or none) is kept and the
 * error is returned for display instead of being saved as output.
 */
export function applyRunResult(previousOutput, result) {
  const error = result?.error || (isErrorOutput(result?.output) ? String(result.output).trim() : '');
  if (error) return { output: previousOutput && !isErrorOutput(previousOutput) ? previousOutput : '', error };
  return { output: result?.output || '', error: '' };
}

// ── Blank identity gate ──────────────────────────────────────────────────────
const IDENTITY_FIELDS = [['name', 'Name'], ['school', 'School'], ['roll', 'Roll no.']];

/** Labels of identity fields left blank, e.g. ['Name', 'Roll no.']. */
export function missingIdentity(details) {
  return IDENTITY_FIELDS.filter(([k]) => !String(details?.[k] || '').trim()).map(([, label]) => label);
}

/** PDF export is allowed with blank identity only after an explicit confirm. */
export function identityGate(details, confirmedBlank = false) {
  const missing = missingIdentity(details);
  return {
    missing,
    needsConfirm: missing.length > 0 && !confirmedBlank,
    allowed: missing.length === 0 || !!confirmedBlank,
  };
}

// ── Overwrite / cancel ───────────────────────────────────────────────────────
/** Replacing an existing file must be confirmed; appending never overwrites. */
export function needsOverwriteConfirm(mode, hasItems) {
  return mode === 'replace' && !!hasItems;
}

export function isCancelled(signal) {
  return !!signal?.aborted;
}

/** A cancelled (or empty) generation result must not be applied to the file. */
export function shouldApplyGenerated(result, signal) {
  return !isCancelled(signal) && !result?.cancelled && (result?.items?.length || 0) > 0;
}

// ── Numbering: single source is array position ───────────────────────────────
/** Drop a stored/AI-written number prefix ("Program 7: …", "8. …") from a title. */
export function cleanProgramTitle(title) {
  let t = String(title || '').trim();
  t = t.replace(/^\s*(?:program|programme|question)\s+\d{1,3}\s*[.):\-–—]?\s+/i, '');
  t = t.replace(/^\s*(?:q|no|#)\s*\.?\s*\d{1,3}\s*[.):\-–—]\s*/i, '');
  t = t.replace(/^\s*\d{1,3}\s*[.)]\s+/, '');
  return t.trim();
}

/**
 * Number programs 1..n from array order alone, ignoring any stored number and
 * cleaning number prefixes out of titles, so UI, PDF body and PDF index agree
 * and can never duplicate or swap numbers. Order is preserved as given.
 */
export function numberPrograms(items) {
  return (items || []).map((it, i) => ({ ...it, programNo: i + 1, title: cleanProgramTitle(it?.title) }));
}

// ── Class default ────────────────────────────────────────────────────────────
export const CLASS_NAME_BY_ID = {
  class_6: 'VI', class_7: 'VII', class_8: 'VIII',
  class_9: 'IX', class_10: 'X', class_11: 'XI',
};

export function classNameFor(selectedClass) {
  return CLASS_NAME_BY_ID[selectedClass] || '';
}

/** Default from the selected class, but never overwrite a user-entered class. */
export function defaultClassName(selectedClass, current) {
  if (String(current || '').trim()) return current;
  return classNameFor(selectedClass) || current || '';
}

/** Board practical files are Classes 9–11; 6–8 get a practice draft only. */
export function isPracticeOnlyClass(selectedClass) {
  return ['class_6', 'class_7', 'class_8'].includes(selectedClass);
}
