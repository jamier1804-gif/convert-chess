// What ConvertChess says about itself. Every page title, description, hero and
// email that states the brand reads from here, so the positioning changes in
// one place.
//
// The line is a promise about where the product is going, so it always travels
// with what is live today (`status`). That keeps a search result or a shared
// link honest: nobody arrives expecting a tactics course that is not there yet.

export const BRAND = {
  name: 'ConvertChess',
  tagline: 'Everything you need in chess.',
  /** The sentence that says what "everything" is. */
  promise: 'Lessons, practice, game review and your level, five minutes at a time.',
  /** What is real today. Update when a subject ships. */
  status: 'Endgames and tactics are live now. Openings and strategy are on the way.',
  /** Home page title. */
  homeTitle: 'ConvertChess: everything you need in chess',
  /** Search and share description for the home page. */
  description:
    'Everything you need in chess: lessons, practice, game review and a level test in one place. Endgames and tactics are live now; openings and strategy are coming.',
} as const;

/** Limits search engines show before cutting a result off. */
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
