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

/** Present all authored copy as one sentence per paragraph, followed by the
 * verified move instruction when the lesson has not supplied its own action. */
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

  if (parts.length === 0) return options.includeMovePrompt === false ? '' : `Play ${moveSan}.`;

  // Keep all authored explanation copy visible, with one sentence per
  // paragraph so each idea is easy to scan in the lesson panel.
  const explanation = parts.join('\n\n');

  if (options.includeMovePrompt === false) return explanation;

  return `${explanation}\n\nPlay ${moveSan}.`;
}
