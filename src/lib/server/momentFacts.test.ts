import { describe, expect, it } from 'vitest';
import { extractMomentFacts } from './momentFacts';

describe('extractMomentFacts', () => {
  it('multiplies chess-coach severity components by the lite-scan WDL swing', () => {
    const facts = extractMomentFacts(
      {
        validated_cause: { type: 'hangs_piece', summary: 'x wins the pawn', evidence: [], confidence: 0.9, validated: true },
        thinking_error: {
          type: 'did_not_check_destination_safety',
          summary: 'The move captured on a square without checking what could recapture there.',
          evidence: ['played move is a capture'],
          confidence: 0.92,
          validated: true
        },
        severity: { tactical_clarity: 1.0, trainability: 0.9, position_relevance: 1.0 },
        played_refutation: ['Nxd5']
      },
      30 // win_change_pct
    );
    expect(facts.board_event).toBe('hangs_piece');
    expect(facts.thinking_error).toBe('did_not_check_destination_safety');
    expect(facts.diagnosis_confidence).toBe(0.92);
    expect(facts.severity).toBeCloseTo(0.3 * 1.0 * 0.9 * 1.0, 6);
    expect(facts.verified_refutation).toEqual(['Nxd5']);
  });

  it('handles a missing analysis report without throwing', () => {
    const facts = extractMomentFacts(null, 10);
    expect(facts.board_event).toBeNull();
    expect(facts.thinking_error).toBeNull();
    expect(facts.severity).toBeNull();
    expect(facts.evidence).toEqual([]);
  });

  it('clamps win_change_pct outside 0-100 before multiplying', () => {
    const facts = extractMomentFacts(
      {
        validated_cause: { type: 'x', summary: '', evidence: [], confidence: 0.5, validated: true },
        thinking_error: { type: 'x', summary: '', evidence: [], confidence: 0.5, validated: true },
        severity: { tactical_clarity: 1, trainability: 1, position_relevance: 1 }
      },
      250
    );
    expect(facts.severity).toBe(1);
  });
});
