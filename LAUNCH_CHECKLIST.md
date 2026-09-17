# Launch readiness checklist

Source: 2026-09-17 site review (checkout, entitlements, security, positioning). Grouped by priority — work top to bottom, doesn't need to happen in one session.

## P0 — money/trust blockers (before accepting any real payment)

- [x] **Git state**: everything committed locally on `master` (`65e8be2`) — Convert It, Mate Rush, Endgame Rush, import/diagnosis, skill training, arcade leaderboard, chess-coach removal all now in history. Pushed to private GitHub remote `jamier1804-gif/convert-chess`.
- [ ] **Checkout not configured**: `render.yaml` and `DEPLOY.md` now declare/document the 5 Lemon Squeezy env vars, but you still need to actually create the Lemon Squeezy store/product/webhook and fill in real values (in Render's dashboard, and locally in `.env` for testing) — see "Setting up Lemon Squeezy" in DEPLOY.md.
- [ ] **Free-tier limit not enforced**: games call `startGame()` before quota approval (e.g. `TimeTrial.svelte:134`) — quota only blocks score submission, not play. Either block play itself or stop advertising "5 runs/day" as the paid boundary.
- [x] **Cancelled subscribers lose access immediately**: fixed. Added `profiles.subscription_ends_at` column (migration run in Supabase), webhook now persists it, and `getEffectiveTier()` in `quotas.ts` checks it live (same pattern as trial expiry) so cancelled-but-paid-through-period-end users keep Premium without needing a cron sweeper.
- [ ] **Billing IDs exposed via public profile policy**: `auth_rls.sql:9` makes profiles publicly readable while `profiles_tier.sql:21` stores Lemon Squeezy customer/subscription IDs on the same table. Split into a narrow public view (for leaderboard) vs. private billing columns.
- [ ] **Legal/support links are dead**: Privacy Policy / Terms / Support are inert `<span>`s in the footer (`+page.svelte:533`); account-deletion button is disabled. Need real pages before collecting emails/payments/game-account names.
- [ ] **Outdated upsell copy**: `SubscriptionSection.svelte:97` still promises "unlimited chat, diagnoses, game reviews and drills" — those features are removed. Rewrite to match current product.

## P1 — funnel/UX before beta users

- [ ] **Pricing page blocked by sign-in modal**: every non-home route triggers the sign-in modal (`+layout.svelte:60`), so signed-out visitors can't read pricing before being asked to auth. Let pricing be viewable first.
- [ ] **Pricing missing shared theme import** — falls back to browser-default spacing/typography under the modal. Add the theme import other routes use.

## P2 — positioning (bigger strategic swing, not a quick fix)

- [ ] Reposition pricing/homepage around the differentiated story — "find your recurring endgame weakness in real games → train it → replay actual losses" — instead of "unlimited arcade runs," which competes head-on with Chess.com's much bigger bundle.
- [ ] Rework free/paid split: free = one diagnosis + limited sample + a few real-game replays + unrestricted mode trial; paid = deeper multi-game analysis, all categories, saved/replayable slips, cross-device history, before/after trend, personalized training queue.
- [ ] Soften homepage metadata claim "find exactly which endgame is costing you rating" (`+page.svelte:269`) — current diagnosis measures loss-rate-after-reaching-category, not causal blame. Fix copy or fix the methodology (verified blunder sweep) to earn the strong claim.
- [ ] Fix diagnosis baseline/copy mismatch: `diagnose.ts:165` baseline includes the category being evaluated, but UI describes it as "your other endgames."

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
