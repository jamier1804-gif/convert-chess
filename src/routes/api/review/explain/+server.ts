// POST /api/review/explain — coach explanation for one reviewed move.
//
// Proxies to the Python coach (chess-coach/) /coach/explain-move. The client
// passes the exact position before the move (fen_before) and the move played
// (UCI); the backend's analyst agent investigates it with engine tools and
// returns { explanation, move_label, classification, is_mistake }. Used to
// seed a mistake moment's opening coach message.

import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { coachExplainMove, CoachBackendError } from '$lib/server/coachBackend';

export const POST: RequestHandler = async ({ request }) => {
	let body: any;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'bad_request', message: 'Invalid JSON body.' }, { status: 400 });
	}

	const fenBefore: string | undefined = body.fenBefore ?? body.fen_before;
	const playedUci: string | undefined = body.playedUci ?? body.played_uci;
	if (!fenBefore || !playedUci) {
		return json(
			{ error: 'bad_request', message: 'fenBefore and playedUci are required.' },
			{ status: 400 }
		);
	}

	const tone = body.tone === 'roast' ? 'roast' : 'serious';
	// Whose move this is decides the coach's perspective ("you played g5"
	// vs "your opponent's g5"). Anything unexpected degrades to 'user'.
	const mover = body.mover === 'opponent' ? 'opponent' : 'user';
	const playerRating: number =
		Number.isFinite(body.playerRating) && body.playerRating > 0 ? body.playerRating : 1200;

	try {
		const result = await coachExplainMove({
			fen_before: fenBefore,
			played_uci: playedUci,
			player_rating: playerRating,
			tone,
			// Match the review page's own analysis depth (DEEP_SERVER_DEPTH = 15) so
			// the coach names the SAME best move the header shows and has enough
			// confidence to clear the groundedness gate (a mismatched depth flips
			// near-tied top moves and trips the "overstates certainty" check).
			depth: 15,
			multipv: 3,
			mover
		});
		return json(result);
	} catch (e) {
		if (e instanceof CoachBackendError) {
			const offline = e.status === 503;
			return json(
				{
					error: offline ? 'coach_offline' : 'coach_error',
					message: offline
						? 'The coach service is not running. Start it with: cd chess-coach && uvicorn app.main:app'
						: 'The coach could not explain that move. Please try again.',
					detail: e.detail
				},
				{ status: e.status }
			);
		}
		return json({ error: 'coach_error', message: 'Unexpected coach error.' }, { status: 500 });
	}
};
