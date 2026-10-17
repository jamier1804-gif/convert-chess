import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// H2 ("Leaderboard scores can be forged"): every write to arcade_scores,
// practice_attempts and daily_puzzle_stats must go through a server route
// using the service role, never a direct Data API call the browser could
// make with its own JWT. This scans every other file under src/ for a
// `.from('<table>')` reference, so a future change that starts writing one
// of these tables from browser-reachable code (a +page.svelte, a shared
// $lib helper, etc.) fails this test instead of silently reopening H2.

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../');
const srcDir = resolve(repoRoot, 'src');
const migrationPath = resolve(repoRoot, 'supabase/migrations/20261017170000_lock_score_writes.sql');

const FORBIDDEN_TABLES = ['arcade_scores', 'practice_attempts', 'daily_puzzle_stats'];
const FORBIDDEN_TABLE_REF_RE = new RegExp(`\\.from\\(\\s*['"\`](${FORBIDDEN_TABLES.join('|')})['"\`]\\s*\\)`);

// Excluded: src/lib/server/** (server-only code), src/routes/**/+server.ts
// (the server routes that own these writes), and *.test.ts (tests —
// including this file and the score/attempt endpoint tests, which
// legitimately reference the table names in mocks and assertions).
function isExcluded(relPath: string): boolean {
  const parts = relPath.split(sep);
  if (parts[0] === 'lib' && parts[1] === 'server') return true;
  if (parts[0] === 'routes' && parts[parts.length - 1] === '+server.ts') return true;
  if (relPath.endsWith('.test.ts')) return true;
  return false;
}

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = resolve(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function scannedFiles(): string[] {
  return walk(srcDir).filter((full) => !isExcluded(relative(srcDir, full)));
}

describe('score table writes stay server-side', () => {
  it('finds no reference to arcade_scores, practice_attempts or daily_puzzle_stats outside server code', () => {
    const offenders = scannedFiles()
      .filter((file) => FORBIDDEN_TABLE_REF_RE.test(readFileSync(file, 'utf-8')))
      .map((file) => relative(repoRoot, file));
    expect(offenders, `Found direct references to score tables outside server code: ${offenders.join(', ')}`).toEqual([]);
  });

  it('sanity: the scan itself actually walks a meaningful number of files', () => {
    expect(scannedFiles().length).toBeGreaterThan(50);
  });

  it('the lock_score_writes migration revokes anon/authenticated and drops the three insert/all policies', () => {
    const sql = readFileSync(migrationPath, 'utf-8');
    expect(sql).toMatch(/REVOKE ALL ON TABLE[^;]*FROM anon, authenticated/);
    for (const table of FORBIDDEN_TABLES) expect(sql).toContain(`public.${table}`);
    expect(sql).toContain('DROP POLICY IF EXISTS "Users can insert own arcade scores" ON public.arcade_scores');
    expect(sql).toContain('DROP POLICY IF EXISTS "Users can create their own practice attempts" ON public.practice_attempts');
    expect(sql).toContain('DROP POLICY IF EXISTS "API can upsert daily puzzle stats" ON public.daily_puzzle_stats');
  });
});
