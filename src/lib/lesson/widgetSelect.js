// Which interactive simulator (if any) belongs on a lesson.
//
// The lesson TITLE is the topic. Key concepts and theory mention many
// neighbouring words ("Actuators" on "What is a Robot?", "Loop" on a
// programming lesson, "fair" containing "ir ", "Broadcasting" containing
// "adc"), and matching those put a PWM motor lab on intro lessons and a
// PID control-loop lab on every lesson about programming loops. So a
// widget is chosen only when the title itself names that topic, with
// word boundaries, and integration/overview lessons get none.

const RULES = [
  // PID / feedback control only on control topics — never on programming
  // loops, project management, drones, or microcontroller architecture.
  ['pid', /\b(pid|control systems?|closed[- ]loop control|feedback control)\b/i],
  // The motor lab is a PWM slider: only PWM / servo lessons.
  ['pwm', /\b(pwm|servo motors?|servos?)\b/i],
  // Battery runtime lab only on battery lessons.
  ['battery', /\bbatter(y|ies)\b/i],
  // Distance-sensor simulation only when sensors are the lesson topic.
  ['sensor', /\bsensors?\b/i],
  ['boolean', /\b(boolean( operators?| algebra)?|logic gates?|truth tables?)\b/i],
];

// Overview/integration titles mention several subsystems; no single
// simulator is the lesson, so none is shown.
const OVERVIEW = /^(integrating|components of|building blocks|robot anatomy|introduction to robotics|understanding robotics|what is a robot)/i;

export function selectLessonWidget(lesson) {
  const title = String(lesson?.title || '').trim();
  if (!title || OVERVIEW.test(title)) return null;
  for (const [name, re] of RULES) {
    if (re.test(title)) return name;
  }
  return null;
}

/** Classes 6–8 lessons (ids c6_/c7_/c8_) get a key-ideas visual instead. */
export function isJuniorLesson(lesson) {
  return /^c[678]_/.test(String(lesson?.id || ''));
}
