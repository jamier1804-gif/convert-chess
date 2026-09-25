// Seed data for the /endgames/[slug] SEO content template. Deliberately only
// a couple of entries: the brief that introduced this route explicitly
// forbids mass-generating thin pages, and each entry here needs real
// instructional prose plus a real linked course — not a stub.
//
// Add an entry here (and to static/sitemap.xml) only when you're prepared to
// write a genuinely useful explanation for that concept.

export interface RelatedLink {
  label: string;
  href: string;
}

export interface EndgamePage {
  slug: string;
  title: string;
  metaDescription: string;
  intro: string;
  exampleFen: string;
  exampleCaption: string;
  keyIdeas: string[];
  commonMistakes: string[];
  practiceCta: { label: string; href: string };
  relatedCourse: RelatedLink;
  relatedTraining: RelatedLink;
}

export const ENDGAME_PAGES: EndgamePage[] = [
  {
    slug: 'lucena-position',
    title: 'The Lucena Position',
    metaDescription:
      'The Lucena position is the single most important rook endgame technique: how to promote a pawn one step from queening when the defending rook is cutting off your king. Learn the bridge-building method.',
    intro:
      "The Lucena position shows up constantly in rook endgames: you're up a pawn that's one step from promoting, but the defending rook is checking your king from behind, and every attempt to shield it seems to run out of squares. The winning method — known as \"building a bridge\" — uses your own rook to block the checks so your king can walk the pawn home.",
    exampleFen: '3K4/3P1k2/8/8/8/8/3r4/R7 w - - 0 1',
    exampleCaption: "White to move. The pawn is one square from promoting, but the black rook's checks look like they hold the position — until the bridge is built.",
    keyIdeas: [
      'Get your rook to the fourth rank on the file next to the pawn — this is the "bridge."',
      'When the defending rook checks, your rook interposes on the fourth rank, blocking the check.',
      'Your king then walks up in front of the pawn and shields it, and the pawn promotes on the next move.',
      'The technique works with any pawn except a rook pawn (a- or h-file) — those endings are usually drawn instead.',
    ],
    commonMistakes: [
      'Trying to push the king forward before building the bridge — the checks just keep coming.',
      'Putting the rook on the wrong rank — the bridge only works from the fourth rank relative to the pawn.',
      "Not recognising the position at all and instead trying to trade down, throwing away a win.",
    ],
    practiceCta: { label: 'Practice this in Convert It', href: '/convert-it' },
    relatedCourse: { label: 'The Lucena Position course', href: '/courses/lucena-position' },
    relatedTraining: { label: 'Convert It', href: '/convert-it' },
  },
  {
    slug: 'philidor-position',
    title: 'The Philidor Position',
    metaDescription:
      'The Philidor position is the key drawing technique in rook endgames when the defending king reaches the pawn\'s queening square in time. Learn the third-rank defence and when to switch to checking from behind.',
    intro:
      "The Philidor position is the mirror image of the problem the Lucena position solves: instead of converting a win, you're defending a draw. If your king reaches the queening square before the pawn arrives, holding the third rank with your rook keeps the enemy king from ever crossing it — until the pawn advances to the sixth rank, at which point you switch to checking from behind instead.",
    exampleFen: '7r/8/4k3/4p3/8/R7/8/4K3 w - - 0 1',
    exampleCaption: 'Black holds this position with careful rook play on the third rank — a textbook drawn rook ending despite being a pawn down.',
    keyIdeas: [
      'Keep your rook on the third rank (from your side) to stop the enemy king crossing it.',
      'Once the attacking pawn reaches the sixth rank, abandon the third rank and start checking the king from behind instead.',
      'The checks now have room — the pawn is in the way of its own king finding shelter — so the position holds as a draw.',
      'Timing the switch is everything: check too early and the king simply blocks; hold the third rank too long and the pawn queens.',
    ],
    commonMistakes: [
      'Holding the third rank forever, even after the pawn reaches the sixth rank — this loses instead of drawing.',
      'Checking from behind too early, before the pawn has advanced far enough to leave the king exposed.',
      "Passive rook moves instead of committing to the third-rank blockade early enough.",
    ],
    practiceCta: { label: 'Practice this in Hold the Draw', href: '/hold-the-draw' },
    relatedCourse: { label: 'The Philidor Position course', href: '/courses/philidor-position' },
    relatedTraining: { label: 'Hold the Draw', href: '/hold-the-draw' },
  },
];

export function findEndgamePage(slug: string): EndgamePage | null {
  return ENDGAME_PAGES.find((p) => p.slug === slug) ?? null;
}
