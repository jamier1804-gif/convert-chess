import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_ANON_KEY, PUBLIC_SUPABASE_URL } from '$env/static/public';
import { isTestAccountEmail } from '$lib/server/testAccounts';
import { checkRateLimit } from '$lib/server/rateLimit';

const auth = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const INVALID_LOGIN = 'Invalid test account email or password.';

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  // Password login is open to anyone who knows a test email, so cap guesses.
  if (!checkRateLimit(`test-login:${getClientAddress()}`, 10, 15 * 60 * 1000)) {
    return json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: INVALID_LOGIN }, { status: 400 });
  }

  const email = typeof (body as { email?: unknown })?.email === 'string'
    ? (body as { email: string }).email.trim()
    : '';
  const password = typeof (body as { password?: unknown })?.password === 'string'
    ? (body as { password: string }).password
    : '';

  if (!email || !password || !isTestAccountEmail(email)) {
    return json({ error: INVALID_LOGIN }, { status: 401 });
  }

  const { data, error } = await auth.auth.signInWithPassword({ email, password });
  if (error || !data.session) {
    return json({ error: INVALID_LOGIN }, { status: 401 });
  }

  return json({
    accessToken: data.session.access_token,
    refreshToken: data.session.refresh_token,
  });
};
