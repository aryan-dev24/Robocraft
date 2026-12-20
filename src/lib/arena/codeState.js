// Per-task Arena code state.
//
// Every task (including a custom robot, whose id carries a timestamp) saves
// under its own key, so code written for one task can never appear in
// another. A saved empty string is a real save — the student cleared the
// editor — and must not silently turn back into the starter code.
export const arenaCodeKey = (id) => `robocraft_arena_code_${id}`;

export function loadArenaCode(id, storage) {
  try {
    const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    return store ? store.getItem(arenaCodeKey(id)) : null;
  } catch { return null; }
}

export function saveArenaCode(id, value, storage) {
  try {
    const store = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (store) store.setItem(arenaCodeKey(id), String(value ?? ''));
    return true;
  } catch { return false; }
}

/**
 * What the editor opens with for a task: the student's saved code for that
 * exact task if there is any (even empty), otherwise the starter code.
 * `usedSolution` is true when the saved code is exactly the sample solution,
 * so reopening a task cannot turn the sample into XP-earning "own" code.
 */
export function resolveInitialCode(task, saved) {
  const starter = typeof task?.starter === 'string' ? task.starter : '';
  const solution = typeof task?.solution === 'string' && task.solution.trim() ? task.solution : null;
  if (typeof saved === 'string') {
    return { code: saved, usedSolution: !!solution && saved === solution, hasSolution: !!solution };
  }
  return { code: starter, usedSolution: false, hasSolution: !!solution };
}
