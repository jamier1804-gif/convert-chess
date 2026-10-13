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

export function getSharedStockfish(): { client: StockfishClient; ready: Promise<void> } {
  if (!client) {
    client = createStockfishClient();
    readyPromise = client.init();
  }
  return { client, ready: readyPromise! };
}
