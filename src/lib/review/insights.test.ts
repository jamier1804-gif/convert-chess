import { describe, expect, it } from 'vitest';
import { buildInsights, outcomeOf, weakestPhase, type GameSummary } from './insights';
import type { RawGame } from './types';

const game = (id: string, over: Partial<RawGame> = {}): RawGame => ({
  platform: 'lichess', id, url: '', speed: 'blitz', rated: true, pgn: '',
  white: 'me', black: 'them', winner: 'white', playedAt: '2026-10-05T10:00:00Z', termination: 'checkmate', ...over,
});

describe('insights', () => {
  it('reads the outcome from the player’s side', () => {
    expect(outcomeOf(game('a'), 'me')).toBe('win');
    expect(outcomeOf(game('a'), 'them')).toBe('loss');
    expect(outcomeOf(game('a', { winner: null }), 'me')).toBe('draw');
  });

  it('counts results, endings and months without any engine data', () => {
    const i = buildInsights(
      [game('a'), game('b', { winner: 'black', termination: 'resignation', playedAt: '2026-11-01T10:00:00Z' }), game('c', { winner: null, termination: 'repetition' })],
      'me', new Map(),
    );
    expect(i.outcomes).toEqual({ win: 1, draw: 1, loss: 1 });
    expect(i.endings.loss.resignation).toBe(1);
    expect(i.byMonth).toEqual([{ month: '2026-10', games: 2 }, { month: '2026-11', games: 1 }]);
    expect(i.analysed).toBe(0);
    expect(i.accuracy).toBeNull();
  });

  it('aggregates accuracy, phases and move quality from summaries', () => {
    const s: GameSummary = { moves: [['best', 0, 'opening'], ['blunder', 40, 'middlegame'], ['best', 0, 'endgame']] };
    const i = buildInsights([game('a')], 'me', new Map([['lichess:a', s]]));
    expect(i.analysed).toBe(1);
    expect(i.quality.blunder).toBe(1);
    expect(i.phases.middlegame.accuracy!).toBeLessThan(i.phases.opening.accuracy!);
    expect(i.phases.endgame.endedHere).toBe(1);
    expect(i.accuracyByOutcome.win).toBeCloseTo(i.accuracy!);
  });

  it('only names a weakest phase with enough moves to say', () => {
    const few = buildInsights([game('a')], 'me', new Map([['lichess:a', { moves: [['blunder', 40, 'middlegame'], ['best', 0, 'opening']] }]]));
    expect(weakestPhase(few)).toBeNull();
  });
});
