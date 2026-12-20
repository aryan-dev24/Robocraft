// Pass/fail rules for Python course tasks. The runner executes the student's
// program once per test input and gives us the printed output. These functions
// decide whether that output is right. They are pure so they can be unit tested.
//
// A task may list `tests`. Each test is:
//   { input?: string,        typed into input() for this run (defaults to task.input)
//     lines: string[],       what the output must end with (see mode)
//     mode?: 'end' | 'exact' default 'end'
//     not?: string[] }       substrings that must NOT appear anywhere in the output
//
// `lines` entries: a literal must be contained in the line (so "Good Evening"
// matches "Good Evening Sir"). '*' matches any non-empty line that does not
// contain one of the literal entries, so a hard-coded line cannot fill a '*' slot.
//
// mode 'end' compares the last lines of the output, because the runner echoes
// each input() prompt as a line ("Number: 17") above the program's own output.
// mode 'exact' compares the whole output, for programs with no input.
//
// A task may also list `requires`: [{ re, msg }] where `re` is a regex source the
// student's code must match. This makes the construct the lesson teaches part of
// the check, so a program that skips it cannot pass.

export function outputLines(text) {
  return String(text ?? '')
    .replace(/\r/g, '')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);
}

function lineMatches(line, want, literals) {
  if (want === '*') return !literals.some(lit => line.includes(lit));
  return line.includes(want);
}

/** True when one run's output passes one test. */
export function outputPasses(text, test) {
  const want = test.lines || [];
  const got = outputLines(text);
  const literals = want.filter(w => w !== '*');
  const window = (test.mode || 'end') === 'exact' ? got : got.slice(-want.length);
  const linesOk = want.length === 0
    ? got.length > 0
    : window.length === want.length && want.every((w, i) => lineMatches(window[i], w, literals));
  const notOk = !(test.not || []).some(s => String(text ?? '').includes(s));
  return linesOk && notOk;
}

/** The message for the first required construct the code is missing, or null. */
export function missingRequirement(code, requires = []) {
  const bad = requires.find(r => !new RegExp(r.re).test(code));
  return bad ? bad.msg : null;
}
