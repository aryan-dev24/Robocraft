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

// Lay out a whole generated build (board + parts + guide wires) so "Add All"
// places a WIRED circuit matching the plan, not loose parts. Board at the
// left, parts in a grid to its right — nothing overlaps the board.
// offsetY shifts the whole build below anything already on the canvas.
export function layoutBuild(types, guide, makeId, offsetY = 0) {
  const seen = {};
  const placed = types.map((type, i) => {
    const k = seen[type] || 0; seen[type] = k + 1;
    const isBoardPart = i === 0;
    const slot = i - 1;
    return {
      id: makeId(), type, inst: k,
      x: isBoardPart ? 160 : 620 + (slot % 3) * 340,
      y: offsetY + (isBoardPart ? 160 : 160 + Math.floor(slot / 3) * 280),
      rot: 0,
    };
  });
  const idOf = (type, inst = 0) => placed.find(p => p.type === type && p.inst === inst)?.id;
  const boardId = placed[0]?.id;
  const wires = [];
  for (const g of guide || []) {
    const toId = idOf(g.compType, g.inst || 0);
    if (!toId) continue;
    if (g.boardPin && boardId) {
      wires.push({ id: makeId(), from: { compId: boardId, pinId: g.boardPin }, to: { compId: toId, pinId: g.compPin } });
    } else if (g.from) {
      const fromId = idOf(g.from.compType, g.from.inst || 0);
      if (fromId) wires.push({ id: makeId(), from: { compId: fromId, pinId: g.from.compPin }, to: { compId: toId, pinId: g.compPin } });
    }
  }
  return { placed: placed.map(({ inst, ...rest }) => rest), wires };
}
