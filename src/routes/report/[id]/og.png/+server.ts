import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { publicScanById } from '$lib/server/publicScan';
import { reportCardPng } from '$lib/server/reportPng';

export const GET: RequestHandler = async ({ params }) => {
  const report = await publicScanById(params.id).catch(() => null);
  if (!report) throw error(404, 'Report not found');
  const png = reportCardPng(report);
  return new Response(new Uint8Array(png), {
    headers: {
      'Content-Type': 'image/png',
      'Content-Length': String(png.length),
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
};
