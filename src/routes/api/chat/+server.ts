// POST /api/chat — coach chat for the game-review page.
//
// Proxies to the Python engine-backed coach (chess-coach/) /coach/chat endpoint.
// The engine analyses the exact position and the LLM answers strictly within
// those verified facts — the page just renders { answer, suggestions }.

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { coachChat, CoachBackendError } from '$lib/server/coachBackend';

export const POST: RequestHandler = async ({ request }) => {
	let body: any;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'bad_request', message: 'Invalid JSON body.' }, { status: 400 });
	}

	// The user asks about the position they're actually looking at: an explored
	// variation (boardFen) if present, otherwise the reviewed moment's FEN.
	const reviewedFen: string | undefined = body.fen;
	const boardFen: string | undefined = body.boardFen;
	const fen: string | undefined = boardFen ?? reviewedFen;
	const question: string = typeof body.question === 'string' ? body.question.trim() : '';
	if (!fen || !question) {
		return json(
			{ error: 'bad_request', message: 'A position (fen) and a question are required.' },
			{ status: 400 }
		);
	}

	// The played move's UCI. Only hand it to the coach when the question is about
	// the reviewed position ITSELF (not an explored variation) — the move is only
	// legal there, and that's where its engine verdict (why it was bad / what was
	// better) applies. On the reviewed board this unlocks move-quality answers.
	const onReviewedPosition = !boardFen || boardFen === reviewedFen;
	const playedUci: string | undefined = onReviewedPosition
		? (body?.moment?.data?.played_move_uci ?? body?.playedUci ?? undefined)
		: undefined;

	const history = Array.isArray(body.conversationHistory)
		? body.conversationHistory
				.filter((m: any) => m && typeof m.content === 'string' && typeof m.role === 'string')
				.map((m: any) => ({ role: m.role, content: m.content }))
		: [];

	// Positions the user is actually looking at (an explored variation, the
	// moment's continuations). The coach anchors any lines it cites against
	// these, so its answers stay consistent with the board the user sees.
	const contextPositions = Array.isArray(body.continuationPositions)
		? body.continuationPositions
				.filter((p: any) => p && typeof p.fen === 'string')
				.slice(0, 6)
				.map((p: any) => ({
					fen: p.fen,
					label: typeof p.label === 'string' ? p.label : 'a related position'
				}))
		: [];

	// The "Roast" toggle maps to the backend's roast tone; everything else is the
	// neutral/serious coach voice.
	const tone = body.tone === 'roast' ? 'roast' : 'serious';
	const playerRating: number =
		Number.isFinite(body.playerRating) && body.playerRating > 0 ? body.playerRating : 1200;

	try {
		const result = await coachChat({
			fen,
			question,
			played_move: playedUci,
			conversation_history: history,
			context_positions: contextPositions,
			player_rating: playerRating,
			tone,
			// Match the review page's analysis depth (LIVE_SERVER_DEPTH = 15) so the
			// coach's briefing names the SAME best move the header shows.
			depth: 15,
			multipv: 3,
			mover: body.mover === 'opponent' ? 'opponent' : 'user'
		});
		return json({ answer: result.answer, suggestions: [] });
	} catch (e) {
		if (e instanceof CoachBackendError) {
			const offline = e.status === 503;
			return json(
				{
					error: offline ? 'coach_offline' : 'coach_error',
					message: offline
						? 'The coach service is not running. Start it with: cd chess-coach && uvicorn app.main:app'
						: 'The coach could not answer that. Please try again.',
					detail: e.detail
				},
				{ status: e.status }
			);
		}
		return json({ error: 'coach_error', message: 'Unexpected coach error.' }, { status: 500 });
	}
};
