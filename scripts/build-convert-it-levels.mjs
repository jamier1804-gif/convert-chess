// Builds static/convert-it-levels.json: Convert It positions below (and
// alongside) the original mined pool, so the mode can start at the
// player's level and adapt. Sourced from the rating test's position banks
// (content/practice/exam-*.json), which are already tablebase-verified
// wins graded by Elo level — the same bank the adaptive rating test uses.
//
// Only White-to-move wins: Convert It plays the player as White, and its
// grading counts a round as converted at checkmate, so drawn targets don't
// fit. Bishop-and-knight mate is left out: at 30+ moves it doesn't fit a
// timed round.
//
// Usage: node scripts/build-convert-it-levels.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const LEVELS = [1000, 1200, 1400, 1600, 1800, 2000];

// Exam theme -> Convert It type, plus a time limit. Pawn endings get more
// time than the mates: converting them means promoting, then mating.
const THEMES = {
  'queen-mate': { type: 'queen-mate', secs: 90 },
  'rook-mate': { type: 'rook-mate', secs: 100 },
  'ladder-mate': { type: 'ladder-mate', secs: 80 },
  'passed-pawn': { type: 'passed-pawn', secs: 150 },
  'pawn-race': { type: 'pawn-race', secs: 150 },
  opposition: { type: 'opposition', secs: 150 },
  square: { type: 'square', secs: 150 },
  'king-manoeuvre': { type: 'king-manoeuvre', secs: 160 },
  'kp-draw': { type: 'kp-win', secs: 160 },
  'pawn-majority': { type: 'pawn-majority', secs: 160 },
  'queen-vs-pawn': { type: 'queen-vs-pawn', secs: 150 },
  'queen-vs-pawn-draw': { type: 'queen-vs-pawn', secs: 150 },
  lucena: { type: 'rook-pawn-vs-rook', secs: 150 },
  'corresponding-squares': { type: 'corresponding-squares', secs: 170 },
  'queen-vs-rook': { type: 'queen-vs-rook', secs: 170 },
};

const out = [];
const skipped = {};
for (const level of LEVELS) {
  const bank = JSON.parse(readFileSync(new URL(`../content/practice/exam-${level}.json`, import.meta.url), 'utf-8'));
  for (const p of bank) {
    const theme = THEMES[p.theme];
    const why = !theme ? `theme ${p.theme}`
      : p.expectedResult !== 'win' ? 'not a win'
      : p.sideToPlay !== 'white' || p.sideToMove !== 'white' ? 'not white to move'
      : null;
    if (why) { skipped[why] = (skipped[why] ?? 0) + 1; continue; }
    let chess;
    try { chess = new Chess(p.fen); } catch { skipped['illegal fen'] = (skipped['illegal fen'] ?? 0) + 1; continue; }
    if (chess.isGameOver()) { skipped['already over'] = (skipped['already over'] ?? 0) + 1; continue; }
    out.push({
      id: `lvl-${p.id}`,
      type: theme.type,
      level,
      fen: p.fen,
      preFen: null,
      // Same tablebase sentinel evalPosition reports for a White-to-move win.
      startCp: 100000 - (p.dtz ?? 0) * 10,
      difficulty: 0.5,
      timeLimitSecs: theme.secs,
      moveCap: 60,
      source: `exam-${level}:${p.theme}`,
    });
  }
}

const ids = new Set(out.map((e) => e.id));
if (ids.size !== out.length) throw new Error('duplicate ids');
writeFileSync(new URL('../static/convert-it-levels.json', import.meta.url), JSON.stringify(out) + '\n');

const byLevel = {};
for (const e of out) byLevel[e.level] = (byLevel[e.level] ?? 0) + 1;
console.log(`wrote ${out.length} positions`, byLevel);
console.log('skipped', skipped);
