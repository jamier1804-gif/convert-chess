# Google Ads conversions via consented GA4

ConvertChess's browser Google tag is `G-WK1Q3VXZ8V`. This integration sends **no Google Analytics events before opt-in** and keeps `ad_storage`, `ad_user_data` and `ad_personalization` denied; it does not introduce an additional Google Ads tag.

## Event definitions

| GA4 event | When emitted | Conversion recommendation |
| --- | --- | --- |
| `sign_up` | The authenticated Supabase account was created within five minutes of this visit. Not on a routine login. | Secondary/observation only |
| `start_trial` | A non-test Lemon Squeezy `trial_started` billing row exists for the current signed-in account. No value is assigned. | Primary, when you have enough data |
| `purchase` | A non-test Lemon Squeezy payment row has a positive amount and 3-letter currency. Includes `transaction_id`, `currency`, numeric `value`, and a Premium `items` entry. | Primary for real paying users |

The new `GET /api/analytics/conversions` endpoint requires a verified Supabase token and fetches only that account's billing records. It responds with no user ID, email or checkout details. The browser is the only sender of GA4 events; the server never contacts Google.

The browser uses local event markers to avoid emitting the same signup/billing receipt more than once per browser. A second device or cleared storage can still cause an extra trial event; GA4's purchase `transaction_id` provides additional purchase deduplication. Historical events may appear when a user first opts in and visits after this deployment. Treat GA4 as a **consented subset**, and the existing `billing_events` table as the authoritative count of trials and revenue.

## After deploying (Google UI steps — not automatically done by code)

1. Open the ConvertChess GA4 property → **Admin → Events**, confirm `sign_up`, `start_trial` and `purchase` appear following *genuine, consented* activity, and mark the events you want as **key events**. For a brand-new event, allow processing time before it appears.
2. In Google Ads, verify that the correct GA4 property is linked and **auto-tagging** is enabled. Under **Goals → Conversions**, create conversions from the GA4 events. Keep `sign_up` **Secondary**; use `start_trial` and `purchase` as **Primary** once verified. Do not count pricing views or checkout clicks as purchases. Google Ads/GA4 UI labels can vary.
3. Confirm event receipt in GA4 Realtime/DebugView from a browser with **Turn on** analytics accepted. Do not generate fake `purchase` traffic in production: Lemon Squeezy test-mode webhooks are deliberately excluded. Validate genuine trial and paid flows against the server billing records once available.
4. Review Google Ads **Conversions** after processing. Check conversions by *conversion time* against the billing dashboard. Conversion import is not retroactive for Google Ads.

## Known measurement limitations

- GA4 only runs after consent. Users declining or withdrawing consent cannot be observed in Google conversion reports.
- A trial converts to paid after seven days, usually when the user is **not on the site**. This implementation can only send that verified `purchase` when the paying user next opens ConvertChess while logged in and opted in. Some payments will therefore never reach Google Ads, and late reporting can alter attribution.
- The existing GA4 setup intentionally strips non-UTM parameters such as `gclid` from its synthetic `page_location`, and keeps Google Consent Mode ad-related fields **denied**. In particular `ad_user_data=denied` limits click-ID-keyed Google Ads conversion export/optimisation. A separate, legally reviewed advertising-measurement consent flow would be needed to increase Google Ads attribution; do not silently flip those flags or store ad click identifiers.
- The browser-side event markers are best effort. Even with valid `transaction_id`, do not treat GA4 revenue as an accounting ledger.
- Paid invoices recorded by Lemon Squeezy include the actual charged `total`. That amount can include tax, and should not be interpreted as net revenue or profit.
