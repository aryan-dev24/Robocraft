// Keyboard activation for cards that are divs (role="button"): Enter and
// Space activate, exactly like a native button, and Space must not scroll.
export function keyActivate(fn) {
  return (e) => {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
      e.preventDefault();
      fn(e);
    }
  };
}
