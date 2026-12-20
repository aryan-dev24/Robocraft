// Per-route document titles, so browser tabs, history and screen readers
// announce which screen the student is on (the SPA otherwise keeps the
// landing-page title everywhere).
export const DEFAULT_TITLE = 'RoboCraft — Robotics, AI & Python for every student';

const EXACT = {
  '/': DEFAULT_TITLE,
  '/splash': 'Welcome',
  '/robot-quiz': 'Robot Quiz',
  '/creator': 'About the creator',
  '/about': 'About the creator',
  '/login': 'Log in',
  '/register': 'Create account',
  '/forgot-password': 'Forgot password',
  '/reset-password': 'Reset password',
  '/class-selection': 'Choose your class',
  '/python-course': 'Python course',
  '/learn': 'Learn',
  '/projects': 'Projects',
  '/search': 'Search',
  '/progress': 'Your progress',
  '/settings': 'Settings',
  '/shop': 'Reward Shop',
  '/python': 'Python playground',
  '/pyproject': 'Python Project Maker',
  '/leaderboard': 'Leaderboard',
  '/weekly-challenge': 'Weekly challenge',
  '/community': 'Robot Gallery',
  '/story': 'Story Map',
  '/mentor': 'AI Mentor',
  '/lab': 'Circuit Lab',
  '/challenges': 'Engineering challenges',
  '/revision': 'Revision',
  '/exam': 'Exam Practice',
  '/diagrams': 'Diagram Bank',
  '/problems': 'Numericals',
  '/tools': 'Tools',
  '/arena': 'Robot Arena',
  '/design': '3D Design Studio',
  '/mechanisms': 'Mechanism Lab',
  '/assessment': 'Practical file',
  '/build': 'Build',
};

const PREFIX = [
  ['/python-course/project/', 'Python project'],
  ['/python-course/', 'Python course'],
  ['/lesson/', 'Lesson'],
  ['/quiz/', 'Quiz'],
  ['/project/', 'Project'],
];

export function titleForPath(pathname) {
  const path = String(pathname || '/').replace(/\/+$/, '') || '/';
  const name = EXACT[path] || PREFIX.find(([p]) => path.startsWith(p))?.[1];
  if (!name) return `Page not found · RoboCraft`;
  return name === DEFAULT_TITLE ? DEFAULT_TITLE : `${name} · RoboCraft`;
}
