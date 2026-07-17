// Minimal standalone Stockfish UCI driver for offline tooling (case generation,
// eval harness). Deliberately NOT the production pool (src/lib/server/
// stockfishPool.ts) — that imports `$env/dynamic/private` and can't load in a
// plain tsx script. Same binary, single warm process, one analyse() at a time.

import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { existsSync } from 'node:fs';

function resolveBinary(): string {
  const cands = [
    process.env.STOCKFISH_PATH,
    './bin/stockfish', './bin/stockfish-macos-arm64',
    '/opt/homebrew/bin/stockfish', '/usr/local/bin/stockfish',
  ].filter(Boolean) as string[];
  for (const p of cands) if (existsSync(p)) return p;
  throw new Error(`Stockfish not found. Set STOCKFISH_PATH. Tried: ${cands.join(', ')}`);
}

export interface Analysis {
  cp: number | null;    // white-positive centipawns
  mate: number | null;  // ±N (white-positive) if forced mate
  pvUci: string[];      // principal variation, UCI
}

export class Engine {
  private proc: ChildProcessWithoutNullStreams;
  private buf = '';
  private waiters: Array<{ test: (line: string) => boolean; resolve: (line: string) => void }> = [];
  private lines: Record<number, { cp?: number; mate?: number; pv: string[] }> = {};

  constructor(binary = resolveBinary()) {
    this.proc = spawn(binary, [], { stdio: ['pipe', 'pipe', 'ignore'] });
    this.proc.stdout.on('data', (d: Buffer) => this.onData(d.toString()));
    this.send('uci');
    this.send('setoption name Threads value 1');
    this.send('isready');
  }

  private onData(chunk: string) {
    this.buf += chunk;
    let idx: number;
    while ((idx = this.buf.indexOf('\n')) >= 0) {
      const line = this.buf.slice(0, idx).trim();
      this.buf = this.buf.slice(idx + 1);
      if (line.startsWith('info ') && line.includes(' pv ')) this.captureInfo(line);
      for (let i = this.waiters.length - 1; i >= 0; i--) {
        if (this.waiters[i].test(line)) this.waiters.splice(i, 1)[0].resolve(line);
      }
    }
  }

  private captureInfo(line: string) {
    const mpv = /multipv (\d+)/.exec(line);
    const idx = mpv ? parseInt(mpv[1], 10) : 1;
    const cp = /score cp (-?\d+)/.exec(line);
    const mate = /score mate (-?\d+)/.exec(line);
    const pv = /\bpv (.+)$/.exec(line);
    if (!pv) return;
    this.lines[idx] = {
      cp: cp ? parseInt(cp[1], 10) : undefined,
      mate: mate ? parseInt(mate[1], 10) : undefined,
      pv: pv[1].split(/\s+/),
    };
  }

  private send(cmd: string) { this.proc.stdin.write(cmd + '\n'); }
  private waitFor(test: (l: string) => boolean): Promise<string> {
    return new Promise(res => this.waiters.push({ test, resolve: res }));
  }

  async analyse(fen: string, depth = 18): Promise<Analysis> {
    this.lines = {};
    this.send('position fen ' + fen);
    this.send(`go depth ${depth}`);
    await this.waitFor(l => l.startsWith('bestmove'));
    const best = this.lines[1];
    const turn = fen.split(' ')[1] as 'w' | 'b';
    const sign = turn === 'w' ? 1 : -1; // engine reports side-to-move POV → white-positive
    if (!best) return { cp: null, mate: null, pvUci: [] };
    return {
      cp: best.cp != null ? sign * best.cp : null,
      mate: best.mate != null ? sign * best.mate : null,
      pvUci: best.pv,
    };
  }

  quit() { try { this.send('quit'); this.proc.kill(); } catch { /* already dead */ } }
}
