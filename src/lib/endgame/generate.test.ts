import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { generateEndgamePosition, hasMateInOne, computeRoundScore, ENDGAME_CONFIGS, type DefenderPiece, type EndgameType } from './generate';

const TYPES: EndgameType[] = ['KQ', 'KR', 'K2R', 'KRQ'];
const DEFENDERS: (DefenderPiece | null)[] = [null, 'n', 'b', 'r'];

describe('generateEndgamePosition', () => {
  it('never starts a Mate Rush round with a mate in one', () => {
    for (const type of TYPES) {
      for (const defender of DEFENDERS) {
        for (let i = 0; i < 20; i++) {
          const { fen } = generateEndgamePosition(type, defender);
          expect(hasMateInOne(new Chess(fen)), fen).toBe(false);
        }
      }
    }
  // 320 random generations: well under a second locally, but CI runners
  // have taken 5-6s, so the default 5s timeout made this flaky.
  }, 30_000);
});

describe('hasMateInOne', () => {
  it('spots a back-rank mate', () => {
    expect(hasMateInOne(new Chess('6k1/8/6K1/8/8/8/8/R7 w - - 0 1'))).toBe(true);
  });
  it('is false when no move mates', () => {
    expect(hasMateInOne(new Chess('8/8/8/4k3/8/8/3QK3/8 w - - 0 1'))).toBe(false);
  });
});


describe('Mate Rush scoring', () => {
  it('always gives a completed checkmate at least 1 point even if it took a very long time', () => {
    expect(computeRoundScore(ENDGAME_CONFIGS.KQ, 'mated', 10 * 60_000, 99)).toBe(1);
  });

  it('awards zero if there was no mate', () => {
    expect(computeRoundScore(ENDGAME_CONFIGS.KR, 'stalemate', 8_000, 8)).toBe(0);
  });

  it('awards the base score for a quick efficient mate', () => {
    expect(computeRoundScore(ENDGAME_CONFIGS.KQ, 'mated', 0, 0)).toBe(100);
  });
});
