// A returning learner (a lesson to resume on this device) is marked before the first paint, so the home page can hold
// back its first-visit box instead of flashing it before "Continue your lesson". A file, not inline, for the CSP.
try { if (localStorage.getItem('cc-last-course-href')) document.documentElement.dataset.returning = '1'; } catch (e) {}
