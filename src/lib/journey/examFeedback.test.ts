import { describe, expect, it } from 'vitest';
import { examFeedback } from './examFeedback';

const names: Record<string, string> = { lucena: 'Lucena', philidor: 'Philidor defence', activity: 'rook activity' };
const name = (id: string) => names[id] ?? id;

describe('examFeedback', () => {
  it('names the strong skill and the one to work on', () => {
    const feedback = examFeedback([{ skillId: 'lucena', passed: 5, total: 5 }, { skillId: 'philidor', passed: 1, total: 5 }], name);
    expect(feedback.line).toBe('Your Lucena is solid. Let’s work on Philidor defence.');
    expect(feedback.weak.map((w) => w.skillId)).toEqual(['philidor']);
  });

  it('puts the weakest skill first', () => {
    const feedback = examFeedback([{ skillId: 'lucena', passed: 3, total: 4 }, { skillId: 'philidor', passed: 0, total: 3 }], name);
    expect(feedback.weak.map((w) => w.skillId)).toEqual(['philidor', 'lucena']);
    expect(feedback.line).toBe('Let’s work on Philidor defence and Lucena first.');
  });

  it('praises a clean sheet', () => {
    expect(examFeedback([{ skillId: 'lucena', passed: 5, total: 5 }], name).line).toBe('Every skill held up. Clean technique.');
  });
});
