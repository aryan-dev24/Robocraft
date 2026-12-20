import lazyRetry from '@/lib/lazyRetry';
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation} from 'react-router-dom';
import { Suspense, useState, useEffect } from 'react';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { AppProvider, useApp } from '@/lib/AppContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import Layout from '@/components/Layout';
import BadgePopup from '@/components/learning/BadgePopup';
import LevelUpPopup from '@/components/learning/LevelUpPopup';
import InstallHint from '@/components/InstallHint';
import { isPro } from '@/lib/uiMode';
import { toast } from '@/components/ui/use-toast';
import ErrorBoundary from '@/components/ErrorBoundary';
// Add page imports here
import Splash from '@/pages/Splash';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
// Heavy pages are code-split so the app opens fast
const ClassSelection = lazyRetry(() => import('@/pages/ClassSelection'));
const Home = lazyRetry(() => import('@/pages/Home'));
const Learn = lazyRetry(() => import('@/pages/Learn'));
const LessonDetail = lazyRetry(() => import('@/pages/LessonDetail'));
const Projects = lazyRetry(() => import('@/pages/Projects'));
const ProjectDetail = lazyRetry(() => import('@/pages/ProjectDetail'));
const Quiz = lazyRetry(() => import('@/pages/Quiz'));
const SearchPage = lazyRetry(() => import('@/pages/SearchPage'));
const ProgressPage = lazyRetry(() => import('@/pages/ProgressPage'));
const Settings = lazyRetry(() => import('@/pages/Settings'));
const Shop = lazyRetry(() => import('@/pages/Shop'));
const PythonPlayground = lazyRetry(() => import('@/pages/PythonPlayground'));
const PythonProjectMaker = lazyRetry(() => import('@/pages/PythonProjectMaker'));
const Leaderboard = lazyRetry(() => import('@/pages/Leaderboard'));
const Community = lazyRetry(() => import('@/pages/Community'));
const StoryMap = lazyRetry(() => import('@/pages/StoryMap'));
const Mentor = lazyRetry(() => import('@/pages/Mentor'));
const Lab = lazyRetry(() => import('@/pages/Lab'));
const EngineeringChallenges = lazyRetry(() => import('@/pages/EngineeringChallenges'));
const WeeklyChallenge = lazyRetry(() => import('@/pages/WeeklyChallenge'));
const RevisionMode = lazyRetry(() => import('@/pages/RevisionMode'));
const ExamPractice = lazyRetry(() => import('@/pages/ExamPractice'));
const DiagramBank = lazyRetry(() => import('@/pages/DiagramBank'));
const Problems = lazyRetry(() => import('@/pages/Problems'));
const Tools = lazyRetry(() => import('@/pages/Tools'));
const Arena = lazyRetry(() => import('@/pages/Arena'));
const DesignStudio = lazyRetry(() => import('@/pages/DesignStudio'));
const MechanismLab = lazyRetry(() => import('@/pages/MechanismLab'));
const Assessment = lazyRetry(() => import('@/pages/Assessment'));
const BuildHub = lazyRetry(() => import('@/pages/BuildHub'));
const RobotQuiz = lazyRetry(() => import('@/pages/RobotQuiz'));
const PythonCourse = lazyRetry(() => import('@/pages/PythonCourse'));
const About = lazyRetry(() => import('@/pages/About'));
const Landing = lazyRetry(() => import('@/pages/Landing'));
import CreatorToast from '@/components/CreatorToast';
import { titleForPath } from '@/lib/routeTitles';
import { MotionConfig } from 'framer-motion';

// Meaningful loading state for lazy routes: a labelled status plus a
// skeleton shaped like a page, never a blank pale screen.
function PageLoading() {
  return (
    <div role="status" aria-label="Loading page" className="max-w-2xl lg:max-w-4xl mx-auto px-4 py-10 space-y-4">
      <div className="flex items-center gap-3">
        <div aria-hidden="true" className="w-6 h-6 border-[3px] border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin shrink-0"></div>
        <p className="text-sm font-medium text-muted-foreground">Loading…</p>
      </div>
      <div aria-hidden="true" className="space-y-3">
        <div className="h-7 w-2/5 rounded-lg bg-muted animate-pulse" />
        <div className="h-4 w-4/5 rounded bg-muted animate-pulse" />
        <div className="h-28 rounded-2xl bg-muted animate-pulse" />
        <div className="h-28 rounded-2xl bg-muted animate-pulse" />
      </div>
    </div>
  );
}

// Standalone screens (outside Layout) still get the one main landmark the
// skip link points at.
const Standalone = ({ children }) => <main id="main" tabIndex={-1} className="outline-none">{children}</main>;
// One skip link per screen; activating it moves focus into the content.
const SkipLink = () => (
  <a href="#main" className="skip-link" onClick={(e) => {
    const el = document.getElementById('main');
    if (el) { e.preventDefault(); el.focus({ preventScroll: false }); el.scrollIntoView(); }
  }}>Skip to content</a>
);

// First-time visitor at "/": no guest session, class choice, saved progress or
// landing entry yet -> public landing. Mirrors isFirstVisit() in pages/Landing
// (kept inline so the landing chunk stays lazy). Deep links are unaffected.
const isFirstVisit = () => {
  try {
    if (localStorage.getItem('robocraft_landing_seen')) return false;
    if (localStorage.getItem('robocraft_guest_session')) return false;
    return !Object.keys(localStorage).some(k => k.startsWith('robocraft_progress_') || k.startsWith('robocraft_class_'));
  } catch { return false; }
};

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin, isAuthenticated } = useAuth();
  const { badgePopup, setBadgePopup, levelPopup, setLevelPopup, selectedClass } = useApp();
  const { pathname } = useLocation();
  useEffect(() => { document.title = titleForPath(pathname); }, [pathname]);
  const pro = isPro(selectedClass);
  // Pro mode: no full-screen celebrations, just a quiet note.
  useEffect(() => {
    if (!pro) return;
    if (badgePopup) { toast({ title: 'Milestone reached', description: badgePopup.map(b => b.name).join(', ') }); setBadgePopup(null); }
    if (levelPopup) setLevelPopup(null);
  }, [pro, badgePopup, levelPopup]);  
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && !navigator.onLine);

  useEffect(() => {
    const goOnline = () => setOffline(false);
    const goOffline = () => setOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div role="status" aria-label="Loading RoboCraft" className="fixed inset-0 flex flex-col items-center justify-center gap-3">
        <div aria-hidden="true" className="w-8 h-8 border-4 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin"></div>
        <p className="text-sm font-medium text-muted-foreground">Loading RoboCraft…</p>
      </div>
    );
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      navigateToLogin();
      return null;
    }
  }

  if (pathname === '/' && !isAuthenticated && isFirstVisit()) {
    return (
      <>
        <SkipLink />
        <Standalone>
          <Suspense fallback={<PageLoading />}>
            <Landing />
          </Suspense>
        </Standalone>
      </>
    );
  }

  return (
    <div className="relative">
      <SkipLink />
      {offline && (
        <div role="status" className="fixed top-0 inset-x-0 z-[100] bg-amber-500 text-black text-[11px] font-medium text-center py-1" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 4px)' }}>
          You're offline — lessons, quizzes and the lab still work. AI features need internet.
        </div>
      )}
      <CreatorToast />
      <ErrorBoundary resetKey={location.pathname}>
      <Suspense fallback={<PageLoading />}>
      <Routes>
        <Route path="/splash" element={<Standalone><Splash /></Standalone>} />
        <Route path="/robot-quiz" element={<Standalone><RobotQuiz /></Standalone>} />
        <Route path="/creator" element={<Standalone><About /></Standalone>} />
        <Route path="/about" element={<Standalone><About /></Standalone>} />
        <Route path="/login" element={<Standalone><Login /></Standalone>} />
        <Route path="/register" element={<Standalone><Register /></Standalone>} />
        <Route path="/forgot-password" element={<Standalone><ForgotPassword /></Standalone>} />
        <Route path="/reset-password" element={<Standalone><ResetPassword /></Standalone>} />
        <Route path="/class-selection" element={<Standalone><ClassSelection /></Standalone>} />

        <Route element={<ProtectedRoute unauthenticatedElement={<Navigate to="/splash" replace />} />}>
          <Route path="/python-course" element={<PythonCourse />} />
          <Route path="/python-course/project/:projectId" element={<PythonCourse />} />
          <Route path="/python-course/:lessonId" element={<PythonCourse />} />
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/learn" element={<Learn />} />
            <Route path="/lesson/:id" element={<LessonDetail />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/project/:id" element={<ProjectDetail />} />
            <Route path="/quiz/:id" element={<Quiz />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/python" element={<PythonPlayground />} />
            <Route path="/pyproject" element={<PythonProjectMaker />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/weekly-challenge" element={<WeeklyChallenge />} />
            <Route path="/community" element={<Community />} />
            <Route path="/story" element={<StoryMap />} />
            <Route path="/mentor" element={<Mentor />} />
            <Route path="/lab" element={<Lab />} />
            <Route path="/challenges" element={<EngineeringChallenges />} />
            <Route path="/revision" element={<RevisionMode />} />
            <Route path="/exam" element={<ExamPractice />} />
            <Route path="/diagrams" element={<DiagramBank />} />
            <Route path="/problems" element={<Problems />} />
            <Route path="/tools" element={<Tools />} />
            <Route path="/arena" element={<Arena />} />
            <Route path="/design" element={<DesignStudio />} />
            <Route path="/mechanisms" element={<MechanismLab />} />
            <Route path="/assessment" element={<Assessment />} />
            <Route path="/build" element={<BuildHub />} />
          </Route>
        </Route>

        <Route path="*" element={<Standalone><PageNotFound /></Standalone>} />
      </Routes>
      </Suspense>
      </ErrorBoundary>
      {!pro && badgePopup && <BadgePopup badges={badgePopup} onClose={() => setBadgePopup(null)} />}
      {!pro && levelPopup && <LevelUpPopup level={levelPopup} onClose={() => setLevelPopup(null)} />}
      <InstallHint />
    </div>
  );
};


function App() {
  return (
    <AuthProvider>
      <AppProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router basename={import.meta.env.BASE_URL.replace(/\/$/, '') || undefined}>
            <ScrollToTop />
            <MotionConfig reducedMotion="user"><AuthenticatedApp /></MotionConfig>
          </Router>
          <Toaster />
        </QueryClientProvider>
      </AppProvider>
    </AuthProvider>
  )
}

export default App