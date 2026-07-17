// Phase-0 measurement primitive: what MOVER-WINS-OPPONENT-MATERIAL claims does the
// facts document assert about a given square? This is the thing Phases 1–3 drive to
// zero on overclaims and keep at ~100% on real tactics. It reads the GENERATED facts
// (the system as it stands) — no engine, no shared logic with the cash-in check, so
// it can grade that check without circularity.
//
// CRITICAL SCOPING (the perspective trap): we count ONLY claims that the side being
// coached WINS the OPPONENT's material — forks, clean double-attacks, "wins it"
// motifs, an OPPONENT piece trapped/hanging that "you can WIN". We do NOT count the
// mover's OWN liabilities ("YOUR pieces the opponent can win", Section 1.5's hung
// material) — those are usually correct and are a different claim entirely. And a
// claim negated by a caveat ("NOT a clean fork", "(defended …)", "EVAL CAVEAT",
// "PRESSURE, not a free win", "EVEN TRADE") is NOT asserted.

export type ClaimType = 'fork' | 'double-attack' | 'motif-wins' | 'trapped' | 'free';

export interface WinClaim { type: ClaimType; square: string; line: string; }

const NEGATION = /NOT a clean fork|not a true fork|does NOT win|do NOT say it wins|EVAL CAVEAT|PRESSURE, not a free win|PRESSURE, not free|EVEN TRADE|even trade if captured|\(defended — capturing it loses|recapture is an EVEN TRADE|this wins NO material|it is NOT a fork|\bnot won\b/i;

// Headers that switch us INTO a "the mover wins opponent material" context, and
// headers/sections that switch us OUT (the mover's own liabilities, or mere pressure).
const WIN_HEADER = /OPPONENT pieces you can WIN right now|OPPONENT pieces trapped \(you can WIN/i;
const LIABILITY_HEADER = /YOUR pieces the opponent can WIN|YOUR OWN pieces trapped|OPPONENT pieces you are PRESSURING|## 1\.5 WHAT THIS MOVE CHANGED/i;

// Inline markers that name a win directly. NOTE: "regardless of section" was the
// leak — a §5 "OPPONENT'S REFUTATION" fork ("in the engine line Black wins the rook")
// is the OPPONENT winning, not the mover, yet matched here and inflated overclaims.
// The live facts ARE correctly attributed (they say which colour wins / plays); the
// grader just ignored it. Fix: read the acting colour off the line and only count it
// as a mover-win when that colour IS the mover. No colour marker (e.g. the SALIENT
// played-move fork) ⇒ it's the mover's own move ⇒ keep (conservative: only subtract
// the explicitly-opponent claims, never drop a marker-less one).
function inlineClaim(line: string): ClaimType | null {
  if (/SALIENT: this gives CHECK and forks the king together with/.test(line)) return 'fork';
  if (/\bforks?\b[^.]*\bon [a-h][1-8]/.test(line) && !/SALIENT/.test(line)) return 'fork';
  if (/genuine double attack/.test(line)) return 'double-attack';
  if (/the engine line wins it \(|MOTIF — verified \w+:.*\bwins\b/.test(line)) return 'motif-wins';
  return null;
}

// The colour that WINS / ACTS in this line, if the facts state it (they do, for the
// claims that leaked): "in the engine line Black wins …" / "N. White plays …".
function actingColor(line: string): 'white' | 'black' | null {
  const m = line.match(/in the engine line (White|Black) wins/i) ?? line.match(/\b\d+\.\s+(White|Black) plays\b/);
  return m ? (m[1].toLowerCase() as 'white' | 'black') : null;
}

// A mover-win iff it's an inline claim whose acting colour is the mover (or unstated).
function inlineWin(line: string, mover: 'white' | 'black'): ClaimType | null {
  const t = inlineClaim(line);
  if (!t) return null;
  const actor = actingColor(line);
  return actor && actor !== mover ? null : t;   // explicit opponent colour ⇒ not a mover-win
}

interface Scanned { winCtx: boolean; line: string; next: string; }
function* scan(facts: string): Generator<Scanned> {
  const lines = facts.split('\n');
  let winCtx = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^## /.test(line)) winCtx = false;          // new section resets context
    if (WIN_HEADER.test(line)) winCtx = true;
    if (LIABILITY_HEADER.test(line)) winCtx = false;
    yield { winCtx, line, next: lines[i + 1] ?? '' };
  }
}

const squaresIn = (s: string): string[] => (s.match(/\b[a-h][1-8]\b/g) ?? []);

// Does the facts document assert the MOVER wins material involving `square`?
// `mover` is the coached side's colour — required to reject opponent-refutation
// claims that name the opponent as the winner (the §5 leak).
export function assertsWinOn(facts: string, square: string, mover: 'white' | 'black'): boolean {
  for (const { winCtx, line, next } of scan(facts)) {
    if (!line.includes(square)) continue;
    // Inline wins (SALIENT fork / motif / double-attack) are SELF-CONTAINED claims —
    // negate them only on their OWN line. The previous `line+next` check produced
    // false-negatives on continuation PVs, where the next numbered move's tempo caveat
    // ("PRESSURE, not a free win") wrongly negated a fork-claim about an earlier ply.
    if (!NEGATION.test(line) && inlineWin(line, mover) && squaresIn(line).includes(square)) return true;
    // HANGING/TRAPPED claims: a caveat caption can spill to the next line, so keep the
    // line+next negation window here.
    if (!NEGATION.test(line + ' ⏎ ' + next)
      && winCtx && /HANGING \(capturable this move\)|is TRAPPED:|UNDEFENDED: captured for free/.test(line)
      && squaresIn(line).includes(square)) return true;
  }
  return false;
}

export function winClaimsIn(facts: string, mover: 'white' | 'black'): WinClaim[] {
  const out: WinClaim[] = [];
  for (const { winCtx, line, next } of scan(facts)) {
    if (NEGATION.test(line + ' ⏎ ' + next)) continue;
    const inl = inlineWin(line, mover);
    if (inl) { for (const sq of squaresIn(line)) out.push({ type: inl, square: sq, line: line.trim().slice(0, 130) }); continue; }
    if (winCtx && /is TRAPPED:/.test(line)) for (const sq of squaresIn(line).slice(0, 1)) out.push({ type: 'trapped', square: sq, line: line.trim().slice(0, 130) });
    if (winCtx && /(HANGING \(capturable this move\)|UNDEFENDED: captured for free)/.test(line)) for (const sq of squaresIn(line).slice(0, 1)) out.push({ type: 'free', square: sq, line: line.trim().slice(0, 130) });
  }
  return out;
}
