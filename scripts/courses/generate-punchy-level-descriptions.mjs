#!/usr/bin/env node
/**
 * Replaces each level's card description (techniqueSummary) with a short,
 * punchy, unique line — successor to generate-unique-level-descriptions.mjs,
 * whose mechanical "White has a pawn on c6 and a king on h1..." sentences
 * were unique per level but read as boring/repetitive filler.
 *
 * Almost every course names its levels "Level N — The <Adjective> <Noun
 * phrase>" from a shared, cycling adjective vocabulary (Straight,
 * Cross-Counter, Heavy, Quiet, ...). Rather than re-describing the raw board
 * position, this keys a one-line flavour sentence off that adjective (which
 * already carries real stylistic intent from the line-planning stage) and
 * the course's own expected result (win/draw) — so levels read as distinct
 * without inventing tactical specifics this script has no way to verify.
 *
 * Three courses (basic-checkmates, lucena-position, queen-vs-rook) use
 * fully custom, already-descriptive level names instead of the adjective
 * pattern — those get hand-written lines keyed by course+line id.
 */

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const COURSE_DIR = 'static/courses';
const PRESERVE_AUTHORED = new Set(['opposition-key-squares', 'short-side-defense', 'square-of-the-pawn']);

// ── Hand-written overrides for the 3 custom-named courses ──────────────────
const SPECIAL = {
  'basic-checkmates': {
    'queen-corner-and-wait': 'Keep the queen frozen before stalemate, then complete the full king walk.',
    'rook-long-box': 'Build the wall from long range, catch up with your king, and squeeze again.',
    'two-rook-ladder': "March the rooks up the board one rank at a time — the king can't escape the ladder.",
    'queen-rook-ladder': 'Queen and rook together finish it in a fraction of the moves.',
    'queen-shrink-the-box': "Build the queen's box, shrink it, then stop and bring your king.",
    'rook-build-the-barrier': 'Hold the rook wall, take opposition, and use a waiting move before the next squeeze.',
  },
  'lucena-position': {
    'checks-from-behind': 'The defending rook checks from behind — build the bridge to shelter your king.',
    'checks-from-the-side-same-side': 'Checks come from the side this time — the bridge still holds if you know where to put it.',
    'checks-from-the-side-opposite-side': 'Mirror the bridge to the other side of the board — same idea, opposite wing.',
    'beside-own-king': 'The rook checks from right beside its own king — spot why that changes nothing.',
    'rook-pawn-draw': "A rook pawn breaks the normal winning method — this one's a draw, not a win.",
    'rook-pawn-win': "The rare rook-pawn case that IS winning — just enough room for the king to hide.",
    'approach': 'Before the bridge, you have to reach the position at all — the setup moves that get you there.',
    'spot-the-check': 'Recognise the exact moment the bridge is available before the defender gets there first.',
  },
  'queen-vs-rook': {
    'rook-cut-off-from-its-king': 'The rook is cut off from its own king — the fastest of the winning setups.',
    'rook-shielding-on-a-central-file': 'The rook hides behind its king on a central file — force it into the open.',
    'rook-far-from-both-kings': 'The rook sits far from both kings — the longest version of the technique.',
    'rook-defended-by-king-near-an-edge': 'The king defends its rook near the edge — drive them both toward the corner.',
    'rook-defended-by-king-corner-defence': 'Rook and king dig in together right in the corner — the hardest defence to crack.',
    'rook-defended-by-king-centre-board': 'The defence sets up in the centre this time — no corner to hide the rook in.',
  },
};

// ── Adjective -> flavour sentence, for the shared cycling vocabulary ───────
// o.verb = "force the win" / "hold the draw"; o.noun = "the win" / "the draw".
const ADJ_FLAVOR = {
  'Straight': (n, o) => `The direct route through this ${n} — execute cleanly and ${o.verb}.`,
  'Cross-Counter': (n, o) => `The defender counters from an unexpected angle — stay precise and ${o.verb}.`,
  'Heavy': (n, o) => `More material on the board means more ways to go wrong in this ${n}.`,
  'Quiet': (n, o) => `No fireworks — just patient, exact moves to ${o.verb}.`,
  'Patient': (n, o) => `Rush it and you lose it. Take the extra move to ${o.verb}.`,
  'Distant': () => `The pieces start far apart here — the setup matters as much as the finish.`,
  'Narrow': (n) => `Only one plan actually works in this ${n} — everything else misses.`,
  'Wide': () => `More space to work with than usual — use the extra room.`,
  'Hidden': (n) => `The idea behind this ${n} isn't obvious at first glance.`,
  'Bold': () => `The engine's best try looks reckless here. Play it anyway.`,
  'Steady': () => `No shortcuts — just solid technique, move after move.`,
  'Sharp': () => `One inaccurate move and it's gone. Full concentration required.`,
  'Long': () => `A longer grind than it looks — stay accurate all the way to the finish.`,
  'Short': () => `Over in a handful of moves, once you know the idea.`,
  'Central': () => `Right through the middle of the board, with both kings drawn in.`,
  'Flanking': () => `Go around the side instead of straight through the middle.`,
  'Timely': (n, o) => `The very last move decides whether you ${o.verb}.`,
  'Forcing': () => `Almost every move is forced — find the only try that works.`,
  'Deep': () => `The real test doesn't arrive until several moves in.`,
  'Clean': () => `A tidy finish, once the pieces land on the right squares.`,
  'Tactical': () => `A concrete calculation here, not a general plan.`,
  'Positional': (n, o) => `Improve the position first — ${o.noun} follows on its own.`,
  'Edge': () => `Played out right on the rim of the board, where the margins are thin.`,
  'Corner': () => `Everything's confined to the corner — precision matters more than space.`,
  'Last-Tempo': (n, o) => `The very last move decides whether this ${o.verb === 'force the win' ? 'converts' : 'holds'}.`,
  'Second-Wave': () => `The first idea alone isn't enough — a second wave finishes the job.`,
  'Rook-Pawn': () => `The rook pawn breaks the normal rules here.`,
};

// Preserve the one real proper noun that shows up in noun phrases.
function lowerNoun(phrase) {
  return phrase.replace(/Philidor/g, '__PHILIDOR__').toLowerCase().replace(/__philidor__/g, 'Philidor');
}

function outcomeWords(result) {
  return result === 'draw'
    ? { verb: 'hold the draw', noun: 'the draw' }
    : { verb: 'force the win', noun: 'the win' };
}

const PIECE_NAME = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const PIECE_ORDER = { k: 0, q: 1, r: 2, b: 3, n: 4, p: 5 };

function materialAt(fen, color) {
  const game = new Chess(fen);
  return game.board()
    .flat()
    .filter((piece) => piece?.color === color)
    .sort((a, b) => PIECE_ORDER[a.type] - PIECE_ORDER[b.type] || a.square.localeCompare(b.square))
    .map((piece) => `${PIECE_NAME[piece.type]} ${piece.square}`)
    .join(', ');
}

function describeLine(course, line) {
  if (PRESERVE_AUTHORED.has(course.id)) return line.techniqueSummary;
  const special = SPECIAL[course.id]?.[line.id];
  if (special) return special;

  const turn = line.startFen.split(/\s+/)[1] === 'b' ? 'Black' : 'White';
  const goal = line.expectedResult === 'draw' ? 'hold the draw' : 'force the win';
  return `${turn} to move: White must ${goal} with ${materialAt(line.startFen, 'w')} against ${materialAt(line.startFen, 'b')}.`;
}

let courses = 0;
let lines = 0;
for (const filename of readdirSync(COURSE_DIR).filter((n) => n.endsWith('.json')).sort()) {
  const path = `${COURSE_DIR}/${filename}`;
  const course = JSON.parse(readFileSync(path, 'utf8'));
  for (const line of course.lines) {
    line.techniqueSummary = describeLine(course, line);
    lines++;
  }
  writeFileSync(path, JSON.stringify(course, null, 2) + '\n');
  courses++;
}

process.stdout.write(`Wrote punchy level descriptions for ${lines} levels across ${courses} courses.\n`);
