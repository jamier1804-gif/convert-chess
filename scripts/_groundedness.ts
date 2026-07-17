// Deterministic groundedness verifier. Given a MomentInput (the facts) and the
// coach's answer, it flags the two highest-frequency, UNAMBIGUOUS hallucination
// types — both verifiable from the board, so false positives are near zero:
//
//   1. piece-location — "your rook on f8" when no position reachable from this
//      moment has a rook on f8 (the rule-3b failure: inventing where a piece is).
//   2. illegal-move  — a [move:X] chip that is illegal in every reachable
//      position (an invented/illegal move presented as real).
//
// "Reachable" = the board before and after the played move, plus every position
// along the engine's best line and the refutation line (so a piece that has
// legitimately moved deeper in a line still grounds). Lenient on purpose: this is
// a VERIFIER, so it must not cry wolf. Subtler/semantic hallucinations are left
// to the LLM judge.

import { Chess } from 'chess.js';
import type { MomentInput } from '../src/lib/chess/factsDocument.ts';

const WORD2LETTER: Record<string, string> = {
  king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p',
};

export interface Violation {
  type: 'piece-location' | 'illegal-move';
  detail: string;
}

function reachableBoards(m: MomentInput): Chess[] {
  const boards: Chess[] = [];
  const add = (fen: string) => { try { boards.push(new Chess(fen)); } catch { /* skip bad fen */ } };
  add(m.fen);
  add(m.fenAfter);
  try { const b = new Chess(m.fen); for (const ply of m.data.best_move_pv) { if (!b.move(ply.move)) break; boards.push(new Chess(b.fen())); } } catch { /* line ends */ }
  try { const b = new Chess(m.fenAfter); for (const ply of m.data.played_move_continuation) { if (!b.move(ply.move)) break; boards.push(new Chess(b.fen())); } } catch { /* line ends */ }
  return boards;
}

// square → set of piece-type letters that ever sit there across reachable boards.
function squarePieces(boards: Chess[]): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const b of boards) {
    for (const row of b.board()) {
      for (const cell of row) {
        if (!cell) continue;
        if (!map.has(cell.square)) map.set(cell.square, new Set());
        map.get(cell.square)!.add(cell.type);
      }
    }
  }
  return map;
}

function legalSomewhere(boards: Chess[], san: string): boolean {
  for (const cand of [san, san.replace(/[+#]$/, '')]) {
    for (const b of boards) {
      try { const bb = new Chess(b.fen()); if (bb.move(cand)) return true; } catch { /* illegal here */ }
    }
  }
  return false;
}

export function checkGroundedness(m: MomentInput, answer: string): Violation[] {
  const out: Violation[] = [];
  const boards = reachableBoards(m);
  const sqPieces = squarePieces(boards);

  // Strip chip syntax so claims like "knight on [sq:f6]" extract cleanly.
  const norm = answer.replace(/\[move:([^\]]+)\]/g, '$1').replace(/\[sq:([^\]]+)\]/g, '$1');

  // 1. Piece-location claims ("rook on a8", "knight at f6").
  const seenLoc = new Set<string>();
  for (const mm of norm.matchAll(/\b(king|queen|rook|bishop|knight|pawn)s?\s+(?:on|at)\s+([a-h][1-8])\b/gi)) {
    const letter = WORD2LETTER[mm[1].toLowerCase()];
    const sq = mm[2].toLowerCase();
    const key = `${letter}${sq}`;
    if (seenLoc.has(key)) continue;
    seenLoc.add(key);
    const set = sqPieces.get(sq);
    if (!set || !set.has(letter)) {
      out.push({ type: 'piece-location', detail: `"${mm[1].toLowerCase()} on ${sq}" — no position reachable from this moment has a ${mm[1].toLowerCase()} on ${sq}` });
    }
  }

  // 2. Move-chip legality.
  const seenMove = new Set<string>();
  for (const mm of answer.matchAll(/\[move:([^\]]+)\]/g)) {
    const san = mm[1].trim();
    if (seenMove.has(san)) continue;
    seenMove.add(san);
    if (/^[O0]-[O0]/i.test(san)) continue; // castling — legality rarely the issue
    if (!legalSomewhere(boards, san)) {
      out.push({ type: 'illegal-move', detail: `move chip [${san}] is not legal in any position reachable from this moment` });
    }
  }

  return out;
}
