import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { reviewFor } from '$lib/server/reviewCache';
import { getUserFromRequest } from '$lib/server/auth';
import { checkRateLimit } from '$lib/server/rateLimit';
import { examPositionViews, findExam, gradePosition, guestHash, lineOf, ownsExam, resultsArray, saveLine, sessionPassMark, sessionSize, withExamLock } from '$lib/server/levelExams';
import { checkLine } from '$lib/practice/line';
import { lookupPracticeTablebase, prefetchPracticeTablebase } from '$lib/server/practiceTablebase';
import { playTurn, TurnError, type TurnResult } from '$lib/practice/turn';
import { scoreExam, skillBreakdown, type ExamPositionResult } from '$lib/exam';
import { difficultyOf, tierOfSkill } from '$lib/journey/rating';
import { clampElo, humanMoveProbabilities, playerMaiaElo } from '$lib/server/maia';
import { keepsGoal, puzzleFor } from '$lib/server/ratingRounds';
import { Chess } from 'chess.js';

// POST /api/levels/exam/:examId/turn  { index, moves, resign?, answer? }
// (`answer`: 'safe' | 'blunder', for a rating test's safe-or-blunder round.)
// Judges the learner's latest move in one exam position against the
// tablebase, replies for the computer, and records the position's result
// the moment it passes or fails. The tablebase answers never leave the server.
// The server keeps each position's line: `moves` must be that line plus at
// most one learner move, so the browser can't invent the opponent's replies
// or restart a position (and its move limit) by reloading.

const LOOKAHEAD_CANDIDATES = 3;

// Verifying a bearer token is a network call to Supabase Auth. Remember a
// verified token briefly so each move doesn't pay for it again.
const AUTH_CACHE_MS = 60_000;
const verifiedTokens = new Map<string, { userId: string; at: number }>();

async function userIdFor(request: Request): Promise<string | null> {
  const token = /^Bearer\s+(.+)$/i.exec(request.headers.get('authorization') ?? '')?.[1]?.trim();
  if (!token) return null;
  const cached = verifiedTokens.get(token);
  if (cached && Date.now() - cached.at < AUTH_CACHE_MS) return cached.userId;
  const user = await getUserFromRequest(request);
  if (!user) return null;
  if (verifiedTokens.size > 5000) verifiedTokens.clear();
  verifiedTokens.set(token, { userId: user.id, at: Date.now() });
  return user.id;
}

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
  // One turn per exam at a time: a second request (double submit, or every
  // candidate move fired at once) is judged against the first one's outcome,
  // so it gets out_of_sync or already_graded instead of a second grading.
  // Server-Timing lets us see in the browser how long a turn really took
  // on the server (vs. network or the page).
  const started = performance.now();
  if (request.headers.get('accept')?.includes('application/x-ndjson')) {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        let closed = false;
        const send = (value: unknown) => {
          if (closed) return;
          try { controller.enqueue(encoder.encode(`${JSON.stringify(value)}\n`)); } catch { closed = true; }
        };
        void withExamLock(params.examId, () => takeTurn(body, index, moves as string[], params.examId, request, cookies,
          (correct) => send({ type: 'verdict', correct })))
          .then(async (response) => {
            const payload = await response.json();
            send({ type: 'result', status: response.status, payload });
          })
          .catch(() => send({ type: 'result', status: 503, payload: { error: 'exam_unavailable' } }))
          .finally(() => { if (!closed) { try { controller.close(); } catch { /* client disconnected */ } } });
      },
    });
    return new Response(stream, { headers: { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store, no-transform', 'x-accel-buffering': 'no' } });
  }
  const response = await withExamLock(params.examId, () => takeTurn(body, index, moves as string[], params.examId, request, cookies));
  const duration = Math.round(performance.now() - started);
  response.headers.set('Server-Timing', `turn;dur=${duration}`);
  // A slow turn is what players see as "Checking your move…" or
  // "Reconnecting…"; leave a trace in the logs to find out why.
  if (duration > 2500) console.warn(`[levels] slow turn: ${duration}ms exam=${params.examId} status=${response.status} rss=${Math.round(process.memoryUsage().rss / 1048576)}MB`);
  return response;
};

async function takeTurn(
  body: { resign?: unknown } | null,
  index: number,
  moves: string[],
  examId: string,
  request: Request,
  cookies: Parameters<RequestHandler>[0]['cookies'],
  onVerdict?: (correct: boolean) => void,
): Promise<Response> {
  let exam;
  try {
    exam = await findExam(examId);
  } catch {
    return json({ error: 'exam_unavailable' }, { status: 503 });
  }
  // Guest exams are owned by the cookie; only account exams need the token checked.
  const owner = {
    userId: exam?.user_id ? await userIdFor(request) : null,
    guestHash: exam && !exam.user_id ? guestHash(cookies, false) : null,
  };
  if (!exam || !ownsExam(exam, owner)) return json({ error: 'not_found' }, { status: 404 });
  if (exam.finished_at || exam.results[String(index)]) return json({ error: 'already_graded' }, { status: 409 });
  const slot = exam.positions[index];
  if (!slot) return json({ error: 'invalid_request' }, { status: 400 });

  const stored = lineOf(exam, index);
  let turn: TurnResult;
  let safe: boolean | undefined;
  const view = body?.resign === true ? null : (await examPositionViews(exam)).find((position) => position.index === index);
  if (body?.resign === true) {
    turn = { status: 'fail', reason: 'move_cap', userMoves: 0, played: '', alternatives: [] };
  } else if (!view) {
    return json({ error: 'exam_unavailable' }, { status: 503 });
  } else if (view.format === 'judge' && view.candidate) {
    // Safe or blunder: nothing is played, the call is judged against the tablebase.
    const answer = (body as { answer?: unknown }).answer;
    if (answer !== 'safe' && answer !== 'blunder') {
      return json({ turn: { status: 'ready', userMoves: 0 } }, { headers: { 'cache-control': 'no-store' } });
    }
    try {
      const lookup = await lookupPracticeTablebase(view.fen);
      const entry = lookup.moves.find((move) => move.uci === view.candidate!.uci);
      if (!entry) throw new Error('no verdict for the candidate');
      safe = keepsGoal(view.fen, entry.uci, entry.category, view.goal);
      // Our own tablebase answers without SAN, so name the moves here.
      const alternatives = safe ? [] : lookup.moves
        .filter((move) => keepsGoal(view.fen, move.uci, move.category, view.goal))
        .slice(0, 3).map((move) => new Chess(view.fen).move({ from: move.uci.slice(0, 2), to: move.uci.slice(2, 4), promotion: move.uci[4] }).san);
      turn = (answer === 'safe') === safe
        ? { status: 'pass', reason: 'judged', userMoves: 0, reply: null }
        : { status: 'fail', reason: 'misjudged', userMoves: 0, played: view.candidate.san, alternatives };
    } catch (cause) {
      console.warn('[levels] judge failed:', cause instanceof Error ? cause.message : cause);
      return json({ error: 'tablebase_unavailable' }, { status: 503 });
    }
  } else if (view.format === 'puzzle') {
    // One move, checked against the puzzle's answers; the computer never replies.
    const check = checkLine(view.fen, view.sideToPlay, stored, moves as string[]);
    if (check.status !== 'ok' || moves.length > 1) return json({ error: 'out_of_sync', line: stored }, { status: 409 });
    if (!moves.length) return json({ turn: { status: 'ready', userMoves: 0 } }, { headers: { 'cache-control': 'no-store' } });
    const game = new Chess(view.fen);
    const san = (uci: string) => new Chess(view.fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })?.san ?? uci;
    try {
      game.move({ from: moves[0].slice(0, 2), to: moves[0].slice(2, 4), promotion: moves[0][4] });
    } catch {
      return json({ error: 'invalid_moves' }, { status: 400 });
    }
    const answers = puzzleFor(view.id)?.answers ?? [];
    onVerdict?.(answers.includes(moves[0]));
    turn = answers.includes(moves[0])
      ? { status: 'pass', reason: 'found', userMoves: 1, reply: null }
      : { status: 'fail', reason: 'missed', userMoves: 1, played: san(moves[0]), alternatives: answers.map(san) };
  } else {
    const check = checkLine(view.fen, view.sideToPlay, stored, moves as string[]);
    if (check.status === 'mismatch') return json({ error: 'out_of_sync', line: stored }, { status: 409 });
    if (check.status === 'resend') {
      const resent: TurnResult = { status: 'continue', userMoves: check.userMoves, reply: check.reply };
      return json({ turn: resent }, { headers: { 'cache-control': 'no-store' } });
    }
    const kind = exam.kind;
    try {
      turn = await playTurn({
        position: { fen: view.fen, sideToPlay: view.sideToPlay, goal: view.goal },
        moves: moves as string[],
        lookup: lookupPracticeTablebase,
        prefetch: prefetchPracticeTablebase,
        lookaheadCandidates: LOOKAHEAD_CANDIDATES,
        lookaheadMaxPieces: 5,
        humanProbabilities: async (fen) => humanMoveProbabilities(fen, await maiaElo(kind, slot.skillId, owner)),
        keepMoves: view.keepMoves ?? undefined,
        onVerdict,
      });
    } catch (cause) {
      if (cause instanceof TurnError && cause.code === 'invalid_moves') return json({ error: 'invalid_moves' }, { status: 400 });
      console.warn('[levels] exam turn failed:', cause instanceof Error ? cause.message : cause);
      return json({ error: 'tablebase_unavailable' }, { status: 503 });
    }
  }

  const reply = turn.status === 'ready' ? null : turn.reply ?? null;
  // A safe-or-blunder round keeps the arrowed move as its line, so the review shows it played.
  const line = body?.resign === true ? stored
    : view?.format === 'judge' && view.candidate ? [view.candidate.uci]
    : [...(moves as string[]), ...(reply ? [reply.uci] : [])];

  if (turn.status === 'ready' || turn.status === 'continue') {
    if (line.length !== stored.length) {
      const saved = await saveLine(exam, index, line).catch(() => undefined);
      if (saved === undefined) return json({ error: 'exam_unavailable' }, { status: 503 });
      if (saved === null) return json({ error: 'already_graded' }, { status: 409 });
    }
    return json({ turn }, { headers: { 'cache-control': 'no-store' } });
  }

  const result: ExamPositionResult = body?.resign === true
    ? { passed: false, reason: 'resigned', userMoves: 0 }
    : turn.status === 'pass'
      ? { passed: true, reason: turn.reason, userMoves: turn.userMoves, ...(safe === undefined ? {} : { safe }) }
      : { passed: false, reason: turn.reason, userMoves: turn.userMoves, played: turn.played, alternatives: turn.alternatives, ...(safe === undefined ? {} : { safe }) };
  const saved = await gradePosition(exam, index, result, line).catch((cause: unknown) => {
    // A database or dealing error (e.g. no approved positions for the next
    // tier) isn't "already graded": say so; nothing was recorded.
    console.warn('[levels] exam grading failed:', cause instanceof Error ? cause.message : cause);
    return undefined;
  });
  if (saved === undefined) return json({ error: 'exam_unavailable' }, { status: 503 });
  if (!saved) return json({ error: 'already_graded' }, { status: 409 });

  // Start the review now, so it's ready when the board asks for it.
  reviewFor(saved, index)?.catch(() => {});

  const results = resultsArray(saved);
  // A rating test deals its next position as each one is graded.
  const next = saved.positions.length > exam.positions.length
    ? (await examPositionViews(saved)).find((position) => position.index === saved.positions.length - 1) ?? null
    : null;
  const reordered = saved.kind === 'skill' && saved.positions.some((position, i) => position.id !== exam.positions[i]?.id);
  const tail = reordered ? (await examPositionViews(saved)).filter((position) => position.index > index) : null;
  const score = scoreExam(results, sessionSize(saved), sessionPassMark(saved));
  return json({
    turn,
    result,
    // A rating test can also finish early (see stopsEarly): finished is complete.
    score: { ...score, complete: score.complete || !!saved.finished_at },
    skills: saved.finished_at ? skillBreakdown(saved.positions, results) : null,
    next,
    tail,
    rating: saved.kind === 'rating' && saved.finished_at ? saved.score : null,
  }, { headers: { 'cache-control': 'no-store' } });
}

/**
 * The rating the computer imitates. A rating test measures the player, so
 * there it plays like someone at the position's own tier rather than at the
 * estimate the test is meant to replace; every other session plays like the
 * player.
 */
async function maiaElo(kind: string, skillId: string, owner: { userId: string | null; guestHash: string | null }): Promise<number> {
  const tier = kind === 'rating' ? tierOfSkill(skillId) : null;
  return tier ? clampElo(difficultyOf(tier)) : playerMaiaElo(owner);
}
