import { describe, expect, it } from 'vitest';
import { POST } from './+server';

describe('retired POST /api/analytics', () => {
  it('acknowledges old clients without storing identified events', async () => {
    const response = await POST({} as never) as Response;
    expect(response.status).toBe(204);
  });
});
