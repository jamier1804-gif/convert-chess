import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { momentIndexForStep, type ReviewMomentIdentity, type ReviewStepIdentity } from './reviewIdentity';

function castlingSteps(): ReviewStepIdentity[] {
  const game = new Chess();
  game.loadPgn('1. Nf3 Nf6 2. g3 g6 3. Bg2 Bg7 4. O-O O-O');
  const replay = new Chess();
  return game.history({ verbose: true }).map((move, stepIndex) => {
    const fenBefore = replay.fen();
    const color = replay.turn() === 'w' ? 'white' : 'black';
    const played = replay.move(move.san)!;
    return {
      stepIndex,
      ply: stepIndex + 1,
      color,
      uci: played.from + played.to,
      fenBefore,
    };
  });
}

describe('stable review move identity', () => {
  it('keeps White O-O and Black O-O distinct on the same full move', () => {
    const steps = castlingSteps();
    const whiteCastle = steps[6];
    const blackCastle = steps[7];
    const moments: ReviewMomentIdentity[] = [
      { ...whiteCastle },
      { ...blackCastle },
    ];
    expect(momentIndexForStep(moments, whiteCastle)).toBe(0);
    expect(momentIndexForStep(moments, blackCastle)).toBe(1);
    expect(whiteCastle.stepIndex).toBe(6);
    expect(blackCastle.stepIndex).toBe(7);
    expect(whiteCastle.fenBefore).not.toBe(blackCastle.fenBefore);
  });
});
