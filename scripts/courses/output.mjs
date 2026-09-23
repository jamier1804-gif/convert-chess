/**
 * scripts/courses/output.mjs
 *
 * Stage 8: builds one Line's JSON object and a condensed per-course
 * markdown review report (start position, checkpoint timing, coach-text
 * verification status per line, flagged issues, variant counts — NOT a
 * full move-by-move FEN dump per line; with many lines per course that
 * would stop being a "one-page" review).
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { CHECKPOINTS } from './lib/checkpoints.mjs';
import { uniqueLevelNamesFor } from './copy.mjs';

const LICHESS_ANALYSIS = (fen) => `https://lichess.org/analysis/standard/${encodeURIComponent(fen.replace(/\s/g, '_'))}`;

/** Builds one Line object (matches src/lib/courses/types.ts's Line). */
export function buildLineJson({ id, name, techniqueSummary, distinctnessNote, startFen, expectedResult, facts, coachTextByPly, variants, useCheckpoints = true }) {
  const mainLine = facts.map((f) => ({
    ply: f.ply,
    mover: f.mover,
    moveSan: f.san,
    moveUci: f.uci,
    fenBefore: f.fenBefore,
    fenAfter: f.fenAfter,
    ...(coachTextByPly.has(f.ply) ? { coachText: coachTextByPly.get(f.ply) } : {}),
    ...(f.checkpointId ? { checkpointId: f.checkpointId } : {}),
  }));

  const planCheckpoints = useCheckpoints ? CHECKPOINTS.map((cp, i) => ({ id: cp.id, label: cp.label, order: i + 1 })) : [];

  return {
    id, name, techniqueSummary, distinctnessNote,
    startFen, sideToMove: 'white', expectedResult,
    mainLine, planCheckpoints,
    variants: variants.map((v, i) => ({
      id: `${id}-variant-${i + 1}`,
      fen: v.fen,
      sideToMove: 'white',
      expectedResult,
      transform: v.transform,
    })),
  };
}

const LEVEL_THEMES = {
  'bishop-knight-mate': () => 'Build the Mating Net',
  'bishop-vs-knight': () => 'Test the Minor Piece',
  'bishop-vs-pawns': (line) => line.expectedResult === 'draw' ? 'Stop the Passed Pawn' : 'Break Through with the Pawn',
  breakthrough: () => 'Create the Passed Pawn',
  'cutting-off-the-king': () => 'Shut Out the King',
  'knight-vs-pawns': (line) => line.name.includes('queens despite') ? 'Race to Promotion' : 'Catch the Passed Pawn',
  'minor-piece-pawn-vs-minor': (line) => line.expectedResult === 'draw' ? 'Hold the Blockade' : 'Break the Blockade',
  'opposite-bishops': (line) => line.expectedResult === 'draw' ? 'Build the Fortress' : 'Break the Fortress',
  'opposition-key-squares': (line) => line.expectedResult === 'draw' ? 'Hold the Key Squares' : 'Win the Opposition',
  outflanking: () => 'Take the Long Way Around',
  'philidor-position': () => 'Hold the Philidor Draw',
  'queen-pawn-vs-queen': (line) => line.expectedResult === 'draw' ? 'Save the Queen Ending' : 'Convert the Extra Pawn',
  'queen-vs-pawn-7th': (line) => line.expectedResult === 'draw' ? 'Build the Pawn Fortress' : 'Stop the Pawn',
  'rook-behind-the-passed-pawn': () => 'Drive the Passed Pawn Home',
  'rook-pawn-exception': (line) => line.expectedResult === 'draw' ? 'Reach the Safe Corner' : 'Force the Pawn Through',
  'rook-vs-bishop': (line) => line.expectedResult === 'draw' ? 'Find the Safe Corner' : 'Exploit the Wrong Corner',
  'rook-vs-knight': (line) => line.expectedResult === 'draw' ? 'Keep the Knight Close' : 'Cut Off the Knight',
  'short-side-defense': () => 'Check from the Short Side',
  'square-of-the-pawn': (line) => line.expectedResult === 'draw' ? 'Catch the Pawn' : 'Win the Pawn Race',
  'stalemate-perpetual': () => 'Find the Saving Resource',
  'trade-or-dont-trade': (line) => line.name.includes('throws it away') ? 'Keep the Rooks On' : 'Trade into the Win',
  triangulation: () => 'Lose a Tempo to Win',
  'vancura-position': () => 'Attack from the Side',
  'wrong-bishop': (line) => line.expectedResult === 'draw' ? 'Hold the Wrong-Bishop Draw' : 'Control the Queening Square',
};

const KEEP_SCENARIO_NAME = new Set([
  'lucena-position',
  'queen-vs-rook',
]);

/** Turns generator-facing position labels into player-facing level names. */
export function levelNameFor(courseId, line, index) {
  const level = `Level ${index + 1}`;
  if (KEEP_SCENARIO_NAME.has(courseId)) return `${level} — ${line.name.replace(/^Level \d+ — /, '')}`;
  const theme = LEVEL_THEMES[courseId]?.(line) ?? 'Master the Position';
  return `${level} — ${theme}`;
}

export function buildCourseJson({ id, trackId, title, description, lines }) {
  const names = uniqueLevelNamesFor(id, lines, levelNameFor);
  return {
    id,
    trackId,
    title,
    description,
    lines: lines.map((line, index) => ({ ...line, name: names[index] })),
  };
}

export function writeCourseJson(path, courseJson) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(courseJson, null, 2));
}

/**
 * `lineReports` is an array of { id, name, startFen, expectedResult, tb,
 * checkpointAchievedAtPly, facts, coachTextByPly, verifyResults, variants,
 * droppedReason? }. A line with `droppedReason` set didn't make it into
 * the shipped course JSON — it's still listed here so the drop is visible.
 */
export function writeCourseReviewReport(path, { title, lineReports }) {
  const lines = [];
  lines.push(`# ${title} — generation review`);
  lines.push('');
  lines.push(`Generated ${new Date().toISOString()}`);
  lines.push('');

  const shipped = lineReports.filter((l) => !l.droppedReason);
  const dropped = lineReports.filter((l) => l.droppedReason);

  lines.push(`${shipped.length} lines shipped, ${dropped.length} dropped.`);
  lines.push('');

  if (dropped.length) {
    lines.push('## Dropped');
    lines.push('');
    for (const l of dropped) lines.push(`- **${l.name}** — ${l.droppedReason}`);
    lines.push('');
  }

  lines.push('## Lines');
  lines.push('');
  for (const l of shipped) {
    lines.push(`### ${l.name}`);
    lines.push('');
    lines.push(`- Result: **${l.expectedResult}**${l.tb?.dtz != null ? ` (dtz ${l.tb.dtz})` : ''}`);
    lines.push(`- Start: \`${l.startFen}\` — [analysis](${LICHESS_ANALYSIS(l.startFen)})`);
    if (l.distinctnessNote) lines.push(`- Why it's distinct: ${l.distinctnessNote}`);
    const cpOrder = CHECKPOINTS
      .filter((cp) => l.checkpointAchievedAtPly[cp.id] != null)
      .map((cp) => `${cp.label} (ply ${l.checkpointAchievedAtPly[cp.id]})`);
    if (cpOrder.length) lines.push(`- Checkpoints: ${cpOrder.join(' → ')}`);
    lines.push(`- Main line: ${l.facts.length} plies, ${l.variants.length} practice variants`);

    const withText = l.facts.filter((f) => l.coachTextByPly.has(f.ply));
    const failed = l.facts.filter((f) => {
      const vr = l.verifyResults.get(f.ply);
      return vr && !vr.ok;
    });
    lines.push(`- Coach text: ${withText.length} steps have it${failed.length ? `, ${failed.length} failed verification and shipped without text` : ''}`);
    if (failed.length) {
      for (const f of failed) {
        const vr = l.verifyResults.get(f.ply);
        lines.push(`  - ply ${f.ply} (${f.san}): ${vr.issues.join('; ')}`);
      }
    }
    lines.push('');
  }

  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, lines.join('\n'));
}
