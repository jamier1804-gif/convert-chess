// Post-deletion shim.
//
// Part of the removed AI-coach architecture. The game-review page still imports
// these to support clicking the highlighted squares/moves ("chips") inside a
// coach message to snap the board to that point in a line. With the coach
// removed, that interaction is inert; this shim keeps the page compiling and
// loading. Rebuild alongside the new coach UI when chip-driven replay returns.

/** A clickable token parsed out of a coach message (a square or a move). */
export interface ChipToken {
	kind: 'sq' | 'move';
	value: string;
	role?: string;
}

/** Result for a single chip: how confidently it maps onto a given line. */
export interface ChipWalkResult {
	confidence: string;
	ply: number;
	arrow: { orig: string; dest?: string; brush: string } | null;
}

/**
 * Map each chip token onto a concrete ply of a line.
 *
 * The original walked the SAN line to resolve each chip to a board position.
 * That logic was part of the deleted coach layer, so this shim returns no
 * matches — clicking a chip simply does nothing until the feature is rebuilt.
 */
export function walkChipsAgainstLine(
	_tokens: ChipToken[],
	_startFen: string,
	_sans: string[],
	_userColor: string,
): Array<ChipWalkResult | undefined> {
	return [];
}
