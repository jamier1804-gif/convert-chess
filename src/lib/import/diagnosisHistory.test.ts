import { describe, it, expect } from 'vitest';
import { previousCategoryStat, type DiagnosisSnapshot } from './diagnosisHistory';
import type { CategoryDiagnosis } from './diagnose';

function stat(overrides: Partial<CategoryDiagnosis> = {}): CategoryDiagnosis {
  return {
    category: 'rook', label: 'Rook endings', reached: 5, won: 0, drawn: 0, lost: 5,
    heldRate: 0, lossRate: 100, enoughData: true,
    ...overrides,
  };
}

function snap(overrides: Partial<DiagnosisSnapshot> = {}): DiagnosisSnapshot {
  return { storedAt: '2026-01-01T00:00:00.000Z', username: 'jammy999', categories: [stat()], ...overrides };
}

describe('previousCategoryStat', () => {
  it('finds the most recent prior snapshot for the same user and category', () => {
    const snapshots = [
      snap({ storedAt: '2026-01-01T00:00:00.000Z', categories: [stat({ lossRate: 90 })] }),
      snap({ storedAt: '2026-01-10T00:00:00.000Z', categories: [stat({ lossRate: 60 })] }),
    ];
    const found = previousCategoryStat(snapshots, 'jammy999', 'rook', '2026-01-20T00:00:00.000Z');
    expect(found?.stat.lossRate).toBe(60); // the more recent of the two, not the oldest
    expect(found?.storedAt).toBe('2026-01-10T00:00:00.000Z');
  });

  it('ignores snapshots at or after the cutoff (never compares against itself or the future)', () => {
    const snapshots = [snap({ storedAt: '2026-01-10T00:00:00.000Z' })];
    expect(previousCategoryStat(snapshots, 'jammy999', 'rook', '2026-01-10T00:00:00.000Z')).toBeNull();
  });

  it('ignores other usernames', () => {
    const snapshots = [snap({ username: 'someone-else', storedAt: '2026-01-01T00:00:00.000Z' })];
    expect(previousCategoryStat(snapshots, 'jammy999', 'rook', '2026-01-20T00:00:00.000Z')).toBeNull();
  });

  it('is case-insensitive on username', () => {
    const snapshots = [snap({ username: 'Jammy999', storedAt: '2026-01-01T00:00:00.000Z' })];
    expect(previousCategoryStat(snapshots, 'jammy999', 'rook', '2026-01-20T00:00:00.000Z')).not.toBeNull();
  });

  it('skips a snapshot with no usable data for the category rather than compare against null', () => {
    const snapshots = [
      snap({ storedAt: '2026-01-05T00:00:00.000Z', categories: [stat({ enoughData: false, lossRate: null })] }),
      snap({ storedAt: '2026-01-01T00:00:00.000Z', categories: [stat({ lossRate: 80 })] }),
    ];
    const found = previousCategoryStat(snapshots, 'jammy999', 'rook', '2026-01-20T00:00:00.000Z');
    expect(found?.stat.lossRate).toBe(80); // falls through the thin one to the real one
  });

  it('returns null when the category never appears in any prior snapshot', () => {
    const snapshots = [snap({ categories: [stat({ category: 'queen' })] })];
    expect(previousCategoryStat(snapshots, 'jammy999', 'rook', '2026-01-20T00:00:00.000Z')).toBeNull();
  });
});
