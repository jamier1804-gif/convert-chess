// The more-openings lessons, taken from the shared spec in openings-in-action.mjs so build-teach can rebuild this course on its own.
import all from './openings-in-action.mjs';

export default { course: 'more-openings', lessons: all.lessons.filter((lesson) => ["scotch", "scandinavian"].includes(lesson.id)) };
