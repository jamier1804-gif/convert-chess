// One-off backfill: populate board_event / thinking_error / severity (see
// supabase/diagnosis_facts.sql and src/lib/server/momentFacts.ts) on every
// existing diagnosis_moments row that predates the Layer A/B taxonomy.
//
// Resumable: only selects rows where facts_computed_at IS NULL, so an
// interrupted run can simply be re-invoked. Restricted to player='user' rows
// — those are the only moments the pattern dashboard / drill queue ever
// surfaces (opponent moments are never drilled), so diagnosing them would
// just burn engine time nobody benefits from.
//
// This is a plain node script (run via tsx), not a SvelteKit module, so it
// can't import $lib/server/momentFacts.ts (its `$env/static/*` imports only
// resolve inside SvelteKit's Vite pipeline). The tiny pure fact-extraction
// logic is duplicated here deliberately — keep it in sync with
// extractMomentFacts() in that file if the coach response shape changes.
//
// Usage: npx tsx scripts/diagnosis-backfill-facts.ts [--limit N] [--concurrency N]
// Env:   PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, COACH_BACKEND_URL (default localhost:8000)

import { createClient } from '@supabase/supabase-js';
import { Chess } from 'chess.js';

const SUPABASE_URL = process.env.PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const COACH_BASE = (process.env.COACH_BACKEND_URL ?? 'http://localhost:8000').replace(/\/$/, '');

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.');
  process.exit(1);
}

const args = process.argv.slice(2);
const flag = (name: string, fallback: number) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? parseInt(args[i + 1], 10) : fallback;
};
const LIMIT = flag('limit', Infinity);
const CONCURRENCY = flag('concurrency', 4);

const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

interface MomentRow {
  id: string;
  fen_before: string;
  played_move: string;
  win_change_pct: number | null;
}

// Mirrors extractMomentFacts() in src/lib/server/momentFacts.ts.
function extractFacts(analysisReport: any, winChangePct: number) {
  const cause = analysisReport?.validated_cause ?? null;
  const thinking = analysisReport?.thinking_error ?? null;
  const components = analysisReport?.severity ?? null;
  const wdlSwing = Math.max(0, Math.min(1, winChangePct / 100));
  const severity = components
    ? wdlSwing *
      (components.tactical_clarity ?? 0.5) *
      (components.trainability ?? 0.5) *
      (components.position_relevance ?? 0.5)
    : null;
  return {
    board_event: cause?.type ?? null,
    board_event_summary: cause?.summary ?? null,
    thinking_error: thinking?.type ?? null,
    thinking_error_summary: thinking?.summary ?? null,
    diagnosis_confidence: thinking?.confidence ?? null,
    severity,
    severity_components: components,
    evidence: thinking?.evidence ?? [],
    verified_refutation: analysisReport?.played_refutation ?? []
  };
}

async function diagnoseOne(row: MomentRow): Promise<'ok' | 'skip' | 'error'> {
  let playedUci: string;
  try {
    const board = new Chess(row.fen_before);
    const move = board.move(row.played_move);
    if (!move) throw new Error('illegal');
    playedUci = move.from + move.to + (move.promotion ?? '');
  } catch {
    console.warn(`[skip] ${row.id}: ${row.played_move} illegal at fen_before`);
    return 'skip';
  }

  const res = await fetch(`${COACH_BASE}/coach/diagnose-move`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fen_before: row.fen_before, played_uci: playedUci, depth: 15, multipv: 3, mover: 'user' })
  });
  if (!res.ok) {
    console.warn(`[error] ${row.id}: coach ${res.status} ${await res.text().catch(() => '')}`);
    return 'error';
  }
  const { analysis_report } = await res.json();
  const facts = extractFacts(analysis_report, row.win_change_pct ?? 0);

  const { error } = await supabase
    .from('diagnosis_moments')
    .update({ ...facts, facts_computed_at: new Date().toISOString() })
    .eq('id', row.id);
  if (error) {
    console.warn(`[error] ${row.id}: persist failed — ${error.message}`);
    return 'error';
  }
  return 'ok';
}

async function main() {
  let processed = 0;
  let ok = 0;
  let skipped = 0;
  let failed = 0;

  for (;;) {
    if (processed >= LIMIT) break;
    const pageSize = Math.min(200, LIMIT - processed);
    const { data, error } = await supabase
      .from('diagnosis_moments')
      .select('id, fen_before, played_move, win_change_pct')
      .eq('player', 'user')
      .is('facts_computed_at', null)
      .limit(pageSize);
    if (error) {
      console.error('read failed:', error.message);
      process.exit(1);
    }
    const rows = (data ?? []) as MomentRow[];
    if (rows.length === 0) break;

    for (let i = 0; i < rows.length; i += CONCURRENCY) {
      const batch = rows.slice(i, i + CONCURRENCY);
      const results = await Promise.all(batch.map(diagnoseOne));
      for (const r of results) {
        if (r === 'ok') ok++;
        else if (r === 'skip') skipped++;
        else failed++;
      }
      processed += batch.length;
      console.log(`[progress] ${processed} processed (ok=${ok} skip=${skipped} error=${failed})`);
    }
  }

  console.log(`Done. processed=${processed} ok=${ok} skipped=${skipped} error=${failed}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
