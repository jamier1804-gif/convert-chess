import { describe, expect, it } from 'vitest';
import { tagMoment } from './blunderTagger';

const base = {
  fenBefore: '', fenAfter: '', playedSan: 'a3', bestSan: 'e4',
  evalBeforeCp: 0, evalAfterCp: 0, moverColor: 'w' as const,
  clockRemainingSecs: null, timeSpentSecs: null,
  avgTimeSpentSecs: null, startTimeSecs: null,
};

describe('diagnosis blunder tagger compatibility', () => {
  it('normalizes White-POV evals to the Black mover before tagging', () => {
    expect(tagMoment({
      ...base,
      moverColor: 'b',
      evalBeforeCp: -400,
      evalAfterCp: 200,
    })).toContain('dropped-winning');
  });

  it('recognizes a missed mate only from the supplied SAN moves', () => {
    expect(tagMoment({ ...base, bestSan: 'Qh7#' })).toContain('missed-mate');
  });
});
