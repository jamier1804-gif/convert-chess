#!/usr/bin/env node
/**
 * scripts/courses/dump-key-moments.mjs
 *
 * Dumps the "key moments" (opening move, checkpoint-achieving moves,
 * final move) for every line in a course JSON, from data already in
 * content/courses/<id>.json — no need to regenerate facts/alternatives.
 * Coach text will be written by hand (Claude, in-conversation) instead
 * of via the Anthropic API, which is out of credits — this just gives
 * a compact manifest to write against and a matching merge target.
 *
 * Usage: node scripts/courses/dump-key-moments.mjs <courseId>
 */

const courseId = process.argv[2];
if (!courseId) { console.error('usage: node dump-key-moments.mjs <courseId>'); process.exit(1); }

const course = JSON.parse(await import('node:fs').then((fs) => fs.readFileSync(`content/courses/${courseId}.json`, 'utf-8')));

const CHECKPOINT_LABEL = {
  'king-to-queening-square': 'King to the queening square',
  'cut-off-king': 'Cut off the king',
  'king-out': 'King out',
  'build-bridge': 'Build the bridge',
};

for (const line of course.lines) {
  const steps = line.mainLine;
  const seenCheckpoints = new Set();
  const keyMoments = [];
  for (const s of steps) {
    const isFirst = s.ply === 1;
    const isLast = s === steps[steps.length - 1];
    const isNewCheckpoint = s.checkpointId && !seenCheckpoints.has(s.checkpointId);
    if (isNewCheckpoint) seenCheckpoints.add(s.checkpointId);
    if (isFirst || isLast || isNewCheckpoint) {
      keyMoments.push({
        ply: s.ply,
        mover: s.mover,
        san: s.moveSan,
        checkpointLabel: s.checkpointId ? CHECKPOINT_LABEL[s.checkpointId] ?? s.checkpointId : null,
        fenBefore: s.fenBefore,
        fenAfter: s.fenAfter,
        isOpening: isFirst,
        isFinal: isLast,
      });
    }
  }
  console.log(`\n=== ${course.id} / ${line.id} — "${line.name}" (${line.expectedResult}) ===`);
  console.log(`techniqueSummary: ${line.techniqueSummary}`);
  console.log(`planCheckpoints: ${line.planCheckpoints.map((c) => c.label).join(' -> ') || '(none)'}`);
  for (const km of keyMoments) {
    console.log(JSON.stringify(km));
  }
}
