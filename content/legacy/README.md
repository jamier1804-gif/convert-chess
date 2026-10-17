# content/legacy

This is a frozen pre-2026 export. It is **not served by the app**.

228 of its 15,111 FENs fail python-chess `Board.status()` (mostly the side
not to move being in check) — do not reuse this content for generation
without re-validating it.

It is kept because `verify/legality/run_legacy_census.py`,
`verify/legality/generate_review_flags.py`, `verify/legality/run_census_v2.py`,
and `MANIFEST.sha256` all reference it. Do not delete or modify any legacy
JSON file or the manifest.
