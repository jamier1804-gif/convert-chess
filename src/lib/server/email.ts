// Transactional email via Resend (https://resend.com).
//
// No-ops with a console log (and a `sent: false` result, never a thrown
// error) when RESEND_API_KEY isn't set — see docs/lifecycle-emails scoping
// in the item-12 batch: this ships wired end-to-end before the Resend
// account exists, and turns on the moment the key is added, with nothing
// pretending to have sent in the meantime.

import { env } from '$env/dynamic/private';

const RESEND_API_URL = 'https://api.resend.com/emails';

export interface EmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Extra headers, e.g. List-Unsubscribe on engagement email. */
  headers?: Record<string, string>;
}

export interface SendResult {
  sent: boolean;
  id?: string;
  error?: string;
}

export function emailConfigured(): boolean {
  return !!env.RESEND_API_KEY;
}

export async function sendEmail(input: EmailInput): Promise<SendResult> {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) {
    console.log(`[email] RESEND_API_KEY not set — skipping "${input.subject}" to ${input.to}`);
    return { sent: false, error: 'not_configured' };
  }

  const from = env.RESEND_FROM_EMAIL || 'ConvertChess <noreply@convertchess.com>';

  try {
    const res = await fetch(RESEND_API_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
        ...(input.headers ? { headers: input.headers } : {}),
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error('[email] Resend send failed:', res.status, body);
      return { sent: false, error: `resend_${res.status}` };
    }
    const body = await res.json().catch(() => ({}) as any);
    return { sent: true, id: body?.id };
  } catch (e: any) {
    console.error('[email] send threw:', e?.message ?? e);
    return { sent: false, error: 'network' };
  }
}
