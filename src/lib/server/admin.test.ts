import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  env: {} as Record<string, string | undefined>,
  user: null as { id: string; email: string | null } | null,
}));

vi.mock('$env/dynamic/private', () => ({ env: state.env }));
vi.mock('$lib/server/auth', () => ({
  requireUser: vi.fn(async () => {
    if (!state.user) {
      const { error } = await import('@sveltejs/kit');
      throw error(401, 'Authentication required');
    }
    return state.user;
  }),
}));

const { isAdminEmail, isReportViewerEmail, requireAdmin, requireReportViewer } = await import('./admin');
const request = new Request('https://convertchess.com/api/admin/funnel');

beforeEach(() => {
  state.env.ADMIN_EMAILS = 'owner@example.com';
  state.env.REPORT_VIEWER_EMAILS = ' viewer@example.com,SECOND@example.com ';
  state.user = null;
});

describe('reporting access', () => {
  it('allows admins and configured report viewers', () => {
    expect(isReportViewerEmail('owner@example.com')).toBe(true);
    expect(isReportViewerEmail('VIEWER@example.com')).toBe(true);
    expect(isReportViewerEmail('second@example.com')).toBe(true);
  });

  it('fails closed when the viewer list is empty', () => {
    state.env.REPORT_VIEWER_EMAILS = '';
    expect(isReportViewerEmail('viewer@example.com')).toBe(false);
  });

  it('lets a report viewer pass the reporting gate', async () => {
    state.user = { id: 'viewer', email: 'viewer@example.com' };
    await expect(requireReportViewer(request)).resolves.toEqual(state.user);
  });

  it('does not let a report viewer pass the admin gate used by write endpoints', async () => {
    state.user = { id: 'viewer', email: 'viewer@example.com' };
    expect(isAdminEmail(state.user.email)).toBe(false);
    await expect(requireAdmin(request)).rejects.toMatchObject({ status: 403 });
  });

  it('rejects an authenticated account absent from both allowlists', async () => {
    state.user = { id: 'other', email: 'other@example.com' };
    await expect(requireReportViewer(request)).rejects.toMatchObject({ status: 403 });
  });

  it('requires authentication before checking either allowlist', async () => {
    await expect(requireReportViewer(request)).rejects.toMatchObject({ status: 401 });
  });
});
