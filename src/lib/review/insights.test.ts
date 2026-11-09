import { describe, expect, it } from 'vitest';
import { buildInsights, outcomeOf, tallyMissed, weakestPhase, workOn, type GameSummary } from './insights';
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

describe('missed tactics', () => {
  const game = (id: string) => ({ platform: 'lichess', id, url: '', speed: 'blitz', rated: true, pgn: '', white: 'me', black: 'them', winner: 'white', playedAt: '2026-11-01T00:00:00Z', termination: 'resignation' } as never);
  it('counts the patterns the engine\'s better moves were, most often first', () => {
    const summaries = new Map<string, GameSummary>([
      ['lichess:a', { moves: [['blunder', 30, 'middlegame', 'fork'], ['best', 0, 'endgame'], ['mistake', 12, 'middlegame', 'pin']] }],
      ['lichess:b', { moves: [['blunder', 25, 'opening', 'fork'], ['good', 1, 'endgame']] }],
    ]);
    const { missed } = buildInsights([game('a'), game('b')], 'me', summaries);
    expect(missed.map((m) => [m.id, m.count])).toEqual([['fork', 2], ['pin', 1]]);
    expect(missed[0].href).toBe('/learn/tactics/forks/knight-forks');
  });

  it('ignores a pattern name it does not know, so an old or corrupt cache cannot break the page', () => {
    const summaries = new Map<string, GameSummary>([['lichess:a', { moves: [['blunder', 30, 'middlegame', 'nonsense' as never]] }]]);
    expect(buildInsights([game('a')], 'me', summaries).missed).toEqual([]);
  });
});


describe('workOn (what one game says to work on)', () => {
  const costly = (...ids: Array<NonNullable<GameSummary['moves'][number][3]>>): GameSummary => ({ moves: ids.map((id) => ['blunder', 30, 'middlegame', id]) });

  it('names a missed tactic after a single miss', () => {
    expect(workOn(tallyMissed([costly('fork')])).map((w) => w.id)).toEqual(['fork']);
  });
  it('does not turn one slip in the opening or an ending into a recommendation', () => {
    expect(workOn(tallyMissed([costly('opening-principles')]))).toEqual([]);
    expect(workOn(tallyMissed([costly('ending-rook')]))).toEqual([]);
  });
  it('does once the same phase cost two moves', () => {
    expect(workOn(tallyMissed([costly('opening-principles', 'opening-principles')])).map((w) => w.id)).toEqual(['opening-principles']);
  });
  it('puts tactics before areas, then the most frequent, and shows at most two', () => {
    const tally = tallyMissed([costly('opening-principles', 'opening-principles', 'opening-principles', 'pin', 'fork', 'fork')]);
    expect(workOn(tally).map((w) => w.id)).toEqual(['fork', 'pin']);
  });
});
