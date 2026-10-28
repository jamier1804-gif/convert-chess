import { describe, expect, it } from 'vitest';
import { attributionFromSearch, sanitizeAttribution } from './attribution';

describe('checkout attribution', () => {
  it('accepts only the aff and UTM campaign fields', () => {
    expect(attributionFromSearch('?aff=Creator-One&utm_source=YouTube&utm_campaign=Launch&email=person@example.com')).toEqual({
      aff: 'creator-one', utm_source: 'youtube', utm_campaign: 'launch',
    });
  });

  it('rejects values that could be used to smuggle arbitrary personal data', () => {
    expect(sanitizeAttribution({ aff: 'person@example.com', utm_source: 'youtube', extra: 'secret' })).toEqual({ utm_source: 'youtube' });
  });
});
