import { describe, expect, it } from 'vitest';
import { checkLine } from './line';

// White (learner) to move: Kd6 Pe5 vs Ke8.
const FEN = '4k3/8/3K4/4P3/8/8/8/8 w - - 0 1';

describe('checkLine', () => {
  it('accepts the stored line plus one learner move', () => {
    expect(checkLine(FEN, 'white', [], ['e5e6']).status).toBe('ok');
    expect(checkLine(FEN, 'white', ['e5e6', 'e8d8'], ['e5e6', 'e8d8', 'e6e7']).status).toBe('ok');
  });

  it('accepts a repeat of the stored line', () => {
    expect(checkLine(FEN, 'white', ['e5e6', 'e8d8'], ['e5e6', 'e8d8']).status).toBe('ok');
  });

  it('rejects an opponent move the server never played', () => {
    // The server replied Kd8; the browser claims Kf8.
    expect(checkLine(FEN, 'white', ['e5e6', 'e8d8'], ['e5e6', 'e8f8', 'e6e7']).status).toBe('mismatch');
    // Nothing stored yet, and the browser sends two moves.
    expect(checkLine(FEN, 'white', [], ['e5e6', 'e8f8']).status).toBe('mismatch');
  });

  it('never lets the browser add an opponent move', () => {
    // Black (computer) to move first: the browser may not choose its move.
    const blackFirst = '4k3/8/3K4/4P3/8/8/8/8 b - - 0 1';
    expect(checkLine(blackFirst, 'white', [], ['e8d8']).status).toBe('mismatch');
  });

  it('resends a reply that was lost in transit', () => {
    const check = checkLine(FEN, 'white', ['e5e6', 'e8d8'], ['e5e6']);
    expect(check).toMatchObject({ status: 'resend', reply: { uci: 'e8d8', san: 'Kd8' }, userMoves: 1 });
  });
});
