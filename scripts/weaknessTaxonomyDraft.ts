// Phase 0 (diagnosis "weakness profile" revamp) — DRAFT, throwaway mapping from
// the existing (board_event, thinking_error) evidence pair to a candidate
// canonical weakness_type. This is deliberately NOT the real
// src/lib/server/weaknessTaxonomy.ts module Phase 1 will build — it exists
// only to bucket real diagnosed moments for human-labeled precision review
// (see scripts/sample-for-labeling.ts and scripts/score-taxonomy.ts).
//
// Coverage is intentionally partial: some of the product spec's ~10 primary
// weakness types (loose_pieces as a standalone case, endgame_technique) have
// no detector behind them yet in chess-coach's thinking_error.py — those
// moments map to `null` here rather than being force-fit into a
// near-enough bucket. That gap is itself a Phase 0 finding, not a bug.

export const TAXONOMY_DRAFT_VERSION = 'v0-draft';

export const WEAKNESS_TYPES = [
  'missed_opponent_threats',
  'unsafe_destination_squares',
  'moving_defenders',
  'unsafe_captures',
  'calculation_stopped_too_early',
  'king_safety_lapses',
  'miscounted_exchanges',
  'basic_tactical_blindness'
  // 'loose_pieces' and 'endgame_technique' — no classifier coverage yet, see header.
] as const;
export type WeaknessType = (typeof WEAKNESS_TYPES)[number];

export interface MappingInput {
  boardEvent: string | null;
  thinkingError: string | null;
  evidence: string[];
}

export interface MappingResult {
  weaknessType: WeaknessType | null;
  reason: string;
}

export function mapToWeaknessTypeDraft(input: MappingInput): MappingResult {
  const { boardEvent, thinkingError, evidence } = input;
  if (!boardEvent || !thinkingError) {
    return { weaknessType: null, reason: 'not yet diagnosed (no board_event/thinking_error)' };
  }

  // board_event is the more specific signal for these two — a thinking_error
  // like did_not_scan_forcing_moves is far broader than "this walked into
  // mate" or "this weakened the king," so check board_event first.
  if (boardEvent === 'allows_mate' || boardEvent === 'worsens_king_safety') {
    return { weaknessType: 'king_safety_lapses', reason: `board_event=${boardEvent}` };
  }
  if (boardEvent === 'allows_fork') {
    return { weaknessType: 'basic_tactical_blindness', reason: `board_event=${boardEvent}` };
  }

  switch (thinkingError) {
    case 'did_not_scan_forcing_moves':
      return { weaknessType: 'missed_opponent_threats', reason: `thinking_error=${thinkingError}` };
    case 'did_not_check_destination_safety': {
      const wasCapture = evidence.some((e) => e.includes('played move was itself a capture'));
      return wasCapture
        ? { weaknessType: 'unsafe_captures', reason: `thinking_error=${thinkingError}, played move was a capture` }
        : { weaknessType: 'unsafe_destination_squares', reason: `thinking_error=${thinkingError}, non-capture` };
    }
    case 'forgot_piece_responsibility':
      return { weaknessType: 'moving_defenders', reason: `thinking_error=${thinkingError}` };
    case 'misjudged_exchange':
      return { weaknessType: 'miscounted_exchanges', reason: `thinking_error=${thinkingError}` };
    case 'stopped_too_early':
      return { weaknessType: 'calculation_stopped_too_early', reason: `thinking_error=${thinkingError}` };
    case 'failed_to_reassess':
    default:
      return {
        weaknessType: null,
        reason: `thinking_error=${thinkingError} has no v0-draft mapping (low-confidence catch-all)`
      };
  }
}
