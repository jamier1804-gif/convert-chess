// The coach report as a picture to share: the biggest leak (or the all-clear) with the player's number against their
// peers', every skill's verdict, and where to get your own. Drawn on a canvas in the browser, then handed to the
// device's share sheet, or downloaded where there is none.
import type { Skill, SkillReport, Verdict } from './skills';

const W = 1080, H = 1350;
const BG = '#101a14', CARD = '#24372a', TEXT = '#eef3ea', MUTED = '#a9b8a6', FAINT = '#7d8c7a', ACCENT = '#b6eb88', DANGER = '#ff8a8a';
const FONT = "'Nunito Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
const ORDER: Record<Verdict, number> = { weakness: 0, strength: 1, normal: 2, unknown: 3 };

export interface ShareInput { report: SkillReport; leak: Skill | null; site: string }

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function reportImage({ report, site }: ShareInput): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  await document.fonts?.ready.catch(() => undefined);
  const font = (weight: number, size: number) => `${weight} ${size}px ${FONT}`;

  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  const logo = await loadImage('/logo-knight.png');
  if (logo) ctx.drawImage(logo, 72, 64, 52, 52);
  ctx.fillStyle = TEXT; ctx.font = font(900, 38); ctx.textBaseline = 'middle';
  ctx.fillText('convert', logo ? 138 : 72, 92);
  ctx.fillStyle = ACCENT; ctx.fillText('chess', (logo ? 138 : 72) + ctx.measureText('convert').width, 92);
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = TEXT; ctx.font = font(900, 56);
  ctx.fillText('Me vs players at my level', 72, 210);
  ctx.fillStyle = MUTED; ctx.font = font(750, 26);
  ctx.fillText(`${report.games} ${site} games · against ${report.peerLabel}`, 72, 256);

  // Legend: the bar is me, the white tick is players at my level.
  ctx.fillStyle = '#8a9a87'; ctx.beginPath(); ctx.roundRect(72, 292, 26, 18, 4); ctx.fill();
  ctx.fillStyle = MUTED; ctx.font = font(750, 22); ctx.fillText('Me', 108, 308);
  ctx.fillStyle = TEXT; ctx.fillRect(170, 286, 4, 30);
  ctx.fillStyle = MUTED; ctx.fillText('Players at my level', 186, 308);
  ctx.fillStyle = FAINT; ctx.fillText('A longer bar is better', W - 72 - ctx.measureText('A longer bar is better').width, 308);

  const skills = [...report.skills].filter((s) => s.chart && s.verdict !== 'unknown').sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict] || a.z - b.z);
  const top = 360, rowH = 118, trackX = 72, trackW = W - 144 - 190;
  skills.forEach((s, i) => {
    const y = top + i * rowH;
    const c = s.chart!;
    const max = c.unit === '%' ? 100 : Math.max(c.you, c.peers) * 1.3 || 1;
    const at = (v: number) => trackX + Math.max(0.015, Math.min(1, v / max)) * trackW;
    const colour = s.verdict === 'weakness' ? DANGER : s.verdict === 'strength' ? ACCENT : '#8a9a87';
    const fmt = (v: number, mine = false) => (c.unit === '%' ? `${Math.round(v)}%` : `${Math.round(v)}${mine && c.atLeast ? '+' : ''}`);
    ctx.fillStyle = TEXT; ctx.font = font(900, 30); ctx.fillText(s.label, 72, y + 30);
    if (s.verdict !== 'normal') {
      const after = 72 + ctx.measureText(s.label).width + 16;
      ctx.fillStyle = colour; ctx.font = font(900, 20);
      ctx.fillText(s.verdict === 'weakness' ? 'WEAK SPOT' : 'STRENGTH', after, y + 28);
    }
    // Track, my bar, their tick.
    ctx.fillStyle = CARD; ctx.beginPath(); ctx.roundRect(trackX, y + 52, trackW, 26, 7); ctx.fill();
    ctx.fillStyle = colour; ctx.beginPath(); ctx.roundRect(trackX, y + 52, at(c.you) - trackX, 26, 7); ctx.fill();
    ctx.fillStyle = BG; ctx.fillRect(at(c.peers) - 4, y + 44, 8, 42);
    ctx.fillStyle = TEXT; ctx.fillRect(at(c.peers) - 2, y + 44, 4, 42);
    ctx.textAlign = 'right';
    ctx.fillStyle = s.verdict === 'normal' ? TEXT : colour; ctx.font = font(900, 32); ctx.fillText(fmt(c.you, true), W - 72, y + 70);
    ctx.fillStyle = FAINT; ctx.font = font(750, 20); ctx.fillText(`level ${fmt(c.peers)}`, W - 72, y + 96);
    ctx.textAlign = 'left';
  });

  ctx.fillStyle = MUTED; ctx.font = font(750, 28);
  ctx.fillText('Get yours free: your games vs players at your rating', 72, H - 96);
  ctx.fillStyle = ACCENT; ctx.font = font(900, 34);
  ctx.fillText('convertchess.com', 72, H - 50);

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
}

/** Share the picture through the device's share sheet, or download it. */
export async function shareReport(input: ShareInput): Promise<'shared' | 'downloaded' | 'cancelled' | 'failed'> {
  const blob = await reportImage(input).catch(() => null);
  if (!blob) return 'failed';
  const file = new File([blob], 'my-coach-report.png', { type: 'image/png' });
  const text = input.leak
    ? `My biggest chess leak: ${input.leak.label.toLowerCase()} (${input.leak.you} vs ${input.leak.peers} for ${input.report.peerLabel}). Get your own free report at convertchess.com`
    : 'My chess coach report. Get your own free at convertchess.com';
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return 'shared';
    } catch (e) {
      return (e as Error)?.name === 'AbortError' ? 'cancelled' : 'failed';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}
