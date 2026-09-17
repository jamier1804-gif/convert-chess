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

- [x] **First slice done**: of the 760 generic "isn't in danger" safe explanations, 191 were tagged with a pattern that implies danger (sacrifice/fork/pin/skewer/hangingPiece/trappedPiece/discoveredAttack/deflection/attraction) while explaining nothing about why the move is actually fine — the exact "pattern tag on a safe move with no relevance explained" complaint. Fixed by re-verifying each with a fresh Stockfish eval-swing check (same quantity `find_safe_move()` already computes at generation time, just wasn't persisted) and appending "it looks risky, but Stockfish confirms X" — deliberately NOT naive attacker/defender square geometry, which the generator's own comments note already produced false claims once before. `scripts/enrich_safe_explanations.py` (reusable, idempotent) patched all 4 pool SQL files in place; `scripts/outputs/safe_explanation_enrichment.sql` has the UPDATE statements to run against the live table — **pending**, needs running in Supabase.
- [ ] Remaining 569 generic-safe explanations (quietMove/defensiveMove tags) — these are often honestly just quiet king/pawn moves where "isn't in danger" is already the whole accurate story; would need threat-detection work (what did this move defend against?) to know which ones actually deserve more, not a blanket rewrite.
- [ ] 571 blunder fallback explanations ("replay the sequence to see how") — mostly defensiveMove/quietMove tags (514 of 571), which on inspection look concentrated in pawn-endgame theory losses (opposition/zugzwang) where the existing material-loss-based template legitimately finds nothing, since the loss isn't a capture. Needs endgame-theory-aware explanation logic (tablebase-informed), bigger scope than the safe-move fix above.

## Suggested sequencing

1. P0 git/checkout/entitlements/security/legal (can't take money safely without these)
2. P0 copy fix (SubscriptionSection) — cheap, do alongside
3. P1 pricing funnel
4. Private beta with 15–30 players (1000–1800 rating), watch: homepage → analysis → recommended training → replay a real loss → return
5. P2 positioning rewrite informed by beta feedback
6. P3 content-quality pass, ongoing
