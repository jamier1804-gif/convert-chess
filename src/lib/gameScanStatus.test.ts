import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hasScanned, markScanned } from './gameScanStatus';

function storage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => values.set(key, String(value))),
    removeItem: vi.fn((key: string) => values.delete(key)),
  };
}

describe('game scan status', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', storage());
  });

  it('is unscanned by default', () => {
    expect(hasScanned()).toBe(false);
  });

  it('remembers a completed scan', () => {
    markScanned();
    expect(hasScanned()).toBe(true);
  });

  it('fails safe when storage is blocked', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    });
    expect(hasScanned()).toBe(false);
    expect(() => markScanned()).not.toThrow();
  });
});
