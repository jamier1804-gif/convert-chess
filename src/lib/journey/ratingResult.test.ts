import { describe, expect, it } from 'vitest';
import type { ExamPositionResult } from '$lib/exam';
import { eloPath, gainFor, nextPremiumGain, gapNoteFor, isFreeLessonRef, MIN_SHOWN_GAIN, nextGain, missedRatingSkills, premiumGapNames, ratingTestRows, strongestSolved, summarizeRatingTest, tierLabelToNumber } from './ratingResult';
import { skillById } from '$lib/levels';

const pass: ExamPositionResult = { passed: true, reason: 'checkmate', userMoves: 4 };
const fail: ExamPositionResult = { passed: false, reason: 'move_cap', userMoves: 12 };

describe('tierLabelToNumber', () => {
  it('reads the leading digits of a tier label, treating "2000+" as 2000', () => {
    expect(tierLabelToNumber('2000+')).toBe(2000);
    expect(tierLabelToNumber('1800')).toBe(1800);
    expect(tierLabelToNumber('')).toBe(0);
  });
});

describe('strongestSolved', () => {
  it('is the hardest-tier technique solved', () => {
    const rows = ratingTestRows(
      [{ skillId: 'queen-mate' }, { skillId: 'lucena' }, { skillId: 'rook-mate' }],
      [pass, pass, fail],
    );
    expect(strongestSolved(rows)?.name).toBe(skillById('lucena')?.skill.name);
  });

  it('is null when nothing was solved', () => {
    const rows = ratingTestRows([{ skillId: 'queen-mate' }], [fail]);
    expect(strongestSolved(rows)).toBeNull();
  });
});

describe('summarizeRatingTest', () => {
  it('counts solved out of total from graded positions only', () => {
    const summary = summarizeRatingTest({
      positions: [{ skillId: 'queen-mate' }, { skillId: 'rook-mate' }, { skillId: 'lucena' }],
      results: [pass, fail, null],
      rating: 1200,
    });
    expect(summary.solved).toBe(1);
    expect(summary.total).toBe(2);
  });

  it('names the techniques missed most, harder tier first on a tie, at most two', () => {
    const summary = summarizeRatingTest({
      positions: [{ skillId: 'queen-mate' }, { skillId: 'queen-mate' }, { skillId: 'lucena' }, { skillId: 'corresponding-squares' }],
      results: [fail, fail, fail, fail],
      rating: 1200,
    });
    // queen-mate missed twice outranks the single misses, then the harder
    // tier (1800 corresponding-squares over 1600 lucena) breaks the tie.
    expect(summary.gaps).toEqual(['Queen Checkmate', 'Corresponding Squares']);
  });

  it('builds a breakdown line per technique in first-seen order', () => {
    const summary = summarizeRatingTest({
      positions: [{ skillId: 'lucena' }, { skillId: 'philidor' }, { skillId: 'lucena' }],
      results: [pass, fail, fail],
      rating: 1600,
    });
    expect(summary.breakdown).toEqual([
      { name: 'The Lucena Position', tier: '1600', solved: 1, total: 2 },
      { name: 'The Philidor Defence', tier: '1600', solved: 0, total: 1 },
    ]);
  });

  it('preserves all position results in test order for the result card', () => {
    const summary = summarizeRatingTest({
      positions: [{ skillId: 'lucena' }, { skillId: 'philidor' }, { skillId: 'lucena' }],
      results: [pass, fail, fail],
      rating: 1600,
    });
    expect(summary.rows.map(({ name, passed }) => ({ name, passed }))).toEqual([
      { name: 'The Lucena Position', passed: true },
      { name: 'The Philidor Defence', passed: false },
      { name: 'The Lucena Position', passed: false },
    ]);
    expect(summary.recommendedCourseName).toBe('Rook Endgames');
  });

  it('offers an exact miss from the recommended skill', () => {
    const preferred = summarizeRatingTest({
      positions: [{ skillId: 'queen-mate' }, { skillId: 'lucena' }, { skillId: 'lucena' }],
      results: [pass, fail, fail],
      rating: 1600,
    });
    expect(preferred.recommendedSkill?.id).toBe('lucena');
    expect(preferred.correctionIndex).toBe(1);
    expect(preferred.correctionLabel).toBe('The Lucena Position');

    const premiumGap = summarizeRatingTest({
      positions: [{ skillId: 'pawn-race' }],
      results: [fail],
      rating: 1300,
    });
    expect(premiumGap.recommendedSkill?.id).toBe('pawn-race');
    expect(premiumGap.correctionIndex).toBe(0);
    expect(premiumGap.correctionLabel).toBe('Pawn Races');
    const perfect = summarizeRatingTest({ positions: [{ skillId: 'queen-mate' }], results: [pass], rating: 1000 });
    expect(perfect.correctionIndex).toBeNull();
    expect(perfect.correctionLabel).toBeNull();
  });

  it('recommends the exact biggest gap through its free first example', () => {
    const summary = summarizeRatingTest({
      positions: [{ skillId: 'pawn-race' }],
      results: [fail],
      rating: 1300,
    });
    expect(summary.recommendedTier?.id).toBe(1200);
    expect(summary.recommendedSkill?.id).toBe('pawn-race');
    expect(summary.recommendedHref).toBe('/courses/pawn-endgame-fundamentals/pawn-race-1/learn');
    expect(summary.recommendedIsFree).toBe(true);
  });

  it('recommends the missed skill itself through its free first example', () => {
    const summary = summarizeRatingTest({
      positions: [{ skillId: 'opposition' }],
      results: [fail],
      rating: 1300,
    });
    expect(summary.recommendedSkill?.id).toBe('opposition');
    expect(summary.recommendedHref).toBe('/courses/pawn-endgame-fundamentals/opposition-white-to-move/learn');
    expect(summary.recommendedIsFree).toBe(true);
  });

  it('falls back to the path view with no rating and nothing graded', () => {
    const summary = summarizeRatingTest({ positions: [], results: [], rating: null });
    expect(summary.recommendedTier).toBeNull();
    expect(summary.recommendedSkill).toBeNull();
    expect(summary.recommendedHref).toBe('/?path=1');
  });

  it('keeps the top tier (2000+) in the gaps instead of sorting it as the easiest', () => {
    // A real guest shape: corresponding-squares missed twice outranks the
    // single misses, then the 2000+ vancura tier must beat the 1600
    // philidor tier on the tie — not fall to the bottom as tier 0.
    const summary = summarizeRatingTest({
      positions: [{ skillId: 'vancura' }, { skillId: 'corresponding-squares' }, { skillId: 'corresponding-squares' }, { skillId: 'philidor' }],
      results: [fail, fail, fail, fail],
      rating: 1600,
    });
    expect(summary.gaps).toEqual(['Corresponding Squares', 'The Vancura and Short-Side Defence']);
    // Every round failed, so the lesson is the easiest miss, not the gap label.
    expect(summary.recommendedSkill?.id).toBe('philidor');
  });

  it('breaks a pure tie (one miss each) in favor of the harder 2000+ tier', () => {
    const summary = summarizeRatingTest({
      positions: [{ skillId: 'philidor' }, { skillId: 'vancura' }],
      results: [fail, fail],
      rating: 1600,
    });
    expect(summary.gaps[0]).toBe('The Vancura and Short-Side Defence');
  });
});

describe('summarizeRatingTest recommended lesson (easiest fix first)', () => {
  const pick = (skills: string[], results: unknown[], rating: number | null = 1500) =>
    summarizeRatingTest({ positions: skills.map((skillId) => ({ skillId })), results: results as never, rating });

  it('normal: the single most-missed technique wins regardless of tier', () => {
    const summary = pick(['queen-mate', 'lucena', 'lucena', 'square'], [fail, fail, fail, pass]);
    expect(summary.recommendedSkill?.id).toBe('lucena');
    expect(summary.recommendedHref).toBe(`/courses/${summary.recommendedSkill!.lessons[0].courseId}/${summary.recommendedSkill!.lessons[0].lessonId}/learn`);
  });

  it('tie: the easiest missed technique wins, not the hardest', () => {
    const summary = pick(['vancura', 'square', 'queen-mate', 'lucena'], [fail, fail, pass, fail]);
    expect(summary.recommendedSkill?.id).toBe('square');
    expect(summary.recommendedTier?.id).toBe(1200);
    // The "biggest gaps" label keeps its existing harder-first order.
    expect(summary.gaps[0]).toBe('The Vancura and Short-Side Defence');
  });

  it('all failed: the easiest missed technique, even if a harder one was missed more', () => {
    const summary = pick(['lucena', 'lucena', 'rook-mate', 'corresponding-squares'], [fail, fail, fail, fail], 600);
    expect(summary.recommendedSkill?.id).toBe('rook-mate');
    expect(summary.recommendedTier?.id).toBe(1000);
  });

  it('all solved with a fitting free lesson they did not solve: that free-in-full lesson', () => {
    const summary = pick(['queen-mate', 'rook-mate'], [pass, pass], 1100);
    expect(summary.recommendedAction).toBe('lesson');
    expect(summary.recommendedSkill?.id).toBe('pawn-race');
    const lesson = summary.recommendedSkill!.lessons.find((l) => summary.recommendedHref === `/courses/${l.courseId}/${l.lessonId}/learn`);
    expect(lesson).toBeTruthy();
    expect(isFreeLessonRef(lesson!.courseId, lesson!.lessonId)).toBe(true);
  });

  it('all solved with no fitting free lesson: the main action is Convert It', () => {
    // Philidor (the old "next step") is Premium, so it no longer counts.
    const summary = pick(['queen-mate', 'square', 'lucena'], [pass, pass, pass], 1700);
    expect(summary.recommendedAction).toBe('convert-it');
    expect(summary.recommendedSkill).toBeNull();
    expect(summary.recommendedHref).toBe('/convert-it?elo=1700');
    expect(summary.recommendedTier?.id).toBe(1800);
  });

  it('realistic all-solved run reaching queen vs rook: Convert It, never a solved or Premium lesson', () => {
    const skills = ['ladder-mates', 'rook-mate', 'lucena', 'queen-vs-pawn-draws', 'queen-vs-rook', 'vancura', 'bn-mate', 'bn-mate'];
    skills.forEach((id) => expect(skillById(id), id).toBeTruthy());
    const summary = pick(skills, skills.map(() => pass), 2100);
    expect(summary.recommendedAction).toBe('convert-it');
    expect(summary.recommendedSkill).toBeNull();
    expect(summary.recommendedHref).toBe('/convert-it?elo=2100');
    expect(summary.correctionIndex).toBeNull();
  });

  it('all solved without a rating: anchors on the hardest solved tier', () => {
    expect(pick(['queen-mate'], [pass], null).recommendedSkill?.id).toBe('pawn-race');
    const next = pick(['pawn-race'], [pass], null);
    expect(next.recommendedAction).toBe('lesson');
    const lesson = next.recommendedSkill!.lessons.find((l) => next.recommendedHref === `/courses/${l.courseId}/${l.lessonId}/learn`);
    expect(lesson && isFreeLessonRef(lesson.courseId, lesson.lessonId)).toBe(true);
  });

  it('a mixed result is unaffected: still a lesson for the miss', () => {
    expect(pick(['queen-vs-rook', 'lucena'], [pass, fail], 2100).recommendedAction).toBe('lesson');
  });
});

describe('gapNoteFor', () => {
  const rook = skillById('rook-mate')!.skill;
  const positions = [{ skillId: 'rook-mate' }, { skillId: 'rook-mate' }, { skillId: 'queen-mate' }];
  const miss = (reason: string) => ({ passed: false, reason, userMoves: 10 }) as never;

  it('says the win was there but not finished, for running out of moves or repeating', () => {
    expect(gapNoteFor(rook, positions, [miss('move_cap'), miss('repetition'), miss('result_changed')])).toBe(
      'You had Rook Checkmate won but didn’t finish it in time. The lesson shows the quick way.',
    );
  });

  it('names stalemate and a slipped result', () => {
    expect(gapNoteFor(rook, positions, [miss('stalemate'), null, null])).toContain('but stalemated');
    expect(gapNoteFor(rook, positions, [miss('result_changed'), null, null])).toBe('One move let Rook Checkmate slip. The lesson shows the safe way.');
  });

  it('says nothing when the technique was only given up or not missed', () => {
    expect(gapNoteFor(rook, positions, [miss('resigned'), null, null])).toBeNull();
    expect(gapNoteFor(rook, positions, [{ passed: true, reason: 'checkmate', userMoves: 8 } as never, null, null])).toBeNull();
    expect(gapNoteFor(null, positions, [miss('move_cap'), null, null])).toBeNull();
  });
});

describe('missedRatingSkills', () => {
  const ev = (skillId: string, positionId: string, passed: boolean) => ({ skillId, positionId, passed, at: '2026-10-24T10:00:00Z', source: 'rating' });

  it('orders ties the same way as the result card, so the daily opens on the first gap it names', () => {
    const missed = missedRatingSkills([ev('king-manoeuvres', 'a', false), ev('pawn-play', 'b', false), ev('philidor', 'c', false)]);
    const card = summarizeRatingTest({
      positions: [{ skillId: 'king-manoeuvres' }, { skillId: 'pawn-play' }, { skillId: 'philidor' }],
      results: [{ passed: false }, { passed: false }, { passed: false }] as ExamPositionResult[],
      rating: 1200,
    }).gaps;
    expect(missed[0]).toBe('philidor');
    expect(card[0]).toBe(skillById(missed[0])?.skill.name);
  });
});

describe('premiumGapNames', () => {
  const ev = (skillId: string, positionId: string, passed: boolean, source = 'rating', at = '2026-10-24T10:00:00Z') => ({ skillId, positionId, passed, at, source });

  it('lists missed rating-test techniques whose lesson is Premium, most-missed first', () => {
    // Ladder mates and Pawn Races are fully free; Philidor is a preview.
    const names = premiumGapNames([
      ev('ladder-mates', 'a', false), ev('ladder-mates', 'b', false),
      ev('pawn-race', 'c', false), ev('queen-mate', 'd', false), ev('philidor', 'e', false),
    ]);
    expect(names).toEqual(['The Philidor Defence']);
  });

  it('ignores practice results, solved positions and positions solved later', () => {
    expect(premiumGapNames([ev('ladder-mates', 'a', false, 'practice'), ev('philidor', 'c', true)])).toEqual([]);
    expect(premiumGapNames([ev('ladder-mates', 'a', false), ev('ladder-mates', 'a', true, 'rating', '2026-10-25T10:00:00Z')])).toEqual([]);
  });
});

describe('nextGain / gainFor', () => {
  const at = '2026-10-24T10:00:00.000Z';
  const later = new Date('2026-10-24T11:00:00.000Z');
  const ev = (skillId: string, positionId: string, passed: boolean) => ({ skillId, positionId, passed, at, source: 'rating' as const });
  // A ≈1060 player who missed Philidor twice and the rule of the square once.
  const inputs = {
    evidence: [ev('philidor', 'p1', false), ev('philidor', 'p2', false), ev('square', 's1', false), ev('queen-mate', 'q1', true)],
    exams: new Map(),
    tests: [{ at, rating: 1060 }],
    ratingValue: null,
  };

  it('values a missed technique by what its Mastery Test would add', () => {
    expect(gainFor(inputs, 'philidor', later)).toBeGreaterThanOrEqual(MIN_SHOWN_GAIN);
  });

  it('suggests the biggest missed gain, never an excluded or passed technique', () => {
    const next = nextGain(inputs, [], later)!;
    expect(next.skillId).toBe('philidor');
    expect(next.free).toBe(false);
    expect(next.href).toContain('/learn');
    expect(nextGain(inputs, ['philidor', 'square'], later)).toBeNull(); // queen-mate was solved
  });

  it('never names a gain below MIN_SHOWN_GAIN', () => {
    const next = nextGain(inputs, ['philidor'], later);
    if (next) expect(next.gain).toBeGreaterThanOrEqual(MIN_SHOWN_GAIN);
  });
});

describe('nextPremiumGain', () => {
  const at = '2026-10-24T10:00:00.000Z';
  const later = new Date('2026-10-24T11:00:00.000Z');
  const ev = (skillId: string, positionId: string, passed: boolean) => ({ skillId, positionId, passed, at, source: 'rating' as const });
  it('skips free lessons, even when they gain more', () => {
    const inputs = { evidence: [ev('philidor', 'p1', false), ev('square', 's1', false), ev('passed-pawns', 'x1', false), ev('passed-pawns', 'x2', false)], exams: new Map(), tests: [{ at, rating: 1000 }], ratingValue: null };
    const next = nextPremiumGain(inputs, [], later);
    expect(next?.free).toBe(false);
  });
});

describe('eloPath', () => {
  const at = '2026-10-24T10:00:00.000Z';
  const later = new Date('2026-10-24T11:00:00.000Z');
  const ev = (skillId: string, positionId: string, passed: boolean) => ({ skillId, positionId, passed, at, source: 'rating' as const });
  const inputs = {
    evidence: [ev('philidor', 'p1', false), ev('philidor', 'p2', false), ev('square', 's1', false), ev('lucena', 'l1', false), ev('queen-mate', 'q1', true)],
    exams: new Map(),
    tests: [{ at, rating: 1060 }],
    ratingValue: null,
  };

  it('chains gains so the steps add up to learning all of them', async () => {
    const { estimateEndgameElo, withMastered } = await import('./estimate');
    const path = eloPath(inputs, ['philidor', 'square', 'lucena'], 3, later);
    expect(path.length).toBeGreaterThan(0);
    const base = estimateEndgameElo(inputs)!.elo;
    const all = path.reduce((acc, step) => withMastered(acc, step.skillId, later), inputs as Parameters<typeof withMastered>[0]);
    expect(path.reduce((sum, step) => sum + step.gain, 0)).toBe(estimateEndgameElo(all)!.elo - base);
    expect(new Set(path.map((step) => step.skillId)).size).toBe(path.length);
    for (const step of path) expect(step.gain).toBeGreaterThanOrEqual(10);
  });

  it('lets every path step open through its free first example', () => {
    for (const step of eloPath(inputs, ['philidor', 'square', 'lucena'], 3, later)) {
      expect(step.href).toMatch(/^\/courses\/[^/]+\/[^/]+\/learn$/);
      expect(step.free).toBe(true);
    }
  });
});

describe('tactics rounds in the result', () => {
  it('names them Tactics in the rows and the breakdown', () => {
    const summary = summarizeRatingTest({ positions: [{ skillId: 'queen-mate' }, { skillId: 'tactics' }], results: [pass, fail], rating: 1200 });
    expect(summary.rows.map((row) => row.name)).toEqual(['Queen Checkmate', 'Tactics']);
    expect(summary.breakdown.map((item) => item.name)).toEqual(['Queen Checkmate', 'Tactics']);
  });

  it('points at the Tactics lessons when tactics are all that was missed', () => {
    const summary = summarizeRatingTest({ positions: [{ skillId: 'queen-mate' }, { skillId: 'tactics' }], results: [pass, fail], rating: 1200 });
    expect(summary.recommendedHref).toBe('/learn/tactics');
    expect(summary.recommendedSkill).toBeNull();
    expect(summary.recommendedAction).toBe('lesson');
  });

  it('still recommends the endgame technique when one was missed, even if a tactic was too', () => {
    const summary = summarizeRatingTest({ positions: [{ skillId: 'queen-mate' }, { skillId: 'tactics' }], results: [fail, fail], rating: 1200 });
    expect(summary.recommendedSkill?.id).toBe('queen-mate');
    expect(summary.recommendedHref).toContain('/courses/');
  });

  it('never offers a tactics round as the one to retry', () => {
    const summary = summarizeRatingTest({ positions: [{ skillId: 'queen-mate' }, { skillId: 'tactics' }], results: [pass, fail], rating: 1200 });
    expect(summary.correctionIndex).toBeNull();
  });
});
