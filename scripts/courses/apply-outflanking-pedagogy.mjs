#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { applyOutflankingPedagogy } from './lib/outflankingPedagogy.mjs';
import { generateOutflankingCoachText } from './lib/outflankingCoachText.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

const path = 'content/courses/outflanking.json';
const course = JSON.parse(readFileSync(path, 'utf8'));

applyOutflankingPedagogy(course);
generateOutflankingCoachText(course, course.lines.map((line) => line.id));

writeFileSync(path, `${stringifyAsciiJson(course)}\n`);
process.stdout.write(`Applied phase-aware pedagogy and rewrote coachText for ${course.lines.length} Outflanking levels.\n`);
