# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
npx sv create --template minimal --no-types --install npm .
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.
# Endgame levels and practice positions

Levels are configured in `src/lib/levels.ts`. Level 5 (Lucena + Philidor) is
the first with content. Its play-out positions live in `practice_positions`,
and learners are only ever served rows where `approved = true`.

Regenerate the Level 5 candidates with:

```bash
npm run generate-level5-practice            # JSON + SQL seed only
npm run generate-level5-practice -- --write # also upsert into Supabase
```

The generator builds textbook Lucena and Philidor setups, varies them by file,
rank, side to move, mirroring and colour, and keeps a position only if the
Lichess tablebase agrees with the theme and the technique is actually needed
(see the header of `scripts/generate-level5.ts`). It writes
`content/practice/level5.json` and the idempotent seed
`supabase/level5_practice_positions_seed.sql`. Re-running never duplicates rows
and never changes an existing approval. Review the candidates at
`/admin/positions` (needs `ADMIN_EMAILS`). Tablebase results are cached locally
during generation and in `practice_tablebase_cache` at runtime.

Flags (Render env, read at runtime):

- `LEVELS_ENABLED` (default on): levels and practice play-outs.
- `REPORT_ENABLED` (default off): the username scan and `/report` pages. While
  it is off they are hidden and return 404, but nothing is deleted.
