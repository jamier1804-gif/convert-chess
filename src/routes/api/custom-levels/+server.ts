// Temporary backing store for the "paste your own PGN"
// level builder (src/routes/courses/[courseId]/add-level/+page.svelte).
// Reads, writes and deletes are restricted to the configured admin allowlist.
// Public lesson delivery comes only from the entitlement-checked lesson API. See
// supabase/20261004_custom_levels.sql for the removal plan once you're done
// adding levels this way.
//
// GET    /api/custom-levels?courseId=X             → { levels: Line[] }
// POST   /api/custom-levels { courseId, lineId, name, techniqueSummary,
//                              startFen, sideToMove, mainLine, completionText,
//                              sequenceId?, sequenceIndex?, sequenceCount? }
//        → { ok: true }
// sequenceId/sequenceIndex/sequenceCount (see supabase/
// 20261005_custom_levels_sequence.sql) chain several examples saved under
// one level into one compact Learn entry — set by the builder only when
// it saves more than one example at once.
// DELETE /api/custom-levels?courseId=X&lineId=Y     → { ok: true }
//
// The client builds `mainLine` itself (via chess.js walking the pasted PGN)
// and sends the finished MainLineStep[] array — this route just validates
// shape/size and stores it. Last-write-wins on (course_id, line_id).

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireAdmin } from '$lib/server/admin';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const ID_RE = /^[a-z0-9-]{1,100}$/;
const FEN_RE = /^[^\n]{1,120}$/;
const MAX_TEXT = 8_000;
const MAX_NAME = 200;
const MAX_PLIES = 400;

interface IncomingStep {
  ply: number;
  mover: 'white' | 'black';
  moveSan: string;
  moveUci: string;
  fenBefore: string;
  fenAfter: string;
  coachText?: string;
  coachPrompt?: string;
}

function validStep(s: unknown): s is IncomingStep {
  if (!s || typeof s !== 'object') return false;
  const step = s as Record<string, unknown>;
  if (typeof step.ply !== 'number' || !Number.isInteger(step.ply) || step.ply < 1) return false;
  if (step.mover !== 'white' && step.mover !== 'black') return false;
  if (typeof step.moveSan !== 'string' || step.moveSan.length > 20) return false;
  if (typeof step.moveUci !== 'string' || step.moveUci.length > 10) return false;
  if (typeof step.fenBefore !== 'string' || !FEN_RE.test(step.fenBefore)) return false;
  if (typeof step.fenAfter !== 'string' || !FEN_RE.test(step.fenAfter)) return false;
  if (step.coachText !== undefined && (typeof step.coachText !== 'string' || step.coachText.length > MAX_TEXT)) return false;
  if (step.coachPrompt !== undefined && (typeof step.coachPrompt !== 'string' || step.coachPrompt.length > MAX_TEXT)) return false;
  return true;
}

export const GET: RequestHandler = async ({ request, url }) => {
  await requireAdmin(request);
  const courseId = url.searchParams.get('courseId') ?? '';
  if (!ID_RE.test(courseId)) throw error(400, 'courseId required');

  const { data, error: readErr } = await supabase
    .from('custom_levels')
    .select('line_id, name, technique_summary, start_fen, side_to_move, main_line, completion_text, sequence_id, sequence_index, sequence_count')
    .eq('course_id', courseId)
    .order('created_at', { ascending: true });
  if (readErr) throw error(500, `custom levels read: ${readErr.message}`);

  return json({
    levels: (data ?? []).map((row) => ({
      id: row.line_id,
      name: row.name,
      techniqueSummary: row.technique_summary,
      distinctnessNote: '',
      startFen: row.start_fen,
      sideToMove: row.side_to_move,
      expectedResult: 'win',
      completionText: row.completion_text,
      planCheckpoints: [],
      mainLine: row.main_line,
      variants: [],
      sequenceId: row.sequence_id ?? undefined,
      sequenceIndex: row.sequence_index ?? undefined,
      sequenceCount: row.sequence_count ?? undefined,
    })),
  });
};

export const POST: RequestHandler = async ({ request }) => {
  await requireAdmin(request);

  const body = await request.json().catch(() => null);
  const courseId = body?.courseId;
  const lineId = body?.lineId;
  const name = body?.name;
  const techniqueSummary = body?.techniqueSummary ?? '';
  const startFen = body?.startFen;
  const sideToMove = body?.sideToMove;
  const mainLine = body?.mainLine;
  const completionText = body?.completionText ?? '';
  const sequenceId = body?.sequenceId ?? null;
  const sequenceIndex = body?.sequenceIndex ?? null;
  const sequenceCount = body?.sequenceCount ?? null;

  if (!ID_RE.test(courseId ?? '')) throw error(400, 'courseId required');
  if (!ID_RE.test(lineId ?? '')) throw error(400, 'lineId required');
  if (typeof name !== 'string' || !name.trim() || name.length > MAX_NAME) throw error(400, 'name required');
  if (typeof techniqueSummary !== 'string' || techniqueSummary.length > MAX_TEXT) throw error(400, 'techniqueSummary too long');
  if (typeof startFen !== 'string' || !FEN_RE.test(startFen)) throw error(400, 'startFen required');
  if (sideToMove !== 'white' && sideToMove !== 'black') throw error(400, 'sideToMove required');
  if (typeof completionText !== 'string' || completionText.length > MAX_TEXT) throw error(400, 'completionText too long');
  if (!Array.isArray(mainLine) || mainLine.length === 0 || mainLine.length > MAX_PLIES) throw error(400, `mainLine must be 1-${MAX_PLIES} steps`);
  if (!mainLine.every(validStep)) throw error(400, 'mainLine contains an invalid step');
  if (sequenceId !== null && !ID_RE.test(sequenceId)) throw error(400, 'sequenceId must be a valid id');
  if (sequenceIndex !== null && (typeof sequenceIndex !== 'number' || !Number.isInteger(sequenceIndex) || sequenceIndex < 1)) throw error(400, 'sequenceIndex must be a positive integer');
  if (sequenceCount !== null && (typeof sequenceCount !== 'number' || !Number.isInteger(sequenceCount) || sequenceCount < 1)) throw error(400, 'sequenceCount must be a positive integer');

  const { error: upErr } = await supabase
    .from('custom_levels')
    .upsert(
      {
        course_id: courseId,
        line_id: lineId,
        name: name.trim(),
        technique_summary: techniqueSummary,
        start_fen: startFen,
        side_to_move: sideToMove,
        main_line: mainLine,
        completion_text: completionText,
        sequence_id: sequenceId,
        sequence_index: sequenceIndex,
        sequence_count: sequenceCount,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'course_id,line_id' },
    );
  if (upErr) throw error(500, `custom levels write: ${upErr.message}`);
  return json({ ok: true });
};

export const DELETE: RequestHandler = async ({ request, url }) => {
  await requireAdmin(request);

  const courseId = url.searchParams.get('courseId') ?? '';
  const lineId = url.searchParams.get('lineId') ?? '';
  if (!ID_RE.test(courseId)) throw error(400, 'courseId required');
  if (!ID_RE.test(lineId)) throw error(400, 'lineId required');

  const { error: delErr } = await supabase
    .from('custom_levels')
    .delete()
    .eq('course_id', courseId)
    .eq('line_id', lineId);
  if (delErr) throw error(500, `custom levels delete: ${delErr.message}`);
  return json({ ok: true });
};
