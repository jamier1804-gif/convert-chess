# Conversion flow specification: items 1–9

Status: implementation-ready proposal
Scope: homepage acquisition, onboarding, free-account creation, post-run prompts, Premium upsells, locked lessons, and one free personal endgame
Primary goal: increase qualified free-account creation and seven-day trial starts without blocking the first useful experience

## Product rules

1. Visitors can still try a lesson or practice mode without creating an account.
2. The homepage's primary path is the short planning flow at `/onboarding`; the existing free lesson remains a secondary path.
3. The onboarding answers and chess-site connection draft survive Google redirects and email magic links. Do not put a chess username or quiz answer in a URL or analytics payload containing free text.
4. “Connect Lichess or Chess.com” means entering a public username. ConvertChess does not ask for a chess-site password and does not post to the account.
5. The canonical Free lesson entitlement remains the first two lessons in each homepage section (`FREE_LESSONS_PER_TRACK = 2`). Remove any copy that describes this as a single total allowance such as “7 free lessons.”
6. A Free account gets three runs per practice mode per UTC day. Premium gets unlimited normal use, subject to the existing abuse circuit breaker.
7. Every completed run produces useful feedback before an upgrade offer. Premium messaging must name the observed weak spot or the benefit related to that mode.
8. A Free account may scan one connected public profile and play one personal endgame. Premium unlocks the remaining positions and recurring rescans.
9. Never claim that a result is diagnostic when the run contains too little evidence. In that state, use “This run” or a factual result instead of “Weak spot.”

## 1. Homepage acquisition

### New visitor or signed-out visitor

Keep the existing hero headline and body. Replace its actions with:

- Primary button: **Start for free** → `/onboarding`
- Secondary text link: **Try a free lesson** → the current `firstFreeHref`
- Tertiary text link: **Explore training modes** → `/#practice`

Supporting line directly below the primary button:

> No card. Takes about a minute.

For a signed-in learner who already has course or mode progress, retain **Continue your course** as the primary action. Do not send an established learner back through onboarding.

### Events

- `primary_cta_clicked`: `{ cta: "start_for_free" }`
- `secondary_cta_clicked`: `{ cta: "free_lesson" }`
- `secondary_cta_clicked`: `{ cta: "practice_modes" }`
- `onboarding_started`: `{ source: "homepage" }` on the first render of `/onboarding`

### Acceptance criteria

- A new visitor reaches question 1 in one click.
- Browser Back returns to the homepage without losing any answers already entered.
- The page remains usable with analytics consent declined; tracking is best-effort only.

## 2. Three-question onboarding

Use one question per screen on mobile and desktop. Show **Step 1 of 3**, **Step 2 of 3**, and **Step 3 of 3**, plus a simple progress bar. Answers are editable with Back. Persist a versioned draft locally under `cc_onboarding_v1`; merge it into the user profile after account creation, then remove the local draft.

### Screen 1 — rating

Eyebrow:

> Step 1 of 3

Headline:

> What's your chess rating?

Body:

> An estimate is fine. We'll use it to recommend the right starting point.

Single-select options:

- **Under 1000**
- **1000–1399**
- **1400–1799**
- **1800–2199**
- **2200+**
- **Not sure yet**

Primary button after selection: **Continue**

Store the stable values `under_1000`, `1000_1399`, `1400_1799`, `1800_2199`, `2200_plus`, or `unknown`; do not infer a rating from a chess-site profile at this stage.

### Screen 2 — endgames

Eyebrow:

> Step 2 of 3

Headline:

> Which endgames cost you the most games?

Body:

> Pick as many as you like. We'll put these first in your plan.

Multi-select options:

- **Pawn endings** — Opposition, passed pawns and promotion races
- **Rook endings** — Activity, Lucena and Philidor positions
- **Minor-piece endings** — Bishop and knight technique
- **Queen endings** — Checks, king safety and perpetuals
- **Converting a winning position** — Turning an advantage into a win
- **Holding a difficult draw** — Finding the only moves that survive
- **I'm not sure** — Start with a quick check-up

Primary button: **Build my plan**

If **I'm not sure** is selected, clear the other selections. Selecting any named weakness clears **I'm not sure**. Require at least one choice.

### Screen 3 — chess account

Eyebrow:

> Step 3 of 3

Headline:

> Want to train with a position from one of your games?

Body:

> Add your public Lichess or Chess.com username. We'll look for an endgame you could have won or drawn and let you replay one for free.

Controls:

- Segmented choice: **Lichess** / **Chess.com**
- Input label: **Username**
- Input placeholder: **Your public username**
- Primary button: **Connect and continue**
- Secondary button: **Skip for now**

Trust line:

> No password needed. ConvertChess only reads public games and never posts to your account.

On submit, validate the username format locally. Do not make the visitor wait for a full scan here. Save the draft and continue to the plan; start the scan only after account creation. If the username is clearly invalid, show:

> That doesn't look like a valid username. Check the spelling or skip this step.

### Events

- `onboarding_step_completed`: `{ step: "rating", answer: <stable value> }`
- `onboarding_step_completed`: `{ step: "weak_spots", answers: <stable value array>, answer_count: <number> }`
- `onboarding_connection_added`: `{ platform: "lichess" | "chesscom" }` (never send the username)
- `onboarding_connection_skipped`

## 3. Plan reveal and free-account creation

### Plan screen

Eyebrow:

> Your free training plan

Headline:

> Start with the endgames that are costing you games.

Show three numbered recommendations:

1. **Learn the technique**
   Start with {recommended lesson title} at the right level for your rating.
2. **Practise it under pressure**
   Use {recommended mode} to turn the idea into a habit.
3. **Apply it to your games**
   {If connected: “We'll find one endgame from your games for you to replay free.”}
   {If skipped: “Connect Lichess or Chess.com later to replay an endgame you let slip.”}

Account card headline:

> Save your plan. Create your free account.

Account card body:

> Keep your progress, get 3 free runs a day in every mode, and use your plan on any device.

Actions:

- Primary: **Continue with Google**
- Divider: **or**
- Email input placeholder: **you@example.com**
- Email button: **Send me a sign-in link**

Trust line:

> Free account. No card required.

Legal line:

> By continuing you agree to the Terms and acknowledge the Privacy Policy. We'll send a welcome email and at most one practice reminder; unsubscribe anytime.

Do not show **Skip for now** on this account card. Visitors who do not want an account still have the homepage's free-lesson and training-mode paths.

After Google sign-in, return to `/onboarding/complete`. After an email magic link, restore the draft on the same browser and return to `/onboarding/complete`. If the link is opened on another device and the draft is unavailable, create a sensible default plan and say:

> Your account is ready. Choose a starting point below.

### Completion screen

Headline:

> Your plan is saved.

Body:

> Start with {recommended lesson or mode}. We'll update your plan as you train.

Primary button: **Start my first session** → recommended destination
Secondary link: **See my full plan** → `/profile`

If a username was supplied, show non-blocking scan progress:

> Finding an endgame from your recent games… You can start training while we look.

The scan continues if the user navigates away. Notify them when the free personal position is ready.

### Recommendation order

Use deterministic rules so the screen is testable:

- `unknown` weakness → Safe or Blunder check-up first.
- `converting` → Convert It plus the first unlocked lesson matching the selected endgame family.
- `holding` → Hold the Draw plus the first unlocked defensive lesson.
- A material family (`pawn`, `rook`, `minor`, `queen`) → its first unlocked lesson, followed by Endgame Puzzle Rush.
- Multiple selections → preserve the player's selection order and use the first supported lesson as the primary recommendation.
- Rating adjusts lesson difficulty only; it must not hide entitled content.

### Events and funnel reporting

- `onboarding_plan_viewed`: `{ rating_band, weak_spots, connected: boolean }`
- `authentication_prompted`: `{ trigger: "onboarding_plan", provider: "google" | "email" }`
- Keep the existing server-authoritative `sign_up` event and existing `authentication_completed` event.
- `onboarding_completed`: `{ connected: boolean, recommended_mode, recommended_course_id, draft_restored: boolean }`
- `onboarding_recommendation_clicked`: `{ destination_type, destination_id }`

Do not create a second client-authored `sign_up` event.

## 4. Pricing page: Free account path

Replace the current link target for **Start on the free plan**. It must never return a visitor to the generic homepage.

For signed-out visitors:

- Link text: **Create a free account**
- Supporting copy: **3 runs a day in every mode and the first 2 lessons in each section. No card, no time limit.**
- Destination: `/onboarding?source=pricing&intent=free`

If an onboarding draft exists, resume at the last incomplete step. If the quiz is complete, open its plan/account screen directly.

For a signed-in Free user:

- Link text: **Continue on the free plan**
- Destination: `/`

Events:

- `pricing_free_plan_clicked`: `{ authenticated: boolean }`
- `onboarding_started`: `{ source: "pricing" }` if no draft exists

## 5. Save progress after the first completed anonymous run

The shared `GameResult` screen is the single implementation point for Mate Rush, Endgame Puzzle Rush, Convert It and Hold the Draw. Safe or Blunder's result screen uses the same behavior unless it is displaying its more specific check-up completion account card.

On the first normally completed anonymous run across all modes, show a prominent card after the result summary and before replay controls:

Headline:

> Save this run and keep your progress.

Body:

> Create a free account to keep your score and history, continue on any device, and get 3 free runs a day in every mode.

Primary button: **Save my progress free**
Secondary button: **Not now**

The primary button opens the existing Google/email auth UI with:

> Save your progress

and:

> Create a free account to keep this run and continue on any device. No card required.

Preserve local progress and merge it on successful sign-in. Opening the modal must not erase the result screen. Mark `cc_first_run_save_prompt_shown_v1` only after the prompt becomes visible. Do not show the prominent card again once dismissed; the existing compact “sign up to sync” nudge may remain on later results.

A run qualifies only when its normal terminal condition is reached. Page abandonment, engine/load failure, and a zero-position Safe or Blunder run do not qualify.

Events:

- `save_progress_offer_viewed`: `{ source: "first_completed_run", mode }`
- `save_progress_offer_clicked`: `{ source: "first_completed_run", mode }`
- `save_progress_offer_dismissed`: `{ source: "first_completed_run", mode }`
- Existing `authentication_prompted`: `{ trigger: "first_completed_run", mode }`

## 6. End-of-run weak spots and Premium offers

Add a shared `RunInsight` block to every normally completed result screen. Its order is: outcome → core stats → weak spot/insight → Premium offer → detailed review/leaderboard → replay actions. Hide the offer for Premium users, but continue to show their insight.

### Evidence rule

Show **Weak spot** only when the run contains at least two graded attempts in a comparable category. Choose the category with the lowest success rate; break ties by most attempts, then by the earliest failed attempt. Show counts, not a false percentage, for very small samples.

If no category has two attempts, label the section **This run** and report a factual outcome. Never carry an onboarding self-selection into the result as if it were measured performance.

### Mode-specific insight copy

**Safe or Blunder**

> Weak spot: {endgame category} — {correct}/{total} right

Fallback:

> This run: {correct}/{total} positions judged correctly

**Mate Rush**

> Weak spot: {queen mates / rook mates / defended mates} — {mated}/{attempted} completed

Fallback:

> This run: {mated}/{attempted} positions converted to mate

**Convert It**

> Weak spot: {position type} — {converted}/{attempted} wins converted

Fallback:

> This run: {converted}/{attempted} winning positions converted

**Hold the Draw**

> Weak spot: {position type} — {held}/{attempted} draws held

Fallback:

> This run: {held}/{attempted} drawn positions held

**Endgame Puzzle Rush**

Use the existing endgame category taxonomy when puzzle metadata supports it:

> Weak spot: {endgame category} — {correct}/{attempted} first tries correct

Fallback:

> This run: {accuracy}% move accuracy

### Premium offer copy

Use a compact card, not a modal. All variants share:

- Kicker: **Recommended next step**
- Primary button: **Try Premium free for 7 days** → `/pricing?from=run_result&mode={mode}`
- Disclosure immediately below: **No payment today. Cancel anytime before the trial ends.**

Body by mode:

- Safe or Blunder: **{Weak spot} is costing you points. Premium unlocks the lessons and unlimited practice to fix it.**
- Mate Rush: **{Weak spot} needs work. Premium unlocks the mating lessons and unlimited Mate Rush runs.**
- Convert It: **Converting {position type} is a weak spot. Premium has lessons and unlimited practice for exactly this.**
- Hold the Draw: **Holding {position type} is a weak spot. Premium gives you defensive lessons and unlimited positions to practise.**
- Endgame Puzzle Rush: **{Weak spot} needs work. Premium unlocks every related lesson and unlimited timed practice.**

When there is insufficient weak-spot evidence, replace the first sentence with the factual fallback and retain the relevant benefit sentence. Never say “exactly this” unless the linked lesson library contains a matching lesson.

For guests, the first-run save card appears before the Premium card. The Premium CTA may still be shown, but clicking it must preserve the result, open account creation, and resume checkout using the existing `checkout` query behavior.

Events:

- `run_insight_viewed`: `{ mode, insight_type: "weak_spot" | "run_summary", category, attempts }`
- `premium_offer_viewed`: `{ source: "run_result", mode, category, evidence_sufficient }`
- `premium_offer_clicked`: `{ source: "run_result", mode, category, authenticated }`

## 7. Daily-limit prompt

Use the existing shared `PaywallModal` and server-authoritative quota payload. For a Free user blocked after using all three runs in a mode, replace the headline and lead copy with:

Headline:

> You've used today's 3 free {mode name} runs.

Body:

> Start your free trial to keep playing now. Premium includes unlimited runs in every practice mode.

Primary button:

> Start my 7-day free trial

Disclosure beside or immediately under the button:

> No payment today. Cancel anytime before the trial ends.

Secondary button:

> Try another free mode

Reset line:

> Your {mode name} runs reset at midnight UTC{optional approximate local duration}.

For an anonymous guest whose guest allowance is exhausted, first ask them to create a Free account; do not advertise the three-account-runs quota as already exhausted:

> Create a free account to keep playing.

> You'll get 3 free runs a day in every mode, and your progress will be saved.

Primary button: **Create my free account**
Secondary button: **Not now**

After account creation, retry the requested run once with a fresh server session. Do not automatically start Premium checkout from the guest-limit prompt.

Retain the current Premium soft-cap/support state unchanged.

Events: retain `paywall_viewed` and `paywall_upgrade_clicked`, adding `mode`, `used`, `limit`, and `prompt_type: "free_daily_limit" | "guest_limit" | "premium_soft_cap"` where applicable.

## 8. Locked lesson copy

Replace generic **Unlock lesson** labels with the outcome the learner will get. The title and description already exist in the lesson catalog; use them rather than maintaining a second copy table.

### Homepage and course-list card

- Keep the lesson title.
- Keep the **Premium** badge.
- CTA: **Learn {short lesson title}** when the title reads naturally after “Learn”; otherwise **Start this lesson**.
- Supporting line: **Free for 7 days with Premium.**

Example:

> Lucena position
> Build the bridge and convert the standard winning rook ending.
> **Learn the Lucena position →**
> Free for 7 days with Premium.

### Direct visit to a locked lesson

Headline:

> Learn {lesson title}.

Body:

> {lesson description}

Benefit line:

> This interactive lesson and its practice are included with Premium.

Primary button: **Start my 7-day free trial**
Disclosure: **No payment today. Cancel anytime before the trial ends.**
Secondary link: **Try a free lesson instead** → next incomplete free lesson

Events:

- `locked_lesson_viewed`: `{ course_id, line_id, source }`
- `locked_lesson_trial_clicked`: `{ course_id, line_id, source }`
- `locked_lesson_free_alternative_clicked`: `{ course_id, line_id }`

### Acceptance criteria

- No visible locked-lesson CTA says only **Unlock lesson**.
- A visitor can tell what a lesson teaches before starting a trial.
- All free-lesson counts say **first 2 in each section** or are calculated from the same entitlement source.

## 9. One personal endgame free

### Entitlement

A signed-in Free account may:

- connect one public Lichess or Chess.com username;
- run one initial scan;
- receive at most one playable position from that scan;
- replay that same position until it is beaten, without consuming another personal-position entitlement;
- see how many additional positions were found, without seeing their FENs, move sequences, or game details.

Premium unlocks all found positions, automatic rescans every three days, and future positions. Disconnecting or changing a username does not reset the one-scan/one-position entitlement. Store the grant server-side; local storage is not authoritative.

Choose the sample deterministically: the most recent valid position, preferring a decisive missed win over a missed draw. This makes support and tests reproducible and gives the user the clearest experience of the feature.

### Profile/home card before connection

Kicker:

> Your games · 1 position free

Headline:

> Replay an endgame you let slip.

Body:

> Connect your public Lichess or Chess.com username. We'll find one winning or drawable endgame and let you play it again against the engine.

Primary button: **Find my free position**

Trust line:

> No chess-site password needed. Nothing is posted to your account.

### Scan results with at least one position

Headline:

> We found an endgame to win back.

Body:

> You were {winning / holding a draw} here against {opponent display name, if safely available}. Play it again from the moment the result changed.

Primary button: **Play this position free** → Convert It or Hold the Draw
Supporting line: **This position stays available on your free account.**

If more positions exist, show a locked summary after the free card:

> {N} more endgames found

> Premium unlocks the rest and checks your latest games every 3 days.

Button: **Unlock all my endgames — try 7 days free**
Disclosure: **No payment today. Cancel anytime before the trial ends.**

### No qualifying position

> We didn't find a winning or drawable endgame to replay in those games.

> Try another time control or come back after you've played a few more games.

Allow one retry that changes time controls but scans the same account. Rate limiting and abuse controls still apply. Do not consume the sample entitlement until a playable position is successfully saved.

### Events

- `my_games_free_scan_started`: `{ platform, source }`
- `my_games_free_scan_finished`: `{ found_count, sample_kind: "convert" | "hold" | null }`
- `my_games_free_sample_viewed`: `{ kind, additional_count }`
- `my_games_free_sample_started`: `{ kind }`
- `my_games_free_sample_completed`: `{ kind, success }`
- `my_games_upgrade_clicked`: `{ source: "free_sample", additional_count }`

Do not send usernames, opponent names, game URLs, FENs, or move sequences to analytics.

## Shared states and accessibility

- Every network action has loading, success, retryable error, and non-retryable error copy.
- Buttons retain their width while loading and use `aria-busy`; errors use an `aria-live="polite"` region.
- On mobile, the primary action is visible without horizontal scrolling, tap targets are at least 44px high, and the account form does not sit behind the virtual keyboard.
- Progress text is not conveyed by colour alone. Selected quiz answers use both a checkmark and `aria-pressed`/native input state.
- Focus moves to each new screen's heading. Browser Back and an explicit Back button both work.
- All trial claims use **7 days** and all payment disclosures state that a card is required at checkout until the business deliberately tests a no-card trial.

## Implementation map

- Homepage CTA: `src/routes/+page.svelte`
- New onboarding: `src/routes/onboarding/+page.svelte` and completion route
- Auth variant and redirect restoration: `src/lib/components/AuthModal.svelte`, `src/lib/stores/auth.ts`, auth callback handling
- Shared first-run save prompt and result offer: `src/lib/components/GameResult.svelte`
- Mode evidence adapters: Mate Rush, Endgame Puzzle Rush, Convert It, Hold the Draw, and Safe or Blunder route components
- Daily limit copy: `src/lib/components/PaywallModal.svelte`; keep quota authority in `src/lib/server/quotas.ts`
- Locked lesson copy: `src/lib/components/CourseCard.svelte` and lesson/course route gates
- Personal-game sample: `src/lib/components/YourGamesSection.svelte`, `/api/my-games`, `/api/my-games/result`, and a server-side entitlement migration
- Funnel measurement: existing `track()` pipeline; add only the events above and extend funnel steps only when the admin funnel needs an aggregate stage

## Release and measurement

Ship behind one experience flag so the path can be removed without splitting individual screens. Before paid traffic resumes, verify the complete journey on mobile and desktop for: anonymous visitor, returning guest, new Google account, new email account, existing Free user, trial user, Premium user, invalid chess username, zero scan results, and quota exhausted.

Primary funnel:

`homepage viewed → onboarding started → plan viewed → sign_up → first session started → first run completed → pricing viewed → trial started`

Report conversion by acquisition campaign and device, with at least these rates:

- homepage → onboarding start;
- onboarding start → plan view;
- plan view → authoritative sign-up;
- sign-up → first completed lesson/run;
- run-result offer → pricing view;
- pricing view → trial start;
- free personal sample started → completed;
- free personal sample viewed → trial start.

Do not resume meaningful ad spend merely because the screens shipped. First confirm in production that the events arrive once, auth redirects restore the draft, quota copy matches the actual allowance, the personal sample cannot be farmed by reconnecting, and checkout resumes after sign-in. Then run a small capped campaign test and compare qualified sign-ups and trial starts against the previous campaign baseline.
