import { describe, it, expect } from 'vitest';
import type { ReplayableEndgame } from '$lib/import/types';
import {
  carryOverDrills,
  diagnoseFocus,
  describeWhen,
  formatPoints,
  freshRematch,
  gameDrillFrom,
  isFreeRefreshLocked,
  isPackExpired,
  ledgerFor,
  mergeResult,
  packProgress,
  pickWeakness,
  pointsAtStake,
  rematchStatus,
  selectRematches,
} from './build';
import { validatePackDiagnosis, validatePackDrills } from './validate';
import { PACK_SIZE, REMATCH_RETRY_HOURS, REMATCH_SLOTS, type PackDrill, type PackSource, type TrainingPack } from './types';

const FREE_PACK_SIZE = 5; // any pack smaller than PACK_SIZE
const FEN = '8/8/8/4k3/8/8/4P3/4K3 w - - 0 1';

function drill(id: string, source: PackSource, category: PackDrill['meta']['category'] = 'pawn', at?: string): PackDrill {
  return {
    kind: 'convert', id, fen: FEN, preFen: null, moveCap: 24,
    meta: { source, category, ...(source === 'game' ? { playedAt: at } : { missedAt: at }) },
  };
}
const many = (prefix: string, source: PackSource, n: number) =>
  Array.from({ length: n }, (_, i) => drill(`${prefix}${i}`, source));

describe('pickWeakness', () => {
  it('picks the most common category, ties to the earlier one', () => {
    expect(pickWeakness(['rook', 'pawn', 'rook'])).toBe('rook');
    expect(pickWeakness(['rook', 'pawn'])).toBe('pawn');
    expect(pickWeakness([], 'minor')).toBe('minor');
  });
});

describe('diagnoseFocus', () => {
  const now = new Date('2026-10-11T12:00:00Z');
  const candidate = (category: PackDrill['meta']['category'], playedAt = '2026-10-10T12:00:00Z') => ({
    category,
    game: { url: `https://lichess.org/${category}`, platform: 'lichess' as const, speed: 'blitz' as const, playedAt },
    playerColor: 'white' as const,
    playerResult: 'loss' as const,
    entryPly: 60,
    line: [],
  });

  it('prioritises unresolved and direct mistakes over mere category frequency', () => {
    const diagnosis = diagnoseFocus({
      carryOver: [drill('old-rook', 'game', 'rook')],
      games: [],
      site: [],
      candidates: Array.from({ length: 8 }, () => candidate('pawn')),
      now,
    });
    expect(diagnosis.category).toBe('rook');
    expect(diagnosis.carryOvers).toBe(1);
    expect(diagnosis.confidence).toBe('low');
  });

  it('weights recent evidence more strongly and explains the selected focus', () => {
    const diagnosis = diagnoseFocus({
      carryOver: [],
      games: [
        drill('recent', 'game', 'rook', '2026-10-10T12:00:00Z'),
        drill('old', 'game', 'pawn', '2026-05-01T12:00:00Z'),
      ],
      site: [],
      candidates: [],
      now,
    });
    expect(diagnosis.category).toBe('rook');
    expect(diagnosis.reason).toBe('Rook endings are your focus: you went wrong in 1 of your recent games.');
  });

  it('reports high confidence when several direct signals agree', () => {
    const diagnosis = diagnoseFocus({
      carryOver: [drill('carry', 'game', 'minor')],
      games: [drill('game-1', 'game', 'minor'), drill('game-2', 'game', 'minor')],
      site: [drill('site-1', 'site', 'minor')],
      candidates: [],
      now,
    });
    expect(diagnosis).toMatchObject({ category: 'minor', confidence: 'high', carryOvers: 1, gameMistakes: 2, siteMisses: 1 });
  });

  it('uses a low-confidence baseline when there is no evidence', () => {
    expect(diagnoseFocus({ carryOver: [], games: [], site: [], candidates: [], fallback: 'queen', now })).toMatchObject({
      category: 'queen',
      confidence: 'low',
    });
  });
});

function rematch(id: string, kind: 'convert' | 'hold', originalResult: 'win' | 'draw' | 'loss' | null, playedAt?: string): PackDrill {
  const base = drill(id, 'game', 'rook', playedAt);
  return { ...base, kind, meta: { ...base.meta, originalResult } } as PackDrill;
}

describe('pointsAtStake', () => {
  it('counts what the slip cost in the real game', () => {
    expect(pointsAtStake(rematch('a', 'convert', 'loss'))).toBe(1);
    expect(pointsAtStake(rematch('b', 'convert', 'draw'))).toBe(0.5);
    expect(pointsAtStake(rematch('c', 'hold', 'loss'))).toBe(0.5);
    expect(pointsAtStake(rematch('d', 'convert', 'win'))).toBe(0);
    expect(pointsAtStake(rematch('e', 'convert', null))).toBe(0.5);
    expect(pointsAtStake(drill('f', 'focus'))).toBe(0);
  });

  it('formats whole and half points', () => {
    expect(formatPoints(0)).toBe('0');
    expect(formatPoints(0.5)).toBe('½');
    expect(formatPoints(9.5)).toBe('9½');
    expect(formatPoints(3)).toBe('3');
  });
});

describe('selectRematches', () => {
  it('ranks the costliest slips first, then the newest, without repeats', () => {
    const out = selectRematches(
      [rematch('carried', 'hold', 'loss', '2026-10-01T00:00:00Z')],
      [
        rematch('draw', 'convert', 'draw', '2026-10-10T00:00:00Z'),
        rematch('old-loss', 'convert', 'loss', '2026-09-01T00:00:00Z'),
        rematch('new-loss', 'convert', 'loss', '2026-10-09T00:00:00Z'),
        rematch('carried', 'hold', 'loss', '2026-10-01T00:00:00Z'),
        drill('not-a-game', 'site'),
      ],
    );
    expect(out.map((d) => d.id)).toEqual(['new-loss', 'old-loss', 'draw', 'carried']);
  });

  it('caps the queue', () => {
    expect(selectRematches([], many('g', 'game', REMATCH_SLOTS + 5))).toHaveLength(REMATCH_SLOTS);
  });
});

describe('rematch results', () => {
  const now = new Date('2026-10-11T12:00:00Z');

  it('lets a rematch be replayed until it is won, then keeps the win', () => {
    const lost = mergeResult(undefined, false, true, now);
    expect(lost).toMatchObject({ correct: false, attempts: 1 });
    const won = mergeResult(lost, true, true, now);
    expect(won).toMatchObject({ correct: true, attempts: 2 });
    expect(mergeResult(won, false, true, now)).toBe(won);
  });

  it('keeps the first result for other drills', () => {
    const first = mergeResult(undefined, false, false, now);
    expect(mergeResult(first, true, false, now)).toBe(first);
  });

  it('rests a lost rematch, then reopens it', () => {
    const at = now.toISOString();
    expect(rematchStatus(undefined, now)).toEqual({ state: 'open' });
    expect(rematchStatus({ correct: true, at }, now)).toEqual({ state: 'reclaimed' });
    expect(rematchStatus({ correct: false, at }, now).state).toBe('resting');
    const later = new Date(now.getTime() + REMATCH_RETRY_HOURS * 3_600_000);
    expect(rematchStatus({ correct: false, at }, later)).toEqual({ state: 'open' });
  });

  it('leads with an unplayed slip from the last two days', () => {
    const pack = {
      drills: [
        rematch('old', 'convert', 'loss', '2026-10-01T12:00:00Z'),
        rematch('yesterday', 'convert', 'draw', '2026-10-10T12:00:00Z'),
        rematch('today-played', 'convert', 'loss', '2026-10-11T09:00:00Z'),
      ],
      results: { 'today-played': { correct: false, at: '2026-10-11T10:00:00Z' } },
    };
    expect(freshRematch(pack, now)?.id).toBe('yesterday');
    expect(freshRematch({ ...pack, drills: [pack.drills[0]] }, now)).toBeNull();
  });

  it('totals points lost and won back', () => {
    const pack = {
      drills: [rematch('a', 'convert', 'loss'), rematch('b', 'hold', 'loss'), drill('f', 'focus')],
      results: { a: { correct: true, at: '' }, b: { correct: false, at: '' } },
    };
    expect(ledgerFor(pack)).toEqual({ lost: 1.5, reclaimed: 1 });
  });
});

describe('carryOverDrills', () => {
  it('brings back game drills not yet passed', () => {
    const pack = {
      drills: [drill('a', 'game'), drill('b', 'game'), drill('c', 'game'), drill('f', 'focus')],
      results: { a: { correct: true, at: '' }, b: { correct: false, at: '' } },
    } as unknown as TrainingPack;
    expect(carryOverDrills(pack).map((d) => d.id)).toEqual(['b', 'c']);
    expect(carryOverDrills(null)).toEqual([]);
  });
});

describe('gameDrillFrom', () => {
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
    playerColor: 'white',
    originalResult: 'draw',
    originalPlies: 20,
    tier: 'lost',
    sourceUrl: 'https://lichess.org/abc',
    speed: 'blitz',
    playedAt: '2026-08-18T18:00:00.000Z',
    opponent: 'xay',
  };

  it('makes a convert drill that opens with the opponent’s real move', () => {
    const d = gameDrillFrom(base)!;
    expect(d.kind).toBe('convert');
    expect(d.kind === 'convert' && d.openingUci).toBe('d5e5');
    expect(d.meta).toMatchObject({
      source: 'game',
      playedSan: 'e4',
      bestSan: 'Kd3',
      speed: 'blitz',
      playedAt: '2026-08-18T18:00:00.000Z',
      opponent: 'xay',
    });
  });

  it('makes a hold drill for a lost draw, and drops a bad lead-in move', () => {
    const d = gameDrillFrom({ ...base, target: 'draw', lastMoveUci: 'a1a2' })!;
    expect(d.kind).toBe('hold');
    expect(d.kind === 'hold' && d.preFen).toBeNull();
  });

  it('builds drills the server accepts', () => {
    expect(validatePackDrills([gameDrillFrom(base)])).not.toBeNull();
  });
});

describe('validatePackDrills', () => {
  it('accepts an empty focus, rejects junk, duplicates and oversize packs', () => {
    expect(validatePackDrills([])).toEqual([]);
    expect(validatePackDrills([{ ...drill('a', 'game'), meta: { source: 'game', category: 'pawn', originalResult: 'resigned' } }])).toBeNull();
    expect(validatePackDrills([{ ...drill('a', 'game'), fen: 'not a fen' }])).toBeNull();
    expect(validatePackDrills([{ ...drill('a', 'game'), meta: { source: 'game', category: 'pawn', stage: 'warmup' } }])).toBeNull();
    expect(validatePackDrills([drill('a', 'game'), drill('a', 'game')])).toBeNull();
    expect(validatePackDrills(many('x', 'focus', PACK_SIZE + 1))).toBeNull();
    expect(validatePackDrills([{ ...drill('a', 'game'), openingUci: 'zz' }])).toBeNull();
    expect(validatePackDrills(many('x', 'focus', 3))).toHaveLength(3);
  });

  it('honours a smaller max size', () => {
    expect(validatePackDrills(many('x', 'focus', FREE_PACK_SIZE + 1), FREE_PACK_SIZE)).toBeNull();
    expect(validatePackDrills(many('x', 'focus', FREE_PACK_SIZE), FREE_PACK_SIZE)).toHaveLength(FREE_PACK_SIZE);
  });
});

describe('validatePackDiagnosis', () => {
  const valid = {
    category: 'rook', confidence: 'medium', gameMistakes: 2, siteMisses: 1,
    carryOvers: 0, candidateEndgames: 4, reason: 'Rook endings kept returning.',
  };
  it('accepts a bounded evidence summary', () => {
    expect(validatePackDiagnosis(valid)).toEqual(valid);
  });
  it('rejects malformed or unbounded summaries', () => {
    expect(validatePackDiagnosis({ ...valid, confidence: 'certain' })).toBeNull();
    expect(validatePackDiagnosis({ ...valid, gameMistakes: -1 })).toBeNull();
    expect(validatePackDiagnosis({ ...valid, reason: '' })).toBeNull();
  });
});

describe('progress and expiry', () => {
  it('counts first attempts', () => {
    const p = packProgress({ drills: many('x', 'focus', 3), results: { x0: { correct: true, at: '' }, x1: { correct: false, at: '' } } });
    expect(p).toEqual({ done: 2, correct: 1, total: 3, finished: false });
  });

  it('expires at expiresAt', () => {
    const now = new Date('2026-10-09T12:00:00Z');
    expect(isPackExpired({ expiresAt: '2026-10-09T11:00:00Z' }, now)).toBe(true);
    expect(isPackExpired({ expiresAt: '2026-10-10T11:00:00Z' }, now)).toBe(false);
  });
});

describe('describeWhen', () => {
  const now = new Date('2026-10-08T12:00:00.000Z');
  it('words the gap in days', () => {
    expect(describeWhen('2026-10-08T06:00:00.000Z', now)).toBe('today');
    expect(describeWhen('2026-10-09T12:00:00.000Z', now)).toBe('tomorrow');
    expect(describeWhen('2026-10-15T12:00:00.000Z', now)).toBe('in 7 days');
  });
});

describe('isFreeRefreshLocked', () => {
  const now = new Date('2026-10-10T12:00:00Z');
  const pack = (expiresAt: string) => ({ expiresAt });
  it('locks a free account once its pack has expired', () => {
    expect(isFreeRefreshLocked(pack('2026-10-09T00:00:00Z'), false, now)).toBe(true);
    expect(isFreeRefreshLocked(pack('2026-10-12T00:00:00Z'), false, now)).toBe(false);
  });
  it('never locks Premium, or an account without a pack yet', () => {
    expect(isFreeRefreshLocked(pack('2026-10-09T00:00:00Z'), true, now)).toBe(false);
    expect(isFreeRefreshLocked(null, false, now)).toBe(false);
  });
});
