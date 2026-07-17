/**
 * sort-puzzles.mjs
 *
 * Uses Claude to classify raw puzzles into levels based on a taxonomy file.
 * Puzzles are sent in batches to minimize API calls.
 *
 * USAGE:
 *   node scripts/sort-puzzles.mjs --puzzles raw-puzzles.json --taxonomy scripts/taxonomies/bishop-endgames.json
 *
 * OPTIONS:
 *   --puzzles    Path to JSON file containing raw Drill[] objects (from pull-puzzles.mjs output)
 *   --taxonomy   Path to taxonomy JSON file defining levels and concepts
 *   --batch      Puzzles per API call (default: 8)
 *   --out        Output directory for generated .ts files (default: src/lib/data/drills/sorted/)
 *
 * SETUP:
 *   1. Export puzzles from pull-puzzles.mjs as JSON (redirect stdout to a .json file)
 *   2. Set ANTHROPIC_API_KEY environment variable
 *   3. Run this script
 *
 * The output is one .ts file per level, containing only the drills Claude matched to that level.
 * Drills Claude couldn't confidently classify go into an _unmatched.ts file for manual review.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import Anthropic from '@anthropic-ai/sdk';

// ── Parse args ────────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
const get = (flag, def) => { const i = args.indexOf(flag); return i !== -1 ? args[i + 1] : def; };

const PUZZLES_FILE  = get('--puzzles', null);
const TAXONOMY_FILE = get('--taxonomy', null);
const BATCH_SIZE    = parseInt(get('--batch', '8'));
const OUT_DIR       = get('--out', 'src/lib/data/drills/sorted');

if (!PUZZLES_FILE || !TAXONOMY_FILE) {
  console.error('Usage: node scripts/sort-puzzles.mjs --puzzles raw.json --taxonomy scripts/taxonomies/bishop-endgames.json');
  process.exit(1);
}

if (!process.env.ANTHROPIC_API_KEY) {
  console.error('Error: ANTHROPIC_API_KEY environment variable not set');
  process.exit(1);
}

// ── Load inputs ───────────────────────────────────────────────────────────────

const puzzlesRaw = readFileSync(PUZZLES_FILE, 'utf8');
// Handle both raw JSON arrays and TypeScript export files
const jsonMatch = puzzlesRaw.match(/\[[\s\S]*\]/);
if (!jsonMatch) { console.error('Could not find a JSON array in puzzles file'); process.exit(1); }

let puzzles;
try {
  puzzles = JSON.parse(jsonMatch[0]);
} catch (e) {
  console.error('Failed to parse puzzles JSON:', e.message);
  process.exit(1);
}

const taxonomy = JSON.parse(readFileSync(TAXONOMY_FILE, 'utf8'));

console.log(`Loaded ${puzzles.length} puzzles`);
console.log(`Taxonomy: ${taxonomy.course} — ${taxonomy.levels.length} levels`);
console.log(`Batch size: ${BATCH_SIZE} puzzles per API call\n`);

// ── Build Claude prompt ───────────────────────────────────────────────────────

const client = new Anthropic();

const SYSTEM_PROMPT = `You are a chess coach classifying chess endgame puzzles into pedagogical levels for a chess learning app.

You will receive batches of chess puzzles. Each puzzle has:
- An ID
- A FEN position (the starting position the student sees)
- A sequence of moves (the solution in SAN notation)
- Orientation (which side the student plays)

For each puzzle, analyze the position and solution moves to determine which level it belongs to based on the taxonomy provided.

Rules:
- Base your classification on what chess concept the puzzle is actually teaching, not just surface keywords
- If a puzzle clearly belongs to a level, assign it with high confidence
- If a puzzle doesn't fit any level well, mark it as "unmatched"
- Be conservative — it's better to mark something unmatched than to force a bad fit
- Return ONLY valid JSON, no explanation text outside the JSON`;

function buildUserPrompt(batch, taxonomy) {
  const levelDescriptions = taxonomy.levels.map(l =>
    `  "${l.id}" — ${l.name}:\n${l.concepts.map(c => `    • ${c}`).join('\n')}`
  ).join('\n\n');

  const puzzleDescriptions = batch.map(p => {
    const moves = p.steps.map(s => s.move).join(', ');
    return `  { "id": "${p.id}", "fen": "${p.fen}", "orientation": "${p.orientation || 'white'}", "moves": "${moves}" }`;
  }).join('\n');

  return `Taxonomy for course "${taxonomy.course}":

${levelDescriptions}

Classify these puzzles:
[
${puzzleDescriptions}
]

Return JSON in this exact format:
{
  "classifications": [
    { "id": "puzzle-id", "level": "level-id", "confidence": "high|medium|low", "reason": "one sentence" },
    { "id": "puzzle-id", "level": "unmatched", "confidence": "low", "reason": "why it doesn't fit" }
  ]
}`;
}

// ── Classify puzzles in batches ────────────────────────────────────────────────

const results = new Map(); // level id → Drill[]
taxonomy.levels.forEach(l => results.set(l.id, []));
results.set('unmatched', []);

const puzzleMap = new Map(puzzles.map(p => [p.id, p]));

let totalClassified = 0;
const batches = [];
for (let i = 0; i < puzzles.length; i += BATCH_SIZE) {
  batches.push(puzzles.slice(i, i + BATCH_SIZE));
}

console.log(`Processing ${batches.length} batches...\n`);

for (let i = 0; i < batches.length; i++) {
  const batch = batches[i];
  console.log(`Batch ${i + 1}/${batches.length} (${batch.length} puzzles)...`);

  let response;
  try {
    response = await client.messages.create({
      model: 'claude-haiku-4-5',  // Haiku is fast and cheap for classification
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: buildUserPrompt(batch, taxonomy) }]
    });
  } catch (err) {
    console.error(`  API error on batch ${i + 1}:`, err.message);
    // Put all puzzles in unmatched on error
    batch.forEach(p => results.get('unmatched').push(p));
    continue;
  }

  const text = response.content.find(b => b.type === 'text')?.text ?? '';

  let parsed;
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No JSON found in response');
    parsed = JSON.parse(jsonMatch[0]);
  } catch (err) {
    console.error(`  Failed to parse response for batch ${i + 1}:`, err.message);
    batch.forEach(p => results.get('unmatched').push(p));
    continue;
  }

  for (const c of parsed.classifications ?? []) {
    const puzzle = puzzleMap.get(c.id);
    if (!puzzle) continue;

    const targetLevel = (c.confidence === 'low' || !results.has(c.level))
      ? 'unmatched'
      : c.level;

    results.get(targetLevel).push(puzzle);

    const icon = targetLevel === 'unmatched' ? '?' : '✓';
    console.log(`  ${icon} ${c.id} → ${targetLevel} (${c.confidence}) — ${c.reason}`);
    totalClassified++;
  }
}

// ── Write output files ────────────────────────────────────────────────────────

if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });

function drillToTs(drill) {
  return JSON.stringify(drill, null, 2)
    .replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:') // unquote keys
    .replace(/"/g, "'");                              // single quotes
}

for (const [levelId, drills] of results) {
  if (drills.length === 0) continue;

  const level = taxonomy.levels.find(l => l.id === levelId);
  const varName = levelId === 'unmatched'
    ? 'unmatchedDrills'
    : `${taxonomy.course.replace(/-([a-z])/g, (_, c) => c.toUpperCase())}${levelId.replace('level-', 'L')}Drills`;

  const comment = levelId === 'unmatched'
    ? '// These puzzles could not be confidently classified — review manually'
    : `// ${level?.name ?? levelId} — ${drills.length} drills\n// TODO: fill in name, failMessage, concept for each drill`;

  const content = `import type { Drill } from '$lib/types';

${comment}

export const ${varName}: Drill[] = ${JSON.stringify(drills, null, 2)
    .replace(/"([a-zA-Z_][a-zA-Z0-9_]*)":/g, '$1:')
    .replace(/"/g, "'")};
`;

  const filename = `${OUT_DIR}/${levelId === 'unmatched' ? '_unmatched' : levelId}.ts`;
  writeFileSync(filename, content);
  console.log(`\nWrote ${drills.length} drills → ${filename}`);
}

// ── Summary ───────────────────────────────────────────────────────────────────

console.log('\n── Summary ─────────────────────────────────────────');
for (const [levelId, drills] of results) {
  if (drills.length > 0) {
    const label = levelId === 'unmatched' ? '? unmatched' : `✓ ${levelId}`;
    console.log(`  ${label}: ${drills.length} drills`);
  }
}
console.log(`  Total classified: ${totalClassified}/${puzzles.length}`);
console.log('\nNext steps:');
console.log('  1. Review _unmatched.ts and manually assign those drills');
console.log('  2. Fill in name, failMessage, and concept for each drill');
console.log('  3. Move files to src/lib/data/drills/ and import into your course');
