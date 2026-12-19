// Starter build for a lab template: one part per listed component, each with a
// unique id, and the required wires pre-placed between those ids.
// Repeated parts (e.g. three LEDs) get ids 'led', 'led#1', 'led#2', ...
// A required endpoint can name a specific copy with `n` (0-based).

export function instanceId(type, n = 0) {
  return n ? `${type}#${n}` : type;
}

export function starterBuild(experiment, makeId) {
  const seen = {};
  const placed = experiment.components.map((type, i) => {
    const k = seen[type] || 0;
    seen[type] = k + 1;
    const colour = experiment.colours?.[type]?.[k];
    return { id: instanceId(type, k), type, colour, x: 0, y: 0, rot: 0, _index: i };
  });

  const starUsed = {};
  const end = (e) => {
    const compId = instanceId(e.comp, e.n || 0);
    let pinId = e.pin;
    if (pinId === '*') { // symmetric terminals: first wire uses 'a', second 'b'
      const c = starUsed[compId] || 0;
      pinId = c === 0 ? 'a' : 'b';
      starUsed[compId] = c + 1;
    }
    return { compId, pinId };
  };
  const preWired = experiment.required.map(r => ({ id: makeId(), from: end(r.from), to: end(r.to) }));
  return { placed, preWired };
}
