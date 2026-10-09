import { describe, expect, it } from 'vitest';
import { buildFacts } from './facts.mjs';
import { verifyCoachText } from './verify.mjs';

const steps = [
  {
    ply: 1, mover: 'white', san: 'Rg1+', uci: 'e1g1',
    fenBefore: '6r1/8/8/8/6k1/4P3/4K3/4R3 w - - 0 1',
    fenAfter: '6r1/8/8/8/6k1/4P3/4K3/6R1 b - - 1 1', alternatives: [],
  },
  {
    ply: 2, mover: 'black', san: 'Kh3', uci: 'g4h3',
    fenBefore: '6r1/8/8/8/6k1/4P3/4K3/6R1 b - - 1 1',
    fenAfter: '6r1/8/8/8/8/4P2k/4K3/6R1 w - - 2 2', alternatives: [],
  },
  {
    ply: 3, mover: 'white', san: 'Rxg8', uci: 'g1g8',
    fenBefore: '6r1/8/8/8/8/4P2k/4K3/6R1 w - - 2 2',
    fenAfter: '6R1/8/8/8/8/4P2k/4K3/8 b - - 0 2', alternatives: [],
  },
];

describe('verified course facts', () => {
  it('recognises the reported position as a skewer followed by a king move and rook capture', () => {
    const [fact] = buildFacts(steps, 'win');
    expect(fact.move.tactic).toEqual({
      type: 'skewer', kingSquare: 'g4', rearPiece: 'rook', rearPieceSquare: 'g8',
    });
    expect(fact.lineReply).toMatchObject({ san: 'Kh3', responseKind: 'king-move' });
    expect(fact.lineFollowup).toMatchObject({ san: 'Rxg8', isCapture: true, capturedPiece: 'rook' });
  });

  it('rejects the old false block explanation', () => {
    const [fact] = buildFacts(steps, 'win');
    const result = verifyCoachText(
      'This check can only be blocked by that rook, which then falls. Play Rg1+.',
      fact,
    );
    expect(result.ok).toBe(false);
    expect(result.issues).toContain('text says the reply blocks the check, but the verified reply is king-move');
  });

  it('accepts a fact-grounded coaching explanation', () => {
    const [fact] = buildFacts(steps, 'win');
    expect(verifyCoachText(
      'This skewer checks the king, and when the king moves, the rook on g8 is left behind. Play Rg1+.',
      fact,
    )).toEqual({ ok: true });
  });

  it('recognises a pin created by the move and accepts the word', () => {
    const [fact] = buildFacts([{
      ply: 1, mover: 'white', san: 'Qe2', uci: 'e4e2',
      fenBefore: '8/8/8/8/1K2Q3/8/1kp5/8 w - - 0 1',
      fenAfter: '8/8/8/8/1K6/8/1kp1Q3/8 b - - 1 1', alternatives: [],
    }], 'win');
    expect(fact.move.tactic).toEqual({ type: 'pin', kingSquare: 'b2', pinnedPiece: 'pawn', rearPieceSquare: 'c2' });
    expect(verifyCoachText('Pin the pawn to the king. Play Qe2.', fact)).toEqual({ ok: true });
  });

  it('still rejects a pin claim when the move pins nothing', () => {
    const [fact] = buildFacts([{
      ply: 1, mover: 'white', san: 'Qb4+', uci: 'e4b4',
      fenBefore: '8/8/8/8/4Q3/8/1kp1K3/8 w - - 0 1',
      fenAfter: '8/8/8/8/1Q6/8/1kp1K3/8 b - - 1 1', alternatives: [],
    }], 'win');
    expect(verifyCoachText('Pin the pawn. Play Qb4+.', fact).issues).toContain('unverified tactic mentioned: "pin"');
  });
});
