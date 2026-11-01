// A single Stockfish worker shared across every route that needs one
// (Convert It, Hold the Draw, and Mate Rush), instead of each page spawning + tearing down its
// own on mount/unmount. The WASM fetch+compile is the slow part
// (real, unavoidable cost — a few hundred ms to a couple seconds
// depending on device/cache), so the fix is to pay it once, as early as
// possible (the engine routes preload the WASM from their initial HTML),
// rather than making every single game page pay it again on every visit.
import { createStockfishClient, type StockfishClient } from './stockfishClient';

let client: StockfishClient | null = null;
let readyPromise: Promise<void> | null = null;

/**
 * The shared engine. Its searches wait for it to finish loading, so a page
 * can start straight away and only a search waits: the engine's network
 * file is ~40 MB, and the endgame modes mostly ask the tablebase instead
 * (any position of 7 pieces or fewer), so most rounds never wait at all.
 */
export function getSharedStockfish(): { client: StockfishClient; ready: Promise<void> } {
  if (!client) {
    const engine = createStockfishClient();
    const ready = engine.init();
    readyPromise = ready;
    client = {
      init: () => ready,
      getBestMove: async (fen, opts) => { await ready; return engine.getBestMove(fen, opts); },
      analyze: async (fen, opts) => { await ready; return engine.analyze(fen, opts); },
      stop: () => engine.stop(),
      destroy: () => engine.destroy(),
    };
  }
  return { client, ready: readyPromise! };
}
