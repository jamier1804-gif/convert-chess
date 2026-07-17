import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { coachQuestion, CoachBackendError } from '$lib/server/coachBackend';

export const POST: RequestHandler = async ({ request }) => {
	let body: Record<string, any>;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'bad_request', message: 'Invalid JSON body.' }, { status: 400 });
	}
	if (!body.fen || !body.user_question) {
		return json({ error: 'bad_request', message: 'fen and user_question are required.' }, { status: 400 });
	}
	try {
		return json(await coachQuestion(body as Parameters<typeof coachQuestion>[0]));
	} catch (error) {
		if (error instanceof CoachBackendError) {
			return json(
				{ error: error.status === 503 ? 'coach_offline' : 'coach_error', message: 'The coach could not answer that question.', detail: error.detail },
				{ status: error.status }
			);
		}
		return json({ error: 'coach_error', message: 'Unexpected coach error.' }, { status: 500 });
	}
};
