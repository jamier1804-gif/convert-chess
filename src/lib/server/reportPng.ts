import { deflateSync } from 'node:zlib';
import type { PublicScanReport } from '$lib/publicScan/types';

const WIDTH = 1200;
const HEIGHT = 630;

/** Compact, dependency-free bitmap glyphs make the card render consistently on
 * Render without relying on system fonts, browser screenshots or SVG previews.
 * Each glyph is five pixels wide by seven high. */
const GLYPHS: Record<string, string[]> = {
  A: ['.###.','#...#','#...#','#####','#...#','#...#','#...#'],
  B: ['####.','#...#','#...#','####.','#...#','#...#','####.'],
  C: ['.####','#....','#....','#....','#....','#....','.####'],
  D: ['####.','#...#','#...#','#...#','#...#','#...#','####.'],
  E: ['#####','#....','#....','####.','#....','#....','#####'],
  F: ['#####','#....','#....','####.','#....','#....','#....'],
  G: ['.####','#....','#....','#.###','#...#','#...#','.###.'],
  H: ['#...#','#...#','#...#','#####','#...#','#...#','#...#'],
  I: ['#####','..#..','..#..','..#..','..#..','..#..','#####'],
  J: ['..###','...#.','...#.','...#.','#..#.','#..#.','.##..'],
  K: ['#...#','#..#.','#.#..','##...','#.#..','#..#.','#...#'],
  L: ['#....','#....','#....','#....','#....','#....','#####'],
  M: ['#...#','##.##','#.#.#','#.#.#','#...#','#...#','#...#'],
  N: ['#...#','##..#','##..#','#.#.#','#..##','#..##','#...#'],
  O: ['.###.','#...#','#...#','#...#','#...#','#...#','.###.'],
  P: ['####.','#...#','#...#','####.','#....','#....','#....'],
  Q: ['.###.','#...#','#...#','#...#','#.#.#','#..#.','.##.#'],
  R: ['####.','#...#','#...#','####.','#.#..','#..#.','#...#'],
  S: ['.####','#....','#....','.###.','....#','....#','####.'],
  T: ['#####','..#..','..#..','..#..','..#..','..#..','..#..'],
  U: ['#...#','#...#','#...#','#...#','#...#','#...#','.###.'],
  V: ['#...#','#...#','#...#','#...#','#...#','.#.#.','..#..'],
  W: ['#...#','#...#','#...#','#.#.#','#.#.#','##.##','#...#'],
  X: ['#...#','#...#','.#.#.','..#..','.#.#.','#...#','#...#'],
  Y: ['#...#','#...#','.#.#.','..#..','..#..','..#..','..#..'],
  Z: ['#####','....#','...#.','..#..','.#...','#....','#####'],
  '0': ['.###.','#...#','#..##','#.#.#','##..#','#...#','.###.'],
  '1': ['..#..','.##..','..#..','..#..','..#..','..#..','.###.'],
  '2': ['.###.','#...#','....#','...#.','..#..','.#...','#####'],
  '3': ['####.','....#','....#','.###.','....#','....#','####.'],
  '4': ['...#.','..##.','.#.#.','#..#.','#####','...#.','...#.'],
  '5': ['#####','#....','#....','####.','....#','....#','####.'],
  '6': ['.####','#....','#....','####.','#...#','#...#','.###.'],
  '7': ['#####','....#','...#.','..#..','.#...','.#...','.#...'],
  '8': ['.###.','#...#','#...#','.###.','#...#','#...#','.###.'],
  '9': ['.###.','#...#','#...#','.####','....#','....#','####.'],
  '-': ['.....','.....','.....','#####','.....','.....','.....'],
  '_': ['.....','.....','.....','.....','.....','.....','#####'],
  '.': ['.....','.....','.....','.....','.....','.##..','.##..'],
  ':': ['.....','.##..','.##..','.....','.##..','.##..','.....'],
  '/': ['....#','....#','...#.','..#..','.#...','#....','#....'],
  '?': ['.###.','#...#','....#','...#.','..#..','.....','..#..'],
  ' ': ['.....','.....','.....','.....','.....','.....','.....'],
};

type RGB = readonly [number, number, number];
const DARK: RGB = [9, 16, 11];
const PANEL: RGB = [17, 30, 20];
const GREEN: RGB = [104, 224, 132];
const WHITE: RGB = [244, 247, 240];
const MUTED: RGB = [172, 187, 173];
const RED: RGB = [255, 143, 137];

/** 1200x630 square-corner PNG. No external images, fonts or remote requests. */
export function reportCardPng(report: Pick<PublicScanReport, 'username' | 'platform' | 'missedWins' | 'winningEndgames' | 'gamesScanned'>): Buffer {
  const pixels = Buffer.alloc(WIDTH * HEIGHT * 4);
  const rect = (x: number, y: number, w: number, h: number, color: RGB) => {
    const left = Math.max(0, Math.floor(x));
    const top = Math.max(0, Math.floor(y));
    const right = Math.min(WIDTH, Math.ceil(x + w));
    const bottom = Math.min(HEIGHT, Math.ceil(y + h));
    for (let iy = top; iy < bottom; iy++) {
      for (let ix = left; ix < right; ix++) {
        const offset = (iy * WIDTH + ix) * 4;
        pixels[offset] = color[0];
        pixels[offset + 1] = color[1];
        pixels[offset + 2] = color[2];
        pixels[offset + 3] = 255;
      }
    }
  };
  const line = (str: string, x: number, y: number, scale: number, color: RGB, maxWidth = WIDTH - x - 20) => {
    const maxChars = Math.max(0, Math.floor(maxWidth / (6 * scale)));
    const raw = str.toUpperCase();
    const truncated = raw.length > maxChars
      ? raw.slice(0, Math.max(0, maxChars - 2)) + '..'
      : raw;
    for (let i = 0; i < truncated.length; i++) {
      const glyph = GLYPHS[truncated[i]] ?? GLYPHS['?'];
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (glyph[row][col] === '#') rect(x + (i * 6 + col) * scale, y + row * scale, scale, scale, color);
        }
      }
    }
  };

  rect(0, 0, WIDTH, HEIGHT, DARK);
  rect(28, 26, WIDTH - 56, HEIGHT - 52, [35, 66, 42]);
  rect(31, 29, WIDTH - 62, HEIGHT - 58, PANEL);
  rect(31, 29, 12, HEIGHT - 58, GREEN);

  // A subtle chessboard motif signals the subject even when the link is seen
  // as a compact social preview. No board position is fabricated here.
  const cell = 34;
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      rect(870 + col * cell, 157 + row * cell, cell, cell,
        (row + col) % 2 ? [24, 45, 29] : [47, 79, 50]);
    }
  }
  rect(870, 157, 8 * cell, 3, GREEN);
  rect(870, 157 + 8 * cell - 3, 8 * cell, 3, GREEN);

  line('CONVERTCHESS', 84, 75, 5, GREEN);
  line('VERIFIED GAME REPORT', 84, 137, 4, MUTED);
  line(report.username, 84, 199, 6, WHITE, 760);
  const missed = String(report.missedWins);
  line(missed, 84, 293, missed.length > 3 ? 16 : 24, RED, 230);
  line('WINS', 310, 297, 9, WHITE, 510);
  line('NOT CONVERTED', 310, 379, 5, WHITE, 530);
  rect(84, 472, 710, 2, [57, 95, 63]);
  line(String(report.winningEndgames) + ' PROVEN WINNING ENDGAMES', 84, 504, 4, GREEN, 830);
  line(String(report.gamesScanned) + ' RECENT ' + (report.platform === 'chesscom' ? 'CHESS.COM' : 'LICHESS') + ' GAMES', 84, 545, 3, MUTED, 850);
  line('CONVERTCHESS.COM', 870, 525, 3, WHITE, 270);

  // PNG encoder: signature, IHDR, losslessly compressed scanlines, IEND.
  const raw = Buffer.alloc(HEIGHT * (1 + WIDTH * 4));
  for (let row = 0; row < HEIGHT; row++) pixels.copy(raw, row * (WIDTH * 4 + 1) + 1, row * WIDTH * 4, (row + 1) * WIDTH * 4);
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let crc = n;
    for (let k = 0; k < 8; k++) crc = (crc & 1) ? (0xedb88320 ^ (crc >>> 1)) : crc >>> 1;
    table[n] = crc >>> 0;
  }
  const chunk = (type: string, data: Buffer) => {
    const name = Buffer.from(type, 'ascii');
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length, 0);
    let crc = 0xffffffff;
    for (const byte of Buffer.concat([name, data])) crc = table[(crc ^ byte) & 255] ^ (crc >>> 8);
    const checksum = Buffer.alloc(4);
    checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 0);
    return Buffer.concat([length, name, data, checksum]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(WIDTH, 0);
  ihdr.writeUInt32BE(HEIGHT, 4);
  ihdr[8] = 8; // rgba, 8 bits/channel
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 6 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
