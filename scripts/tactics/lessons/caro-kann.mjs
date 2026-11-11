// The caro-kann lessons, taken from the shared spec in openings-in-action.mjs so build-teach can rebuild this course on its own.
import all from './openings-in-action.mjs';

export default { course: 'caro-kann', lessons: all.lessons.filter((lesson) => ["caro-kann"].includes(lesson.id)) };
