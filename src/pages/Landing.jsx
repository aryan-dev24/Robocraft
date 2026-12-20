import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import { classCounts, totalLessons, totalTopics, pythonLessonCount } from '@/lib/counts';
import { Bot, BookOpen, CircuitBoard, Code2, GraduationCap, ShieldCheck, Sparkles, UserRound, LogIn } from 'lucide-react';

export const LANDING_SEEN_KEY = 'robocraft_landing_seen';

export function markLandingSeen(choice) {
  try { localStorage.setItem(LANDING_SEEN_KEY, choice || 'entered'); } catch { /* storage blocked */ }
}

// A first-time visitor: no guest session, no class choice, no saved progress
// and they have never entered from this landing page. Anyone else goes
// straight into the app. Deep links never pass through here (only "/").
export function isFirstVisit() {
  try {
    if (localStorage.getItem(LANDING_SEEN_KEY)) return false;
    if (localStorage.getItem('robocraft_guest_session')) return false;
    return !Object.keys(localStorage).some(k => k.startsWith('robocraft_progress_') || k.startsWith('robocraft_class_'));
  } catch {
    return false; // storage blocked: do not trap the visitor on the landing page
  }
}

const CLASS_LABEL = {
  class_6: 'Class 6', class_7: 'Class 7', class_8: 'Class 8',
  class_9: 'Class 9 · ICSE', class_10: 'Class 10 · ICSE', class_11: 'Class 11 · ISC',
};

const FEATURES = [
  [BookOpen, 'Chapter lessons', 'Robotics, AI, Python and Computing in simple language, with quizzes and board-style practice.'],
  [CircuitBoard, 'Circuit Lab & 3D labs', 'Wire circuits, design robots in 3D and test them in Robot Arena — no kit needed.'],
  [Code2, 'Learn Python', `${pythonLessonCount} Python lessons from beginner to advanced, with a playground to run your code.`],
  [GraduationCap, 'Exam help', 'Practice papers, a practical-file maker, revision cards and an exam-season study plan.'],
];

export default function Landing() {
  const navigate = useNavigate();
  const { continueAsGuest } = useAuth();
  const base = import.meta.env.BASE_URL;

  const startAsGuest = () => {
    markLandingSeen('guest');
    continueAsGuest();
    navigate('/class-selection');
  };
  const signIn = () => {
    markLandingSeen('sign-in');
    navigate('/login');
  };

  return (
    <div className="min-h-screen animated-bg grid-pattern px-4 py-10">
      <div className="max-w-3xl mx-auto">
        <header className="text-center animate-slide-up">
          <img src={`${base}logo.svg`} alt="RoboCraft logo" className="w-20 h-20 mx-auto drop-shadow-xl" />
          <h1 className="text-4xl font-black tracking-tight gradient-text mt-3">RoboCraft</h1>
          <p className="text-base text-foreground/90 mt-2 max-w-xl mx-auto">
            Learn Robotics, AI, Python and Computing for <b>Classes 6–11</b> — lessons, labs,
            quizzes and exam practice in one free app.
          </p>
          <p className="text-sm text-muted-foreground mt-2 max-w-xl mx-auto">
            Classes 9–10 follow the ICSE Robotics &amp; AI course and Class 11 the ISC course.
            RoboCraft is free with no ads of our own (lesson videos play through YouTube, which may show its own ads).
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center mt-6">
            <button onClick={startAsGuest}
              className="px-6 py-3.5 rounded-2xl font-bold text-white bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 flex items-center justify-center gap-2">
              <UserRound className="w-5 h-5" /> Start as guest — no sign-up
            </button>
            <button onClick={signIn}
              className="px-6 py-3.5 rounded-2xl font-bold glass-strong text-foreground hover:text-cyan-500 flex items-center justify-center gap-2">
              <LogIn className="w-5 h-5" /> Sign in
            </button>
          </div>
          <p className="text-xs text-muted-foreground mt-3 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" /> As a guest, your progress stays on this device.
          </p>
        </header>

        <section aria-label="What is inside" className="grid sm:grid-cols-2 gap-3 mt-10">
          {FEATURES.map(([Icon, title, text]) => (
            <div key={title} className="glass-strong rounded-2xl p-4">
              <Icon className="w-6 h-6 text-cyan-500 mb-2" />
              <h2 className="font-bold text-sm">{title}</h2>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{text}</p>
            </div>
          ))}
        </section>

        <section aria-label="Lessons by class" className="mt-8">
          <h2 className="font-bold flex items-center gap-2 mb-3">
            <Sparkles className="w-4 h-4 text-cyan-500" /> {totalLessons} lessons across {totalTopics} topics
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {classCounts.map(c => (
              <button key={c.id} onClick={startAsGuest} className="glass rounded-2xl p-3 text-left hover:neon-glow transition-all">
                <p className="text-sm font-bold">{CLASS_LABEL[c.id] || c.id}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{c.lessons} lessons · {c.topics} topics</p>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground mt-2">
            Class 11 is a shorter, ISC-oriented set focused on mechanical systems, microcontrollers and control.
          </p>
        </section>

        <footer className="mt-10 text-center space-y-2">
          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1.5">
            <Bot className="w-3.5 h-3.5" /> Made by Aryan · <Link to="/creator" className="text-cyan-600 dark:text-cyan-300 font-semibold hover:underline">About the founder</Link>
          </p>
          <nav aria-label="Legal" className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-semibold">
            <a href={`${base}privacy.html`} className="text-cyan-600 dark:text-cyan-300 hover:underline">Privacy policy</a>
            <a href={`${base}terms.html`} className="text-cyan-600 dark:text-cyan-300 hover:underline">Terms of use</a>
            <a href={`${base}contact.html`} className="text-cyan-600 dark:text-cyan-300 hover:underline">Contact</a>
          </nav>
          <p className="text-[11px] text-muted-foreground">© {new Date().getFullYear()} RoboCraft · Licensed by Aryan</p>
        </footer>
      </div>
    </div>
  );
}
