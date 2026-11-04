import { writeCourseJson } from './output.mjs';
import { applyFunnyCopy } from './lib/funnyCopy.mjs';
import { buildSequenceLine } from './lib/buildSequenceLine.mjs';
import { verifyScenes } from './lib/verifyLesson.mjs';
import { saveTbCache } from './lib/tablebase.mjs';
import { queenPawnScenes } from './lessons/queen-pawn.mjs';
import { queenRookPawnScenes } from './lessons/queen-rook-pawn.mjs';
import { queenBishopPawnScenes } from './lessons/queen-bishop-pawn.mjs';
import { applyFunnyQueenPawnCopy } from './lessons/funny-coaching-queen-pawn.mjs';

// One row per lesson.
const rows = [queenPawnScenes, queenRookPawnScenes, queenBishopPawnScenes];
const scenes = applyFunnyQueenPawnCopy(rows.flat());
const lines = scenes.map((scene) => buildSequenceLine(scene));
await verifyScenes(scenes.map((spec, index) => ({ spec, line: lines[index] })).filter(({ spec }) => !spec.skipGate));
saveTbCache();

const course = {
  id: 'queen-vs-pawn-endgames',
  trackId: 'piece-and-pawn-endgames',
  title: 'Queen Against Pawns',
  description: 'Stop an advanced pawn with your queen and spot the rook-pawn and bishop-pawn exceptions. Up a queen and still drawing is crazy work.',
  learnLineIds: rows.map((row) => row[0].id),
  lines,
};

applyFunnyCopy('queen-vs-pawn-endgames', course);
writeCourseJson('content/courses/queen-vs-pawn-endgames.json', course);
process.stdout.write(`wrote ${lines.length} Queen Against Pawns scenes (${course.learnLineIds.length} course rows)\n`);
