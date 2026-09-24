import { json, error } from '@sveltejs/kit';
import { writeFileSync, existsSync } from 'fs';
import { join } from 'path';
import { Chess } from 'chess.js';
import { dev } from '$app/environment';

// Dev-only: writes fixture files to disk, which only makes sense against a
// local checkout. The comment here used to be the ONLY thing enforcing
// that — nothing actually blocked this route in production, making it a
// live, unauthenticated, unbounded file-write endpoint on the public
// internet. Fail closed instead.

interface ReportBody {
  fen:            string;
  blunder_move:   string;
  best_move:      string;
  refutation_pv:  string[];
  eval_before:    number;
  eval_after:     number;
  note:           string;
  failure_class?: string;
  user_note?:     string;
  blunder_move_uci?: string;
  best_move_san?:    string;
}

function slugify(san: string, fen: string): string {
  const turn  = fen.trim().split(' ')[1] === 'b' ? 'black' : 'white';
  const move  = san.replace(/[^a-zA-Z0-9]/g, '');
  const stamp = Date.now().toString(36);
  return `reported_${turn}_${move}_${stamp}`;
}

export async function POST({ request }: { request: Request }) {
  if (!dev) throw error(404, 'Not found');

  let body: ReportBody;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { fen, blunder_move, best_move, refutation_pv, eval_before, eval_after, note, failure_class, user_note, blunder_move_uci, best_move_san } = body;

  if (!fen || !blunder_move || !best_move) {
    return json({ error: 'Missing required fields' }, { status: 400 });
  }

  // Compute blunderMoveUCI from SAN if not provided
  let resolvedBlunderUCI = blunder_move_uci ?? '';
  if (!resolvedBlunderUCI) {
    try {
      const chess = new Chess(fen);
      const result = chess.move(blunder_move);
      if (result) resolvedBlunderUCI = result.from + result.to + (result.promotion ?? '');
    } catch { /* leave empty */ }
  }

  const id = slugify(blunder_move, fen);

  const turn        = fen.trim().split(' ')[1] === 'b' ? 'Black' : 'White';
  const shortDesc   = user_note
    ? `${turn} ${blunder_move} — ${user_note}`
    : `${turn} ${blunder_move} — reported: ${failure_class ?? 'unknown'}`;

  const fixture = {
    id,
    description:          shortDesc,
    status:               'open',
    expectedFailureClass: failure_class ?? null,
    notes:                note || '',
    humanPlausibility: null,
    input: {
      fenBefore:       fen,
      blunderMoveUCI:  resolvedBlunderUCI,
      blunderMoveSAN:  blunder_move,
      bestMoveUCI:     best_move,
      bestMoveSAN:     best_move_san ?? best_move,
      refutationPV:    [best_move],
      playedLinePV:    [resolvedBlunderUCI, ...(refutation_pv ?? []).slice(0, 6)].filter(Boolean),
      evalBefore:      eval_before,
      evalAfter:       eval_after,
      blunderIsCapture: false,
    },
  };

  const fixturesDir = join(process.cwd(), 'src/lib/chess/fixtures');
  const filePath    = join(fixturesDir, `${id}.json`);

  if (!existsSync(fixturesDir)) {
    return json({ error: 'Fixtures directory not found' }, { status: 500 });
  }

  try {
    writeFileSync(filePath, JSON.stringify(fixture, null, 2) + '\n', 'utf8');
  } catch (err) {
    return json({ error: `Failed to write fixture: ${err}` }, { status: 500 });
  }

  console.log(`[report-blunder] wrote fixture → ${filePath}`);
  return json({ ok: true, id, path: filePath });
}
