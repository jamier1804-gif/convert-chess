# Reddit Ads conversions

ConvertChess has an optional Reddit Pixel integration. It is inert unless
`PUBLIC_REDDIT_PIXEL_ID` is configured, and it never loads or sends an event
until the visitor chooses **Turn on** in the analytics consent banner.
This therefore measures a consented subset, not every landing or customer.

The browser sends no name, email address, phone number or Supabase account ID.
It reports:

| Product action | Reddit event |
|---|---|
| A consented page load/navigation | `PageVisit` |
| Pricing viewed | `ViewContent` |
| Safe or Blunder check-up completed | Custom `CheckupComplete` |
| Check-up Premium offer clicked | Custom `PremiumOfferClick` |
| A genuinely new Supabase account | `SignUp` |
| A verified Lemon Squeezy trial receipt | Custom `StartTrial` |
| A verified, positive, non-test Lemon Squeezy payment | `Purchase` |

Trial and purchase events are never inferred from a click, checkout URL or
redirect. The authenticated browser reads the current account's verified
`billing_events` records from `/api/analytics/conversions`, then sends the
corresponding event once per browser. Supabase billing records remain the
authoritative source for revenue.

## Enable it

1. In Reddit Ads, open **Events Manager** and create/select the web Pixel.
2. Copy its id (`t2_...` or `a2_...`).
3. In Render, add `PUBLIC_REDDIT_PIXEL_ID` with that value and redeploy.
4. In Reddit Events Manager, use event testing while visiting ConvertChess in
   a browser where analytics has been turned on.
5. Confirm `PageVisit`, `CheckupComplete`, `PremiumOfferClick`, `SignUp`,
   `StartTrial` and `Purchase` appear when their real actions occur. Do not
   manufacture production purchases; test-mode billing is deliberately ignored.

The Content Security Policy already permits only Reddit's documented Pixel
hosts. Review the Privacy Policy before enabling the variable in production;
the deployed policy must describe the tools actually in use.

## Campaign setup

Create or duplicate a campaign after the Pixel is receiving events. Existing
campaign objective/optimisation choices may not be editable.

- Use a Page Visit or Landing Page Visit optimisation while conversion volume
  is low, rather than raw clicks.
- Keep `SignUp`, `StartTrial` and `Purchase` visible as downstream conversions.
- Use one exact destination URL per creative.
- Safe or Blunder:
  `https://convertchess.com/safe-or-blunder?utm_source=reddit&utm_medium=paid&utm_campaign=safe_or_blunder_02`
- Lesson test:
  `https://convertchess.com/courses/pawn-endgame-fundamentals/rule-of-the-square-box/learn?utm_source=reddit&utm_medium=paid&utm_campaign=endgame_lessons_02`

Do not configure the same browser event again with Reddit's point-and-click
event tool; duplicate Pixel events make attribution unreliable. If a future
Conversions API integration is added, give Pixel and CAPI copies the same
conversion id so Reddit can de-duplicate them.
