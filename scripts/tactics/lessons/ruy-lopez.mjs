// The ruy-lopez lessons, taken from the shared spec in openings-in-action.mjs so build-teach can rebuild this course on its own.
import all from './openings-in-action.mjs';

export default { course: 'ruy-lopez', lessons: all.lessons.filter((lesson) => ["ruy-lopez"].includes(lesson.id)) };
