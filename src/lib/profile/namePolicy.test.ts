import { describe, expect, it } from 'vitest';
import { DEFAULT_PROFILE_NAME, safePublicProfileName, validateProfileName } from './namePolicy';

describe('profile name policy', () => {
  it('normalizes harmless display names', () => {
    expect(validateProfileName('  Jamie   Knight  ')).toEqual({ ok: true, value: 'Jamie Knight' });
    expect(validateProfileName('José ♟')).toEqual({ ok: true, value: 'José ♟' });
  });

  it('rejects direct and commonly obfuscated blocked terms', () => {
    for (const name of ['fucker', 'F.U.C.K', 'f u c k', 'sh1t', 'n@zi', 'niiiigger']) {
      expect(validateProfileName(name).ok, name).toBe(false);
    }
  });

  it('avoids substring false positives', () => {
    expect(validateProfileName('Scunthorpe Knight').ok).toBe(true);
    expect(validateProfileName('Classic Gambit').ok).toBe(true);
  });

  it('uses a neutral fallback for invalid legacy public names', () => {
    expect(safePublicProfileName('f.u.c.k')).toBe(DEFAULT_PROFILE_NAME);
  });
});
