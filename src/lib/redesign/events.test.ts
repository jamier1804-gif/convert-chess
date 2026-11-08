import { describe, expect, it } from 'vitest';
import { shellEventName } from './events';
import { SUBJECTS } from './subjects';
import { NAV } from './nav';
import { MODES } from './modes';

describe('shell event names', () => {
  it('joins parts and turns hyphens into underscores', () => {
    expect(shellEventName('nav_click', 'find-level')).toBe('nav_click_find_level');
  });

  it('is always something the metrics endpoint accepts, for every subject, nav item and mode', () => {
    const names = [
      ...SUBJECTS.map((s) => shellEventName('subject_viewed', s.id)),
      ...SUBJECTS.map((s) => shellEventName('practice_filter', s.id)),
      ...NAV.map((n) => shellEventName('nav_click', n.id)),
      ...MODES.map((m) => shellEventName('practice_mode', m.id)),
    ];
    expect(names.every((n) => n !== null && /^[a-z][a-z0-9_]{1,63}$/.test(n))).toBe(true);
  });

  it('drops a name that cannot be valid instead of sending garbage', () => {
    expect(shellEventName('')).toBeNull();
    expect(shellEventName('9lives')).toBeNull();
  });

  it('never exceeds the 64 characters the endpoint allows', () => {
    expect(shellEventName('x'.repeat(100))!.length).toBeLessThanOrEqual(64);
  });
});
