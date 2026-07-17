// POST /api/diagnosis/explain — drill "Show me why" coaching explanation.
//
// Proxies to the Python coach (chess-coach/) /coach/explain-move: the same
// deterministic Stockfish evidence pipeline + narrator that powers the game
// review's verified explanations. The coach re-analyses fen+move at the SAME
// depth (15) as the drill page's engine panel, so the best move it names
// matches the line the user is looking at.
//
// Auth: Supabase Bearer token via authedFetch (userId from the token, never
// the body). Quota: 'explain' (429 with paywall payload when exhausted).
//
// Body:     { momentId?, fen, playedSan, bestSan?, playerColor?, momentType? }
//           (visiblePvUci/visiblePvEval from the old facts-document
//           architecture are accepted and ignored.)
// Response: { explanation, classification, best_move_san }
//
// When momentId is present, the Layer A/B diagnosis taxonomy (board_event /
// thinking_error / severity — see src/lib/server/momentFacts.ts) is persisted
// onto that moment fire-and-forget, reusing the analysis_report this call
// already produces rather than paying for a second chess-coach round trip.

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { Chess } from 'chess.js';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { getUserFromRequest } from '$lib/server/auth';
import { enforceQuota } from '$lib/server/quotas';
import { coachExplainMove, CoachBackendError } from '$lib/server/coachBackend';
import { extractMomentFacts, persistMomentFacts } from '$lib/server/momentFacts';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
	auth: { autoRefreshToken: false, persistSession: false }
});

async function persistFactsIfMissing(
	momentId: string,
	userId: string,
	analysisReport: Record<string, unknown>
): Promise<void> {
	const { data: moment, error: readErr } = await supabase
		.from('diagnosis_moments')
		.select('id, user_id, win_change_pct, facts_computed_at')
		.eq('id', momentId)
		.maybeSingle();
	if (readErr) throw new Error(`moment read: ${readErr.message}`);
	if (!moment || moment.user_id !== userId || moment.facts_computed_at) return;

	const facts = extractMomentFacts(analysisReport, moment.win_change_pct ?? 0);
	await persistMomentFacts(momentId, facts);
}

export const POST: RequestHandler = async ({ request }) => {
	let body: any;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'bad_request', message: 'Invalid JSON body.' }, { status: 400 });
	}

	const momentId: string | undefined = body.momentId;
	const fen: string | undefined = body.fen ?? body.fen_before;
	const playedSan: string | undefined = body.playedSan ?? body.played_san;
	if (!fen || !playedSan) {
		return json(
			{ error: 'bad_request', message: 'fen and playedSan are required.' },
			{ status: 400 }
		);
	}

	// SAN → UCI on the exact drill position; also validates both inputs.
	let playedUci: string;
	try {
		const board = new Chess(fen);
		const move = board.move(playedSan);
		if (!move) throw new Error('illegal');
		playedUci = move.from + move.to + (move.promotion ?? '');
	} catch {
		return json(
			{ error: 'bad_request', message: `${playedSan} is not legal in the given position.` },
			{ status: 400 }
		);
	}

	const user = await getUserFromRequest(request);
	await enforceQuota({ userId: user?.id ?? null, endpoint: 'explain' });

	try {
		const result = await coachExplainMove({
			fen_before: fen,
			played_uci: playedUci,
			player_rating: 1200,
			tone: 'serious',
			// Keep in lockstep with the drill page's engine panel depth and the
			// review page's DEEP_SERVER_DEPTH so all surfaces agree on best moves.
			depth: 15,
			multipv: 3,
			mover: 'user' // drill moments are filtered to player='user'
		});

		if (momentId && user?.id && result.analysis_report) {
			void persistFactsIfMissing(momentId, user.id, result.analysis_report).catch((e) => {
				console.warn('[diagnosis/explain] moment facts persist failed:', e?.message ?? e);
			});
		}

		return json({
			explanation: result.explanation,
			classification: result.classification,
			best_move_san: result.best_move_san
		});
	} catch (e) {
		if (e instanceof CoachBackendError) {
			const offline = e.status === 503;
			return json(
				{
					error: offline ? 'coach_offline' : 'coach_error',
					message: offline
						? 'The coach service is not running. Start it with: cd chess-coach && uvicorn app.main:app'
						: 'The coach could not explain that move. Please try again.'
				},
				{ status: e.status }
			);
		}
		return json({ error: 'coach_error', message: 'Unexpected coach error.' }, { status: 500 });
	}
};
