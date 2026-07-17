# Deploying to Render (so you can use it on your phone)

This app runs a **native Stockfish engine** server-side for the coach, so it needs
a real Node host — not Netlify/Vercel serverless. Render's free tier works and
needs no credit card. Once deployed you get a `https://…onrender.com` URL you can
open on your phone (over cellular or any WiFi).

Everything is already wired:
- `svelte.config.js` uses `adapter-node` (a normal Node server).
- `render.yaml` describes the service (build/start commands + env vars).
- `scripts/fetch-stockfish.sh` downloads the Linux Stockfish binary during the
  build (your Mac keeps using its own Homebrew Stockfish locally).

---

## Step 1 — Put the code on GitHub (one-time)

Render deploys from a Git repo. This project isn't in git yet:

```bash
cd /Users/999jammy/convert-chess
git init
git add .
git commit -m "Initial commit"
```

Then create a repo and push. With the GitHub CLI (`gh`):

```bash
gh repo create convert-chess --private --source=. --push
```

…or make an empty repo at github.com/new and:

```bash
git remote add origin https://github.com/<you>/convert-chess.git
git branch -M main
git push -u origin main
```

> Your secrets are safe: `.env` is gitignored, so no keys get pushed.
> A **private** repo is recommended.

## Step 2 — Create the service on Render

1. Sign up at https://render.com (log in with GitHub).
2. **New +** → **Blueprint**.
3. Pick your `convert-chess` repo. Render reads `render.yaml` and proposes one
   web service. Click **Apply**.
4. It will ask you to fill the `sync: false` env vars — these are the secrets.
   Copy each value from your local `.env`:
   - `ANTHROPIC_API_KEY`
   - `OPENAI_API_KEY`
   - `PUBLIC_SUPABASE_URL`
   - `PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `PUBLIC_SENTRY_DSN`
   - `SENTRY_DSN`
   - `SCORE_SESSION_SECRET`
   - `ORIGIN` — leave blank for now (set it in Step 3).

   (To see your local values: `cat .env`. Don't paste them anywhere public.)
5. Click **Deploy**. The first build takes a few minutes (it installs deps,
   builds, and downloads Stockfish). Watch the log — it should end with
   `✓ Stockfish ready at ./bin/stockfish` and the server starting.

## Step 3 — Set ORIGIN, then open on your phone

1. After the first deploy, copy your URL (e.g. `https://convert-chess.onrender.com`).
2. In Render: your service → **Environment** → set `ORIGIN` to that exact URL
   (no trailing slash) → **Save** (it redeploys). This lets the coach's POST
   requests through (adapter-node CSRF).
3. Open the URL on your phone. Done — the blunder analysis runs in your phone's
   browser, and the coach runs on Render.

---

## Good to know (free tier)

- **Sleeps after ~15 min idle.** The first request after that takes ~30–60s to
  wake up, then it's normal. Upgrade to a paid instance ($7/mo) to keep it awake.
- **Limited CPU.** Stockfish analysis is slower than on your Mac, so the coach's
  engine grounding searches a bit shallower under the 5s timeout. It still works;
  a paid instance makes it noticeably sharper.
- **`STOCKFISH_POOL_SIZE=1`** keeps memory within the 512MB free limit. Raise it
  only on a bigger plan.

## Troubleshooting

- **Build fails at the Stockfish step** → the release URL changed or the host CPU
  is older. Add an env var `SF_ARCH=x86-64` (most compatible) and redeploy.
- **Runtime "Illegal instruction"** → same fix: `SF_ARCH=x86-64`. For more speed
  on a capable host, try `SF_ARCH=x86-64-avx2`.
- **Coach says it can't analyze / 403 on chat** → `ORIGIN` is unset or wrong
  (Step 3). It must match your live URL exactly.
- **"SUPABASE_SERVICE_ROLE_KEY is not exported" at build** → that secret wasn't
  set before the build; add it in Environment and redeploy. (`$env/static/*` vars
  are baked in at build time.)

## Alternative: Fly.io

Fly deploys local source directly (no GitHub needed) but uses Docker and asks for
a card. If you'd rather use Fly, say so and I'll add a `Dockerfile` + `fly.toml`.
