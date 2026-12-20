// Single source of truth for every number RoboCraft shows about its own
// content. Landing, About, Home and Settings all read from here, and here
// reads straight from the curriculum arrays — so a count can never drift
// from the lessons that actually exist (no hard-coded "105+" style claims).
import { curricula, getAllLessons, getSubjects, getProjects } from '@/lib/curriculum';
import { LESSONS as PYTHON_LESSONS, PROJECTS as PYTHON_PROJECTS } from '@/lib/pycourse/course';

export const CLASS_IDS = Object.keys(curricula);

export const lessonsForClass = (classId) => getAllLessons(classId).length;
export const topicsForClass = (classId) => getSubjects(classId).length;
export const projectsForClass = (classId) => getProjects(classId).length;

export const classCounts = CLASS_IDS.map((id) => ({
  id,
  lessons: lessonsForClass(id),
  topics: topicsForClass(id),
  projects: projectsForClass(id),
}));

export const totalLessons = classCounts.reduce((s, c) => s + c.lessons, 0);
export const totalTopics = classCounts.reduce((s, c) => s + c.topics, 0);
export const totalProjects = classCounts.reduce((s, c) => s + c.projects, 0);
export const classCount = CLASS_IDS.length;

export const pythonLessonCount = PYTHON_LESSONS.length;
export const pythonProjectCount = PYTHON_PROJECTS.length;
