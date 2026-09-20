// One-off migration: restructure static/courses/rook-endgames.json (old
// Course shape) into the new Track > Course > Line model. Run once, then
// this file can be deleted — kept only for the record of what the
// migration did.
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';

const OLD_PATH = 'static/courses/rook-endgames.json';
const NEW_COURSE_PATH = 'static/courses/lucena-position.json';
const TRACKS_PATH = 'static/tracks.json';

const old = JSON.parse(readFileSync(OLD_PATH, 'utf-8'));
const line = old.lines[0];
line.id = 'checks-from-behind';
line.name = 'Checks From Behind';
line.distinctnessNote =
  "The baseline Lucena setup: pawn on a central file, the defending king cut off two files away, " +
  "and the defending rook checking from directly behind the pawn along its file. Every other line " +
  "in this course changes at least one of: the direction the defender checks from, which side the " +
  "defending king is cut off toward, the pawn's file (including the rook-pawn exception), or the " +
  "winning idea required at the key decision point.";

const course = {
  id: 'lucena-position',
  trackId: 'rook-endgames',
  title: 'The Lucena Position',
  description:
    'Rook and pawn vs rook, pawn one step from queening. The single most important rook-endgame ' +
    'technique — learn every situation where the winning method changes.',
  lines: [line],
};
writeFileSync(NEW_COURSE_PATH, JSON.stringify(course, null, 2));
console.log(`wrote ${NEW_COURSE_PATH}, line id: ${line.id}`);

const tracks = {
  tracks: [
    {
      id: 'rook-endgames',
      title: 'Rook Endgame Essentials',
      description: 'Lucena, Philidor, and the other rook-endgame techniques every improving player needs.',
      courses: [
        { id: 'lucena-position', title: 'The Lucena Position', description: course.description, available: true },
        { id: 'philidor-position', title: 'The Philidor Position', description: 'The key drawing technique when the defending king reaches the third rank in time.', available: false },
        { id: 'short-side-defense', title: 'Short-Side Defense', description: 'Defending rook endgames by giving checks from the short side.', available: false },
        { id: 'vancura-position', title: 'The Vancura Defense', description: 'Drawing a rook-pawn-down endgame by attacking the pawn from the side.', available: false },
      ],
    },
  ],
};
writeFileSync(TRACKS_PATH, JSON.stringify(tracks, null, 2));
console.log(`wrote ${TRACKS_PATH}`);

if (existsSync(OLD_PATH)) {
  unlinkSync(OLD_PATH);
  console.log(`removed old ${OLD_PATH}`);
}
