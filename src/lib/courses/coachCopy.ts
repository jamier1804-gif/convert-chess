interface CoachCopyOptions {
  isOpeningMove?: boolean;
  isCheckpoint?: boolean;
  includeMovePrompt?: boolean;
}

// Authored copy can contain Markdown emphasis, but the coach displays plain
// text. Remove its delimiters while keeping the words and paragraph breaks.
function plainCoachText(text: string): string {
  return text.replace(/\\\*/g, '*').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/(^|\s)\*([^*\n]+)\*(?=\s|[.,!?;:]|$)/g, '$1$2');
}

/** Turn blank-line-separated author copy into real display paragraphs. */
export function coachParagraphs(text: string | null | undefined): string[] {
  return plainCoachText(text ?? '')
    .split(/\n\s*\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

/** Split off a final "Play X." instruction so it can stay pinned on screen
 * while the explanation above it is paged. */
export function splitPlayLine(paragraphs: string[]): { body: string[]; play: string | null } {
  const last = paragraphs.at(-1);
  if (last && /^Play \S+\.?$/.test(last)) return { body: paragraphs.slice(0, -1), play: last };
  return { body: paragraphs, play: null };
}

/** Group paragraphs into pages of about `maxChars` characters for small
 * screens. Paragraphs are never split, and every page holds at least one. */
export function coachPages(paragraphs: string[], maxChars: number): string[][] {
  const pages: string[][] = [];
  let current: string[] = [];
  let length = 0;
  for (const paragraph of paragraphs) {
    if (current.length && length + paragraph.length > maxChars) {
      pages.push(current);
      current = [];
      length = 0;
    }
    current.push(paragraph);
    length += paragraph.length;
  }
  if (current.length) pages.push(current);
  return pages;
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
  const body = plainCoachText(text)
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
