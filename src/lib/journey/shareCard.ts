// A shareable image of a rating test result: "My endgame Elo ≈1340", drawn
// on a canvas in the browser (no server, no external images), 1200×630 so
// it previews well on Reddit, Discord and X.

import { ratingLabel } from './rating';

export interface ShareCardInput {
  rating: number;
  solved: number;
  total: number;
  /** e.g. "1400 Elo · Winning and Drawing Technique" */
  tierLine: string | null;
  /** e.g. "convertchess.com/rating-test" */
  url: string;
}

const W = 1200;
const H = 630;

export async function drawShareCard(input: ShareCardInput): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  try { await document.fonts?.ready; } catch { /* fonts optional */ }
  const font = (weight: number, size: number) => `${weight} ${size}px Inter, -apple-system, "Segoe UI", sans-serif`;

  // Background: near-black with a soft green glow, like the site.
  ctx.fillStyle = '#0b0b09';
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(180, 120, 20, 180, 120, 760);
  glow.addColorStop(0, 'rgba(68, 204, 68, 0.22)');
  glow.addColorStop(1, 'rgba(68, 204, 68, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // A faint chessboard in the corner.
  const sq = 46;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if ((r + c) % 2) continue;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.fillRect(W - 8 * sq - 40 + c * sq, H - 8 * sq - 40 + r * sq, sq, sq);
  }

  // Wordmark.
  ctx.textBaseline = 'alphabetic';
  ctx.font = font(900, 40);
  ctx.fillStyle = '#44cc44';
  ctx.fillText('Convert', 80, 110);
  const convertW = ctx.measureText('Convert').width;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Chess', 80 + convertW, 110);

  ctx.font = font(850, 30);
  ctx.fillStyle = '#8fc95f';
  ctx.fillText('MY ENDGAME ELO', 80, 220);

  ctx.font = font(950, 190);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`≈${ratingLabel(input.rating)}`, 70, 400);

  ctx.font = font(700, 34);
  ctx.fillStyle = '#c8c5bd';
  ctx.fillText(`${input.solved} of ${input.total} solved on the Endgame Rating Test`, 80, 470);
  if (input.tierLine) {
    ctx.fillStyle = '#9a978f';
    ctx.font = font(650, 30);
    ctx.fillText(input.tierLine, 80, 515);
  }

  ctx.font = font(800, 30);
  ctx.fillStyle = '#44cc44';
  ctx.fillText(`What's yours? ${input.url}`, 80, 570);

  // The image travels without the site around it, so it carries the caveat.
  ctx.font = font(600, 20);
  ctx.fillStyle = '#6f6c66';
  ctx.fillText('A ConvertChess endgame rating, not a FIDE, Lichess or Chess.com rating.', 80, 608);

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('canvas'))), 'image/png'));
}

/**
 * Share the card: the native share sheet with the image where the browser
 * supports it (phones), otherwise download the PNG and copy the caption.
 * Returns what happened so the page can say so.
 */
export async function shareResult(input: ShareCardInput): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const blob = await drawShareCard(input);
  const text = `My endgame Elo is about ${ratingLabel(input.rating)}. What's yours? https://${input.url}`;
  const file = new File([blob], `endgame-elo-${input.rating}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return 'shared';
    } catch (cause) {
      if ((cause as DOMException)?.name === 'AbortError') return 'cancelled';
    }
  }
  const href = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href, download: file.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
  try { await navigator.clipboard?.writeText(text); } catch { /* clipboard optional */ }
  return 'downloaded';
}
