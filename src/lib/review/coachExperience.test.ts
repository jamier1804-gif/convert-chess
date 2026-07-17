import { describe, expect, it, vi } from 'vitest';
import {
	askCoachQuestion,
	buildEvidenceChips,
	confidenceLabel,
	formatKeyLine,
	knowledgeChips,
	normalizeCoachResponse,
	suggestedFollowUps
} from './coachExperience';

const analysisReport = {
	played_move: 'h3',
	side: 'white',
	classification: 'mistake',
	eval_before: { raw: '+0.30' },
	eval_after: { raw: '-0.80' },
	best_move: 'c4',
	played_refutation: ['d4', 'exd4', 'cxd4', 'Ne2', 'e5'],
	validated_cause: {
		type: 'allows_pawn_break',
		summary: "The move allows Black's ...d4 break.",
		confidence: 0.86,
		evidence: ['...d4 repeats.']
	}
};

describe('coach question experience', () => {
	it('sends the previous analysis report on follow-up', async () => {
		const fetcher = vi.fn(async () => new Response(JSON.stringify({
			question_type: 'simpler_explanation', answer: 'Simple.', report: {}, evidence: [], confidence: .86
		}), { status: 200 }));
		await askCoachQuestion({
			fen: 'fen', movePlayed: 'h2h3', userQuestion: 'Explain simpler',
			previousAnalysisReport: analysisReport
		}, fetcher as typeof fetch);
		expect(fetcher).toHaveBeenCalledWith('/api/coach/question', expect.anything());
		const body = JSON.parse((fetcher.mock.calls[0][1] as RequestInit).body as string);
		expect(body.previous_analysis_report).toEqual(analysisReport);
		expect(body.user_question).toBe('Explain simpler');
	});

	it('builds deterministic evidence chips from structured facts', () => {
		const labels = buildEvidenceChips(analysisReport).map(chip => chip.label);
		expect(labels).toContain('Mistake');
		expect(labels).toContain('+0.30 → -0.80');
		expect(labels).toContain('Allows pawn break');
		expect(labels).toContain('...d4');
		expect(labels).toContain('Best: c4');
		expect(labels).toContain('High confidence');
		expect(labels).toContain('Positional');
	});

	it('normalizes answer metadata and key line defensively', () => {
		const answer = normalizeCoachResponse({
			question_type: 'why_move_bad', answer: 'h3 is slow.', report: analysisReport,
			analysis_report: analysisReport, evidence: [], confidence: .86
		});
		expect(answer.keyLine).toEqual(['h3', 'd4', 'exd4', 'cxd4', 'Ne2', 'e5']);
		expect(formatKeyLine(answer.keyLine)).toBe('1. h3 d4 2. exd4 cxd4 3. Ne2 e5');
		expect(answer.bestMove).toBe('c4');
		expect(answer.suggestions).toContain('Explain simpler');
	});

	it('surfaces low confidence as uncertainty', () => {
		const answer = normalizeCoachResponse({
			question_type: 'why_best_move', answer: 'Subtle.',
			report: { best_move: 'Nf3', best_move_purpose: { type: 'unclear_engine_preference', confidence: .35 } },
			evidence: [], confidence: .35
		});
		expect(confidenceLabel(answer.confidence)).toBe('Low confidence');
		expect(answer.chips.map(chip => chip.label)).toContain('Low confidence');
	});

	it('keeps illegal candidate status available for a clean UI message', () => {
		const answer = normalizeCoachResponse({
			question_type: 'why_not_candidate', answer: 'raw backend wording',
			report: { candidate_move: 'e5', classification: 'illegal', selected_cause: { type: 'illegal_move', confidence: 1 } },
			evidence: [], confidence: 1
		});
		expect(answer.report.classification).toBe('illegal');
	});

	it('provides contextual buttons that route through the same question sender', () => {
		expect(suggestedFollowUps('why_not_candidate', {})).toEqual([
			'Show the refutation', 'Is it playable?', 'What should I play instead?', 'Explain simpler'
		]);
	});
});

describe('knowledge chips (milestone 13)', () => {
	it('renders tablebase, opening, and principle chips from knowledge evidence', () => {
		const report = {
			knowledge: {
				tablebase: { available: true, result: 'draw', confidence: 1 },
				opening: { available: true, name: 'Petrov Defense', status: 'book_move' },
				opening_principles: { principle_flags: ['early queen move'] }
			}
		};
		const labels = knowledgeChips(report).map((c) => c.label);
		expect(labels).toContain('Tablebase: draw');
		expect(labels).toContain('Opening: Petrov Defense');
		expect(labels).toContain('Book move');
		expect(labels).toContain('Opening principle: early queen move');
		expect(knowledgeChips(report).every((c) => c.kind === 'knowledge')).toBe(true);
	});

	it('renders nothing for unavailable or missing knowledge', () => {
		expect(knowledgeChips({})).toEqual([]);
		expect(knowledgeChips({ knowledge: { tablebase: { available: false, reason: 'not_configured' } } })).toEqual([]);
		expect(knowledgeChips({ knowledge: { tablebase: 'junk', opening: 42, opening_principles: null } })).toEqual([]);
	});

	it('marks early deviations and reads knowledge from nested analysis_report', () => {
		const report = {
			analysis_report: {
				knowledge: { opening: { available: true, name: 'Italian Game', status: 'early_deviation' } }
			}
		};
		const labels = knowledgeChips(report).map((c) => c.label);
		expect(labels).toContain('Opening: Italian Game');
		expect(labels).toContain('Early deviation');
	});

	it('includes knowledge chips in the evidence chip row', () => {
		const chips = buildEvidenceChips({
			classification: 'mistake',
			knowledge: { tablebase: { available: true, result: 'win' } }
		});
		expect(chips.some((c) => c.kind === 'knowledge' && c.label === 'Tablebase: winning')).toBe(true);
	});
});
