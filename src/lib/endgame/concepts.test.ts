import { describe, expect, it } from 'vitest';
import {
  CONCEPT_INFO,
  CONVERT_CONCEPT,
  HOLD_CONCEPT,
  MATE_CONCEPT,
  asEndgameConcept,
  conceptFromPuzzle,
} from './concepts';

describe('endgame technique diagnosis', () => {
  it('recognises technique-heavy puzzle themes', () => {
    expect(conceptFromPuzzle(['endgame', 'pawnEndgame', 'zugzwang'])).toBe('triangulation');
    expect(conceptFromPuzzle(['endgame', 'rookEndgame', 'advancedPawn'])).toBe('rook-behind-pawn');
    expect(conceptFromPuzzle(['endgame', 'queenRookEndgame'])).toBe('queen-vs-rook');
  });

  it('does not invent a technique for an uninformative puzzle', () => {
    expect(conceptFromPuzzle(['endgame', 'quietMove'])).toBeNull();
  });

  it('maps explicit minigame archetypes to matching courses', () => {
    expect(CONVERT_CONCEPT['rook-pawn-vs-rook']).toBe('lucena');
    expect(HOLD_CONCEPT.philidor_rook_defence).toBe('philidor');
    expect(MATE_CONCEPT.KR).toBe('cutting-off-the-king');
    expect(CONCEPT_INFO.triangulation.courseId).toBe('advanced-pawn-endgames');
  });

  it('rejects unknown client-supplied concepts', () => {
    expect(asEndgameConcept('triangulation')).toBe('triangulation');
    expect(asEndgameConcept('made-up-technique')).toBeNull();
  });
});
