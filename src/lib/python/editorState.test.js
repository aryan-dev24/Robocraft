import { describe, it, expect } from 'vitest';
import { editorIdentity } from './editorState';

describe('editorIdentity', () => {
  it('differs between tasks, so switching tasks remounts the editor', () => {
    expect(editorIdentity({ storageKey: 'py_code_c9_p_1' }))
      .not.toBe(editorIdentity({ storageKey: 'py_code_c9_p_2' }));
    expect(editorIdentity({ storageKey: 'pycourse_code_if-else' }))
      .not.toBe(editorIdentity({ storageKey: 'pycourse_proj_calculator' }));
  });

  it('is stable for the same task, preserving its saved code', () => {
    expect(editorIdentity({ storageKey: 'py_code_c9_p_1', initialCode: 'print(1)' }))
      .toBe(editorIdentity({ storageKey: 'py_code_c9_p_1', initialCode: 'print(2)' }));
  });

  it('falls back to the starter code when nothing is saved per task', () => {
    expect(editorIdentity({ initialCode: "print('Odd')" }))
      .not.toBe(editorIdentity({ initialCode: 'n = int(input())\n' }));
    expect(editorIdentity({})).toBe(editorIdentity({ initialCode: '' }));
  });
});
