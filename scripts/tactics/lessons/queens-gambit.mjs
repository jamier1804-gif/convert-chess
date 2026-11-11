// The queens-gambit lessons, taken from the shared spec in openings-in-action.mjs so build-teach can rebuild this course on its own.
import all from './openings-in-action.mjs';

export default { course: 'queens-gambit', lessons: all.lessons.filter((lesson) => ["queens-gambit-declined"].includes(lesson.id)) };
