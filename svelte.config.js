import adapter from '@sveltejs/adapter-node';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	kit: {
		// adapter-node: produces a standard Node.js server build so we can
		// spawn the native Stockfish binary via child_process. Required for
		// the server-side depth-20 analysis route. Deploy target: Fly.io /
		// Render / Railway / any Node host. Will NOT work on Vercel/Netlify
		// serverless functions or Cloudflare Workers.
		adapter: adapter(),

		// SvelteKit generates the CSP header itself (rather than hand-rolling
		// it in hooks.server.ts) because it needs to stamp a matching nonce
		// onto its own inline hydration <script> — 'auto' picks nonce-based
		// enforcement for dynamically-rendered responses (which is everything
		// here; nothing is prerendered).
		csp: {
			mode: 'auto',
			directives: {
				'default-src': ["'self'"],
				// 'wasm-unsafe-eval': the in-browser Stockfish engine compiles
				// WebAssembly (see $lib/engine/stockfishClient.ts) — without it
				// the engine worker fails to instantiate.
				// googletagmanager.com: Google Analytics, loaded only after the
				// visitor turns analytics on (see $lib/googleAnalytics.ts).
				'script-src': ["'self'", "'wasm-unsafe-eval'", 'https://www.googletagmanager.com', 'https://www.redditstatic.com'],
				// Plain inline `style="--accent: ..."` attributes are used all
				// over the arcade/homepage UI for per-card accent colors —
				// those need 'unsafe-inline' (there's no per-attribute nonce/hash
				// mechanism in CSP). Svelte's own component styles compile to a
				// real stylesheet, not inline styles, so this isn't opening up
				// arbitrary style injection beyond what's already in the markup.
				'style-src': ["'self'", "'unsafe-inline'", 'https://www.redditstatic.com'],
				'img-src': ["'self'", 'data:', 'blob:', 'https://*.google-analytics.com', 'https://www.googletagmanager.com', 'https://alb.reddit.com'],
				'font-src': ["'self'"],
				'worker-src': ["'self'"],
				// Supabase (DB/auth/realtime) and the Lichess tablebase API are
				// the fetch/WS targets the client talks to directly (tablebase:
				// $lib/engine/tablebase.ts, used client-side by Mate Rush, Hold
				// the Draw, /train, and course Practice mode for defender/grading
				// lookups — this was missing here, which silently broke every one
				// of those lookups without an obvious error, since the client
				// degrades gracefully on a fetch failure); Sentry's ingest
				// endpoint only activates when PUBLIC_SENTRY_DSN is set.
				'connect-src': ["'self'", 'https://*.supabase.co', 'wss://*.supabase.co', 'https://tablebase.lichess.ovh', 'https://*.sentry.io', 'https://*.ingest.sentry.io', 'https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://www.googletagmanager.com', 'https://pixel-config.reddit.com', 'https://ads.reddit.com', 'https://www.redditstatic.com', 'https://alb.reddit.com'],
				'frame-ancestors': ["'none'"],
				'base-uri': ["'self'"],
				'form-action': ["'self'"],
				'object-src': ["'none'"]
			}
		}
	}
};

export default config;
