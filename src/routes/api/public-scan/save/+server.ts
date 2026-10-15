import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';
import { publicScanById } from '$lib/server/publicScan';

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const POST: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const body = await request.json().catch(() => null);
  const reportId = typeof body?.reportId === 'string' ? body.reportId : '';
  if (!UUID_RE.test(reportId)) return json({ error: 'invalid_report_id' }, { status: 400 });
  const report = await publicScanById(reportId);
  if (!report) return json({ error: 'report_not_found' }, { status: 404 });

  const { error } = await db.from('public_scan_saves')
    .upsert({ user_id: user.id, report_id: reportId }, { onConflict: 'user_id,report_id', ignoreDuplicates: true });
  if (error) {
    console.error('[public-scan-save] failed:', error.message);
    return json({ error: 'save_failed' }, { status: 503 });
  }
  return json({ ok: true, reportUrl: `/report/${reportId}` });
};

export const GET: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);
  const { data, error } = await db.from('public_scan_saves')
    .select('report_id,created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5);
  if (error) return json({ error: 'read_failed' }, { status: 503 });
  const reports = await Promise.all((data ?? []).map(async (r) => {
    const report = await publicScanById(r.report_id);
    return report ? {
      id: report.id,
      username: report.username,
      platform: report.platform,
      missedWins: report.missedWins,
      scannedAt: report.scannedAt,
    } : null;
  }));
  return json({ reports: reports.filter(Boolean) }, { headers: { 'Cache-Control': 'private, no-store' } });
};
