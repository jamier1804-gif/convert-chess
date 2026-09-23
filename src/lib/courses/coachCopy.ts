interface CoachCopyOptions {
  isOpeningMove?: boolean;
  isCheckpoint?: boolean;
}

function sentences(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [])
    .map((sentence) => sentence.trim())
    .filter(Boolean);
}

/**
 * Keep routine move prompts quick to scan while preserving extra context at
 * the opening of a line and at genuine technique checkpoints. The stored copy
 * remains intact; this only controls what the Learn bubble presents.
 */
export function displayCoachText(
  text: string,
  moveSan: string,
  options: CoachCopyOptions = {},
): string {
  const body = text
    .trim()
    .replace(/\s*Play\s+[^.]+\.\s*$/i, '')
    .trim();
  const parts = sentences(body);

  if (parts.length === 0) return `Play ${moveSan}.`;

  let explanation: string;
  if (options.isOpeningMove || options.isCheckpoint) {
    // These moments establish or advance the actual endgame plan, so two
    // concise thoughts can be justified. Avoid a full paragraph regardless.
    explanation = parts.slice(0, 2).join(' ');
    if (explanation.length > 180) explanation = parts[0];
  } else {
    // Generated routine prompts usually contain a broad plan sentence followed
    // by the move-specific reason. The latter is the useful one at move five.
    explanation = parts.at(-1) ?? parts[0];
  }

  return `${explanation}\n\nPlay ${moveSan}.`;
}
