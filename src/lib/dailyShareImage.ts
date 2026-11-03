// The Daily Endgame result as a picture to share: the same neon squares as
// the result screen, drawn on a canvas. Pasted text can only carry colour with
// emoji, which draw as each phone's own default set, so the colourful version
// is an image (and the pasted text stays plain, see shareText).

import { dailyVerdict, squaresOf, type DailyOutcome, type SquareKind } from '$lib/dailyEndgame';

const SIZE = 1080;
const COLORS: Record<SquareKind, string> = { perfect: '#62db84', extra: '#f8c24a', miss: '#ff4d5e' };
const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';

export interface ShareImageInput {
  number: number;
  outcome: DailyOutcome;
  /** Share of players beaten, once enough have played. */
  beat: number | null;
  streak: number | null;
}

function roundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The picture as a PNG, or null where canvas or fonts aren't available. */
export async function dailyShareImage({ number, outcome, beat, streak }: ShareImageInput): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;
  try {
    await Promise.all([document.fonts.load(`900 60px ${FONT}`), document.fonts.load(`700 34px ${FONT}`)]).catch(() => {});
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#0b0b09';
    ctx.fillRect(0, 0, SIZE, SIZE);
    const glow = ctx.createRadialGradient(SIZE / 2, SIZE * 0.42, 40, SIZE / 2, SIZE * 0.42, SIZE * 0.62);
    glow.addColorStop(0, outcome.won ? 'rgba(98,219,132,0.20)' : 'rgba(255,77,94,0.16)');
    glow.addColorStop(1, 'rgba(11,11,9,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Header: the wordmark and today's number.
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.font = `900 46px ${FONT}`;
    ctx.fillStyle = '#44cc44';
    ctx.fillText('Convert', 72, 120);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('Chess', 72 + ctx.measureText('Convert').width, 120);
    ctx.textAlign = 'right';
    ctx.font = `800 34px ${FONT}`;
    ctx.fillStyle = '#9d9a92';
    ctx.fillText(`Daily Endgame #${number}`, SIZE - 72, 118);

    // The result.
    const headline = !outcome.won ? dailyVerdict(outcome) : outcome.moves <= outcome.best ? 'Perfect conversion' : `Converted in ${outcome.moves} moves`;
    const sub = !outcome.won ? 'One attempt. The king found the final loophole.' : outcome.moves <= outcome.best ? `${dailyVerdict(outcome)}. ${outcome.moves} moves is the fastest win` : `Scenic route. The fastest win takes ${outcome.best}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 84px ${FONT}`;
    ctx.fillText(headline, SIZE / 2, 330, SIZE - 120);
    ctx.fillStyle = '#b7b2a9';
    ctx.font = `600 38px ${FONT}`;
    ctx.fillText(sub, SIZE / 2, 400, SIZE - 120);

    // One neon square per move, sized to fit.
    const squares = squaresOf(outcome);
    const gap = 16;
    const side = Math.min(104, Math.floor((SIZE - 160 - gap * (squares.length - 1)) / squares.length));
    const rowWidth = squares.length * side + (squares.length - 1) * gap;
    let x = (SIZE - rowWidth) / 2;
    const y = 500;
    for (const kind of squares) {
      ctx.save();
      ctx.shadowColor = COLORS[kind];
      ctx.shadowBlur = 34;
      ctx.fillStyle = COLORS[kind];
      roundedRect(ctx, x, y, side, side, side * 0.22);
      ctx.fill();
      ctx.restore();
      x += side + gap;
    }

    // Stats pills.
    const pills = [
      beat !== null ? `${beat}% of players beaten` : null,
      streak && streak > 1 ? `${streak}-day streak` : null,
    ].filter((pill): pill is string => !!pill);
    ctx.font = `800 36px ${FONT}`;
    const padding = 34;
    const widths = pills.map((pill) => ctx.measureText(pill).width + padding * 2);
    let px = (SIZE - (widths.reduce((sum, w) => sum + w, 0) + 24 * Math.max(0, pills.length - 1))) / 2;
    pills.forEach((pill, i) => {
      ctx.fillStyle = '#16140f';
      roundedRect(ctx, px, 700, widths[i], 84, 42);
      ctx.fill();
      ctx.strokeStyle = 'rgba(248,194,74,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#f5f3ee';
      ctx.textAlign = 'center';
      ctx.fillText(pill, px + widths[i] / 2, 700 + 55);
      px += widths[i] + 24;
    });

    // Footer.
    ctx.fillStyle = '#62db84';
    ctx.textAlign = 'center';
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText('convertchess.com/daily', SIZE / 2, SIZE - 96);
    ctx.fillStyle = '#7d7a73';
    ctx.font = `600 28px ${FONT}`;
    ctx.fillText('One winning endgame a day. Can you convert it?', SIZE / 2, SIZE - 52);

    return await new Promise<Blob | null>((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
  } catch {
    return null;
  }
}
