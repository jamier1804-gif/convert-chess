// Admin gate for internal-only endpoints (funnel reporting, etc.).
//
// No roles table — this is a single-operator project, so "admin" is just an
// allowlist of emails read from ADMIN_EMAILS (comma-separated) at runtime.
// Set it in the Render dashboard / local .env; unset means no one is admin,
// which fails closed rather than open.

import { env } from '$env/dynamic/private';
import { requireUser, type AuthedUser } from './auth';

function adminEmails(): Set<string> {
  return new Set(
    (env.ADMIN_EMAILS ?? '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isAdminEmail(email: string | null | undefined): boolean {
  return !!email && adminEmails().has(email.toLowerCase());
}

export function isAdmin(user: AuthedUser | null): boolean {
  return isAdminEmail(user?.email);
}

/** Throws 401 if unauthenticated, 403 if authenticated but not an admin. */
export async function requireAdmin(request: Request): Promise<AuthedUser> {
  const user = await requireUser(request);
  if (!isAdmin(user)) {
    const { error } = await import('@sveltejs/kit');
    throw error(403, 'Admin access required');
  }
  return user;
}
