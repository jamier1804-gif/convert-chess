// Post-deletion shim.
//
// The old AI-coach "facts document" architecture was removed for a clean-slate
// rebuild (the new coach lives in the separate Python backend, chess-coach/).
// The game-review page (my-blunders/+page.svelte) still imports a few small,
// coach-adjacent helpers from here, so this module restores just those exports
// with safe, minimal behaviour to keep the page loading. Replace as the new
// review logic is built.

/** One move in a principal variation, as consumed by the review page. */
export interface PvMove {
	move: string;
	eval: string;
	material_delta: string;
	in_check: boolean;
	captured_piece: string | null;
}

/** Per-move "moment" payload attached to each reviewed move. Loose by design —
 *  the old rich shape is gone; the page only stores/reads it opaquely now. */
export interface MomentData {
	[key: string]: unknown;
}

/**
 * Whether a move is a (material-losing) sacrifice.
 *
 * The original implementation ran a static-exchange evaluation. That lived in
 * the deleted coach layer, so this shim conservatively reports "not a sacrifice".
 * Effect: sacrifices are no longer auto-promoted to the "brilliant" class — every
 * other move classification is unaffected. All call sites are wrapped in try/catch.
 */
export function isMoveSacrifice(_fen: string, _san: string): { isSacrifice: boolean } {
	return { isSacrifice: false };
}
