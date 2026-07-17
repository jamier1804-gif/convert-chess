import { describe, expect, it } from 'vitest';
import { aggregatePatterns, type PatternMomentRow } from './patternAggregation';

const NOW = new Date('2026-07-12T00:00:00Z').getTime();

function row(overrides: Partial<PatternMomentRow>): PatternMomentRow {
  return {
    id: 'm1',
    board_event: 'hangs_piece',
    board_event_summary: 'x',
    thinking_error: 'did_not_check_destination_safety',
    thinking_error_summary: 'The move captured on a square without checking what could recapture there.',
    diagnosis_confidence: 0.9,
    severity: 0.5,
    created_at: '2026-07-01T00:00:00Z',
    ...overrides
  };
}

describe('aggregatePatterns', () => {
  it('groups moments by (board_event, thinking_error)', () => {
    const patterns = aggregatePatterns(
      [
        row({ id: 'a' }),
        row({ id: 'b' }),
        row({ id: 'c', board_event: 'allows_fork', thinking_error: 'did_not_scan_forcing_moves' })
      ],
      NOW
    );
    expect(patterns).toHaveLength(2);
    const destinationSafety = patterns.find((p) => p.thinkingError === 'did_not_check_destination_safety');
    expect(destinationSafety?.occurrenceCount).toBe(2);
  });

  it('skips moments without a computed board_event/thinking_error', () => {
    const patterns = aggregatePatterns([row({ board_event: null }), row({ thinking_error: null })], NOW);
    expect(patterns).toHaveLength(0);
  });

  it('ranks by weightedPatternScore, favouring frequent + severe + recent patterns', () => {
    const patterns = aggregatePatterns(
      [
        // Frequent, severe, recent.
        row({ id: 'a', severity: 0.9, created_at: '2026-07-11T00:00:00Z' }),
        row({ id: 'b', severity: 0.9, created_at: '2026-07-10T00:00:00Z' }),
        row({ id: 'c', severity: 0.9, created_at: '2026-07-09T00:00:00Z' }),
        // Single, old, low-confidence — should rank lower.
        row({
          id: 'd',
          board_event: 'unclear_engine_preference',
          thinking_error: 'failed_to_reassess',
          diagnosis_confidence: 0.35,
          severity: 0.1,
          created_at: '2024-01-01T00:00:00Z'
        })
      ],
      NOW
    );
    expect(patterns[0].thinkingError).toBe('did_not_check_destination_safety');
    expect(patterns[0].weightedPatternScore).toBeGreaterThan(patterns[1].weightedPatternScore);
  });

  it('picks the top-3 highest-severity moments as examples', () => {
    const patterns = aggregatePatterns(
      [
        row({ id: 'low', severity: 0.1 }),
        row({ id: 'high', severity: 0.9 }),
        row({ id: 'mid', severity: 0.5 }),
        row({ id: 'mid2', severity: 0.4 })
      ],
      NOW
    );
    expect(patterns[0].exampleMomentIds).toEqual(['high', 'mid', 'mid2']);
  });
});
