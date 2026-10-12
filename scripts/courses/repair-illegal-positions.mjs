#!/usr/bin/env node

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { buildGenericLine } from './mainline.mjs';
import { buildVariants } from './variants.mjs';
import { makeRanker } from './lib/stockfish.mjs';
import { quitTablebase, setTablebaseBackend, tablebase } from './lib/tablebase.mjs';
import { sideToMoveFromFen, validateGeneratedPosition } from './lib/positionLegality.mjs';

const COURSE_DIR = 'content/courses';
const FILES = 'abcdefgh';

setTablebaseBackend('local');

function placementFromFen(fen) {
  const game = new Chess(fen);
  const pieces = [];
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece) pieces.push({ square: piece.square, symbol: piece.color === 'w' ? piece.type.toUpperCase() : piece.type });
    }
  }
  return pieces;
}

function fenFromPieces(pieces, turn) {
  const grid = new Map(pieces.map((piece) => [piece.square, piece.symbol]));
  const rows = [];
  for (let rank = 8; rank >= 1; rank--) {
    let row = '';
    let empty = 0;
    for (const file of FILES) {
      const piece = grid.get(`${file}${rank}`);
      if (piece) {
        if (empty) row += empty;
        row += piece;
        empty = 0;
      } else {
        empty++;
      }
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return `${rows.join('/')} ${turn} - - 0 1`;
}

function distance(a, b) {
  return Math.max(Math.abs(FILES.indexOf(a[0]) - FILES.indexOf(b[0])), Math.abs(Number(a[1]) - Number(b[1])));
}

function nearbyLegalCandidates(fen) {
  const turn = fen.split(/\s+/)[1];
  const pieces = placementFromFen(fen);
  const occupied = new Set(pieces.map((piece) => piece.square));
  const kingsAdjacent = validateGeneratedPosition(fen).reasons.includes('KINGS_ADJACENT');
  const candidates = [];

  for (let pieceIndex = 0; pieceIndex < pieces.length; pieceIndex++) {
    const piece = pieces[pieceIndex];
    const isWhite = piece.symbol === piece.symbol.toUpperCase();
    const type = piece.symbol.toLowerCase();
    for (let rank = 1; rank <= 8; rank++) {
      for (const file of FILES) {
        const target = `${file}${rank}`;
        if (occupied.has(target)) continue;
        if (type === 'p' && (rank === 1 || rank === 8)) continue;
        const moved = pieces.map((entry, index) => index === pieceIndex ? { ...entry, square: target } : entry);
        const candidateFen = fenFromPieces(moved, turn);
        if (!validateGeneratedPosition(candidateFen).valid) continue;
        const moverPenalty = kingsAdjacent
          ? (type === 'k' && isWhite ? 0 : 100)
          : (isWhite && type !== 'k' ? 0 : isWhite ? 20 : 100);
        candidates.push({ fen: candidateFen, score: moverPenalty + distance(piece.square, target), moved: `${piece.symbol}${piece.square}-${target}` });
      }
    }
  }

  return candidates.sort((a, b) => a.score - b.score || a.moved.localeCompare(b.moved));
}

async function replacementStart(line) {
  for (const variant of line.variants ?? []) {
    if (!validateGeneratedPosition(variant.fen).valid) continue;
    const tb = await tablebase(variant.fen);
    if (tb?.category === line.expectedResult) return { fen: variant.fen, source: `existing ${variant.id}` };
  }

  for (const candidate of nearbyLegalCandidates(line.startFen)) {
    const tb = await tablebase(candidate.fen);
    if (tb?.category === line.expectedResult) return { fen: candidate.fen, source: `nearest legal relocation ${candidate.moved}` };
  }

  throw new Error(`${line.id}: could not find a legal replacement with result ${line.expectedResult}`);
}

function jsonSteps(steps) {
  return steps.map((step) => ({
    ply: step.ply,
    mover: step.mover,
    moveSan: step.san,
    moveUci: step.uci,
    fenBefore: step.fenBefore,
    fenAfter: step.fenAfter,
  }));
}

async function outcomeBreakingLearnerSteps(line) {
  const broken = [];
  for (const step of line.mainLine) {
    if (step.mover !== 'white') continue;
    const tb = await tablebase(step.fenBefore);
    const played = tb?.moves.find((move) => move.uci === step.moveUci);
    const preserves = line.expectedResult === 'draw'
      ? played?.category === 'draw'
      : played?.category === 'loss' || played?.checkmate;
    if (!preserves) broken.push(step.ply);
  }
  return broken;
}

async function refreshedVariants(line, target) {
  if (!target || !line.startFen.split(' ')[0].toLowerCase().includes('p')) return [];
  const tb = await tablebase(line.startFen);
  if (!tb || tb.category !== line.expectedResult) throw new Error(`${line.id}: replacement start does not preserve ${line.expectedResult}`);
  return (await buildVariants(line.startFen, tb.dtz, { target, expectedResult: line.expectedResult })).map((variant, index) => ({
    id: `${line.id}-variant-${index + 1}`,
    fen: variant.fen,
    sideToMove: sideToMoveFromFen(variant.fen),
    expectedResult: line.expectedResult,
    transform: variant.transform,
  }));
}

const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 12, depth: 14 });
await ranker.ready;

let repairedStarts = 0;
let refreshedVariantLines = 0;
let removedIllegalVariants = 0;
let correctedSideMetadata = 0;

try {
  for (const filename of readdirSync(COURSE_DIR).filter((name) => name.endsWith('.json')).sort()) {
    const path = `${COURSE_DIR}/${filename}`;
    const course = JSON.parse(readFileSync(path, 'utf8'));
    let changed = false;

    for (const line of course.lines) {
      const actualLineSide = sideToMoveFromFen(line.startFen);
      if (line.sideToMove !== actualLineSide) {
        line.sideToMove = actualLineSide;
        correctedSideMetadata++;
        changed = true;
      }
      for (const variant of line.variants ?? []) {
        const actualVariantSide = sideToMoveFromFen(variant.fen);
        if (variant.sideToMove !== actualVariantSide) {
          variant.sideToMove = actualVariantSide;
          correctedSideMetadata++;
          changed = true;
        }
      }

      const startBad = !validateGeneratedPosition(line.startFen).valid;
      const badVariantCount = (line.variants ?? []).filter((variant) => !validateGeneratedPosition(variant.fen).valid).length;
      const outcomeBreaking = await outcomeBreakingLearnerSteps(line);
      if (!startBad && !badVariantCount && !outcomeBreaking.length) continue;

      const oldVariantCount = line.variants?.length ?? 0;
      removedIllegalVariants += badVariantCount;

      if (startBad) {
        const replacement = await replacementStart(line);
        const maxPlies = Math.max(2, line.mainLine.length);
        const generated = await buildGenericLine(replacement.fen, line.expectedResult, ranker, () => {}, maxPlies);
        line.startFen = replacement.fen;
        line.sideToMove = sideToMoveFromFen(replacement.fen);
        line.mainLine = jsonSteps(generated.steps);
        line.planCheckpoints = [];
        repairedStarts++;
        process.stdout.write(`${course.id}/${line.id}: replaced start via ${replacement.source}\n`);
      } else if (outcomeBreaking.length) {
        const maxPlies = Math.max(2, line.mainLine.length);
        const generated = await buildGenericLine(line.startFen, line.expectedResult, ranker, () => {}, maxPlies);
        line.mainLine = jsonSteps(generated.steps);
        line.planCheckpoints = [];
        process.stdout.write(`${course.id}/${line.id}: rebuilt outcome-breaking learner plies ${outcomeBreaking.join(',')}\n`);
      }

      line.variants = await refreshedVariants(line, oldVariantCount);
      refreshedVariantLines++;
      changed = true;
    }

    if (changed) writeFileSync(path, `${JSON.stringify(course, null, 2)}\n`);
  }
} finally {
  ranker.quit();
  quitTablebase();
}

console.log(`Repaired ${repairedStarts} starts; refreshed variants for ${refreshedVariantLines} lines; replaced ${removedIllegalVariants} illegal variants; corrected ${correctedSideMetadata} side-to-move fields.`);
