import { SITE_URL } from '$lib/siteUrl';
import { ratingLabel } from './rating';

export interface ShareResult {
  rating: number;
  solved: number;
  total: number;
  /** Share of players this beats, when enough have taken the test. */
  percentile?: number | null;
}

export function shareResultText(result: ShareResult): string {
  const better = result.percentile ? ` That beats ${result.percentile}% of players.` : '';
  return `My estimated endgame Elo is ${ratingLabel(result.rating)}.${better} Can you beat it?`;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startSize: number, weight = 900): void {
  let size = startSize;
  do {
    ctx.font = `${weight} ${size}px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    size -= 2;
  } while (size > 36 && ctx.measureText(text).width > maxWidth);
}

/** Build a story-sized card without a DOM screenshot dependency. */
export async function resultCardBlob(result: ShareResult): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas_unavailable');

  const gradient = ctx.createLinearGradient(0, 0, 1080, 1920);
  gradient.addColorStop(0, '#24231d');
  gradient.addColorStop(0.58, '#121713');
  gradient.addColorStop(1, '#07150a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1080, 1920);

  ctx.globalAlpha = 0.13;
  ctx.fillStyle = '#62db84';
  ctx.beginPath();
  ctx.arc(980, 160, 430, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(30, 1720, 520, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#62db84';
  ctx.font = '900 44px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('CONVERTCHESS', 540, 180);

  ctx.fillStyle = '#b7b2a9';
  ctx.font = '900 38px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('MY ESTIMATED ENDGAME ELO', 540, 410);

  const label = ratingLabel(result.rating, (n) => n.toLocaleString('en-GB'));
  fitText(ctx, label, 880, 260, 950);
  ctx.fillStyle = '#f5f3ee';
  ctx.fillText(label, 540, 690);

  ctx.fillStyle = '#20241f';
  roundedRect(ctx, 110, 820, 860, 270, 44);
  ctx.fillStyle = '#d1cdc5';
  ctx.font = '800 44px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText(`${result.solved} OF ${result.total} POSITIONS SOLVED`, 540, 930);
  ctx.fillStyle = '#8f8b84';
  ctx.font = '700 34px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('10-position tablebase test', 540, 1040);

  ctx.fillStyle = '#f5f3ee';
  ctx.font = '950 72px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('Can you beat mine?', 540, 1430);
  ctx.fillStyle = '#b7b2a9';
  ctx.font = '700 34px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('Free endgame rating test', 540, 1510);

  ctx.fillStyle = '#62db84';
  roundedRect(ctx, 210, 1605, 660, 120, 60);
  ctx.fillStyle = '#07150a';
  ctx.font = '950 40px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('convertchess.com/rating-test', 540, 1680);

  ctx.fillStyle = '#77736c';
  ctx.font = '600 25px Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('ConvertChess Elo is a curriculum estimate, not an official chess rating.', 540, 1815);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('image_unavailable')), 'image/png');
  });
}

/** The link a shared result carries: the homepage, with the rating to beat. */
export function resultShareUrl(beat?: number | null): string {
  const challenge = beat ? `beat=${Math.round(beat)}&` : '';
  return `${SITE_URL}/?${challenge}utm_source=result_card&utm_medium=share`;
}
