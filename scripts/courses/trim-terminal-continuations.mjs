#!/usr/bin/env node

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';

const courseDir = 'content/courses';
let trimmed = 0;
let removed = 0;

function keepIfPlayable(course, line, keptLines) {
  if (!line.mainLine.some((step) => step.mover === 'white')) {
    console.log(`Removed ${course.id}/${line.id}: the game ends before the player has a move`);
    removed += 1;
    return false;
  }
  keptLines.push(line);
  return true;
}

for (const filename of readdirSync(courseDir).filter((name) => name.endsWith('.json')).sort()) {
  const path = `${courseDir}/${filename}`;
  const course = JSON.parse(readFileSync(path, 'utf8'));
  const keptLines = [];
  let changed = false;

  for (const line of course.lines) {
    const game = new Chess(line.startFen);
    let terminalAt = null;

    for (let index = 0; index < line.mainLine.length; index += 1) {
      if (game.isGameOver()) {
        terminalAt = index;
        break;
      }
      const step = line.mainLine[index];
      const move = game.move({
        from: step.moveUci.slice(0, 2),
        to: step.moveUci.slice(2, 4),
        promotion: step.moveUci[4],
      });
      if (!move) throw new Error(`${course.id}/${line.id} has an illegal move at ply ${step.ply}`);
    }

    if (terminalAt === null) {
      if (!keepIfPlayable(course, line, keptLines)) changed = true;
      continue;
    }

    if (line.expectedResult === 'win' && !game.isCheckmate()) {
      console.log(`Removed ${course.id}/${line.id}: winning line reaches a draw`);
      removed += 1;
      changed = true;
      continue;
    }

    console.log(`Trimmed ${course.id}/${line.id}: ${line.mainLine.length} to ${terminalAt} plies`);
    line.mainLine = line.mainLine.slice(0, terminalAt);
    keepIfPlayable(course, line, keptLines);
    trimmed += 1;
    changed = true;
  }

  const renumberedLines = keptLines.map((line, index) => {
    const name = line.name.replace(/^Level \d+ — /, `Level ${index + 1} — `);
    if (name !== line.name) changed = true;
    return name === line.name ? line : { ...line, name };
  });

  if (changed) {
    course.lines = renumberedLines;
    writeFileSync(path, `${JSON.stringify(course, null, 2)}\n`);
  }
}

console.log(`Done: trimmed ${trimmed} drawn lines and removed ${removed} invalid or unplayable lines.`);
