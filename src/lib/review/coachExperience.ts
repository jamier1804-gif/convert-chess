export type CoachReport = Record<string, any>;

export interface CoachQuestionResponse {
	question_type: string;
	answer: string;
	report: CoachReport;
	analysis_report?: CoachReport | null;
	evidence: unknown[];
	confidence: number;
	route?: CoachReport;
	narration?: CoachReport | null;
}

export interface CoachQuestionInput {
	fen: string;
	movePlayed?: string;
	selectedMove?: string;
	userQuestion: string;
	previousAnalysisReport?: CoachReport | null;
	gameContext?: CoachReport;
	level?: string;
	maxWords?: number;
}

export interface EvidenceChip {
	label: string;
	kind: 'verdict' | 'eval' | 'cause' | 'move' | 'confidence' | 'nature' | 'knowledge';
}

export interface NormalizedCoachAnswer {
	questionType: string;
	answer: string;
	report: CoachReport;
	analysisReport: CoachReport | null;
	evidence: unknown[];
	confidence: number;
	chips: EvidenceChip[];
	keyLine: string[];
	turningPoint: string | null;
	bestMove: string | null;
	evalChange: string | null;
	suggestions: string[];
	narration: CoachReport | null;
}

export const CAUSE_LABELS: Record<string, string> = {
	allows_mate: 'Allows mate',
	loses_material: 'Loses material',
	hangs_piece: 'Loose piece',
	walks_into_check_sequence: 'Forcing checks',
	allows_pawn_break: 'Allows pawn break',
	allows_passed_pawn: 'Passed pawn',
	worsens_king_safety: 'King safety',
	worsens_mobility: 'Mobility drop',
	loses_open_file_or_rook_activity: 'Rook activity',
	unclear_engine_preference: 'Subtle preference'
};

const TACTICAL = new Set(['allows_mate', 'loses_material', 'hangs_piece', 'walks_into_check_sequence']);
const POSITIONAL = new Set(['allows_pawn_break', 'allows_passed_pawn', 'worsens_mobility', 'loses_open_file_or_rook_activity']);

const TABLEBASE_RESULT_LABELS: Record<string, string> = { win: 'winning', loss: 'losing', draw: 'draw' };

/** Structured knowledge evidence → display chips. Absent/unavailable providers
 *  yield no chips, so normal move explanations stay uncluttered. */
export function knowledgeChips(report: CoachReport): EvidenceChip[] {
	const knowledge = (report?.knowledge ?? report?.analysis_report?.knowledge ?? {}) as CoachReport;
	const chips: EvidenceChip[] = [];
	const tablebase = knowledge?.tablebase;
	if (tablebase?.available === true && typeof tablebase.result === 'string') {
		chips.push({ label: `Tablebase: ${TABLEBASE_RESULT_LABELS[tablebase.result] ?? tablebase.result}`, kind: 'knowledge' });
	}
	const opening = knowledge?.opening;
	if (opening?.available === true) {
		if (typeof opening.name === 'string' && opening.name) chips.push({ label: `Opening: ${opening.name}`, kind: 'knowledge' });
		if (opening.status === 'book_move') chips.push({ label: 'Book move', kind: 'knowledge' });
		if (opening.status === 'early_deviation') chips.push({ label: 'Early deviation', kind: 'knowledge' });
	}
	const flags = knowledge?.opening_principles?.principle_flags;
	if (Array.isArray(flags) && flags.length > 0 && typeof flags[0] === 'string') {
		chips.push({ label: `Opening principle: ${flags[0]}`, kind: 'knowledge' });
	}
	return chips;
}

function selectedCause(report: CoachReport): CoachReport {
	return report?.validated_cause ?? report?.selected_cause ?? report?.best_move_purpose
		?? report?.analysis_report?.validated_cause ?? {};
}

function rawEval(value: any): string | null {
	if (typeof value === 'string') return value;
	if (value && typeof value.raw === 'string') return value.raw;
	return null;
}

export function confidenceLabel(confidence: number): string {
	return confidence >= 0.8 ? 'High confidence' : confidence >= 0.55 ? 'Medium confidence' : 'Low confidence';
}

export function causeNature(report: CoachReport): string | null {
	if (typeof report?.nature === 'string' && report.nature !== 'unclear') return report.nature;
	const type = selectedCause(report).type;
	if (TACTICAL.has(type)) return 'Tactical';
	if (POSITIONAL.has(type)) return 'Positional';
	if (type === 'worsens_king_safety') return 'King safety';
	return null;
}

export function keyLineFrom(report: CoachReport): string[] {
	const direct = report?.key_line ?? report?.short_line;
	if (Array.isArray(direct)) return direct.filter((move: unknown) => typeof move === 'string').slice(0, 6);
	if (Array.isArray(report?.refutation)) {
		const prefix = typeof report.candidate_move === 'string' ? [report.candidate_move] : [];
		return [...prefix, ...report.refutation].slice(0, 6);
	}
	if (typeof report?.played_move === 'string' && Array.isArray(report?.played_refutation)) {
		return [report.played_move, ...report.played_refutation].slice(0, 6);
	}
	if (Array.isArray(report?.best_line)) return report.best_line.slice(0, 6);
	return [];
}

export function formatKeyLine(moves: string[], startsWithBlack = false): string {
	if (!moves.length) return '';
	const chunks: string[] = [];
	for (let i = 0; i < moves.length; i += 1) {
		const ply = i + (startsWithBlack ? 1 : 0);
		const number = Math.floor(ply / 2) + 1;
		if (ply % 2 === 0) chunks.push(`${number}. ${moves[i]}`);
		else if (i === 0) chunks.push(`${number}... ${moves[i]}`);
		else chunks.push(moves[i]);
	}
	return chunks.join(' ');
}

export function buildEvidenceChips(report: CoachReport, confidence?: number): EvidenceChip[] {
	const analysis = report?.analysis_report ?? report;
	const cause = selectedCause(report);
	const chips: EvidenceChip[] = [];
	const add = (label: string | null | undefined, kind: EvidenceChip['kind']) => {
		if (label && !chips.some(chip => chip.label.toLowerCase() === label.toLowerCase())) chips.push({ label, kind });
	};

	const classification = report?.classification ?? analysis?.classification;
	if (typeof classification === 'string') add(classification.replaceAll('_', ' ').replace(/^./, c => c.toUpperCase()), 'verdict');
	const before = rawEval(analysis?.eval_before ?? report?.best_eval);
	const after = rawEval(analysis?.eval_after ?? report?.candidate_eval);
	if (before && after) add(`${before} → ${after}`, 'eval');
	if (typeof cause.type === 'string') add(CAUSE_LABELS[cause.type] ?? cause.type.replaceAll('_', ' '), 'cause');
	const motif = String(cause.summary ?? '').match(/(?:\.\.\.)?[c-f][4-5]/)?.[0];
	if (motif) add(motif, 'cause');
	for (const chip of knowledgeChips(report)) add(chip.label, chip.kind);
	const best = report?.best_move ?? analysis?.best_move;
	if (typeof best === 'string' && best) add(`Best: ${best}`, 'move');
	const value = Number.isFinite(confidence) ? Number(confidence) : Number(cause.confidence ?? report?.confidence ?? 0.35);
	add(confidenceLabel(value), 'confidence');
	add(causeNature(report), 'nature');
	return chips.slice(0, 8);
}

export function suggestedFollowUps(questionType: string, report: CoachReport): string[] {
	const best = report?.best_move ?? report?.analysis_report?.best_move;
	const map: Record<string, string[]> = {
		why_move_bad: ['Explain simpler', 'Show the line', 'What was the threat?', best ? 'Why is the best move better?' : '', 'Was this tactical or positional?'],
		why_best_move: ['Show the key line', 'What does it prevent?', 'What if I play my move instead?', 'Explain simpler'],
		why_not_candidate: ['Show the refutation', 'Is it playable?', 'What should I play instead?', 'Explain simpler'],
		plan_request: ['Show candidate moves', 'What is Black threatening?', 'Explain simpler']
	};
	return (map[questionType] ?? ['Explain simpler', 'Show the line', 'Was this tactical or positional?']).filter(Boolean).slice(0, 5);
}

export function normalizeCoachResponse(data: any): NormalizedCoachAnswer {
	const report: CoachReport = data?.report && typeof data.report === 'object' ? data.report : {};
	const analysisReport = data?.analysis_report && typeof data.analysis_report === 'object'
		? data.analysis_report
		: report?.analysis_report && typeof report.analysis_report === 'object' ? report.analysis_report : null;
	const displayReport = Object.keys(report).length ? report : (analysisReport ?? {});
	const cause = selectedCause(displayReport);
	const confidence = Number.isFinite(data?.confidence) ? Number(data.confidence) : Number(cause.confidence ?? .35);
	const before = rawEval(analysisReport?.eval_before ?? displayReport?.eval_before ?? displayReport?.best_eval);
	const after = rawEval(analysisReport?.eval_after ?? displayReport?.eval_after ?? displayReport?.candidate_eval);
	const keyLine = keyLineFrom(displayReport);
	return {
		questionType: typeof data?.question_type === 'string' ? data.question_type : 'why_move_bad',
		answer: typeof data?.answer === 'string' ? data.answer : 'No response.',
		report: displayReport,
		analysisReport,
		evidence: Array.isArray(data?.evidence) ? data.evidence : [],
		confidence,
		chips: buildEvidenceChips(displayReport, confidence),
		keyLine,
		turningPoint: typeof displayReport?.turning_point === 'string' ? displayReport.turning_point : (cause.summary ?? null),
		bestMove: displayReport?.best_move ?? analysisReport?.best_move ?? null,
		evalChange: before && after ? `${before} → ${after}` : null,
		suggestions: suggestedFollowUps(data?.question_type ?? 'why_move_bad', displayReport),
		narration: data?.narration && typeof data.narration === 'object' ? data.narration : null
	};
}

export async function askCoachQuestion(input: CoachQuestionInput, fetcher: typeof fetch = fetch): Promise<CoachQuestionResponse> {
	const response = await fetcher('/api/coach/question', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({
			fen: input.fen,
			move_played: input.movePlayed,
			selected_move: input.selectedMove,
			user_question: input.userQuestion,
			previous_analysis_report: input.previousAnalysisReport ?? undefined,
			game_context: input.gameContext,
			style: { level: input.level ?? 'intermediate', max_words: input.maxWords ?? 160 }
		})
	});
	if (!response.ok) {
		let payload: any = null;
		try { payload = await response.json(); } catch { /* non-JSON response */ }
		const error: any = new Error(payload?.detail ?? payload?.message ?? `Coach request failed (${response.status})`);
		error.status = response.status;
		error.payload = payload;
		throw error;
	}
	return response.json();
}
