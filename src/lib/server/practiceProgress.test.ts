import { describe, expect, it } from 'vitest';
import { masteredPositionIds } from './practiceProgress';

describe('masteredPositionIds', () => {
  it('requires successes on two different UTC dates', () => {
    const mastered = masteredPositionIds([
      { position_id: 'a', created_at: '2026-10-14T08:00:00Z' },
      { position_id: 'a', created_at: '2026-10-14T20:00:00Z' },
      { position_id: 'b', created_at: '2026-10-14T20:00:00Z' },
      { position_id: 'b', created_at: '2026-10-15T07:00:00Z' },
    ]);
    expect([...mastered]).toEqual(['b']);
  });
});
