#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { generateTriangulationCoachText } from './lib/triangulationCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

// Generates coachText for every Triangulation line from move/checkpoint
// data (never a hardcoded per-line table — see triangulationCoachText.mjs).
// Originally scoped to only the 7 lines whose moves the 9c4ae49 legality
// repair had changed, leaving stale filler behind; broadened to all 20
// after a full regeneration (2026-09-30, mainline.mjs completion-guard fix)
// changed every line's moves, which would otherwise have left the other 13
// lines' coachText silently mismatched against their new positions.
const path = 'content/courses/triangulation.json';
const course = JSON.parse(readFileSync(path, 'utf8'));

const allLineIds = course.lines.map((line) => line.id);
generateTriangulationCoachText(course, allLineIds);
writeFileSync(path, `${stringifyAsciiJson(course)}\n`);
process.stdout.write(`Generated coachText for ${allLineIds.length} Triangulation lines.\n`);
