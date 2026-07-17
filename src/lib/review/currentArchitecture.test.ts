import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const page = readFileSync('src/routes/my-blunders/+page.svelte', 'utf8');
const proxy = readFileSync('src/routes/api/review/explain/+server.ts', 'utf8');

describe('live verified-explanation architecture', () => {
  it('keeps the verified explanation separate from follow-up chat', () => {
    expect(page).toContain('verifiedByStep.get(m.stepIndex)');
    expect(page).toContain('verifiedExplanationText(verified)');
    // Chat answers arrive via normalizeCoachResponse and stay in the chat
    // thread; they must never be written into the verified-explanation map.
    expect(page).toContain('normalized.answer');
    expect(page).not.toMatch(/verifiedByStep\s*=.*(?:data|normalized)\.answer/);
  });

  it('uses the structured explain-move backend proxy', () => {
    expect(proxy).toContain('coachExplainMove({');
    expect(proxy).not.toContain('coachChat(');
  });

  it('contains no moveNumber-plus-SAN moment lookup', () => {
    expect(page).not.toMatch(/moveNumber\s*===.*played_move/);
    expect(page).not.toMatch(/moveNumber\s*===.*\.san/);
  });
});
