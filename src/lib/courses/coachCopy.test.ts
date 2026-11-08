import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { coachPages, coachParagraphs, displayCoachText, splitPlayLine } from './coachCopy';

describe('coachParagraphs', () => {
  it('removes authored emphasis markers from lesson text', () => {
    expect(coachParagraphs('The **Philidor position** is *important*.')).toEqual([
      'The Philidor position is important.',
    ]);
    expect(displayCoachText('It is **Black’s turn**. Play Qa5.', 'Qa5'))
      .toBe('It is Black’s turn.\n\nPlay Qa5.');
  });
  it('preserves blank-line-separated author paragraphs as distinct blocks', () => {
    expect(coachParagraphs('First paragraph.\n\nSecond paragraph.\n\n\nThird paragraph.')).toEqual([
      'First paragraph.',
      'Second paragraph.',
      'Third paragraph.',
    ]);
  });
});

describe('displayCoachText', () => {
  it('keeps the changed-position context and move-specific reason for a routine move', () => {
    expect(displayCoachText(
      'Use the rook to deny a rank or file. Move the pawn while the defender is tied to stopping it.\n\nPlay e7.',
      'e7',
    )).toBe('Use the rook to deny a rank or file. Move the pawn while the defender is tied to stopping it.\n\nPlay e7.');
  });

  it('keeps added context for an opening move', () => {
    expect(displayCoachText(
      'This is the Lucena position. Build a bridge before the side checks begin.\n\nPlay Re4.',
      'Re4',
      { isOpeningMove: true },
    )).toBe('This is the Lucena position. Build a bridge before the side checks begin.\n\nPlay Re4.');
  });

  it('keeps a complete four-part opening explanation', () => {
    expect(displayCoachText(
      'White has a king and pawn; Black has a lone king. White has a forced win. The plan is to take the opposition. Kd6 reaches a key square. Play Kd6.',
      'Kd6',
      { isOpeningMove: true },
    )).toBe('White has a king and pawn; Black has a lone king. White has a forced win. The plan is to take the opposition. Kd6 reaches a key square.\n\nPlay Kd6.');
  });

  it('runs a short message together and breaks a long one into short paragraphs', () => {
    const short = displayCoachText('His king went to f2. We attack the pawn from behind.\n\nPlay Qd3.', 'Qd3');
    expect(short).toBe('His king went to f2. We attack the pawn from behind.\n\nPlay Qd3.');
    const long = 'Welcome to Pawn Endgame Fundamentals. The rule of the square tells us whether a king can catch a passed pawn without calculating the whole race. The highlighted squares show the box from the pawn to promotion. If the defending king can step inside it, the pawn can be caught. His king is outside, so we run. Play h6.';
    const out = displayCoachText(long, 'h6');
    const paragraphs = out.split('\n\n');
    expect(paragraphs.at(-1)).toBe('Play h6.');
    expect(paragraphs.length).toBeGreaterThan(2);
    for (const paragraph of paragraphs.slice(0, -1)) expect(paragraph.split(/\s+/).length).toBeLessThanOrEqual(34);
  });

  it('always repairs the move prompt from verified SAN', () => {
    expect(displayCoachText('Keep the rook active. Play Ra8.', 'Ra7')).toBe('Keep the rook active.\n\nPlay Ra7.');
  });

  it('omits the mechanical SAN prompt when the lesson supplies a natural action', () => {
    expect(displayCoachText(
      'Your King must lead the pawn. Take your time. The whole explanation stays visible. Play Ke2.',
      'Ke2',
      { includeMovePrompt: false },
    )).toBe('Your King must lead the pawn. Take your time. The whole explanation stays visible.');
  });
});

describe('mobile coach pages', () => {
  it('pins the final Play instruction and keeps the rest as the body', () => {
    expect(splitPlayLine(['Why.', 'Because.', 'Play Ke1.'])).toEqual({ body: ['Why.', 'Because.'], play: 'Play Ke1.' });
    expect(splitPlayLine(['Stalemate: a draw.'])).toEqual({ body: ['Stalemate: a draw.'], play: null });
    expect(splitPlayLine(['Promote.', 'Play e8=Q+.']).play).toBe('Play e8=Q+.');
  });

  it('packs whole paragraphs into pages under the size budget', () => {
    const a = 'a'.repeat(120);
    const b = 'b'.repeat(120);
    const c = 'c'.repeat(30);
    expect(coachPages([a, b, c], 200)).toEqual([[a], [b, c]]);
    expect(coachPages(['x'.repeat(500)], 200)).toEqual([['x'.repeat(500)]]);
    expect(coachPages([], 200)).toEqual([]);
  });
});

describe('splitPlayLine — a restated move is not shown twice', () => {
  const lesson = ['Alright, the kings aren\u2019t getting anywhere.', 'Maybe the pawn can do something?', 'Push f5.', 'Play f5.'];

  it('drops a short instruction that only repeats the pinned Play line', () => {
    expect(splitPlayLine(lesson)).toEqual({
      body: ['Alright, the kings aren\u2019t getting anywhere.', 'Maybe the pawn can do something?'],
      play: 'Play f5.',
    });
  });

  it('also drops a filler word after the move, and a bare instruction before a quip', () => {
    expect(splitPlayLine(['Black is slow.', 'Now push g4 safely.', 'Play g4.']).body).toEqual(['Black is slow.', 'Now push g4 safely.']); // only 2 body paragraphs: kept
    expect(splitPlayLine(['Black is slow.', 'It stays slow.', 'Now push g4 safely.', 'Play g4.']).body).toEqual(['Black is slow.', 'It stays slow.']);
  });

  it('drops it even when a quip follows, and ignores check marks in the move', () => {
    expect(splitPlayLine(['Black is boxed in.', 'Start with Qb3+.', 'We are about to do a three-point turn.', 'Play Qb3+.'])).toEqual({
      body: ['Black is boxed in.', 'We are about to do a three-point turn.'],
      play: 'Play Qb3+.',
    });
  });

  it('keeps explanation that happens to name the move', () => {
    const body = ['Black is threatening to promote.', 'Qc1 puts your queen on the c-file and keeps the rook protected.', 'Which is the whole point.'];
    expect(splitPlayLine([...body, 'Play Qc1.']).body).toEqual(body);
  });

  it('keeps an instruction that gives a reason, asks a question or has a second sentence', () => {
    const intro = ['One.', 'Two.'];
    for (const line of ['Push g7 to keep the king out.', 'Push g7 with CHECK!', 'Should we push g7?', 'Push g7. Why not.', 'Try g7, but it loses.', 'Meet him on the same side with g7.']) {
      expect(splitPlayLine([...intro, line, 'Play g7.']).body, line).toEqual([...intro, line]);
    }
  });

  it('only looks near the end, and always keeps two paragraphs of explanation', () => {
    expect(splitPlayLine(['Push f5.', 'A.', 'B.', 'C.', 'Play f5.']).body).toEqual(['Push f5.', 'A.', 'B.', 'C.']);
    expect(splitPlayLine(['Maybe.', 'Push f5.', 'Play f5.']).body).toEqual(['Maybe.', 'Push f5.']);
  });

  it('leaves text without a Play line alone', () => {
    expect(splitPlayLine(['Push f5.', 'Fine.'])).toEqual({ body: ['Push f5.', 'Fine.'], play: null });
  });

  it('only ever removes one short paragraph per step across every shipped lesson', () => {
    const dir = resolve(process.cwd(), 'content/courses');
    let steps = 0;
    let dropped = 0;
    for (const file of readdirSync(dir).filter((name) => name.endsWith('.json'))) {
      const course = JSON.parse(readFileSync(resolve(dir, file), 'utf8')) as { lines: { id: string; mainLine: { coachText?: string }[] }[] };
      for (const lesson of course.lines) {
        for (const step of lesson.mainLine) {
          for (const text of [step.coachText]) {
            if (!text) continue;
            const paragraphs = coachParagraphs(text);
            const split = splitPlayLine(paragraphs);
            if (!split.play) continue;
            steps++;
            const removed = paragraphs.length - 1 - split.body.length;
            expect(removed, `${lesson.id}: ${text}`).toBeLessThanOrEqual(1);
            if (removed === 1) {
              dropped++;
              expect(split.body.length, `${lesson.id}: kept too little`).toBeGreaterThanOrEqual(2);
              const original = paragraphs.slice(0, -1);
              const gone = original[original.findIndex((p, i) => split.body[i] !== p)];
              expect(gone.split(/\s+/).length, gone).toBeLessThanOrEqual(8);
            }
          }
        }
      }
    }
    expect(steps).toBeGreaterThan(900);
    console.log(`restated moves dropped: ${dropped} of ${steps} steps`);
  });
});
