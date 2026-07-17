export interface VerifiedExplanation {
  explanation: string;
  move_label: string;
  classification: string;
  is_mistake: boolean;
  best_move_san?: string | null;
  analysis_report?: Record<string, any> | null;
  narration?: Record<string, any> | null;
}

export async function fetchVerifiedExplanation(
  payload: {
    fenBefore: string;
    playedUci: string;
    playerRating?: number;
    tone?: 'serious' | 'roast';
    // Whose move: flips the coach's perspective ("you played g5" vs "your
    // opponent's g5"). Omitted = 'user'.
    mover?: 'user' | 'opponent';
  },
  fetcher: typeof fetch = fetch,
): Promise<VerifiedExplanation> {
  const response = await fetcher('/api/review/explain', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error(`verified explanation failed: ${response.status}`);
  return response.json();
}

export function verifiedExplanationText(explanation: VerifiedExplanation): string {
  return explanation.explanation;
}
