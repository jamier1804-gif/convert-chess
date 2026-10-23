export interface PublicLessonGuide {
  overview: string;
  keyIdeas: [string, string, string];
}

// Intentionally public, search-facing explanations. These describe the chess
// concepts without reproducing the protected positions, move trees, answers,
// coaching prompts, or refutations used by the interactive lessons.
const guides: Record<string, PublicLessonGuide> = {
  'pawn-endgame-fundamentals/rule-of-the-square-box': {
    overview: 'The rule of the square is a quick way to decide whether a king can catch a passed pawn without calculating every move. Imagine a square running from the pawn to its promotion rank: if the defending king can enter that square in time, it can usually stop the pawn.',
    keyIdeas: ['Redraw the square after every pawn move.', 'Remember that the side to move can change the result.', 'Use the rule as a calculation shortcut, then check forcing moves.'],
  },
  'pawn-endgame-fundamentals/opposition-white-to-move': {
    overview: 'Opposition occurs when the kings face each other with one square between them. The player who must move often has to give way, so understanding whose turn it is helps you judge whether the attacking king can advance or the defender can hold the position.',
    keyIdeas: ['Identify the key entry squares before moving.', 'Direct opposition is controlled by move order.', 'A pawn move can act as a spare tempo.'],
  },
  'pawn-endgame-fundamentals/distant-opposition-1': {
    overview: 'Distant opposition extends the same king-versus-king idea across three or five squares. By keeping an odd number of squares between the kings, you can force the opponent to approach first and convert the distant alignment into direct opposition.',
    keyIdeas: ['Count the squares between the kings.', 'Preserve the useful alignment as the kings approach.', 'Connect distant opposition to the entry square you need.'],
  },
  'pawn-endgame-fundamentals/pawn-breakthroughs': {
    overview: 'A pawn breakthrough uses a temporary sacrifice to create a passed pawn that cannot be stopped. The important skill is not counting material but calculating which capture opens a file and whether the resulting passer queens before the enemy pawns do.',
    keyIdeas: ['Look for locked pawn chains with two possible captures.', 'Calculate every capture response before sacrificing.', 'Judge the resulting race, including promotion with check.'],
  },
  'pawn-endgame-fundamentals/creating-passed-pawn-1': {
    overview: 'A pawn majority only matters if it can produce a passed pawn. Good technique fixes an enemy pawn, chooses the correct pawn break, and avoids exchanges that leave the remaining pawns blocked or vulnerable to the opposing king.',
    keyIdeas: ['Advance the pawn that preserves your flexible breaks.', 'Use one pawn to distract or fix a defender.', 'Recalculate after every pawn exchange.'],
  },
  'pawn-endgame-fundamentals/promoting-passed-pawn-1': {
    overview: 'Passed pawns are strongest when their king supports them and the enemy king is kept away. Rushing the pawn can lose it; improving the king first often creates a protected route to promotion and removes defensive checks or captures.',
    keyIdeas: ['Check whether the pawn is safe before pushing.', 'Improve the king when the pawn cannot advance securely.', 'Watch for counterplay on the opposite wing.'],
  },
  'pawn-endgame-fundamentals/pawn-race-1': {
    overview: 'Pawn races must be calculated all the way to promotion. Counting moves is only the beginning: a promotion with check, an immediate capture, or the new queen controlling the opponent’s queening square can reverse an apparently simple result.',
    keyIdeas: ['Count both races from the current side to move.', 'Check whether either promotion gives check.', 'Calculate the first queen moves, not just the queening move.'],
  },
  'advanced-pawn-endgames/pawn-draws-1': {
    overview: 'Many king-and-pawn endings are drawn because the defender can stand in front of the pawn and deny the attacking king an entry square. The defensive goal is to keep the king active, retreat at the right moment, and reach a known drawn setup.',
    keyIdeas: ['Get the king in front of the pawn.', 'Keep enough distance to answer king advances.', 'Recognise stalemate and opposition resources near promotion.'],
  },
  'advanced-pawn-endgames/outflank-round-1': {
    overview: 'Outflanking is the practical follow-up to winning the opposition. When the defending king steps aside, the attacker goes around on the opposite side, gaining ground while still controlling the squares the defender needs.',
    keyIdeas: ['Win the opposition before trying to go around.', 'Choose the side that preserves access to the pawn.', 'Do not allow the defender to regain the key squares.'],
  },
  'advanced-pawn-endgames/triangulation-tempo-1': {
    overview: 'Triangulation is a king manoeuvre that returns to the same position after using an extra move. It is useful when you want the board arrangement to stay the same but need the opponent, rather than you, to have the move.',
    keyIdeas: ['Identify the position of mutual zugzwang.', 'Find three king moves that replace a two-move route.', 'Check that the opponent has no useful pawn tempo.'],
  },
  'advanced-pawn-endgames/king-sixth-1': {
    overview: 'A king established on the sixth rank in front of its pawn usually secures the key promotion squares, making the ending winning regardless of whose move it is. Rook pawns and some knight-pawn positions are important exceptions because the edge of the board reduces the king’s room.',
    keyIdeas: ['Place the king ahead of the pawn whenever possible.', 'Use the sixth-rank rule as a guide, not a substitute for calculation.', 'Check edge-pawn stalemate exceptions.'],
  },
  'advanced-pawn-endgames/corresponding-squares-1': {
    overview: 'Corresponding squares are paired king squares: stepping onto one requires the opponent to occupy the other to hold the position. Mapping those pairs reveals longer forms of zugzwang that ordinary opposition alone cannot explain.',
    keyIdeas: ['Start from the critical entry square and work backwards.', 'Treat each defensive square as a required reply.', 'Use spare routes to make the opponent break the correspondence.'],
  },
  'advanced-pawn-endgames/shoulder-check-1': {
    overview: 'A shoulder check uses your king to obstruct the enemy king while travelling toward another target. The shortest geometric route is not always fastest in practice: one sideways step can force the opposing king into a much longer detour.',
    keyIdeas: ['Compare king routes, not just distances.', 'Take away the defender’s direct path.', 'Keep moving toward your own target while blocking theirs.'],
  },
  'advanced-pawn-endgames/connected-pawns-1': {
    overview: 'Connected passed pawns can defend each other as they advance. When one pawn is attacked, pushing its neighbour may create a protected passer, so the defending king must approach carefully and attack from the correct side.',
    keyIdeas: ['Keep the pawns on neighbouring files.', 'Know which pawn should lead and which should protect.', 'Avoid advancing so far that the pawns lose contact.'],
  },
  'advanced-pawn-endgames/outside-passer-1': {
    overview: 'An outside passed pawn is valuable because it pulls the defending king away from the rest of the board. Even when the pawn itself is lost, the time spent catching it can let your king invade and win pawns on the opposite wing.',
    keyIdeas: ['Use the passer as a decoy when direct promotion is impossible.', 'Count the king’s journey to both wings.', 'Time the pawn push so the defender must respond.'],
  },
  'advanced-pawn-endgames/rook-pawn-draws-1': {
    overview: 'Rook pawns create special drawing chances because the defending king can hide in the corner and cannot be driven sideways. The attacker must prevent the king reaching that corner or preserve enough space to avoid stalemate.',
    keyIdeas: ['Identify the correct promotion corner immediately.', 'Keep the defending king out before pushing too far.', 'Check for stalemate whenever the king is boxed in.'],
  },
  'advanced-pawn-endgames/reti-1': {
    overview: 'Réti’s idea shows how diagonal king movement can pursue two goals at once. A king can approach an enemy pawn while moving toward its own pawn, creating a double threat that makes an apparently lost race drawable.',
    keyIdeas: ['Measure king distance with diagonal moves, not straight lines.', 'Move toward two targets simultaneously.', 'Force the opponent to choose which plan to stop.'],
  },
  'queen-vs-pawn-endgames/queen-pawn-1': {
    overview: 'Against an advanced pawn, the queen normally wins by checking the king, attacking or pinning the pawn, and using the pauses created by those threats to bring her own king closer. The defender’s promotion threat must be reassessed after every move.',
    keyIdeas: ['Stop immediate promotion before improving the king.', 'Use checks that also gain control of the pawn.', 'Bring the king close enough to finish without stalemate.'],
  },
  'queen-vs-pawn-endgames/queen-rook-pawn-1': {
    overview: 'An a- or h-pawn on the seventh rank can draw against a queen when the attacking king is too far away. The defending king uses the corner as a stalemate shelter, so the queen must restrain the pawn while her king approaches.',
    keyIdeas: ['Recognise the rook-pawn stalemate fortress.', 'Do not force the king into a corner without a waiting move.', 'Use the queen to contain while the king closes the distance.'],
  },
  'queen-vs-pawn-endgames/queen-bishop-pawn-1': {
    overview: 'A c- or f-pawn near promotion has a related stalemate defence. The queen can stop the pawn easily, but winning requires careful coordination with the king so that forcing the defending king in front of its pawn does not end the game immediately.',
    keyIdeas: ['Treat c- and f-pawns as special cases.', 'Keep the pawn blockaded without accidental stalemate.', 'Advance the king before forcing the final concession.'],
  },
  'rook-endgames/rook-passive-1': {
    overview: 'Passive rook defence places the rook behind its own king on the back rank. Whether it holds depends heavily on the pawn’s file and how much checking distance remains, making this a useful lesson in recognising when a defensive setup is sound and when it is already too cramped.',
    keyIdeas: ['Judge the setup by pawn file and king shelter.', 'Preserve checking room whenever possible.', 'Switch to active checks before passivity becomes fatal.'],
  },
  'rook-endgames/rook-lucena-1': {
    overview: 'The Lucena position is the essential winning method for rook and pawn against rook when the attacking king reaches the promotion square. The attacker builds a bridge with the rook, shielding the king from side checks so the pawn can queen.',
    keyIdeas: ['Recognise the winning Lucena structure.', 'Place the rook far enough away to form the bridge.', 'Use the rook as a shield against side checks.'],
  },
  'rook-endgames/rook-philidor-1': {
    overview: 'The Philidor position is a fundamental defensive setup in rook endings. The defending rook holds the third rank to stop the enemy king advancing; after the pawn moves forward, the rook retreats and checks from behind.',
    keyIdeas: ['Keep the attacking king off the third rank.', 'Wait until the pawn blocks its own king.', 'Create checking distance from the rear.'],
  },
  'rook-endgames/rook-seventh-1': {
    overview: 'A rook placed in front of its own advanced pawn can obstruct promotion and give the defender time to organise checks from behind. Winning often depends on freeing the rook with tempo, while the defender aims to keep the attacking king exposed.',
    keyIdeas: ['Notice when the attacking rook is blocking its pawn.', 'Look for a rook move that gains time with check.', 'For the defender, stay active behind the passed pawn.'],
  },
  'basic-checkmates/queen-rook-ladder': {
    overview: 'A queen and rook can mate by working as a protected ladder. Each heavy piece cuts off a rank or file while the other gives check, steadily reducing the bare king’s space without allowing either attacker to be captured.',
    keyIdeas: ['Keep the queen and rook protecting each other.', 'Cut off one rank or file at a time.', 'Check the enemy king’s escape squares before every check.'],
  },
  'basic-checkmates/two-rook-ladder': {
    overview: 'The two-rook ladder mate alternates checks to push a lone king toward the edge. One rook forms the barrier while the other checks from the next rank or file, then their roles switch until the final mate.',
    keyIdeas: ['Maintain a safe gap between the rooks and king.', 'Alternate the checking rook and barrier rook.', 'Move an attacked rook away before continuing the ladder.'],
  },
  'basic-checkmates/queen-shrink-the-box': {
    overview: 'Queen mate becomes reliable when you first restrict the bare king instead of chasing it with random checks. The queen shrinks the available box, your king approaches to provide support, and the final check covers the remaining escape squares.',
    keyIdeas: ['Use the queen like a knight’s move away to restrict safely.', 'Leave the defender at least one legal move until mate is ready.', 'Bring your king close before delivering the final check.'],
  },
  'basic-checkmates/rook-build-the-barrier': {
    overview: 'A lone rook needs its king to deliver mate. The rook builds a barrier across a rank or file, the king advances to take away more squares, and the box becomes smaller until the defender is trapped on the edge.',
    keyIdeas: ['Keep the rook out of the enemy king’s reach.', 'Use king opposition to force the defender backward.', 'Shrink the box only when the rook remains protected.'],
  },
  'expert-endgames/bn-mate-1': {
    overview: 'Bishop and knight mate has three phases: box the king onto an edge, use the W manoeuvre to drive it from the safe corner to a corner matching the bishop, then use the fixed finish. In the W manoeuvre the knight leads, the king follows, and the bishop closes the escape route behind them.',
    keyIdeas: ['Centralise the king, then use bishop and knight as a protected wall to force the bare king onto an edge.', 'Treat the W as a moving fence: knight leads, king follows, bishop closes the gap.', 'Finish in order: king builds the cage, knight gives the penultimate check, bishop gives mate.'],
  },
  'expert-endgames/vancura-1': {
    overview: 'The lesson contains two distinct defensive systems. Vancura applies when a rook pawn is on the sixth rank with its rook trapped in front: attack the pawn sideways and check the king laterally. Once the pawn reaches the seventh, move behind it. Against other pawns, use the short-side defence and preserve long-side checking distance.',
    keyIdeas: ['Vancura trigger: rook pawn on the sixth, attacking rook in front, defending king near the far corner.', 'Pawn on the sixth: attack sideways; pawn on the seventh: move behind it.', 'For other pawns: king short, rook long, with ideally three files of checking distance.'],
  },
  'expert-endgames/qvr-1': {
    overview: 'A queen beats a rook through a repeatable two-part method. First, coordinate king and queen to reach the Philidor position and force the rook away from its king. If the position has the wrong side to move, use a queen triangle to spend one tempo. Then check from changing angles until one check also attacks the loose rook.',
    keyIdeas: ['Build the Philidor position before chasing the rook.', 'Use the queen triangle only to hand the move to the defender.', 'Once the rook is separated, look for a check that attacks it too.'],
  },
};

export function publicLessonGuide(courseId: string, lessonId: string): PublicLessonGuide | null {
  return guides[`${courseId}/${lessonId}`] ?? null;
}

export function publicLessonGuideKeys(): string[] {
  return Object.keys(guides);
}
