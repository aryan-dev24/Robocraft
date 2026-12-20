// One cost for a project, everywhere it is shown.
//
// The list card, the project header and the component-by-component total
// used to disagree: the card showed a hand-written estimatedCost (or nothing
// at all for classes whose projects have no such field), while the detail
// page summed the component prices. The component sum is the single source
// now — display equals the itemised total — and estimatedCost is only a
// fallback when no component can be priced.
import { estimateBOM, inr } from '@/lib/prices';

export const componentName = (c) => (typeof c === 'string' ? c : c?.name || String(c ?? ''));

export function projectCost(project) {
  const components = (project?.components || []).map(componentName).filter(Boolean);
  const bom = estimateBOM(components);
  // A tiny priced remainder with unpriced parts beside it is not a project
  // cost (this once showed a camera prototype as "2-6" because only an LED
  // pattern had matched). Fall through to the estimate / "Cost varies".
  if (bom.hi > 0 && !(bom.hi < 100 && bom.unknown > 0)) {
    return {
      lo: bom.lo,
      hi: bom.hi,
      unknown: bom.unknown,
      source: 'components',
      // No ₹ here: the chip already carries a rupee icon. A trailing + means
      // some parts could not be priced and are not in the total.
      label: `${bom.lo.toLocaleString('en-IN')}–${bom.hi.toLocaleString('en-IN')}${bom.unknown ? '+' : ''}`,
      totalLabel: `${inr(bom.lo)} – ${inr(bom.hi)}${bom.unknown ? ` (+ ${bom.unknown} unpriced item${bom.unknown > 1 ? 's' : ''})` : ''}`,
    };
  }
  const raw = String(project?.estimatedCost || '').replace(/^₹\s*/, '').trim();
  // Hand-written estimates arrive as "1000-1500"; show them Indian-formatted.
  const range = raw.match(/^(\d[\d,]*)\s*[-–]\s*(\d[\d,]*)$/);
  const fallback = range
    ? `${Number(range[1].replace(/,/g, '')).toLocaleString('en-IN')}–${Number(range[2].replace(/,/g, '')).toLocaleString('en-IN')}`
    : raw;
  // Everything priced at ₹0 (computer/phone already owned, optional extras)
  // means there is genuinely nothing extra to buy.
  const noParts = components.length > 0 && bom.unknown === 0 && bom.hi === 0;
  return {
    lo: null, hi: null, unknown: bom.unknown, source: fallback ? 'estimate' : 'none',
    label: fallback || (noParts ? 'No extra parts' : 'Cost varies'),
    totalLabel: fallback ? `₹${fallback}` : (noParts ? 'No extra parts to buy' : 'Cost varies'),
  };
}

/**
 * Pins the generated sketch actually drives vs pins in the wiring guide.
 * Returns the sketch pins missing from the guide (empty when consistent).
 * Only explicit uses count: pin constants, pinMode/digital/analog calls,
 * Servo attach and tone — a pin merely declared but never used is not a
 * wiring fault.
 */
export function codePinsMissingFromWiring(code, pinConnections) {
  const text = String(code || '');
  if (!text.trim() || !pinConnections?.length) return [];
  const wired = new Set();
  for (const c of pinConnections) {
    for (const m of String(c?.controllerPin ?? '').matchAll(/\b(?:D)?(\d{1,2})\b|\b(A\d)\b/g)) {
      wired.add(m[1] || m[2]);
    }
  }
  if (!wired.size) return [];

  const constants = {};
  for (const line of text.split('\n')) {
    if (!/const\s+int|#define/.test(line)) continue;
    for (const m of line.matchAll(/([A-Za-z_]\w*)\s*(?:=|\s)\s*(A\d+|\d{1,2})\b/g)) constants[m[1]] = m[2];
  }
  const used = new Set();
  const callRe = /\b(?:pinMode|digitalWrite|digitalRead|analogWrite|analogRead|tone|noTone|pulseIn)\s*\(\s*([A-Za-z_]\w*|A\d+|\d{1,2})\b|\.attach\s*\(\s*([A-Za-z_]\w*|A\d+|\d{1,2})\b/g;
  for (const m of text.matchAll(callRe)) {
    const arg = m[1] || m[2];
    const pin = constants[arg] || (/^(A\d+|\d{1,2})$/.test(arg) ? arg : null);
    if (pin) used.add(pin);
  }
  // Analog pins can be wired as A0 or as their digital number 14–19.
  const equivalent = (pin) => {
    if (/^A\d$/.test(pin)) return [pin, String(14 + Number(pin[1]))];
    const n = Number(pin);
    return n >= 14 && n <= 19 ? [pin, `A${n - 14}`] : [pin];
  };
  return [...used].filter((pin) => !equivalent(pin).some((p) => wired.has(p))).sort();
}
