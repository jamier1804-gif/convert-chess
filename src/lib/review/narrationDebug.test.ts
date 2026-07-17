import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { formatCostUsd, narrationDebugLines } from './narrationDebug';
import { normalizeCoachResponse } from './coachExperience';

describe('narration debug lines', () => {
	it('renders source, model, cache, cost, and tokens defensively', () => {
		const lines = narrationDebugLines({
			source: 'openai_polished',
			model: 'gpt-4.1-nano',
			cache_hit: true,
			fallback_reason: null,
			input_tokens: 52,
			output_tokens: 31,
			estimated_cost_usd: 0.0000176
		});
		expect(lines).toContain('Source: openai_polished');
		expect(lines).toContain('Model: gpt-4.1-nano');
		expect(lines).toContain('Cache hit: yes');
		expect(lines).toContain('Tokens: 52 in / 31 out');
		expect(lines).toContain('Est. cost: $0.000018');
		expect(lines.some((l) => l.startsWith('Fallback'))).toBe(false);
	});

	it('shows budget exceeded and other fallback reasons', () => {
		const lines = narrationDebugLines({ source: 'template', fallback_reason: 'budget_exceeded' });
		expect(lines).toContain('Fallback: budget_exceeded');
		expect(narrationDebugLines({ source: 'openai_fallback', fallback_reason: 'quota_error' })).toContain(
			'Fallback: quota_error'
		);
	});

	it('handles missing, null, and malformed input without crashing', () => {
		expect(narrationDebugLines(null)).toEqual([]);
		expect(narrationDebugLines(undefined)).toEqual([]);
		expect(narrationDebugLines({} as Record<string, unknown>)).toEqual([]);
		expect(narrationDebugLines({ source: 42, estimated_cost_usd: 'lots' } as any)).toEqual([]);
		expect(formatCostUsd('junk')).toBeNull();
		expect(formatCostUsd(null)).toBeNull();
	});

});

describe('narration metadata normalization', () => {
	it('passes narration through the coach question normalizer', () => {
		const normalized = normalizeCoachResponse({
			question_type: 'why_move_bad',
			answer: 'ok',
			report: {},
			evidence: [],
			confidence: 0.9,
			narration: { source: 'template', fallback_reason: null }
		});
		expect(normalized.narration).toEqual({ source: 'template', fallback_reason: null });
		expect(normalizeCoachResponse({ answer: 'ok' }).narration).toBeNull();
	});

});

describe('debug panel page wiring (source-level)', () => {
	const page = readFileSync('src/routes/my-blunders/+page.svelte', 'utf8');

	it('is gated behind the dev/env flag, default off in production', () => {
		expect(page).toContain("import.meta.env.VITE_COACH_DEBUG_NARRATION === 'true'");
		// Every debug details block checks the flag before rendering.
		const blocks = page.match(/narration-debug/g) ?? [];
		expect(blocks.length).toBeGreaterThanOrEqual(2);
		expect(page.match(/narrationDebugEnabled && /g)?.length).toBeGreaterThanOrEqual(2);
	});

	it('renders narration debug in the verified explanation and chat', () => {
		expect(page).toContain('narrationDebugLines(verified.narration)');
		expect(page).toContain('narrationDebugLines(msg.narration)');
	});
});
