#!/usr/bin/env node
/**
 * Rewrites every player prompt from the verified course FENs and moves.
 * The chess line remains untouched: this is a deterministic copy pass that
 * makes the reason for each move explicit and keeps future regenerations from
 * falling back to generic course-wide slogans.
 */

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const COURSE_DIR = 'static/courses';

const PIECE_NAMES = {
  k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn',
};

const MOVE_VERBS = {
  k: 'steps', q: 'slides', r: 'shifts', b: 'slides', n: 'jumps', p: 'advances',
};

const COURSE_ROLES = {
  'basic-checkmates': {
    k: 'support the heavy pieces and remove the last escape squares',
    q: 'shrink the defending king’s box without causing stalemate',
    r: 'cut off another rank or file while keeping the rook safe',
  },
  'bishop-knight-mate': {
    k: 'take away escape squares and keep the mating net connected',
    b: 'control the colour complex leading to the bishop’s mating corner',
    n: 'cover the squares the bishop cannot control and tighten the mating net',
  },
  'bishop-vs-knight': {
    k: 'attack the vulnerable pawns and deny the knight stable squares',
    b: 'use the long diagonal before the knight can build a blockade',
    p: 'fix the pawn structure on squares that favour the bishop',
  },
  'bishop-vs-pawns': {
    k: 'approach the pawns without abandoning the promotion square',
    b: 'control the pawn’s route from a safe diagonal',
    p: 'change the pawn structure before the bishop can blockade it',
  },
  breakthrough: {
    k: 'support the pawn that will survive the breakthrough',
    p: 'force a capture that clears a promotion route for the neighbouring pawn',
  },
  'cutting-off-the-king': {
    k: 'support the passed pawn while the rook keeps the enemy king away',
    r: 'build or tighten the barrier that cuts the defending king off',
    p: 'use the rook’s barrier before the defending king can get back',
  },
  'knight-vs-pawns': {
    k: 'enter the pawn race and support the knight’s blockade',
    n: 'control the pawn’s next squares instead of chasing it from behind',
    p: 'outrun the knight before it can settle on a blockade square',
  },
  'lucena-position': {
    k: 'step out from the pawn and toward the shelter the rook will create',
    r: 'prepare the bridge that will block the defender’s checks',
    p: 'keep the promotion threat alive while the rook builds shelter',
  },
  'minor-piece-pawn-vs-minor': {
    k: 'attack the blockade and escort the passed pawn',
    b: 'control the promotion route and challenge the opposing minor piece',
    n: 'attack the blockade and cover the pawn’s advance',
    p: 'use the moment when the enemy minor piece cannot establish a blockade',
  },
  'opposite-bishops': {
    k: 'reach the pawns on the colour the opposing bishop cannot control',
    b: 'hold the critical diagonal and preserve the fortress',
    p: 'fix or advance the pawn on a square the opposing bishop cannot attack',
  },
  'opposition-key-squares': {
    k: 'take the opposition and control the key squares in front of the pawn',
    p: 'keep the king in control of the promotion route',
  },
  outflanking: {
    k: 'go around the defending king while keeping access to the pawn’s key squares',
    p: 'hold the defender in place while the king completes the outflank',
  },
  'philidor-position': {
    k: 'stay in front of the pawn and keep the attacking king from advancing',
    r: 'maintain third-rank activity or switch to checks from behind at the right moment',
    p: 'force the defender to abandon the ideal Philidor setup',
  },
  'queen-pawn-vs-queen': {
    k: 'find shelter from checks while staying close to the passed pawn',
    q: 'give checks, trade only on favourable terms, and keep the enemy king exposed',
    p: 'preserve the promotion threat without allowing a decisive check or bad queen trade',
  },
  'queen-vs-pawn-7th': {
    k: 'approach the pawn so the queen can stop checking and finally take it',
    q: 'check from the correct angle and force the king onto a square that blocks promotion',
    p: 'threaten promotion while avoiding the queen’s checking net',
  },
  'queen-vs-rook': {
    k: 'approach the defending pieces and take away their safe squares',
    q: 'fork checks and attacks until the rook is separated from its king',
    r: 'stay coordinated with the king and avoid the queen’s forks',
  },
  'rook-behind-the-passed-pawn': {
    k: 'support the passed pawn and shield it from checks',
    r: 'stay active behind the passed pawn so every advance increases the rook’s range',
    p: 'keep the rook supporting the pawn from behind',
  },
  'rook-pawn-exception': {
    k: 'reach the only corner or key square that decides the rook-pawn ending',
    p: 'avoid trapping the king against the edge of the board',
  },
  'rook-vs-bishop': {
    k: 'drive the defending king away from its safe corner',
    r: 'stretch the bishop’s defence with checks and rank cutoffs',
    b: 'keep the king in the safe corner and preserve the compact defence',
  },
  'rook-vs-knight': {
    k: 'take away the knight’s stable squares and separate it from its king',
    r: 'use checks and cutoffs without allowing a fork',
    n: 'stay close to the king and keep access to safe squares',
  },
  'short-side-defense': {
    k: 'block the pawn while leaving the rook enough checking distance',
    r: 'check from the short side before the attacking king finds shelter',
    p: 'reduce the defender’s checking distance and create shelter for the king',
  },
  'square-of-the-pawn': {
    k: 'enter or stay outside the pawn’s square according to the race',
    p: 'gain a tempo in the race to promotion',
  },
  'stalemate-perpetual': {
    k: 'move toward the stalemate shelter without opening an escape for the attacker',
    q: 'keep checking so the opponent never gets time to convert the material advantage',
    r: 'keep checking or remove the pawn that prevents the saving net',
    b: 'control the checking or stalemate squares that hold the draw',
    n: 'cover the checking or stalemate squares that hold the draw',
    p: 'create the final distraction or stalemate resource',
  },
  'trade-or-dont-trade': {
    k: 'prepare the resulting pawn ending before any rook trade',
    r: 'trade only because the resulting king-and-pawn ending has been calculated as favourable',
    p: 'fix the pawn structure before deciding whether the rooks should come off',
  },
  triangulation: {
    k: 'lose a tempo and return the same position with the opponent to move',
    p: 'preserve the spare tempo needed to win the opposition battle',
  },
  'vancura-position': {
    k: 'stay clear of the pawn while the rook checks from the side',
    r: 'attack the pawn laterally and preserve enough distance for side checks',
    p: 'use the moment after the attacking king has found shelter from side checks',
  },
  'wrong-bishop': {
    k: 'reach or deny the corner the bishop cannot control',
    b: 'control the promotion square or preserve the wrong-coloured-bishop fortress',
    p: 'deny the defending king permanent access to the corner',
  },
};

const GENERIC_ROLES = {
  k: 'improve the king’s position and support the central plan',
  q: 'increase control while keeping checks and tactical threats available',
  r: 'stay active and take away useful ranks or files',
  b: 'improve the diagonal and control the critical squares',
  n: 'improve the knight’s route and cover the critical squares',
  p: 'advance the pawn without giving up the position’s key squares',
};

const PLAN_OVERRIDES = {
  'bishop-vs-knight': 'Compare the minor pieces in this exact pawn structure, then use king activity to exploit whichever piece has the weaker squares.',
  'rook-vs-bishop': 'Test the rook’s checks and cutoffs against the bishop-and-king defensive setup, without assuming the material edge must win.',
  'rook-vs-knight': 'Test whether the rook can separate the knight from its king; if the pieces stay coordinated, recognize the drawing setup.',
};

const WIN_RESULTS = [
  'White can force the win from here, but the technique must be accurate.',
  'This position is winning for White if the correct plan is followed.',
  'White has a forced win; the remaining job is to execute it cleanly.',
];

const DRAW_RESULTS = [
  'This position is theoretically drawn; the task is to preserve that result.',
  'White can secure the draw, but only by keeping the key defensive resource.',
  'The position can be held; one careless change can still lose it.',
];

const PLAN_PREFIXES = ['The key plan is:', 'To reach that result:', 'The method here is:'];

function joinList(items) {
  if (items.length <= 1) return items[0] ?? '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items.at(-1)}`;
}

function materialFor(fen, color) {
  const chess = new Chess(fen);
  const grouped = new Map();
  for (const row of chess.board()) {
    for (const piece of row) {
      if (!piece || piece.color !== color) continue;
      const squares = grouped.get(piece.type) ?? [];
      squares.push(piece.square);
      grouped.set(piece.type, squares);
    }
  }
  const order = ['k', 'q', 'r', 'b', 'n', 'p'];
  return joinList(order.filter((type) => grouped.has(type)).map((type) => {
    const squares = grouped.get(type);
    const name = squares.length > 1 ? `${PIECE_NAMES[type]}s` : `a ${PIECE_NAMES[type]}`;
    return `${name} on ${joinList(squares)}`;
  }));
}

function squarePiece(fen, square) {
  return new Chess(fen).get(square);
}

function sentence(text) {
  const clean = String(text ?? '').trim().replace(/[.!?]+$/, '');
  return clean ? `${clean}.` : '';
}

function moveReason(course, line, step) {
  const from = step.moveUci.slice(0, 2);
  const to = step.moveUci.slice(2, 4);
  const moving = squarePiece(step.fenBefore, from);
  const captured = squarePiece(step.fenBefore, to);
  const type = moving?.type ?? (step.moveSan.replace(/[^KQRBN]/g, '').slice(0, 1).toLowerCase() || 'p');
  const pieceName = PIECE_NAMES[type] ?? 'piece';
  const verb = MOVE_VERBS[type] ?? 'moves';
  const role = COURSE_ROLES[course.id]?.[type] ?? GENERIC_ROLES[type] ?? 'advance the plan';

  if (step.moveSan.includes('#')) {
    return `${step.moveSan} gives check while covering the remaining escape squares, so it completes the checkmate`;
  }
  if (step.moveSan.includes('=')) {
    return `${step.moveSan} promotes the pawn on ${to}, completing the promotion plan before the defender can stop it`;
  }
  if (captured) {
    const check = step.moveSan.includes('+') ? ' with check' : '';
    const purpose = captured.type === 'p'
      ? role
      : line.expectedResult === 'win'
        ? 'remove a key defender and simplify the remaining conversion'
        : 'remove the main material threat and simplify toward the draw';
    return `${step.moveSan} takes Black’s ${PIECE_NAMES[captured.type]} on ${to}${check}; the ${pieceName} arrives from ${from}, helping you ${purpose}`;
  }
  if (step.moveSan.includes('+')) {
    return `${step.moveSan} ${verb} the ${pieceName} from ${from} to ${to} with check, forcing Black to respond while you ${role}`;
  }
  return `${step.moveSan} ${verb} the ${pieceName} from ${from} to ${to}, helping you ${role}`;
}

function stableVariant(value) {
  let hash = 0;
  for (const char of value) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return hash;
}

function openingText(course, line, step) {
  const white = materialFor(step.fenBefore, 'w');
  const black = materialFor(step.fenBefore, 'b');
  const variant = stableVariant(`${course.id}/${line.id}`);
  const results = line.expectedResult === 'win' ? WIN_RESULTS : DRAW_RESULTS;
  const result = results[variant % results.length];
  const planText = PLAN_OVERRIDES[course.id] ?? line.techniqueSummary;
  const plan = `${PLAN_PREFIXES[variant % PLAN_PREFIXES.length]} ${planText}`;
  return [
    `White has ${white}; Black has ${black}.`,
    result,
    sentence(plan),
    sentence(moveReason(course, line, step)),
    `Play ${step.moveSan}.`,
  ].join(' ');
}

function routineText(course, line, step, previousStep) {
  let reply = '';
  if (previousStep?.mover === 'black') {
    const from = previousStep.moveUci.slice(0, 2);
    const to = previousStep.moveUci.slice(2, 4);
    const moving = squarePiece(previousStep.fenBefore, from);
    const captured = squarePiece(previousStep.fenBefore, to);
    const pieceName = PIECE_NAMES[moving?.type] ?? 'piece';
    const verb = MOVE_VERBS[moving?.type] ?? 'moves';
    reply = captured
      ? `Black answered with ${previousStep.moveSan}, taking White’s ${PIECE_NAMES[captured.type]} on ${to} with the ${pieceName} from ${from}.`
      : `Black answered with ${previousStep.moveSan}, which ${verb} the ${pieceName} from ${from} to ${to}.`;
  }
  return [reply, sentence(moveReason(course, line, step)), `Play ${step.moveSan}.`]
    .filter(Boolean)
    .join(' ');
}

function refineCourse(course) {
  for (const line of course.lines) {
    let firstWhite = true;
    for (let index = 0; index < line.mainLine.length; index++) {
      const step = line.mainLine[index];
      if (step.mover !== 'white') continue;
      step.coachText = firstWhite
        ? openingText(course, line, step)
        : routineText(course, line, step, line.mainLine[index - 1]);
      firstWhite = false;
    }
  }
  return course;
}

let courses = 0;
let lessons = 0;
let moves = 0;
for (const filename of readdirSync(COURSE_DIR).filter((name) => name.endsWith('.json')).sort()) {
  const path = `${COURSE_DIR}/${filename}`;
  const course = refineCourse(JSON.parse(readFileSync(path, 'utf8')));
  courses++;
  lessons += course.lines.length;
  moves += course.lines.reduce((sum, line) => sum + line.mainLine.filter((step) => step.mover === 'white').length, 0);
  writeFileSync(path, JSON.stringify(course, null, 2) + '\n');
}

process.stdout.write(`Refined ${moves} coached moves across ${lessons} lessons in ${courses} courses.\n`);
