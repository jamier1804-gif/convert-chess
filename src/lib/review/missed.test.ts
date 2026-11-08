import { describe, expect, it } from 'vitest';
import { MISSED_META, endingKind, isEnding, isMissedId, missedPointer, missedTactic } from './missed';
import { tacticsLesson } from '$lib/tactics/catalog';
import { skillById } from '$lib/levels';

describe('missedTactic', () => {
  it('names a knight fork and points at the knight-fork lesson', () => {
    const found = missedTactic('8/2r3k1/8/8/3N4/8/8/4K3 w - - 0 1', 'd4e6');
    expect(found?.id).toBe('fork');
    expect(found?.note).toContain('forks');
    expect(found?.href).toBe('/learn/tactics/forks/knight-forks');
  });

  it('names a back-rank mate before plain mate', () => {
    expect(missedTactic('6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1', 'a1a8')?.id).toBe('back-rank');
  });

  it('names a mate in one that is not a back-rank mate', () => {
    expect(missedTactic('6rk/6pp/8/6N1/8/8/8/4K3 w - - 0 1', 'g5f7')?.id).toBe('mate-in-one');
  });

  it('names a double check ahead of a discovered check', () => {
    expect(missedTactic('4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1', 'e4f6')?.id).toBe('double-check');
  });

  it('names a discovered check', () => {
    expect(missedTactic('4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1', 'e4c5')?.id).toBe('discovered-check');
  });

  it('names a pin and a skewer', () => {
    expect(missedTactic('4k3/8/2n5/8/8/3B4/8/4K3 w - - 0 1', 'd3b5')?.id).toBe('pin');
    expect(missedTactic('q7/8/8/k7/8/8/8/1R2K3 w - - 0 1', 'b1a1')?.id).toBe('skewer');
  });

  it('says nothing about an ordinary move', () => {
    expect(missedTactic('4k3/8/8/8/8/8/8/4K2R w - - 0 1', 'h1h2')).toBeNull();
  });

  it('says nothing, rather than throwing, for no best move or a bad position', () => {
    expect(missedTactic('4k3/8/8/8/8/8/8/4K2R w - - 0 1', null)).toBeNull();
    expect(missedTactic('not a fen', 'e2e4')).toBeNull();
    expect(missedTactic('4k3/8/8/8/8/8/8/4K2R w - - 0 1', 'a1a1')).toBeNull();
  });
});

describe('lessons the review points to', () => {
  const hrefs = [...Object.values(MISSED_META).map((m) => m.href)];
  for (const href of hrefs) {
    it(`${href} is a real course`, () => {
      const parts = href.split('/');
      if (parts[2] === 'tactics') expect(tacticsLesson(parts[3], parts[4]), href).not.toBeNull();
      else expect(skillById(parts[3]), href).not.toBeNull();
    });
  }

  it('knows its own ids', () => {
    expect(isMissedId('fork')).toBe(true);
    expect(isMissedId('opening')).toBe(false);
    expect(isMissedId(3)).toBe(false);
  });
});

describe('endings', () => {
  it('knows the endings we teach', () => {
    expect(endingKind('8/8/4k3/8/3P4/4K3/8/8 w - - 0 1')).toBe('ending-pawn');
    expect(endingKind('8/5pk1/8/8/8/8/5PK1/R6r w - - 0 1')).toBe('ending-rook');
    expect(endingKind('8/5pk1/8/8/8/8/5PK1/Q6q w - - 0 1')).toBe('ending-queen');
  });

  it('says nothing for endings with minor pieces or mixed pieces', () => {
    expect(endingKind('8/5pk1/8/8/8/8/5PK1/B6b w - - 0 1')).toBeNull();
    expect(endingKind('8/5pk1/8/8/8/8/5PK1/R6q w - - 0 1')).toBeNull();
    expect(endingKind('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')).toBeNull();
  });

  it('prefers the tactic, and falls back to the ending only in the endgame phase', () => {
    const fork = '8/2r3k1/8/8/3N4/8/8/4K3 w - - 0 1';
    expect(missedPointer(fork, 'd4e6', true)?.kind).toBe('tactic');
    const pawns = '8/8/4k3/8/3P4/4K3/8/8 w - - 0 1';
    expect(missedPointer(pawns, 'e3e2', true)).toMatchObject({ id: 'ending-pawn', kind: 'ending', href: '/learn/endgames/opposition' });
    expect(missedPointer(pawns, 'e3e2', false)).toBeNull();
  });

  it('tells endings from tactics', () => {
    expect(isEnding('ending-rook')).toBe(true);
    expect(isEnding('fork')).toBe(false);
  });
});
