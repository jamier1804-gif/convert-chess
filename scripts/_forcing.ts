#!/usr/bin/env npx tsx
/**
 * scripts/_forcing.ts — the BOUNDARY INDEPENDENCE RULE, encoded.
 *
 * Decision (made cold, see docs/ratification.md): boundary cases enter the pool
 * ONLY if the line is FORCING — every OPPONENT reply is forced (in check, sole
 * legal move, or a recapture on the square the mover just moved to). Rationale:
 * a deep boundary cash-in's win-claim is "the opponent has no defense across the
 * intervening plies" = prove-a-negative = NOT eye-certifiable (same shape as the
 * trappedPiece theme we pulled from the clean half). When the opponent's replies
 * are all forced, the claim becomes "follow the ONE determined line to the
 * material" = verify-a-positive = eye-certifiable. This keeps the eye genuinely
 * load-bearing on the half where engine-consensus circularity is most dangerous;
 * non-forcing boundary lines are refused as a CLASS, not labelled by the oracle alone.
 *
 * Pure chess.js, no engine — a structural filter run BEFORE the oracle/labelling.
 *
 * ⚠ THIS IS A CANDIDATE PRE-FILTER, NOT A VERIFIER (depth-audit finding). The flags
 * are mechanically honest, but "in check" forces a RESPONSE, not a specific move — a
 * check ply can carry several legal king moves (a real choice). So a forcing-flagged
 * line is NOT pre-verified: during labelling the eye must still confirm the material
 * win is ROBUST to the opponent's choices at each multi-response ply. That robustness
 * check is a POSITIVE, BOUNDED verification (a handful of king moves) — not the
 * unbounded prove-a-negative of trappedPiece — so the eye stays load-bearing. The
 * predicate's job is to make the eye's job BOUNDED (exclude the unbounded cases), not
 * to replace it. Never treat "forcing=true" as "verified". Surface per-opponent-ply
 * legal-move counts in the boundary worklist so the eye knows where to spend the check.
 */
import { Chess } from 'chess.js';

// `uci` is the solution line starting with the MOVER's (user's) first move:
// even indices (0,2,…) are mover plies, odd (1,3,…) are opponent plies.
export function isForcingLine(startFen: string, uci: string[]): boolean {
  const b = new Chess(startFen);
  let prevWasCheck = false;   // did the mover's previous move give check? (SAN ends + / #)
  let prevWasCapture = false; // … and was it a capture? (recapture only forces after a capture)
  let prevTo: string | null = null;
  for (let i = 0; i < uci.length; i++) {
    if (i % 2 === 1) { // opponent ply — must be FORCED
      const sole = b.moves().length === 1;
      const thisTo = uci[i].slice(2, 4);
      // A recapture is forcing ONLY if it's the SOLE legal recapture of just-taken
      // material on that square. Two legal recaptures of different value = a real
      // choice (which to take is the judgment the eye is supposed to make), so that
      // is a free choice wearing a recapture costume — NOT forcing.
      const recaptures = b.moves({ verbose: true }).filter((mv: any) => mv.to === thisTo && mv.captured);
      const isSoleRecapture = prevWasCapture && prevTo === thisTo
        && recaptures.length === 1 && recaptures[0].from === uci[i].slice(0, 2);
      if (!(prevWasCheck || sole || isSoleRecapture)) return false;
    }
    const m = b.move({ from: uci[i].slice(0, 2), to: uci[i].slice(2, 4), promotion: uci[i][4] as any } as any);
    if (!m) return false; // illegal line ⇒ not usable
    prevWasCheck = /[+#]/.test(m.san);
    prevWasCapture = !!m.captured;
    prevTo = m.to;
  }
  return true;
}
