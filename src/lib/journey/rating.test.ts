import { describe, expect, it } from 'vitest';
import { capRating, difficultyOf, fitRating, roundDifficulty, tacticDifficulty, RATING_TACTIC_ROUNDS, TACTICS_SKILL, nextTestSlot, openingSlot, rateTest, ratingLabel, ratingPrior, solveChance, stopsEarly, testableTiers, tierOfSkill, warmupSlot, warmupTier, RATING_MAX, RATING_MIN, RATING_ROUND_PLAN, RATING_TEST_SIZE, TEST_PRIOR, WARMUP_ITEMS } from './rating';

const prior = ratingPrior(null);

describe('rating model', () => {
  it('rates a player who solves everything up to 1400 and nothing above it near 1400', () => {
    const graded = [
      ...['queen-mate', 'rook-mate', 'square', 'opposition', 'kp-draws', 'pawn-play'].map((skillId) => ({ skillId, passed: true })),
      ...['lucena', 'philidor', 'rook-activity', 'corresponding-squares'].map((skillId) => ({ skillId, passed: false })),
    ];
    const { rating } = rateTest(graded, prior);
    expect(rating).toBeGreaterThanOrEqual(1300);
    expect(rating).toBeLessThanOrEqual(1500);
  });

  it('never claims more than 200 above the hardest position solved', () => {
    const results = Array.from({ length: 10 }, () => ({ difficulty: difficultyOf(1000), passed: true, weight: 1 }));
    const fit = fitRating(results, prior);
    expect(capRating(fit.rating, results)).toBeLessThanOrEqual(1100);
  });

  it('sits at the bottom of the ladder when nothing is solved', () => {
    const { rating } = rateTest(['queen-mate', 'rook-mate', 'ladder-mates'].map((skillId) => ({ skillId, passed: false })), prior);
    expect(rating).toBe(600);
  });

  it('tells apart zero, one and two solved at the bottom tier', () => {
    const run = (solved: number) => rateTest(Array.from({ length: 10 }, (_, i) => ({ skillId: 'rook-mate', passed: i < solved })), TEST_PRIOR).rating;
    const [none, one, two] = [run(0), run(1), run(2)];
    expect(none).toBeLessThan(one);
    expect(one).toBeLessThan(two);
  });

  it('gets more certain with more results', () => {
    const few = fitRating([{ difficulty: 1100, passed: true, weight: 1 }], prior);
    const many = fitRating(Array.from({ length: 10 }, (_, i) => ({ difficulty: 1100, passed: i % 2 === 0, weight: 1 })), prior);
    expect(many.sd).toBeLessThan(few.sd);
  });
});

describe('adaptive test', () => {
  it('asks the tier nearest the current rating', () => {
    expect(nextTestSlot(900, [], () => 0).tier).toBe(1000);
    expect(nextTestSlot(1500, [], () => 0).tier).toBe(1600);
    expect(nextTestSlot(2400, [], () => 0).tier).toBe(testableTiers().at(-1)!.id);
  });

  it('picks a technique not yet used in this test', () => {
    const first = nextTestSlot(900, [], () => 0);
    const second = nextTestSlot(900, [first.skillId], () => 0);
    expect(second.skillId).not.toBe(first.skillId);
    expect(second.tier).toBe(1000);
  });
});

describe('warm-up', () => {
  it('floors at the lowest tier for a guest start', () => {
    expect(warmupTier(900)).toBe(1000); // nextTestSlot already picks the bottom tier for 900
  });

  it('is one tier below where nextTestSlot would otherwise start', () => {
    expect(warmupTier(1300)).toBe(1200); // nextTestSlot(1300) picks 1400
    expect(warmupTier(1900)).toBe(1800); // nextTestSlot(1900) picks 2000 (the hardest tier)
  });

  it('deals two different skills from the same warm-up tier', () => {
    const tier = warmupTier(900);
    const first = warmupSlot(tier, [], () => 0);
    const second = warmupSlot(tier, [first.skillId], () => 0);
    expect(first.tier).toBe(tier);
    expect(second.tier).toBe(tier);
    expect(second.skillId).not.toBe(first.skillId);
  });

  it('opens a bottom-tier warm-up with the ladder mate, same as before', () => {
    const tier = warmupTier(900);
    const slot = openingSlot(warmupSlot(tier, [], () => 0));
    expect(slot).toEqual({ tier: 1000, skillId: 'ladder-mates', theme: 'ladder-mate' });
  });

  it('has exactly two warm-up items', () => {
    expect(WARMUP_ITEMS).toBe(2);
  });
});

describe('the top of the scale', () => {
  it('is what solving the hardest tested tier can show, so it is reachable', () => {
    expect(RATING_MAX).toBe(2100);
    const allSolved = Array.from({ length: 10 }, () => ({ skillId: 'queen-vs-rook', passed: true }));
    expect(rateTest(allSolved, ratingPrior(2400)).rating).toBe(RATING_MAX);
  });
});

// Plays a whole adaptive test the way the server does (levelExams
// nextRatingPosition): fit the results so far against TEST_PRIOR, then deal
// from nextTestSlot with the staircase step from the last answer.
function simulate(start: number, answer: (item: number, tier: number) => boolean, random: () => number = () => 0) {
  const graded: { skillId: string; passed: boolean }[] = [];
  const tiers: number[] = [];
  let slot = nextTestSlot(start, [], random);
  for (let item = 0; item < 10; item++) {
    const passed = answer(item, slot.tier);
    graded.push({ skillId: slot.skillId, passed });
    tiers.push(slot.tier);
    const fit = fitRating(graded.map((g) => ({ difficulty: difficultyOf(tierOfSkill(g.skillId)!), passed: g.passed, weight: 1 })), TEST_PRIOR);
    slot = nextTestSlot(fit.rating, graded.map((g) => g.skillId), random, undefined, { tier: slot.tier, passed });
  }
  return { rating: rateTest(graded, TEST_PRIOR).rating, tiers };
}

describe('staircase dealing (one miss costs the same wherever it falls)', () => {
  it('steps up a tier after a pass and down a tier after a miss', () => {
    // The fit alone says 1000 here, but a pass at 1400 deals at least 1600.
    expect(nextTestSlot(900, [], () => 0, undefined, { tier: 1400, passed: true }).tier).toBe(1600);
    expect(nextTestSlot(1900, [], () => 0, undefined, { tier: 1600, passed: false }).tier).toBe(1400);
    // The fit can still move further than one tier.
    expect(nextTestSlot(1900, [], () => 0, undefined, { tier: 1200, passed: true }).tier).toBe(2000);
    // Clamped to the tested tiers.
    expect(nextTestSlot(900, [], () => 0, undefined, { tier: 1000, passed: false }).tier).toBe(1000);
    expect(nextTestSlot(2400, [], () => 0, undefined, { tier: 2000, passed: true }).tier).toBe(2000);
  });

  // Magnus's simulation cases (21 Oct review, from a 960 and a 1090 start).
  for (const start of [960, 1090]) {
    it(`scores 9/10 at about 1960–2020 wherever the miss falls (start ${start})`, () => {
      const last = simulate(start, (item) => item !== 9).rating;
      for (let miss = 0; miss < 10; miss++) {
        const run = simulate(start, (item) => item !== miss);
        expect(run.rating, `miss at item ${miss + 1}`).toBeGreaterThanOrEqual(1950);
        expect(run.rating, `miss at item ${miss + 1}`).toBeLessThanOrEqual(2030);
        expect(Math.abs(run.rating - last), `miss at item ${miss + 1}`).toBeLessThanOrEqual(100);
        expect(run.tiers, `miss at item ${miss + 1} still reaches the 2000+ tier`).toContain(2000);
      }
    });

    it(`scores a strong run with a miss on item 1 far above a run that gave up 7 (start ${start})`, () => {
      const missFirst = simulate(start, (item) => item !== 0);
      expect(missFirst.rating).toBeGreaterThanOrEqual(1950); // was 1350 from 960
      const threeThenGiveUp = simulate(start, (item) => item < 3);
      expect(threeThenGiveUp.rating).toBeLessThanOrEqual(1150); // was 1470
      expect(missFirst.rating).toBeGreaterThan(threeThenGiveUp.rating);
    });

    it(`deals 2000+ positions to a perfect run, which reaches the top (start ${start})`, () => {
      const perfect = simulate(start, () => true);
      expect(perfect.rating).toBe(RATING_MAX);
      expect(perfect.tiers.slice(-5).every((tier) => tier === 2000)).toBe(true);
    });
  }

  it('is still accurate for noisy players of known strength', () => {
    let seed = 12345;
    const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (const truth of [1000, 1400, 1800]) {
      const runs = Array.from({ length: 400 }, () => simulate(1400, (_, tier) => rand() < 1 / (1 + 10 ** ((difficultyOf(tier as 1000) - truth) / 200)), rand).rating);
      const mean = runs.reduce((a, b) => a + b, 0) / runs.length;
      expect(Math.abs(mean - truth), `true ${truth}, mean ${mean}`).toBeLessThan(60);
    }
  });

  it('scores more solves higher than far fewer, for every miss pattern', () => {
    const byPasses = new Map<number, number[]>();
    for (let mask = 0; mask < 1024; mask++) {
      const passes = [...Array(10)].filter((_, i) => mask & (1 << i)).length;
      const { rating } = simulate(960, (item) => !!(mask & (1 << item)));
      byPasses.set(passes, [...(byPasses.get(passes) ?? []), rating]);
    }
    const range = (n: number) => ({ min: Math.min(...byPasses.get(n)!), max: Math.max(...byPasses.get(n)!) });
    // Before: 9 solved could score 1350 while 3 solved scored 1470.
    expect(range(9).min).toBeGreaterThan(range(8).max - 100);
    expect(range(9).min).toBeGreaterThan(range(3).max);
    expect(range(8).min).toBeGreaterThan(range(3).max);
  });
});

// Plays a whole test with the new warm-up policy, the way nextRatingPosition
// does: items 1-2 from the fixed warm-up tier, item 3 from the tier nearest
// the fit with no staircase (previous ignored), items 4-10 with the normal
// staircase from the last answer.
function simulateWarmup(start: number, answer: (item: number, tier: number) => boolean, random: () => number = () => 0) {
  const graded: { skillId: string; passed: boolean }[] = [];
  const tiers: number[] = [];
  const tier = warmupTier(start);
  let slot = warmupSlot(tier, [], random);
  let previous: { tier: typeof slot.tier; passed: boolean } | null = null;
  for (let item = 0; item < 10; item++) {
    const passed = answer(item, slot.tier);
    graded.push({ skillId: slot.skillId, passed });
    tiers.push(slot.tier);
    const usedSkills = graded.map((g) => g.skillId);
    if (item + 1 < WARMUP_ITEMS) {
      slot = warmupSlot(tier, usedSkills, random);
    } else {
      const fit = fitRating(graded.map((g) => ({ difficulty: difficultyOf(tierOfSkill(g.skillId)!), passed: g.passed, weight: 1 })), TEST_PRIOR);
      slot = nextTestSlot(fit.rating, usedSkills, random, undefined, item + 1 === WARMUP_ITEMS ? null : previous);
    }
    previous = { tier: slot.tier, passed };
  }
  return { rating: rateTest(graded, TEST_PRIOR).rating, tiers };
}

/** A seeded player of true rating `truth`, answering on the model's own logistic curve. */
function seededPlayer(truth: number, random: () => number) {
  return (_item: number, tier: number) => random() < solveChance(truth, difficultyOf(tier as 1000));
}

describe('old vs new policy: Monte-Carlo accuracy at the guest start (900)', () => {
  const START = 900;
  const RUNS = 500;
  const TRUTHS = [700, 1000, 1300, 1500, 1800, 2100];

  function makeRand(seed: number) {
    let s = seed;
    return () => (s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  }

  function stats(truth: number, policy: (start: number, answer: (item: number, tier: number) => boolean, random: () => number) => { rating: number }) {
    let errSum = 0, biasSum = 0;
    for (let run = 0; run < RUNS; run++) {
      // Same seed per run for both policies: paired comparison, not luck.
      const random = makeRand(truth * 100_003 + run);
      const { rating } = policy(START, seededPlayer(truth, random), random);
      errSum += Math.abs(rating - truth);
      biasSum += rating - truth;
    }
    return { mae: errSum / RUNS, bias: biasSum / RUNS };
  }

  for (const truth of TRUTHS) {
    it(`is not meaningfully less accurate than the old policy for a true ${truth}`, () => {
      const old = stats(truth, simulate);
      const warm = stats(truth, simulateWarmup);
      expect(warm.mae, `true ${truth}: old MAE ${old.mae.toFixed(1)}, new MAE ${warm.mae.toFixed(1)}`).toBeLessThanOrEqual(old.mae + 40);
      expect(Math.abs(warm.bias), `true ${truth}: new bias ${warm.bias.toFixed(1)}`).toBeLessThan(80);
    });
  }

  it('still reaches RATING_MAX on an all-pass run and RATING_MIN on an all-miss run', () => {
    expect(simulateWarmup(START, () => true).rating).toBe(RATING_MAX);
    expect(simulateWarmup(START, () => false).rating).toBe(RATING_MIN);
  });

  it('raises the mean number solved for mid-strength players', () => {
    const solvedCount = (policy: typeof simulate, truth: number) => {
      let total = 0;
      for (let run = 0; run < RUNS; run++) {
        const random = makeRand(truth * 100_003 + run);
        const graded: boolean[] = [];
        policy(START, (item, tier) => {
          const passed = seededPlayer(truth, random)(item, tier);
          graded.push(passed);
          return passed;
        }, random);
        total += graded.filter(Boolean).length;
      }
      return total / RUNS;
    };
    for (const truth of [1000, 1300, 1500]) {
      const oldMean = solvedCount(simulate, truth);
      const newMean = solvedCount(simulateWarmup, truth);
      expect(newMean, `true ${truth}: old mean solved ${oldMean.toFixed(2)}, new ${newMean.toFixed(2)}`).toBeGreaterThanOrEqual(oldMean);
    }
  }, 20_000); // Grid-search fitRating over RUNS*3*2 simulated tests is real compute; under load this can pass 5s.
});

describe('unstocked themes', () => {
  const expert = new Set(['bn-mate', 'vancura', 'queen-vs-rook']);
  const stocked = (theme: string) => !expert.has(theme);

  it('never deals a tier whose pools are empty, even after a pass at the tier below', () => {
    expect(nextTestSlot(2400, [], () => 0, undefined, null, stocked).tier).toBe(1800);
    expect(nextTestSlot(1900, [], () => 0, undefined, { tier: 1800, passed: true }, stocked).tier).toBe(1800);
  });

  it('skips an unstocked skill but keeps its tier', () => {
    const slot = nextTestSlot(1900, [], () => 0, undefined, null, (theme) => theme !== 'bn-mate');
    expect(slot.tier).toBe(2000);
    expect(slot.skillId).not.toBe('bn-mate');
  });

  it('keeps every tier if nothing reads as stocked', () => {
    expect(nextTestSlot(2400, [], () => 0, undefined, null, () => false).tier).toBe(testableTiers().at(-1)!.id);
  });
});

describe('ratingLabel', () => {
  it('shows 2000+ at the top, where the test cannot separate ratings', () => {
    expect(ratingLabel(1990)).toBe('1990');
    expect(ratingLabel(2000)).toBe('2000+');
    expect(ratingLabel(2100, (n) => n.toLocaleString('en-GB'))).toBe('2,000+');
  });
});

describe('openingSlot', () => {
  it('opens a bottom-tier test with the ladder mate', () => {
    expect(openingSlot({ tier: 1000, skillId: 'rook-mate', theme: 'rook-mate' })).toEqual({ tier: 1000, skillId: 'ladder-mates', theme: 'ladder-mate' });
  });

  it('leaves a higher start alone, and keeps the slot when the ladder mate has no stock', () => {
    const higher = { tier: 1400 as const, skillId: 'x', theme: 'lucena' as const };
    expect(openingSlot(higher)).toBe(higher);
    const rook = { tier: 1000 as const, skillId: 'rook-mate', theme: 'rook-mate' as const };
    expect(openingSlot(rook, undefined, (theme) => theme !== 'ladder-mate')).toBe(rook);
  });
});

describe('stopsEarly', () => {
  const miss = (skillId: string) => ({ skillId, passed: false });
  const hit = (skillId: string) => ({ skillId, passed: true });

  it('ends the test after three misses in a row on the lowest tier', () => {
    expect(stopsEarly([miss('queen-mate'), miss('rook-mate'), miss('ladder-mates')])).toBe(true);
    // A miss higher up first, then three at the bottom: still a beginner.
    expect(stopsEarly([miss('square'), miss('queen-mate'), miss('rook-mate'), miss('queen-mate')])).toBe(true);
  });

  it('keeps going after fewer than three, or once a bottom position is solved', () => {
    expect(stopsEarly([miss('queen-mate'), miss('rook-mate')])).toBe(false);
    expect(stopsEarly([miss('queen-mate'), miss('rook-mate'), hit('queen-mate')])).toBe(false);
    // The 860 player from 31 Oct: two bottom misses, then a solve.
    expect(stopsEarly([hit('queen-mate'), miss('lucena'), miss('kp-draws'), miss('square'), miss('queen-mate'), miss('rook-mate'), hit('queen-mate')])).toBe(false);
  });

  it('only counts misses on the lowest tier', () => {
    expect(stopsEarly([miss('square'), miss('opposition'), miss('pawn-race')])).toBe(false);
    expect(stopsEarly([miss('square'), miss('queen-mate'), miss('rook-mate')])).toBe(false);
  });
});

describe('mixed rounds', () => {
  it('plans a round for every position: mostly puzzles and calls, three short play-outs', () => {
    expect(RATING_ROUND_PLAN).toHaveLength(RATING_TEST_SIZE);
    const count = (format: string) => RATING_ROUND_PLAN.filter((f) => f === format).length;
    expect([count('puzzle'), count('judge'), count('convert'), count('hold')]).toEqual([4, 3, 2, 1]);
  });

  it('a safe-or-blunder call counts half as much as a solved position', () => {
    const tier = testableTiers()[2];
    const skillId = tier.skills.find((skill) => skill.examTheme)!.id;
    const judged = rateTest([{ skillId, passed: true, format: 'judge' }], TEST_PRIOR).rating;
    const solved = rateTest([{ skillId, passed: true, format: 'puzzle' }], TEST_PRIOR).rating;
    expect(judged).toBeLessThan(solved);
    expect(judged).toBeGreaterThan(TEST_PRIOR.mean);
  });
});

describe('tactics rounds in the one rating', () => {
  it('count at their own difficulty, on the same scale as the endgame tiers', () => {
    expect(roundDifficulty({ skillId: TACTICS_SKILL, difficulty: 1500 })).toBe(1500);
    expect(roundDifficulty({ skillId: 'lucena' })).toBe(difficultyOf(tierOfSkill('lucena')!));
    expect(roundDifficulty({ skillId: 'not-a-skill' })).toBeNull();
  });

  it('keeps a puzzle rating inside the range the endgame tiers cover', () => {
    const tiers = testableTiers();
    expect(tacticDifficulty(500)).toBe(difficultyOf(tiers[0].id));
    expect(tacticDifficulty(2900)).toBe(difficultyOf(tiers.at(-1)!.id));
    expect(tacticDifficulty(1500)).toBe(1500);
  });

  it('moves the rating: solving a hard tactic raises it, missing an easy one lowers it', () => {
    const base = [{ skillId: 'lucena', passed: true }, { skillId: 'philidor', passed: true }];
    const without = rateTest(base, TEST_PRIOR).rating;
    expect(rateTest([...base, { skillId: TACTICS_SKILL, passed: true, difficulty: 1900 }], TEST_PRIOR).rating).toBeGreaterThanOrEqual(without);
    expect(rateTest([...base, { skillId: TACTICS_SKILL, passed: false, difficulty: 900 }], TEST_PRIOR).rating).toBeLessThan(without);
  });

  it('skips a round that has neither a tier nor a difficulty', () => {
    expect(rateTest([{ skillId: 'lucena', passed: true }, { skillId: 'mystery', passed: false }], TEST_PRIOR))
      .toEqual(rateTest([{ skillId: 'lucena', passed: true }], TEST_PRIOR));
  });

  it('plans its tactics rounds inside the test, as puzzle rounds, and not in the warm-up', () => {
    for (const round of RATING_TACTIC_ROUNDS) {
      expect(round).toBeGreaterThanOrEqual(WARMUP_ITEMS);
      expect(round).toBeLessThan(RATING_TEST_SIZE);
      expect(RATING_ROUND_PLAN[round]).toBe('puzzle');
    }
  });
});
