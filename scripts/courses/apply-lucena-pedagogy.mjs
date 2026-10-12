#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { applyLucenaPedagogy } from './lib/lucenaPedagogy.mjs';

const path = 'content/courses/lucena-position.json';
const course = JSON.parse(readFileSync(path, 'utf8'));
applyLucenaPedagogy(course);
writeFileSync(path, JSON.stringify(course, null, 2) + '\n');
process.stdout.write(`Applied phase-aware pedagogy to ${course.lines.length} Lucena levels.\n`);
