#!/usr/bin/env node
// Seeds the user-supplied positions that make up some skills' Mastery Tests
// (src/lib/journey/masterySets.ts): practice_positions rows
// mastery-lucena-01..30, mastery-philidor-01..30, mastery-square-01..12, and
// the opposition / passed-pawns / pawn-race sets labelled into
// scripts/drills/mastery-positions.json by label-mastery-sets.mjs.
//
//   node scripts/drills/seed-mastery-positions.mjs ~/Downloads/lucena-30-drills-2026-10-29.json           # preview
//   node scripts/drills/seed-mastery-positions.mjs ~/Downloads/lucena-30-drills-2026-10-29.json --write   # insert
//
// Positions are used as the sources give them (no tablebase check, by the
// user's call). Rows go in UNAPPROVED: the Mastery Test deals them by id,
// and leaving them out of the approved pools keeps these unchecked positions
// out of the rating test and the daily. Lucena keeps the source's side to
// move: the test lets the computer move first. Only move clocks are reset.
// Never touches existing rows; re-running skips what's already there.

import { readFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const [source, flag] = process.argv.slice(2);
if (!source) throw new Error('usage: seed-mastery-positions.mjs <lucena-drills.json> [--write]');

const resetClocks = (fen) => fen.split(' ').slice(0, 4).concat('0', '1').join(' ');
const stm = (fen) => (fen.split(' ')[1] === 'w' ? 'white' : 'black');

const lucena = JSON.parse(readFileSync(source, 'utf8')).map((position) => ({
  id: `mastery-${position.id}`,
  lesson_slug: 'rook-lucena-1',
  fen: resetClocks(position.fen),
  theme: 'lucena',
  side_to_play: position.attacker,
  expected_result: 'win',
}));

// The user-supplied Philidor positions (rook + pawn vs rook, third-rank defence).
const FENS = [
  '4k3/R7/7r/4K3/4P3/8/8/8 b - - 0 1',
  '4k3/R7/1r6/4K3/4P3/8/8/8 w - - 0 1',
  '4k3/R7/1r6/5K2/4P3/8/8/8 b - - 0 1',
  '4k3/R7/7r/5K2/4P3/8/8/8 w - - 0 1',
  '4k3/R7/7r/4PK2/8/8/8/8 b - - 0 1',
  '4k3/R7/1r6/4PK2/8/8/8/8 w - - 0 1',
  '4k3/R7/1r2P3/5K2/8/8/8/8 b - - 0 1',
  '4k3/R7/4P3/5K2/8/8/8/1r6 w - - 0 1',
  '4k3/R7/4P3/4K3/8/8/8/1r6 b - - 0 1',
  '4k3/R7/4P3/4K3/8/8/8/4r3 w - - 0 1',
  '4k3/R7/7r/3K4/4P3/8/8/8 w - - 0 1',
  '4k3/R7/7r/3KP3/8/8/8/8 b - - 0 1',
  '4k3/R7/6r1/3KP3/8/8/8/8 w - - 0 1',
  '4k3/R7/4P1r1/3K4/8/8/8/8 b - - 0 1',
  '4k3/R7/4P3/3K4/8/8/8/6r1 w - - 0 1',
  '4k3/R7/3KP3/8/8/8/8/6r1 b - - 0 1',
  '4k3/R7/3KP3/8/8/8/8/3r4 w - - 0 1',
  '4k3/R7/4P3/4K3/8/8/8/3r4 b - - 0 1',
  '4k3/R7/4P3/3K4/8/8/8/4r3 b - - 0 1',
  '4k3/R7/4P3/3K4/8/8/8/3r4 w - - 0 1',
  '3k4/R7/8/2KP4/8/8/7r/8 b - - 0 1',
  '3k4/R7/7r/2KP4/8/8/8/8 w - - 0 1',
  '3k4/R7/3P3r/2K5/8/8/8/8 b - - 0 1',
  '4k3/7R/r7/4PK2/8/8/8/8 w - - 0 1',
  '8/4k3/r7/4PK2/8/8/8/4R3 b - - 0 1',
  '8/4k3/r7/4PK2/8/8/8/4R3 w - - 0 1',
  '8/4k3/r7/3KP3/8/8/8/7R w - - 0 1',
  '8/4k3/r7/3KP3/8/8/8/7R b - - 0 1',
  '4k3/7R/1r6/5K2/4P3/8/8/8 w - - 0 1',
  '4k3/1R6/r7/4PK2/8/8/8/8 b - - 0 1',
];

// The defender (the side without the pawn) plays for the draw.
const philidor = FENS.map((fen, i) => ({
  id: `mastery-philidor-${String(i + 1).padStart(2, '0')}`,
  lesson_slug: 'rook-philidor-1',
  fen,
  theme: 'philidor',
  side_to_play: /P/.test(fen.split(' ')[0]) ? 'black' : 'white',
  expected_result: 'draw',
}));

// The user-supplied Rule of the Square positions (king and pawn against king).
// Who plays them was read off the local tablebase for the side to move: that
// side plays for the result it has, except where it's lost (5, 6, 11: the
// lone king to move can't catch the pawn), where the learner is the pawn
// side and the computer moves first.
const SQUARE = [
  ['8/8/8/8/P4k2/8/8/K7 b - - 0 1', 'black', 'draw'],
  ['8/8/8/8/P4k2/8/8/K7 w - - 0 1', 'white', 'win'],
  ['8/8/8/4P3/k7/8/K7/8 w - - 0 1', 'white', 'win'],
  ['8/8/8/4P3/k7/8/K7/8 b - - 0 1', 'black', 'draw'],
  ['7K/8/8/p7/8/8/4k3/8 w - - 0 1', 'black', 'win'],
  ['7K/8/8/p7/8/8/8/6k1 w - - 0 1', 'black', 'win'],
  ['8/8/8/3k4/7P/8/8/K7 b - - 0 1', 'black', 'draw'],
  ['8/8/6k1/8/8/8/2P5/K7 w - - 0 1', 'white', 'win'],
  ['7K/5p2/8/8/8/1k6/8/8 b - - 0 1', 'black', 'win'],
  ['8/6k1/8/3P4/8/8/8/K7 b - - 0 1', 'black', 'draw'],
  ['7K/8/8/8/2k3p1/8/8/8 w - - 0 1', 'black', 'win'],
  ['4k3/8/1P6/8/8/8/8/7K b - - 0 1', 'black', 'draw'],
];
const square = SQUARE.map(([fen, side, result], i) => ({
  id: `mastery-square-${String(i + 1).padStart(2, '0')}`,
  lesson_slug: 'rule-of-the-square-box',
  fen,
  theme: 'square',
  side_to_play: side,
  expected_result: result,
}));

const labelled = JSON.parse(readFileSync('scripts/drills/mastery-positions.json', 'utf8')).map((row) => ({
  id: `mastery-${row.set}-${String(row.n).padStart(2, '0')}`,
  lesson_slug: row.lesson_slug,
  fen: row.fen,
  theme: row.theme,
  side_to_play: row.side_to_play,
  expected_result: row.expected_result,
}));

// Verified by verify-triangulation-mastery.py; keep the move lines in the
// source file as evidence for the idea each position teaches.
const triangulation = JSON.parse(readFileSync('scripts/drills/triangulation-mastery.json', 'utf8')).map((row) => ({
  id: row.id,
  lesson_slug: 'triangulation-tempo-1',
  fen: row.fen,
  theme: 'king-manoeuvre',
  side_to_play: 'white',
  expected_result: 'win',
}));

const rows = [...lucena, ...philidor, ...square, ...labelled, ...triangulation].map((row) => {
  new Chess(row.fen); // throws on an illegal position
  return { ...row, side_to_move: stm(row.fen), level: 1600, approved: false };
});

const env = Object.fromEntries(
  readFileSync('.env', 'utf8').split('\n')
    .filter((line) => line.includes('=') && !line.trimStart().startsWith('#'))
    .map((line) => {
      const index = line.indexOf('=');
      return [line.slice(0, index).trim(), line.slice(index + 1).trim().replace(/^["']|["']$/g, '')];
    }),
);
const { createClient } = await import('@supabase/supabase-js');
const db = createClient(env.PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } });

// (lesson_slug, fen) is unique, so a set position that's already a row under
// another id can't be inserted: report it, the set needs it under its own id.
const themes = [...new Set(rows.map((row) => row.theme))];
// Paged: a single select stops at 1000 rows, and these themes have more.
const existing = [];
for (let from = 0; ; from += 1000) {
  const page = await db.from('practice_positions').select('id, lesson_slug, fen').in('theme', themes).order('id').range(from, from + 999);
  if (page.error) throw new Error(page.error.message);
  existing.push(...page.data);
  if (page.data.length < 1000) break;
}
const byKey = new Map(existing.map((row) => [`${row.lesson_slug}|${row.fen}`, row.id]));
const clashes = rows.filter((row) => byKey.has(`${row.lesson_slug}|${row.fen}`) && byKey.get(`${row.lesson_slug}|${row.fen}`) !== row.id);
for (const row of clashes) console.log(`clash: ${row.id} is already stored as ${byKey.get(`${row.lesson_slug}|${row.fen}`)}`);
const fresh = rows.filter((row) => !byKey.has(`${row.lesson_slug}|${row.fen}`));

const by = themes.map((theme) => `${theme} ${fresh.filter((row) => row.theme === theme).length}`).join(', ');
console.log(`${fresh.length} new (${by}), ${rows.length - fresh.length} already there.`);
if (flag !== '--write') {
  console.log('Preview only: run with --write to insert.');
} else if (clashes.length) {
  console.log('Not inserting: resolve the clashes first.');
} else if (fresh.length) {
  const inserted = await db.from('practice_positions').insert(fresh);
  if (inserted.error) throw new Error(inserted.error.message);
  console.log(`Inserted ${fresh.length} rows (unapproved; dealt by id).`);
}
