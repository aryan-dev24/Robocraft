// Short tips shown on each page for the first two visits only.
// `match` is a path prefix; '/' matches only the home page.
const HINTS = [
  { match: '/', exact: true, key: 'home', title: 'Home', tips: [
    'Your daily goal and streak are shown here. Finish the goal and the trophy card appears.',
    'Use the bottom bar to move between Learn, Build, Shop and Progress. More (three dots) has Projects and Robot Gallery.',
  ] },
  { match: '/learn', key: 'learn', title: 'Learn', tips: [
    'Lessons are grouped by subject. Tap a lesson to read it, then answer its quiz to earn XP.',
  ] },
  { match: '/lesson', key: 'lesson', title: 'Lesson', tips: [
    'Read the lesson, then scroll down to the quiz at the end. Correct answers earn XP.',
  ] },
  { match: '/quiz', key: 'quiz', title: 'Quiz', tips: [
    'Choose an answer and check it. Each correct answer adds XP toward your level.',
  ] },
  { match: '/arena', key: 'arena', title: 'Robot Arena', tips: [
    'Pick a task, write your code, then press Run code to move the 3D robot.',
    'If your robot does not work, press Sample solution to see a working robot. The Run and Sample buttons are below the 3D view, so scroll down.',
  ] },
  { match: '/lab', key: 'lab', title: 'Robot Lab', tips: [
    'The Robot Lab has the tools for planning and building robots. Scroll down to see all of them.',
  ] },
  { match: '/build', key: 'build', title: 'Build', tips: [
    'Choose a project to open its build sheet with parts, wiring and steps.',
  ] },
  { match: '/python', key: 'python', title: 'Python', tips: [
    'Write Python in the editor and press Run to see the output below it.',
  ] },
  { match: '/projects', key: 'projects', title: 'Projects', tips: [
    'Open a project to see its components and steps.',
  ] },
  { match: '/progress', key: 'progress', title: 'Progress', tips: [
    'Your XP and level are shown here. Scroll down to see the skill tree.',
  ] },
  { match: '/leaderboard', key: 'leaderboard', title: 'Leaderboard', tips: [
    'Switch between the weekly and group tabs. In the group tab, tap the hands button to send a high-five to a friend.',
  ] },
  { match: '/community', key: 'gallery', title: 'Robot Gallery', tips: [
    'Share a photo of your robot with a caption. The owner approves each photo before it appears here.',
  ] },
  { match: '/shop', key: 'shop', title: 'Shop', tips: [
    'Coins buy items from the shop.',
  ] },
  { match: '/settings', key: 'settings', title: 'Settings', tips: [
    'Change your class, display style (Pro or Fun), and reminder settings here.',
  ] },
  { match: '/exam', key: 'exam', title: 'Exam Prep', tips: [
    'Pick a paper and answer the questions. Submit to see your marks.',
  ] },
];

export function hintFor(pathname) {
  const p = pathname || '/';
  return HINTS.find(h => (h.exact ? p === h.match : p === h.match || p.startsWith(h.match + '/') || p.startsWith(h.match))) || null;
}
