import { checkCircuit, blockingFaults } from './electrical';
// Validation: compares student wires against an experiment's required connections.
import { getDef, isBoard} from './labComponents';

// Does a required pin spec match an actual (componentType, pinId)?
// Exported so the wiring advice judges a connection by exactly the same rule
// the checker does — otherwise the Lab could refuse a wire it then marks right.
export function pinMatches(spec, actualType, actualPinId) {
  if (spec.comp !== actualType) return false;
  if (spec.pin === '*') return true; // any pin (symmetric resistor terminal)
  const def = getDef(actualType);
  if (!def) return false;
  const actual = def.pins.find(p => p.id === actualPinId);
  if (!actual) return false;
  if (spec.pin === actualPinId) return true;
  // Electrical-type shortcuts: 'GND' matches any ground pin, '5V' any power pin.
  if (spec.pin === 'GND' && actual.type === 'ground') return true;
  if (spec.pin === '5V' && actual.type === 'power') return true;
  return false;
}

// Instance number of each placed part among parts of its type, in placement order:
// the first LED is 0, the second 1, and so on. This is the same numbering
// starterBuild uses, so a requirement {comp:'led', n:1} means the second LED.
export function instanceNumbers(components) {
  const seen = {}, inst = {};
  components.forEach(c => { const k = seen[c.type] || 0; seen[c.type] = k + 1; inst[c.id] = k; });
  return inst;
}

// Does one end of a requirement fit this placed part, instance and pin?
function endFits(spec, compId, pinId, types, inst) {
  return (spec.n ?? 0) === inst[compId] && pinMatches(spec, types[compId], pinId);
}

// Does a student wire satisfy a required connection (either direction)?
function wireMatchesReq(wire, req, types, inst) {
  const f = wire.from, t = wire.to;
  return (endFits(req.from, f.compId, f.pinId, types, inst) && endFits(req.to, t.compId, t.pinId, types, inst)) ||
         (endFits(req.from, t.compId, t.pinId, types, inst) && endFits(req.to, f.compId, f.pinId, types, inst));
}

// BFS from a component pin through pass-through components (resistor) to a board pin.
export function traceToBoard(wires, types, startCompId, startPinId) {
  const visited = new Set();
  let frontier = [{ compId: startCompId, pinId: startPinId }];
  while (frontier.length) {
    const next = [];
    for (const f of frontier) {
      for (const w of wires) {
        let other = null;
        if (w.from.compId === f.compId && w.from.pinId === f.pinId) other = w.to;
        else if (w.to.compId === f.compId && w.to.pinId === f.pinId) other = w.from;
        if (!other) continue;
        const ot = types[other.compId];
        if (!ot) continue;
        if (isBoard(ot)) return other.pinId;
        const key = other.compId + ':' + other.pinId;
        if (visited.has(key)) continue;
        visited.add(key);
        if (ot === 'resistor') {
          const exit = other.pinId === 'a' ? 'b' : 'a';
          next.push({ compId: other.compId, pinId: exit });
        }
        // breadboard/other non-board, non-passthrough = dead end here
      }
    }
    frontier = next;
  }
  return null;
}

// Resolve code pins from the student's actual wiring.
// A codePins entry may name an instance with n (default: the first part of that type).
export function resolvePins(experiment, components, wires) {
  const types = {};
  components.forEach(c => { types[c.id] = c.type; });
  const inst = instanceNumbers(components);
  const pins = {};
  for (const key of Object.keys(experiment.codePins || {})) {
    const cp = experiment.codePins[key];
    const comp = components.find(c => c.type === cp.trace && inst[c.id] === (cp.n ?? 0));
    if (!comp) { pins[key] = null; continue; }
    pins[key] = traceToBoard(wires, types, comp.id, cp.pin);
  }
  return pins;
}

// Full validation result.
// Returns: { valid, satisfied:[reqIdx], wireResults:[{wireIdx, status, reqIdx, reason}],
//            missing:[reqIdx], componentIssues:[] }
export function validateCircuit(experiment, components, wires) {
  const types = {};
  components.forEach(c => { types[c.id] = c.type; });
  const inst = instanceNumbers(components);
  const typeCount = {};
  components.forEach(c => { typeCount[c.type] = (typeCount[c.type] || 0) + 1; });
  const presentTypes = new Set(components.map(c => c.type));

  const componentIssues = [];
  for (const t of experiment.components) {
    if (!presentTypes.has(t)) componentIssues.push(`Missing: ${getDef(t)?.name || t}`);
  }
  // Every placed part must be wired. Extra parts are allowed, but an unwired
  // part is never a finished circuit (it previously passed as "All connections correct").
  const wiredIds = new Set();
  wires.forEach(w => { wiredIds.add(w.from.compId); wiredIds.add(w.to.compId); });
  components.forEach(c => {
    if (!wiredIds.has(c.id)) componentIssues.push(`${getDef(c.type)?.name || c.type} is not connected to anything.`);
  });

  const satisfied = new Array(experiment.required.length).fill(false);
  const wireResults = wires.map((w, i) => {
    for (let r = 0; r < experiment.required.length; r++) {
      if (satisfied[r]) continue;
      if (wireMatchesReq(w, experiment.required[r], types, inst)) {
        satisfied[r] = true;
        return { wireIdx: i, status: 'correct', reqIdx: r, reason: 'Correct connection' };
      }
    }
    return { wireIdx: i, status: 'incorrect', reqIdx: -1, reason: explainWrong(w, experiment, types) };
  });

  const missing = [];
  experiment.required.forEach((r, i) => { if (!satisfied[i]) missing.push(i); });

  // A part that is only partly wired: name the part and the connection it still needs.
  const partLabel = (c) => {
    const name = getDef(c.type)?.name || c.type;
    if (c.colour) return `${name} (${c.colour})`;
    return typeCount[c.type] > 1 ? `${name} ${inst[c.id] + 1}` : name;
  };
  const pinText = (spec) => {
    if (spec.pin === '*') return 'either leg';
    if (spec.pin === 'GND' || spec.pin === '5V') return spec.pin;
    return getDef(spec.comp)?.pins.find(p => p.id === spec.pin)?.label || spec.pin;
  };
  missing.forEach(r => {
    const req = experiment.required[r];
    const a = components.find(c => c.type === req.from.comp && inst[c.id] === (req.from.n ?? 0));
    const b = components.find(c => c.type === req.to.comp && inst[c.id] === (req.to.n ?? 0));
    if (!a || !b) return; // a missing part is already reported above
    componentIssues.push(`${partLabel(a)}: connect ${pinText(req.from)} to ${partLabel(b)} ${pinText(req.to)}.`);
  });

  const valid = componentIssues.length === 0 && missing.length === 0 && wireResults.every(w => w.status === 'correct');
  return { valid, satisfied, wireResults, missing, componentIssues };
}

function explainWrong(wire, experiment, types) {
  const fa = types[wire.from.compId], ta = types[wire.to.compId];
  const aPin = getDef(fa)?.pins.find(p => p.id === wire.from.pinId);
  const bPin = getDef(ta)?.pins.find(p => p.id === wire.to.pinId);
  const aLabel = aPin ? aPin.label : wire.from.pinId;
  const bLabel = bPin ? bPin.label : wire.to.pinId;
  const aName = getDef(fa)?.name || fa;
  const bName = getDef(ta)?.name || ta;
  // power/ground misuse
  if (aPin?.type === 'power' && bPin?.type === 'ground') return `Short circuit: ${aName} ${aLabel} to ${bName} ${bLabel}. Never connect power to ground.`;
  if (aPin?.type === 'ground' && bPin?.type === 'power') return `Short circuit: ${aName} ${aLabel} to ${bName} ${bLabel}. Never connect ground to power.`;
  // both board pins
  if (isBoard(fa) && isBoard(ta)) return `Connecting two board pins (${aLabel} ↔ ${bLabel}) is not part of this circuit.`;
  // generic
  return `${aName} ${aLabel} → ${bName} ${bLabel} is not a required connection. Check the wiring guide.`;
}

export function countRequired(experiment) { return experiment.required.length; }

// Template check used by the lab header, Run button and validator alike.
// Adds the blocking electrical faults (for example "LED without a resistor")
// so a circuit that would be refused at Run is never shown as "CIRCUIT COMPLETE".
export function validateTemplate(experiment, components, wires) {
  const base = validateCircuit(experiment, components, wires);
  const dangers = blockingFaults(checkCircuit(components, wires));
  if (!dangers.length) return base;
  return { ...base, valid: false, componentIssues: [...base.componentIssues, ...dangers.map(d => d.title)] };
}
