// Skill scores: how a player handles the situations that decide games, each
// measured as a rate over many games and set against players at their rating.
//
// One costly move says little; a rate over thirty games says a lot. "You won
// 5 of the 11 games where you were winning" is a fact the player can check,
// and "players rated 1400–1600 win 68% of those" says whether it is a problem.
//
// Every number comes from the engine's score after each move (and the clock,
// when the site records it). The peer numbers come from the same code run
// over Lichess' public database (scripts/review/build-peers.mjs), so the
// player and their peers are measured the same way.
import type { Phase, Platform, RawGame, Speed } from './types';
import { winPercent } from './grade';

// ── Reading a game ─────────────────────────────────────────────────────────

/** A PGN header's value, or null. */
export function pgnHeader(pgn: string, name: string): string | null {
  const m = new RegExp(`\\[${name} "([^"]*)"\\]`).exec(pgn);
  return m ? m[1] : null;
}

/** Seconds left on the mover's clock after each ply, or null when the game has no clocks on every move. */
export function clocksOf(pgn: string, plies: number): number[] | null {
  const out: number[] = [];
  for (const m of pgn.matchAll(/\[%clk (\d+):(\d+):(\d+(?:\.\d+)?)\]/g)) out.push(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]));
  return out.length === plies && plies > 0 ? out : null;
}

/** Starting time in seconds from a TimeControl header ("180+2", "600"), or null for daily and untimed games. */
export function baseSeconds(timeControl: string | null): number | null {
  const m = /^(\d+)(?:\+(\d+))?$/.exec(timeControl ?? '');
  return m && Number(m[1]) > 0 ? Number(m[1]) : null;
}

/** The player's rating in the game, as the site reports it. */
export function ratingOf(pgn: string, color: 'w' | 'b'): number | null {
  const v = Number(pgnHeader(pgn, color === 'w' ? 'WhiteElo' : 'BlackElo'));
  return Number.isFinite(v) && v > 0 ? v : null;
}

// ── One game's numbers ─────────────────────────────────────────────────────

/** Win-percentage points lost: a blunder, as grade.ts classifies one. */
export const BLUNDER = 20;
/** A reply that gives back less than this kept the opponent's blunder punished. */
const KEPT = 10;
/** Winning, and losing, from the player's side. */
export const WINNING = 80;
export const LOSING = 20;
/** The opening is judged after this many plies (move 10 for both sides). */
const OPENING_PLIES = 20;
/** Time trouble: under this share of the starting clock. */
const TIME_TROUBLE = 0.1;

export type SpeedGroup = 'bullet' | 'blitz' | 'rapid';
export type Grader = 'lichess' | 'browser';

/** One game, reduced to counts. Kept short: these sit in localStorage for hundreds of games. */
export interface GameStats {
  /** The player's moves. */
  n: number;
  /** Blunders among them. */
  bl: number;
  /** The opponent's blunders, and how many the player kept (did not give straight back). */
  ch: number;
  pu: number;
  /** The player's winning chance after the opening, 0–100 (at the end, if the game was shorter). */
  op: number;
  /** The player's endgame moves, and blunders among them. */
  en: number;
  eb: number;
  /** Best and worst winning chance after the player's own moves. */
  hi: number;
  lo: number;
  /** Clocks: fell into time trouble (null when the game has no clocks), moves and blunders made in it. */
  tt: 0 | 1 | null;
  tn: number;
  tb: number;
  /** Lost on time. */
  to: 0 | 1;
  /** Rating, site and speed, to find the right peers. */
  r: number | null;
  /** Who graded it: Lichess' own analysis, or this review's engine in the browser. Peers are graded the same way. */
  g: Grader;
  pf: Platform | 'lichess-db';
  sp: SpeedGroup;
}

export interface StatsInput {
  color: 'w' | 'b';
  /** Who made the first ply: White, unless the game started from a set position. */
  first: 'w' | 'b';
  /** White-positive centipawns (mates folded in): before the first ply, then after every ply. */
  cps: number[];
  /** Phase after each ply. */
  phases: Phase[];
  /** Seconds on the mover's clock after each ply, or null. */
  clocks: number[] | null;
  base: number | null;
  timeout: boolean;
  rating: number | null;
  platform: GameStats['pf'];
  speed: SpeedGroup;
  grader: Grader;
}

export function speedGroup(speed: Speed | null | undefined): SpeedGroup {
  return speed === 'bullet' ? 'bullet' : speed === 'blitz' ? 'blitz' : 'rapid';
}

export function statsOf(i: StatsInput): GameStats {
  const pov = (cp: number) => winPercent(i.color === 'w' ? cp : -cp);
  const w = i.cps.map(pov); // the player's winning chance before the first ply, then after each
  const isMine = (ply: number) => (ply % 2 === 1) === (i.first === i.color); // ply is 1-based

  let n = 0, bl = 0, ch = 0, pu = 0, hi = 0, lo = 100, tn = 0, tb = 0, tt: 0 | 1 | null = i.clocks && i.base ? 0 : null;
  let en = 0, eb = 0;
  let theirBlunder = false;
  let myClock = i.base;
  for (let ply = 1; ply < w.length; ply++) {
    const before = w[ply - 1], after = w[ply];
    if (isMine(ply)) {
      const loss = Math.max(0, before - after);
      n++;
      if (loss >= BLUNDER) bl++;
      if (theirBlunder) { ch++; if (loss < KEPT) pu++; }
      theirBlunder = false;
      hi = Math.max(hi, after);
      lo = Math.min(lo, after);
      if (i.phases[ply - 1] === 'endgame') { en++; if (loss >= BLUNDER) eb++; }
      if (tt !== null && myClock !== null && myClock < i.base! * TIME_TROUBLE) {
        tt = 1; tn++;
        if (loss >= BLUNDER) tb++;
      }
      if (i.clocks) myClock = i.clocks[ply - 1];
    } else {
      // The opponent's loss is the player's gain.
      theirBlunder = after - before >= BLUNDER;
    }
  }
  return {
    n, bl, ch, pu,
    op: Math.round(w[Math.min(OPENING_PLIES, w.length - 1)]),
    en, eb,
    hi: Math.round(n ? hi : w[0]), lo: Math.round(n ? lo : w[0]),
    tt, tn, tb, to: i.timeout ? 1 : 0,
    r: i.rating, pf: i.platform, sp: i.speed, g: i.grader,
  };
}

// ── Peers ──────────────────────────────────────────────────────────────────

/** Sums over many games in one rating band and speed: what the peer file holds per cell. */
export interface Totals {
  games: number;
  n: number; bl: number;
  ch: number; pu: number;
  opN: number; opSum: number; opSq: number;
  /** Endgame moves and blunders, and games that reached an endgame. */
  en: number; eb: number; egGames: number;
  /** Games where the player was winning, and how many of those they won. */
  cvN: number; cvW: number;
  /** Games where the player was losing, and how many of those they did not lose. */
  dfN: number; dfS: number;
  /** Games with clocks, and how many of those reached time trouble. */
  ttN: number; tt: number;
}

export type Result = 'win' | 'draw' | 'loss';

export function emptyTotals(): Totals {
  return { games: 0, n: 0, bl: 0, ch: 0, pu: 0, opN: 0, opSum: 0, opSq: 0, en: 0, eb: 0, egGames: 0, cvN: 0, cvW: 0, dfN: 0, dfS: 0, ttN: 0, tt: 0 };
}

export function addGame(t: Totals, s: GameStats, result: Result): Totals {
  t.games++;
  t.n += s.n; t.bl += s.bl;
  t.ch += s.ch; t.pu += s.pu;
  t.opN++; t.opSum += s.op; t.opSq += s.op * s.op;
  if (s.en) { t.egGames++; t.en += s.en; t.eb += s.eb; }
  if (s.hi >= WINNING) { t.cvN++; if (result === 'win') t.cvW++; }
  if (s.lo <= LOSING) { t.dfN++; if (result !== 'loss') t.dfS++; }
  if (s.tt !== null) { t.ttN++; t.tt += s.tt; }
  return t;
}

export interface PeerSet {
  /** Where the games came from, for the footnote. */
  source: string;
  /** "blitz:1400" → sums for Lichess players rated 1400–1599 in blitz. */
  cells: Record<string, Totals>;
}

/** A baseline for each grader: the same games score differently under a deeper search. */
export type PeerFile = Record<Grader, PeerSet>;

export const BAND = 200;
const MIN_BAND = 600, MAX_BAND = 2600;

/**
 * A rating on Lichess' scale. Chess.com's ratings run lower, most of all at the
 * bottom; this is a rough fit to published comparisons (1000 → about 1400,
 * 2000 → about 2150), good enough to pick a 200-point band.
 */
export function lichessScale(rating: number, platform: GameStats['pf']): number {
  return platform === 'chesscom' ? Math.round(0.75 * rating + 650) : rating;
}

export function bandOf(rating: number): number {
  return Math.max(MIN_BAND, Math.min(MAX_BAND, Math.floor(rating / BAND) * BAND));
}

/** The peer cell for a game, falling back to the nearest band with enough games. */
export function peerCell(peers: PeerFile, s: Pick<GameStats, 'r' | 'pf' | 'sp' | 'g'>, typical: number): Totals | null {
  const cells = peers[s.g]?.cells ?? {};
  const band = bandOf(lichessScale(s.r ?? typical, s.pf));
  for (let d = 0; d <= 3; d++) {
    for (const b of d ? [band - d * BAND, band + d * BAND] : [band]) {
      const cell = cells[`${s.sp}:${b}`];
      if (cell && cell.games >= 200) return cell;
    }
  }
  return null;
}

// ── The scores ─────────────────────────────────────────────────────────────

export type SkillId = 'convert' | 'blunders' | 'punish' | 'opening' | 'endgame' | 'defend' | 'time';
export const SKILL_LABELS: Record<SkillId, string> = {
  convert: 'Winning won games',
  blunders: 'Avoiding blunders',
  punish: 'Punishing mistakes',
  opening: 'Opening',
  endgame: 'Endgames',
  defend: 'Saving bad positions',
  time: 'Time management',
};
export type Verdict = 'strength' | 'normal' | 'weakness' | 'unknown';

export interface Skill {
  id: SkillId;
  label: string;
  /** What it measures, in one plain sentence. */
  measures: string;
  /** The player's number and their peers', already as text ("45%", "1 in 18 moves"). */
  you: string;
  peers: string;
  /** The finding in one sentence, with the counts behind it. */
  line: string;
  verdict: Verdict;
  /** How far from peers, in standard errors; negative is worse. Sorts the weaknesses. */
  z: number;
  /** The two numbers to draw side by side, in one unit, or null when there is nothing to compare yet. */
  chart: SkillChart | null;
}

/**
 * A skill as two numbers for a chart, always framed so that more is better (a longer bar never means worse): time
 * trouble becomes the games that kept enough time, a blunder rate becomes moves per blunder.
 */
export interface SkillChart {
  you: number;
  peers: number;
  /** What the numbers are, in words ("Games you kept enough time"). */
  measure: string;
  unit: '%' | 'moves';
  /** The player's number is a floor: no blunder yet in all their moves. */
  atLeast?: boolean;
}
const chartOf = (you: number, peers: number, measure: string, unit: SkillChart['unit'], atLeast = false): SkillChart =>
  ({ you: Math.round(you * 10) / 10, peers: Math.round(peers * 10) / 10, measure, unit, ...(atLeast ? { atLeast } : {}) });

export interface SkillReport {
  games: number;
  skills: Skill[];
  /** "players rated 1400–1600 in blitz", or a general phrase when the games span several. */
  peerLabel: string;
  /** The rating the peers were matched on, on the player's own site's scale. */
  rating: number | null;
}

/** How far from the peers counts as a real difference, in standard errors. */
const SIGNIFICANT = 1.64;

const pct = (x: number) => `${Math.round(x * 100)}%`;
const share = (k: number, n: number) => (n ? k / n : 0);
const verdictOf = (z: number, enough: boolean): Verdict => (!enough ? 'unknown' : z <= -SIGNIFICANT ? 'weakness' : z >= SIGNIFICANT ? 'strength' : 'normal');
const every = (b: number, n: number) => (b ? `1 in ${Math.round(n / b)} moves` : 'none');
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The rating most of the games were played at, on the player's site's scale. */
function typicalRating(games: GameStats[]): number | null {
  const rs = games.map((g) => g.r).filter((r): r is number => r !== null).sort((a, b) => a - b);
  return rs.length ? rs[Math.floor(rs.length / 2)] : null;
}

function peerLabelOf(games: GameStats[], rating: number | null): string {
  const speeds = new Map<SpeedGroup, number>();
  for (const g of games) speeds.set(g.sp, (speeds.get(g.sp) ?? 0) + 1);
  const [top] = [...speeds.entries()].sort((a, b) => b[1] - a[1]);
  if (rating === null) return 'players at your level';
  const mostly = top && top[1] >= games.length * 0.8 ? ` in ${top[0]}` : '';
  // Past either end of the peer data, the peers are the end band, and the label says so rather than naming a band the
  // comparison did not use. Shown on the player's own site's scale (Chess.com's is mapped, see lichessScale).
  const chesscom = games.filter((g) => g.pf === 'chesscom').length > games.length / 2;
  const onSite = (lichess: number) => Math.round((chesscom ? (lichess - 650) / 0.75 : lichess) / 100) * 100;
  const scaled = lichessScale(rating, chesscom ? 'chesscom' : 'lichess');
  if (scaled >= MAX_BAND + BAND) return `players rated ${onSite(MAX_BAND)}+${mostly}`;
  if (scaled < MIN_BAND) return `players rated under ${onSite(MIN_BAND + BAND)}${mostly}`;
  const lo = Math.floor(rating / 100) * 100 - 100, hi = lo + 200;
  return `players rated ${lo}–${hi}${mostly}`;
}

/**
 * Score a player's games against their peers. Each game is set against the
 * peers for its own speed and rating, so a mix of blitz and rapid is compared
 * fairly. Games with no stats (graded before this existed) are left out.
 */
export function skillReport(games: Array<{ s: GameStats; result: Result }>, peers: PeerFile): SkillReport {
  const stats = games.map((g) => g.s);
  const typical = typicalRating(stats);
  const me = emptyTotals();
  // What the peers would score on the same games: their rate, cell by cell, times this player's exposure.
  let eBl = 0, eDf = 0, eDfV = 0, eCv = 0, eCvV = 0, ePu = 0, ePuV = 0, eTt = 0, eTtV = 0;
  let opDiff = 0, opVar = 0, eEb = 0;
  let peerBlRate = 0, peerOp = 0;
  let to = 0;
  for (const { s, result } of games) {
    addGame(me, s, result);
    to += s.to;
    const cell = peerCell(peers, s, typical ?? 1500);
    if (!cell) continue;
    const blRate = share(cell.bl, cell.n);
    eBl += s.n * blRate;
    peerBlRate += s.n * blRate;
    const pPu = share(cell.pu, cell.ch);
    ePu += s.ch * pPu; ePuV += s.ch * pPu * (1 - pPu);
    if (s.hi >= WINNING) { const p = share(cell.cvW, cell.cvN); eCv += p; eCvV += p * (1 - p); }
    if (s.lo <= LOSING) { const p = share(cell.dfS, cell.dfN); eDf += p; eDfV += p * (1 - p); }
    if (s.tt !== null) { const p = share(cell.tt, cell.ttN); eTt += p; eTtV += p * (1 - p); }
    const opMean = cell.opSum / cell.opN, opSd2 = cell.opSq / cell.opN - opMean * opMean;
    opDiff += s.op - opMean; opVar += opSd2; peerOp += opMean;
    eEb += s.en * share(cell.eb, cell.en);
  }
  const z = (diff: number, variance: number) => (variance > 0 ? diff / Math.sqrt(variance) : 0);
  const label = peerLabelOf(stats, typical);
  const skills: Skill[] = [];

  {
    const won = me.cvW, of = me.cvN;
    const p = of ? eCv / of : 0;
    skills.push({
      id: 'convert', label: SKILL_LABELS.convert,
      measures: 'When you get a winning position, how often you go on to win.',
      you: of ? pct(won / of) : '–', peers: of ? pct(p) : '–',
      line: of
        ? `You were winning in ${plural(of, 'game')} and won ${won} of them. ${cap(label)} win ${pct(p)}.`
        : 'You were not clearly winning in any of these games yet.',
      verdict: verdictOf(z(won - eCv, eCvV), of >= 5), z: z(won - eCv, eCvV),
      chart: of ? chartOf((100 * won) / of, 100 * p, 'Winning positions you went on to win', '%') : null,
    });
  }
  {
    const peerRate = me.n ? peerBlRate / me.n : 0;
    // Blunders bunch up (one bad game brings several), so the spread is wider than a plain count's.
    const zb = eBl > 0 ? (eBl - me.bl) / Math.sqrt(2 * eBl) : 0;
    skills.push({
      id: 'blunders', label: SKILL_LABELS.blunders,
      measures: 'How often one of your moves throws away a big part of your chances.',
      you: every(me.bl, me.n), peers: peerRate ? `1 in ${Math.round(1 / peerRate)} moves` : '–',
      line: `You blundered ${plural(me.bl, 'time')} in ${me.n} moves: ${me.bl ? `about one move in ${Math.round(me.n / me.bl)}` : 'not once'}. ${cap(label)} blunder about one move in ${peerRate ? Math.round(1 / peerRate) : '–'}.`,
      verdict: verdictOf(zb, me.n >= 150), z: zb,
      chart: me.n && peerRate ? chartOf(me.bl ? me.n / me.bl : me.n, 1 / peerRate, 'Moves you play, on average, per blunder', 'moves', !me.bl) : null,
    });
  }
  {
    const p = me.ch ? ePu / me.ch : 0;
    skills.push({
      id: 'punish', label: SKILL_LABELS.punish,
      measures: 'When your opponent blunders, how often your next move keeps what they gave you.',
      you: me.ch ? pct(me.pu / me.ch) : '–', peers: me.ch ? pct(p) : '–',
      line: me.ch
        ? `Your opponents blundered ${plural(me.ch, 'time')}, and you made them pay ${me.pu} ${me.pu === 1 ? 'time' : 'times'}. ${cap(label)} do ${pct(p)} of the time.`
        : 'Your opponents have not blundered in these games yet.',
      verdict: verdictOf(z(me.pu - ePu, ePuV), me.ch >= 6), z: z(me.pu - ePu, ePuV),
      chart: me.ch ? chartOf((100 * me.pu) / me.ch, 100 * p, 'Opponent blunders you made them pay for', '%') : null,
    });
  }
  {
    const mine = me.opN ? me.opSum / me.opN : 50, theirs = me.opN ? peerOp / me.opN : 50;
    skills.push({
      id: 'opening', label: SKILL_LABELS.opening,
      measures: 'Your chances after the first ten moves: 50% is level, more is an edge.',
      you: `${Math.round(mine)}%`, peers: `${Math.round(theirs)}%`,
      line: `After ten moves your winning chance averages ${Math.round(mine)}%. ${cap(label)} average ${Math.round(theirs)}%.`,
      verdict: verdictOf(z(opDiff, opVar), me.opN >= 10), z: z(opDiff, opVar),
      chart: me.opN ? chartOf(mine, theirs, 'Your winning chance after ten moves', '%') : null,
    });
  }
  {
    const peerRate = me.en ? eEb / me.en : 0;
    const zb = eEb > 0 ? (eEb - me.eb) / Math.sqrt(2 * eEb) : 0;
    skills.push({
      id: 'endgame', label: SKILL_LABELS.endgame,
      measures: 'How often you blunder once most pieces are off the board.',
      you: me.en ? every(me.eb, me.en) : '–', peers: peerRate ? `1 in ${Math.round(1 / peerRate)} moves` : '–',
      line: me.egGames
        ? `${plural(me.egGames, 'game')} reached an endgame. You blundered ${plural(me.eb, 'time')} in ${me.en} endgame moves. ${cap(label)} blunder about one endgame move in ${peerRate ? Math.round(1 / peerRate) : '–'}.`
        : 'None of these games reached an endgame.',
      verdict: verdictOf(zb, me.en >= 60), z: zb,
      chart: me.en && peerRate ? chartOf(me.eb ? me.en / me.eb : me.en, 1 / peerRate, 'Endgame moves, on average, per blunder', 'moves', !me.eb) : null,
    });
  }
  {
    const p = me.dfN ? eDf / me.dfN : 0;
    skills.push({
      id: 'defend', label: SKILL_LABELS.defend,
      measures: 'When you are losing, how often you still save the game.',
      you: me.dfN ? pct(me.dfS / me.dfN) : '–', peers: me.dfN ? pct(p) : '–',
      line: me.dfN
        ? `You were losing in ${plural(me.dfN, 'game')} and saved ${me.dfS}. ${cap(label)} save ${pct(p)}.`
        : 'You were not clearly losing in any of these games.',
      verdict: verdictOf(z(me.dfS - eDf, eDfV), me.dfN >= 5), z: z(me.dfS - eDf, eDfV),
      chart: me.dfN ? chartOf((100 * me.dfS) / me.dfN, 100 * p, 'Lost positions you still saved', '%') : null,
    });
  }
  {
    const p = me.ttN ? eTt / me.ttN : 0;
    // Fewer games in time trouble is better, so the sign flips.
    const zt = z(eTt - me.tt, eTtV);
    const blunderTT = me.tt && stats.reduce((a, s) => a + s.tn, 0);
    const tb = stats.reduce((a, s) => a + s.tb, 0);
    skills.push({
      id: 'time', label: SKILL_LABELS.time,
      measures: 'How often you end up with less than a tenth of your clock left.',
      you: me.ttN ? pct(me.tt / me.ttN) : '–', peers: me.ttN ? pct(p) : '–',
      line: me.ttN
        ? `You got into time trouble in ${me.tt} of ${plural(me.ttN, 'game')}${to ? ` and lost ${plural(to, 'game')} on time` : ''}. ${cap(label)} do in ${pct(p)}.${blunderTT && tb ? ` ${tb} of your blunders came with under a tenth of your clock left.` : ''}`
        : 'These games have no clock times.',
      verdict: verdictOf(zt, me.ttN >= 10), z: zt,
      chart: me.ttN ? chartOf(100 - (100 * me.tt) / me.ttN, 100 - 100 * p, 'Games you finished with enough time', '%') : null,
    });
  }

  return { games: games.length, skills, peerLabel: label, rating: typical };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The skills worth working on, worst first: real weaknesses only. */
export function weaknesses(report: SkillReport): Skill[] {
  return report.skills.filter((s) => s.verdict === 'weakness').sort((a, b) => a.z - b.z);
}

/** The weakest skill with enough games behind it, even if not clearly below peers: what to look at first. */
export function weakest(report: SkillReport): Skill | null {
  return [...report.skills].filter((s) => s.verdict !== 'unknown').sort((a, b) => a.z - b.z)[0] ?? null;
}

// ── From a reviewed game ───────────────────────────────────────────────────

/**
 * The stats for one of the player's games on Lichess or Chess.com, from the
 * engine's score after every ply. Games against Maia here have no rating to
 * find peers by, so they have none.
 */
export function statsForGame(
  game: Pick<RawGame, 'pgn' | 'platform' | 'speed' | 'termination'>,
  grader: Grader,
  color: 'w' | 'b',
  result: Result,
  cps: number[],
  phases: Phase[],
  first: 'w' | 'b',
): GameStats | undefined {
  if (game.platform === 'maia' || phases.length === 0 || cps.length !== phases.length + 1) return undefined;
  return statsOf({
    color, first, cps, phases,
    clocks: clocksOf(game.pgn, phases.length),
    base: baseSeconds(pgnHeader(game.pgn, 'TimeControl')),
    timeout: game.termination === 'timeout' && result === 'loss',
    rating: ratingOf(game.pgn, color),
    platform: game.platform,
    speed: speedGroup(game.speed),
    grader,
  });
}
