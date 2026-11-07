<script lang="ts">
  import { LEADERBOARD_ENABLED } from '$lib/features';
  import { GUARANTEE_DAYS, priceSummary, pricingVariant } from '$lib/experiments/pricing';
  import { onMount } from 'svelte';
  import { lockBodyScroll } from '$lib/scrollLock';
  import { noteSignupPromptDismissed } from '$lib/signupPrompt';
  import { signInWithGoogle, signUpWithPassword, signInWithPassword, sendPasswordReset, continueAsGuest, authPromptReason } from '$lib/stores/auth';
  import { FREE_RUNS_COPY } from '$lib/limits';
  import { countStep } from '$lib/funnelCount';
  import { track } from '$lib/analytics';

  // signup: create an account · signin: existing account · reset: email a
  // password-reset link. Sign-up comes first: most people opening this are new.
  let mode = $state<'signup' | 'signin' | 'reset'>($authPromptReason === 'sign-in' ? 'signin' : 'signup');
  let email = $state('');
  let password = $state('');
  // Set when an email went out: a reset link, or (if the project requires
  // it) the sign-up confirmation.
  let sentNotice = $state('');
  let emailError = $state('');
  let googleLoading = $state(false);
  let googleError = $state('');

  function recordAuthError(method: 'google' | 'email', kind: string) {
    countStep('auth_error');
    track('auth_error', { reason: $authPromptReason, method, kind });
  }

  function rememberAuthAttempt() {
    try { sessionStorage.setItem('cc-auth-attempt', '1'); } catch { /* optional browser storage */ }
  }

  async function handleGoogle() {
    rememberAuthAttempt();
    countStep('auth_google_clicked');
    track('auth_google_clicked', { reason: $authPromptReason });
    googleLoading = true;
    googleError = '';
    const { error } = await signInWithGoogle();
    // On success the page navigates away to Google; we only get here on failure.
    if (error) {
      googleLoading = false;
      googleError = "Couldn't reach Google sign-in just now. Please try again, or use your email below.";
      recordAuthError('google', error === 'timeout' ? 'timeout' : 'provider');
    }
  }
  let emailLoading = $state(false);

  const promptTitle = () => {
    if ($authPromptReason === 'nav-signup') return 'Start training free';
    if ($authPromptReason === 'profile-edit') return 'Create an account to customise your profile';
    if ($authPromptReason === 'training-continue') return 'Save your results';
    if ($authPromptReason === 'rating-save') return 'Save your endgame Elo and watch it climb';
    if ($authPromptReason === 'rating-retest') return 'Unlock your second Elo test';
    if ($authPromptReason === 'daily-streak') return 'That streak is cooking. Save it.';
    if ($authPromptReason === 'lesson-save') return 'Lowkey cooked that. Save your progress';
    if ($authPromptReason === 'level-cleared') return 'Level cleared. Lock in the W.';
    if ($authPromptReason === 'mastery-save') return 'Save your mastery';
    if ($authPromptReason === 'welcome-back') return 'Welcome back. Save your progress';
    if ($authPromptReason === 'first-completed-run') return 'First run down. Save that W.';
    if ($authPromptReason === 'guest-limit') return 'Create a free account to keep playing';
    if ($authPromptReason === 'premium-trial') return 'Create an account to go Premium';
    return 'Save your progress';
  };

  const promptDescription = () => {
    if ($authPromptReason === 'nav-signup') {
      return 'Create a free account to save your endgame Elo, lesson progress and Arcade scores on every device. No card required.';
    }
    if ($authPromptReason === 'profile-edit') {
      return 'Sign in to change your display name or profile picture and keep it synced across devices.';
    }
    if ($authPromptReason === 'guest-limit') {
      // Server quota is per account, so a new free account starts today's count fresh.
      return `You'll get ${FREE_RUNS_COPY}, and your progress will be saved. The account is free and needs no card. Want unlimited play? Premium is ${priceSummary(pricingVariant())}, with a ${GUARANTEE_DAYS}-day money-back guarantee.`;
    }
    if ($authPromptReason === 'lesson-save') {
      // True, and the reason to act now: guests' lesson progress is not kept (see progressPersistence.ts).
      return 'You’re not signed in, so this lesson isn’t saved when you leave. A free account keeps your lessons and Elo on any device. No card required.';
    }
    if ($authPromptReason === 'level-cleared') {
      return 'A free account keeps every Arcade level you clear, plus your lessons and streak, on any device. No card required.';
    }
    if ($authPromptReason === 'mastery-save') {
      return 'You’re not signed in, so this isn’t saved when you leave. A free account keeps what you’ve mastered and your Elo on any device. No card required.';
    }
    if ($authPromptReason === 'course-save') {
      return 'You’re not signed in, so what you’ve solved isn’t saved when you leave. A free account keeps it on every device. No card required.';
    }
    if ($authPromptReason === 'welcome-back') {
      return 'Your progress is only on this device. A free account keeps it safe and lets you carry on anywhere. No card required.';
    }
    if ($authPromptReason === 'rating-save') {
      return 'A free account keeps your Elo on every device and unlocks one more Elo test so you can measure your improvement. No card required.';
    }
    if ($authPromptReason === 'daily-streak') {
      return 'A free account keeps your streak on every device, and carries over the dailies you have already played. No card required.';
    }
    if ($authPromptReason === 'rating-retest') {
      return 'Your first Elo test was free. Create a free account to take your second, save both results and track your improvement. No card required.';
    }
    if ($authPromptReason === 'training-continue') {
      return 'Create a free account to keep this check-up, track your accuracy by endgame type and keep playing on any device.';
    }
    if ($authPromptReason === 'first-completed-run') {
      return 'Create a free account to keep this run and continue on any device. No card required.';
    }
    if ($authPromptReason === 'premium-trial') {
      return 'Choose Google or email, then we’ll return you here and continue securely to checkout.';
    }
    return LEADERBOARD_ENABLED
      ? 'Sync your training across devices, keep your history, and post eligible scores to the leaderboards.'
      : 'Sync your training across devices and keep your history.';
  };

  const googleLabel = () => {
    if (googleLoading) return 'Opening Google…';
    if ($authPromptReason === 'rating-save') return 'Save my Elo with Google';
    if ($authPromptReason === 'rating-retest') return 'Unlock my second test with Google';
    if ($authPromptReason === 'lesson-save' || $authPromptReason === 'level-cleared' || $authPromptReason === 'mastery-save' || $authPromptReason === 'course-save' || $authPromptReason === 'welcome-back') return 'Save my progress with Google';
    return 'Continue with Google';
  };

  const emailButtonLabel = () => {
    if (emailLoading) return 'One moment…';
    if (mode === 'signin') return 'Sign in';
    if (mode === 'reset') return 'Email me a reset link';
    if ($authPromptReason === 'rating-save') return 'Create free account & save my Elo';
    if ($authPromptReason === 'rating-retest') return 'Create free account & unlock test';
    if ($authPromptReason === 'lesson-save' || $authPromptReason === 'level-cleared' || $authPromptReason === 'mastery-save' || $authPromptReason === 'course-save' || $authPromptReason === 'welcome-back') return 'Create free account & save progress';
    return 'Create account';
  };

  const skipLabel = () => $authPromptReason === 'rating-save' ? 'Back to my result' : $authPromptReason === 'rating-retest' ? 'Maybe later' : 'Skip for now';

  function switchMode(next: 'signup' | 'signin' | 'reset') {
    mode = next;
    emailError = '';
    password = '';
  }

  async function handleEmail() {
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      emailError = 'Please enter a valid email address.';
      recordAuthError('email', 'invalid_email');
      return;
    }
    if (mode !== 'reset' && password.length < 8) {
      emailError = 'Use at least 8 characters for your password.';
      recordAuthError('email', 'short_password');
      return;
    }
    countStep('auth_email_submitted');
    track('auth_email_submitted', { reason: $authPromptReason, mode });
    if (mode !== 'reset') rememberAuthAttempt();
    emailLoading = true;
    emailError = '';
    if (mode === 'reset') {
      const { error } = await sendPasswordReset(trimmed);
      emailLoading = false;
      if (error) { emailError = error; recordAuthError('email', 'reset_failed'); }
      else sentNotice = `We sent a link to reset your password to ${trimmed}.`;
      return;
    }
    if (mode === 'signup') {
      const { error, confirm } = await signUpWithPassword(trimmed, password);
      emailLoading = false;
      if (error) { emailError = error; recordAuthError('email', 'signup_failed'); }
      else if (confirm) sentNotice = `Confirm your email to finish: we sent a link to ${trimmed}.`;
      // Otherwise the session is live and the modal closes itself.
      return;
    }
    const { error } = await signInWithPassword(trimmed, password);
    emailLoading = false;
    if (error) { emailError = error; recordAuthError('email', 'signin_failed'); }
  }

  // Closing without signing up: count it, and remember it for this visit so
  // the automatic prompts stop (see signupPrompt.ts).
  function dismiss() {
    countStep('auth_modal_dismissed');
    track('auth_modal_dismissed', { reason: $authPromptReason, mode });
    noteSignupPromptDismissed();
    continueAsGuest();
  }

  onMount(() => {
    countStep('auth_modal_shown');
    track('auth_modal_shown', { reason: $authPromptReason });
    return lockBodyScroll();
  });
</script>

<div class="backdrop" role="dialog" aria-modal="true" aria-label="Sign in">
  <div class="modal">
    <button class="modal-close" aria-label="Close" onclick={dismiss}>×</button>
    <div class="modal-logo">
      <span class="logo-cg">Convert</span><span class="logo-cw">Chess</span>
    </div>

    <h2 class="modal-title">{mode === 'signin' ? 'Welcome back' : mode === 'reset' ? 'Reset your password' : promptTitle()}</h2>
    <p class="modal-sub">{mode === 'signin' ? 'Sign in to pick up your lessons, Elo and Arcade scores where you left off.' : mode === 'reset' ? 'Enter your email and we’ll send you a link to choose a new password.' : promptDescription()}</p>

    {#if sentNotice}
      <div class="email-sent">
        <div class="email-sent-icon">✉︎</div>
        <p>{sentNotice}</p>
        <button class="btn-ghost" onclick={() => { sentNotice = ''; switchMode('signin'); }}>
          Back to sign in
        </button>
      </div>
    {:else}
      <button class="btn-google" onclick={handleGoogle} disabled={googleLoading}>
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
          <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4"/>
          <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853"/>
          <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z" fill="#FBBC05"/>
          <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58Z" fill="#EA4335"/>
        </svg>
        {googleLabel()}
      </button>
      {#if googleError}<p class="error-msg">{googleError}</p>{/if}

      <div class="divider"><span>or</span></div>

      <form class="email-group" onsubmit={(e) => { e.preventDefault(); void handleEmail(); }}>
        <label class="sr-only" for="auth-email">Email address</label>
        <input
          id="auth-email"
          type="email"
          autocomplete="email"
          placeholder="your@email.com"
          bind:value={email}
          class="email-input"
          class:input-error={!!emailError}
          disabled={emailLoading}
        />
        {#if mode !== 'reset'}
          <label class="sr-only" for="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            autocomplete={mode === 'signup' ? 'new-password' : 'current-password'}
            placeholder={mode === 'signup' ? 'Choose a password (8+ characters)' : 'Password'}
            bind:value={password}
            class="email-input"
            class:input-error={!!emailError}
            disabled={emailLoading}
          />
        {/if}
        {#if emailError}
          <p class="error-msg">{emailError}</p>
        {/if}
        <button type="submit" class="btn-email" disabled={emailLoading}>
          {emailButtonLabel()}
        </button>
        <p class="mode-switch">
          {#if mode === 'signup'}
            Already have an account? <button type="button" onclick={() => switchMode('signin')}>Sign in</button>
          {:else if mode === 'signin'}
            <button type="button" onclick={() => switchMode('reset')}>Forgot password?</button>
            <span aria-hidden="true">·</span>
            New here? <button type="button" onclick={() => switchMode('signup')}>Create an account</button>
          {:else}
            <button type="button" onclick={() => switchMode('signin')}>Back to sign in</button>
          {/if}
        </p>
      </form>

      <button class="btn-skip" onclick={dismiss}>
        {skipLabel()}
      </button>
      <p class="legal-note">
        By continuing you agree to the <a href="/terms">Terms</a> and acknowledge the
        <a href="/privacy">Privacy Policy</a>.{#if LEADERBOARD_ENABLED} Leaderboard sharing is private by default.{/if}
        We'll send a welcome email, one practice reminder and, after a rating test, a reminder to retest; unsubscribe anytime.
      </p>
    {/if}
  </div>
</div>

<style>
  .mode-switch { margin: 2px 0 0; color: #8f8b84; font-size: .84rem; text-align: center; }
  .mode-switch button { padding: 0; border: 0; background: none; color: #62db84; font: inherit; font-weight: 800; cursor: pointer; }
  .mode-switch button:hover { text-decoration: underline; }
  .mode-switch span { margin: 0 6px; }
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.78);
    display: flex;
    z-index: 1000;
    padding: 16px;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  .modal {
    background: #161512;
    border: 1px solid #2a2a2a;
    border-radius: 20px;
    padding: 40px 32px 32px;
    width: 100%;
    max-width: 400px;
    position: relative;
    margin: auto;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .legal-note { margin: 16px 0 0; color: #77746d; font-size: 0.72rem; line-height: 1.45; text-align: center; }
  .legal-note a { color: #9bba7d; }

  .modal-logo {
    font-size: 1.8rem;
    font-weight: 900;
    letter-spacing: -1px;
    margin-bottom: 24px;
  }
  .logo-cw { color: #fff; }
  .logo-cg { color: #44cc44; }

  .modal-title {
    margin: 0 0 8px;
    font-size: 1.3rem;
    font-weight: 800;
    color: #fff;
    text-align: center;
  }

  .modal-sub {
    margin: 0 0 28px;
    font-size: 0.9rem;
    color: #888;
    text-align: center;
    line-height: 1.5;
  }

  .btn-google {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    background: #fff;
    color: #111;
    border: none;
    border-radius: 12px;
    padding: 13px 20px;
    font-size: 0.95rem;
    font-weight: 700;
    cursor: pointer;
    transition: opacity 0.15s;
    margin-bottom: 20px;
  }
  .btn-google:hover { opacity: 0.9; }

  .divider {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 20px;
    color: #444;
    font-size: 0.8rem;
  }
  .divider::before,
  .divider::after {
    content: '';
    flex: 1;
    height: 1px;
    background: #2a2a2a;
  }
  .divider span { white-space: nowrap; }

  .email-group {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 16px;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }

  .email-input {
    width: 100%;
    background: #0f0f0f;
    border: 1px solid #333;
    border-radius: 10px;
    padding: 12px 14px;
    color: #fff;
    font-size: 0.95rem;
    outline: none;
    transition: border-color 0.15s;
    box-sizing: border-box;
  }
  .email-input:focus { border-color: #44cc44; }
  .email-input.input-error { border-color: #e55; }
  .email-input::placeholder { color: #555; }
  .email-input:disabled { opacity: 0.5; }

  .error-msg {
    margin: 0;
    font-size: 0.8rem;
    color: #e55;
  }

  .btn-email {
    width: 100%;
    background: #44cc44;
    color: #0f0f0f;
    border: none;
    border-radius: 10px;
    padding: 12px 20px;
    font-size: 0.95rem;
    font-weight: 800;
    cursor: pointer;
    transition: opacity 0.15s;
  }
  .btn-email:hover:not(:disabled) { opacity: 0.85; }
  .btn-email:disabled { opacity: 0.5; cursor: default; }

  .btn-skip {
    background: none;
    border: none;
    color: #a8a49c;
    font-size: 0.9rem;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;
    padding: 8px;
    margin-top: 4px;
    transition: color 0.15s;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .btn-skip:hover { color: #d1cdc5; }
  .modal-close { position: absolute; top: 8px; right: 8px; display: grid; width: 44px; height: 44px; place-items: center; border: 0; background: none; color: #8f8b84; font-size: 1.8rem; line-height: 1; cursor: pointer; }
  .modal-close:hover { color: #e8e8e6; }
  .modal-close:focus-visible { outline: 2px solid #7ee29a; outline-offset: -4px; border-radius: 10px; }

  .email-sent {
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    text-align: center;
  }
  .email-sent-icon {
    font-size: 2.5rem;
    margin-bottom: 4px;
  }
  .email-sent p {
    margin: 0;
    color: #ccc;
    font-size: 0.92rem;
    line-height: 1.5;
  }

  .btn-ghost {
    background: none;
    border: 1px solid #333;
    color: #888;
    border-radius: 8px;
    padding: 8px 16px;
    font-size: 0.85rem;
    cursor: pointer;
    margin-top: 4px;
    transition: border-color 0.15s, color 0.15s;
  }
  .btn-ghost:hover { border-color: #555; color: #aaa; }

  @media (max-width: 440px) {
    .modal { padding: 32px 20px 24px; }
  }
</style>
