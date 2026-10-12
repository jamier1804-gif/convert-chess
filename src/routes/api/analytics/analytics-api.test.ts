import { beforeEach, describe, expect, it, vi } from 'vitest';

type Result = { error: { message: string; code?: string } | null };
const db = {
  upsert: vi.fn(async (_rows: unknown[], _opts: unknown): Promise<Result> => ({ error: null })),
  insert: vi.fn(async (_rows: unknown): Promise<Result> => ({ error: null })),
};

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({ from: () => ({ upsert: db.upsert, insert: db.insert }) }),
}));
vi.mock('$env/static/public', () => ({ PUBLIC_SUPABASE_URL: 'https://example.supabase.co' }));
vi.mock('$env/static/private', () => ({ SUPABASE_SERVICE_ROLE_KEY: 'service' }));
vi.mock('$env/dynamic/private', () => ({ env: {} }));
const getUserFromRequest = vi.fn(async (_req: Request): Promise<{ id: string; createdAt: string } | null> => null);
vi.mock('$lib/server/auth', () => ({ getUserFromRequest: (req: Request) => getUserFromRequest(req) }));

const { POST } = await import('./+server');

const EVENT = { event: 'landing_page_view', event_id: '5f0c2b8e-8a7e-4c55-9d0b-1f3a2e4d5c6b', anonymous_id: 'anon-1', props: {} };

function post(body: unknown, headers: Record<string, string> = {}) {
  const request = new Request('https://convertchess.com/api/analytics', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  return POST({ request } as never) as Promise<Response>;
}

beforeEach(() => {
  db.upsert.mockReset().mockResolvedValue({ error: null });
  db.insert.mockReset().mockResolvedValue({ error: null });
  getUserFromRequest.mockReset().mockResolvedValue(null);
});

describe('POST /api/analytics', () => {
  it('stores events once per event_id', async () => {
    const res = await post({ events: [EVENT] });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, accepted: 1 });
    const [rows, opts] = db.upsert.mock.calls[0];
    expect(opts).toEqual({ onConflict: 'event_id', ignoreDuplicates: true });
    expect((rows as any[])[0]).toMatchObject({ event: 'landing_page_view', event_id: EVENT.event_id, user_id: null });
  });

  it('reports a failed database write as a 500 so the client retries', async () => {
    db.upsert.mockResolvedValue({ error: { message: 'connection reset', code: '08006' } });
    const res = await post({ events: [EVENT] });
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ ok: false, accepted: 0 });
  });

  it('still stores events, without de-duplication, before the event_id migration has run', async () => {
    db.upsert.mockResolvedValue({ error: { message: "Could not find the 'event_id' column", code: 'PGRST204' } });
    const res = await post({ events: [EVENT] });
    expect(res.status).toBe(200);
    const stored = db.insert.mock.calls[0][0] as any[];
    expect(stored[0]).not.toHaveProperty('event_id');
    expect(stored[0]).toMatchObject({ anonymous_id: 'anon-1' });
  });

  it('reports a failure of that fallback write too', async () => {
    db.upsert.mockResolvedValue({ error: { message: 'no unique constraint', code: '42P10' } });
    db.insert.mockResolvedValue({ error: { message: 'timeout' } });
    expect((await post({ events: [EVENT] })).status).toBe(500);
  });

  it('refuses posts a browser marks as coming from another site', async () => {
    const res = await post({ events: [EVENT] }, { 'sec-fetch-site': 'cross-site' });
    expect(res.status).toBe(403);
    expect(db.upsert).not.toHaveBeenCalled();
  });

  it('ignores self-declared crawlers without storing anything', async () => {
    const res = await post({ events: [EVENT] }, { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ accepted: 0, ignored: 1 });
    expect(db.upsert).not.toHaveBeenCalled();
  });

  it('rejects a body that is not JSON', async () => {
    expect((await post('not json')).status).toBe(400);
  });

  it('drops a malformed event_id rather than trusting it', async () => {
    await post({ events: [{ ...EVENT, event_id: "x'; --" }] });
    expect((db.upsert.mock.calls[0][0] as any[])[0].event_id).toBeNull();
  });

  it('takes user_id from the verified token, never from the body', async () => {
    getUserFromRequest.mockResolvedValue({ id: 'real-user', createdAt: '2020-01-01T00:00:00Z' });
    await post({ events: [{ ...EVENT, user_id: 'spoofed' }] }, { authorization: 'Bearer t' });
    expect((db.upsert.mock.calls[0][0] as any[])[0].user_id).toBe('real-user');
  });

  it('never accepts server-only events from a browser', async () => {
    const res = await post({ events: [{ ...EVENT, event: 'sign_up' }] });
    expect(await res.json()).toEqual({ ok: true, accepted: 0 });
    expect(db.upsert).not.toHaveBeenCalled();
  });
});
