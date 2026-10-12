#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { applyQueenRookPedagogy } from './lib/queenRookPedagogy.mjs';

const path = 'content/courses/queen-vs-rook.json';
const course = JSON.parse(readFileSync(path, 'utf8'));
applyQueenRookPedagogy(course);
writeFileSync(path, JSON.stringify(course, null, 2) + '\n');
process.stdout.write(`Applied four-phase pedagogy to ${course.lines.length} Queen vs Rook levels.\n`);
