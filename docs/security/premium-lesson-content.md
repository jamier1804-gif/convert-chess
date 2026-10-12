# Premium lesson content boundary

## What was exposed before this change

The old architecture treated generated course files as browser assets:

- `static/courses/<courseId>.json` was served without authentication. These files contain every lesson in a course, including `mainLine`, `coachText`, `coachPrompt`, accepted moves, refutations, variants and completion copy.
- The Learn page's server loader fetched that whole JSON file and returned `course`. SvelteKit therefore embedded the entire course in the page's serialized response before the browser-side `canOpenLesson` check ran.
- Lesson challenges were designed as public `static/challenges/<courseId>.json` files. Their prompts, answers, failure explanations and solutions would have had the same problem once deployed.
- `GET /api/course-copy-overrides?courseId=...` returned saved coaching-copy overrides for every line in a course without checking lesson access.
- `GET /api/custom-levels?courseId=...` returned complete admin-authored move trees without authentication.

A read-only production check on 12 October 2026 confirmed that `/courses/advanced-pawn-endgames.json` returned HTTP 200 with 583,799 bytes. A Premium lesson HTML response was 128,070 bytes and contained serialized `mainLine`, `coachText`, `acceptedMoves` and `refutations` fields. Cloudflare reported `cf-cache-status: DYNAMIC`; that reduces shared-cache persistence but does not make the URLs private. The challenge URL checked returned 404 because those new challenge files had not yet been deployed.

Client-side locks, `robots.txt`, and hiding links could never protect these responses: any visitor could request the asset or HTML directly.

## New boundary

- Generated protected files live under `content/courses/` and `content/challenges/`, outside SvelteKit's public `static/` directory.
- `$lib/server/protectedLessonContent.ts` is server-only and bundles those files only into the adapter-node server output.
- `/api/lessons/<courseId>/<lessonId>` returns a course-shaped payload containing only the requested lesson. It returns protected lessons only when the server validates a bearer token and resolves the account's effective tier as Premium.
- `/api/lessons/<courseId>/<lessonId>/challenge` applies the same check before returning interactive challenge data.
- The first two lessons in each catalogue track remain intentionally public and work for guests. The server still scopes their payload to one lesson.
- Learn and Practice page server loaders serialize public catalogue metadata only. Their browser code obtains protected data from the authorized endpoints.
- `/api/course-copy-overrides` now requires both course and lesson IDs, applies the same entitlement check, and returns overrides only for lines belonging to that lesson.
- `/api/custom-levels` is now admin-only for reads as well as writes and deletes.
- Protected API responses, including authorization errors, use `Cache-Control: private, no-store, max-age=0` and `Vary: Authorization`.
- The former `/courses/<courseId>.json` and `/challenges/<courseId>.json` route shapes explicitly return HTTP 410 with `no-store` after deployment.

The public `static/lesson-catalog.json` file is intentionally limited to titles, descriptions, approved lesson summaries, preview positions, identifiers, ordering and availability. It contains no playable line, coaching steps, answer sets, refutations, challenge solutions or completion copy.

## Automated checks

`src/lib/server/lessonSecurity.test.ts` covers:

- anonymous access to an intentionally free lesson;
- anonymous denial for a Premium lesson;
- Free-tier denial for a Premium lesson;
- Premium access after server-side tier resolution;
- one-lesson payload scoping;
- absence of protected keys and protected content directories from public static assets.

The production build must also be inspected for protected-key/content sentinels under the adapter's client output. Their presence in the server output is expected; their presence in `build/client` or `.svelte-kit/output/client` is not.

## Deployment and cache invalidation checklist

No database migration is required. This must be deployed as a clean build so deleted `static/courses` files cannot survive from a reused artifact or persistent disk.

1. Deploy the reviewed commit through Render using a clean build artifact.
2. Purge Cloudflare cache for `/courses/*`, `/challenges/*`, and affected lesson-page URLs. A full zone purge is safer for this one-time disclosure fix if acceptable.
3. If any other CDN or Render static cache is configured, invalidate the same paths there. Do not rely only on the observed `DYNAMIC` cache status.
4. Confirm several former course and challenge JSON URLs return 410, not 200 or stale content.
5. Confirm a Premium lesson page's HTML contains catalogue metadata but no `mainLine`, `coachText`, accepted moves or refutations.
6. Confirm the protected lesson and challenge APIs return 403 for anonymous and Free callers, and 200 for a real Premium/trial account.
7. Confirm an intentionally free lesson still returns 200 for a signed-out visitor and remains playable.

Removing the origin URLs prevents future retrieval but cannot retract copies already stored in browser history, search caches, archives, or third-party systems. The exposed material is paid instructional IP rather than an authentication secret; if any embedded copy is itself confidential enough to require revocation, it must be rewritten rather than merely moved.

## Risks and operational notes

- Bundling all generated JSON into the Node server increases the server bundle and startup memory relative to static delivery. Measure cold start and memory after deployment.
- Protected responses are deliberately not CDN-cacheable, so lesson loads now reach the Render service.
- A session that expires between page load and API fetch receives the existing locked/sign-in experience; access never falls back to trusting client state.
- Generator and verification scripts now write/read `content/courses` and `content/challenges`. Any external build job with a hard-coded `static/courses` path must be updated.
- The admin custom-level GET now needs an authenticated allowlisted admin request. The existing builder uses `authedFetch` accordingly.
- The catalogue's public descriptions and preview FENs remain public by design. Keep future catalogue generation limited to approved introductory material.
