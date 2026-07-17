/** Milestone 14G — golden report normalization/rendering evals.
 *  Backend-shaped report fixtures pushed through the real normalizers, so a
 *  contract drift between backend reports and frontend rendering fails here
 *  before it crashes the page. */

import { describe, expect, it } from 'vitest';
import { buildEvidenceChips, knowledgeChips, normalizeCoachResponse } from './coachExperience';

const fullKnowledgeReport = {
	played_move: 'Kf3',
	side: 'white',
	classification: 'ok',
	eval_before: { raw: '0.00', cp: 0 },
	eval_after: { raw: '0.00', cp: 0 },
	best_move: 'Kf3',
	played_refutation: ['Ke5'],
	validated_cause: { type: 'unclear_engine_preference', summary: 'Subtle.', confidence: 0.35 },
	knowledge: {
		tablebase: { available: true, result: 'draw', wdl: 0, dtz: 0, confidence: 1 },
		opening: { available: true, name: 'Petrov Defense', eco: 'C42', status: 'book_move' },
		opening_principles: { principle_flags: ['early queen move'], confidence: 0.5 }
	}
};

describe('golden: analysis report chips', () => {
	it('full knowledge report renders tablebase/opening/principle chips', () => {
		const labels = knowledgeChips(fullKnowledgeReport).map((c) => c.label);
		expect(labels).toContain('Tablebase: draw');
		expect(labels).toContain('Opening: Petrov Defense');
		expect(labels).toContain('Book move');
		expect(labels).toContain('Opening principle: early queen move');
	});

	it('low confidence renders the low-confidence chip', () => {
		// Lean report: the chip row caps at 8, so a full knowledge set can crowd
		// the confidence chip out (intended truncation, not a bug).
		const { knowledge, ...lean } = fullKnowledgeReport;
		const labels = buildEvidenceChips(lean).map((c) => c.label);
		expect(labels).toContain('Low confidence');
	});

	it('unavailable providers render no knowledge chips', () => {
		const bare = {
			...fullKnowledgeReport,
			knowledge: {
				tablebase: { available: false, reason: 'not_configured' },
				opening: { available: false, reason: 'unknown_line' },
				opening_principles: null
			}
		};
		expect(knowledgeChips(bare)).toEqual([]);
	});

	it('missing/stale knowledge fields do not crash chip building', () => {
		expect(() => buildEvidenceChips({ classification: 'mistake' })).not.toThrow();
		expect(() => knowledgeChips({ knowledge: 'stale-string' as unknown as object })).not.toThrow();
		expect(() =>
			normalizeCoachResponse({ answer: 'ok', report: { knowledge: { tablebase: 42 } } })
		).not.toThrow();
	});
});

const goldenReviewResponse = {
	game_review_report: {
		game_id: 'golden1',
		result: '1-0',
		summary: 'ok',
		knowledge: { opening: { available: true, name: 'Petrov Defense', eco: 'C42' }, endgame: null },
		metadata: {}
	},
	summary: 'The biggest turning point was 18.h3.',
	critical_moments: [
		{
			id: 'critical_18w',
			ply: 35,
			move_number: 18,
			side: 'white',
			move: 'h3',
			uci: 'h2h3',
			move_label: '18.h3?',
			fen_before: 'fen-before',
			fen_after: 'fen-after',
			classification: 'mistake',
			eval_before: '+0.30',
			eval_after: '-0.80',
			eval_loss_cp: 110,
			selected_cause: { type: 'allows_pawn_break', summary: 'Allows ...d4.', confidence: 0.86 },
			explanation: 'h3 allows the ...d4 break.',
			analysis_report: fullKnowledgeReport,
			theme_tags: ['allows_pawn_break', 'positional']
		}
	],
	themes: [],
	metadata: {
		partial: true,
		partial_reason: 'max_plies_reached',
		capped: true,
		mode: 'balanced',
		cache: { hit: true, created_at: 'x' }
	}
};

