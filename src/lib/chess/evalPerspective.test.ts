import { describe, expect, it } from 'vitest';
import {
  moverPovCp, moverPovToWhitePov, sideToMoveCp, sideToMoveToWhitePov,
} from './evalPerspective';

describe('explicit evaluation perspectives', () => {
  it('converts Black mover +300 to White POV -300', () => {
    expect(moverPovToWhitePov(moverPovCp(300), 'black')).toBe(-300);
  });

  it('converts White mover +300 to White POV +300', () => {
    expect(moverPovToWhitePov(moverPovCp(300), 'white')).toBe(300);
  });

  it('shows a Black blunder that improves White eval as a White advantage', () => {
    const afterBlackMoveFen = '8/8/8/8/8/8/8/8 w - - 0 24';
    expect(sideToMoveToWhitePov(sideToMoveCp(450), afterBlackMoveFen)).toBe(450);
  });

  it('does not display a good Black move as good for White', () => {
    expect(moverPovToWhitePov(moverPovCp(500), 'black')).toBe(-500);
  });

  it('normalizes a parked line and its alternatives to the same White perspective', () => {
    const parked = moverPovToWhitePov(moverPovCp(300), 'black');
    const alternative = sideToMoveToWhitePov(
      sideToMoveCp(-275),
      '8/8/8/8/8/8/8/8 w - - 0 24',
    );
    expect([parked, alternative]).toEqual([-300, -275]);
  });
});
