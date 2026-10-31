import { describe, it, expect, vi, beforeEach } from 'vitest';

const clear = vi.fn();
vi.mock('chessground', () => ({
  Chessground: () => ({ state: { dom: { bounds: { clear } }, pieces: new Map() }, set: vi.fn(), redrawAll: vi.fn() }),
}));

import { createTrainerEngine } from './engine';

type Listener = { type: string; fn: () => void; capture: boolean };

function fakeBoardEl() {
  const listeners: Listener[] = [];
  const el = {
    addEventListener: (type: string, fn: () => void, opts?: AddEventListenerOptions | boolean) =>
      listeners.push({ type, fn, capture: typeof opts === 'object' ? !!opts.capture : !!opts }),
    removeEventListener: (type: string, fn: () => void) => {
      const i = listeners.findIndex((l) => l.type === type && l.fn === fn);
      if (i >= 0) listeners.splice(i, 1);
    },
  };
  const pointerdown = () => listeners.filter((l) => l.type === 'pointerdown').forEach((l) => l.fn());
  return { el: el as unknown as HTMLElement, listeners, pointerdown };
}

describe('trainer engine board bounds', () => {
  beforeEach(() => clear.mockClear());

  it('clears Chessground\'s cached bounds on a capture-phase pointerdown, so taps after a layout shift land', () => {
    const engine = createTrainerEngine();
    const board = fakeBoardEl();
    engine.mount(board.el);
    const pd = board.listeners.filter((l) => l.type === 'pointerdown');
    expect(pd).toHaveLength(1);
    expect(pd[0].capture).toBe(true);
    board.pointerdown();
    expect(clear).toHaveBeenCalledTimes(1);
  });

  it('does not stack listeners when remounted, and removes them on destroy', () => {
    const engine = createTrainerEngine();
    const board = fakeBoardEl();
    engine.mount(board.el);
    engine.mount(board.el);
    expect(board.listeners.filter((l) => l.type === 'pointerdown')).toHaveLength(1);
    engine.destroy();
    expect(board.listeners).toHaveLength(0);
  });
});
