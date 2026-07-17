import adapter from '@sveltejs/adapter-node';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	kit: {
		// adapter-node: produces a standard Node.js server build so we can
		// spawn the native Stockfish binary via child_process. Required for
		// the server-side depth-20 analysis route. Deploy target: Fly.io /
		// Render / Railway / any Node host. Will NOT work on Vercel/Netlify
		// serverless functions or Cloudflare Workers.
		adapter: adapter()
	}
};

export default config;
