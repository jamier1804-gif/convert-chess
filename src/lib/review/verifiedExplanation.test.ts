import { describe, expect, it, vi } from 'vitest';
import { fetchVerifiedExplanation } from './verifiedExplanation';

describe('initial verified explanation request', () => {
  it('calls /api/review/explain, never /api/chat, with the selected move identity', async () => {
    const fetcher = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      new Response(JSON.stringify({ summary: 'verified' }), { status: 200 }));
    await fetchVerifiedExplanation({
      fenBefore: 'black-castle-fen',
      playedUci: 'e8g8',
      playerRating: 1200,
      tone: 'serious',
    }, fetcher as typeof fetch);
    expect(fetcher).toHaveBeenCalledOnce();
    expect(fetcher.mock.calls[0][0]).toBe('/api/review/explain');
    expect(fetcher.mock.calls[0][0]).not.toBe('/api/chat');
    const body = JSON.parse((fetcher.mock.calls[0][1] as RequestInit).body as string);
    expect(body).toMatchObject({ fenBefore: 'black-castle-fen', playedUci: 'e8g8' });
  });
});
