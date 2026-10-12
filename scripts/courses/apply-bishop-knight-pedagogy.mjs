#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { applyBishopKnightPedagogy } from './lib/bishopKnightPedagogy.mjs';

const path = 'content/courses/bishop-knight-mate.json';
const course = JSON.parse(readFileSync(path, 'utf8'));
applyBishopKnightPedagogy(course);
writeFileSync(path, JSON.stringify(course, null, 2) + '\n');
process.stdout.write(`Applied four-phase pedagogy to ${course.lines.length} Bishop and Knight Mate levels.\n`);
