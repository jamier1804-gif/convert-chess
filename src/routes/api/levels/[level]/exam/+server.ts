import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// POST /api/levels/:level/exam — retired. The per-tier Final Challenges were
// replaced by the adaptive Endgame Rating Test (POST /api/journey/rating).
// Exams already in progress still grade through /api/levels/exam/:examId/turn.
export const POST: RequestHandler = () => json({ error: 'exam_retired', use: '/api/journey/rating' }, { status: 410 });
