// Thin server-side client for the Python engine-backed coach (chess-coach/).
//
// The coach's facts come from Stockfish and the LLM only explains verified
// facts, so all coaching goes through that service. We proxy from SvelteKit
// (rather than calling it from the browser) to keep the backend URL and any
// future auth/quota enforcement server-side.
//
// COACH_BACKEND_URL is read from process.env (the Node adapter backs
// $env/dynamic/private with process.env, so this works in prod too). Defaults
// to the local dev service.

const BASE = (process.env.COACH_BACKEND_URL ?? 'http://localhost:8000').replace(/\/$/, '');

// Coaching calls run the analyst agent: a fresh Stockfish analysis plus an LLM
// tool-use loop that may probe a dozen positions. Allow a generous window.
const TIMEOUT_MS = Number(process.env.COACH_BACKEND_TIMEOUT_MS ?? 150_000);

export class CoachBackendError extends Error {
	constructor(
		message: string,
		readonly status: number,
		readonly detail?: unknown
	) {
		super(message);
		this.name = 'CoachBackendError';
	}
}

async function post<T>(path: string, body: unknown): Promise<T> {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
	let res: Response;
	try {
		res = await fetch(`${BASE}${path}`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body),
			signal: controller.signal
		});
	} catch (e: any) {
		// Connection refused / DNS / abort — the backend isn't reachable.
		throw new CoachBackendError(
			e?.name === 'AbortError' ? 'coach backend timed out' : 'coach backend unreachable',
			503,
			String(e?.message ?? e)
		);
	} finally {
		clearTimeout(timer);
	}

	const text = await res.text();
	let data: any = null;
	try {
		data = text ? JSON.parse(text) : null;
	} catch {
		/* non-JSON body */
	}
	if (!res.ok) {
		const detail = data?.detail ?? text ?? res.statusText;
		throw new CoachBackendError(`coach backend ${res.status}`, res.status, detail);
	}
	return data as T;
}

export interface ChatResult {
	answer: string;
}

export function coachChat(payload: {
	fen: string;
	question: string;
	played_move?: string;
	conversation_history?: Array<{ role: string; content: string }>;
	context_positions?: Array<{ fen: string; label?: string }>;
	player_rating?: number;
	tone?: string;
	depth?: number;
	multipv?: number;
	mover?: 'user' | 'opponent';
}): Promise<ChatResult> {
	return post<ChatResult>('/coach/chat', payload);
}

export interface ExplainMoveResult {
	explanation: string;
	move_label: string;
	classification: string;
	is_mistake: boolean;
	best_move_san?: string | null;
	analysis_report?: Record<string, unknown> | null;
}

export function coachExplainMove(payload: {
	fen_before: string;
	played_uci: string;
	player_rating?: number;
	tone?: string;
	depth?: number;
	multipv?: number;
	mover?: 'user' | 'opponent';
}): Promise<ExplainMoveResult> {
	return post<ExplainMoveResult>('/coach/explain-move', payload);
}

export function coachDiagnoseMove(payload: {
	fen_before: string;
	played_uci: string;
	depth?: number;
	multipv?: number;
	mover?: 'user' | 'opponent';
}): Promise<{ analysis_report: Record<string, unknown> }> {
	return post<{ analysis_report: Record<string, unknown> }>('/coach/diagnose-move', payload);
}

export interface ContrastPositionResult {
	contrast: {
		contrast_fen: string;
		candidate_move_uci: string;
		candidate_move_san: string;
		refutation_san: string[];
		changed_fact: string;
		original_answer: string;
		contrast_answer: string;
		teaching_rule: string;
		pieces_changed: number;
	} | null;
	thinking_error: string | null;
}

export function coachContrastPosition(payload: {
	fen_before: string;
	played_uci: string;
	depth?: number;
	multipv?: number;
}): Promise<ContrastPositionResult> {
	return post<ContrastPositionResult>('/coach/contrast-position', payload);
}

export interface CoachQuestionResult {
	question_type: string;
	answer: string;
	report: Record<string, unknown>;
	analysis_report?: Record<string, unknown> | null;
	evidence: unknown[];
	confidence: number;
	route: Record<string, unknown>;
}

export function coachQuestion(payload: {
	fen: string;
	move_played?: string;
	selected_move?: string;
	user_question: string;
	previous_analysis_report?: Record<string, unknown>;
	game_context?: Record<string, unknown>;
	style?: { level?: string; max_words?: number };
	depth?: number;
	multipv?: number;
}): Promise<CoachQuestionResult> {
	return post<CoachQuestionResult>('/coach/question', payload);
}

export interface CoachGameReviewResult {
	game_review_report: Record<string, unknown>;
	summary: string;
	critical_moments: Array<Record<string, unknown>>;
	themes: Array<Record<string, unknown>>;
	metadata: Record<string, unknown>;
}

export function coachGameReview(payload: {
	pgn: string;
	initial_fen?: string;
	style?: { level?: string; max_words?: number };
	options?: {
		max_critical_moments?: number;
		shallow_depth?: number;
		deep_depth?: number;
		multipv?: number;
	};
}): Promise<CoachGameReviewResult> {
	return post<CoachGameReviewResult>('/coach/game-review', payload);
}

export const coachBackendBase = BASE;
