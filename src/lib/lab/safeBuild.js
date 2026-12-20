// Build Anything safety. The AI suggests parts, wiring and steps. Before any of
// it is shown, this module checks the suggestion against the lab's rules:
//   - every LED gets its own resistor between its pin and its anode;
//   - sensors and LEDs stay off the serial pins (D0/D1);
//   - power only goes to power pins, and no part is wired straight to the board
//     when it needs more current than a pin can give (checked by the electrical rules);
//   - a project that needs a moving part (a lid, a door) gets a servo;
//   - plan steps only mention parts that are on the list.
// If the wiring still fails a check, the build is refused with the reason.
import { getDef, isBoard } from './labComponents';
import { assignWiring, validateFreeBuild } from './freeBuild';
import { checkCircuit } from './electrical';
import { instanceId } from './starterBuild';

// Words a plan step can use for a part. A step naming a part that is not on the list is dropped.
const PART_WORDS = {
  servo: /\bservo/i,
  ultrasonic: /ultrasonic/i,
  ir_sensor: /\bIR\b|infrared|obstacle sensor/i,
  led: /\bLEDs?\b/i,
  resistor: /resistor/i,
  buzzer: /buzzer/i,
  dc_motor: /\bmotor/i,
  push_button: /\bbutton/i,
  ldr: /\bLDR\b|light sensor/i,
  potentiometer: /potentiometer/i,
  breadboard: /breadboard/i,
  battery: /\bbattery\b/i,
  aa_battery: /\bbattery\b/i,
  power_supply: /power supply/i,
};

// Projects where a moving part is needed to open or close something.
const NEEDS_SERVO = /dust ?bin|trash|\blid\b|\bdoor\b|\bgate\b|barrier|\bflap\b/i;

const pinType = (type, pinId) => getDef(type)?.pins.find(p => p.id === pinId)?.type;
const nameOf = (type) => getDef(type)?.name || type;

// Build one list of part ids (led, led#1 ...) for a list of types, same numbering as the lab.
function partsOf(types) {
  const seen = {};
  return types.map(type => {
    const k = seen[type] || 0; seen[type] = k + 1;
    return { id: instanceId(type, k), type, inst: k };
  });
}

// Turn a guide step into the text shown to the student.
export function describeStep(g) {
  const to = `${nameOf(g.compType)} ${g.compPin}`;
  if (g.from) return { from: `${nameOf(g.from.compType)} ${g.from.compPin}`, to };
  return { from: g.boardPin, to };
}

// Returns { ok:true, types, guide, plan, notes } or { ok:false, refusal }.
export function makeSafeBuild({ prompt = '', types = [], boardType, plan = [] }) {
  if (!getDef(boardType) || !isBoard(boardType)) return { ok: false, refusal: 'Pick an Arduino or ESP32 board first.' };
  const notes = [];

  // 1. Only known, non-board parts. Resistors are not taken from the AI: one is added per LED below.
  // Repeated LEDs are kept (each is a separate part); other repeats are dropped.
  // Temperature/humidity projects need a sensor the catalog does not have.
  // Refuse honestly instead of generating a design with no sensor in it.
  if (/temperature|thermometer|humidity|weather station/i.test(prompt)) {
    return { ok: false, refusal: 'RoboCraft does not have a temperature sensor in the lab yet, so I cannot make a safe temperature build. Try a light, distance or motion project, or start from scratch.' };
  }
  let list = types.filter(t => getDef(t) && !isBoard(t) && t !== 'resistor');
  // Power sources and breadboards are not wired to board pins: a battery +
  // terminal on a digital pin is unsafe, and the guide cannot wire a
  // breadboard. Drop them; the build runs from the board's 5V rail.
  const droppedPower = list.filter(t => ['battery', 'aa_battery', 'power_supply', 'breadboard'].includes(t));
  if (droppedPower.length) {
    list = list.filter(t => !droppedPower.includes(t));
    notes.push('Power comes from the board (USB / 5V rail) — no battery is wired to a pin.');
  }
  list = list.filter((t, i) => t === 'led' || list.indexOf(t) === i);

  // 2. The actuator the project needs.
  if (NEEDS_SERVO.test(prompt) && !list.includes('servo')) {
    list.push('servo');
    notes.push('Added a servo to open and close the lid.');
  }

  // 3. Wire the list to the board, then give every LED its own resistor.
  const withBoard = [boardType, ...list];
  const raw = assignWiring(withBoard, boardType);
  const ledCount = list.filter(t => t === 'led').length;
  const guide = [];
  let ledsWithPin = 0;
  raw.forEach(g => {
    if (g.compType === 'led' && g.compPin === 'anode') {
      ledsWithPin++;
      guide.push({ compType: 'resistor', compPin: 'a', inst: g.inst, boardPin: g.boardPin });
      guide.push({ compType: 'led', compPin: 'anode', inst: g.inst, from: { compType: 'resistor', compPin: 'b', inst: g.inst } });
    } else {
      guide.push(g);
    }
  });
  if (ledsWithPin < ledCount) {
    return { ok: false, refusal: 'There are not enough free digital pins for every LED on this board. Try fewer LEDs or start from scratch.' };
  }
  const allTypes = [...withBoard, ...Array(ledCount).fill('resistor')];
  const placed = partsOf(allTypes);
  const boardId = instanceId(boardType, 0);

  // 4. Check the wiring with the same electrical rules the lab uses before showing it.
  const wires = [];
  guide.forEach(g => {
    const to = { compId: instanceId(g.compType, g.inst), pinId: g.compPin };
    if (g.boardPin) wires.push({ from: { compId: boardId, pinId: g.boardPin }, to });
    if (g.from) wires.push({ from: { compId: instanceId(g.from.compType, g.from.inst), pinId: g.from.compPin }, to });
  });
  // Power must only land on power pins; a sensor or LED never takes 5V/3V3 as a signal.
  const badPower = guide.find(g => g.boardPin && pinType(g.compType, g.compPin) === 'power' && !['5V', '3V3'].includes(g.boardPin));
  // Every fault counts here, warnings included: a generated build must be complete, not just not-dangerous.
  const faults = checkCircuit(placed.map(({ id, type }) => ({ id, type })), wires);
  const shorts = validateFreeBuild(placed.map(({ id, type }) => ({ id, type })), wires).issues.filter(i => i.type === 'error');
  const problems = [...faults.map(f => f.title), ...shorts.map(s => s.msg)];
  if (badPower) problems.push(`${nameOf(badPower.compType)} power pin is on ${badPower.boardPin}, not 5V or 3.3V`);
  // A power source terminal on a signal pin is never acceptable.
  const sourceOnSignal = guide.find(g => ['battery', 'aa_battery', 'power_supply'].includes(g.compType));
  if (sourceOnSignal) problems.push(`${nameOf(sourceOnSignal.compType)} must not be wired to board pin ${sourceOnSignal.boardPin}`);
  // Completeness: every pin of every listed part must appear in the guide
  // (this catches e.g. an I2C LCD with SDA/SCL silently missing).
  const guided = new Set(guide.flatMap(g => [
    `${g.compType}#${g.inst}:${g.compPin}`,
    ...(g.from ? [`${g.from.compType}#${g.from.inst}:${g.from.compPin}`] : []),
  ]));
  for (const part of placed) {
    if (isBoard(part.type)) continue;
    for (const pin of getDef(part.type).pins) {
      if (!guided.has(`${part.type}#${part.inst}:${pin.id}`)) {
        problems.push(`${nameOf(part.type)} pin ${pin.id} has no safe board pin`);
      }
    }
  }
  if (problems.length) {
    return { ok: false, refusal: `I could not make a safe wiring for this project: ${problems.join('; ')}. Try a simpler project, or start from scratch.` };
  }

  // 5. Steps only mention parts on the list.
  const present = new Set(allTypes);
  const steps = plan.filter(step => !Object.entries(PART_WORDS).some(([t, re]) => re.test(step) && !present.has(t)));

  const types2 = [boardType, ...list, ...Array(ledCount).fill('resistor')];
  return { ok: true, types: types2, guide, plan: steps, notes };
}
