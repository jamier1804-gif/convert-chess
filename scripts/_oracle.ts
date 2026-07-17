// ── INDEPENDENT ORACLE ──────────────────────────────────────────────────────
// "Is the opponent's piece on `square` actually WON by the mover, per a deep
// engine search?" — uses the engine's deep eval AND whether the piece survives in
// the deep PV. Deliberately a DIFFERENT mechanism from the cash-in check under test
// (no shared SEE/replay logic), so corpus labels built from it grade that check
// without circularity. Extracted so a heuristic-audit can reuse the EXACT oracle.
import { Chess } from 'chess.js';
import type { Engine } from './_engine.ts';

export const ORACLE_DEPTH = 24; // deep + slow on purpose — unusable live, shares no failure mode with the live check

export interface OracleResult {
  verdict: 'won' | 'safe' | 'unclear';
  evalCp: number | null;
  moverOnSquare: boolean;  // the mover's OWN piece sits on `square` (it already captured there)
  pieceSurvives: boolean;  // the claimed piece is STILL on its square at the end of the deep PV
  capturedByMover: boolean; // the mover captured the claimed piece somewhere in the deep PV
  note: string;
}

export async function oracle(engine: Engine, fenAfterMove: string, square: string, depth = ORACLE_DEPTH): Promise<OracleResult> {
  const a = await engine.analyse(fenAfterMove, depth);
  const moverIsWhite = fenAfterMove.split(' ')[1] === 'b'; // the side that JUST moved (mover) is the opposite of side-to-move
  // Mate scores carry cp=null — a winning material tactic that ends in mate must NOT
  // read as "unclear". Treat mate-for-the-mover as a decisive winning eval.
  const evalMover = a.mate != null
    ? (moverIsWhite ? 1 : -1) * (a.mate > 0 ? 10000 : -10000)
    : a.cp == null ? null : (moverIsWhite ? a.cp : -a.cp);
  // Does the claimed piece survive in the deep PV? Replay and see if `square`'s
  // occupant is captured by the mover AND not recaptured to an even trade. Material
  // tracking only, no SEE — independent.
  const b = new Chess(fenAfterMove);
  const before = b.get(square as any);
  const moverOnSquare = !!before && before.color === (moverIsWhite ? 'w' : 'b'); // immediate-capture case
  let pieceStillThere = !!before;
  let capturedByMover = false;
  for (const u of a.pvUci.slice(0, 8)) {
    const m = b.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] as any } as any);
    if (!m) break;
    if (m.to === square && before && m.color !== before.color) capturedByMover = true;
    const occ = b.get(square as any);
    pieceStillThere = !!occ && occ.color === (before?.color);
  }
  // Verdict (HAND-CHECKED before locking): a genuine win = deep eval favours the
  // mover by ~a piece AND the opponent piece does not survive on its square.
  let verdict: 'won' | 'safe' | 'unclear' = 'unclear';
  if (evalMover != null) {
    if (evalMover >= 250 && (capturedByMover || !pieceStillThere)) verdict = 'won';
    else if (evalMover < 100) verdict = 'safe';
  }
  return { verdict, evalCp: evalMover, moverOnSquare, pieceSurvives: pieceStillThere, capturedByMover, note: `deep d${depth} eval(mover)=${evalMover}, pieceSurvives=${pieceStillThere}, moverCaptured=${capturedByMover}, moverOnSquare=${moverOnSquare}` };
}
