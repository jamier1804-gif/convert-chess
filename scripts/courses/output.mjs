/**
 * scripts/courses/output.mjs
 *
 * Stage 8: writes the course JSON (matching the schema Phase 2's UI will
 * consume) and a human-readable markdown review report — every step's
 * FEN, move, coach text (or its absence), and verification status, so a
 * human (and a titled player) can play through the lesson before it ships.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { CHECKPOINTS } from './lib/checkpoints.mjs';

const LICHESS_ANALYSIS = (fen) => `https://lichess.org/analysis/standard/${encodeURIComponent(fen.replace(/\s/g, '_'))}`;

export function buildCourseJson({ facts, coachTextByPly, checkpointAchievedAtPly, startFen, variants }) {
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

  const planCheckpoints = CHECKPOINTS.map((cp, i) => ({
    id: cp.id,
    label: cp.label,
    order: i + 1,
  }));

  const line = {
    id: 'lucena',
    name: 'The Lucena Position',
    techniqueSummary:
      'Rook and pawn vs rook, pawn on the 7th with your king in front of it. ' +
      'Cut the defending king off, walk your king out to a safer file, then ' +
      'build a rook bridge on the 4th rank to shield it from checks while the pawn queens.',
    startFen,
    sideToMove: 'white',
    expectedResult: 'win',
    mainLine,
    planCheckpoints,
    variants: variants.map((v, i) => ({
      id: `lucena-variant-${i + 1}`,
      fen: v.fen,
      sideToMove: 'white',
      expectedResult: 'win',
      transform: v.transform,
    })),
  };

  return {
    id: 'rook-endgames',
    title: 'Rook Endgame Essentials',
    description: 'Lucena, Philidor, and the other rook-endgame techniques every improving player needs.',
    lines: [line],
  };
}

export function writeCourseJson(path, courseJson) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(courseJson, null, 2));
}

export function writeReviewReport(path, { facts, coachTextByPly, verifyResults, checkpointAchievedAtPly, variants, canonicalPosition }) {
  const lines = [];
  lines.push('# Lucena lesson — generation review report');
  lines.push('');
  lines.push(`Generated ${new Date().toISOString()}`);
  lines.push('');
  lines.push('## Canonical position');
  lines.push('');
  lines.push(`FEN: \`${canonicalPosition.fen}\``);
  lines.push(`Tablebase: win, dtz=${canonicalPosition.tb.dtz}`);
  lines.push(`[Open in Lichess analysis](${LICHESS_ANALYSIS(canonicalPosition.fen)})`);
  lines.push('');
  lines.push('## Plan checkpoints reached');
  lines.push('');
  for (const cp of CHECKPOINTS) {
    const ply = checkpointAchievedAtPly[cp.id];
    lines.push(`- **${cp.label}** (\`${cp.id}\`): ${ply ? `ply ${ply}` : '⚠️ NOT REACHED'}`);
  }
  lines.push('');
  lines.push('## Main line');
  lines.push('');
  lines.push('| Ply | Mover | Move | Checkpoint | Coach text | Verified |');
  lines.push('|---|---|---|---|---|---|');
  for (const f of facts) {
    const hasText = coachTextByPly.has(f.ply);
    const vr = verifyResults.get(f.ply);
    const verified = !hasText ? '—' : vr?.ok ? '✅' : `❌ ${vr.issues.join('; ')}`;
    const textCell = hasText ? coachTextByPly.get(f.ply).replace(/\|/g, '\\|').replace(/\n/g, ' ') : '';
    lines.push(
      `| ${f.ply} | ${f.mover} | ${f.san} | ${f.checkpointId ?? ''} | ${textCell} | ${verified} |`,
    );
  }
  lines.push('');
  lines.push('## Flagged issues (steps that ship without coach text)');
  lines.push('');
  const flagged = facts.filter((f) => {
    const vr = verifyResults.get(f.ply);
    return vr && !vr.ok;
  });
  if (!flagged.length) {
    lines.push('None — every generated step passed verification.');
  } else {
    for (const f of flagged) {
      const vr = verifyResults.get(f.ply);
      lines.push(`- **Ply ${f.ply} (${f.san})**: ${vr.issues.join('; ')}`);
    }
  }
  lines.push('');
  lines.push('## Full move list with FENs');
  lines.push('');
  for (const f of facts) {
    lines.push(`**${f.ply}. ${f.mover === 'white' ? '' : '... '}${f.san}**`);
    lines.push(`- Before: \`${f.fenBefore}\` — [analysis](${LICHESS_ANALYSIS(f.fenBefore)})`);
    lines.push(`- After: \`${f.fenAfter}\``);
    if (f.alternatives.length) {
      lines.push(`- Alternatives: ${f.alternatives.map((a) => `${a.san} (${a.verdict})`).join(', ')}`);
    }
    lines.push('');
  }
  lines.push('## Practice variants');
  lines.push('');
  lines.push(`${variants.length} variants generated.`);
  lines.push('');
  lines.push('| # | FEN | Transform | DTZ |');
  lines.push('|---|---|---|---|');
  variants.forEach((v, i) => {
    lines.push(`| ${i + 1} | \`${v.fen}\` | ${v.transform} | ${v.dtz} |`);
  });
  lines.push('');

  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, lines.join('\n'));
}
