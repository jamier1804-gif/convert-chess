import { describe, expect, it } from 'vitest';
import { MASTERY_SETS } from './masterySets';
import { LEVELS, levelsWithContent, topContentLevel } from '$lib/levels';
import { buildJourney, journeyTotals, lessonKey, type ExamRecord, type JourneyInputs } from './journey';
import { skillStatus, type SkillEvidence } from './mastery';
import { recommendedStartLevel, startLevelFromLegacyBand } from './startLevel';

const passed: ExamRecord = { passed: true, perfect: false, best: 8, attempts: 1 };
const failed: ExamRecord = { passed: false, perfect: false, best: 6, attempts: 1 };

function inputs(partial: Partial<JourneyInputs> = {}): JourneyInputs {
  return { completedLessons: new Set(), resumeHref: null, evidence: [], exams: new Map(), focusLevel: null, ...partial };
}

function allLessonKeys(levelId: number): string[] {
  return LEVELS.find((level) => level.id === levelId)!.skills.flatMap((skill) => skill.lessons.map((l) => lessonKey(l.courseId, l.lessonId)));
}

const attempt = (skillId: string, positionId: string, ok: boolean, minute: number): SkillEvidence => ({
  skillId, positionId, passed: ok, at: new Date(Date.UTC(2026, 9, 1, 0, minute)).toISOString(), source: 'exam',
});

describe('curriculum', () => {
  it('maps every lesson exactly once', () => {
    const keys = LEVELS.flatMap((level) => level.skills.flatMap((skill) => skill.lessons.map((l) => lessonKey(l.courseId, l.lessonId))));
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.length).toBe(31);
  });

  it('keeps levels in ascending order and the top content level non-empty', () => {
    const ids = LEVELS.map((level) => level.id);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
    expect(topContentLevel().skills.length).toBeGreaterThan(0);
    expect(levelsWithContent().every((level) => level.tagline.length > 0)).toBe(true);
  });
});

describe('recommendedStartLevel', () => {
  it('follows the rating heuristic', () => {
    expect(recommendedStartLevel(800)).toBe(1000);
    expect(recommendedStartLevel(1050)).toBe(1000);
    expect(recommendedStartLevel(1150)).toBe(1200);
    expect(recommendedStartLevel(1300)).toBe(1200);
    expect(recommendedStartLevel(1500)).toBe(1400);
    expect(recommendedStartLevel(1700)).toBe(1600);
    expect(recommendedStartLevel(1900)).toBe(1800);
    expect(recommendedStartLevel(null)).toBe(1000);
  });

  it('never sends 2000+ players to an empty chapter', () => {
    expect(recommendedStartLevel(2400)).toBe(topContentLevel().id);
    expect(startLevelFromLegacyBand('2200_plus')).toBe(topContentLevel().id);
    expect(startLevelFromLegacyBand('unknown')).toBeNull();
  });
});

describe('skillStatus', () => {
  const base = { lessonsTotal: 2, lessonsDone: 0, measurable: true, evidence: [] };

  it('completing lessons is practising, not mastery', () => {
    expect(skillStatus({ ...base, lessonsDone: 1 }).state).toBe('learning');
    expect(skillStatus({ ...base, lessonsDone: 2 }).state).toBe('practising');
  });

  it('repeating the same position never counts as distinct evidence', () => {
    const same = [1, 2, 3, 4].map((m) => attempt('lucena', 'pos-a', true, m));
    const status = skillStatus({ ...base, evidence: same });
    expect(status.distinctSolved).toBe(1);
    expect(status.state).toBe('practising');
  });

  it('masters after enough distinct solved positions with good form', () => {
    const evidence = ['a', 'b', 'c'].map((id, i) => attempt('lucena', id, true, i));
    expect(skillStatus({ ...base, evidence }).state).toBe('mastered');
  });

  it('drops to needs review when recent form falls away', () => {
    const evidence = [
      ...['a', 'b', 'c'].map((id, i) => attempt('lucena', id, true, i)),
      ...['d', 'e', 'f'].map((id, i) => attempt('lucena', id, false, 10 + i)),
    ];
    expect(skillStatus({ ...base, evidence }).state).toBe('needs_review');
  });

  it('a skill with no validated pool can never show as mastered', () => {
    const evidence = ['a', 'b', 'c', 'd'].map((id, i) => attempt('rook-activity', id, true, i));
    expect(skillStatus({ ...base, measurable: false, lessonsDone: 2, evidence }).state).toBe('practising');
  });
});

describe('buildJourney', () => {
  it('scenario A: a new beginner starts on the first queen mate lesson', () => {
    const journey = buildJourney(inputs());
    expect(journey.focusLevel).toBe(1000);
    expect(journey.next).toMatchObject({ kind: 'lesson', levelId: 1000, skillId: 'queen-mate' });
  });

  it('scenario B: an advanced player focused on 1800 is not sent back to mates', () => {
    const journey = buildJourney(inputs({ focusLevel: 1800 }));
    expect(journey.next).toMatchObject({ kind: 'lesson', levelId: 1800 });
    const lower = journey.chapters.filter((c) => c.level.id < 1800);
    expect(lower.every((c) => !c.cleared && c.skills.every((s) => s.status.state === 'not_started'))).toBe(true);
  });

  it('scenario C: passing 1800 clears only 1800', () => {
    const journey = buildJourney(inputs({ focusLevel: 1800, exams: new Map([[1800, passed]]) }));
    expect(journey.chapters.filter((c) => c.cleared).map((c) => c.level.id)).toEqual([1800]);
    expect(journey.graduated).toBe(false);
    // The 2000+ chapter above it has lessons, so it is offered next.
    expect(journey.focusLevel).toBe(2000);
  });

  it('after the lessons, asks to prove each skill, untried ones first, until it is mastered', () => {
    const learned = inputs({ completedLessons: new Set(allLessonKeys(1000)) });
    expect(buildJourney(learned).next).toEqual({ kind: 'prove', levelId: 1000, skillId: 'queen-mate', href: '/courses/basic-checkmates/queen-shrink-the-box/learn' });
    const tried = ['queen-mate', 'rook-mate', 'ladder-mates'].map((id, i) => attempt(id, `${id}-1`, i !== 1, i));
    // Every skill tried once but none mastered: keep proving, back in the lesson.
    expect(buildJourney({ ...learned, evidence: tried }).next).toMatchObject({ kind: 'prove', levelId: 1000 });
  });

  it('clears a chapter once every skill in it is mastered, and moves on', () => {
    // A skill with a fixed Mastery Test set is mastered by solving all of it;
    // one without, by any three distinct positions.
    const solveAll = (id: string, s: number) => (MASTERY_SETS[id] ?? [1, 2, 3].map((n) => `${id}-${n}`))
      .map((positionId, n) => attempt(id, positionId, true, s * 40 + n));
    const mastered = ['queen-mate', 'rook-mate', 'ladder-mates'].flatMap(solveAll);
    const journey = buildJourney(inputs({ completedLessons: new Set(allLessonKeys(1000)), evidence: mastered }));
    expect(journey.chapters.find((c) => c.level.id === 1000)!.cleared).toBe(true);
    expect(journey.next).toMatchObject({ kind: 'lesson', levelId: 1200 });
  });

  it('a failed old Final Challenge does not clear the chapter', () => {
    const journey = buildJourney(inputs({ focusLevel: 1400, exams: new Map([[1400, failed]]) }));
    expect(journey.chapters.find((c) => c.level.id === 1400)!.cleared).toBe(false);
  });

  it('moves on to the next chapter after a pass', () => {
    const journey = buildJourney(inputs({ exams: new Map([[1000, passed]]) }));
    expect(journey.next).toMatchObject({ kind: 'lesson', levelId: 1200 });
  });

  it('scenario E: resumes an unfinished lesson in the current focus chapter', () => {
    const href = '/courses/rook-endgames/rook-philidor-1/learn';
    const journey = buildJourney(inputs({ resumeHref: href, focusLevel: 1600 }));
    expect(journey.next).toEqual({ kind: 'resume', levelId: 1600, skillId: 'philidor', href });
  });

  it('does not let an advanced sampled lesson override a beginner recommendation', () => {
    const journey = buildJourney(inputs({
      focusLevel: 1000,
      resumeHref: '/courses/expert-endgames/bn-mate-1/learn',
    }));
    expect(journey.next).toMatchObject({ kind: 'lesson', levelId: 1000, skillId: 'queen-mate' });
  });

  it('does not resume a lesson that is already finished', () => {
    const journey = buildJourney(inputs({
      resumeHref: '/courses/basic-checkmates/queen-shrink-the-box/learn',
      completedLessons: new Set(['basic-checkmates.queen-shrink-the-box']),
    }));
    expect(journey.next).toMatchObject({ kind: 'lesson', skillId: 'rook-mate' });
  });

  it('scenario F: clearing every chapter with content graduates the player', () => {
    const exams = new Map(levelsWithContent().map((level) => [level.id, passed] as const));
    const journey = buildJourney(inputs({ exams }));
    expect(journey.graduated).toBe(true);
    expect(journey.next).toEqual({ kind: 'graduated' });
    expect(journeyTotals(journey).cleared).toBe(levelsWithContent().length);
  });

  it('focuses the 2000+ chapter now that it has lessons', () => {
    const journey = buildJourney(inputs({ focusLevel: 2000 }));
    expect(journey.focusLevel).toBe(2000);
    expect(journey.next.kind).not.toBe('graduated');
  });

  it('scenario I: free players are steered past Premium-only skills, which stay on the path', () => {
    const free = new Set(['basic-checkmates.queen-shrink-the-box']);
    const journey = buildJourney(inputs({
      completedLessons: free,
      canOpenLesson: (key) => free.has(key),
    }));
    const chapter = journey.chapters.find((c) => c.level.id === 1000)!;
    expect(chapter.skills.find((s) => s.id === 'rook-mate')!.premiumOnly).toBe(true);
    expect(chapter.skills).toHaveLength(3);
    // Nothing else free to learn here: prove the free skill (free practice), then the free exam.
    expect(journey.next).toMatchObject({ kind: 'prove', skillId: 'queen-mate' });
  });

  it('keeps a fixed-set skill mastered when later attempts slip', () => {
    // Every skill now has a fixed Mastery Test set, mastered by solving all of
    // it; recent form (needs review) only applies without one (see skillStatus).
    const set = MASTERY_SETS['ladder-mates'];
    const evidence = [
      ...set.map((id, i) => attempt('ladder-mates', id, true, i)),
      ...set.slice(0, 5).map((id, i) => attempt('ladder-mates', id, false, 20 + i)),
    ];
    const skill = buildJourney(inputs({ evidence })).chapters.flatMap((c) => c.skills).find((s) => s.id === 'ladder-mates')!;
    expect(skill.status.state).toBe('mastered');
  });

  it('masters a skill with a fixed set only once the whole set is solved', () => {
    const set = MASTERY_SETS.opposition;
    const skill = (evidence: SkillEvidence[]) => buildJourney(inputs({ evidence })).chapters
      .flatMap((c) => c.skills).find((s) => s.id === 'opposition')!.status;
    expect(skill(set.slice(0, 3).map((id, i) => attempt('opposition', id, true, i))).state).not.toBe('mastered');
    const all = skill(set.map((id, i) => attempt('opposition', id, true, i)));
    expect(all).toMatchObject({ state: 'mastered', distinctSolved: set.length, toMaster: set.length });
  });
});
