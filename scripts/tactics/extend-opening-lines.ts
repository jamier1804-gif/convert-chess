// Extends each opening lesson's line (the moves it is practised by playing) with real theory: from the end of the
// lesson's own line, the move played most often in the Lichess masters database, ply after ply, until the line is
// MIN_PLIES long (or MAX_PLIES for a line already that long), stopping early where the masters' games run thin. It
// also records the opening's name wherever it changes along the line. A move that would turn the line into a sibling
// lesson's variation (its moves, or a position named after it, like "Winawer") is skipped for the next most played one,
// so no two lessons of a course practise the same line. Writes src/lib/tactics/openingLines.json.
//
// Run: npx tsx scripts/tactics/extend-opening-lines.ts   (needs LICHESS_API_TOKEN in .env; read-only API calls)
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { PUZZLE_SUBJECTS } from '../../src/lib/tactics/registry';

const MIN_PLIES = 16;
const MIN_GAMES = 40;
const OUT = 'src/lib/tactics/openingLines.json';

const token = readFileSync('.env', 'utf8').match(/^LICHESS_API_TOKEN=["']?([^"'\n]+)/m)?.[1];
if (!token) throw new Error('LICHESS_API_TOKEN missing from .env');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Node { opening: { name: string } | null; moves: Array<{ uci: string; san: string; white: number; draws: number; black: number }> }
// Answers are cached between runs (CACHE env var, a JSON file), so a dropped connection doesn't mean starting again.
const CACHE = process.env.CACHE ?? join(tmpdir(), 'opening-lines-cache.json');
const cache: Record<string, Node> = (() => { try { return JSON.parse(readFileSync(CACHE, 'utf8')); } catch { return {}; } })();

/** The masters' moves in a position: the `top` most played (the line follows the top few; checking a set line needs more). */
async function masters(ucis: string[], top = 5): Promise<Node> {
  const key = top === 5 ? ucis.join(',') : `${top}|${ucis.join(',')}`;
  if (cache[key]) return cache[key];
  for (let attempt = 0; attempt < 8; attempt++) {
    let res: Response;
    try {
      res = await fetch(`https://explorer.lichess.ovh/masters?play=${ucis.join(',')}&moves=${top}&topGames=0`, { headers: { Authorization: `Bearer ${token}` } });
    } catch { await sleep(5_000 * (attempt + 1)); continue; } // a dropped connection: wait and try again
    if (res.status === 429) { await sleep(60_000); continue; }
    if (!res.ok) throw new Error(`explorer ${res.status}`);
    await sleep(350);
    cache[key] = await res.json() as Node;
    writeFileSync(CACHE, JSON.stringify(cache));
    return cache[key];
  }
  throw new Error('explorer kept refusing');
}

// Lessons whose every mainstream continuation is a sibling's variation, set by hand to a well-known line of their own.
// Each move is still checked against the masters database (at least OVERRIDE_GAMES games), or the run fails.
const OVERRIDES: Record<string, string> = {
  // The modern Italian: castle, then d3 and c3, the slow build-up most masters play today.
  italian: 'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 d6 c3 a6 a4 Ba7 Re1 O-O',
  // The Samisch: f3 and Be3, the King's Indian line that is not one of this course's other lessons.
  'kings-indian': 'd4 Nf6 c4 g6 Nc3 Bg7 e4 d6 f3 O-O Be3 e5 d5 c6 Qd2 cxd5',
  // The Steinitz Defence's main line, after the lesson's moves.
  steinitz: 'e4 e5 Nf3 Nc6 Bb5 d6 d4 Bd7 Nc3 Nf6 O-O Be7 Re1 exd4 Nxd4 O-O',
};
const OVERRIDE_GAMES = 10;

async function checkedOverride(line: string): Promise<{ line: string; names: Record<number, string>; games: number }> {
  const game = new Chess();
  const ucis: string[] = [];
  const names: Record<number, string> = {};
  let lastName = '', games = Infinity;
  for (const san of line.split(' ')) {
    const node = await masters(ucis, 15);
    const m = game.move(san);
    // Matched by SAN: the explorer writes castling as king-takes-rook (e1h1), chess.js as e1g1.
    const seen = node.moves.find((x) => x.san === m.san);
    const uci = seen?.uci ?? m.from + m.to + (m.promotion ?? '');
    const n = seen ? seen.white + seen.draws + seen.black : 0;
    if (n < OVERRIDE_GAMES) throw new Error(`override ${line}: ${san} has only ${n} master games`);
    games = Math.min(games, n);
    ucis.push(uci);
    const after = await masters(ucis);
    if (after.opening && after.opening.name !== lastName) { names[ucis.length] = after.opening.name; lastName = after.opening.name; }
  }
  return { line: game.history().join(' '), names, games };
}

const out: Record<string, { line: string; names: Record<number, string>; games: number }> = {};
for (const course of PUZZLE_SUBJECTS.openings.courses) {
  for (const lesson of course.lessons) {
    if (!lesson.line) continue;
    if (OVERRIDES[lesson.id]) {
      if (!OVERRIDES[lesson.id].startsWith(lesson.line)) throw new Error(`override for ${lesson.id} does not start with the lesson's line`);
      out[lesson.id] = await checkedOverride(OVERRIDES[lesson.id]);
      console.log(`${course.id}/${lesson.id}: set by hand, ${out[lesson.id].line.split(' ').length} plies (thinnest step ${out[lesson.id].games} games)`);
      continue;
    }
    const own = lesson.line.split(/\s+/).length;
    // The siblings' own variations, as SAN prefixes this line must not grow into.
    const siblings = course.lessons.filter((l) => l.line && l.id !== lesson.id).map((l) => l.line!.split(/\s+/)).filter((s) => s.length > own);
    // Following a sibling's own moves is allowed for one move past this lesson's line (they often share it), not two.
    const entersSibling = (sans: string[]) => siblings.some((s) => sans.length > own + 1 && sans.every((m, i) => i >= s.length || s[i] === m) && sans.length <= s.length);
    // The siblings' names as the database spells them ("Winawer", "Smith-Morra"), less the generic words.
    const siblingNames = course.lessons.filter((l) => l.line && l.id !== lesson.id)
      .map((l) => l.title.toLowerCase().replace(/[^a-z' -]/g, ' ').split(/\s+/)
        .filter((w) => w.length >= 3 && !['the', 'variation', 'defence', 'defense', 'attack', 'gambit', 'system', 'game', 'opening'].includes(w)))
      .filter((words) => words.length);
    const game = new Chess();
    const ucis: string[] = [];
    for (const san of lesson.line.split(/\s+/)) { const m = game.move(san); ucis.push(m.from + m.to + (m.promotion ?? '')); }
    const names: Record<number, string> = {};
    let lastName = '';
    // Names along the lesson's own moves, then the extension.
    for (let ply = 1; ply <= ucis.length; ply++) {
      const node = await masters(ucis.slice(0, ply));
      if (node.opening && node.opening.name !== lastName) { names[ply] = node.opening.name; lastName = node.opening.name; }
    }
    // A sibling's name the lesson already carries at the end of its own line (it is that variation) is not avoided.
    const has = (name: string, words: string[]) => words.every((w) => name.includes(w));
    const ownName = lastName.toLowerCase();
    const namedAfterSibling = (name: string) => siblingNames.some((words) => has(name.toLowerCase(), words) && !has(ownName, words));
    let games = Infinity;
    // Moves ruled out at a position (by its moves so far): where the only move left was a rare one, the line steps
    // back one move and branches off there instead, so it stays in mainstream theory.
    const banned = new Map<string, Set<string>>();
    let backtracks = 0;
    while (ucis.length < MIN_PLIES) {
      const node = await masters(ucis);
      const played = game.history();
      const ruledOut = banned.get(ucis.join(',')) ?? new Set<string>();
      const total = node.moves.reduce((n, m) => n + m.white + m.draws + m.black, 0);
      let best: Node['moves'][number] | undefined;
      for (const m of [...node.moves].sort((a, b) => (b.white + b.draws + b.black) - (a.white + a.draws + a.black))) {
        if (m.white + m.draws + m.black < MIN_GAMES) break;
        if (ruledOut.has(m.uci) || entersSibling([...played, m.san])) continue;
        const next = await masters([...ucis, m.uci]);
        if (namedAfterSibling(next.opening?.name ?? '')) continue;
        best = m;
        break;
      }
      const n = best ? best.white + best.draws + best.black : 0;
      const rare = !best || n < total * 0.1;
      if (rare && ucis.length > own && backtracks < 4) {
        // Step back one move, rule it out there, and look again from that position.
        const undone = ucis.pop()!;
        game.undo();
        // The name taken at the undone move goes with it.
        for (const at of Object.keys(names)) if (Number(at) > ucis.length) delete names[Number(at)];
        lastName = Object.values(names).at(-1) ?? '';
        const at = ucis.join(',');
        banned.set(at, new Set([...(banned.get(at) ?? []), undone]));
        backtracks++;
        continue;
      }
      if (!best || n < MIN_GAMES) break;
      game.move(best.san);
      ucis.push(best.uci);
      games = Math.min(games, n);
      const after = await masters(ucis);
      if (after.opening && after.opening.name !== lastName) { names[ucis.length] = after.opening.name; lastName = after.opening.name; }
    }
    out[lesson.id] = { line: game.history().join(' '), names, games: Number.isFinite(games) ? games : -1 };
    console.log(`${course.id}/${lesson.id}: ${lesson.line.split(/\s+/).length} -> ${game.history().length} plies (thinnest step ${out[lesson.id].games} games)`);
  }
}
writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
console.log(`wrote ${Object.keys(out).length} lines to ${OUT}`);
