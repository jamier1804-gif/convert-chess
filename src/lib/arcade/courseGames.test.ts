import { describe, expect, it } from 'vitest';
import { courseFromSearch, courseTheme, learnedThemes, MIN_COURSE_POSITIONS } from './courseGames';
import { Chess } from 'chess.js';
import puzzlePool from '../../../static/pools/course-puzzle-pool.json';
import { convertItHasCourse, holdTheDrawCount, puzzleCount, safeOrBlunderCount } from '../server/courseArcade';
import { pickForCourse, type HoldPoolEntry } from '../endgame/holdTheDraw';
import { LEVELS } from '../levels';

describe('course-scoped arcade games', () => {
  it('maps a course to its position theme', () => {
    expect(courseTheme('opposition')).toBe('opposition');
    expect(courseTheme('passed-pawns')).toBe('passed-pawn');
    expect(courseTheme('not-a-course')).toBeNull();
    expect(courseTheme(null)).toBeNull();
  });

  it('only accepts a real course from the link', () => {
    expect(courseFromSearch(new URLSearchParams('level=1200&course=opposition'))).toBe('opposition');
    expect(courseFromSearch(new URLSearchParams('course=<script>'))).toBeNull();
    expect(courseFromSearch(new URLSearchParams('level=1200'))).toBeNull();
  });

  it('offers Convert It only where the course has enough of its own positions', () => {
    expect(MIN_COURSE_POSITIONS).toBeGreaterThan(0);
    for (const id of ['opposition', 'passed-pawns', 'pawn-race', 'square', 'queen-vs-pawn', 'corresponding-squares', 'queen-vs-rook', 'lucena', 'kp-draws', 'queen-vs-pawn-draws']) {
      expect(convertItHasCourse(id), id).toBe(true);
    }
    // Courses whose positions are all draws (or too long for a timed round) get no tile.
    for (const id of ['philidor', 'vancura', 'bn-mate']) {
      expect(convertItHasCourse(id), id).toBe(false);
    }
    expect(convertItHasCourse('not-a-course')).toBe(false);
  });

  it('lists which courses are covered', () => {
    const covered = LEVELS.flatMap((level) => level.skills).filter((skill) => convertItHasCourse(skill.id)).map((skill) => skill.id);
    expect(covered.length).toBeGreaterThan(8);
    console.log('Convert It course tiles:', covered.join(', '));
  });

  it('reviews only courses with every lesson learned', () => {
    const done = new Set<string>();
    const isLearned = (courseId: string, lessonId: string) => done.has(`${courseId}.${lessonId}`);
    expect(learnedThemes(isLearned).size).toBe(0);

    // Opposition has two lessons: one is not enough.
    done.add('pawn-endgame-fundamentals.opposition-white-to-move');
    expect(learnedThemes(isLearned).has('opposition')).toBe(false);

    done.add('pawn-endgame-fundamentals.distant-opposition-1');
    const themes = learnedThemes(isLearned);
    expect(themes.has('opposition')).toBe(true);
    // Nothing the player hasn't learned comes with it.
    expect(themes.has('pawn-race')).toBe(false);
    expect(themes.has('square')).toBe(false);
  });

  it('offers Hold the Draw only on courses with drawn positions of their own', () => {
    for (const id of ['opposition', 'square', 'pawn-race', 'kp-draws', 'sixth-rank', 'king-manoeuvres', 'pawn-play', 'corresponding-squares', 'queen-vs-pawn-draws', 'philidor', 'vancura']) {
      expect(holdTheDrawCount(id), id).toBeGreaterThanOrEqual(MIN_COURSE_POSITIONS);
    }
    // Won positions only (or too long for a round): no draw to hold.
    for (const id of ['passed-pawns', 'queen-vs-pawn', 'lucena', 'queen-vs-rook', 'bn-mate', 'not-a-course']) {
      expect(holdTheDrawCount(id), id).toBe(0);
    }
  });

  it('deals a course run from only the course entries, avoiding repeats', () => {
    const entry = (id: string, archetype: HoldPoolEntry['archetype']) => ({
      id, archetype, theme: 'opposition', fen: '8/8/8/8/8/8/8/K6k w - - 0 1', preFen: null, opening_move: null,
      shallow_eval: 0, deep_eval: 0, saving_moves: ['a1a2'], drawn_by: 'tablebase', min_accurate_moves: 6,
      source_game_url: 'x', difficulty: 0.5, timeLimitSecs: 120, moveCap: 7, level: 1200,
    }) as HoldPoolEntry;
    const entries = [entry('a', 'pawn_ending_opposition'), entry('b', 'pawn_ending_opposition'), entry('c', 'pawn_ending_opposition')];
    expect(pickForCourse([])).toBeNull();
    for (let i = 0; i < 20; i++) {
      expect(pickForCourse(entries, new Set(['a', 'b']))?.id).toBe('c');
    }
    // Everything seen recently: relax the exclusion rather than come back empty.
    expect(pickForCourse(entries, new Set(['a', 'b', 'c']))).not.toBeNull();
  });

  it('every puzzle line is playable and each step says why', () => {
    for (const entry of puzzlePool as { id: string; fen: string; setup: { fen: string; uci: string }; steps: { answers: string[]; reply: string | null; why: string }[] }[]) {
      // The opponent's move leads into the puzzle position.
      const game = new Chess(entry.setup.fen);
      game.move({ from: entry.setup.uci.slice(0, 2), to: entry.setup.uci.slice(2, 4), promotion: entry.setup.uci[4] });
      expect(game.fen().split(' ').slice(0, 2).join(' '), entry.id).toBe(entry.fen.split(' ').slice(0, 2).join(' '));
      entry.steps.forEach((step, i) => {
        for (const uci of step.answers) {
          expect(() => new Chess(game.fen()).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }), `${entry.id} step ${i}`).not.toThrow();
        }
        game.move({ from: step.answers[0].slice(0, 2), to: step.answers[0].slice(2, 4), promotion: step.answers[0][4] });
        // Only the last step ends without an opponent reply.
        expect(!!step.reply, `${entry.id} step ${i} reply`).toBe(i < entry.steps.length - 1);
        if (step.reply) game.move({ from: step.reply.slice(0, 2), to: step.reply.slice(2, 4), promotion: step.reply[4] });
        expect(step.why.length, entry.id).toBeGreaterThan(10);
      });
    }
    expect(puzzleCount('opposition')).toBeGreaterThanOrEqual(MIN_COURSE_POSITIONS);
  });

  it('offers Safe or Blunder on every course that has positions of its own', () => {
    for (const id of ['square', 'opposition', 'passed-pawns', 'pawn-race', 'kp-draws', 'sixth-rank', 'king-manoeuvres', 'pawn-play', 'queen-vs-pawn', 'lucena', 'philidor', 'corresponding-squares', 'queen-vs-pawn-draws', 'bn-mate', 'queen-vs-rook', 'vancura', 'rook-activity']) {
      expect(safeOrBlunderCount(id), id).toBeGreaterThanOrEqual(MIN_COURSE_POSITIONS);
    }
    // No course theme, no drills.
    expect(safeOrBlunderCount('not-a-course')).toBe(0);
  });
});
