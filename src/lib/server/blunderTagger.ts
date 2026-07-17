// Conservative, deterministic labels for diagnosis moments. These tags are
// aggregation metadata only; they are never supplied as verified coach facts.

export type Tag =
  | 'time-trouble'
  | 'dropped-winning'
  | 'forcing-available'
  | 'equal-error'
  | 'from-loss'
  | 'missed-mate'
  | 'bad-trade'
  | 'rushed';

export interface TagMomentInput {
  fenBefore: string;
  fenAfter: string;
  playedSan: string;
  bestSan: string | null;
  evalBeforeCp: number; // White POV
  evalAfterCp: number;  // White POV
  moverColor: 'w' | 'b';
  clockRemainingSecs: number | null;
  timeSpentSecs: number | null;
  avgTimeSpentSecs: number | null;
  startTimeSecs: number | null;
}

export function tagMoment(input: TagMomentInput): Tag[] {
  const tags: Tag[] = [];
  const sign = input.moverColor === 'w' ? 1 : -1;
  const before = sign * input.evalBeforeCp;
  const after = sign * input.evalAfterCp;

  if (before >= 250 && after < 100) tags.push('dropped-winning');
  else if (Math.abs(before) <= 100 && after <= -150) tags.push('equal-error');
  else if (before <= -150 && after <= before - 150) tags.push('from-loss');

  if (input.bestSan?.endsWith('#') && !input.playedSan.endsWith('#')) {
    tags.push('missed-mate');
  } else if (
    input.bestSan && /[x+#]/.test(input.bestSan) && !/[x+#]/.test(input.playedSan)
  ) {
    tags.push('forcing-available');
  }

  if (input.playedSan.includes('x') && before - after >= 150) tags.push('bad-trade');

  if (input.clockRemainingSecs !== null && input.clockRemainingSecs <= 15) {
    tags.push('time-trouble');
  } else if (
    input.timeSpentSecs !== null && input.avgTimeSpentSecs !== null &&
    input.avgTimeSpentSecs >= 4 && input.timeSpentSecs <= input.avgTimeSpentSecs * 0.35 &&
    (input.clockRemainingSecs ?? 31) > 30
  ) {
    tags.push('rushed');
  }

  return tags.slice(0, 3);
}
