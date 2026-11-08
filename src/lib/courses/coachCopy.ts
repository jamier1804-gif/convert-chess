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

// An instruction that only restates the move the pinned "Play X." line already
// gives: "Push f5.", "Start with Qb3+.", "Let's try Rg3." Anything that adds a
// reason, a question or a second sentence is explanation and is kept.
const MOVE_CUE = /^(?:now |so |then |first,? |next,? |okay,? |alright,? )?(?:let[\u2019']s (?:test|try|play|go|start|push|take|do|see|walk|head|bring|move|check|use|begin|open)|start with|try|push|play|take|send|go|move|step|run|grab|meet|block|bring|swing|use|hit|test|begin|open|head)\b/i;
const MAX_WORDS_BEFORE_MOVE = 3;
const ECHO_TAIL = /^(?:\s+(?:now|first|again|safely|here|there|next|anyway|this time|too))*[!.]*$/i;
const ECHO_WINDOW = 3;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The move named by a "Play X." line, without check or mate marks. */
function playLineMove(play: string): string | null {
  const match = play.match(/^Play (\S+?)\.?$/);
  return match ? match[1].replace(/[+#!?]+$/, '') : null;
}

function restatesMove(paragraph: string, move: string): boolean {
  if (paragraph.trimEnd().endsWith('?')) return false;
  if ((paragraph.match(/[.!?](?:\s|$)/g) ?? []).length > 1) return false;
  if (!MOVE_CUE.test(paragraph)) return false;
  // No lookbehind: older iOS Safari rejects it.
  const named = new RegExp(`^(.*?)(?:^|[^A-Za-z0-9])(?:\\.\\.\\.)?${escapeRegExp(move)}[+#!]*(?![A-Za-z0-9])(.*)$`).exec(paragraph);
  if (!named) return false;
  // The move must be the point of the sentence: a few words before it and
  // nothing but a filler word after ("Push g7.", "Now push g4 safely."). A
  // reason ("... to keep the king out") means it is explanation.
  const before = named[1].trim().split(/\s+/).filter(Boolean).length;
  return before <= MAX_WORDS_BEFORE_MOVE && ECHO_TAIL.test(named[2]);
}

/** Split off a final "Play X." instruction so it can stay pinned on screen
 * while the explanation above it is paged. A short instruction among the last
 * few paragraphs that only repeats that move is dropped, since the pinned line
 * already says it; at least two paragraphs of explanation are always kept. */
export function splitPlayLine(paragraphs: string[]): { body: string[]; play: string | null } {
  const last = paragraphs.at(-1);
  if (last && /^Play \S+\.?$/.test(last)) {
    let body = paragraphs.slice(0, -1);
    const move = playLineMove(last);
    if (move && body.length >= 3) {
      for (let i = body.length - 1; i >= Math.max(0, body.length - ECHO_WINDOW); i--) {
        if (restatesMove(body[i], move)) {
          body = [...body.slice(0, i), ...body.slice(i + 1)];
          break;
        }
      }
    }
    return { body, play: last };
  }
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


const ONE_PARAGRAPH_WORDS = 32;
const MAX_PARAGRAPH_WORDS = 34;
const TARGET_PARAGRAPH_WORDS = 26;

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** Group sentences into paragraphs of roughly TARGET_PARAGRAPH_WORDS words. */
function groupSentences(text: string): string[] {
  const groups: string[] = [];
  let current: string[] = [];
  let words = 0;
  for (const sentence of sentences(text)) {
    const n = wordCount(sentence);
    if (current.length && words + n > TARGET_PARAGRAPH_WORDS) {
      groups.push(current.join(' '));
      current = [];
      words = 0;
    }
    current.push(sentence);
    words += n;
  }
  if (current.length) groups.push(current.join(' '));
  return groups;
}

/** A short message is one paragraph. A longer one keeps its authored
 * paragraphs, and any paragraph that is itself too long is split at sentence
 * boundaries. */
function shapeExplanation(body: string): string {
  const authored = body.split(/\n\s*\n+/).map((paragraph) => paragraph.trim()).filter(Boolean);
  if (wordCount(body) <= ONE_PARAGRAPH_WORDS) return authored.join(' ');
  return authored
    .flatMap((paragraph) => (wordCount(paragraph) > MAX_PARAGRAPH_WORDS ? groupSentences(paragraph) : [paragraph]))
    .join('\n\n');
}

/** Present the authored copy as one paragraph (short) or a few short
 * paragraphs (long), followed by the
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

  // The coach talks in one bubble, like a person. A short message runs
  // together as a single paragraph; a longer one is broken into short
  // paragraphs so it never reads as a wall of text. The move instruction is
  // pinned beneath either way.
  const explanation = shapeExplanation(plainCoachText(body));

  if (options.includeMovePrompt === false) return explanation;

  return `${explanation}\n\nPlay ${moveSan}.`;
}
