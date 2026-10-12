#!/usr/bin/env node
/**
 * scripts/courses/apply-lucena-coach-text.mjs
 *
 * Patches content/courses/lucena-position.json's techniqueSummary and
 * coachText in place using the hand-written content in
 * lib/lucenaCoachText.mjs, WITHOUT re-running build-lucena.mjs's
 * generate-course.mjs search. That search calls into Stockfish for
 * move selection and is not reliably deterministic across runs — a
 * reproduction attempt during this rewrite silently dropped two of the
 * eight lines ("Reaching the Position" and "Spot the Check") when the
 * engine chose different replies and blew through the ply budget. The
 * shipped line data (positions, moves, checkpoints) is already
 * tablebase-verified and does not need to be regenerated just to change
 * the prose, so this script only touches text.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { applyLucenaCoachText } from './lib/lucenaCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

const PATH = 'content/courses/lucena-position.json';
const course = JSON.parse(readFileSync(PATH, 'utf8'));
applyLucenaCoachText(course);
writeFileSync(PATH, `${stringifyAsciiJson(course)}\n`);
process.stdout.write(`Patched techniqueSummary + coachText for ${course.lines.length} Lucena lines.\n`);
