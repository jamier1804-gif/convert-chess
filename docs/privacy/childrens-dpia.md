# Children's privacy impact assessment

Last reviewed: 27 September 2026

Owner: Jamie Rutherford trading as ConvertChess

## Scope and decision

ConvertChess is an online chess-training game and is likely to be accessed by people under 18. It is therefore designed on the assumption that the UK Children's Code applies. Children may use the free service. Purchases require adult approval, and a parent or guardian should manage the account and consent choices of a child under 13.

## Information and purposes

- Account email and optional Google sign-in data: authentication and account recovery.
- Display name, optional avatar, training progress and results: saved progress and personalisation.
- Subscription status: Premium access and billing administration.
- Optional first-party analytics: product improvement after consent.
- Minimised error and security records: reliability, rate limiting and abuse prevention.

ConvertChess has no advertising, behavioural advertising, location tracking, direct messaging, public posts or Sentry Session Replay.

## Main risks and mitigations

| Risk | Mitigation |
| --- | --- |
| A child publishes identifying information | Public leaderboard/profile sharing is off by default; the setting warns against real names and child photos; turning it off immediately hides existing results. |
| Invisible tracking or profiling | Analytics is off until chosen, is first-party, has a 12-month limit, and withdrawal clears browser identifiers and queued events. Under-13s are told to ask a parent. No advertising profiles are created. |
| Excess collection | No date of birth, address, location, contacts, microphone or camera data is requested. A chess-piece avatar is available instead of a photo. |
| Harmful contact with strangers | There is no chat, messaging, commenting or friend system. |
| Competitive pressure or unwanted publicity | Scores remain usable privately; publishing is optional and reversible. |
| Unexpected payment | Purchases require an adult, checkout shows recurring terms, cancellation is available through the account, and an administrative trial reminder is sent. |
| Long retention | App telemetry is automatically deleted according to `supabase/data_retention.sql`; account deletion removes server and local app data, subject to limited provider/legal retention. |
| Third-party exposure | Only necessary processors are used; Session Replay and promotional lifecycle emails are disabled; provider terms, regions and transfer safeguards are reviewed before launch. |

## Best-interests assessment

Saved progress and chess recommendations provide a clear educational benefit. Optional analytics is not necessary for a child to play. Public sharing is not necessary and is therefore disabled by default. The service avoids social/contact features and advertising, substantially reducing the risks normally associated with children's games.

## Residual risks and review

The service uses proportionate self-declaration/parental instruction rather than collecting proof of age, because collecting identity documents would create greater privacy risk for this low-risk chess service. This decision must be revisited if advertising, chat, prizes, location, more extensive profiling or other higher-risk features are introduced, or if evidence shows the current approach is ineffective.

Review this assessment at least annually and before any material change to data collection, public features, profiling, monetisation or providers.
