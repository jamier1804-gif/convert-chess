import { afterEach, describe, expect, it, vi } from 'vitest';
import { coachExplainMove } from './coachBackend';

describe('structured coach backend proxy', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('posts verified initial explanations to /coach/explain-move', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ summary: 'ok' }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await coachExplainMove({ fen_before: 'fen', played_uci: 'e8g8' });
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/coach\/explain-move$/);
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(JSON.parse(init.body as string)).toMatchObject({ fen_before: 'fen', played_uci: 'e8g8' });
  });
});
