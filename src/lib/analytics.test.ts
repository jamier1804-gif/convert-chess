import { describe, expect, it, vi } from 'vitest';

vi.mock('./supabase', () => ({ supabase: { auth: { getSession: async () => ({ data: { session: null } }) } } }));
vi.mock('$env/dynamic/public', () => ({ env: {} }));

const { utmFromSearch } = await import('./analytics');

describe('utmFromSearch', () => {
  it('reads the five utm tags and nothing else', () => {
    expect(utmFromSearch('?utm_source=reddit&utm_medium=paid&utm_campaign=oct&code=SECRET&utm_content=a'))
      .toEqual({ source: 'reddit', medium: 'paid', campaign: 'oct', content: 'a' });
    expect(utmFromSearch('')).toEqual({});
  });
});
