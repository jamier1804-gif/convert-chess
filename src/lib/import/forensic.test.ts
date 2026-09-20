import { describe, expect, it } from "vitest";
import { diagnoseForensicPattern } from "./forensic";
import type { ReplayableEndgame } from "./types";

function position(
  overrides: Partial<ReplayableEndgame> = {},
): ReplayableEndgame {
  return {
    fen: "7k/8/8/8/8/5K2/4P3/R7 w - - 0 1",
    fenBefore: "",
    lastMoveUci: "",
    lastMoveSan: "",
    moveNumber: 40,
    ply: 78,
    platform: "lichess",
    category: "rook",
    playerColor: "white",
    originalResult: "loss",
    originalPlies: 20,
    tier: "lost",
    sourceUrl: "https://lichess.org/example",
    speed: "rapid",
    playedAt: null,
    target: "win",
    bandBefore: "winning",
    cpBefore: 240,
    blunderUci: "e2e3",
    blunderSan: "e3",
    bestMoveUci: "f3f4",
    bestMoveSan: "Kf4",
    ...overrides,
  };
}

describe("diagnoseForensicPattern", () => {
  it("requires the same observable decision in at least two games", () => {
    expect(diagnoseForensicPattern([position()])).toBeNull();
  });

  it("names repeated pawn moves made instead of king activation", () => {
    const finding = diagnoseForensicPattern([
      position({ sourceUrl: "https://lichess.org/one" }),
      position({
        sourceUrl: "https://lichess.org/two",
        fen: "7k/8/8/8/4K3/8/3P4/R7 w - - 0 1",
        blunderUci: "d2d3",
        blunderSan: "d3",
        bestMoveUci: "e4e5",
        bestMoveSan: "Ke5",
      }),
    ]);
    expect(finding).toMatchObject({
      pattern: "pawn_before_king",
      count: 2,
      totalVerified: 2,
    });
    expect(finding?.headline).toContain("activating your king");
    expect(finding?.evidence.map((e) => e.playedSan)).toEqual(["e3", "d3"]);
  });

  it("prioritises a repeated forcing-check miss over generic piece choice", () => {
    const checks = [
      position({
        sourceUrl: "https://lichess.org/one",
        fen: "7k/8/8/8/8/5K2/8/R7 w - - 0 1",
        blunderUci: "f3e3",
        blunderSan: "Ke3",
        bestMoveUci: "a1a8",
        bestMoveSan: "Ra8+",
      }),
      position({
        sourceUrl: "https://lichess.org/two",
        fen: "7k/8/8/8/8/4K3/8/R7 w - - 0 1",
        blunderUci: "e3d3",
        blunderSan: "Kd3",
        bestMoveUci: "a1a8",
        bestMoveSan: "Ra8+",
      }),
    ];
    expect(diagnoseForensicPattern(checks)?.pattern).toBe("missed_check");
  });

  it("ignores older findings that do not contain a best move", () => {
    expect(
      diagnoseForensicPattern([
        position({ bestMoveUci: undefined, bestMoveSan: undefined }),
        position({ bestMoveUci: undefined, bestMoveSan: undefined }),
      ]),
    ).toBeNull();
  });

  it("does not count long-win filler as evidence of a costly habit", () => {
    expect(
      diagnoseForensicPattern([
        position(),
        position({ tier: "long-win", sourceUrl: "https://lichess.org/win" }),
      ]),
    ).toBeNull();
  });
});
