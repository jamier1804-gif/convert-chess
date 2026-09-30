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
import { sideToMoveFromFen } from './lib/positionLegality.mjs';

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
    ...(f.mover === 'white' ? {
      acceptedMoves: [
        f.uci,
        ...f.alternatives
          .filter((move) => expectedResult === 'draw' ? move.category === 'draw' : move.category === 'loss' || move.checkmate)
          .filter((move) => move.uci !== f.uci)
          .map((move) => move.uci),
      ],
    } : {}),
    ...(coachTextByPly.has(f.ply) ? { coachText: coachTextByPly.get(f.ply) } : {}),
    ...(f.checkpointId ? { checkpointId: f.checkpointId } : {}),
  }));

  const planCheckpoints = useCheckpoints ? CHECKPOINTS.map((cp, i) => ({ id: cp.id, label: cp.label, order: i + 1 })) : [];

  return {
    id, name, techniqueSummary, distinctnessNote,
    startFen, sideToMove: sideToMoveFromFen(startFen), expectedResult,
    mainLine, planCheckpoints,
    variants: variants.map((v, i) => ({
      id: `${id}-variant-${i + 1}`,
      fen: v.fen,
      sideToMove: sideToMoveFromFen(v.fen),
      expectedResult,
      transform: v.transform,
    })),
  };
}

const EPITHETS = [
  'Straight', 'Cross-Counter', 'Heavy', 'Quiet', 'Patient', 'Distant', 'Narrow', 'Wide',
  'Hidden', 'Bold', 'Steady', 'Sharp', 'Long', 'Short', 'Central', 'Flanking', 'Timely',
  'Forcing', 'Deep', 'Clean', 'Tactical', 'Positional', 'Edge', 'Corner', 'Last-Tempo',
  'Second-Wave', 'No-Rush', 'Full-Board', 'Final', 'Clinical',
];

const COURSE_MOTIFS = {
  'bishop-knight-mate': ['Mating Net', 'Mating Net'],
  'bishop-vs-knight': ['Minor-Piece Test', 'Minor-Piece Stand'],
  'bishop-vs-pawns': ['Pawn Break', 'Diagonal Blockade'],
  breakthrough: ['Pawn Sacrifice', 'Pawn Sacrifice'],
  'cutting-off-the-king': ['Rook Barrier', 'Rook Barrier'],
  'knight-vs-pawns': ['Knight Hunt', 'Knight Blockade'],
  'minor-piece-pawn-vs-minor': ['Blockade Break', 'Blockade'],
  'opposite-bishops': ['Fortress Break', 'Fortress'],
  'opposition-key-squares': ['Breakthrough', 'Key-Square Hold'],
  outflanking: ['King Manoeuvre', 'King Manoeuvre'],
  'philidor-position': ['Philidor Stand', 'Philidor Stand'],
  'queen-pawn-vs-queen': ['Queen Conversion', 'Queen Save'],
  'queen-vs-pawn-7th': ['Promotion Stopper', 'Pawn Fortress'],
  'rook-behind-the-passed-pawn': ['Rook Escort', 'Rook Escort'],
  'rook-pawn-exception': ['Rook-Pawn Break', 'Corner Hold'],
  'rook-vs-bishop': ['Corner Break', 'Corner Defence'],
  'rook-vs-knight': ['Knight Cutoff', 'Knight Shelter'],
  'short-side-defense': ['Short-Side Check', 'Short-Side Check'],
  'square-of-the-pawn': ['Pawn Sprint', 'King Chase'],
  'stalemate-perpetual': ['Saving Trick', 'Saving Trick'],
  'trade-or-dont-trade': ['Winning Trade', 'Rook Restraint'],
  triangulation: ['Tempo Switch', 'Tempo Switch'],
  'vancura-position': ['Side-Check Defence', 'Side-Check Defence'],
  'wrong-bishop': ['Corner Conversion', 'Wrong-Bishop Fortress'],
};

const KEEP_SCENARIO_NAME = new Set([
  'basic-checkmates',
  'lucena-position',
  'queen-vs-rook',
]);

/** Turns generator-facing position labels into player-facing level names. */
export function levelNameFor(courseId, line, index) {
  const level = `Level ${index + 1}`;
  if (KEEP_SCENARIO_NAME.has(courseId)) return `${level} — ${line.name.replace(/^Level \d+ — /, '')}`;
  const motif = COURSE_MOTIFS[courseId]?.[line.expectedResult === 'draw' ? 1 : 0] ?? 'Endgame Test';
  return `${level} — The ${EPITHETS[index % EPITHETS.length]} ${motif}`;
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
