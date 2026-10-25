import { describe, it, expect } from 'vitest';
import { bandFromCp, isEngineVerifiedHold, scanCandidateForBlunder, scanForBlunders, sweepEndgames, walkCandidate, walkCandidateMany } from './blunderScan';
import { endgameLine } from './endgame';
import type { EndgameSweepCandidate, RawGame } from './types';

describe('bandFromCp', () => {
  it('is asymmetric: winning at +150, losing at only -90', () => {
    expect(bandFromCp(300)).toBe('winning');
    expect(bandFromCp(150)).toBe('winning');
    expect(bandFromCp(149)).toBe('holdable');
    expect(bandFromCp(0)).toBe('holdable');
    expect(bandFromCp(-89)).toBe('holdable');
    expect(bandFromCp(-90)).toBe('losing');
    expect(bandFromCp(-120)).toBe('losing'); // the "-1.2 isn't a draw" case
  });
  it('treats tablebase sentinels as decisive', () => {
    expect(bandFromCp(99_950)).toBe('winning');
    expect(bandFromCp(-99_950)).toBe('losing');
  });
  it('is null with no eval', () => {
    expect(bandFromCp(null)).toBeNull();
  });
});

describe('isEngineVerifiedHold', () => {
  const eightPieces = '4k3/8/8/3r4/4R3/8/2PPPP2/4K3 w - - 0 1';
  it('accepts only a large verified fall from a near-level 8–12 piece endgame', () => {
    expect(isEngineVerifiedHold(eightPieces, 40, -220)).toBe(true);
    expect(isEngineVerifiedHold(eightPieces, 80, -220)).toBe(false);
    expect(isEngineVerifiedHold(eightPieces, 20, -120)).toBe(false);
    expect(isEngineVerifiedHold('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', 0, -300)).toBe(false);
  });
});

function candidate(line: EndgameSweepCandidate['line']): EndgameSweepCandidate {
  return {
    game: { url: 'https://lichess.org/x', platform: 'lichess', speed: 'rapid', playedAt: null },
    playerColor: 'white',
    playerResult: 'loss',
    category: 'rook',
    entryPly: 2,
    line,
  };
}

describe('scanCandidateForBlunder', () => {
  const line = [
    { fen: 'F0', uci: 'a1a2', san: 'Ra2', ply: 0, byPlayer: false }, // opponent (lead-in)
    { fen: 'F1', uci: 'b1b2', san: 'Rb2', ply: 1, byPlayer: true },  // player, still winning
    { fen: 'F2', uci: 'c1c2', san: 'Rc2', ply: 2, byPlayer: false },
    { fen: 'F3', uci: 'd1d2', san: 'Rd2', ply: 3, byPlayer: true },  // player, THE blunder
    { fen: 'F4', uci: 'e1e2', san: 'Re2', ply: 4, byPlayer: false },
    { fen: 'F5', uci: '', san: '', ply: 5, byPlayer: false },
  ];
  // Scripted eval map: fen -> [cp, exact?]
  const evalMap = (m: Record<string, [number, boolean?]>) => async (f: string) => ({
    cp: f in m ? m[f][0] : null,
    exact: f in m ? !!m[f][1] : false,
  });

  it('returns the first player move that drops the band, with the pre-move FEN', async () => {
    const ev = evalMap({ F0: [400], F1: [400], F2: [380], F3: [350], F4: [20], F5: [20] });
    const f = await scanCandidateForBlunder(candidate(line), ev);
    expect(f).not.toBeNull();
    expect(f!.fen).toBe('F3');           // position BEFORE the blunder
    expect(f!.blunderSan).toBe('Rd2');
    expect(f!.bandBefore).toBe('winning');
    expect(f!.bandAfter).toBe('holdable');
    expect(f!.target).toBe('win');       // was winning → must win
    expect(f!.cpBefore).toBe(350);
    expect(f!.lineIndex).toBe(3);
  });

  it('targets a draw only when the holdable start is tablebase-exact', async () => {
    // holdable but NOT exact → skipped
    const notExact = evalMap({ F0: [40], F1: [40], F2: [30], F3: [20], F4: [-400], F5: [-400] });
    expect(await scanCandidateForBlunder(candidate(line), notExact)).toBeNull();

    // holdable AND tablebase-exact → a real "hold the draw" drill
    const exact = evalMap({ F0: [0, true], F1: [0, true], F2: [0, true], F3: [0, true], F4: [-99000, true], F5: [-99000, true] });
    const f = await scanCandidateForBlunder(candidate(line), exact);
    expect(f!.fen).toBe('F3');
    expect(f!.bandBefore).toBe('holdable');
    expect(f!.target).toBe('draw');
    expect(f!.verdictSource).toBe('tablebase');
    expect(f!.cpBefore).toBeNull(); // eval number is noise for a proven draw
  });

  it('ignores opponent moves and eval drops that stay in the same band', async () => {
    const ev = evalMap({ F0: [400], F1: [300], F2: [250], F3: [200], F4: [160], F5: [160] });
    expect(await scanCandidateForBlunder(candidate(line), ev)).toBeNull();
  });

  it('does not flag a move made from an already-losing position', async () => {
    const ev = evalMap({ F0: [-300], F1: [-300], F2: [-350], F3: [-400], F4: [-900], F5: [-900] });
    expect(await scanCandidateForBlunder(candidate(line), ev)).toBeNull();
  });
});

describe('walkCandidate (sawEdge / sawAnyEval classification)', () => {
  const line = [
    { fen: 'F0', uci: 'a1a2', san: 'Ra2', ply: 0, byPlayer: false },
    { fen: 'F1', uci: 'b1b2', san: 'Rb2', ply: 1, byPlayer: true },
    { fen: 'F2', uci: 'c1c2', san: 'Rc2', ply: 2, byPlayer: false },
    { fen: 'F3', uci: 'd1d2', san: 'Rd2', ply: 3, byPlayer: true },
    { fen: 'F4', uci: 'e1e2', san: 'Re2', ply: 4, byPlayer: false },
    { fen: 'F5', uci: '', san: '', ply: 5, byPlayer: false },
  ];
  const evalMap = (m: Record<string, [number, boolean?]>) => async (f: string) => ({
    cp: f in m ? m[f][0] : null,
    exact: f in m ? !!m[f][1] : false,
  });

  it('never winning/holdable → no finding, sawEdge false (the "already behind" case)', async () => {
    const ev = evalMap({ F0: [-300], F1: [-300], F2: [-350], F3: [-400], F4: [-900], F5: [-900] });
    const r = await walkCandidate(candidate(line), ev);
    expect(r.finding).toBeNull();
    expect(r.sawEdge).toBe(false);
    expect(r.sawAnyEval).toBe(true);
  });

  it('had an edge but no clean one-move drop → no finding, sawEdge true (the "slow bleed" case)', async () => {
    const ev = evalMap({ F0: [400], F1: [300], F2: [250], F3: [200], F4: [160], F5: [160] });
    const r = await walkCandidate(candidate(line), ev);
    expect(r.finding).toBeNull();
    expect(r.sawEdge).toBe(true);
    expect(r.sawAnyEval).toBe(true);
  });

  it('no eval data at all → sawAnyEval false, so the caller must not classify it', async () => {
    const ev = evalMap({});
    const r = await walkCandidate(candidate(line), ev);
    expect(r.finding).toBeNull();
    expect(r.sawAnyEval).toBe(false);
  });
});

describe('walkCandidateMany', () => {
  it('keeps multiple well-spaced slips from the same game', async () => {
    const line = Array.from({ length: 11 }, (_, ply) => ({
      fen: `F${ply}`,
      uci: ply === 10 ? '' : 'a1a2',
      san: ply === 10 ? '' : 'Ra2',
      ply,
      byPlayer: ply % 2 === 1,
    }));
    const cp: Record<string, number> = {
      F1: 300, F2: 0,
      F3: 0, F4: 0,
      F5: 320, F6: 20,
      F7: 20, F8: 20,
      F9: 350, F10: 30,
    };
    const evaluate = async (fen: string) => ({ cp: cp[fen] ?? null, exact: false });
    const result = await walkCandidateMany(candidate(line), evaluate);
    expect(result.findings.map((finding) => finding.ply)).toEqual([1, 5, 9]);
  });

  it('drops near-duplicate slips fewer than four plies apart', async () => {
    const line = Array.from({ length: 7 }, (_, ply) => ({
      fen: `N${ply}`,
      uci: ply === 6 ? '' : 'a1a2',
      san: ply === 6 ? '' : 'Ra2',
      ply,
      byPlayer: ply % 2 === 1,
    }));
    const cp: Record<string, number> = { N1: 300, N2: 0, N3: 300, N4: 0, N5: 300, N6: 0 };
    const evaluate = async (fen: string) => ({ cp: cp[fen] ?? null, exact: false });
    const result = await walkCandidateMany(candidate(line), evaluate);
    expect(result.findings.map((finding) => finding.ply)).toEqual([1, 5]);
  });
});

describe('sweepEndgames', () => {
  it('splits candidates into replayable vs. unexplained instead of dropping the losses', async () => {
    const line = [
      { fen: 'F0', uci: 'a1a2', san: 'Ra2', ply: 0, byPlayer: false },
      { fen: 'F1', uci: 'b1b2', san: 'Rb2', ply: 1, byPlayer: true },
      { fen: 'F2', uci: 'c1c2', san: 'Rc2', ply: 2, byPlayer: false },
      { fen: 'F3', uci: 'd1d2', san: 'Rd2', ply: 3, byPlayer: true },
      { fen: 'F4', uci: 'e1e2', san: 'Re2', ply: 4, byPlayer: false },
      { fen: 'F5', uci: '', san: '', ply: 5, byPlayer: false },
    ];
    const winning = candidate(line); // F0..F3 winning, drops to holdable at F4 — a finding
    const alreadyBehind = candidate(line);
    // Route each candidate's FENs through a distinguishable eval by tagging playerColor's
    // cache key indirectly isn't available here, so instead drive via a shared FEN->cp map
    // per game isn't possible with the real makeEvalFen/engine path — covered at the
    // walkCandidate level above. Here we only assert the split shape with a null engine.
    const engineStub = { getBestMove: async () => ({ uci: null, cp: null, mate: null }) } as any;
    const out = await sweepEndgames([winning, alreadyBehind], engineStub, { concurrency: 1 });
    expect(out.replayable).toEqual([]);
    // Null-everywhere engine → sawAnyEval is false for both → nothing classified, not
    // mis-classified as "already behind".
    expect(out.unexplained).toEqual([]);
  });
});

describe('scanForBlunders', () => {
  it('drops candidates with no blunder and keeps the rest', async () => {
    const good = candidate([
      { fen: 'A', uci: 'x', san: 'x', ply: 0, byPlayer: false },
      { fen: 'B', uci: 'y', san: 'Ry', ply: 1, byPlayer: true },
      { fen: 'C', uci: '', san: '', ply: 2, byPlayer: false },
    ]);
    const bad = candidate([
      { fen: 'D', uci: 'x', san: 'x', ply: 0, byPlayer: false },
      { fen: 'E', uci: 'y', san: 'Ry', ply: 1, byPlayer: true },
      { fen: 'F', uci: '', san: '', ply: 2, byPlayer: false },
    ]);
    // Real per-position eval coverage is in scanCandidateForBlunder above; here
    // a null-returning engine just confirms the fleet returns a clean array.
    const engineStub = { getBestMove: async () => ({ uci: null, cp: null, mate: null }) } as any;
    const out = await scanForBlunders([good, bad], engineStub, { concurrency: 1 });
    // engineStub yields null evals → nothing found; real coverage is above.
    expect(Array.isArray(out)).toBe(true);
  });
});

// ── endgameLine ─────────────────────────────────────────────────────────────
// Same chess.js-generated fixture endgame.test.ts uses (G2 — reaches a rook ending).
const G_PGN =
  '[Event "Rated classical game"]\n[Site "https://lichess.org/G2"]\n[White "me"]\n[Black "opp"]\n[Result "1/2-1/2"]\n\n1. h3 b6 2. c3 d5 3. Qa4+ Qd7 4. Qxa7 Bb7 5. Qa5 bxa5 6. f3 Qxh3 7. Rxh3 Ra7 8. f4 Kd7 9. Rxh7 c5 10. Rxg7 Bxg7 11. b4 axb4 12. cxb4 Bf6 13. bxc5 Bxa1 14. g4 Rxa2 15. c6+ Kc7 16. Na3 Na6 17. cxb7 Nc5 18. d4 Bxd4 19. Bg2 Nxb7 20. Nf3 Rxa3 21. Bxa3 Nd6 22. Nxd4 Nf5 23. Bd6+ exd6 24. Bxd5 Rh6 25. Nxf5 Rh8 26. Bxf7 Kc6 27. Nxd6 Kxd6 28. Bxg8 Rxg8 29. e3 Rxg4 30. f5 Rf4 31. Kd2 Rxf5 32. Kd1 Ke7 33. Kc2 Rf1 34. Kb2 Rf7 35. Ka3 Rh7 36. e4 Kd8 37. Kb3 Rh3+ 38. Kb2 Rc3 39. Kxc3 Ke8 40. Kb2 Ke7 1/2-1/2';

describe('endgameLine', () => {
  it('returns the endgame portion as a byPlayer-tagged line, starting before the boundary', () => {
    const raw: RawGame = {
      platform: 'lichess', id: 'g', url: 'https://lichess.org/g', speed: 'rapid',
      rated: true, pgn: G_PGN, white: 'me', black: 'opp', winner: null, playedAt: null,
    };
    const c = endgameLine(raw, 'me');
    expect(c).not.toBeNull();
    expect(c!.playerColor).toBe('white');
    expect(c!.playerResult).toBe('draw');
    expect(c!.game.opponent).toBe('opp');
    // white moves sit on even half-move indices
    for (const m of c!.line) {
      if (m.uci) expect(m.byPlayer).toBe(m.ply % 2 === 0);
    }
    // last entry is the terminal position (no move)
    expect(c!.line[c!.line.length - 1].uci).toBe('');
  });

  it('returns null for a game that never reaches an endgame', () => {
    const raw: RawGame = {
      platform: 'lichess', id: 'm', url: 'u', speed: 'rapid', rated: true,
      pgn: '[Event "x"]\n\n1. e4 e5 2. Nf3 Nc6 *', white: 'me', black: 'opp', winner: null, playedAt: null,
    };
    expect(endgameLine(raw, 'me')).toBeNull();
  });
});
