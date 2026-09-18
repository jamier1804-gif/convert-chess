import { describe, it, expect } from 'vitest';
import { createStream, type DrillPools } from './drills';

const mk = (kind: string, n: number): any[] =>
  Array.from({ length: n }, (_, i) => ({ kind, id: `${kind}-${i}`, fen: '8/8/8/8/8/8/8/8 w - - 0 1' }));

const pools = (j: number, s: number, c: number, h: number): DrillPools => ({
  judge: mk('judge', j), solve: mk('solve', s), convert: mk('convert', c), hold: mk('hold', h),
});

describe('createStream', () => {
  it('never runs out — it reshuffles and keeps going', () => {
    const st = createStream(pools(2, 2, 0, 0));
    const seen = Array.from({ length: 200 }, () => st.next());
    expect(seen.every((d) => d !== null)).toBe(true);
  });

  it('mixes every available kind', () => {
    const st = createStream(pools(10, 10, 10, 10));
    const kinds = new Set(Array.from({ length: 120 }, () => st.next()!.kind));
    expect(kinds).toEqual(new Set(['judge', 'solve', 'convert', 'hold']));
  });

  it('never repeats a kind back-to-back while another is available', () => {
    const st = createStream(pools(10, 10, 10, 10));
    let prev: string | null = null;
    for (let i = 0; i < 200; i++) {
      const k = st.next()!.kind;
      expect(k).not.toBe(prev);
      prev = k;
    }
  });

  it('still works when only one kind has content', () => {
    const st = createStream(pools(0, 5, 0, 0));
    expect(st.kinds).toEqual(['solve']);
    expect(Array.from({ length: 20 }, () => st.next()!.kind).every((k) => k === 'solve')).toBe(true);
  });

  it('does not let a huge pool crowd out a smaller one', () => {
    // Real rook shape: ~730 solve positions vs ~30 hold ones. The weight cap
    // should put them on near-even footing, not 24:1.
    const st = createStream(pools(40, 730, 80, 30));
    const counts: Record<string, number> = {};
    for (let i = 0; i < 400; i++) { const k = st.next()!.kind; counts[k] = (counts[k] ?? 0) + 1; }
    expect(counts.hold).toBeGreaterThan(70);   // ~1/4 of the mix, not a rounding error
    expect(counts.solve).toBeLessThan(160);    // and solve can't dominate
  });

  it('still surfaces a genuinely tiny pool often enough to matter', () => {
    const st = createStream(pools(40, 730, 80, 3));
    const counts: Record<string, number> = {};
    for (let i = 0; i < 400; i++) { const k = st.next()!.kind; counts[k] = (counts[k] ?? 0) + 1; }
    expect(counts.hold).toBeGreaterThan(20);
  });

  it('reports null only when there is no content at all', () => {
    expect(createStream(pools(0, 0, 0, 0)).next()).toBeNull();
  });

  it('can restrict a repair session to its prescribed drill kinds', () => {
    const st = createStream(pools(10, 10, 10, 10), ['judge', 'hold']);
    expect(st.kinds).toEqual(['judge', 'hold']);
    const kinds = new Set(Array.from({ length: 60 }, () => st.next()!.kind));
    expect(kinds).toEqual(new Set(['judge', 'hold']));
  });
});

// ── Real-pool coverage ──────────────────────────────────────────────────────
// A guard against a category silently having no content for a drill kind. The
// `stalemate_resource` archetype belongs to no category list (it's defined by
// the resource, not the material), which left 34 of 125 hold positions
// unreachable from any session until loadHold started placing unmapped
// archetypes by board material.
import holdPool from '../../../static/pools/hold-the-draw-pool.json';
import { HOLD_TYPES_BY_CATEGORY } from '$lib/endgame/holdTheDraw';
import { classifyEndgame, ENDGAME_CATEGORIES } from '$lib/endgame/categories';

describe('hold-pool category coverage', () => {
  const mapped = new Set(Object.values(HOLD_TYPES_BY_CATEGORY).flat() as string[]);
  const forCategory = (c: string) =>
    (holdPool as any[]).filter((e) =>
      ((HOLD_TYPES_BY_CATEGORY as any)[c] ?? []).includes(e.archetype) ||
      (!mapped.has(e.archetype) && classifyEndgame(e.fen) === c));

  it('reaches every pool entry from at least one category', () => {
    const reached = new Set<string>();
    for (const c of ENDGAME_CATEGORIES) for (const e of forCategory(c)) reached.add(e.id);
    expect(reached.size).toBe((holdPool as any[]).length);
  });

  it('gives every real endgame type some defensive content', () => {
    for (const c of ['pawn', 'rook', 'minor', 'queen']) {
      expect(forCategory(c).length, `${c} has no hold drills`).toBeGreaterThan(0);
    }
  });
});

import convertMain from '../../../static/convert-it-pool.json';
import convertExtra from '../../../static/pools/convert-extra-pool.json';
import rushPool from '../../../static/endgame-rush-pool.json';
import { CONVERT_TYPES_BY_CATEGORY } from '$lib/endgame/convertIt';

describe('every real category has all four drill kinds', () => {
  // Judge drills live in Supabase, so they can't be counted here; the other
  // three are static and are the ones that have actually gone missing before
  // (queen had no hold drills, pawn/minor had no convert drills).
  const EXTRA: Record<string, string[]> = {
    pawn: ['pawn-ending-conversion'],
    minor: ['minor-ending-conversion'],
  };
  const mapped = new Set(Object.values(HOLD_TYPES_BY_CATEGORY).flat() as string[]);

  for (const c of ['pawn', 'rook', 'minor', 'queen'] as const) {
    it(`${c}: solve, convert and hold are all non-empty`, () => {
      const solve = (rushPool as any[]).filter((d) => classifyEndgame(d.fen, d.themes ?? []) === c);
      const convert = [
        ...(convertMain as any[]).filter((e) => ((CONVERT_TYPES_BY_CATEGORY as any)[c] ?? []).includes(e.type)),
        ...(convertExtra as any[]).filter((e) => (EXTRA[c] ?? []).includes(e.type)),
      ];
      const hold = (holdPool as any[]).filter((e) =>
        ((HOLD_TYPES_BY_CATEGORY as any)[c] ?? []).includes(e.archetype) ||
        (!mapped.has(e.archetype) && classifyEndgame(e.fen) === c));
      expect(solve.length, 'solve').toBeGreaterThan(0);
      expect(convert.length, 'convert').toBeGreaterThan(0);
      expect(hold.length, 'hold').toBeGreaterThan(0);
    });
  }
});
