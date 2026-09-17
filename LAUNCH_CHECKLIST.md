# Launch readiness checklist

Source: 2026-09-17 site review (checkout, entitlements, security, positioning). Grouped by priority — work top to bottom, doesn't need to happen in one session.

## P0 — money/trust blockers (before accepting any real payment)

- [x] **Git state**: everything committed locally on `master` (`65e8be2`) — Convert It, Mate Rush, Endgame Rush, import/diagnosis, skill training, arcade leaderboard, chess-coach removal all now in history. Pushed to private GitHub remote `jamier1804-gif/convert-chess`.
- [ ] **Checkout not configured**: `render.yaml` and `DEPLOY.md` now declare/document the 5 Lemon Squeezy env vars, but you still need to actually create the Lemon Squeezy store/product/webhook and fill in real values (in Render's dashboard, and locally in `.env` for testing) — see "Setting up Lemon Squeezy" in DEPLOY.md.
- [x] **Free-tier limit not enforced**: fixed in all 5 modes (Puzzle Rush/`TimeTrial.svelte`, Hold the Draw, Mate Rush, Convert It, Safe or Blunder) — the `/api/arcade/session` quota check is now awaited before gameplay starts; a 429 (quota exceeded) blocks play and shows the paywall instead of silently only blocking score submission. Network errors / signed-out guests still fail open (unchanged). Recommend a live spot-check post-deploy (play a mode 6x as free tier, confirm the 6th is blocked) since this couldn't be browser-tested in this environment.
- [x] **Cancelled subscribers lose access immediately**: fixed. Added `profiles.subscription_ends_at` column (migration run in Supabase), webhook now persists it, and `getEffectiveTier()` in `quotas.ts` checks it live (same pattern as trial expiry) so cancelled-but-paid-through-period-end users keep Premium without needing a cron sweeper.
- [x] **Billing IDs exposed via public profile policy**: fixed in `auth_rls.sql` — replaced `USING (true)` SELECT policy with `USING (auth.uid()::text = user_id)`. Turned out leaderboards don't even need it: they're denormalized onto `arcade_scores`/`countdown_scores` (username+avatar stored directly per row), and every client-side query against `profiles` already only fetched the signed-in user's own row. Live in Supabase.
- [x] **Legal/support links are dead**: fixed. Added real `/privacy`, `/terms`, `/support` pages (drafted from what the app actually does — not legal advice, worth a professional review once past beta) and linked them from the homepage footer. Account deletion is now real: `DELETE /api/account` cancels any active Lemon Squeezy subscription, best-effort-clears every ancillary user-data table, hard-requires clearing `profiles` and deleting the Supabase Auth user, wired to a confirm-then-delete button on `/account`. Untested against the live DB — recommend a dry run on a disposable test account before relying on it.
- [x] **Outdated upsell copy**: fixed both `SubscriptionSection.svelte` (was promising removed chat/diagnosis/game-review features) and `PaywallModal.svelte` (was promising "score history" and "every leaderboard time period" as Premium perks — both are actually already free). Now match what `/pricing` actually says: unlimited runs + deeper loss analysis.

## P1 — funnel/UX before beta users

- [x] **Pricing page blocked by sign-in modal**: fixed. `+layout.svelte` generalized the homepage-only exemption into a `PUBLIC_ROUTES` set (`/`, `/pricing`, `/privacy`, `/terms`, `/support`) that signed-out visitors can browse without the auth wall; `?signin=1` still force-opens it. Also fixed pricing's "Start trial" to redirect back to `/pricing?signin=1` instead of bouncing to home (previously stranded a signed-out visitor on the homepage after signing in, with no way back to finish checkout except manually re-navigating).
- [x] **Pricing missing shared theme import**: fixed — added the `$lib/styles/theme.css` import every other route uses. Confirmed via SSR output.

## P2 — positioning (bigger strategic swing, not a quick fix)

- [x] Repositioned pricing around the differentiated story (copy/ordering only — see below): headline "Play as much as you want." → "Stop losing the same endgames."; subhead and meta description now lead with deeper game analysis, not run count; FEATURES list and the Free-vs-Premium comparison table both reordered so "every loss explained" / "losses scanned" comes before "unlimited runs"; "Why we charge" section now explains the analysis engine work, not just server costs. Homepage itself was already diagnosis-first (per the earlier homepage-diagnosis-flow rebuild) and didn't need this.
- [ ] **Deliberately deferred**: reworking the actual free/paid split (fewer free games scanned, gating real-loss replays, a personalized training queue) — user chose copy-only for this pass since that's a monetization decision plus real new feature-building, not a quick fix. Revisit when ready to commit to that tradeoff.
- [x] Softened homepage metadata claim: "find exactly which endgame is costing you rating" → "find the endgame type you lose most often" (both `<meta name="description">` and `og:description`). The on-page result copy already used correctly hedged language ("your softest/weak spot") — only the `<head>` tags overclaimed.
- [x] Fixed diagnosis baseline/copy mismatch: the "versus X% in your other endgames" line was wrong (baseline includes the category itself); changed to "versus your X% average across all endgames," matching what's actually computed and matching the sibling line just above it, which already said this correctly. No change to the underlying methodology/numbers — copy-only fix.

## P3 — content quality (needed to support a coaching promise, not urgent for beta)

- [ ] 760/800 "safe" explanations are the generic "this piece isn't in danger" template — add a concrete reason (threat prevented/allowed, key square, race, eval swing).
- [ ] 571 blunder explanations just say "replay the sequence to see how" — same fix.
- [ ] Pattern tags (`sacrifice`, `fork`, `deflection`, etc.) sometimes appear on safe moves without explaining relevance — either explain or drop the tag.

## Suggested sequencing

1. P0 git/checkout/entitlements/security/legal (can't take money safely without these)
2. P0 copy fix (SubscriptionSection) — cheap, do alongside
3. P1 pricing funnel
4. Private beta with 15–30 players (1000–1800 rating), watch: homepage → analysis → recommended training → replay a real loss → return
5. P2 positioning rewrite informed by beta feedback
6. P3 content-quality pass, ongoing
