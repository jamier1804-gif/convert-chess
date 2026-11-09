// What ConvertChess says about itself. Every page title, description, hero and
// email that states the brand reads from here, so the positioning changes in
// one place.
//
// The line is a promise about where the product is going, so it always travels
// with what is live today (`status`). That keeps a search result or a shared
// link honest: nobody arrives expecting a tactics course that is not there yet.

export const BRAND = {
  name: 'ConvertChess',
  tagline: 'Become a better chess player.',
  /** The sentence that says what "everything" is. */
  promise: 'Learn new skills, practise against opponents, analyse your games and track your improvement.',
  /** What is real today. Update when a subject ships. */
  status: 'All four subjects are live now: endgames, tactics, openings and strategy.',
  /** Home page title. */
  homeTitle: 'ConvertChess: become a better chess player',
  /** Search and share description for the home page. */
  description:
    'Become a better chess player: lessons, practice, game review and a level test. Endgames, tactics, openings and strategy live now.',
} as const;

/** Limits search engines show before cutting a result off. */
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
