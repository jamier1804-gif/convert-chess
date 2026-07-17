// Client-side route gate for Premium-only curriculum courses.
// Used by /train/[courseId], /train/[courseId]/[levelId], and
// /countdown/[courseId] — any page that should reject free-tier
// users who deep-link to a locked course.
//
// On call: if the course is locked AND tier info is loaded AND the user
// isn't Premium, pop the paywall modal and bounce them to the home page.
// Safe to call reactively; we de-dupe so back-to-back triggers don't
// spam multiple redirects.

import { get } from 'svelte/store';
import { goto } from '$app/navigation';
import { browser } from '$app/environment';
import { tierState } from '$lib/stores/tier';
import { isCourseLocked } from '$lib/data/courses';
import { showFeaturePaywall } from '$lib/stores/paywall';

let lastTriggered: string | null = null;

export function gateCourse(courseId: string): void {
  if (!browser) return;
  // DEV OVERRIDE: skip the gate entirely on local dev so locked courses
  // open without bouncing to home. Production keeps the gate.
  if (import.meta.env.DEV) return;
  const s = get(tierState);
  if (!s.loaded) return;  // Wait — first paint may run before tier loads.

  const premium = s.subscription_status === 'active'
    || (s.trial_ends_at != null && Date.parse(s.trial_ends_at) > Date.now());

  if (!isCourseLocked(courseId, premium)) {
    lastTriggered = null;  // Allow re-trigger if they navigate elsewhere and back.
    return;
  }

  if (lastTriggered === courseId) return;
  lastTriggered = courseId;

  showFeaturePaywall('curriculum');
  goto('/', { replaceState: true });
}
