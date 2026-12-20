// Runs each Python task's own solution through the same input injection the
// in-app runner uses (python3 stands in for Pyodide), then checks it against the
// task's hidden tests. Also checks that a hard-coded program fails them.
// Skipped when python3 is not installed.
import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { LESSONS, PROJECTS } from './course';
import { outputPasses, missingRequirement } from '@/lib/python/taskCheck';

const hasPython = spawnSync('python3', ['--version']).status === 0;

const RUNNER = `
import builtins, sys
__rc_inputs = sys.argv[1].split('\\n') if sys.argv[1] != '' else []
def __rc_input(prompt=''):
    v = __rc_inputs.pop(0) if __rc_inputs else ''
    print(str(prompt) + str(v))
    return v
builtins.input = __rc_input
exec(compile(sys.argv[2], '<exec>', 'exec'), {'__name__': '__main__'})
`;

function runProgram(code, input = '') {
  const r = spawnSync('python3', ['-c', RUNNER, input, code], { encoding: 'utf8', timeout: 10000 });
  return { ok: r.status === 0, out: r.stdout || '', err: r.stderr || '' };
}

const TASKS = [
  ...LESSONS.filter(l => l.task?.tests).map(l => ({ name: `lesson ${l.id}`, task: l.task })),
  ...PROJECTS.filter(p => p.tests).map(p => ({ name: `project ${p.id}`, task: p })),
];

describe.skipIf(!hasPython)('Python tasks: the reference solution passes its hidden tests', () => {
  it('there are tasks with hidden tests to check', () => {
    expect(TASKS.length).toBeGreaterThanOrEqual(5);
  });
  for (const { name, task } of TASKS) {
    it(`${name}: solution passes every test and uses the required construct`, () => {
      expect(missingRequirement(task.solution, task.requires)).toBe(null);
      for (const t of task.tests) {
        const r = runProgram(task.solution, t.input ?? task.input ?? '');
        expect(r.ok, r.err).toBe(true);
        expect(outputPasses(r.out, t), `input ${JSON.stringify(t.input)} gave:\n${r.out}`).toBe(true);
      }
    });
  }
});

describe.skipIf(!hasPython)('Python tasks: hard-coded output does not pass', () => {
  for (const { name, task } of TASKS.filter(t => t.task.tests.some(x => x.lines.some(l => l !== '*')) && t.task.tests.length > 1)) {
    it(`${name}: printing the first test's answer for every input fails`, () => {
      const fixed = task.tests[0].lines.filter(l => l !== '*');
      if (fixed.length === 0) return;
      const hard = fixed.map(l => `print(${JSON.stringify(l)})`).join('\n');
      const results = task.tests.map(t => {
        const r = runProgram(hard, t.input ?? task.input ?? '');
        return outputPasses(r.out, t);
      });
      expect(results.every(Boolean)).toBe(false);
    });
  }
});

