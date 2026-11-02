import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let api: any;

vi.mock('chessground', () => ({
  Chessground: (_el: HTMLElement, config: any) => {
    const state: any = {
      orientation: config.orientation,
      pieces: new Map(),
      premovable: { current: undefined },
      movable: { dests: config.movable.dests },
      draggable: { current: undefined },
      dom: { redraw: vi.fn(), redrawAll: vi.fn(), bounds: { clear: vi.fn() } },
    };
    api = {
      state,
      set: vi.fn((next: any) => {
        if (next.orientation) state.orientation = next.orientation;
        if (next.movable?.dests !== undefined) state.movable.dests = next.movable.dests;
      }),
      setPieces: vi.fn(),
      redrawAll: vi.fn(),
      cancelPremove: vi.fn(() => { state.premovable.current = undefined; }),
    };
    return api;
  },
}));

import { createTrainerEngine } from './engine';

const board = {
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
} as unknown as HTMLElement;

describe('trainer engine premoves', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    api = undefined;
  });

  afterEach(() => vi.useRealTimers());

  it('plays a queued move through the normal handler after the opponent replies', () => {
    const onMove = vi.fn();
    const engine = createTrainerEngine();
    engine.mount(board, onMove);
    engine.loadFen('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1');
    engine.syncBoard();

    engine.holdMove('g1', 'f3');
    expect(engine.getQueuedPremove()).toEqual({ orig: 'g1', dest: 'f3' });

    expect(engine.applyMoveToGame('e7', 'e5')).toBe(true);
    engine.syncBoard(['e7' as any, 'e5' as any]);
    vi.runAllTimers();

    expect(onMove).toHaveBeenCalledOnce();
    expect(onMove).toHaveBeenCalledWith('g1', 'f3');
    expect(engine.getQueuedPremove()).toBeNull();
  });

  it('drops a premove made illegal by the opponent reply and restores the real board', () => {
    const onMove = vi.fn();
    const engine = createTrainerEngine();
    engine.mount(board, onMove);
    engine.loadFen('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1');
    engine.syncBoard();

    engine.holdMove('e4', 'd5');
    expect(engine.applyMoveToGame('d7', 'd6')).toBe(true);
    engine.syncBoard(['d7' as any, 'd6' as any]);
    vi.runAllTimers();

    expect(onMove).not.toHaveBeenCalled();
    expect(engine.getQueuedPremove()).toBeNull();
    expect(api.set).toHaveBeenLastCalledWith(expect.objectContaining({
      fen: engine.getFen(),
    }));
  });

  it('keeps only the latest move when a fast player changes their premove', () => {
    const engine = createTrainerEngine();
    engine.mount(board);
    engine.loadFen('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1');
    engine.syncBoard();

    engine.holdMove('g1', 'f3');
    engine.holdMove('f1', 'c4');

    expect(engine.getQueuedPremove()).toEqual({ orig: 'f1', dest: 'c4' });
  });

  it('does not carry a premove into a newly loaded position', () => {
    const engine = createTrainerEngine();
    engine.mount(board);
    engine.loadFen('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1');
    engine.holdMove('g1', 'f3');

    engine.loadFen('8/8/8/8/8/8/4K3/7k w - - 0 1');

    expect(engine.getQueuedPremove()).toBeNull();
  });
});
