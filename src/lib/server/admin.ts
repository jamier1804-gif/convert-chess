// Access gates for internal-only endpoints.
//
// No roles table — this is a single-operator project, so "admin" is just an
// allowlist of emails read from ADMIN_EMAILS (comma-separated) at runtime.
// Read-only reporting users have their own REPORT_VIEWER_EMAILS allowlist.
// Both lists fail closed when unset. Keep every endpoint that can mutate data
// behind requireAdmin(); requireReportViewer() is only for aggregate reports.

import { env } from '$env/dynamic/private';
import { requireUser, type AuthedUser } from './auth';

function emailsFrom(value: string | undefined): Set<string> {
  return new Set(
    (value ?? '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

function adminEmails(): Set<string> {
  return emailsFrom(env.ADMIN_EMAILS);
}

function reportViewerEmails(): Set<string> {
  return emailsFrom(env.REPORT_VIEWER_EMAILS);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  return !!email && adminEmails().has(email.toLowerCase());
}

export function isAdmin(user: AuthedUser | null): boolean {
  return isAdminEmail(user?.email);
}

/** Admins can read reports too; report viewers do not inherit admin access. */
export function isReportViewerEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.toLowerCase();
  return adminEmails().has(normalized) || reportViewerEmails().has(normalized);
}

export function isReportViewer(user: AuthedUser | null): boolean {
  return isReportViewerEmail(user?.email);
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

/** Throws 401 if unauthenticated, 403 unless allowed to read reports. */
export async function requireReportViewer(request: Request): Promise<AuthedUser> {
  const user = await requireUser(request);
  if (!isReportViewer(user)) {
    const { error } = await import('@sveltejs/kit');
    throw error(403, 'Reporting access required');
  }
  return user;
}
