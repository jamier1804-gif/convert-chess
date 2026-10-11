// Server-side authentication. Validates the Supabase access token attached
// to a request as `Authorization: Bearer <token>` and returns the verified
// user, or null. This is the ONLY source of truth for "who is making this
// request" — endpoints must NEVER trust a user_id field from the request
// body, since that can be spoofed trivially.
//
// We use the service-role Supabase client because `auth.getUser(token)` from
// the public/anon key works for valid tokens but rate-limits aggressively.
// Service role + explicit token argument validates the JWT signature without
// hitting that endpoint.

import { createClient, type User } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export interface AuthedUser {
  id:    string;
  email: string | null;
  /** When the account was created (ISO), from Supabase Auth. */
  createdAt?: string | null;
}

// Returns the authenticated user, or null when there's no valid bearer
// token. Never throws — endpoints decide whether anon is acceptable.
export async function getUserFromRequest(request: Request): Promise<AuthedUser | null> {
  const header = request.headers.get('authorization') ?? request.headers.get('Authorization');
  if (!header) return null;
  const m = /^Bearer\s+(.+)$/i.exec(header);
  if (!m) return null;
  const token = m[1].trim();
  if (!token) return null;

  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) return null;
    return userFrom(data.user);
  } catch {
    return null;
  }
}

// Convenience: throw a 401 if the caller requires auth. Use in endpoints
// that should never run anonymously.
//   import { error } from '@sveltejs/kit';
//   const user = await requireUser(request);
export async function requireUser(request: Request): Promise<AuthedUser> {
  const user = await getUserFromRequest(request);
  if (!user) {
    // Lazy import to avoid loading @sveltejs/kit in non-endpoint contexts.
    const { error } = await import('@sveltejs/kit');
    throw error(401, 'Authentication required');
  }
  return user;
}

function userFrom(u: User): AuthedUser {
  return { id: u.id, email: u.email ?? null, createdAt: u.created_at ?? null };
}
