/**
 * Reconnect loop for practice requests. A play-out never guesses a move, so
 * when the tablebase (or our server) is unreachable it pauses and retries
 * with exponential backoff until it gets an answer or is aborted.
 */

export const BACKOFF_BASE_MS = 1000;
export const BACKOFF_MAX_MS = 15_000;

/** 1s, 2s, 4s, 8s, then 15s, each with up to 20% jitter. */
export function backoffDelay(attempt: number, random: () => number = Math.random): number {
  const base = Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** Math.max(0, attempt));
  return Math.round(base * (1 + 0.2 * random()));
}

/** Statuses worth retrying: rate limits and server/upstream unavailability. */
export function isRetryableStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

export interface ReconnectOptions {
  signal?: AbortSignal;
  /** Called before each wait; `attempt` starts at 1. */
  onRetry?: (attempt: number, delayMs: number) => void;
  /** Called once a request succeeds after at least one retry. */
  onRecovered?: () => void;
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  random?: () => number;
}

export class AbortedError extends Error {
  constructor() { super('aborted'); }
}

function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new AbortedError());
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(timer); reject(new AbortedError()); }, { once: true });
  });
}

/**
 * Run `request` until it returns a non-retryable Response. Network errors
 * and retryable statuses wait and try again; anything else is returned to
 * the caller (including 4xx, which retrying would not fix).
 */
export async function fetchWithReconnect(
  request: () => Promise<Response>,
  options: ReconnectOptions = {},
): Promise<Response> {
  const sleep = options.sleep ?? defaultSleep;
  for (let attempt = 0; ; attempt += 1) {
    if (options.signal?.aborted) throw new AbortedError();
    let response: Response | null = null;
    try {
      response = await request();
    } catch (cause) {
      if (options.signal?.aborted) throw new AbortedError();
      response = null;
    }
    if (response && !isRetryableStatus(response.status)) {
      if (attempt > 0) options.onRecovered?.();
      return response;
    }
    const delay = backoffDelay(attempt, options.random);
    options.onRetry?.(attempt + 1, delay);
    await sleep(delay, options.signal);
  }
}
