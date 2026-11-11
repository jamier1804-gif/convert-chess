import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// POST /api/levels/:level/exam — retired, like the rating test that replaced
// the per-tier Final Challenges. Exams already in progress still grade
// through /api/levels/exam/:examId/turn.
export const POST: RequestHandler = () => json({ error: 'exam_retired' }, { status: 410 });
