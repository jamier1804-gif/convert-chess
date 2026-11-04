import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Course, Line } from './types';

type SquareColour = 'light' | 'dark';

const courseDir = resolve(process.cwd(), 'content/courses');
const courses: Course[] = readdirSync(courseDir)
  .filter((filename) => filename.endsWith('.json'))
  .sort()
  .map((filename) => JSON.parse(readFileSync(resolve(courseDir, filename), 'utf8')) as Course);

function squareColour(square: string): SquareColour {
  const file = square.toLowerCase().charCodeAt(0) - 'a'.charCodeAt(0) + 1;
  const rank = Number(square[1]);
  return (file + rank) % 2 === 0 ? 'dark' : 'light';
}

function stringsIn(value: unknown, path = ''): Array<{ path: string; text: string }> {
  if (typeof value === 'string') return [{ path, text: value }];
  if (Array.isArray(value)) {
    return value.flatMap((entry, index) => stringsIn(entry, `${path}[${index}]`));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, entry]) => stringsIn(entry, path ? `${path}.${key}` : key));
  }
  return [];
}

function bishopSquares(fen: string): string[] {
  const board = fen.split(' ')[0];
  const ranks = board.split('/');
  const squares: string[] = [];

  for (let rankIndex = 0; rankIndex < ranks.length; rankIndex++) {
    let fileIndex = 0;
    for (const token of ranks[rankIndex]) {
      if (/\d/.test(token)) {
        fileIndex += Number(token);
        continue;
      }
      if (token.toLowerCase() === 'b') {
        squares.push(`${String.fromCharCode('a'.charCodeAt(0) + fileIndex)}${8 - rankIndex}`);
      }
      fileIndex += 1;
    }
  }

  return squares;
}

function bishopColourClaims(line: Line): Array<{ path: string; colour: SquareColour }> {
  const claims: Array<{ path: string; colour: SquareColour }> = [];
  const patterns = [
    /\b(light|dark)-squared bishop\b/gi,
    /\bbishop (?:moves|is) on (light|dark) squares\b/gi,
    /\bbishop is (light|dark)-squared\b/gi,
  ];

  for (const { path, text } of stringsIn(line)) {
    for (const pattern of patterns) {
      for (const match of text.matchAll(pattern)) {
        claims.push({ path, colour: match[1].toLowerCase() as SquareColour });
      }
    }
  }
  return claims;
}

describe('course square-colour claims', () => {
  it('uses standard chessboard colouring', () => {
    expect(squareColour('a1')).toBe('dark');
    expect(squareColour('a8')).toBe('light');
    expect(squareColour('h1')).toBe('light');
    expect(squareColour('h8')).toBe('dark');
  });

  it('labels every explicitly named square with the correct colour', () => {
    const claimPattern = /\b([a-h][1-8])\b(?:,|:)?\s+(?:(?:is|as)\s+)?(?:an?\s+|the\s+)?(light|dark)(?:-squared)?\s+(?:square|corner)\b/gi;
    const squareListPattern = /\b((?:[a-h][1-8](?:,?\s+(?:(?:and|or)\s+)?)?)+),?\s+(light|dark) squares\b/gi;
    let checkedClaims = 0;

    for (const course of courses) {
      for (const { path, text } of stringsIn(course)) {
        for (const match of text.matchAll(claimPattern)) {
          const square = match[1].toLowerCase();
          const claimedColour = match[2].toLowerCase() as SquareColour;
          checkedClaims += 1;
          expect(claimedColour, `${course.id}.${path}: ${match[0]}`).toBe(squareColour(square));
        }
        for (const match of text.matchAll(squareListPattern)) {
          const claimedColour = match[2].toLowerCase() as SquareColour;
          const squares = match[1].match(/[a-h][1-8]/gi) ?? [];
          for (const namedSquare of squares) {
            checkedClaims += 1;
            expect(claimedColour, `${course.id}.${path}: ${match[0]}`).toBe(squareColour(namedSquare));
          }
        }
      }
    }

    // Prevent a wording/schema change from making this audit silently check nothing.
    expect(checkedClaims).toBeGreaterThanOrEqual(14);
  });

  it('matches every bishop colour description to the position FEN', () => {
    let checkedClaims = 0;

    for (const course of courses) {
      for (const line of course.lines) {
        const coloursOnBoard = bishopSquares(line.startFen).map(squareColour);
        for (const claim of bishopColourClaims(line)) {
          checkedClaims += 1;
          expect(
            coloursOnBoard,
            `${course.id}/${line.id}.${claim.path}: no ${claim.colour}-squared bishop in ${line.startFen}`,
          ).toContain(claim.colour);
        }
      }
    }

    expect(checkedClaims).toBeGreaterThanOrEqual(7);
  });

  it('only recommends mating corners that match the described bishop', () => {
    let checkedCorners = 0;

    for (const course of courses) {
      for (const line of course.lines) {
        for (const { path, text } of stringsIn(line)) {
          for (const sentence of text.split(/[.!?\n]+/)) {
            if (/\b(?:wrong|never|cannot|can['’]t)\b/i.test(sentence)) continue;
            const claims = [
              ...sentence.matchAll(/\b(light|dark)-squared bishop\b/gi),
              ...sentence.matchAll(/\bbishop (?:moves|is) on (light|dark) squares\b/gi),
            ];
            const corners = sentence.match(/\b[ah][18]\b/gi) ?? [];
            for (const claim of claims) {
              const claimedColour = claim[1].toLowerCase() as SquareColour;
              for (const corner of corners) {
                checkedCorners += 1;
                expect(
                  claimedColour,
                  `${course.id}/${line.id}.${path}: ${sentence.trim()}`,
                ).toBe(squareColour(corner));
              }
            }
          }
        }
      }
    }

    expect(checkedCorners).toBeGreaterThanOrEqual(8);
  });
});
