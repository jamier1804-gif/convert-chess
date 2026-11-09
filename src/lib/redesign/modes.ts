// Practice modes, written once and subject-agnostic. A mode is a way of
// practising (convert a win, hold a draw, judge a move); a subject is what it
// is practised on. Each mode lists the subjects it is live for, so shipping
// "Safe or Blunder" for tactics means adding one entry here, not a new mode.

import type { IconKey } from '$lib/components/redesign/ShellIcon.svelte';
import type { SubjectId } from './subjects';

export interface ModeSubject {
  /** Where the mode starts for this subject; null until it is built. */
  href: string | null;
  /** A position that shows the mode on the card. */
  fen?: string;
}

export interface PracticeMode {
  id: string;
  name: string;
  /** Written without a subject in it: it has to read true for any of them. */
  text: string;
  icon: IconKey;
  subjects: Partial<Record<SubjectId, ModeSubject>>;
}

export const MODES: PracticeMode[] = [
  {
    id: 'safe-or-blunder', name: 'Safe or Blunder', icon: 'bolt',
    text: 'Is the next move sound? Decide fast, then see why.',
    subjects: {
      endgames: { href: '/safe-or-blunder', fen: '8/8/3k4/8/3K4/4P3/8/8 w - - 0 1' },
      tactics: { href: '/safe-or-blunder?subject=tactics' }, openings: { href: '/safe-or-blunder?subject=openings' }, strategy: { href: '/safe-or-blunder?subject=strategy' },
    },
  },
  {
    id: 'play-a-bot', name: 'Play Maia', icon: 'play',
    text: 'Put it all together in a full game against a human-like opponent.',
    subjects: { tactics: { href: '/play-bot' }, openings: { href: '/play-bot' }, strategy: { href: '/play-bot' }, endgames: { href: '/play-bot' } },
  },
  {
    id: 'convert-it', name: 'Convert It', icon: 'sword',
    text: 'Take a winning position all the way home against an opponent.',
    subjects: {
      endgames: { href: '/convert-it', fen: '8/8/8/5k2/8/3P4/3K4/8 w - - 0 1' },
      tactics: { href: null }, strategy: { href: null },
    },
  },
  {
    id: 'puzzle-rush', name: 'Puzzle Rush', icon: 'target',
    text: 'Solve as many puzzles as you can before the clock runs out.',
    subjects: {
      endgames: { href: '/endgame-rush/mixed?time=120', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1' },
      tactics: { href: '/practice/tactics-rush', fen: '6k1/5ppp/8/3q4/4N3/8/5PPP/6K1 w - - 0 1' },
    },
  },
  {
    id: 'hold-the-draw', name: 'Hold the Draw', icon: 'shield',
    text: 'Defend a position that looks lost and save the half point.',
    subjects: {
      endgames: { href: '/hold-the-draw', fen: '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1' },
      tactics: { href: null }, strategy: { href: null },
    },
  },
  {
    id: 'name-it', name: 'Name the Tactic', icon: 'spark',
    text: 'See a real position, name the idea, then play the winning line.',
    subjects: { tactics: { href: '/practice/name-it', fen: '6k1/5ppp/8/3q4/4N3/8/5PPP/6K1 w - - 0 1' } },
  },
  {
    id: 'spot-it', name: 'Spot It', icon: 'search',
    text: 'Click the weak pawn, the outpost or the open file in real games.',
    subjects: { strategy: { href: '/practice/spot-it' } },
  },
];

/** The mode's entry for a subject, if the mode applies to it at all. */
export const forSubject = (mode: PracticeMode, subject: SubjectId) => mode.subjects[subject];
export const isLive = (mode: PracticeMode, subject?: SubjectId) =>
  subject ? !!mode.subjects[subject]?.href : Object.values(mode.subjects).some((s) => s?.href);
