import { describe, expect, it, vi } from 'vitest';

vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service' }));
vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('./practiceTablebase', () => ({ lookupPracticeTablebase: async () => { throw new Error('offline'); } }));
vi.mock('./maia', () => ({ clampElo: (elo: number) => elo, humanMoveProbabilities: async () => null }));

const { keepsGoal, puzzleFor, supportsFormat, tacticFor, pickTactic, isTacticId } = await import('./ratingRounds');
const tactics = (await import('./ratingTactics.json')).default as Record<string, { fen: string; setup: { fen: string; uci: string }; answers: string[]; rating: number }>;
const puzzles = (await import('./ratingPuzzles.json')).default as Record<string, { fen: string; answers: string[] }>;
const convertRounds = (await import('./ratingConvert.json')).default as Record<string, { moves: number }>;

const row = (overrides: Record<string, unknown>) => ({ id: 'none', fen: '8/8/8/8/8/8/8/K6k w - - 0 1', theme: 'lucena', level: 1600, side_to_play: 'white', expected_result: 'win', ...overrides }) as any;

describe('which rounds a position can be', () => {
  it('a convert round needs a short win from the built list, a quick hold needs a draw', () => {
    const shortWin = Object.keys(convertRounds)[0];
    expect(supportsFormat(row({ id: shortWin }), 'convert')).toBe(true);
    expect(supportsFormat(row({ id: 'no-such-position' }), 'convert')).toBe(false);
    expect(supportsFormat(row({}), 'hold')).toBe(false);
    expect(supportsFormat(row({ theme: 'philidor', expected_result: 'draw' }), 'hold')).toBe(true);
  });

  it('a puzzle needs a built puzzle; a safe-or-blunder call works anywhere', () => {
    const id = Object.keys(puzzles)[0];
    expect(supportsFormat(row({ id }), 'puzzle')).toBe(true);
    expect(supportsFormat(row({ id: 'no-such-position' }), 'puzzle')).toBe(false);
    expect(supportsFormat(row({}), 'judge')).toBe(true);
    expect(puzzleFor(id)?.answers.length).toBe(1);
  });
});

describe('keepsGoal', () => {
  it('a stalemating move never keeps a win, even though the tablebase calls it a draw for them', () => {
    // Qb6 stalemates the king on a8; Qb7, guarded by the king on c6, mates.
    const fen = 'k7/8/2K5/8/8/8/8/1Q6 w - - 0 1';
    expect(keepsGoal(fen, 'b1b6', 'draw', 'mate')).toBe(false);
    expect(keepsGoal(fen, 'b1b7', 'loss', 'mate')).toBe(true);
  });

  it('in a draw, any move that doesn\'t lose keeps it', () => {
    const fen = 'k7/8/2K5/8/8/8/8/1Q6 b - - 0 1';
    expect(keepsGoal(fen, 'a8a7', 'draw', 'draw')).toBe(true);
    expect(keepsGoal(fen, 'a8a7', 'win', 'draw')).toBe(false);
  });
});

describe('every built puzzle', () => {
  it('opens with the learner to move and a legal answer', async () => {
    const { Chess } = await import('chess.js');
    for (const puzzle of Object.values(puzzles)) {
      const game = new Chess(puzzle.fen);
      const [answer] = puzzle.answers;
      expect(() => game.move({ from: answer.slice(0, 2), to: answer.slice(2, 4), promotion: answer[4] })).not.toThrow();
    }
  });
});

describe('tactics rounds', () => {
  it('has puzzles across the whole rating range, none of which is a lesson puzzle', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const ids = Object.keys(tactics);
    expect(ids.length).toBeGreaterThan(200);
    const ratings = Object.values(tactics).map((t) => t.rating);
    expect(Math.min(...ratings)).toBeLessThan(900);
    expect(Math.max(...ratings)).toBeGreaterThan(1900);
    const lessonIds = new Set<string>();
    for (const dir of ['static/pools/tactics', 'static/pools/strategy']) {
      for (const file of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
        const body = JSON.parse(readFileSync(`${dir}/${file}`, 'utf8'));
        for (const item of body.puzzles ?? body.questions ?? []) lessonIds.add(item.id);
      }
    }
    // The answers are server-only; a puzzle in a public lesson pool would give them away.
    expect(ids.filter((id) => lessonIds.has(id.replace('tactic:', ''))), 'ids also in a lesson pool').toEqual([]);
  });

  it('opens each with the learner to move, a legal setup into it, and a legal answer', async () => {
    const { Chess } = await import('chess.js');
    for (const [id, tactic] of Object.entries(tactics)) {
      expect(isTacticId(id)).toBe(true);
      const before = new Chess(tactic.setup.fen);
      before.move({ from: tactic.setup.uci.slice(0, 2), to: tactic.setup.uci.slice(2, 4), promotion: tactic.setup.uci[4] });
      expect(before.fen(), id).toBe(tactic.fen);
      const [answer] = tactic.answers;
      expect(() => new Chess(tactic.fen).move({ from: answer.slice(0, 2), to: answer.slice(2, 4), promotion: answer[4] }), id).not.toThrow();
    }
  });

  it('is found by puzzleFor as a one-move puzzle, so the existing turn grading accepts it', () => {
    const [id, tactic] = Object.entries(tactics)[0];
    expect(puzzleFor(id)).toMatchObject({ fen: tactic.fen, answers: tactic.answers, kind: 'only-move' });
    expect(tacticFor('tactic:nope')).toBeNull();
    expect(puzzleFor('not-a-puzzle')).toBeNull();
  });

  it('picks one near the target difficulty, never one already used, and none at all when all are used', () => {
    const picked = pickTactic(1500, new Set(), new Set(), () => 0);
    expect(Math.abs(picked!.tactic.rating - 1500)).toBeLessThan(120);
    const used = new Set([picked!.id]);
    expect(pickTactic(1500, used, new Set(), () => 0)!.id).not.toBe(picked!.id);
    expect(pickTactic(1500, new Set(Object.keys(tactics)), new Set())).toBeNull();
  });

  it('prefers a puzzle the player has not seen recently', () => {
    const first = pickTactic(1500, new Set(), new Set(), () => 0)!;
    const next = pickTactic(1500, new Set(), new Set([first.id]), () => 0)!;
    expect(next.id).not.toBe(first.id);
  });
});
