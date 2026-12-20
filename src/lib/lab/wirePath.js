// Wire routing for the Circuit Lab canvas.
//
// A wire must visibly END on its own pin. The old single-bezier route let
// neighbouring wires (e.g. HC-SR04 TRIG/ECHO) sweep across the VCC pin and
// merge into one orange segment, so students read the endpoints as joined.
// Each wire now leaves its pin along that pin's side normal for a short stub,
// curves between the stub ends, and arrives along the destination pin's
// normal — the final segment is perpendicular to the part edge and centred
// exactly on the pin.

const NORMAL = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] };
export const STUB = 30;

/** Point a stub-length away from a pin, along its side normal. */
export function stubEnd(point, side, stub = STUB) {
  const [nx, ny] = NORMAL[side] || [0, 1];
  return { x: point.x + nx * stub, y: point.y + ny * stub };
}

/**
 * SVG path from pin a (on side sideA) to pin b (on side sideB).
 * Starts exactly at a, ends exactly at b, with straight normal stubs at
 * both ends so endpoints on the same edge stay visually separate.
 */
export function wirePath(a, sideA, b, sideB) {
  const a2 = stubEnd(a, sideA);
  const b2 = stubEnd(b, sideB);
  const dx = Math.max(24, Math.abs(b2.x - a2.x) * 0.4);
  const dy = Math.max(18, Math.abs(b2.y - a2.y) * 0.4);
  const [anx, any] = NORMAL[sideA] || [0, 1];
  const [bnx, bny] = NORMAL[sideB] || [0, 1];
  const c1 = { x: a2.x + anx * dx, y: a2.y + any * dy };
  const c2 = { x: b2.x + bnx * dx, y: b2.y + bny * dy };
  return `M ${a.x} ${a.y} L ${a2.x} ${a2.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${b2.x} ${b2.y} L ${b.x} ${b.y}`;
}
