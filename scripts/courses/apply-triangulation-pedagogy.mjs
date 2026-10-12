#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { applyTriangulationPedagogy } from './lib/triangulationPedagogy.mjs';
import { stringifyAsciiJson } from './lib/asciiJson.mjs';

const path = 'content/courses/triangulation.json';
const course = JSON.parse(readFileSync(path, 'utf8'));
applyTriangulationPedagogy(course);
writeFileSync(path, `${stringifyAsciiJson(course)}\n`);
process.stdout.write(`Applied phase-aware pedagogy to ${course.lines.length} Triangulation levels.\n`);
