/** Developer-only narration/cost debug formatting (Milestone 16).
 *  Everything is defensive: missing or malformed fields simply yield no line.
 *  Gated in the UI behind dev mode / VITE_COACH_DEBUG_NARRATION. */

export type NarrationMeta = Record<string, unknown> | null | undefined;

function num(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function str(value: unknown): string | null {
	return typeof value === 'string' && value ? value : null;
}

export function formatCostUsd(value: unknown): string | null {
	const cost = num(value);
	if (cost === null) return null;
	return `$${cost.toFixed(6)}`;
}

/** Lines for one narration outcome (move explanation, follow-up, summary). */
export function narrationDebugLines(narration: NarrationMeta): string[] {
	if (!narration || typeof narration !== 'object') return [];
	const lines: string[] = [];
	const source = str(narration.source);
	if (source) lines.push(`Source: ${source}`);
	const model = str(narration.model);
	if (model) lines.push(`Model: ${model}`);
	if (narration.cache_hit === true) lines.push('Cache hit: yes');
	const fallback = str(narration.fallback_reason);
	if (fallback) lines.push(`Fallback: ${fallback}`);
	const inTok = num(narration.input_tokens);
	const outTok = num(narration.output_tokens);
	if (inTok !== null || outTok !== null) lines.push(`Tokens: ${inTok ?? '?'} in / ${outTok ?? '?'} out`);
	const cost = formatCostUsd(narration.estimated_cost_usd);
	if (cost) lines.push(`Est. cost: ${cost}`);
	return lines;
}

/** Lines for a whole game review's aggregated narration usage. */
