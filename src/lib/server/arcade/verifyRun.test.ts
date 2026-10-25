import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { verifyRun, mateRushType, type VerifyContext, type SobDrillRow } from './verifyRun';
import type { TbResult } from './tablebase';
import { ENDGAME_CONFIGS, computeRoundScore } from '$lib/endgame/generate';
import { computeConvertRoundScore, type ConvertPoolEntry } from '$lib/endgame/convertIt';
import { computeHoldRoundScore, type HoldPoolEntry } from '$lib/endgame/holdTheDraw';
import { buildRefutationLine, refutationPoints, SOB_RUN_POSITIONS, solvePoints } from '$lib/arcade/sobScoring';

// K+Q vs K: 1.Kc7 Ka7 (forced) 2.Qb7#.
const KQ_START = 'k7/8/2K5/8/8/8/8/7Q w - - 0 1';
const KQ_MATE = ['c6c7', 'a8a7', 'h1b7'];
// A drawn-looking defence for Hold the Draw tests (White defends).
const HOLD_START = '8/8/8/8/8/5k1p/8/7K w - - 0 1';

/** Plays the first legal move at every ply. */
function firstMoves(fen: string, plies: number): string[] {
  const chess = new Chess(fen);
  const out: string[] = [];
  for (let i = 0; i < plies && !chess.isGameOver(); i++) {
    const m = chess.moves({ verbose: true })[0];
    chess.move(m);
    out.push(m.from + m.to + (m.promotion ?? ''));
  }
  return out;
}

/** A tablebase where every legal move is equally good, with the given verdicts. */
function flatTablebase(root = 'loss', move = 'win') {
  return async (fen: string): Promise<TbResult | null> => {
    const moves = new Chess(fen).moves({ verbose: true }).map((m) => ({ uci: m.from + m.to, category: move, dtz: 1, dtm: 1 }));
    return { category: root, moves };
  };
}

const convertEntry: ConvertPoolEntry = {
  id: 'c1', type: 'queen-vs-rook', fen: KQ_START, preFen: 'k7/8/2K5/8/8/8/8/7Q b - - 0 1',
  startCp: 100000, difficulty: 0.5, timeLimitSecs: 60, moveCap: 40,
};
const holdEntry = {
  id: 'h1', archetype: 'wrong_bishop_rook_pawn', fen: HOLD_START, preFen: null, opening_move: null,
  shallow_eval: 0, deep_eval: 0, saving_moves: [], drawn_by: 'tablebase', min_accurate_moves: 6,
  source_game_url: null, difficulty: 0.5, timeLimitSecs: 100, moveCap: 3,
} as unknown as HoldPoolEntry;

function ctx(over: Partial<VerifyContext> = {}): VerifyContext {
  const now = 1_000_000_000;
  return {
    issuedAt: now - 10 * 60_000,
    now,
    tablebase: async () => null,
    convertPool: [convertEntry],
    holdPool: [holdEntry],
    countdownPool: [{ id: 'p1', steps: [{ auto: true }, {}, { auto: true }, {}] }],
    sobDrills: async () => [],
    gamePositions: async () => [],
    random: () => 0.5,
    ...over,
  };
}

describe('mateRushType', () => {
  it('recognises a real start and rejects anything else', () => {
    expect(mateRushType(KQ_START)).toBe('KQ');
    expect(mateRushType('k7/8/2K5/8/8/8/P7/7Q w - - 0 1')).toBeNull(); // extra pawn
    expect(mateRushType('k7/8/2K5/8/8/8/8/7Q b - - 0 1')).toBeNull(); // wrong side to move
    expect(mateRushType('k7/8/1K6/8/8/8/8/3Q4 w - - 0 1')).toBeNull(); // mate in one
    expect(mateRushType('k6r/8/2K5/8/8/8/8/7Q w - - 0 1')).toBeNull(); // KQ vs rook is never dealt
  });
});

describe('verifyRun: mate-rush', () => {
  it('scores a real mate with the game formula, ignoring any client score', async () => {
    const res = await verifyRun('mate-rush', { rounds: [{ fen: KQ_START, moves: KQ_MATE, elapsedMs: 20_000 }] }, ctx());
    expect(res).toEqual({ ok: true, score: computeRoundScore(ENDGAME_CONFIGS.KQ, 'mated', 20_000, 2), accuracy: 10, bestCombo: null });
  });

  it('scores nothing for a round that never mated', async () => {
    const res = await verifyRun('mate-rush', { rounds: [{ fen: KQ_START, moves: KQ_MATE.slice(0, 2), elapsedMs: 5_000 }] }, ctx());
    expect(res).toMatchObject({ ok: true, score: 0 });
  });

  it('rejects illegal moves, made-up starts, repeats and impossible clocks', async () => {
    const run = (rounds: unknown) => verifyRun('mate-rush', { rounds }, ctx());
    expect(await run([{ fen: KQ_START, moves: ['h1h8', 'a8b8', 'h8b8'], elapsedMs: 1 }])).toMatchObject({ ok: false });
    expect(await run([{ fen: 'k7/8/2K5/8/8/8/P7/7Q w - - 0 1', moves: [], elapsedMs: 1 }])).toMatchObject({ ok: false, reason: 'bad start position' });
    const round = { fen: KQ_START, moves: KQ_MATE, elapsedMs: 1_000 };
    expect(await run([round, round])).toMatchObject({ ok: false, reason: 'repeated start position' });
    expect(await run([{ ...round, elapsedMs: 60 * 60_000 }])).toMatchObject({ ok: false, reason: 'round clocks exceed the run' });
    expect(await run(Array(11).fill(round))).toMatchObject({ ok: false, reason: 'bad round count' });
  });

  it('zeroes a round whose defender did not play the tablebase move', async () => {
    const tablebase = async (fen: string): Promise<TbResult> => {
      const moves = new Chess(fen).moves({ verbose: true }).map((m) => ({ uci: m.from + m.to, category: 'loss', dtz: 1, dtm: -5 }));
      moves.unshift({ uci: 'z9z9', category: 'loss', dtz: 1, dtm: -9 }); // the real best defence
      return { category: 'loss', moves };
    };
    const res = await verifyRun('mate-rush', { rounds: [{ fen: KQ_START, moves: KQ_MATE, elapsedMs: 5_000 }] }, ctx({ tablebase }));
    expect(res).toMatchObject({ ok: true, score: 0, accuracy: 0 });
  });

  it('keeps the round when the defender matched the tablebase', async () => {
    const res = await verifyRun('mate-rush', { rounds: [{ fen: KQ_START, moves: KQ_MATE, elapsedMs: 5_000 }] }, ctx({ tablebase: flatTablebase() }));
    expect(res).toMatchObject({ ok: true, score: 100 });
  });
});

describe('verifyRun: convert-it', () => {
  const round = (over = {}) => ({ fen: KQ_START, moves: KQ_MATE, elapsedMs: 30_000, poolId: 'c1', gamePositionId: null, ...over });

  it('scores a mate inside the time limit', async () => {
    const res = await verifyRun('convert-it', { rounds: [round()] }, ctx());
    expect(res).toMatchObject({ ok: true, score: computeConvertRoundScore('converted', 30_000, 60) });
  });

  it('scores nothing past the time limit or without mate', async () => {
    expect(await verifyRun('convert-it', { rounds: [round({ elapsedMs: 61_000 })] }, ctx())).toMatchObject({ score: 0 });
    expect(await verifyRun('convert-it', { rounds: [round({ moves: KQ_MATE.slice(0, 2) })] }, ctx())).toMatchObject({ score: 0 });
  });

  it('accepts a start one legal move on from the pool predecessor, and nothing else', async () => {
    const afterOpening = new Chess(convertEntry.preFen!);
    afterOpening.move('Kb8');
    const opened = await verifyRun('convert-it', { rounds: [round({ fen: afterOpening.fen(), moves: [] })] }, ctx());
    expect(opened).toMatchObject({ ok: true });
    expect(await verifyRun('convert-it', { rounds: [round({ poolId: 'nope' })] }, ctx())).toMatchObject({ ok: false, reason: 'unknown pool position' });
    expect(await verifyRun('convert-it', { rounds: [round({ fen: HOLD_START })] }, ctx())).toMatchObject({ ok: false, reason: 'bad start position' });
  });

  // Convert It's defender is eased: any move holding out at least half as
  // long as the best counts, a move that collapses (e.g. hangs a piece) doesn't.
  const defenderTablebase = (playedDtz: number) => async (fen: string): Promise<TbResult> => {
    const moves = new Chess(fen).moves({ verbose: true }).map((m) => ({ uci: m.from + m.to, category: 'win', dtz: playedDtz, dtm: 1 }));
    moves.unshift({ uci: 'z9z9', category: 'win', dtz: 20, dtm: 1 }); // the most stubborn defence
    return { category: 'loss', moves };
  };

  it('keeps a round whose defender played a decent but not the most stubborn move', async () => {
    const res = await verifyRun('convert-it', { rounds: [round()] }, ctx({ tablebase: defenderTablebase(10) }));
    expect(res).toMatchObject({ ok: true, score: computeConvertRoundScore('converted', 30_000, 60) });
  });

  it('zeroes a round whose defender collapsed', async () => {
    const res = await verifyRun('convert-it', { rounds: [round()] }, ctx({ tablebase: defenderTablebase(3) }));
    expect(res).toMatchObject({ ok: true, score: 0 });
  });

  it('only allows a game round as the last round, from the player’s own positions', async () => {
    const game = round({ poolId: null, gamePositionId: 'g1' });
    expect(await verifyRun('convert-it', { rounds: [game] }, ctx())).toMatchObject({ ok: false, reason: 'bad game round' });
    const four = [round(), round(), round(), round()];
    expect(await verifyRun('convert-it', { rounds: [...four, game] }, ctx())).toMatchObject({ ok: false, reason: 'unknown game position' });
  });
});

describe('verifyRun: hold-the-draw', () => {
  const round = (moves: string[], over = {}) => ({ fen: HOLD_START, moves, elapsedMs: 20_000, poolId: 'h1', gamePositionId: null, ...over });
  const held = computeHoldRoundScore('held', 0.5);

  it('scores a hold the tablebase confirms is still drawn', async () => {
    const res = await verifyRun('hold-the-draw', { rounds: [round(firstMoves(HOLD_START, 5))] }, ctx({ tablebase: flatTablebase('draw', 'draw') }));
    expect(res).toMatchObject({ ok: true, score: held, accuracy: 20 });
  });

  it('scores nothing when the tablebase says the attacker is winning', async () => {
    const res = await verifyRun('hold-the-draw', { rounds: [round(firstMoves(HOLD_START, 5))] }, ctx({ tablebase: flatTablebase('win', 'loss') }));
    expect(res).toMatchObject({ ok: true, score: 0 });
  });

  it('scores nothing for an early end it cannot confirm', async () => {
    const res = await verifyRun('hold-the-draw', { rounds: [round(firstMoves(HOLD_START, 1))] }, ctx());
    expect(res).toMatchObject({ ok: true, score: 0 });
  });

  it('does not count a long wait as a hold — only surviving the move target', async () => {
    const res = await verifyRun('hold-the-draw', { rounds: [round([], { elapsedMs: 300_000 })] }, ctx());
    expect(res).toMatchObject({ ok: true, score: 0 });
  });

  it('zeroes a hold when a sampled player move gave the draw away', async () => {
    const res = await verifyRun('hold-the-draw', { rounds: [round(firstMoves(HOLD_START, 5))] }, ctx({ tablebase: flatTablebase('draw', 'win') }));
    expect(res).toMatchObject({ ok: true, score: 0 });
  });
});

describe('verifyRun: safe-or-blunder', () => {
  const safe: SobDrillRow = { id: 1, fen: KQ_START, proposed_move_uci: 'c6c7', is_safe: true, difficulty: 1500, refutation_move_uci: null, continuation_moves_uci: null };
  const blunderFen = 'k7/8/8/2K5/8/8/8/7Q b - - 0 1';
  const afterBlunder = new Chess(blunderFen);
  afterBlunder.move({ from: 'a8', to: 'a7' });
  const cont = firstMoves(afterBlunder.fen(), 3);
  const blunder: SobDrillRow = { id: 2, fen: blunderFen, proposed_move_uci: 'a8a7', is_safe: false, difficulty: 1800, refutation_move_uci: null, continuation_moves_uci: JSON.stringify(cont) };
  const sobDrills = async (ids: number[]) => [safe, blunder].filter((d) => ids.includes(d.id));
  const userMoves = buildRefutationLine(blunder)!.filter((p) => p.isUser).map((p) => p.uci);

  it('re-scores calls and refutations by the game rules', async () => {
    const res = await verifyRun('safe-or-blunder', {
      answers: [
        { drillId: 1, call: 'safe', timeLeft: 10, refutation: [] },
        { drillId: 2, call: 'blunder', timeLeft: 5, refutation: userMoves },
      ],
    }, ctx({ sobDrills }));
    const expected = solvePoints(1, 10, 1500) + solvePoints(2, 5, 1800) + refutationPoints(2, 1800);
    expect(res).toEqual({ ok: true, score: expected, accuracy: 100, bestCombo: 2 });
  });

  it('scores no points for a wrong call or missed refutation but lets the run continue', async () => {
    const res = await verifyRun('safe-or-blunder', {
      answers: [
        { drillId: 1, call: 'blunder', timeLeft: 10, refutation: [] },
        { drillId: 2, call: 'blunder', timeLeft: 5, refutation: ['h1h2'] },
      ],
    }, ctx({ sobDrills }));
    expect(res).toMatchObject({ ok: true, score: 0, bestCombo: 0 });
  });

  it('rejects unknown drills, repeats and runs over ten positions', async () => {
    const run = (answers: unknown[]) => verifyRun('safe-or-blunder', { answers }, ctx({ sobDrills }));
    expect(await run([{ drillId: 99, call: 'safe', timeLeft: 1, refutation: [] }])).toMatchObject({ ok: false, reason: 'unknown drill' });
    const a = { drillId: 1, call: 'safe', timeLeft: 1, refutation: [] };
    expect(await run([a, a])).toMatchObject({ ok: false, reason: 'drill answered twice' });
    const many = Array.from({ length: SOB_RUN_POSITIONS + 1 }, (_, i) => ({ drillId: i + 1, call: null, timeLeft: 0, refutation: [] }));
    const rows: SobDrillRow[] = many.map((m) => ({ ...safe, id: m.drillId }));
    expect(await verifyRun('safe-or-blunder', { answers: many }, ctx({ sobDrills: async () => rows }))).toMatchObject({ ok: false, reason: 'bad answer list' });
  });
});

describe('verifyRun: countdown', () => {
  it('counts verified solves on the standard clock', async () => {
    const res = await verifyRun('countdown', { timeSecs: 120, solved: ['p1'], wrongMoves: 2 }, ctx({ issuedAt: 1_000_000_000 - 100_000 }));
    expect(res).toEqual({ ok: true, score: 1, accuracy: 50, bestCombo: null });
  });

  it('rejects a longer clock, unknown puzzles, and runs that outlast the clock', async () => {
    expect(await verifyRun('countdown', { timeSecs: 100000, solved: [], wrongMoves: 0 }, ctx())).toMatchObject({ ok: false, reason: 'only the standard clock ranks' });
    expect(await verifyRun('countdown', { timeSecs: 120, solved: ['zz'], wrongMoves: 0 }, ctx({ issuedAt: 1_000_000_000 - 100_000 }))).toMatchObject({ ok: false, reason: 'unknown puzzle' });
    expect(await verifyRun('countdown', { timeSecs: 120, solved: ['p1'], wrongMoves: 0 }, ctx())).toMatchObject({ ok: false, reason: 'run outlasted its clock' });
  });

  it('rejects more solves than the elapsed time allows', async () => {
    const pool = Array.from({ length: 50 }, (_, i) => ({ id: `q${i}`, steps: [{ auto: true }, {}, { auto: true }, {}] }));
    const res = await verifyRun('countdown', { timeSecs: 120, solved: pool.map((p) => p.id), wrongMoves: 0 }, ctx({ countdownPool: pool, issuedAt: 1_000_000_000 - 20_000 }));
    expect(res).toMatchObject({ ok: false, reason: 'solved faster than the game allows' });
  });

  // Puzzle Rush now shows a "ready" screen before the clock starts: the
  // session token is issued at the player's first move (chargeRunOnFirstMove
  // -> markArcadeRunPlayed), not when the ready screen loads, so time spent
  // reading "Ready?" is never part of the run the server times.
  it('verifies a run whose token was issued at the first move and finished ~120s later', async () => {
    const res = await verifyRun('countdown', { timeSecs: 120, solved: ['p1'], wrongMoves: 0 }, ctx({ issuedAt: 1_000_000_000 - 120_000 }));
    expect(res).toEqual({ ok: true, score: 1, accuracy: 100, bestCombo: null });
  });

  it('rejects a token issued 10 minutes before submission, as if it had been handed out when the ready screen loaded', async () => {
    // This is exactly why the session token has to stay first-move-issued:
    // if beginCountdown() ever handed it out at page load (before the ready
    // screen) instead of at the first move, a player who sat on "Ready?"
    // for a while would make an honest run look like it outlasted its own
    // clock, and get rejected here.
    const res = await verifyRun('countdown', { timeSecs: 120, solved: ['p1'], wrongMoves: 0 }, ctx({ issuedAt: 1_000_000_000 - 10 * 60_000 }));
    expect(res).toMatchObject({ ok: false, reason: 'run outlasted its clock' });
  });
});
