#!/usr/bin/env node

// Advanced Pawn Endgames course builder. Each course row is one chained
// lesson: its scenes share a sequenceId and are played in order on the
// Learn page. Only the first scene is listed in learnLineIds. Every scene
// passes the tablebase gate (lib/verifyLesson.mjs) before the JSON is
// written: ordinary scenes end to end (verifyScenes), skipGate scenes
// (8+ piece starts) on just their <=7-piece tail (verifySceneTails), with
// requireExpectedResults checking that every skipGate scene still declares
// a result.

import { writeCourseJson } from './output.mjs';
import { applyFunnyCopy } from './lib/funnyCopy.mjs';
import { buildSequenceLine } from './lib/buildSequenceLine.mjs';
import { verifyScenes, verifySceneTails, requireExpectedResults } from './lib/verifyLesson.mjs';
import { saveTbCache } from './lib/tablebase.mjs';
import { pawnEndgameDrawsScenes } from './lessons/pawn-endgame-draws.mjs';
import { outflankingScenes } from './lessons/outflanking.mjs';
import { triangulationScenes } from './lessons/triangulation.mjs';
import { shoulderingScenes } from './lessons/shouldering.mjs';
import { connectedPassedPawnScenes } from './lessons/connected-passed-pawns.mjs';
import { outsidePassedPawnScenes } from './lessons/outside-passed-pawns.mjs';
import { rookPawnDrawScenes } from './lessons/rook-pawn-draws.mjs';
import { correspondingSquaresScenes } from './lessons/corresponding-squares.mjs';
import { retiScenes } from './lessons/reti-manoeuvre.mjs';
import { kingOnSixthRankScenes } from './lessons/king-on-sixth-rank.mjs';
import { applyFunnyAdvancedPawnCopy } from './lessons/funny-coaching-advanced-pawn-endgames.mjs';

const rows = [pawnEndgameDrawsScenes, outflankingScenes, triangulationScenes, kingOnSixthRankScenes, correspondingSquaresScenes, shoulderingScenes, connectedPassedPawnScenes, outsidePassedPawnScenes, rookPawnDrawScenes, retiScenes];
const scenes = applyFunnyAdvancedPawnCopy(rows.flat());
const lines = scenes.map((scene) => buildSequenceLine(scene));
const pairs = scenes.map((spec, index) => ({ spec, line: lines[index] }));
await verifyScenes(pairs.filter(({ spec }) => !spec.skipGate));
const skipGatePairs = pairs.filter(({ spec }) => spec.skipGate);
requireExpectedResults(skipGatePairs);
await verifySceneTails(skipGatePairs);
saveTbCache();

const course = {
  id: 'advanced-pawn-endgames',
  trackId: 'advanced-pawn-endgames',
  title: 'Advanced Pawn Endgames',
  description: 'The drawing tricks, tempo moves, breakthroughs and weird king routes that decide harder pawn endings. This is where pawn endgames stop being easy and start being evil.',
  learnLineIds: rows.map((row) => row[0].id),
  lines,
};

applyFunnyCopy('advanced-pawn-endgames', course);
writeCourseJson('content/courses/advanced-pawn-endgames.json', course);
process.stdout.write(`wrote ${lines.length} Advanced Pawn Endgames scenes (${course.learnLineIds.length} course rows)\n`);
