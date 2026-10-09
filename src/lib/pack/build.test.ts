import { describe, it, expect } from 'vitest';
import type { ReplayableEndgame } from '$lib/import/types';
import {
  assembleDrills,
  carryOverDrills,
  describeWhen,
  gameDrillFrom,
  interleave,
  isFreeWeekOver,
  isPackExpired,
  packProgress,
  pickWeakness,
} from './build';
import { validatePackDrills } from './validate';
import { PACK_GAME_SLOTS, PACK_SITE_SLOTS, PACK_SIZE, type PackDrill, type PackSource, type TrainingPack } from './types';

const FREE_PACK_SIZE = 5; // any pack smaller than PACK_SIZE
const FEN = '8/8/8/4k3/8/8/4P3/4K3 w - - 0 1';

function drill(id: string, source: PackSource): PackDrill {
  return { kind: 'convert', id, fen: FEN, preFen: null, moveCap: 24, meta: { source, category: 'pawn' } };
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

describe('assembleDrills', () => {
  it('always fills to the pack size, capping games and site misses', () => {
    const out = assembleDrills({
      carryOver: [],
      games: many('g', 'game', 15),
      site: many('s', 'site', 9),
      focus: many('f', 'focus', 30),
    });
    expect(out).toHaveLength(PACK_SIZE);
    expect(out.filter((d) => d.meta.source === 'game')).toHaveLength(PACK_GAME_SLOTS);
    expect(out.filter((d) => d.meta.source === 'site')).toHaveLength(PACK_SITE_SLOTS);
  });

  it('fills with focus drills when there are no games', () => {
    const out = assembleDrills({ carryOver: [], games: [], site: many('s', 'site', 2), focus: many('f', 'focus', 30) });
    expect(out).toHaveLength(PACK_SIZE);
    expect(out.filter((d) => d.meta.source === 'focus')).toHaveLength(PACK_SIZE - 2);
  });

  it('puts carried-over game drills ahead of new ones and never repeats an id', () => {
    const carry = [drill('g0', 'game'), drill('old', 'game')];
    const out = assembleDrills({ carryOver: carry, games: many('g', 'game', 12), site: [], focus: many('f', 'focus', 30) });
    const ids = out.map((d) => d.id);
    expect(ids).toContain('old');
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain('g9'); // 10 game slots: old + g0..g8
  });

  it('fills a free-sized pack from games first', () => {
    const out = assembleDrills(
      { carryOver: [], games: many('g', 'game', 12), site: many('s', 'site', 3), focus: many('f', 'focus', 30) },
      FREE_PACK_SIZE,
    );
    expect(out).toHaveLength(FREE_PACK_SIZE);
    expect(out.every((d) => d.meta.source === 'game')).toBe(true);
  });

  it('tops up a free-sized pack with site misses, then focus drills', () => {
    const out = assembleDrills(
      { carryOver: [], games: many('g', 'game', 2), site: many('s', 'site', 2), focus: many('f', 'focus', 30) },
      FREE_PACK_SIZE,
    );
    expect(out.map((d) => d.meta.source).sort()).toEqual(['focus', 'game', 'game', 'site', 'site']);
  });
});

describe('interleave', () => {
  it('spreads sources out instead of grouping them', () => {
    const out = interleave({ game: many('g', 'game', 4), site: many('s', 'site', 2), focus: many('f', 'focus', 4) });
    expect(out).toHaveLength(10);
    for (let i = 1; i < out.length; i++) {
      if (out[i].meta.source === out[i - 1].meta.source) {
        // Only allowed once the other sources have run out.
        const rest = out.slice(i).map((d) => d.meta.source);
        expect(new Set(rest).size).toBe(1);
      }
    }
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
  it('rejects junk, duplicates and oversize packs', () => {
    expect(validatePackDrills([])).toBeNull();
    expect(validatePackDrills([{ ...drill('a', 'game'), fen: 'not a fen' }])).toBeNull();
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

describe('isFreeWeekOver', () => {
  const now = new Date('2026-10-10T12:00:00Z');
  const pack = (expiresAt: string) => ({ expiresAt });
  it('locks a free account once its pack has expired', () => {
    expect(isFreeWeekOver(pack('2026-10-09T00:00:00Z'), false, now)).toBe(true);
    expect(isFreeWeekOver(pack('2026-10-12T00:00:00Z'), false, now)).toBe(false);
  });
  it('never locks Premium, or an account without a pack yet', () => {
    expect(isFreeWeekOver(pack('2026-10-09T00:00:00Z'), true, now)).toBe(false);
    expect(isFreeWeekOver(null, false, now)).toBe(false);
  });
});
