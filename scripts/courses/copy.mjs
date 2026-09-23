const PIECE_ORDER = ['K', 'Q', 'R', 'B', 'N', 'P', 'k', 'q', 'r', 'b', 'n', 'p'];

/** A compact, human-readable description that distinguishes one board setup. */
export function positionCue(fen) {
  const [placement] = fen.split(' ');
  const pieces = [];
  let rank = 8;
  let file = 0;

  for (const char of placement) {
    if (char === '/') { rank -= 1; file = 0; continue; }
    if (/\d/.test(char)) { file += Number(char); continue; }
    pieces.push({ piece: char, square: `${'abcdefgh'[file]}${rank}` });
    file += 1;
  }

  const describe = (white) => pieces
    .filter(({ piece }) => white ? piece === piece.toUpperCase() : piece === piece.toLowerCase())
    .sort((a, b) => PIECE_ORDER.indexOf(a.piece) - PIECE_ORDER.indexOf(b.piece))
    .map(({ piece, square }) => `${piece.toUpperCase()}${square}`)
    .join(' ');

  return `${describe(true)} vs ${describe(false)}`;
}

/** Add setup cues only when a course would otherwise repeat the same title. */
export function uniqueLevelNamesFor(courseId, lines, levelNameFor) {
  const baseNames = lines.map((line, index) => levelNameFor(courseId, line, index));
  const titleCounts = new Map();
  for (const name of baseNames) {
    const title = name.replace(/^Level \d+ — /, '');
    titleCounts.set(title, (titleCounts.get(title) ?? 0) + 1);
  }

  return baseNames.map((name, index) => {
    const title = name.replace(/^Level \d+ — /, '');
    return titleCounts.get(title) > 1 ? `${name}: ${positionCue(lines[index].startFen)}` : name;
  });
}

/** Reduce only the genuinely long bubbles to one useful sentence plus the move. */
export function conciseCoachText(text, moveSan, maxLength = 180) {
  const clean = text.trim();
  if (clean.length <= maxLength) return clean;

  const body = clean.replace(/\s*Play\s+[^.]+\.\s*$/i, '').trim();
  const sentences = (body.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [])
    .map((sentence) => sentence.trim())
    .filter(Boolean)
    .filter((sentence) => !/^(alright|yes|no)[,!]?\s*$/i.test(sentence));

  const guidance = [...sentences].reverse().find((sentence) => sentence.length <= 120) ?? '';
  return guidance ? `${guidance}\n\nPlay ${moveSan}.` : `Play ${moveSan}.`;
}
