#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { applyMinorPieceVsMinorPedagogy } from './lib/minorPieceVsMinorPedagogy.mjs';
import { generateMinorPieceVsMinorCoachText } from './lib/minorPieceVsMinorCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

const path = 'content/courses/minor-piece-pawn-vs-minor.json';
const course = JSON.parse(readFileSync(path, 'utf8'));

applyMinorPieceVsMinorPedagogy(course);
generateMinorPieceVsMinorCoachText(course, course.lines.map((line) => line.id));

writeFileSync(path, `${stringifyAsciiJson(course)}\n`);
process.stdout.write(`Applied phase-aware pedagogy and patched generic coachText for ${course.lines.length} Minor Piece and Pawn vs Minor Piece levels.\n`);
