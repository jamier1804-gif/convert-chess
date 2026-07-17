import { Chess } from 'chess.js';

export interface ShareCardOptions {
  fen: string;
  blunder_move: string;
  swing_label: string;
  explanation: string;
  tactical_themes: { name: string; detail: string }[];
  player_color: 'white' | 'black';
}

// ── Constants ──────────────────────────────────────────────────────────────

const W = 1200;
const H = 675;
const BOARD_SIZE = 520;
const SQ = BOARD_SIZE / 8;
const BOARD_X = 56;
const BOARD_Y = (H - BOARD_SIZE) / 2;   // 77.5
const DIV_X = BOARD_X + BOARD_SIZE + 40; // 616
const RX = DIV_X + 36;                  // 652  right-column text start
const RW = W - RX - 44;                 // available text width

const LIGHT_SQ = '#d4c9a8';
const DARK_SQ  = '#5a7a4a';
const BG       = '#0f0e0d';
const RED      = '#e05252';
const GREEN    = '#44cc44';
const FONT     = '"Helvetica Neue", Arial, sans-serif';

const PIECE_KEYS: Record<string, string> = {
  K: 'wK', Q: 'wQ', R: 'wR', B: 'wB', N: 'wN', P: 'wP',
  k: 'bK', q: 'bQ', r: 'bR', b: 'bB', n: 'bN', p: 'bP',
};

// ── Image cache ────────────────────────────────────────────────────────────

let pieceImageCache: Record<string, HTMLImageElement> | null = null;

async function getPieceImages(): Promise<Record<string, HTMLImageElement>> {
  if (pieceImageCache) return pieceImageCache;
  const keys = ['wK','wQ','wR','wB','wN','wP','bK','bQ','bR','bB','bN','bP'];
  const images: Record<string, HTMLImageElement> = {};
  await Promise.all(keys.map(k => new Promise<void>(resolve => {
    const img = new Image();
    img.onload  = () => resolve();
    img.onerror = () => resolve();
    img.src = `/pieces/cburnett/${k}.svg`;
    images[k] = img;
  })));
  pieceImageCache = images;
  return images;
}

// ── FEN parser ─────────────────────────────────────────────────────────────

function parseFen(fen: string): (string | null)[][] {
  const board: (string | null)[][] = [];
  for (const row of fen.split(' ')[0].split('/')) {
    const rank: (string | null)[] = [];
    for (const ch of row) {
      if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) rank.push(null);
      else rank.push(ch);
    }
    board.push(rank);
  }
  return board; // [0]=rank8, [7]=rank1, col[0]=fileA
}

// ── Geometry helpers ───────────────────────────────────────────────────────

function squareCenter(sq: string, flip: boolean) {
  const file = sq.charCodeAt(0) - 97;
  const rank = +sq[1] - 1;
  const col  = flip ? 7 - file : file;
  const row  = flip ? rank     : 7 - rank;
  return {
    x: BOARD_X + col * SQ + SQ / 2,
    y: BOARD_Y + row * SQ + SQ / 2,
  };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y,     x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x,     y + h, r);
  ctx.arcTo(x,     y + h, x,     y,     r);
  ctx.arcTo(x,     y,     x + w, y,     r);
  ctx.closePath();
}

// ── Arrow drawing ──────────────────────────────────────────────────────────

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number, y1: number,
  x2: number, y2: number,
  color: string,
  width: number,
) {
  const angle   = Math.atan2(y2 - y1, x2 - x1);
  const headLen = width * 3;
  const sx = x1 + Math.cos(angle) * width * 1.2;
  const sy = y1 + Math.sin(angle) * width * 1.2;
  const ex = x2 - Math.cos(angle) * headLen * 0.55;
  const ey = y2 - Math.sin(angle) * headLen * 0.55;

  ctx.save();
  ctx.globalAlpha  = 0.88;
  ctx.strokeStyle  = color;
  ctx.fillStyle    = color;
  ctx.lineWidth    = width;
  ctx.lineCap      = 'round';

  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.stroke();

  ctx.beginPath();
  const hw = headLen * 0.45;
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - Math.cos(angle) * headLen + Math.sin(angle) * hw,
    y2 - Math.sin(angle) * headLen - Math.cos(angle) * hw,
  );
  ctx.lineTo(
    x2 - Math.cos(angle) * headLen - Math.sin(angle) * hw,
    y2 - Math.sin(angle) * headLen + Math.cos(angle) * hw,
  );
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ── Text helpers ───────────────────────────────────────────────────────────

function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/#/g, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text:       string,
  x:          number,
  y:          number,
  maxWidth:   number,
  lineHeight: number,
  maxLines:   number,
): number {
  const words = text.split(' ');
  let line = '';
  let drawn = 0;

  for (const word of words) {
    if (drawn >= maxLines) break;
    const test = line + word + ' ';
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      if (drawn === maxLines - 1) {
        let t = line.trimEnd();
        while (ctx.measureText(t + '…').width > maxWidth && t.length) t = t.slice(0, -1);
        ctx.fillText(t + '…', x, y + drawn * lineHeight);
      } else {
        ctx.fillText(line.trimEnd(), x, y + drawn * lineHeight);
      }
      line = word + ' ';
      drawn++;
    } else {
      line = test;
    }
  }
  if (drawn < maxLines && line.trim()) {
    ctx.fillText(line.trimEnd(), x, y + drawn * lineHeight);
    drawn++;
  }
  return drawn;
}

// ── Main export ────────────────────────────────────────────────────────────

export async function generateShareCard(opts: ShareCardOptions): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width  = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // ── Background ──────────────────────────────────────────────────────────
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);

  // Subtle green radial glow behind board
  const glow = ctx.createRadialGradient(BOARD_X + BOARD_SIZE / 2, H / 2, 0, BOARD_X + BOARD_SIZE / 2, H / 2, 380);
  glow.addColorStop(0,   'rgba(68,204,68,0.06)');
  glow.addColorStop(1,   'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // ── Board squares ───────────────────────────────────────────────────────
  const flip = opts.player_color === 'black';

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? LIGHT_SQ : DARK_SQ;
      ctx.fillRect(BOARD_X + col * SQ, BOARD_Y + row * SQ, SQ, SQ);
    }
  }

  // ── Blunder square highlights + arrow ───────────────────────────────────
  let blunderFrom: string | null = null;
  let blunderTo:   string | null = null;
  try {
    const chess = new Chess(opts.fen);
    const mv = chess.move(opts.blunder_move);
    if (mv) { blunderFrom = mv.from; blunderTo = mv.to; }
  } catch { /* ignore parse errors */ }

  if (blunderFrom && blunderTo) {
    const fc = squareCenter(blunderFrom, flip);
    const tc = squareCenter(blunderTo,   flip);

    ctx.save();
    ctx.globalAlpha = 0.42;
    ctx.fillStyle   = RED;
    ctx.fillRect(fc.x - SQ / 2, fc.y - SQ / 2, SQ, SQ);
    ctx.fillRect(tc.x - SQ / 2, tc.y - SQ / 2, SQ, SQ);
    ctx.restore();

    drawArrow(ctx, fc.x, fc.y, tc.x, tc.y, RED, 9);
  }

  // ── Pieces ──────────────────────────────────────────────────────────────
  const pieceImages = await getPieceImages();
  const board = parseFen(opts.fen);

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const piece = board[row]?.[col];
      if (!piece) continue;
      const img = pieceImages[PIECE_KEYS[piece]];
      if (!img?.complete || img.naturalWidth === 0) continue;

      const drawRow = flip ? 7 - row : row;
      const drawCol = flip ? 7 - col : col;
      const pad = SQ * 0.07;
      ctx.drawImage(img,
        BOARD_X + drawCol * SQ + pad,
        BOARD_Y + drawRow * SQ + pad,
        SQ - pad * 2,
        SQ - pad * 2,
      );
    }
  }

  // Board border
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth   = 1.5;
  ctx.strokeRect(BOARD_X, BOARD_Y, BOARD_SIZE, BOARD_SIZE);

  // ── Vertical divider ────────────────────────────────────────────────────
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth   = 1;
  ctx.beginPath();
  ctx.moveTo(DIV_X, 44);
  ctx.lineTo(DIV_X, H - 44);
  ctx.stroke();

  // ── Right column ────────────────────────────────────────────────────────
  let ry = BOARD_Y; // baseline tracking

  // Brand
  ctx.font      = `700 12px ${FONT}`;
  ctx.fillStyle = GREEN;
  ctx.fillText('CONVERT', RX, ry + 14);
  const convertW = ctx.measureText('CONVERT').width;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('CHESS', RX + convertW, ry + 14);
  ry += 44;

  // Blunder move — large red
  ctx.font      = `900 60px ${FONT}`;
  ctx.fillStyle = RED;
  ctx.fillText(opts.blunder_move, RX, ry + 52);
  ry += 70;

  // Swing label
  ctx.font      = `500 19px ${FONT}`;
  ctx.fillStyle = '#777';
  ctx.fillText(opts.swing_label, RX, ry + 19);
  ry += 44;

  // Separator
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fillRect(RX, ry, RW, 1);
  ry += 22;

  // Explanation text
  const clean = stripMarkdown(opts.explanation);
  ctx.font      = `400 20px ${FONT}`;
  ctx.fillStyle = '#c8c8c8';
  const lines = wrapText(ctx, clean, RX, ry + 20, RW, 31, 7);
  ry += lines * 31 + 32;

  // Tactical theme pills
  if (opts.tactical_themes.length > 0) {
    ctx.font = `700 12px ${FONT}`;
    let tx = RX;
    for (const t of opts.tactical_themes.slice(0, 4)) {
      const label = t.name.charAt(0).toUpperCase() + t.name.slice(1);
      const tw    = ctx.measureText(label).width + 22;
      if (tx + tw > RX + RW) break;
      roundRect(ctx, tx, ry, tw, 22, 11);
      ctx.fillStyle = 'rgba(68,204,68,0.12)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(68,204,68,0.25)';
      ctx.lineWidth   = 1;
      ctx.stroke();
      ctx.fillStyle = '#44cc44';
      ctx.fillText(label, tx + 11, ry + 15);
      tx += tw + 8;
    }
  }

  // ── Footer ──────────────────────────────────────────────────────────────
  ctx.font      = `400 13px ${FONT}`;
  ctx.fillStyle = '#2e2e2c';
  ctx.fillText('convertchess.com', RX, H - 26);

  // Move attribution in bottom-left (under board)
  ctx.font      = `400 12px ${FONT}`;
  ctx.fillStyle = '#2a2a28';
  ctx.fillText('ConvertChess — Don\'t Draw. Convert.', BOARD_X, H - 26);

  return canvas;
}

// ── Share / copy / download helpers ───────────────────────────────────────

export async function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(b => b ? resolve(b) : reject(new Error('canvas is empty')), 'image/png');
  });
}

export async function shareOrCopyCard(
  canvas: HTMLCanvasElement,
  blunder_move: string,
  move_number:  number,
  swing_label:  string,
): Promise<'shared' | 'copied' | 'downloaded'> {
  const blob = await canvasToBlob(canvas);
  const file = new File([blob], 'my-blunder.png', { type: 'image/png' });

  // Native share (works on mobile, Chrome Android, Safari iOS)
  if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      files:  [file],
      title:  `I blundered ${blunder_move} on move ${move_number}`,
      text:   `${swing_label} — Fix your blunders at convertchess.com`,
    });
    return 'shared';
  }

  // Clipboard (desktop Chrome/Edge)
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return 'copied';
  }

  // Fallback: download
  const url = URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href     = url;
  a.download = `blunder-${blunder_move.replace(/[^a-zA-Z0-9]/g, '')}.png`;
  a.click();
  URL.revokeObjectURL(url);
  return 'downloaded';
}
