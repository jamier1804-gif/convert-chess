import { writeCourseJson } from './output.mjs';
import { buildSequenceLine } from './lib/buildSequenceLine.mjs';
import { verifyScenes } from './lib/verifyLesson.mjs';
import { saveTbCache } from './lib/tablebase.mjs';
import { rookPassiveDefenceScenes } from './lessons/rook-passive-defence.mjs';
import { rookLucenaScenes } from './lessons/rook-lucena.mjs';
import { rookPhilidorScenes } from './lessons/rook-philidor.mjs';

// One row per lesson; the other planned Rook Endgames lessons are listed as
// plannedLessons in static/tracks.json until they are built.
const rows = [rookPassiveDefenceScenes, rookLucenaScenes, rookPhilidorScenes];
const scenes = rows.flat();
const lines = scenes.map((scene) => buildSequenceLine(scene));
await verifyScenes(scenes.map((spec, index) => ({ spec, line: lines[index] })).filter(({ spec }) => !spec.skipGate));
saveTbCache();

const course = {
  id: 'rook-endgames',
  trackId: 'piece-and-pawn-endgames',
  title: 'Rook Endgames',
  description: 'The essential winning and drawing setups for rook-and-pawn endings.',
  learnLineIds: rows.map((row) => row[0].id),
  lines,
};

writeCourseJson('static/courses/rook-endgames.json', course);
process.stdout.write(`wrote ${lines.length} Rook Endgames scenes (${course.learnLineIds.length} course rows)\n`);
