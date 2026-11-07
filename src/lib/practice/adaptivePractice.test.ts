import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CORRECTS_FOR_STEP,
  MISSES_FOR_EASIER,
  OPENING_EASIEST,
  PRACTICE_MODES,
  beginPractice,
  consume,
  holdDrawDifficulty,
  noteResult,
  orderAfterResults,
  playThrough,
  practiceFromEntries,
  puzzleLineDifficulty,
  remainingCount,
  takeNext,
  unsolvedForConcept,
  unorderedDifficulty,
} from './adaptivePractice';

const item = (id: string, difficulty: number) => ({ id, difficulty });

function drain(items: { id: string; difficulty: number }[], retryMisses: boolean, correct: (id: string) => boolean) {
  return playThrough(items, retryMisses, (id) => correct(id));
}

describe('easy-start order', () => {
  const mixed = [item('hard', 3), item('mid', 2), item('easy', 1), item('easier', 0), item('also-easy', 0)];

  it('serves the easiest available first, and the first three are those', () => {
    const served = drain(mixed, false, () => true);
    expect(served.slice(0, OPENING_EASIEST)).toEqual(['easier', 'also-easy', 'easy']);
    expect(served).toEqual(['easier', 'also-easy', 'easy', 'mid', 'hard']);
  });

  it('keeps a tied difficulty in the order the set already had', () => {
    const tied = ['a', 'b', 'c', 'd'].map((id) => item(id, 0));
    expect(drain(tied, false, () => true)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('does not treat a larger eval as harder', () => {
    const rows = [
      { id: 'later', startCp: 100, saving_moves: ['a'] },
      { id: 'earlier', startCp: 90000, saving_moves: ['a'] },
    ];
    // The constant signal ignores startCp. File order is the order.
    const run = practiceFromEntries(rows, unorderedDifficulty, false);
    expect(run.ids).toEqual(['later', 'earlier']);
    expect(unorderedDifficulty()).toBe(0);
  });
});

describe('two misses go easier, three corrects step up', () => {
  // Five easy rows, then three harder ones. The opening takes the first
  // three easy rows and the third correct steps into the harder bucket,
  // leaving two easy rows unseen.
  const items = [
    ...['e1', 'e2', 'e3', 'e4', 'e5'].map((id) => item(id, 0)),
    ...['h1', 'h2', 'h3'].map((id) => item(id, 1)),
  ];

  it('steps to the next harder bucket after three corrects, without dropping the easier ones', () => {
    const served = drain(items, false, () => true);
    expect(served.slice(0, 3)).toEqual(['e1', 'e2', 'e3']);
    expect(served[3]).toBe('h1');
    expect(new Set(served)).toEqual(new Set(items.map((row) => row.id)));
    expect(served.filter((id) => id.startsWith('e'))).toEqual(['e1', 'e2', 'e3', 'e4', 'e5']);
  });

  it('after two misses on the harder bucket, the next serve is an easier one not shown yet', () => {
    const served = drain(items, true, (id) => !id.startsWith('h'));
    expect(served.slice(0, 3)).toEqual(['e1', 'e2', 'e3']);
    expect(served[3]).toBe('h1');
    expect(served[4]).toBe('h2');
    // h1 and h2 were misses. They wait behind the unseen easy rows.
    expect(served[5]).toBe('e4');
    expect(served.slice(5, 7)).toEqual(['e4', 'e5']);
    expect(served).toContain('h3');
    // The first h1 is the step up. Its requeue waits until the easier unseen rows are done.
    const requeued = served.indexOf('h1', served.indexOf('h1') + 1);
    expect(requeued).toBeGreaterThan(served.indexOf('e5'));
  });

  it('resets a streak when the other result lands, and will not step past the ends', () => {
    let run = beginPractice([item('only', 0), item('two', 1)], false);
    const first = takeNext(run);
    run = noteResult(first.run, first.id!, false);
    expect(run.missStreak).toBe(1);
    expect(run.correctStreak).toBe(0);
    const second = takeNext(run);
    run = noteResult(second.run, second.id!, true);
    expect(run.missStreak).toBe(0);
    expect(run.correctStreak).toBe(1);
    // Nothing easier than the first bucket, and nothing is left to step to
    // once both buckets have been opened. The set is exactly those two ids.
    expect(remainingCount(run)).toBe(0);
    expect([first.id, second.id].sort()).toEqual(['only', 'two']);
  });

  it('needs a fresh streak after a step: two corrects do not step, the third does', () => {
    const many = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, index) => item(id, index < 4 ? 0 : 1));
    let run = beginPractice(many, false);
    const seen: string[] = [];
    for (let n = 0; n < 3; n += 1) {
      const taken = takeNext(run);
      seen.push(taken.id!);
      run = noteResult(taken.run, taken.id!, true);
    }
    expect(run.correctStreak).toBe(0); // the third correct spent the streak on the step
    const fourth = takeNext(run);
    expect(seen).toEqual(['a', 'b', 'c']);
    expect(fourth.id).toBe('e');
    run = noteResult(fourth.run, fourth.id!, true);
    expect(run.correctStreak).toBe(1);
    expect(run.correctStreak).toBeLessThan(CORRECTS_FOR_STEP);
  });

  it('a single miss does not drop, and a miss is not the next serve', () => {
    let run = beginPractice(items, true);
    const seen: string[] = [];
    for (let n = 0; n < 3; n += 1) {
      const taken = takeNext(run);
      seen.push(taken.id!);
      run = noteResult(taken.run, taken.id!, true);
    }
    const harder = takeNext(run);
    run = noteResult(harder.run, harder.id!, false);
    expect(run.missStreak).toBe(1);
    expect(run.missStreak).toBeLessThan(MISSES_FOR_EASIER);
    const following = takeNext(run);
    expect(following.id).not.toBe(harder.id);
    expect(following.id).toBe('h2');
  });
});

describe('set length, duplicates, resume, concepts', () => {
  it('plays a full 30 without shortening or repeating', () => {
    const items = Array.from({ length: 30 }, (_, index) => item(`p-${index}`, index % 5));
    const served = drain(items, false, () => true);
    expect(served).toHaveLength(30);
    expect(new Set(served).size).toBe(30);
  });

  it('keeps a short set short and a long set long', () => {
    expect(drain(Array.from({ length: 8 }, (_, i) => item(`s-${i}`, 0)), false, () => true)).toHaveLength(8);
    expect(drain(Array.from({ length: 40 }, (_, i) => item(`l-${i}`, i)), true, () => true)).toHaveLength(40);
  });

  it('does not duplicate an id to fill the queue', () => {
    const served = drain([item('same', 0), item('same', 1), item('other', 0)], false, () => true);
    expect(served).toEqual(['same', 'other']);
  });

  it('a resumed sitting is the unsolved rows only, easiest first', () => {
    const pool = [
      { id: 'hard', theme: 'opposition', difficulty: 2 },
      { id: 'solved', theme: 'opposition', difficulty: 0 },
      { id: 'left', theme: 'opposition', difficulty: 1 },
      { id: 'other-course', theme: 'square', difficulty: 0 },
    ];
    const left = unsolvedForConcept(pool, 'opposition', new Set(['solved']));
    const served = drain(left.map((row) => item(row.id, row.difficulty)), false, () => true);
    expect(served).toEqual(['left', 'hard']);
    expect(served).not.toContain('solved');
    expect(served).not.toContain('other-course');
  });

  it('two concepts do not share a queue', () => {
    const pool = [
      { id: 'o1', theme: 'opposition' },
      { id: 's1', theme: 'square' },
      { id: 'o2', theme: 'opposition' },
    ];
    expect(unsolvedForConcept(pool, 'opposition', new Set()).map((row) => row.id)).toEqual(['o1', 'o2']);
    expect(unsolvedForConcept(pool, 'square', new Set()).map((row) => row.id)).toEqual(['s1']);
  });
});

describe('the five modes use only their real signal', () => {
  it('lists every practice mode once', () => {
    expect(PRACTICE_MODES.map((mode) => mode.id)).toEqual([
      'mastery', 'convert-it', 'hold-the-draw', 'safe-or-blunder', 'puzzles',
    ]);
  });

  it('Hold the Draw ranks a wider draw easier and ignores the flat difficulty and the eval', () => {
    const wide = { id: 'wide', saving_moves: ['a', 'b', 'c'], difficulty: 0.5, deep_eval: 0, shallow_eval: 40 };
    const narrow = { id: 'narrow', saving_moves: ['a'], difficulty: 0.5, deep_eval: 0, shallow_eval: -80 };
    expect(holdDrawDifficulty(wide)).toBeLessThan(holdDrawDifficulty(narrow));
    const mode = PRACTICE_MODES.find((entry) => entry.id === 'hold-the-draw')!;
    const served = drain(
      [narrow, wide].map((row) => item(row.id, mode.difficulty(row))),
      mode.retryMisses,
      () => true,
    );
    expect(served).toEqual(['wide', 'narrow']);
  });

  it('Puzzles rank a shorter line first and do not read an eval', () => {
    const mode = PRACTICE_MODES.find((entry) => entry.id === 'puzzles')!;
    const long = { id: 'long', steps: [{}, {}, {}], startCp: 10 };
    const short = { id: 'short', steps: [{}], startCp: 90000 };
    expect(puzzleLineDifficulty(short)).toBeLessThan(puzzleLineDifficulty(long));
    const served = drain(
      [long, short].map((row) => item(row.id, mode.difficulty(row))),
      mode.retryMisses,
      () => true,
    );
    expect(served.slice(0, 2)).toEqual(['short', 'long']);
  });

  it('unknown Mastery, Convert It, and Safe or Blunder ids stay in order instead of a fabricated rank', () => {
    for (const id of ['mastery', 'convert-it', 'safe-or-blunder'] as const) {
      const mode = PRACTICE_MODES.find((entry) => entry.id === id)!;
      expect(mode.signal).toBeTruthy();
      const rows = [
        { id: 'not-a-real-position-1', startCp: 100, difficulty: 2000, level: 1600 },
        { id: 'not-a-real-position-2', startCp: 99900, difficulty: 1000, level: 1000 },
        { id: 'not-a-real-position-3', startCp: 50, difficulty: 1500, level: 1400 },
      ];
      const served = drain(rows.map((row) => item(row.id, mode.difficulty(row))), mode.retryMisses, () => true);
      expect(served, id).toEqual(rows.map((row) => row.id));
    }
  });

  it('each mode can run a 30-position set with no duplicates', () => {
    for (const mode of PRACTICE_MODES) {
      const rows = Array.from({ length: 30 }, (_, index) => ({
        id: `${mode.id}-${index}`,
        saving_moves: Array.from({ length: (index % 4) + 1 }, () => 'm'),
        steps: Array.from({ length: (index % 3) + 1 }, () => ({})),
      }));
      const served = drain(
        rows.map((row) => item(row.id, mode.difficulty(row))),
        mode.retryMisses,
        () => true,
      );
      expect(served, mode.id).toHaveLength(30);
      expect(new Set(served).size, mode.id).toBe(30);
    }
  });
});

describe('existing hint and explanation surfaces stay', () => {
  it('does not add a model call, and puts the previous text back', () => {
    const puzzles = readFileSync('src/routes/puzzles/+page.svelte', 'utf8');
    const convert = readFileSync('src/routes/convert-it/+page.svelte', 'utf8');
    const hold = readFileSync('src/routes/hold-the-draw/+page.svelte', 'utf8');
    const sob = readFileSync('src/routes/safe-or-blunder/+page.svelte', 'utf8');
    const session = readFileSync('src/lib/components/session/SessionPlayer.svelte', 'utf8');
    for (const source of [puzzles, convert, hold, sob, session]) {
      expect(source).not.toMatch(/anthropic|generateHint|openai/i);
      expect(source).not.toContain('WRONG_MOVE_ENCOURAGEMENT');
    }
    expect(puzzles).toContain('current.steps[step].why');
    expect(puzzles).toContain('orig: answer.slice(0, 2)');
    expect(convert).toContain('class="ci-hint"');
    expect(convert).toContain('useHint');
    expect(hold).toContain('Held instead:');
    expect(sob).toContain('PATTERN_MISSED_MESSAGE[drill.pattern_tag]');
    expect(sob).toContain('sequenceMoves.length > 0');
    expect(session).toContain('void loadReview(index, moves)');
    expect(session).toContain('The only move was');
  });

  it('the rating test is not wired to this scheduler', () => {
    for (const path of ['src/lib/server/ratingStart.ts', 'src/lib/journey/rating.ts', 'src/routes/rating-test/+page.svelte']) {
      expect(readFileSync(path, 'utf8'), path).not.toContain('adaptivePractice');
    }
  });
});

describe('mastery tail follows the same streaks', () => {
  const items = [
    ...['e1', 'e2', 'e3', 'e4', 'e5'].map((id) => ({ id, difficulty: 0 })),
    ...['h1', 'h2', 'h3'].map((id) => ({ id, difficulty: 1 })),
  ];

  it('starts at the easiest band and steps up after three corrects, keeping every id', () => {
    const order = orderAfterResults(items, [], false);
    expect(order.slice(0, 3)).toEqual(['e1', 'e2', 'e3']);
    const after = orderAfterResults(items, [
      { id: 'e1', correct: true },
      { id: 'e2', correct: true },
      { id: 'e3', correct: true },
    ], false);
    expect(after[0]).toBe('h1');
    expect(new Set(after)).toEqual(new Set(['e4', 'e5', 'h1', 'h2', 'h3']));
  });

  it('two misses on the harder band bring an easier unseen id next, without repeating the miss', () => {
    const after = orderAfterResults(items, [
      { id: 'e1', correct: true },
      { id: 'e2', correct: true },
      { id: 'e3', correct: true },
      { id: 'h1', correct: false },
      { id: 'h2', correct: false },
    ], false);
    expect(after[0]).toBe('e4');
    expect(after).not.toContain('h1');
    expect(after).not.toContain('h2');
    expect(consume(beginPractice(items, false), 'e1').served).toBe(1);
  });
});
