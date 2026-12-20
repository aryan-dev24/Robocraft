// One place to ask whether the device wants reduced motion, so JS-driven
// animation (confetti, smooth scrolling) honours the same setting the CSS
// media query does. `matchMediaFn` is injectable for tests.
export function prefersReducedMotion(matchMediaFn) {
  const mm = matchMediaFn
    || (typeof window !== 'undefined' ? window.matchMedia?.bind(window) : null);
  if (!mm) return false;
  try { return !!mm('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

export function scrollBehavior(matchMediaFn) {
  return prefersReducedMotion(matchMediaFn) ? 'auto' : 'smooth';
}
