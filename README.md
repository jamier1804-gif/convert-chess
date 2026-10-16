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
# Lucena practice positions

The feature-flagged Lucena free-play mode reads only rows in
`practice_positions` where `approved = true`. Regenerate its candidate set with:

```bash
npm run generate-lucena-practice
```

The generator queries the Lichess tablebase, writes the roughly 40 review
candidates to `content/practice/lucena.json`, and writes the idempotent database
seed to `supabase/lucena_practice_positions_seed.sql`. Apply the migration and
seed, review positions by hand, then set `approved = true` only for accepted
rows. Set `LUCENA_PRACTICE_ENABLED=1` on Render when the reviewed pool contains
at least five positions. Tablebase results are cached locally during generation
and in `practice_tablebase_cache` at runtime.

# Endgame level ladder and exams

The ladder (`src/lib/levels.ts`) runs 1000 → 2000+. Each level lists its skills
and the lessons that teach them. A level with `examLive: true` has an exam:
10 positions dealt from approved `practice_positions` rows (see `examPlan`),
played against a tablebase opponent at `/levels/<level>/exam`. 8/10 passes and
10/10 is gold. Grading is server-side (`/api/levels/exam/<id>/turn`); results
live in `level_exams` and the best per level in `level_progress`. Guests'
exams are claimed onto their account when they sign in.

Exam positions for 1600 (Lucena + Philidor) are generated with
`npm run generate-exam-positions`, which writes
`supabase/exam_1600_positions_seed.sql` (idempotent, approved = false). Approve
them at `/admin/positions` (needs `ADMIN_EMAILS`). An exam needs at least 5
approved positions per theme; more lets a retry use different positions.

