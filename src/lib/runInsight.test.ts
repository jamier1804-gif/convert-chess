import { describe, expect, it } from 'vitest';
import { weakestRunGroup } from './runInsight';

describe('weakestRunGroup', () => {
  const find = (rows: { key: string; ok: boolean }[]) => weakestRunGroup(rows, (row) => row.key, (row) => row.ok, (key) => key);
  it('requires two comparable attempts', () => expect(find([{ key: 'rook', ok: false }])).toBeNull());
  it('chooses the lowest success rate', () => expect(find([{ key: 'rook', ok: true }, { key: 'rook', ok: false }, { key: 'pawn', ok: false }, { key: 'pawn', ok: false }])?.label).toBe('pawn'));
  it('breaks equal-rate ties by sample size', () => expect(find([{ key: 'a', ok: false }, { key: 'a', ok: true }, { key: 'b', ok: false }, { key: 'b', ok: true }, { key: 'b', ok: true }, { key: 'b', ok: false }])?.label).toBe('b'));
});
