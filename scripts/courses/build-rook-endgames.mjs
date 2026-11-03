import { writeCourseJson } from './output.mjs';
import { applyFunnyCopy } from './lib/funnyCopy.mjs';
import { buildSequenceLine } from './lib/buildSequenceLine.mjs';
import { verifyScenes } from './lib/verifyLesson.mjs';
import { saveTbCache } from './lib/tablebase.mjs';
import { rookPassiveDefenceScenes } from './lessons/rook-passive-defence.mjs';
import { rookLucenaScenes } from './lessons/rook-lucena.mjs';
import { rookPhilidorScenes } from './lessons/rook-philidor.mjs';
import { rookSeventhRankScenes } from './lessons/rook-seventh-rank.mjs';
import { applyFunnyRookCopy } from './lessons/funny-coaching-rook-endgames.mjs';

// One row per lesson.
const rows = [rookPassiveDefenceScenes, rookLucenaScenes, rookPhilidorScenes, rookSeventhRankScenes];
const scenes = applyFunnyRookCopy(rows.flat());
const lines = scenes.map((scene) => buildSequenceLine(scene));
await verifyScenes(scenes.map((spec, index) => ({ spec, line: lines[index] })).filter(({ spec }) => !spec.skipGate));
saveTbCache();

const course = {
  id: 'rook-endgames',
  trackId: 'piece-and-pawn-endgames',
  title: 'Rook Endgames',
  description: 'The essential winning and drawing setups for rook-and-pawn endings. “All rook endings are drawn” is cope until you know these.',
  learnLineIds: rows.map((row) => row[0].id),
  lines,
};

applyFunnyCopy('rook-endgames', course);
writeCourseJson('content/courses/rook-endgames.json', course);
process.stdout.write(`wrote ${lines.length} Rook Endgames scenes (${course.learnLineIds.length} course rows)\n`);
