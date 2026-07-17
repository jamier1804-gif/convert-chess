import type { Drill } from '$lib/types';

export const backrankMateL3Drills: Drill[] = [
  {
    id: "br-l3-ch1",
    name: "Force the Queen Off",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "2Q3qk/p5pp/2p5/8/8/7P/5rP1/1R5K w - - 3 33",
    concept:
      "This is a longer version of the same idea. The back rank mate is there, but not yet.\n\n" +
      "First, you force their queen to move. Then you survive the counterplay. Only after that do you land the final blow. Stay patient — it all connects.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Rb8", text: "Rook to b8. This looks quiet, but it’s not — you’re attacking the queen and forcing it to move. Step one: clear the defender." },
      { move: "Rf1+", auto: true },
      { move: "Kh2", text: "King to h2. Don’t panic — just step out of the check. Everything is still under control." },
      { move: "Qxc8", auto: true },
      { move: "Rxc8+", text: "Rook takes on c8 with check. Now you’ve removed the queen and taken over the back rank." },
      { move: "Rf8", auto: true },
      { move: "Rxf8#", text: "Rook takes on f8. That’s mate. Took a few steps, but it was always coming." },
    ]
  },

  {
    id: "br-l3-ch2",
    name: "Push the King Into It",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "R4bk1/6pp/8/6P1/7P/1PPB2q1/2P2r2/1K3R2 w - - 7 34",
    concept:
      "You’re not just spotting mate — you’re forcing it. First push the king into the corner, then break through.\n\n" +
      "Once the king is stuck, the rest is basically automatic.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Bc4+", text: "Bishop to c4, check. You’re not winning anything yet — just forcing the king exactly where you want it." },
      { move: "Kh8", auto: true },
      { move: "Rxf8+", text: "Rook takes on f8 with check. Now you’re removing the last defender on the back rank." },
      { move: "Rxf8", auto: true },
      { move: "Rxf8#", text: "Rook takes again. Back rank mate. Once the king got stuck, it was over." },
    ]
  },

  {
    id: "br-l3-ch3",
    name: "Remove the Guard, Then Mate",
    failMessage: "Incorrect Move",
    orientation: "black",
    fen: "5rk1/1b4pp/pp6/2pPP3/P1P1B3/1P4Q1/3q1rPP/R3R2K b - - 10 29",
    concept:
      "Classic idea: remove the defender, then deliver mate.\n\n" +
      "The rook on e1 is doing too much — it’s defending the back rank and also trying to stop your queen. So you take it out of the picture, and then the back rank just collapses.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Qxe1+", text: "Queen takes on e1, check. This is forcing — the rook has to recapture, no debate." },
      { move: "Rxe1", auto: true },
      { move: "Rf1+", text: "Rook to f1, check again. Now everything lines up — the back rank is completely exposed." },
      { move: "Rxf1", auto: true },
      { move: "Rxf1#", text: "Rook takes on f1. That’s mate. The defender got dragged in and immediately removed. \n\n" +
      "Click the eye symbol below and go back through the course again with no hints to test your skills! "}
    ]
  },

  {
    id: "br-l3-ch4",
    name: "Force the Block, Then Delete It",
    failMessage: "Incorrect Move",
    orientation: "white",
    fen: "7k/1r4pp/2p1Q1b1/2qp4/6P1/P7/7K/5R2 w - - 0 36",
    concept:
      "Same pattern again: force a block, then remove it.\n\n" +
      "The king is already low on space — you just need to take away the last piece holding things together.",
    arrows: [],
    squares: [],
    steps: [
      { move: "Qc8+", text: "Queen to c8, check. You’re forcing a block — they can’t let mate happen immediately." },
      { move: "Be8", auto: true },
      { move: "Qxe8+", text: "Queen takes on e8, check. Now the defender is gone and the back rank is wide open." },
      { move: "Qf8", auto: true },
      { move: "Rxf8#", text: "Rook takes on f8. Back rank mate. Clean finish." },
    ]
  }
];