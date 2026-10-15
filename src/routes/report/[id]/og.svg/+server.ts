import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { publicScanById } from '$lib/server/publicScan';

function escapeXml(value: string): string {
  return value.replace(/[<>&'\"]/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[char]!);
}

export const GET: RequestHandler = async ({ params }) => {
  const report = await publicScanById(params.id).catch(() => null);
  if (!report) throw error(404, 'Report not found');
  const count = report.missedWins;
  const noun = count === 1 ? 'won game' : 'won games';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#0b160d"/><stop offset="1" stop-color="#090909"/></linearGradient></defs>
    <rect width="1200" height="630" fill="url(#g)"/><rect x="54" y="54" width="1092" height="522" rx="32" fill="#121a13" stroke="#315a39" stroke-width="2"/>
    <text x="92" y="132" fill="#62db84" font-family="Arial,sans-serif" font-size="28" font-weight="700">CONVERTCHESS REPORT</text>
    <text x="92" y="236" fill="#f5f3ee" font-family="Arial,sans-serif" font-size="58" font-weight="800">I threw away</text>
    <text x="92" y="382" fill="#ff8c8c" font-family="Arial,sans-serif" font-size="150" font-weight="900">${count}</text>
    <text x="260" y="370" fill="#f5f3ee" font-family="Arial,sans-serif" font-size="58" font-weight="800">${noun}</text>
    <text x="92" y="466" fill="#a8afa8" font-family="Arial,sans-serif" font-size="30">Verified from ${report.gamesScanned} recent public games for ${escapeXml(report.username)}</text>
    <text x="92" y="532" fill="#f5f3ee" font-family="Arial,sans-serif" font-size="32" font-weight="700">convertchess.com</text>
  </svg>`;
  return new Response(svg, { headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'public, max-age=3600, s-maxage=86400' } });
};
