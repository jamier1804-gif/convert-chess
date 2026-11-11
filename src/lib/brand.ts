// What ConvertChess says about itself. Every page title, description, hero and
// email that states the brand reads from here, so the positioning changes in
// one place.
//
// The line is a promise about where the product is going, so it always travels
// with what is live today (`status`). That keeps a search result or a shared
// link honest: nobody arrives expecting a tactics course that is not there yet.

export const BRAND = {
  name: 'ConvertChess',
  tagline: 'The chess coach that reviews your games.',
  /** The sentence that says what "everything" is. */
  promise: 'Review your games, learn the moves you keep missing in short lessons you play on the board, and prove it against a human-like opponent.',
  /** What is real today. Update when a subject ships. */
  status: 'All four subjects are live now: endgames, tactics, openings and strategy.',
  /** Home page title. */
  homeTitle: 'ConvertChess: the chess coach that reviews your games',
  /** Search and share description for the home page. */
  description:
    'The chess coach that reviews your games: see the mistakes you keep making and fix them with short lessons. Tactics, openings, strategy and endgames live now.',
} as const;

/** Limits search engines show before cutting a result off. */
export const TITLE_MAX = 60;
export const DESCRIPTION_MAX = 160;
