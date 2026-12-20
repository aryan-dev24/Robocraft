// Identity for a Python editor instance.
//
// Editor state (code, input, output) is initialised once on mount and saved
// back under `storageKey`. If the same mounted editor is reused for a
// different task — navigating lesson → lesson or project → project without
// a remount — the previous task's code stays on screen AND the save effect
// writes it into the new task's storage key, overwriting that task's own
// saved work. Keying the editor by this identity forces a remount on task
// change, which loads the new task's saved code (or its starter).
export const editorIdentity = ({ storageKey, initialCode = '' } = {}) =>
  storageKey ? `saved:${storageKey}` : `starter:${initialCode}`;
