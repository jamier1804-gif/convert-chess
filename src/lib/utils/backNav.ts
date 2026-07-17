import { afterNavigate, goto } from '$app/navigation';

/**
 * Wires up a "back" handler that preserves scroll position when the user
 * arrived via in-app navigation. Call at the top of a page's <script>.
 * Returns a function to attach to the back link/button.
 */
export function useBack(fallback = '/') {
  let canGoBack = false;

  afterNavigate(({ from }) => {
    canGoBack = from !== null;
  });

  return function goBack(event?: Event) {
    event?.preventDefault();
    if (canGoBack) {
      history.back();
    } else {
      goto(fallback);
    }
  };
}
