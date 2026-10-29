import { describe, expect, it } from 'vitest';
import { challengeVerdict, parseBeat } from './challenge';

describe('challenge links', () => {
  it('accepts only plausible whole-number ratings', () => {
    expect(parseBeat('1340')).toBe(1340);
    expect(parseBeat('800')).toBe(800);
    for (const bad of [null, undefined, '', 'abc', '13.5', '-1340', '12', '99999', '5000', '1340 ', '<b>']) {
      expect(parseBeat(bad)).toBeNull();
    }
  });

  it('says whether a rating beat the friend’s, and by how much', () => {
    expect(challengeVerdict(1400, 1340)).toEqual({ beaten: true, tied: false, diff: 60 });
    expect(challengeVerdict(1300, 1340)).toEqual({ beaten: false, tied: false, diff: 40 });
    expect(challengeVerdict(1340, 1340)).toEqual({ beaten: false, tied: true, diff: 0 });
  });
});
