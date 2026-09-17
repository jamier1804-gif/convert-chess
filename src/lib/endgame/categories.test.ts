import { describe, it, expect } from 'vitest';
import {
  categoryFromThemes,
  categoryFromFen,
  classifyEndgame,
  asEndgameCategory,
} from './categories';

describe('categoryFromThemes', () => {
  it('maps the mutually-exclusive Lichess endgame tags', () => {
    expect(categoryFromThemes(['rookEndgame', 'short'])).toBe('rook');
    expect(categoryFromThemes(['pawnEndgame'])).toBe('pawn');
    expect(categoryFromThemes(['bishopEndgame'])).toBe('minor');
    expect(categoryFromThemes(['knightEndgame'])).toBe('minor');
    expect(categoryFromThemes(['queenEndgame'])).toBe('queen');
    expect(categoryFromThemes(['queenRookEndgame'])).toBe('queen');
  });

  it('prefers queen over rook when both are present', () => {
    expect(categoryFromThemes(['rookEndgame', 'queenEndgame'])).toBe('queen');
  });

  it('returns null when no endgame tag is present', () => {
    expect(categoryFromThemes(['fork', 'crushing'])).toBeNull();
    expect(categoryFromThemes([])).toBeNull();
  });
});

describe('categoryFromFen', () => {
  it('classifies by non-king material, priority queen > rook > minor > pawn', () => {
    expect(categoryFromFen('8/8/1p6/k7/P1R5/1K5r/8/8 w - - 0 1')).toBe('rook');
    expect(categoryFromFen('8/5k2/8/4K3/8/8/5P2/8 w - - 0 1')).toBe('pawn');
    expect(categoryFromFen('8/5k2/8/4K3/8/5N2/8/8 w - - 0 1')).toBe('minor');
    expect(categoryFromFen('8/5k2/8/4K3/8/5Q2/8/2r5 w - - 0 1')).toBe('queen');
  });

  it('falls back to other for a bare-kings position', () => {
    expect(categoryFromFen('8/5k2/8/4K3/8/8/8/8 w - - 0 1')).toBe('other');
  });
});

describe('classifyEndgame', () => {
  it('uses tags when available, FEN otherwise', () => {
    expect(classifyEndgame('8/5k2/8/4K3/8/5N2/8/8 w - - 0 1', ['rookEndgame'])).toBe('rook');
    expect(classifyEndgame('8/5k2/8/4K3/8/5N2/8/8 w - - 0 1', [])).toBe('minor');
  });
});

describe('asEndgameCategory', () => {
  it('passes known categories and rejects everything else', () => {
    expect(asEndgameCategory('rook')).toBe('rook');
    expect(asEndgameCategory('bogus')).toBeNull();
    expect(asEndgameCategory(42)).toBeNull();
    expect(asEndgameCategory(null)).toBeNull();
  });
});
