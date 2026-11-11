// The italian-game lessons, taken from the shared spec in openings-in-action.mjs so build-teach can rebuild this course on its own.
import all from './openings-in-action.mjs';

export default { course: 'italian-game', lessons: all.lessons.filter((lesson) => ["italian"].includes(lesson.id)) };
