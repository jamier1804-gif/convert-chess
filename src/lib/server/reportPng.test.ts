import { describe, expect, it } from 'vitest';
import { inflateSync } from 'node:zlib';
import { reportCardPng } from './reportPng';

const report = {
  username: 'DrNykterstein',
  platform: 'lichess' as const,
  missedWins: 2,
  winningEndgames: 14,
  gamesScanned: 100,
};

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function pngChunks(png: Buffer) {
  const chunks: Array<{ type: string; data: Buffer }> = [];
  let pos = 8;
  while (pos < png.length) {
    const length = png.readUInt32BE(pos);
    const type = png.toString('ascii', pos + 4, pos + 8);
    const data = png.subarray(pos + 8, pos + 8 + length);
    chunks.push({ type, data });
    pos += 12 + length;
    if (type === 'IEND') break;
  }
  return chunks;
}

describe('per-report social PNG', () => {
  it('returns an actual valid 1200x630 RGBA PNG with deflated pixels', () => {
    const png = reportCardPng(report);
    expect(png.subarray(0, 8)).toEqual(PNG_SIGNATURE);
    const chunks = pngChunks(png);
    expect(chunks.map((c) => c.type)).toEqual(['IHDR', 'IDAT', 'IEND']);
    const ihdr = chunks[0].data;
    expect(ihdr.readUInt32BE(0)).toBe(1200);
    expect(ihdr.readUInt32BE(4)).toBe(630);
    expect(ihdr[8]).toBe(8);
    expect(ihdr[9]).toBe(6); // true-colour RGBA
    const raw = inflateSync(chunks[1].data);
    expect(raw.byteLength).toBe(630 * (1200 * 4 + 1));
    expect(raw[0]).toBe(0); // PNG filter none, scanline 0
    expect(png.length).toBeGreaterThan(5_000);
  });

  it('renders unique pixels for different verified figures and usernames', () => {
    const first = reportCardPng(report);
    const other = reportCardPng({ ...report, username: 'Hikaru', platform: 'chesscom', missedWins: 1, winningEndgames: 4 });
    expect(first.equals(other)).toBe(false);
  });

  it('handles odd public usernames without depending on installed fonts', () => {
    const png = reportCardPng({ ...report, username: 'a_b---z0123456789', missedWins: 0 });
    expect(png.subarray(0, 8)).toEqual(PNG_SIGNATURE);
  });
});
