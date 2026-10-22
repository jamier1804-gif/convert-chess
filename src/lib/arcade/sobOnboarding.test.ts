import { describe, expect, it } from "vitest";
import {
  SOB_ONBOARDING_POSITIONS,
  nextStepForCategory,
  CHECKUP_DRILL_IDS,
  orderCheckupDrills,
  checkupWeakSpot,
  premiumCourseForCategory,
  selectOnboardingDrills,
  shouldFinishSobRun,
  shouldShowSobCheckup,
} from "./sobOnboarding";
import { SOB_RUN_POSITIONS } from "./sobScoring";

describe("Safe or Blunder first-run onboarding", () => {
  it("shows five-position check-up in a fresh private browser with no completion marker", () => {
    expect(shouldShowSobCheckup(null)).toBe(true);
    expect(shouldShowSobCheckup('')).toBe(true);
    expect(shouldShowSobCheckup('1')).toBe(false); // only a completed check-up opts out
  });

  it("selects the easiest alternating safe and blunder positions", () => {
    const safe = [
      { id: "s2", is_safe: true, difficulty: 1300 },
      { id: "s1", is_safe: true, difficulty: 1200 },
      { id: "s3", is_safe: true, difficulty: 1400 },
    ];
    const blunders = [
      { id: "b2", is_safe: false, difficulty: 1350 },
      { id: "b1", is_safe: false, difficulty: 1250 },
      { id: "b3", is_safe: false, difficulty: 1450 },
    ];

    expect(selectOnboardingDrills(safe, blunders).map((row) => row.id)).toEqual(
      ["s1", "b1", "s2", "b2", "s3"],
    );
  });

  it("finishes check-ups after five positions and full runs after ten", () => {
    expect(
      shouldFinishSobRun({
        onboarding: true,
        answered: SOB_ONBOARDING_POSITIONS - 1,
      }),
    ).toBe(false);
    expect(
      shouldFinishSobRun({
        onboarding: true,
        answered: SOB_ONBOARDING_POSITIONS,
      }),
    ).toBe(true);
    expect(
      shouldFinishSobRun({ onboarding: false, answered: SOB_RUN_POSITIONS - 1 }),
    ).toBe(false);
    expect(
      shouldFinishSobRun({ onboarding: false, answered: SOB_RUN_POSITIONS }),
    ).toBe(true);
  });

  it("only recommends lesson routes that are deliberately free", () => {
    expect(nextStepForCategory("pawn").href).toContain(
      "rule-of-the-square-box",
    );
    expect(nextStepForCategory("queen").href).toContain("queen-pawn-1");
  });

  it("picks the endgame type with the lowest check-up accuracy", () => {
    expect(
      checkupWeakSpot([
        { category: "pawn", correct: true },
        { category: "rook", correct: false },
        { category: "pawn", correct: false },
        { category: "rook", correct: false },
        { category: "queen", correct: true },
      ]),
    ).toEqual({ category: "rook", correct: 0, total: 2 });
  });

  it("breaks accuracy ties by number of misses", () => {
    expect(
      checkupWeakSpot([
        { category: "minor", correct: false },
        { category: "pawn", correct: false },
        { category: "pawn", correct: false },
      ])?.category,
    ).toBe("pawn");
  });

  it("reports no weak spot on a perfect check-up", () => {
    expect(checkupWeakSpot([{ category: "pawn", correct: true }])).toBeNull();
  });

  it("only offers a Premium course where one exists", () => {
    expect(premiumCourseForCategory("rook")?.href).toBe("/courses/rook-endgames");
    expect(premiumCourseForCategory("pawn")).toBeNull();
  });

  it("serves the hand-picked check-up in its fixed order", () => {
    const rows = [...CHECKUP_DRILL_IDS].reverse().map((id) => ({ id }));
    expect(orderCheckupDrills(rows)?.map((r) => r.id)).toEqual([...CHECKUP_DRILL_IDS]);
    expect(CHECKUP_DRILL_IDS).toHaveLength(SOB_ONBOARDING_POSITIONS);
  });

  it("falls back when a hand-picked position is missing", () => {
    expect(orderCheckupDrills([{ id: CHECKUP_DRILL_IDS[0] }])).toBeNull();
  });
});
