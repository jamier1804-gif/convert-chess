#!/usr/bin/env node
/**
 * Every level's card description (techniqueSummary, shown on the course
 * overview page) was a single course-wide sentence copy-pasted onto every
 * level in that course — 25 of 27 courses had this. Replaces it with a
 * description grounded in that level's own startFen: the actual pieces and
 * squares in that position, so two levels in the same course read as two
 * different positions (because they are) instead of identical text.
 */

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const COURSE_DIR = 'content/courses';

const PIECE_NAMES = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };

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
  const order = ['q', 'r', 'b', 'n', 'p', 'k'];
  return joinList(order.filter((t) => grouped.has(t)).map((type) => {
    const squares = grouped.get(type);
    const name = squares.length > 1 ? `${PIECE_NAMES[type]}s` : `a ${PIECE_NAMES[type]}`;
    return `${name} on ${joinList(squares)}`;
  }));
}

const WIN_TEMPLATES = [
  ({ white, black }) => `White has ${white}; Black has ${black} — winning here, but only with the right technique.`,
  ({ white, black }) => `Starting material: White has ${white}, Black has ${black}. White forces the win from here.`,
  ({ white, black }) => `White (${white}) faces Black (${black}) in this one — a forced win if you find the plan.`,
  ({ white, black }) => `With ${white} against ${black}, the position is winning, not just better.`,
  ({ white, black }) => `This level: White has ${white}, Black has ${black} — a conversion that only works with accurate play.`,
];
const DRAW_TEMPLATES = [
  ({ white, black }) => `White has ${white}; Black has ${black} — a theoretical draw that has to be defended precisely.`,
  ({ white, black }) => `Starting material: White has ${white}, Black has ${black}. The position holds, but only with the right idea.`,
  ({ white, black }) => `White (${white}) faces Black (${black}) here — drawn with correct play, lost without it.`,
  ({ white, black }) => `With ${white} against ${black}, White's task is to survive, not to win.`,
  ({ white, black }) => `This level: White has ${white}, Black has ${black} — a fortress that must be held accurately.`,
];

function stableVariant(value) {
  let hash = 0;
  for (const char of value) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return hash;
}

function describeLine(course, line) {
  const white = materialFor(line.startFen, 'w');
  const black = materialFor(line.startFen, 'b');
  const templates = line.expectedResult === 'draw' ? DRAW_TEMPLATES : WIN_TEMPLATES;
  const variant = stableVariant(`${course.id}/${line.id}`);
  const template = templates[variant % templates.length];
  return template({ white, black });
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

process.stdout.write(`Wrote unique level descriptions for ${lines} levels across ${courses} courses.\n`);
