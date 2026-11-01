import { describe, expect, it, vi } from 'vitest';

vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service' }));
vi.mock('$env/dynamic/private', () => ({ env: {} }));
vi.mock('./practiceTablebase', () => ({ lookupPracticeTablebase: async () => { throw new Error('offline'); } }));
vi.mock('./maia', () => ({ clampElo: (elo: number) => elo, humanMoveProbabilities: async () => null }));

const { keepsGoal, puzzleFor, supportsFormat } = await import('./ratingRounds');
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
