interface CoachCopyOptions {
  isOpeningMove?: boolean;
  isCheckpoint?: boolean;
  includeMovePrompt?: boolean;
}

/** Turn blank-line-separated author copy into real display paragraphs. */
export function coachParagraphs(text: string | null | undefined): string[] {
  return (text ?? '')
    .split(/\n\s*\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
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
  if (options.includeMovePrompt === false) return body;

  const parts = sentences(body);

  if (parts.length === 0) return `Play ${moveSan}.`;

  // Opening prompts now describe the actual material, target result, complete
  // plan, and first move. Routine prompts describe the opponent's reply and
  // the position-specific purpose of the response. Preserve that compact
  // structure instead of stripping it back to a generic final sentence.
  const sentenceLimit = options.isOpeningMove ? 4 : options.isCheckpoint ? 3 : 2;
  const explanation = parts.slice(0, sentenceLimit).join(' ');

  return `${explanation}\n\nPlay ${moveSan}.`;
}
