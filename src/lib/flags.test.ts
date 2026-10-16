import { describe, expect, it } from 'vitest';
import { isLevelsPath, isReportPath, parseFlag } from './flags';

describe('parseFlag', () => {
  it('reads truthy and falsy spellings', () => {
    for (const value of ['1', 'true', 'TRUE', ' yes ', 'on']) expect(parseFlag(value, false)).toBe(true);
    for (const value of ['0', 'false', 'No', 'off']) expect(parseFlag(value, true)).toBe(false);
  });

  it('falls back when unset or unrecognised', () => {
    expect(parseFlag(undefined, true)).toBe(true);
    expect(parseFlag('', false)).toBe(false);
    expect(parseFlag('maybe', true)).toBe(true);
  });
});

describe('flagged paths', () => {
  it('matches the report surfaces only', () => {
    expect(isReportPath('/report/abc123')).toBe(true);
    expect(isReportPath('/report/abc123/og.svg')).toBe(true);
    expect(isReportPath('/api/public-scan')).toBe(true);
    expect(isReportPath('/reports')).toBe(false);
    expect(isReportPath('/api/report-blunder')).toBe(false);
    expect(isReportPath('/profile')).toBe(false);
  });

  it('matches the levels surfaces only', () => {
    expect(isLevelsPath('/levels')).toBe(true);
    expect(isLevelsPath('/levels/5')).toBe(true);
    expect(isLevelsPath('/api/practice/move')).toBe(true);
    expect(isLevelsPath('/courses/rook-endgames/rook-lucena-1/practise')).toBe(true);
    expect(isLevelsPath('/courses/rook-endgames/rook-lucena-1/practice')).toBe(false);
    expect(isLevelsPath('/levelsx')).toBe(false);
  });
});
