const quips = {
  'bn-mate': [
    'Wrong corner, bro. The bishop cannot spawn there. 💀',
    'The king’s corner reservation is being moved to the correct colour.',
    'This is a coordinated escort, not a random-check spam session.',
    'Knight handles the plugs, bishop handles the walls. Facilities team is locked in.',
    'The king has officially lost corner privileges.',
    'One square less. Black’s king is getting the world’s slowest eviction notice.',
    'The W manoeuvre is basically a moving fence with excellent choreography.',
    'No random checks; we are removing squares like they cost rent.',
  ],
  'vancura': [
    'The rook pawn is one step from promotion and acting like it owns the place. 💀',
    'Sideways pressure: the rook is doing crowd control from a safe distance.',
    'King stays near the corner; rook keeps the long-distance Wi-Fi.',
    'That check says “back up” with professional formatting.',
    'Behind the pawn now. The old plan has left the chat.',
    'The king is not allowed to wander off; it has one very important job.',
    'The rook slides away while keeping the pawn under surveillance.',
    'Short side for the king, long side for the rook. Everyone has assigned seating.',
  ],
  qvr: [
    'The king and rook are codependent. We are trying to separate them. 💀',
    'Black’s rook has wandered off; this is a terrible time to lose your chaperone.',
    'The queen is checking from new angles like it found the camera controls.',
    'Same squares, different turn. The triangle just stole a tempo in broad daylight.',
    'The rook has to leave its king, and the queen is waiting with a very specific receipt.',
    'King boxed in, rook isolated. The friendship group chat is in shambles.',
    'One check attacks the king; the other problem is the rook. Double booking.',
    'The Philidor setup is online. Black’s rook is about to disconnect.',
  ],
};

const categoryFor = (id) => id.startsWith('bn-mate-') ? 'bn-mate' : id.startsWith('vancura-') ? 'vancura' : 'qvr';

export function applyFunnyExpertCopy(scenes) {
  for (const scene of scenes) {
    const pool = quips[categoryFor(scene.id)];
    const keys = Object.keys(scene.coachText || {}).sort((a, b) => Number(a) - Number(b));
    scene.funnyCoachText = Object.fromEntries(keys.map((key, index) => [
      key,
      `${scene.coachText[key]}\n\n${pool[(index + Number(key) + Number(scene.id.match(/\d+$/)?.[0] || 0)) % pool.length]}`,
    ]));
    if (scene.completionText) {
      scene.funnyCompletionText = `${scene.completionText}\n\n${pool[(keys.length + Number(scene.id.match(/\d+$/)?.[0] || 0)) % pool.length]}`;
    }
  }
  return scenes;
}
