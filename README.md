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
