import { describe, it, expect } from 'vitest';
import { nextPackDrill, nextPackHref, packDrillHref, packDrillIdFrom, packGameMoveNote, rematchWarmupHref, warmupTargetFrom } from './play';
import type { PackDrill, TrainingPack } from './types';

const FEN = '8/8/8/4k3/8/8/4P3/4K3 w - - 0 1';
const meta = { source: 'focus' as const, category: 'pawn' as const };

const drills: PackDrill[] = [
  { kind: 'judge', id: 'judge-12', fen: FEN, uci: 'e2e4', san: 'e4', isSafe: true, refutationUci: null, explanation: '', meta },
  { kind: 'convert', id: 'game:https://lichess.org/abc#80', fen: FEN, preFen: null, moveCap: 24, meta },
  { kind: 'solve', id: 'solve-7', fen: FEN, steps: [], orientation: 'white', meta },
];

function pack(results: TrainingPack['results'] = {}): Pick<TrainingPack, 'drills' | 'results'> {
  return { drills, results };
}

describe('pack play routing', () => {
  it('sends each kind to its home mode, puzzle rush to /train', () => {
    expect(packDrillHref(drills[0])).toBe('/safe-or-blunder?pack=current&drill=judge-12');
    expect(packDrillHref(drills[1])).toBe(`/convert-it?pack=current&drill=${encodeURIComponent(drills[1].id)}`);
    expect(packDrillHref(drills[2])).toBe('/train?pack=current&drill=solve-7');
  });

  it('continues at the first unplayed drill, then the finish screen', () => {
    const at = new Date().toISOString();
    expect(nextPackDrill(pack())?.id).toBe('judge-12');
    expect(nextPackDrill(pack({ 'judge-12': { correct: false, at } }))?.id).toBe(drills[1].id);
    const all = Object.fromEntries(drills.map((d) => [d.id, { correct: true, at }]));
    expect(nextPackDrill(pack(all))).toBeNull();
    expect(nextPackHref(pack(all))).toBe('/pack');
  });

  it('skips a rematch lost recently, and returns to it once it has rested', () => {
    const game: PackDrill = { ...drills[1], meta: { source: 'game', category: 'rook' } };
    const p = { drills: [game], results: { [game.id]: { correct: false, at: '2026-10-11T12:00:00Z' } } };
    expect(nextPackDrill(p, new Date('2026-10-11T13:00:00Z'))).toBeNull();
    expect(nextPackDrill(p, new Date('2026-10-13T13:00:00Z'))?.id).toBe(game.id);
  });

  it('warms up in the rematch ending, then hands over to the rematch only', () => {
    const game: PackDrill = { ...drills[1], meta: { source: 'game', category: 'rook' } };
    const url = new URL(`https://x.test${rematchWarmupHref(game)}`);
    expect(url.pathname).toBe('/train');
    expect(url.searchParams.get('category')).toBe('rook');
    expect(warmupTargetFrom(url)).toBe(packDrillHref(game));
    expect(warmupTargetFrom(new URL('https://x.test/train?warmup=https://evil.test'))).toBeNull();
    expect(warmupTargetFrom(new URL('https://x.test/train?warmup=%2F%2Fevil.test'))).toBeNull();
  });

  it('round-trips the drill id through the URL', () => {
    const url = new URL(`https://x.test${packDrillHref(drills[1])}`);
    expect(packDrillIdFrom(url)).toBe(drills[1].id);
    expect(packDrillIdFrom(new URL('https://x.test/convert-it?drill=a'))).toBeNull();
  });

  it('describes the move played in the game', () => {
    const game: PackDrill = { ...drills[1], meta: { source: 'game', category: 'rook', playedSan: 'Rd1', bestSan: 'Kf2' } };
    expect(packGameMoveNote(game)).toBe('In your game you played Rd1, and Kf2 kept it.');
    expect(packGameMoveNote(drills[1])).toBeNull();
  });
});
