// "Add All" (Build Anything): work out which recommended parts to add to the
// current project. Parts already on the board are not added twice; a part
// count is topped up to what the recommendation asks for, never beyond it.
export function planAddAll(existingTypes, requestedTypes) {
  const have = {};
  existingTypes.forEach(t => { have[t] = (have[t] || 0) + 1; });
  const seen = {};
  const add = [], skipped = [];
  requestedTypes.forEach(t => {
    seen[t] = (seen[t] || 0) + 1;
    if (seen[t] <= (have[t] || 0)) skipped.push(t);
    else add.push(t);
  });
  return { add, skipped };
}
