import { describe, expect, it } from 'vitest';
import { chesscomCountry, countryCode, countryName, flagUrl, lichessFlag } from './country';
import { readdirSync } from 'node:fs';

describe('country codes', () => {
  it('takes an ISO code in any case', () => {
    expect(countryCode('cz')).toBe('CZ');
    expect(countryCode(' US ')).toBe('US');
  });

  it('refuses codes that look right but are not regions, such as Chess.com\'s pseudo-countries', () => {
    expect(countryCode('XC')).toBeNull();
    expect(countryCode('QQ')).toBeNull();
  });

  it('keeps the unusual ones that are real and have a flag: Kosovo, the EU', () => {
    expect(countryCode('XK')).toBe('XK');
    expect(countryCode('EU')).toBe('EU');
  });

  it('refuses what is not a country: International, pictures, junk', () => {
    for (const bad of ['XX', 'ZZ', '_pirate', 'GB-ENG', 'USA', '', 7, null, undefined]) expect(countryCode(bad as never)).toBeNull();
  });
});

describe('what each site says', () => {
  it('reads the code off the end of Chess.com\'s country URL', () => {
    expect(chesscomCountry({ country: 'https://api.chess.com/pub/country/CZ' })).toBe('CZ');
    expect(chesscomCountry({ country: 'https://api.chess.com/pub/country/XX' })).toBeNull();
    expect(chesscomCountry({})).toBeNull();
    expect(chesscomCountry(null)).toBeNull();
  });

  it('reads Lichess\' optional profile flag', () => {
    expect(lichessFlag({ profile: { flag: 'NO' } })).toBe('NO');
    expect(lichessFlag({ profile: {} })).toBeNull();
    expect(lichessFlag({ id: 'x' })).toBeNull();
    expect(lichessFlag({ profile: { flag: '_lichess' } })).toBeNull();
  });
});

describe('showing a country', () => {
  it('names it in English and falls back to the code', () => {
    expect(countryName('CZ')).toMatch(/Czech/);
    expect(countryName('NO')).toBe('Norway');
  });

  it('points at the hosted flag file, in lower case', () => {
    expect(flagUrl('CZ')).toBe('/flags/cz.svg');
  });

  it('has a hosted flag for the countries on the map', async () => {
    const files = new Set(readdirSync('static/flags'));
    const map = (await import('./worldMap.json')).default as { paths: Record<string, string> };
    const missing = Object.keys(map.paths).filter((c) => !files.has(`${c.toLowerCase()}.svg`));
    expect(missing).toEqual([]);
  });
});
