import { describe, expect, it } from 'vitest';
import { FREE_GAME_POSITIONS_PER_DAY } from '$lib/limits';
import { readPositions, takePosition } from './positionAllowance';

describe('daily positions from your games', () => {
  it('starts each day empty', () => {
    expect(readPositions({ day: '2026-11-11', ids: ['a'] }, '2026-11-12')).toEqual({ day: '2026-11-12', ids: [] });
    expect(readPositions(null, '2026-11-12').ids).toEqual([]);
  });
  it('counts a position once however often it is played', () => {
    const once = takePosition({ day: 'd', ids: [] }, 'a')!;
    expect(takePosition(once, 'a')).toEqual(once);
  });
  it('stops at the daily amount, but a position already used today still opens', () => {
    const ids = Array.from({ length: FREE_GAME_POSITIONS_PER_DAY }, (_, i) => `p${i}`);
    const full = { day: 'd', ids };
    expect(takePosition(full, 'new')).toBeNull();
    expect(takePosition(full, 'p0')).toEqual(full);
  });
});
