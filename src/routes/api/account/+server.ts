// DELETE /api/account — permanently deletes the signed-in user's account:
// cancels any active Lemon Squeezy subscription, deletes their rows from
// every table that stores user-linked data, then deletes the Supabase Auth
// user itself. Irreversible.
//
// Order matters: cancel billing and wipe app data first (all recoverable
// via the verified user id), delete the auth user last — once that's gone,
// requireUser() can never authenticate this person again to retry cleanup.

import { json, error } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { requireUser } from '$lib/server/auth';
import { cancelSubscription } from '$lib/server/lemonsqueezy';
import { USER_TABLES } from '$lib/server/accountDeletionTables';
import type { RequestHandler } from './$types';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export const DELETE: RequestHandler = async ({ request }) => {
  const user = await requireUser(request);

  // Subscription cancellation MUST block deletion on failure. Once the
  // account is deleted, the user has no channel left to manage or cancel
  // billing themselves — the customer portal needs a login, which is gone,
  // and they may not even think to email support since deletion looked
  // like it succeeded. Failing safe here (nothing deleted, clear error) is
  // better than a silently orphaned subscription that keeps charging them.
  const { data: profile } = await supabase
    .from('profiles')
    .select('lemonsqueezy_subscription_id, subscription_status')
    .eq('user_id', user.id)
    .maybeSingle();
  // Only attempt cancellation when there's actually something active to
  // cancel — retrying it on an already-cancelled/expired subscription risks
  // an LS-side error that would wrongly block deletion for the common
  // "I already cancelled, now let me delete my account" case.
  const hasActiveSubscription =
    profile?.lemonsqueezy_subscription_id &&
    (profile.subscription_status === 'active' || profile.subscription_status === 'past_due');
  if (hasActiveSubscription) {
    try {
      await cancelSubscription(profile.lemonsqueezy_subscription_id!);
    } catch (e: any) {
      console.error('[account-delete] subscription cancel failed:', e?.message ?? e);
      throw error(502, 'Could not cancel your active subscription, so your account was not deleted. Please try again, or contact support if this keeps happening.');
    }
  }

  // All app-data tables + profiles, wiped inside one Postgres function call
  // (see supabase/delete_account_data.sql) so it's atomic: if any table
  // fails to clear, the whole call rolls back and NOTHING is deleted —
  // rather than the old best-effort loop, which could delete the Auth user
  // even after a mid-loop failure and leave that person's data orphaned
  // under an account they can no longer log into to retry.
  const { error: wipeErr } = await supabase.rpc('delete_account_data', {
    p_user_id: user.id,
    p_tables: USER_TABLES,
  });
  if (wipeErr) {
    console.error('[account-delete] delete_account_data rpc failed:', wipeErr.message);
    throw error(500, 'Could not delete your account data. Nothing was deleted — please try again or contact support.');
  }

  const { error: authErr } = await supabase.auth.admin.deleteUser(user.id);
  if (authErr) {
    console.error('[account-delete] failed to delete auth user:', authErr.message);
    throw error(500, 'Account data was deleted, but the sign-in record could not be removed. Please contact support.');
  }

  return json({ ok: true });
};
