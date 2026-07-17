import { sveltekit } from '@sveltejs/kit/vite';
import { sentrySvelteKit } from '@sentry/sveltekit';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		// sentrySvelteKit() must come BEFORE sveltekit() so it can wrap the
		// virtual env module correctly. autoUploadSourceMaps is off so the
		// build doesn't try to push to Sentry without an auth token; flip
		// it on later once you've set SENTRY_AUTH_TOKEN.
		sentrySvelteKit({ autoUploadSourceMaps: false }),
		sveltekit(),
	],
	server: {
		headers: {
			// Required for SharedArrayBuffer used by Stockfish WASM
			'Cross-Origin-Opener-Policy': 'same-origin',
			'Cross-Origin-Embedder-Policy': 'require-corp'
		}
	}
});
