import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { USER_TABLES } from '$lib/server/accountDeletionTables';

// Account deletion previously missed llm_usage entirely (caught by a
// 2026-09-17 audit — 1,185 real rows for one user left behind despite the
// code claiming to "clear every user-data table"). Rather than just
// hardcoding today's known-good list (which would silently go stale the
// next time a new user-linked table is added), this scans every
// supabase/*.sql migration for a CREATE TABLE with a user_id column and
// asserts USER_TABLES covers all of them — so adding a new user-data table
// without wiring it into deletion fails this test, not a future audit.

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../');
const supabaseDir = resolve(repoRoot, 'supabase');

// profiles is deleted separately (last, after USER_TABLES) — not itself in
// the list, and deliberately excluded from this scan's expectations.
const HANDLED_SEPARATELY = new Set(['profiles']);

function tablesWithUserId(): string[] {
  const found: string[] = [];
  for (const file of readdirSync(supabaseDir)) {
    if (!file.endsWith('.sql')) continue;
    const text = readFileSync(resolve(supabaseDir, file), 'utf-8');
    const createMatch = /CREATE TABLE IF NOT EXISTS (\w+)\s*\(([\s\S]*?)\n\);/g;
    let m: RegExpExecArray | null;
    while ((m = createMatch.exec(text))) {
      const [, tableName, body] = m;
      if (/\buser_id\b/.test(body)) found.push(tableName);
    }
  }
  return [...new Set(found)];
}

describe('account deletion covers every user-linked table', () => {
  it('USER_TABLES + profiles includes every table with a user_id column', () => {
    const required = tablesWithUserId().filter((t) => !HANDLED_SEPARATELY.has(t));
    const covered = new Set(USER_TABLES);
    const missing = required.filter((t) => !covered.has(t as any));
    expect(missing, `Tables with user_id not covered by account deletion: ${missing.join(', ')}`).toEqual([]);
  });

  it('sanity: the scan itself actually finds tables (catches a broken regex silently passing)', () => {
    expect(tablesWithUserId().length).toBeGreaterThan(3);
  });
});
