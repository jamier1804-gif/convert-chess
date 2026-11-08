const suppliedExpertCopy = {
  "bn-mate-5": {
    "1": "A REAL game. We're White, about to watch a grandmaster execute bishop and knight mate.\n\nThis time our bishop is DARK-SQUARED, so the mating corners are a1 and h8. Black's king is on the first rank, and we need to push him towards the right corner. Start by bringing our king closer.\n\nPlay Kd5.",
    "3": "Keep approaching. No rushed checks, no random knight throws.\n\nGet the king close enough to take away Black's escape routes. Even grandmasters spend half this ending walking their king around.\n\nPlay Ke4.",
    "5": "Our king controls e2, f2 and g2, so Black can't escape into the second rank.\n\nWe keep him on the first rank, where we can force him towards a1.\n\nPlay Kf3.",
    "7": "Black's king went to g1.\n\nOur bishop controls h2, closing another escape square. The king covers nearby squares, the bishop the diagonals, and the knight is about to start causing problems.\n\nPlay Bf4.",
    "9": "Black hid in h1: wrong corner for us.\n\nOur dark-squared bishop can't mate there, so force Black along the first rank towards a1. The knight heads for f2 to help cut off the corner.\n\nPlay Nd3.",
    "11": "Nf2 covers h1, stopping Black returning to that corner.\n\nHis favourite hiding spot is blocked, so he has to move towards the queenside. Sorry, your reservation is for a1.\n\nPlay Nf2.",
    "13": "Black stepped to f1.\n\nBh2 controls g1, so he can't retreat that way. The technique is removing the squares behind Black so he can't turn around.\n\nPlay Bh2.",
    "15": "Black's king moved to e1.\n\nNe4 controls d2, stopping him escaping into the centre. This is the W manoeuvre idea: the knight closes a square, the rest hold the wall.\n\nPlay Ne4.",
    "17": "Black came back to f1.\n\nNd2+ checks, controlling b1 and b3, and Black returns to e1. THIS is a useful check: it restricts him instead of letting him escape.\n\nPlay Nd2+.",
    "19": "Follow with our king.\n\nFrom e3 it controls e2 and f2. Black is still stuck on the first rank, and we keep the cage while pushing it towards the queenside. Patience matters here.\n\nPlay Ke3.",
    "21": "Black's king reached d1, so follow with Kd3.\n\nOur king controls c2, d2 and e2, keeping Black on the first rank and out of the centre. A very intimidating neighbour.\n\nPlay Kd3.",
    "23": "Black stepped back to e1.\n\nBg3+ checks along the diagonal and pushes Black towards d1, closer to the a1 corner. The h1 corner is a distant memory.\n\nPlay Bg3+.",
    "25": "The knight heads towards b2.\n\nFrom c4 it controls d2 and b2, and on b2 it will also control d1. A mobile roadblock: annoying and effective.\n\nPlay Nc4.",
    "27": "Black's king went to c1.\n\nA quiet move: Bh4 controls e1 along the diagonal, stopping him reversing. No dramatic check needed.\n\nPlay Bh4.",
    "29": "Black returned to d1.\n\nNb2+ controls d1 while the bishop controls e1, forcing him towards c1. We're almost at the a-file, and we're STILL not letting him leave.\n\nPlay Nb2+.",
    "31": "Follow with our king.\n\nFrom c3 it controls c2 and d2 and protects the knight, so the net stays intact without leaving anything hanging.\n\nPlay Kc3.",
    "33": "Black's king went to b1, so our king goes to b3.\n\nWe keep the kings opposite each other and control the squares he'd need. The target corner is a1, and we're close.\n\nPlay Kb3.",
    "35": "Black stepped back to c1.\n\nBg5+ checks along the long diagonal, keeping Black confined to the left side. Every remaining move must preserve the cage. No heroics.\n\nPlay Bg5+.",
    "37": "Black moved to b1.\n\nBring the knight back to c4: it controls b2, keeping that escape square closed. We're arranging the final net, not rushing the mate.\n\nPlay Nc4.",
    "39": "Black reached a1: THE CORRECT CORNER. Our dark-squared bishop can mate here.\n\nBh6 is a waiting move, but it still controls c1. We keep the net and let Black make the move we need. No stalemate at the finish line.\n\nPlay Bh6.",
    "41": "Black had to come out to b1.\n\nNa3+ covers b1 and forces the king back to a1, exactly where we want him. The knight's done its job and the bishop is ready.\n\nPlay Na3+.",
    "43": "AND THERE IT IS. CHECKMATE.\n\nThe bishop attacks a1 along the long diagonal, our king controls a2 and b2, and the knight covers b1. Nowhere to go.\n\nPlay Bg7#.",
    "completion": "CHECKMATE.\n\nExactly as Ivanchuk played it.\n\nA dark-squared bishop, a dark-squared corner, and a long sequence of perfectly coordinated moves.\n\nThe method is the same as before.\n\nKeep Black's king trapped along the edge.\n\nUse the knight to cut off escape squares.\n\nFollow with your king.\n\nUse the bishop to close the diagonal gaps.\n\nAnd once the king reaches the correct corner, deliver the familiar knight-check-then-bishop-mate pattern.\n\nThe bishop's colour changed.\n\nThe target corner changed.\n\nBut the underlying technique didn't.\n\nThis is why grandmasters study endgames.\n\nNot because they're expecting to get bishop and knight mate every Tuesday.\n\nBut because when the position appears, you REALLY don't want to spend fifty moves improvising while your opponent watches you struggle.\n\nIvanchuk knew the assignment.\n\nAnd submitted it with checkmate."
  },
  "bn-mate-6": {
    "1": "Final example, another real game. We're White, and this time our bishop controls LIGHT squares, so the correct corners are a8 and h1. h1 is closer to Black's king, so that's where we send him.\n\nStart with Ne2: it controls c1 and c3, closing off queenside escapes. Same coordinated king-driving technique, different grandmasters.\n\nPlay Ne2.",
    "3": "Black's king moved to d2. Bring ours to e4.\n\nWe approach while preparing to force him towards the h-file. The king does the heavy lifting; the bishop and knight close the exits.\n\nPlay Ke4.",
    "5": "Black's king went to e1.\n\nKe3 controls d2 and f2, so he can't escape into the second rank. We keep him confined while steering him towards h1.\n\nPlay Ke3.",
    "7": "Black stepped to f1.\n\nNf4+ is the clever part: the knight leaves e2 and opens the bishop's diagonal, so the bishop gives a discovered check. Actual teamwork.\n\nPlay Nf4+.",
    "9": "Black's king returned to e1.\n\nFrom c2 the bishop controls d1, closing the queenside route, so he has to continue towards the h-file. That's how you steer a king without checking it every move.\n\nPlay Bc2.",
    "11": "Black went back to f1.\n\nA waiting move: the bishop still controls d1 and keeps the queenside exit shut while Black has to move. Passive-aggressive, and effective.\n\nPlay Bb3.",
    "13": "Black returned to e1.\n\nNg2+ checks and forces him back towards f1, keeping the chase going in the direction our pieces want.\n\nPlay Ng2+.",
    "15": "Follow with our king.\n\nFrom f3 it controls e2 and f2 and protects the knight. The knight forces the route, the bishop seals exits, and the king takes the remaining squares.\n\nPlay Kf3.",
    "17": "Black's king went to g1.\n\nKg3 controls f2 and h2, keeping him trapped near the edge. From here we continue the position as a training line to show how to finish it.\n\nPlay Kg3.",
    "19": "Black's king moved to f1.\n\nBd1 controls e2, keeping the king from escaping through that square. We keep building the net instead of rushing checks.\n\nPlay Bd1.",
    "21": "Black returned to g1.\n\nBe2 controls f1, leaving him only h1. THERE IT IS: the correct light-squared corner. The knight can now prepare the final attack.\n\nPlay Be2.",
    "23": "Black's king is in h1. Perfect.\n\nBring the knight to h3 for the final forcing check, starting with Nf4. Don't get impatient: the finish is being assembled.\n\nPlay Nf4.",
    "25": "Black had to step out to g1.\n\nNh3+ checks while the bishop controls f1, forcing him back into h1. The penultimate check: the exact mating pattern from the start.\n\nPlay Nh3+.",
    "27": "And there it is. CHECKMATE.\n\nThe bishop attacks h1 along the long diagonal, our king controls g2 and h2, and the knight covers g1. Three awkward pieces became a checkmating machine.\n\nPlay Bf3#.",
    "completion": "GG. Checkmate in the correct light-squared corner.\n\nRemember, Duda resigned after Firouzja played Kg3 in the real game.\n\nThe remaining moves were a training continuation demonstrating the finish.\n\nAnd the technique was exactly what we've been practising.\n\nFirst, identify the correct corner based on your bishop's colour.\n\nThen use your king, bishop and knight to drive the enemy king towards it.\n\nKeep the pieces protected, close the escape squares, and save your checks for the moments when they actually tighten the net.\n\nFinally, the knight delivers the penultimate check and the bishop finishes with mate.\n\nAnd that's Bishop and Knight Mate.\n\nWe started by stalemating a king because we trapped him in the wrong corner.\n\nThen we learned the correct mating pattern.\n\nThen we spent an entire lesson pushing a king across the board with a knight that moves in a ridiculous W shape.\n\nAnd finally we watched two grandmasters demonstrate why this technique is worth memorising.\n\nThree pieces.\n\nOne enemy king.\n\nApproximately seventeen different ways to accidentally waste your own time.\n\nBut once you know the pattern, the position is completely winning.\n\nGG. Bishop and knight mate mastered. 💀"
  }
};

Object.assign(suppliedExpertCopy, {
  "vancura-1": {
    "1": "Welcome to the Vancura Defence: we defend a rook endgame by annoying the enemy king from six squares away.\n\nWhite has an a-pawn on the sixth rank, his rook stuck in front on a8, and our king is safe on g7. Our rook attacks the pawn from the SIDE, so White's rook can't leave a8 or we take the pawn.\n\nPlay Rf6.",
    "3": "White's king can now protect the pawn on a6, which would let his rook finally move. We can't allow that.\n\nSwitch from attacking the pawn to attacking the KING: the lateral check drives it away before it finds shelter. The **only drawing move**.\n\nPlay Rf5+.",
    "5": "White's king advanced again. Bro did not take the hint.\n\nCheck again: stop it reaching a7, where it could free the rook and support promotion. Every time he approaches, he deals with another check.\n\nPlay Rf6+.",
    "7": "White's king reached b7, and one more useful move could free his rook.\n\nChange ranks and check again: we're stopping his king from settling where it needs to be.\n\nPlay Rf7+.",
    "9": "White's king retreated to the sixth rank. Perfect.\n\nWe check the king AND return to attacking the pawn on a6. The same rook keeps switching between harassing the king and threatening the pawn.\n\nPlay Rf6+.",
    "11": "White's king stepped away from the pawn to escape the checks.\n\nNo immediate threat, so move our king to h7: its job is to stay safely on g7 or h7 while the rook defends.\n\nPlay Kh7.",
    "13": "White's king attacks our rook, so we respond, but without leaving the sixth rank and releasing the pawn.\n\nSlide sideways to b6: the rook still attacks a6.\n\nPlay Rb6.",
    "15": "White pushed the pawn to a7, so the sixth-rank side attack is no longer the plan.\n\nOur rook goes BEHIND the pawn. White's rook is stuck on a8, because moving it lets us capture the pawn.\n\nPlay Ra6.",
    "17": "White's king is coming for our rook again, but we don't need to fight it: retreat down the a-file.\n\nWe're still behind the pawn, now outside the king's reach. The pawn is one square from promotion, yet his rook still blocks the way.\n\nPlay Ra1.",
    "completion": "DRAW SECURED.\n\nThat's the Vancura Defence.\n\nAnd the important thing is remembering the sequence of ideas.\n\nWhen the rook pawn is on a6, attack it from the side.\n\nWhen White's king approaches, check laterally.\n\nWhen the king attacks your rook, slide along the sixth rank while maintaining pressure on the pawn.\n\nAnd when the pawn reaches a7, get your rook BEHIND it.\n\nThroughout the entire process, keep your king safely on g7 or h7.\n\nWe're not trying to capture the pawn immediately.\n\nWe're trying to make it impossible for White to free his rook and promote.\n\nIt's an absurdly effective defence.\n\nOne rook runs the entire operation.\n\nThe king sits near the corner.\n\nAnd White spends the whole game trying to make one pawn move.\n\nActual psychological warfare. 💀"
  },
  "vancura-2": {
    "1": "Let's test something. We just learned Vancura attacks the rook pawn from the SIDE, but most rook-ending rules say to put your rook BEHIND a passed pawn.\n\nSo why not follow that rule here? It seems sensible, textbook, and like it cannot possibly go wrong.\n\nPlay Ra1.",
    "3": "White's king approaches his pawn, and we're stuck checking from behind.\n\nUnlike the proper Vancura setup, we aren't attacking the pawn sideways or using lateral checks, so our options are limited.\n\nPlay Rb1+.",
    "5": "White's king stepped onto the a-file. Check again.\n\nWe're still trying to stop him reaching the pawn, but every check from behind lets him improve.\n\nPlay Ra1+.",
    "7": "White's king keeps advancing, so we check again: another king move, another square closer to a7.\n\nWe're running out of ways to interfere. This is what happens when you follow a general rule without checking whether the position needs an exception.\n\nPlay Rb1+.",
    "completion": "WE LOSE.\n\nWhite's king reaches a7, directly in front of its own pawn.\n\nAnd from there, our checks from behind can't reach him.\n\nNow White's rook can move away from a8, and the pawn is free to promote.\n\nThat's why the Vancura setup is special.\n\n**Against a rook pawn on the sixth rank with the attacking rook trapped in front, your defending rook needs to attack from the SIDE first.**\n\nGoing behind the pawn too early gives White's king a safe route forward.\n\nWe followed the usual rook-endgame rule.\n\nUnfortunately, this was the one position where the usual rule needed an exception.\n\nWe brought the correct strategy to the wrong situation.\n\nAnd White has very politely punished us for it."
  },
  "vancura-3": {
    "1": "Now what happens AFTER the pawn reaches a7. Our rook is behind it, and White's rook is trapped on a8: if it leaves, we capture a7.\n\nOne more detail: our king must stay on g7 or h7, since those squares stop White's rook escaping with a skewer. Stay near the corner.\n\nPlay Kh7.",
    "3": "White's king reached b7, defending the pawn and threatening to free his rook. Respond now.\n\nCheck from behind: the **only drawing move**. It forces his king away before he can coordinate with the pawn and rook.\n\nPlay Rb1+.",
    "5": "White's king moved off the b-file. Perfect.\n\nReturn to a1, directly behind the pawn. He can bring his king towards b7 again, and we check him away again. A deeply annoying loop for the attacker.\n\nPlay Ra1.",
    "completion": "DRAW.\n\nOnce White's pawn reaches a7, the Vancura defence switches to a new routine.\n\nKeep the rook behind the pawn.\n\nWhen White's king reaches b7, check from behind.\n\nWhen the king leaves, return behind the pawn.\n\nAnd most importantly, keep your own king on g7 or h7 so White can't exploit the h-file with a skewer.\n\nThat's the whole system.\n\nWhite has an advanced pawn, an active king, and a rook.\n\nYet he's stuck trying the same approach over and over.\n\nThe attacking side is doing all the running.\n\nWe're just operating a revolving door."
  },
  "vancura-4": {
    "1": "Same position. We were told to keep our king on g7 or h7, but surely the centre is more active?\n\nKf7 gets our king closer to defending the pawn. Sounds reasonable, except we've abandoned the squares keeping White's rook under control, and White has noticed.\n\nPlay Kf7.",
    "3": "White's rook escaped from a8: our king left g7, so it no longer controls h8.\n\nWhite can now make trouble on the seventh rank while his pawn is about to promote, so we have to take it. Surely we won't learn why White wanted that.\n\nPlay Rxa7.",
    "5": "The check along the seventh rank comes with our king in front of our rook on a7. That's bad.\n\nMoving the king exposes the rook behind it: a skewer. The pawn was the bait, and the rook was the prize.\n\nPlay Ke6.",
    "completion": "WE LOSE THE ROOK.\n\nWhite checked our king along the seventh rank, and when the king moved, White captured our rook on a7.\n\nA classic skewer.\n\nThe mistake was Kf7 at the beginning.\n\nOur king abandoned the defensive squares on g7 and h7, allowing White's rook to escape with a dangerous threat.\n\nThat's why the king's placement is non-negotiable.\n\nWhen the rook pawn is on the seventh rank, **keep your king on g7 or h7** in this setup.\n\nWe moved one square to become more active and accidentally turned the entire position into a free rook giveaway.\n\nThe king really said \"I want to help\" and made everything approximately one hundred times worse."
  },
  "vancura-5": {
    "1": "This is NOT the Vancura Defence: White has an f-pawn, not a rook pawn, so we use the general **short-side defence**.\n\nThe pawn splits the board: g and h are the SHORT side, a to e the LONG side. King on the short side, rook on the long side: the rook needs distance, ideally three files, to check from the side.\n\nPlay Kg7.",
    "3": "White's rook gives check. Fine.\n\nStay on the short side: our king is still close to f8, the promotion square, and the rook still has room on the long side.\n\nPlay Kg8.",
    "5": "White's king reached f6, beside his pawn. Now the reason we kept the long side clear.\n\nCheck from THREE files away: enough distance to keep checking without his king chasing the rook. If he chases it, he leaves the pawn: can't do both.\n\nPlay Rc6+.",
    "7": "White's king moved towards our rook, which means AWAY from his pawn.\n\nKeep checking from the long side. We're pulling him far enough that the pawn loses its protection.\n\nPlay Rc5+.",
    "9": "The checks have dragged White's king away, and now f5 is undefended.\n\nTake it. All White's work advancing the pawn ended with our rook calmly collecting it. Defending by being the most irritating distance away.\n\nPlay Rxf5.",
    "completion": "DRAW.\n\nWhite's pawn is gone, so there's no promotion threat left.\n\nAnd the whole defence worked because we arranged our pieces properly.\n\nKing on the short side.\n\nRook on the long side.\n\nCheck from a distance.\n\nIf the attacking king chases the rook, it leaves the pawn behind.\n\nThen take the pawn.\n\nThis is one of those endgames where the placement of the defending king matters more than how active it looks.\n\nOur king stayed on the small side of the board.\n\nOur rook got enough space to cause problems.\n\nAnd White's king spent the entire example chasing a rook instead of protecting its own pawn.\n\nVery unfortunate multitasking failure."
  },
  "vancura-6": {
    "1": "Same position, but now the common mistake: move the king to the LONG side with Ke8.\n\nIt looks natural and centralising, but we've occupied the part of the board where our rook needs checking distance. We've made the rook's job impossible before it starts.\n\nPlay Ke8.",
    "3": "White's king moved to f6, beside the pawn, so we attack the pawn.\n\nNormally we'd pull his king away with long-side checks, but our king is in the way and leaves the rook no useful space.\n\nPlay Rc5.",
    "5": "White's rook gives check, and our king has to move even further from the pawn.\n\nWe wanted it close enough to control the promotion square. Instead we're pushed around on the long side.\n\nPlay Kd7.",
    "7": "White's king reached g6 and protects the pawn. The big problem: our king went to the long side, so the rook never got its lateral checking distance.\n\nSo we try checks from BEHIND: the emergency backup plan. White's king is already too well placed.\n\nPlay Rc1.",
    "9": "White pushed the pawn to f6, and we check.\n\nMaybe we can force the king away, maybe the endgame will be kind. Unfortunately, White has somewhere safe to hide, and then we're out of checks.\n\nPlay Rg1+.",
    "completion": "WHITE WINS.\n\nHis king shelters on f7, right beside the pawn, and our checks are finished.\n\nWe can't stop promotion.\n\nAnd the mistake happened right at the beginning.\n\n**Ke8 put our king on the LONG side.**\n\nThat's where our rook needed room to deliver lateral checks.\n\nSo instead of keeping the king on the short side and the rook far away, we let White's king approach safely.\n\nCompare this with Example 5.\n\nThere, the rook had enough distance to check White's king away from the pawn.\n\nHere, we lost that distance and never recovered.\n\nWe didn't lose because of some complicated tactical combination.\n\nWe lost because our pieces were standing on the wrong sides of a pawn.\n\nChess has somehow turned seating arrangements into a winning strategy."
  },
  "vancura-7": {
    "1": "A real game. We're Black.\n\nWhite has an a-pawn on the sixth, his rook stuck in front of it on a8, and our king is on g7.\n\nThat's THE VANCURA SETUP, and Gracs recognised it. Our rook attacks the pawn from the side.\n\nPlay Rf6.",
    "3": "White's king moved to e5, attacking our rook.\n\nThe checklist: slide along the sixth rank while keeping the sideways attack on a6. The rook is safe, the pawn is still attacked, and White hasn't progressed.\n\nPlay Rb6.",
    "completion": "DRAW.\n\nAnd this is where the actual game ended.\n\nPortisch and Gracs agreed to the draw because Black had established the correct Vancura Defence.\n\nThe conditions were all there.\n\nRook pawn on a6.\n\nAttacking rook trapped in front on a8.\n\nDefending king safely on g7.\n\nDefending rook attacking sideways with enough room to check the approaching king.\n\nOnce you recognise that structure, the moves become much easier to find.\n\nThat's the real value of learning theoretical endgames.\n\nYou're not memorising random rook movements.\n\nYou're learning to look at a position and realise:\n\n\"Oh. I've seen this exact nonsense before.\"\n\nAnd suddenly a difficult rook ending becomes a manageable defensive routine.\n\nGG. Half point secured. 💀"
  }
});

Object.assign(suppliedExpertCopy, {
  "qvr-1": {
    "1": "Welcome to Queen against Rook. A queen should beat a rook, but Black's king and rook protect each other, and even strong players struggle here.\n\nOur goal is the **Philidor position**: Black's king on b8, rook on b7, our king on c6, queen on a5. With Black to move, it forces the king and rook apart. First we have to get there: Black's rook is on b3, so push the king towards the corner.\n\nPlay Qe5+.",
    "3": "Black's king went to a7. Good: we're pushing him towards the edge.\n\nCheck again. We want him confined near the corner, where our king and queen can restrict his squares. We're separating two pieces who keep covering for each other.\n\nPlay Qc5+.",
    "5": "Black's king returned to b8. Perfect.\n\nBring our king to c6, the king's square in the Philidor setup: it controls b7 and c7, right in front of Black's king. The queen can't do this alone.\n\nPlay Kc6.",
    "7": "Black's rook came back to b7, shielding its king. Now the important move.\n\nLOOK: Black's king on b8, rook on b7, our king on c6, queen on a5. That's the Philidor position, and **it's BLACK'S TURN**. Whatever he does, the king and rook can't keep their arrangement.\n\nPlay Qa5.",
    "9": "Black chose the toughest defence: his rook ran as far from our king as possible.\n\nBut now it isn't next to its king, so we check from different angles until one check also attacks the rook: a check turned into a double attack.\n\nPlay Qe5+.",
    "11": "Black's king went to a7. Check again.\n\nEach check forces a reply while we reposition the queen. The rook is too far to help, and Black gets no free move.\n\nPlay Qd4+.",
    "13": "Black's king retreated to a8.\n\nNow check along the back rank. The queen keeps changing the direction of the attack: we're looking for the angle that catches king and rook in one move.\n\nPlay Qh8+.",
    "15": "Black's king stepped to a7, AND NOW WE HAVE IT.\n\nThis checks the king AND attacks his rook on b1 along the diagonal: a **checking double attack**. Black must answer the check, so he can't save the rook.\n\nPlay Qh7+.",
    "17": "Black's king moved out of check, and there's the rook.\n\nTake it. We separated king and rook, checked from several angles, and captured the defender.\n\nPlay Qxb1.",
    "completion": "GG. We won the rook.\n\nThe main technique is to reach the Philidor position **with Black to move**.\n\nThat forces Black's rook away from its king.\n\nOnce the rook is isolated, we use checks from changing angles until one of them attacks both the king and rook.\n\nThen Black has to answer the check, and we collect the rook.\n\nSimple in theory.\n\nIn practice, we're coordinating exact piece squares, managing whose turn it is, and searching for a tactical double attack.\n\nAll because one rook decided to have a very clingy relationship with its king.\n\nNext problem: what happens if we reach the Philidor position, but it's OUR turn?\n\nBecause apparently the board being correct isn't enough.\n\nThe timing has to be correct too."
  },
  "qvr-2": {
    "1": "Same Philidor position, but it's OUR turn.\n\nA wrong move could break the cage or allow a rook check. We must give Black the move without changing the arrangement: the **queen triangle**, three queen moves that return to the same position with Black to move.\n\nPlay Qe5+.",
    "3": "Black's king was forced from b8 to a8.\n\nCheck along a different diagonal, forcing him back towards b8 while the rook stays beside it. The second leg of the triangle. We're manipulating move order so Black must break his own setup: 'No, YOU go first.'\n\nPlay Qa1+.",
    "5": "Black's king returned to b8. Complete the triangle.\n\nSame king squares, same rook square, same queen square: EXACTLY the position we started with, except now it's BLACK'S TURN. We spent a tempo without destroying anything.\n\nPlay Qa5.",
    "completion": "GG. The queen triangle worked.\n\nBlack is now forced to move the rook away from the king.\n\nAnd once those two pieces separate, we can use the checking double-attack technique from Example 1.\n\nThe important thing isn't memorising Qe5+, Qa1+ and Qa5 as magical moves.\n\nIt's understanding their purpose.\n\nWe made three queen moves that returned us to the same arrangement while changing whose turn it was.\n\nThat's a **triangulation**.\n\nAnd this is why queen against rook can be so difficult.\n\nSometimes you don't need to improve your position.\n\nYou need to keep the position EXACTLY the same while making the opponent move.\n\nImagine having a queen and winning because you successfully wasted a turn.\n\nChess is genuinely built different. 💀"
  },
  "qvr-3": {
    "1": "Now the other side of the board, mirrored: our king is on f6, Black's rook is on g7 beside its king, and it's our turn. Time for another queen triangle.\n\nThe target is the queen on h5 with Black to move. First, check the king towards the corner.\n\nPlay Qd5+.",
    "3": "Black's king went to h8.\n\nSecond leg of the triangle: check along the h-file to force him back. We're returning to the same setup with the move order reversed.\n\nPlay Qh1+.",
    "5": "Black's king returned to g8. The triangle is complete.\n\nSame position, but now Black has to move, and since his king can't leave the cage, the rook must abandon its protective square.\n\nPlay Qh5.",
    "7": "Black's rook ran all the way to g1. Phase one is done: the rook left its king.\n\nStop thinking about the Philidor setup: we don't need another triangle, we need to win the rook. Find a check that also attacks g1.\n\nPlay Qd5+.",
    "9": "Black's king responded. Change the angle again, forcing him towards g8.\n\nEvery check forces a reply, so the rook on g1 can't relocate. We keep the king busy while looking for a clear line to the rook.\n\nPlay Qe4+.",
    "11": "Check across the eighth rank, so the queen can go to a7 next.\n\nFrom a7 she attacks the rook on g1 along the diagonal: one more angle and the rook is finished.\n\nPlay Qa8+.",
    "13": "AND THERE IT IS: we check the king AND attack the rook on g1.\n\nThe queen's diagonal from a7 reaches g1, and Black must answer the check, so the rook can't escape. The same finish as Example 1, on the other side.\n\nPlay Qa7+.",
    "15": "Black's king moved, so take the rook. Done.\n\nWe used the triangle to force the rook away, then switched to checks until a double attack trapped it.\n\nPlay Qxg1.",
    "completion": "GG. We won the rook again.\n\nAnd this example proves that the method isn't tied to one specific corner.\n\nThe board can be mirrored.\n\nThe important squares can change.\n\nBut the same sequence works.\n\nFirst, reach the Philidor setup.\n\nIf it's your turn, use a queen triangle to give Black the move.\n\nOnce Black's rook leaves its king, use forcing checks to create a double attack.\n\nThen capture the rook.\n\nThe queen triangle isn't some mysterious endgame spell.\n\nIt's a way to fix the move order.\n\nAnd once the rook is separated from its king, the queen's checks become a tactical weapon.\n\nWe're basically solving a nine-point-versus-five-point material advantage through geometry, time manipulation and targeted harassment.\n\nPerfectly normal chess lesson."
  },
  "qvr-4": {
    "1": "A real game. We're White, and not in the Philidor position yet, so don't look for a queen triangle.\n\nFirst bring the king closer and build the cage: without it, Black's rook keeps checking. Black's rook has just checked us, so step towards the position we want.\n\nPlay Ke7.",
    "3": "Black's rook returned to g6, beside its king.\n\nPush his king towards the edge while keeping our queen central. We aren't trying to win the rook yet: we're arranging a position where it has nowhere useful to hide.\n\nPlay Qd4+.",
    "5": "Black's king reached g8.\n\nQe5 is no check, and that's fine: the queen controls g7 and tightens the box. Sometimes the strongest queen move just makes Black's next move worse.\n\nPlay Qe5.",
    "7": "Black's rook fled to g1, leaving its king again.\n\nCheck: we keep the king confined while improving our position, exploiting the distance between king and rook.\n\nPlay Qd5+.",
    "9": "Check from d3.\n\nWe control Black's king without lining the queen up behind our own king, where a rook check could be dangerous. Careful, precise positioning.\n\nPlay Qd3+.",
    "11": "Bring our king to f6: THIS is the crucial supporting square.\n\nFrom f6 it controls the escape squares the queen can't cover alone. The queen did the harassing; now the king arrives, and we approach the familiar Philidor setup.\n\nPlay Kf6.",
    "13": "Black's rook returned to g7, beside its king.\n\nWe're ready: the queen triangle. Force the king out and back, then return the queen to the correct square with Black to move. We've practised this: time for the practical exam.\n\nPlay Qd5+.",
    "15": "Black's king stepped to h7.\n\nCheck along the h-file, continuing the triangle. He has to follow the route we create while the rook waits to see whose turn it is.\n\nPlay Qh1+.",
    "17": "Black's king returned to g8: we've reached the Philidor position.\n\nOur king on f6, our queen on h5, Black's king on g8, his rook on g7, and Black has to move. We handed him the worst possible turn.\n\nPlay Qh5.",
    "19": "Black's rook had to leave its king and went to a7. ZUGZWANG DID ITS JOB.\n\nNow check, preparing to win the rook with a double attack. In the original game Black resigned here; we'll continue as a training exercise to see why.\n\nPlay Qd5+.",
    "21": "**Training continuation: the actual game has already ended.**\n\nBlack's king went to h8. Check along the h-file again: the rook is stranded on a7, and the queen is arranging the final double attack.\n\nPlay Qh1+.",
    "23": "Black's king returned to g8.\n\nFrom g1, our queen attacks the king AND lines up with Black's rook on a7 along the diagonal. Black must answer the check, so the rook can't escape.\n\nPlay Qg1+.",
    "25": "Black's king went to h8, and the rook on a7 is undefended.\n\nTake it. That's why Black resigned in the game: the queen forces the king to answer checks while attacking the isolated rook, which had nowhere safe to go.\n\nPlay Qxa7.",
    "completion": "GG. We won the rook.\n\nBut remember the real-game distinction.\n\nSvidler played Qd5+, and Howell resigned.\n\nThe following checking sequence and capture were a training continuation, demonstrating the tactical reason for resignation.\n\nAnd Svidler used the exact method we've learned.\n\nFirst, improve the king and restrict the enemy king.\n\nThen reach the Philidor position.\n\nUse the queen triangle if you need to change whose turn it is.\n\nForce Black's rook away from its king.\n\nFinally, check from different angles until one move attacks both the king and rook.\n\nThe beauty is that this isn't just random queen harassment.\n\nEvery check serves a purpose.\n\nEvery king move tightens the cage.\n\nAnd the triangle manipulates the move order to force the defender into a losing position.\n\nWe've spent four examples learning how to separate two chess pieces that refuse to stop protecting each other.\n\nAnd the winning method is essentially:\n\n\"Sorry, the king needs to come with me.\"\n\n\"Wait, where's the rook going?\"\n\n\"Too late. Qxa7.\"\n\nGG. Queen against Rook mastered. 💀"
  }
});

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
    const supplied = suppliedExpertCopy[scene.id];
    if (supplied) {
      const { completion, ...moves } = supplied;
      scene.funnyCoachText = moves;
      scene.funnyCompletionText = completion;
      continue;
    }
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
