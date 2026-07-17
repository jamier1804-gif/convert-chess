// Phase 0 (diagnosis "weakness profile" revamp) — samples real diagnosed
// moments for INDEPENDENT HUMAN labeling, stratified per candidate
// weakness_type so the reviewer sees boundary/low-confidence cases, not just
// easy wins. Writes one Markdown file per weakness_type plus a sampling
// summary. See scripts/score-taxonomy.ts for the scoring half, run after the
// files below are filled in by hand.
//
// Usage: npx tsx scripts/sample-for-labeling.ts
// Env:   PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { mkdirSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import {
  mapToWeaknessTypeDraft,
  TAXONOMY_DRAFT_VERSION,
  WEAKNESS_TYPES,
  type WeaknessType
} from './weaknessTaxonomyDraft';

const SUPABASE_URL = process.env.PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.');
  process.exit(1);
}
const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

const OUT_DIR = 'chess-coach/eval/taxonomy_review';
// Phase 1's promotion bar (weaknessPromotion.ts will enforce the same
// numbers on live data): >=3 qualifying moments, >=2 distinct games, capped
// at 2 moments per game so one game can't manufacture a weakness alone.
const MIN_MOMENTS = 3;
const MIN_GAMES = 2;
const MAX_PER_GAME = 2;
const SAMPLE_SIZE = 20;

interface MomentRow {
  id: string;
  game_id: string;
  fen_before: string;
  played_move: string;
  best_move: string | null;
  board_event: string | null;
  thinking_error: string | null;
  thinking_error_summary: string | null;
  board_event_summary: string | null;
  diagnosis_confidence: number | null;
  evidence: string[] | null;
  created_at: string;
}

function lichessUrl(fen: string): string {
  // Lichess's analysis-board URL takes the FEN with literal '/' rank
  // separators and spaces swapped for underscores — NOT percent-encoded.
  return `https://lichess.org/analysis/${fen.replace(/ /g, '_')}`;
}

async function main() {
  const { data, error } = await supabase
    .from('diagnosis_moments')
    .select(
      'id, game_id, fen_before, played_move, best_move, board_event, thinking_error, thinking_error_summary, board_event_summary, diagnosis_confidence, evidence, created_at'
    )
    .eq('player', 'user')
    .not('facts_computed_at', 'is', null);
  if (error) {
    console.error('read failed:', error.message);
    process.exit(1);
  }
  const rows = (data ?? []) as MomentRow[];
  console.log(`Loaded ${rows.length} diagnosed moments.`);

  const byType = new Map<WeaknessType, MomentRow[]>();
  let unmapped = 0;
  const unmappedReasons = new Map<string, number>();
  for (const row of rows) {
    const { weaknessType, reason } = mapToWeaknessTypeDraft({
      boardEvent: row.board_event,
      thinkingError: row.thinking_error,
      evidence: row.evidence ?? []
    });
    if (!weaknessType) {
      unmapped++;
      unmappedReasons.set(reason, (unmappedReasons.get(reason) ?? 0) + 1);
      continue;
    }
    const list = byType.get(weaknessType);
    if (list) list.push(row);
    else byType.set(weaknessType, [row]);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  const summaryLines: string[] = [
    `# Phase 0 sampling summary (taxonomy_draft_version=${TAXONOMY_DRAFT_VERSION})`,
    '',
    `Total diagnosed moments: ${rows.length}. Unmapped (no v0-draft rule): ${unmapped}.`,
    '',
    '## Unmapped reasons',
    ...[...unmappedReasons.entries()].map(([r, n]) => `- ${r}: ${n}`),
    '',
    '## Per weakness_type'
  ];

  for (const type of WEAKNESS_TYPES) {
    const all = byType.get(type) ?? [];
    // Per-game cap, same rule Phase 1's promotion logic will use.
    const perGame = new Map<string, number>();
    const capped: MomentRow[] = [];
    for (const r of all.sort((a, b) => a.created_at.localeCompare(b.created_at))) {
      const n = perGame.get(r.game_id) ?? 0;
      if (n >= MAX_PER_GAME) continue;
      perGame.set(r.game_id, n + 1);
      capped.push(r);
    }
    const distinctGames = new Set(all.map((r) => r.game_id)).size;
    const promotable = capped.length >= MIN_MOMENTS && distinctGames >= MIN_GAMES;

    summaryLines.push(
      `- **${type}**: ${all.length} moments (${capped.length} after per-game cap of ${MAX_PER_GAME}), ${distinctGames} games — ${
        promotable ? 'PROMOTABLE, sampled for review' : 'below promotion bar, skipped'
      }`
    );
    if (!promotable) continue;

    // Stratified sample: sort by confidence, take the bottom two-thirds of
    // the sample from the lower/ambiguous end, the rest from the top —
    // reviewer sees boundary cases, not just easy wins.
    const sorted = [...all].sort((a, b) => (a.diagnosis_confidence ?? 0) - (b.diagnosis_confidence ?? 0));
    const n = Math.min(SAMPLE_SIZE, sorted.length);
    const lowCount = Math.min(sorted.length, Math.ceil(n * (2 / 3)));
    const highCount = n - lowCount;
    const low = sorted.slice(0, lowCount);
    const high = sorted.slice(Math.max(0, sorted.length - highCount));
    const sample = [...low, ...high];

    const lines: string[] = [
      `# ${type} — ${sample.length} examples for review (taxonomy_draft_version=${TAXONOMY_DRAFT_VERSION})`,
      '',
      `${all.length} total moments mapped here, ${distinctGames} distinct games. Sample skews toward lower-confidence/boundary cases (${lowCount} of ${sample.length}).`,
      ''
    ];
    for (const row of sample) {
      const mapping = mapToWeaknessTypeDraft({
        boardEvent: row.board_event,
        thinkingError: row.thinking_error,
        evidence: row.evidence ?? []
      });
      lines.push(
        `### Moment ${row.id}`,
        `FEN: \`${row.fen_before}\``,
        `Board: ${lichessUrl(row.fen_before)}`,
        `Played: **${row.played_move}**${row.best_move ? `   Best: **${row.best_move}**` : ''}`,
        `Claimed board_event: \`${row.board_event}\` — "${row.board_event_summary ?? ''}"`,
        `Claimed thinking_error: \`${row.thinking_error}\` (confidence ${row.diagnosis_confidence?.toFixed(2)}) — "${row.thinking_error_summary ?? ''}"`,
        `Evidence: ${(row.evidence ?? []).map((e) => `"${e}"`).join('; ') || '(none)'}`,
        `Mapped weakness_type: \`${mapping.weaknessType}\` (${mapping.reason})`,
        '',
        'Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous',
        '',
        '---',
        ''
      );
    }
    const path = `${OUT_DIR}/${type}.md`;
    writeFileSync(path, lines.join('\n'));
    console.log(`Wrote ${path} (${sample.length} examples).`);
  }

  writeFileSync(`${OUT_DIR}/sampling-summary.md`, summaryLines.join('\n'));
  console.log(`Wrote ${OUT_DIR}/sampling-summary.md`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
