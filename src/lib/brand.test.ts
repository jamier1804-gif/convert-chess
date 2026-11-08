import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { BRAND, DESCRIPTION_MAX, TITLE_MAX } from './brand';
import { SUBJECTS } from './redesign/subjects';

describe('brand', () => {
  it('fits what search engines show of a title and a description', () => {
    expect(BRAND.homeTitle.length).toBeLessThanOrEqual(TITLE_MAX);
    expect(BRAND.description.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
  });

  it('opens its description with the tagline, so the promise is the first thing read', () => {
    expect(BRAND.description.toLowerCase().startsWith(BRAND.tagline.replace(/\.$/, '').toLowerCase())).toBe(true);
    expect(BRAND.homeTitle.toLowerCase()).toContain(BRAND.tagline.replace(/\.$/, '').toLowerCase());
  });

  // The promise is broad; the product is not yet. The description must say which
  // subjects are live, and that has to match what the registry says is live.
  it('names the live subjects in the description, and no subject that is not live as if it were', () => {
    const live = SUBJECTS.filter((s) => s.live).map((s) => s.name.toLowerCase());
    const description = BRAND.description.toLowerCase();
    const afterLive = description.slice(description.indexOf('live now'));
    for (const name of live) expect(description.slice(0, description.indexOf('live now') + 8), name).toContain(name);
    for (const s of SUBJECTS.filter((x) => !x.live)) expect(afterLive.includes(s.name.toLowerCase()), `${s.name} is not live, so it belongs after "live now"`).toBe(true);
  });
});

/** Old positioning that must not creep back in: the product is no longer endgames-only. */
const RETIRED = ['for people who hate studying endgames', 'endgame trainer for', 'Endgames for People Who Hate'];

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (/\.(svelte|ts|json|html|md)$/.test(name) && !name.endsWith('.test.ts')) out.push(path);
  }
  return out;
}

describe('retired positioning', () => {
  it('appears nowhere in the app', () => {
    const hits: string[] = [];
    for (const file of walk('src')) {
      const text = readFileSync(file, 'utf8');
      for (const phrase of RETIRED) if (text.includes(phrase)) hits.push(`${file}: ${phrase}`);
    }
    expect(hits).toEqual([]);
  });
});
