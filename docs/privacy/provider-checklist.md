# Provider privacy checklist

“Provider contracts” means the online terms and Data Processing Addendum (DPA) attached to each service account. They are usually accepted online; a small business normally does not negotiate a paper contract.

Before launch, record the following for Supabase, Google, Render (including Cloudflare where it is used as Render's infrastructure/subprocessor), Squarespace Domains, Lemon Squeezy, Resend and Sentry:

- legal entity and service purpose;
- whether it acts as processor, independent controller or merchant of record;
- data-hosting and support-access regions;
- current DPA and subprocessor-list links or downloaded copies;
- UK transfer mechanism: UK adequacy (including an eligible UK-US data bridge recipient), UK IDTA, or UK Addendum plus the required transfer assessment;
- configured retention period and deletion process;
- security controls, including MFA and least-privilege access;
- incident/breach notification route and support contact.

## Required dashboard checks

- **Sentry:** Session Replay disabled; hosted-plan event retention confirmed (Sentry's hosted maximum is 90 days, so there may be no manual retention control); source-code/context collection reviewed; data-storage location recorded; MFA enabled. If no Sentry DSN is configured in production, record Sentry as inactive instead.
- **Supabase:** correct project region; database backups documented; RLS migrations applied; MFA enabled; service-role key server-only.
- **Resend:** administrative email only; delivery/log retention no more than 12 months where configurable; no promotional lists; MFA enabled.
- **Render:** log retention recorded; access restricted; no optional analytics/marketing products enabled without review. Cloudflare is used at Render's public edge, but there is no separate Cloudflare dashboard check unless ConvertChess later opens a direct Cloudflare account.
- **Squarespace Domains:** DNS account protected with MFA; access restricted; DNS records reviewed before editing or deleting them.
- **Google:** OAuth scope limited to basic sign-in details; consent-screen privacy links correct.
- **Lemon Squeezy:** merchant-of-record terms, UK cancellation/refund information, recurring price, trial end/first charge and durable receipt verified in a real test checkout.

Keep evidence (PDF, screenshot or dated link) with this checklist and review it yearly or when a provider changes terms.
