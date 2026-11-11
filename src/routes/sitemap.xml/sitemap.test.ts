import { describe, expect, it } from 'vitest';
import { GET } from './+server';

describe('sitemap', () => {
  it('includes every public lesson exactly once', async () => {
    const response = await GET({} as never) as Response;
    const xml = await response.text();
    const lessonUrls = [...xml.matchAll(/<loc>https:\/\/convertchess\.com\/courses\/[^<]+\/learn<\/loc>/g)].map((match) => match[0]);
    const courseUrls = [...xml.matchAll(/<loc>https:\/\/convertchess\.com\/courses\/[^/<]+<\/loc>/g)].map((match) => match[0]);

    expect(response.headers.get('content-type')).toContain('application/xml');
    expect(lessonUrls).toHaveLength(31);
    expect(new Set(lessonUrls).size).toBe(31);
    expect(courseUrls).toHaveLength(6);
    expect(new Set(courseUrls).size).toBe(6);
    expect(xml).toContain('/courses/rook-endgames/rook-lucena-1/learn');
    expect(xml).not.toContain('/api/');
    // Lesson drill pages stay out of the index, and so does the retired Arcade hub. /practice is the live practice page.
    expect(xml).not.toContain('<loc>https://convertchess.com/arcade</loc>');
    expect(xml).toContain('<loc>https://convertchess.com/practice</loc>');
    expect(xml).not.toMatch(/\/courses\/[^<]+\/practice<\/loc>/);
  });
});
