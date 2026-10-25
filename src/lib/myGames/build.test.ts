import { describe, it, expect } from 'vitest';
import type { ReplayableEndgame } from '$lib/import/types';
import {
  gamePositionFrom,
  mergeResult,
  nextGamePosition,
  pickWeakness,
  positionSource,
  positionState,
  selectFreeDailyTraining,
  selectPositions,
  selectFreeGameSample,
  unbeatenPositions,
} from './build';
import { isGamePosition, validateGamePositions } from './validate';
import { MAX_GAME_POSITIONS, RETRY_HOURS, type GamePosition, type MyGames } from './types';

const FEN = '8/8/8/4k3/8/8/4P3/4K3 w - - 0 1';

function pos(id: string, opts: Partial<GamePosition> & { playedAt?: string; result?: 'win' | 'draw' | 'loss' } = {}): GamePosition {
  return {
    kind: opts.kind ?? 'convert',
    id,
    fen: FEN,
    preFen: null,
    openingUci: null,
    moveCap: 24,
    meta: { source: 'game', category: 'pawn', playedAt: opts.playedAt ?? null, originalResult: opts.result ?? 'loss' },
  };
}

function games(positions: GamePosition[], results: MyGames['results'] = {}): MyGames {
  return {
    id: 'scan', scannedAt: '2026-10-01T00:00:00.000Z', account: null,
    reportPositions: positions, positions, results,
    trainingAllowance: { used: 0, limit: null, remaining: null, resetAt: null },
  };
}

describe('pickWeakness', () => {
  it('picks the most common category, ties to the earlier one', () => {
    expect(pickWeakness(['rook', 'pawn', 'rook'])).toBe('rook');
    expect(pickWeakness(['rook', 'pawn'])).toBe('pawn');
    expect(pickWeakness([], 'minor')).toBe('minor');
  });
});

describe('gamePositionFrom', () => {
  const base: ReplayableEndgame = {
    fen: '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1',
    fenBefore: '8/8/8/3k4/8/4K3/4P3/8 b - - 0 1',
    lastMoveUci: 'd5e5',
    lastMoveSan: 'Ke5',
    moveNumber: 40,
    ply: 79,
    platform: 'lichess',
    category: 'pawn',
    target: 'win',
    blunderUci: 'e2e4',
    blunderSan: 'e4',
    bestMoveSan: 'Kd3',
    bestLineSan: ['Kd3', 'Kd5', 'Kc3'],
    playerColor: 'white',
    originalResult: 'draw',
    originalPlies: 20,
    tier: 'lost',
    sourceUrl: 'https://lichess.org/abc',
    speed: 'blitz',
    playedAt: '2026-08-18T18:00:00.000Z',
    opponent: 'xay',
  };

  it('makes a convert position that opens with the opponent’s real move', () => {
    const d = gamePositionFrom(base)!;
    expect(d.kind).toBe('convert');
    expect(d.openingUci).toBe('d5e5');
    expect(d.preFen).toBe(base.fenBefore);
    expect(d.meta).toMatchObject({ source: 'game', playedSan: 'e4', bestSan: 'Kd3', bestLineSan: ['Kd3', 'Kd5', 'Kc3'], opponent: 'xay', originalResult: 'draw' });
    expect(isGamePosition(d)).toBe(true);
  });

  it('makes a hold position from a tablebase draw', () => {
    expect(gamePositionFrom({ ...base, target: 'draw' })!.kind).toBe('hold');
  });

  it('skips a scan hit with no target', () => {
    expect(gamePositionFrom({ ...base, target: undefined })).toBeNull();
  });

  it('drops an opening move that is illegal before the position', () => {
    const d = gamePositionFrom({ ...base, lastMoveUci: 'a1a8' })!;
    expect(d.preFen).toBeNull();
    expect(d.openingUci).toBeNull();
  });

  it('describes where it came from', () => {
    const d = gamePositionFrom(base)!;
    expect(positionSource(d)).toMatch(/^Your blitz game vs xay, /);
  });
});

describe('selectPositions', () => {
  it('puts the costliest slips first, then the newest games, one per id', () => {
    const drawn = pos('drawn', { result: 'draw', playedAt: '2026-10-05T00:00:00Z' });
    const lostOld = pos('lost-old', { result: 'loss', playedAt: '2026-09-01T00:00:00Z' });
    const lostNew = pos('lost-new', { result: 'loss', playedAt: '2026-10-01T00:00:00Z' });
    const out = selectPositions([lostOld], [drawn, lostNew, lostOld]);
    expect(out.map((d) => d.id)).toEqual(['lost-new', 'lost-old', 'drawn']);
  });

  it('caps the list', () => {
    const many = Array.from({ length: MAX_GAME_POSITIONS + 5 }, (_, i) => pos(`p${i}`));
    expect(selectPositions([], many)).toHaveLength(MAX_GAME_POSITIONS);
  });

  it('carries only unbeaten positions from the last scan', () => {
    const prev = games([pos('a'), pos('b')], { a: { correct: true, at: '2026-10-01T00:00:00Z' } });
    expect(unbeatenPositions(prev).map((d) => d.id)).toEqual(['b']);
    expect(unbeatenPositions(null)).toEqual([]);
  });
});

describe('selectFreeGameSample', () => {
  it('prefers the newest missed win over a newer missed draw', () => {
    const draw = pos('draw', { kind: 'hold', playedAt: '2026-10-10T00:00:00Z' });
    const oldWin = pos('old-win', { kind: 'convert', playedAt: '2026-10-01T00:00:00Z' });
    const newWin = pos('new-win', { kind: 'convert', playedAt: '2026-10-05T00:00:00Z' });
    expect(selectFreeGameSample([draw, oldWin, newWin])?.id).toBe('new-win');
    expect(selectFreeGameSample([draw])?.id).toBe('draw');
    expect(selectFreeGameSample([])).toBeNull();
  });
});

describe('selectFreeDailyTraining', () => {
  const report = Array.from({ length: 8 }, (_, index) => pos(`p${index}`));
  const day = new Date('2026-10-25T12:00:00Z');

  it('offers three stable report positions per UTC day', () => {
    const first = selectFreeDailyTraining(report, 0, day);
    expect(first).toHaveLength(3);
    expect(selectFreeDailyTraining(report, 0, day).map((p) => p.id)).toEqual(first.map((p) => p.id));
  });

  it('advances through the daily allowance as positions are used', () => {
    const all = selectFreeDailyTraining(report, 0, day);
    const results = { [all[0].id]: { correct: true, at: day.toISOString() } };
    const remaining = selectFreeDailyTraining(report, 1, day, 3, results);
    expect(remaining).toHaveLength(2);
    expect(remaining.some((position) => position.id === all[0].id)).toBe(false);
    expect(selectFreeDailyTraining(report, 3, day)).toEqual([]);
  });

  it('rotates the report on the next UTC day', () => {
    const tomorrow = new Date('2026-10-26T12:00:00Z');
    expect(selectFreeDailyTraining(report, 0, tomorrow).map((p) => p.id))
      .not.toEqual(selectFreeDailyTraining(report, 0, day).map((p) => p.id));
  });
});

describe('results', () => {
  const now = new Date('2026-10-11T12:00:00Z');

  it('counts attempts until beaten, then stays beaten', () => {
    const lost = mergeResult(undefined, false, now);
    expect(lost).toMatchObject({ correct: false, attempts: 1 });
    const won = mergeResult(lost, true, now);
    expect(won).toMatchObject({ correct: true, attempts: 2 });
    expect(mergeResult(won, false, now)).toBe(won);
  });

  it('rests a slipped position before it comes back', () => {
    const at = new Date(now.getTime() - 2 * 3_600_000).toISOString();
    expect(positionState(undefined, now)).toBe('open');
    expect(positionState({ correct: true, at }, now)).toBe('beaten');
    expect(positionState({ correct: false, at }, now)).toBe('resting');
    const later = new Date(now.getTime() + RETRY_HOURS * 3_600_000);
    expect(positionState({ correct: false, at }, later)).toBe('open');
  });
});

describe('nextGamePosition', () => {
  const now = new Date('2026-10-11T12:00:00Z');

  it('picks an open position of the mode’s kind, untried first', () => {
    const g = games(
      [pos('tried'), pos('hold', { kind: 'hold' }), pos('fresh'), pos('beaten')],
      {
        tried: { correct: false, at: '2026-10-01T00:00:00Z' },
        beaten: { correct: true, at: '2026-10-01T00:00:00Z' },
      },
    );
    expect(nextGamePosition(g, 'convert', now)?.id).toBe('fresh');
    expect(nextGamePosition(g, 'hold', now)?.id).toBe('hold');
  });

  it('returns null when nothing is open', () => {
    const g = games([pos('a')], { a: { correct: false, at: now.toISOString() } });
    expect(nextGamePosition(g, 'convert', now)).toBeNull();
    expect(nextGamePosition(null, 'convert', now)).toBeNull();
  });
});

describe('validateGamePositions', () => {
  it('accepts a valid list, including an empty one', () => {
    expect(validateGamePositions([pos('a'), pos('b', { kind: 'hold' })])).toHaveLength(2);
    expect(validateGamePositions([])).toEqual([]);
  });

  it('rejects other drill kinds, duplicates, bad FENs and oversize lists', () => {
    expect(validateGamePositions([{ ...pos('a'), kind: 'judge' }])).toBeNull();
    expect(validateGamePositions([pos('a'), pos('a')])).toBeNull();
    expect(validateGamePositions([{ ...pos('a'), fen: 'nope' }])).toBeNull();
    expect(validateGamePositions([{ ...pos('a'), meta: { ...pos('a').meta, source: 'site' } }])).toBeNull();
    expect(validateGamePositions(Array.from({ length: MAX_GAME_POSITIONS + 1 }, (_, i) => pos(`p${i}`)))).toBeNull();
    expect(validateGamePositions('x')).toBeNull();
  });
});
