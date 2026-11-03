import { writeCourseJson } from './output.mjs';
import { applyFunnyCopy } from './lib/funnyCopy.mjs';
import { buildSequenceLine } from './lib/buildSequenceLine.mjs';
import { verifyScenes } from './lib/verifyLesson.mjs';
import { quitTablebase, saveTbCache, setTablebaseBackend } from './lib/tablebase.mjs';
import { bnMateScenes } from './lessons/bn-mate.mjs';
import { vancuraScenes } from './lessons/vancura.mjs';
import { qvrScenes } from './lessons/qvr.mjs';
import { applyFunnyExpertCopy } from './lessons/funny-coaching-expert-endgames.mjs';

// Every position here has at most five pieces, so the local Syzygy tables
// answer the gate (no network, no rate limit).
setTablebaseBackend('local');

// The 2000+ tier's lessons. One row per lesson.
const rows = [bnMateScenes, vancuraScenes, qvrScenes];
const scenes = applyFunnyExpertCopy(rows.flat());
const lines = scenes.map((scene) => buildSequenceLine(scene));
await verifyScenes(scenes.map((spec, index) => ({ spec, line: lines[index] })).filter(({ spec }) => !spec.skipGate));
saveTbCache();
quitTablebase();

const course = {
  id: 'expert-endgames',
  trackId: 'expert-endgames',
  title: 'Expert Endgames',
  description: 'The 2000+ techniques: the bishop and knight mate, rook-endgame defence, and queen against rook. Final boss territory.',
  learnLineIds: rows.map((row) => row[0].id),
  lines,
};

applyFunnyCopy('expert-endgames', course);
writeCourseJson('content/courses/expert-endgames.json', course);
process.stdout.write(`wrote ${lines.length} Expert Endgames scenes (${course.learnLineIds.length} course rows)\n`);
