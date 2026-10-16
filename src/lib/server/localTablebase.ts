import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { env } from '$env/dynamic/private';

// Our own copy of the 3-4-5 piece Syzygy tablebase, probed by a long-running
// child process: the native Fathom prober bin/tbserve when it was built
// (well under a millisecond per lookup), else scripts/tbserver.py (Python,
// much slower on a small CPU). Exams use this instead of the public Lichess
// API, so players can't be rate-limited and every check is local. Fetch the
// files and build the prober with scripts/fetch-syzygy.sh (Render does it at
// build time).

export interface LocalTablebaseResponse {
  category: string;
  dtz: number | null;
  moves: { uci: string; san: string; category: string; dtz: number | null }[];
}

const TIMEOUT_MS = 5000;
const RESTART_DELAY_MS = 2000;

const tablebasePath = () => resolve(env.SYZYGY_PATH || 'bin/syzygy');
const scriptPath = () => resolve('scripts/tbserver.py');
const nativePath = () => resolve(env.SYZYGY_PROBER || 'bin/tbserve');
const pythonPath = () => resolve(env.SYZYGY_PYLIB || 'bin/pylib');

interface Pending { resolve: (value: LocalTablebaseResponse) => void; reject: (error: Error) => void; timer: NodeJS.Timeout }

let child: ChildProcessWithoutNullStreams | null = null;
let nextId = 1;
let lastExit = 0;
let proberKind: 'native' | 'python' | null = null;

/** Which prober answered last ('native' = Fathom, 'python' = fallback). */
export function localTablebaseProber(): 'native' | 'python' | null {
  return proberKind;
}
const pending = new Map<number, Pending>();

/** True when the tablebase files and the prober script are on disk. */
export function localTablebaseAvailable(): boolean {
  return existsSync(resolve(tablebasePath(), 'KRPvKR.rtbw')) && existsSync(resolve(tablebasePath(), 'KRPvKR.rtbz'))
    && (existsSync(nativePath()) || existsSync(scriptPath()));
}

function failAll(error: Error): void {
  for (const [id, entry] of pending) {
    clearTimeout(entry.timer);
    entry.reject(error);
    pending.delete(id);
  }
}

function start(): ChildProcessWithoutNullStreams {
  const native = existsSync(nativePath());
  const proc = native
    ? spawn(nativePath(), ['--path', tablebasePath()], { stdio: ['pipe', 'pipe', 'pipe'] })
    : spawn(env.SYZYGY_PYTHON || 'python3', [scriptPath(), '--path', tablebasePath()], {
      env: { ...process.env, PYTHONPATH: [pythonPath(), process.env.PYTHONPATH].filter(Boolean).join(':') },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  proberKind = native ? 'native' : 'python';
  createInterface({ input: proc.stdout }).on('line', (line) => {
    let message: any;
    try { message = JSON.parse(line); } catch { return; }
    const entry = pending.get(message?.id);
    if (!entry) return;
    pending.delete(message.id);
    clearTimeout(entry.timer);
    if (message.error) entry.reject(new Error(`local tablebase: ${message.error}`));
    else entry.resolve({ category: message.category, dtz: message.dtz ?? null, moves: message.moves ?? [] });
  });
  proc.stderr.on('data', (chunk) => console.error('[tablebase] prober:', String(chunk).trim()));
  proc.on('exit', (code) => {
    console.error(`[tablebase] prober exited (${code}); restarting on next lookup`);
    if (child === proc) child = null;
    lastExit = Date.now();
    failAll(new Error('local tablebase prober exited'));
  });
  proc.on('error', (error) => {
    console.error('[tablebase] prober failed to start:', error.message);
    if (child === proc) child = null;
    lastExit = Date.now();
    failAll(error);
  });
  return proc;
}

/** Probe one position. Rejects on timeout, a crashed prober or a bad position. */
export function probeLocalTablebase(fen: string): Promise<LocalTablebaseResponse> {
  if (!child) {
    if (Date.now() - lastExit < RESTART_DELAY_MS) return Promise.reject(new Error('local tablebase restarting'));
    child = start();
  }
  const proc = child;
  const id = nextId++;
  return new Promise((resolvePromise, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('local tablebase timed out'));
    }, TIMEOUT_MS);
    pending.set(id, { resolve: resolvePromise, reject, timer });
    proc.stdin.write(`${JSON.stringify({ id, fen })}\n`);
  });
}
