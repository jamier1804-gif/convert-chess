import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getUserFromRequest } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { examPositionViews, gradePosition, guestHash, loadExam, resultsArray } from '$lib/server/levelExams';
import { lookupPracticeTablebase, prefetchPracticeTablebase } from '$lib/server/practiceTablebase';
import { playTurn, TurnError, type TurnResult } from '$lib/practice/turn';
import { scoreExam, skillBreakdown, type ExamPositionResult } from '$lib/exam';

// POST /api/levels/exam/:examId/turn  { index, moves, resign? }
// Judges the learner's latest move in one exam position against the
// tablebase, replies for the computer, and records the position's result
// the moment it passes or fails. The tablebase answers never leave the server.

const LOOKAHEAD_CANDIDATES = 3;

export const POST: RequestHandler = async ({ request, params, cookies, getClientAddress }) => {
  if (!checkRateLimit(`level-exam-turn:${getClientAddress()}`, 400, 10 * 60_000)) {
    return json({ error: 'rate_limited' }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const index = body?.index;
  const moves: unknown = body?.moves ?? [];
  if (!Number.isInteger(index) || !Array.isArray(moves) || !moves.every((move) => typeof move === 'string')) {
    return json({ error: 'invalid_request' }, { status: 400 });
  }

  const user = await getUserFromRequest(request);
  let exam;
  try {
    exam = await loadExam(params.examId, { userId: user?.id ?? null, guestHash: guestHash(cookies, false) });
  } catch {
    return json({ error: 'exam_unavailable' }, { status: 503 });
  }
  if (!exam) return json({ error: 'not_found' }, { status: 404 });
  if (exam.finished_at || exam.results[String(index)]) return json({ error: 'already_graded' }, { status: 409 });
  const slot = exam.positions[index];
  if (!slot) return json({ error: 'invalid_request' }, { status: 400 });

  let turn: TurnResult;
  if (body?.resign === true) {
    turn = { status: 'fail', reason: 'move_cap', userMoves: 0, played: '', alternatives: [] };
  } else {
    const view = (await examPositionViews(exam)).find((position) => position.index === index);
    if (!view) return json({ error: 'exam_unavailable' }, { status: 503 });
    try {
      turn = await playTurn({
        position: { fen: view.fen, sideToPlay: view.sideToPlay, goal: view.goal },
        moves: moves as string[],
        lookup: lookupPracticeTablebase,
        prefetch: prefetchPracticeTablebase,
        lookaheadCandidates: LOOKAHEAD_CANDIDATES,
      });
    } catch (cause) {
      if (cause instanceof TurnError && cause.code === 'invalid_moves') return json({ error: 'invalid_moves' }, { status: 400 });
      console.warn('[levels] exam turn failed:', cause instanceof Error ? cause.message : cause);
      return json({ error: 'tablebase_unavailable' }, { status: 503 });
    }
  }

  if (turn.status === 'ready' || turn.status === 'continue') return json({ turn }, { headers: { 'cache-control': 'no-store' } });

  const result: ExamPositionResult = body?.resign === true
    ? { passed: false, reason: 'resigned', userMoves: 0 }
    : turn.status === 'pass'
      ? { passed: true, reason: turn.reason, userMoves: turn.userMoves }
      : { passed: false, reason: turn.reason, userMoves: turn.userMoves, played: turn.played, alternatives: turn.alternatives };
  const saved = await gradePosition(exam, index, result).catch(() => null);
  if (!saved) return json({ error: 'already_graded' }, { status: 409 });

  const results = resultsArray(saved);
  return json({
    turn,
    result,
    score: scoreExam(results, saved.positions.length),
    skills: saved.finished_at ? skillBreakdown(saved.positions, results) : null,
  }, { headers: { 'cache-control': 'no-store' } });
};
