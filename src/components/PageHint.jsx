import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { X, Lightbulb } from 'lucide-react';
import { hintFor } from '@/lib/pageHints';

const MAX_SHOWS = 2;     // per page, across visits
const DELAY_MS = 1200;   // wait so the page can settle
const SHOW_MS = 12000;   // hide automatically after this

// A small tip card that explains where things are on a page.
// It appears for the first two visits to each page only.
export default function PageHint() {
  const { pathname } = useLocation();
  const hint = hintFor(pathname);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setOpen(false);
    setIndex(0);
    if (!hint) return undefined;
    const storeKey = `robocraft_pagehint_${hint.key}`;
    let shown = 0;
    try { shown = Number(localStorage.getItem(storeKey) || 0); } catch { /* storage unavailable */ }
    if (shown >= MAX_SHOWS) return undefined;
    try { localStorage.setItem(storeKey, String(shown + 1)); } catch { /* ignore */ }
    const show = setTimeout(() => setOpen(true), DELAY_MS);
    const hide = setTimeout(() => setOpen(false), DELAY_MS + SHOW_MS);
    return () => { clearTimeout(show); clearTimeout(hide); };
  }, [hint?.key]);

  if (!hint || !open) return null;
  const tip = hint.tips[index % hint.tips.length];
  const last = index >= hint.tips.length - 1;

  return (
    <div role="status" className="fixed left-1/2 -translate-x-1/2 top-20 z-[60] w-[min(92vw,360px)] glass-strong rounded-2xl p-4 shadow-xl animate-slide-up">
      <div className="flex items-start gap-3">
        <div className="shrink-0 w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center">
          <Lightbulb className="w-4 h-4 text-cyan-300" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-cyan-300 mb-1">{hint.title}: quick tip</p>
          <p className="text-sm leading-snug">{tip}</p>
          <div className="flex items-center justify-between mt-3">
            <span className="text-[11px] text-muted-foreground">{index + 1} of {hint.tips.length}</span>
            <div className="flex gap-2">
              {!last && (
                <button onClick={() => setIndex(index + 1)} className="text-xs px-3 py-1.5 rounded-lg glass">Next tip</button>
              )}
              <button onClick={() => setOpen(false)} className="text-xs px-3 py-1.5 rounded-lg bg-cyan-500/30 text-cyan-100">Got it</button>
            </div>
          </div>
        </div>
        <button onClick={() => setOpen(false)} aria-label="Close tip" className="shrink-0 text-muted-foreground hover:text-foreground">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
