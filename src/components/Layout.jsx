import React, { useState, useEffect, useRef, useMemo } from 'react';
import { formatClass } from '@/lib/utils';
import { Outlet, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { Home, BookOpen, FolderGit2, BarChart3, Wrench, ShoppingBag, Camera, MoreHorizontal, Settings as SettingsIcon } from 'lucide-react';
import { useApp } from '@/lib/AppContext';
import AvatarBadge from '@/components/AvatarBadge';
import AIMentor from '@/components/learning/AIMentor';
import PageHint from '@/components/PageHint';
import CircuitBackground from '@/components/CircuitBackground';
import { scrollBehavior } from '@/lib/reducedMotion';

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { selectedClass, user, isGuest, isLoading, getProgressForClass } = useApp();

  // Once a student picks an avatar from the Reward Shop, it takes the place of
  // the logo in the corner — that is the point of buying one. Computed on each
  // render (not memoised) so it changes the moment they equip it.
  const classProgress = selectedClass ? getProgressForClass(selectedClass) : null;

  const [scrolled, setScrolled] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [showMoreHint, setShowMoreHint] = useState(false);

  // Tell students what is under More. Shown on the first two app openings only.
  useEffect(() => {
    let shown = 0;
    try { shown = Number(localStorage.getItem('robocraft_more_hint') || 0); } catch { /* ignore */ }
    if (shown >= 2) return;
    try { localStorage.setItem('robocraft_more_hint', String(shown + 1)); } catch { /* ignore */ }
    setShowMoreHint(true);
    const t = setTimeout(() => setShowMoreHint(false), 5000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => { setMoreOpen(false); }, [location.pathname]);

  useEffect(() => {
    if (!moreOpen && !showMoreHint) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') { setMoreOpen(false); setShowMoreHint(false); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moreOpen, showMoreHint]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const tabState = useRef({});

  // Every route maps to the tab it belongs to, sub-pages included, so the
  // highlighted tab always matches where the student actually is.
  const getActiveTab = (pathname) => {
    const seg = pathname.split('/')[1] || '';
    if (pathname === '/') return '/';
    if (['learn', 'lesson', 'quiz', 'revision', 'exam', 'diagrams', 'problems', 'search', 'story', 'mentor'].includes(seg)) return '/learn';
    if (['build', 'lab', 'arena', 'design', 'mechanisms', 'challenges', 'assessment', 'tools', 'python', 'pyproject'].includes(seg)) return '/build';
    if (seg === 'projects' || seg === 'project') return '/projects';
    if (seg === 'community') return '/community';
    if (seg === 'shop') return '/shop';
    if (['progress', 'weekly-challenge', 'leaderboard'].includes(seg)) return '/progress';
    return null; // settings: highlighted on the settings button instead
  };

  const activeTab = useMemo(() => getActiveTab(location.pathname), [location.pathname]);
  const inLab = location.pathname.startsWith('/lab') || location.pathname.startsWith('/design');

  useEffect(() => {
    if (!activeTab) return;
    const saved = tabState.current[activeTab]?.scrollY;
    if (saved !== undefined) {
      requestAnimationFrame(() => window.scrollTo(0, saved));
    }
    tabState.current[activeTab] = tabState.current[activeTab] || {};
    tabState.current[activeTab].lastPath = location.pathname;
  }, [activeTab, location.pathname]);

  const handleTabClick = (path) => {
    // Tapping the tab you are in scrolls to the top. But a tab also covers its
    // sub-pages (Build covers /challenges and /arena), so from those it must
    // still go to the tab's own page.
    if (activeTab && activeTab === path && location.pathname === path) {
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
      return;
    }
    if (activeTab) {
      tabState.current[activeTab] = tabState.current[activeTab] || {};
      tabState.current[activeTab].scrollY = window.scrollY;
    }
    navigate(path);
  };

  if (isLoading) {
    return (
      <div role="status" aria-label="Loading" className="min-h-screen animated-bg flex flex-col items-center justify-center gap-3">
        <div aria-hidden="true" className="w-8 h-8 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (!selectedClass) {
    return <Navigate to="/class-selection" replace />;
  }

  // Footer: the five main screens. Projects and Gallery sit behind More.
  const mainNav = [
    { path: '/', label: 'Home', icon: Home },
    { path: '/learn', label: 'Learn', icon: BookOpen },
    { path: '/build', label: 'Build', icon: Wrench },
    { path: '/shop', label: 'Shop', icon: ShoppingBag },
    { path: '/progress', label: 'Progress', icon: BarChart3 },
  ];
  const moreNav = [
    { path: '/projects', label: 'Projects', icon: FolderGit2 },
    { path: '/community', label: 'Gallery', icon: Camera },
  ];
  const moreActive = activeTab === '/projects' || activeTab === '/community';

  return (
    <div className="min-h-screen animated-bg grid-pattern isolate">
      {/* moving circuit background; skipped in the full-screen workspaces */}
      {!inLab && !location.pathname.startsWith('/arena') && <CircuitBackground />}
      {/* Top bar */}
      <div className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${scrolled ? 'glass-strong shadow-lg' : 'bg-transparent'}`} style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="flex items-center justify-between px-4 py-3 max-w-7xl mx-auto">
          <button type="button" aria-label="RoboCraft home" className="flex items-center gap-2.5 min-h-[44px] text-left" onClick={() => navigate('/')}>
            {/* The avatar wears its bought frame here too, so the ring the
                student paid for is on every screen, not only in the shop. */}
            <AvatarBadge
              progress={classProgress}
              size={38}
              fallback={(
                <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="RoboCraft" className="w-full h-full rounded-[28%] object-cover" />
              )}
            />
            <span className="font-bold text-lg gradient-text hidden sm:block">RoboCraft</span>
          </button>
          <div className="flex items-center gap-3">
            <span className="text-xs glass px-3 py-1.5 rounded-full text-cyan-400 font-medium">
              {formatClass(selectedClass)}
            </span>
            <button
              onClick={() => navigate('/settings')}
              aria-label="Settings"
              aria-current={location.pathname === '/settings' ? 'page' : undefined}
              className={`w-10 h-10 rounded-full glass flex items-center justify-center text-cyan-400 hover:neon-glow transition-all ${location.pathname === '/settings' ? 'ring-2 ring-cyan-400 neon-glow' : ''}`}
            >
              <SettingsIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <main id="main" tabIndex={-1} className="min-h-screen outline-none" style={{ paddingTop: 'calc(4rem + env(safe-area-inset-top))', paddingBottom: 'calc(6rem + env(safe-area-inset-bottom))' }}>
        {/* keyed on the path so every screen change replays the entrance animation */}
        <div key={location.pathname} className="page-enter">
          <Outlet />
        </div>
      </main>

      {/* Bottom navigation (hidden in the Lab, which has its own toolbar) */}
      {!inLab && <div className="fixed bottom-0 left-0 right-0 z-40 glass-strong border-t border-cyan-500/10" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <div className="max-w-2xl mx-auto flex items-center justify-around px-1 sm:px-2 py-2">
          {mainNav.map(item => {
            const active = activeTab === item.path;
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                aria-current={active ? 'page' : undefined}
                onClick={() => handleTabClick(item.path)}
                className={`flex flex-col items-center justify-center gap-1 px-1 sm:px-3 py-1.5 min-h-[48px] min-w-[44px] rounded-xl transition-all duration-300 ${
                  active ? 'text-cyan-400 scale-110' : 'text-muted-foreground hover:text-cyan-400/70'
                }`}
              >
                <div className={`p-1.5 rounded-lg transition-all ${active ? 'glass neon-glow' : ''}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-medium">{item.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => setMoreOpen(true)}
            aria-label="More screens"
            aria-haspopup="dialog"
            aria-expanded={moreOpen}
            aria-current={moreActive ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-1 px-1 sm:px-3 py-1.5 min-h-[48px] min-w-[44px] rounded-xl transition-all duration-300 ${moreActive ? 'text-cyan-400' : 'text-muted-foreground hover:text-cyan-400/70'}`}
          >
            <div className={`p-1.5 rounded-lg transition-all ${moreActive ? 'glass neon-glow' : ''}`}>
              <MoreHorizontal className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-medium">More</span>
          </button>
        </div>
      </div>}

      {/* More: Projects and Gallery */}
      {moreOpen && (
        <div className="fixed inset-0 z-50 bg-black/40" role="dialog" aria-modal="true" aria-label="More screens" onClick={() => setMoreOpen(false)}>
          <div className="absolute bottom-0 left-0 right-0 glass-strong rounded-t-3xl p-5" style={{ paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))' }} onClick={e => e.stopPropagation()}>
            <div className="w-10 h-1 rounded-full bg-muted mx-auto mb-4" />
            <p className="font-bold mb-3">More</p>
            <div className="grid grid-cols-2 gap-3">
              {moreNav.map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.path}
                    aria-current={location.pathname.startsWith(item.path) ? 'page' : undefined}
                    onClick={() => { setMoreOpen(false); navigate(item.path); window.scrollTo(0, 0); }}
                    className={`glass rounded-2xl p-4 flex items-center gap-3 text-left ${location.pathname.startsWith(item.path) ? 'ring-2 ring-cyan-400' : ''}`}
                  >
                    <Icon className="w-5 h-5 text-cyan-400" />
                    <span className="font-semibold text-sm">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* One-time hint: what is under More */}
      {showMoreHint && (
        <div className="fixed left-1/2 -translate-x-1/2 z-40 glass-strong rounded-full px-4 py-2 text-xs shadow-lg animate-fade-in whitespace-nowrap" style={{ bottom: 'calc(5.5rem + env(safe-area-inset-bottom))' }}>
          Projects and Gallery are under <b>More</b>
        </div>
      )}

      {/* Floating AI Mentor */}
      {!inLab && location.pathname !== '/mentor' && <AIMentor compact />}
      <PageHint />
    </div>
  );
}