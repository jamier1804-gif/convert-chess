import { env } from '$env/dynamic/private';

function configuredEmails(): Set<string> {
  return new Set(
    (env.TEST_ACCOUNT_EMAILS ?? '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

/** Password login is deliberately limited to explicitly configured test users. */
export function isTestAccountEmail(email: string | null | undefined): boolean {
  return !!email && configuredEmails().has(email.trim().toLowerCase());
}
