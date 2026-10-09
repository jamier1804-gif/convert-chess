import { writeCourseJson } from './output.mjs';
import { buildSequenceLine } from './lib/buildSequenceLine.mjs';
import { verifyScenes } from './lib/verifyLesson.mjs';
import { saveTbCache } from './lib/tablebase.mjs';
import { queenPawnScenes } from './lessons/queen-pawn.mjs';
import { queenBishopPawnScenes } from './lessons/queen-bishop-pawn.mjs';

// One row per lesson; the other planned Queen vs Pawn Endgames lessons are
// listed as plannedLessons in static/tracks.json until they are built.
const rows = [queenPawnScenes, queenBishopPawnScenes];
const scenes = rows.flat();
const lines = scenes.map((scene) => buildSequenceLine(scene));
await verifyScenes(scenes.map((spec, index) => ({ spec, line: lines[index] })).filter(({ spec }) => !spec.skipGate));
saveTbCache();

const course = {
  id: 'queen-vs-pawn-endgames',
  trackId: 'piece-and-pawn-endgames',
  title: 'Queen vs Pawn Endgames',
  description: 'Stop an advanced pawn with the queen and recognise the dangerous rook-pawn and bishop-pawn exceptions.',
  learnLineIds: rows.map((row) => row[0].id),
  lines,
};

writeCourseJson('static/courses/queen-vs-pawn-endgames.json', course);
process.stdout.write(`wrote ${lines.length} Queen vs Pawn Endgames scenes (${course.learnLineIds.length} course rows)\n`);
