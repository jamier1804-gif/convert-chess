// Phase 0 (diagnosis "weakness profile" revamp) — reads the labeling files
// scripts/sample-for-labeling.ts generated, once a human has filled in the
// "Your label" line for each moment, and computes precision per
// weakness_type. Writes chess-coach/eval/taxonomy_review/REPORT.md — the
// deliverable Phase 1 reads before finalizing the real weaknessTaxonomy.ts
// mapping.
//
// Expects each moment's label line edited from:
//   Your label (fill in): [ ] correct   [ ] incorrect — correct type: ____   [ ] ambiguous
// to e.g.:
//   Your label (fill in): [x] correct
// or:
//   Your label (fill in): [x] incorrect — correct type: moving_defenders
// or:
//   Your label (fill in): [x] ambiguous
// Unedited (still all "[ ]") lines are treated as "not yet reviewed" and
// excluded from precision — NOT counted as correct.
//
// Usage: npx tsx scripts/score-taxonomy.ts

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { WEAKNESS_TYPES } from './weaknessTaxonomyDraft';

const DIR = 'chess-coach/eval/taxonomy_review';
const PRECISION_THRESHOLD = 0.8;

type Verdict = 'correct' | 'incorrect' | 'ambiguous' | 'unreviewed';

interface Labeled {
  momentId: string;
  verdict: Verdict;
  correctedType: string | null;
}

function parseFile(path: string): Labeled[] {
  const text = readFileSync(path, 'utf8');
  const blocks = text.split(/^### Moment /m).slice(1);
  const out: Labeled[] = [];
  for (const block of blocks) {
    const momentId = block.split(/\s/)[0];
    const labelLine = block.split('\n').find((l) => l.startsWith('Your label'));
    if (!labelLine) continue;
    const lower = labelLine.toLowerCase();
    // "[x] correct" never false-matches inside "[x] incorrect" — the token
    // right after "[x] " would be "incorrect", which doesn't start with
    // "correct", so checking incorrect/ambiguous first isn't even required.
    let verdict: Verdict = 'unreviewed';
    if (/\[x\]\s*correct\b/.test(lower)) verdict = 'correct';
    else if (/\[x\]\s*incorrect\b/.test(lower)) verdict = 'incorrect';
    else if (/\[x\]\s*ambiguous\b/.test(lower)) verdict = 'ambiguous';
    let correctedType: string | null = null;
    const m = labelLine.match(/correct type:\s*([a-z_]+)/i);
    if (m && verdict === 'incorrect') correctedType = m[1];
    out.push({ momentId, verdict, correctedType });
  }
  return out;
}

function main() {
  const files = readdirSync(DIR).filter((f) => f.endsWith('.md') && f !== 'sampling-summary.md' && f !== 'REPORT.md');
  const lines: string[] = ['# Phase 0 taxonomy precision report', '', `Precision threshold: ${PRECISION_THRESHOLD * 100}%`, ''];
  let anyUnreviewed = false;

  for (const file of files) {
    const type = file.replace(/\.md$/, '');
    if (!(WEAKNESS_TYPES as readonly string[]).includes(type)) continue;
    const labeled = parseFile(`${DIR}/${file}`);
    const reviewed = labeled.filter((l) => l.verdict !== 'unreviewed');
    const unreviewed = labeled.length - reviewed.length;
    if (unreviewed > 0) anyUnreviewed = true;
    const correct = reviewed.filter((l) => l.verdict === 'correct').length;
    const incorrect = reviewed.filter((l) => l.verdict === 'incorrect');
    const ambiguous = reviewed.filter((l) => l.verdict === 'ambiguous').length;
    const precision = reviewed.length > 0 ? correct / reviewed.length : null;
    const decision =
      precision === null
        ? 'NOT YET REVIEWED'
        : precision >= PRECISION_THRESHOLD
          ? 'SHIP in v1'
          : 'REWORK or DEFER — below threshold';

    lines.push(
      `## ${type}`,
      `Reviewed: ${reviewed.length}/${labeled.length}${unreviewed > 0 ? ` (${unreviewed} still unreviewed)` : ''}`,
      `Correct: ${correct}   Incorrect: ${incorrect.length}   Ambiguous: ${ambiguous}`,
      `Precision: ${precision === null ? 'n/a' : (precision * 100).toFixed(0) + '%'}`,
      `Decision: **${decision}**`,
      ''
    );
    if (incorrect.length > 0) {
      lines.push('Misclassified into (reviewer-corrected types):');
      const corrections = new Map<string, number>();
      for (const l of incorrect) {
        const key = l.correctedType ?? '(not specified)';
        corrections.set(key, (corrections.get(key) ?? 0) + 1);
      }
      for (const [k, n] of corrections) lines.push(`- ${k}: ${n}`);
      lines.push('');
    }
  }

  if (anyUnreviewed) {
    lines.splice(3, 0, '**Some moments are still unreviewed — this report is partial. Re-run after labeling is complete.**', '');
  }

  writeFileSync(`${DIR}/REPORT.md`, lines.join('\n'));
  console.log(`Wrote ${DIR}/REPORT.md`);
}

main();
