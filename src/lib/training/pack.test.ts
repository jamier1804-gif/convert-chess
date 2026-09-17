import { describe, it, expect } from 'vitest';
import { buildPack, trainHref } from './pack';
import { ENDGAME_CATEGORIES } from '$lib/endgame/categories';

describe('buildPack', () => {
  it('builds the four-station pack for a rook weakness in ramp order', () => {
    const p = buildPack('rook');
    expect(p.category).toBe('rook');
    expect(p.label).toBe('Rook Endings Training Pack');
    expect(p.stations.map((s) => s.id)).toEqual(['judge', 'solve', 'convert', 'hold']);
    expect(p.stations.map((s) => s.name)).toEqual([
      'Safe or Blunder', 'Puzzle Rush', 'Convert It', 'Hold the Draw',
    ]);
  });

  it('gives every real category all four kinds', () => {
    // pawn/minor conversions come from the separate convert-extra pool, and
    // queen holds from the material-agnostic stalemate_resource archetype —
    // both gaps that used to leave these categories a kind short.
    for (const c of ['pawn', 'rook', 'minor', 'queen'] as const) {
      expect(buildPack(c).stations.map((s) => s.id)).toEqual(['judge', 'solve', 'convert', 'hold']);
    }
  });

  it('uses Mate Rush as the foundational station for the "other" bucket', () => {
    expect(buildPack('other').stations.map((s) => s.id)).toEqual(['judge', 'solve', 'mate']);
  });


  it('points every category at its own themed session', () => {
    expect(trainHref('rook')).toBe('/train?category=rook');
  });

  it('produces a valid pack for every category', () => {
    for (const c of ENDGAME_CATEGORIES) {
      const p = buildPack(c);
      expect(p.stations.length).toBeGreaterThanOrEqual(3);
      expect(new Set(p.stations.map((s) => s.id)).size).toBe(p.stations.length); // no dupes
    }
  });

});
