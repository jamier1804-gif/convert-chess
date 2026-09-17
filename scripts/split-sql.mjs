/**
 * split-sql.mjs — chop a large generated *.sql file into editor-sized parts.
 *
 * The Supabase dashboard SQL editor rejects very large queries, so a
 * 2000-row dump has to be pasted in chunks. This reads a file whose body is
 * a run of `INSERT INTO <table> (...columns...) VALUES ( ... );` statements
 * (optionally preceded by DDL / TRUNCATE), and rewrites them as a handful of
 * multi-row `INSERT ... VALUES (...),(...),...;` files.
 *
 * Everything BEFORE the first `INSERT INTO` (CREATE TABLE, ALTER, TRUNCATE …)
 * is treated as the preamble and goes into part 01 only, so the parts must be
 * run in order. Re-running part 01 re-applies the preamble (incl. TRUNCATE).
 *
 * USAGE:
 *   node scripts/split-sql.mjs <file.sql> [--rows-per-insert 100] [--inserts-per-file 6]
 *
 * OUTPUT: <file>.partNN.sql next to the input (existing parts are overwritten).
 */

import { readFileSync, writeFileSync, readdirSync, unlinkSync } from 'fs';
import { basename, dirname, join } from 'path';

const args = process.argv.slice(2);
const src = args.find((a) => !a.startsWith('--'));
if (!src) {
  console.error('usage: node scripts/split-sql.mjs <file.sql> [--rows-per-insert N] [--inserts-per-file N]');
  process.exit(1);
}
const flag = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i !== -1 ? parseInt(args[i + 1], 10) : def;
};
const ROWS_PER_INSERT = flag('rows-per-insert', 100);
const INSERTS_PER_FILE = flag('inserts-per-file', 6); // → ~600 rows per file

const sql = readFileSync(src, 'utf8');

// Find the first INSERT — everything before it is preamble.
const firstInsert = sql.search(/^INSERT INTO\s/m);
if (firstInsert === -1) {
  console.error('no `INSERT INTO` statement found — nothing to split');
  process.exit(1);
}
const preamble = sql.slice(0, firstInsert).trim();
const body = sql.slice(firstInsert);

// Grab the column list from the first statement (assumed identical for all).
const colMatch = body.match(/^INSERT INTO\s+(\S+)\s*\(([\s\S]*?)\)\s*VALUES/);
if (!colMatch) {
  console.error('could not parse the INSERT column list');
  process.exit(1);
}
const table = colMatch[1];
const columns = colMatch[2].replace(/\s+/g, ' ').trim();

// Pull every `VALUES ( ... );` tuple body (handles multi-line, quoted strings).
const tuples = [];
const re = /VALUES\s*\(([\s\S]*?)\n?\);/g;
let m;
while ((m = re.exec(body)) !== null) {
  tuples.push(m[1].trim().replace(/\s*\n\s*/g, ' '));
}
if (tuples.length === 0) {
  console.error('parsed 0 value tuples');
  process.exit(1);
}

// Build multi-row INSERT statements.
const statements = [];
for (let i = 0; i < tuples.length; i += ROWS_PER_INSERT) {
  const rows = tuples.slice(i, i + ROWS_PER_INSERT).map((t) => `  (${t})`).join(',\n');
  statements.push(`INSERT INTO ${table}\n  (${columns})\nVALUES\n${rows};`);
}

// Clean out any previous parts for this file.
const dir = dirname(src);
const stem = basename(src).replace(/\.sql$/, '');
for (const f of readdirSync(dir)) {
  if (new RegExp(`^${stem}\\.part\\d+\\.sql$`).test(f)) unlinkSync(join(dir, f));
}

// Write the parts.
const fileCount = Math.ceil(statements.length / INSERTS_PER_FILE);
for (let p = 0; p < fileCount; p++) {
  const chunk = statements.slice(p * INSERTS_PER_FILE, (p + 1) * INSERTS_PER_FILE);
  const head =
    p === 0 && preamble
      ? `-- ${stem} — part ${p + 1}/${fileCount} (preamble + rows)\n\n${preamble}\n\n`
      : `-- ${stem} — part ${p + 1}/${fileCount} — RUN PARTS IN ORDER\n\n`;
  const name = `${stem}.part${String(p + 1).padStart(2, '0')}.sql`;
  writeFileSync(join(dir, name), head + chunk.join('\n\n') + '\n');
  console.log(`wrote ${name}  (${chunk.length} statements)`);
}
console.log(
  `\n${tuples.length} rows → ${statements.length} multi-row INSERTs → ${fileCount} files. Run ${stem}.part01.sql … part${String(fileCount).padStart(2, '0')}.sql in order.`,
);
