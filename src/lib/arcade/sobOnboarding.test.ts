import { describe, expect, it } from "vitest";
import {
  SOB_ONBOARDING_POSITIONS,
  nextStepForCategory,
  selectOnboardingDrills,
  shouldFinishSobRun,
} from "./sobOnboarding";

describe("Safe or Blunder first-run onboarding", () => {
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

  it("finishes onboarding after five answered positions regardless of lives", () => {
    expect(
      shouldFinishSobRun({
        onboarding: true,
        answered: SOB_ONBOARDING_POSITIONS - 1,
        lives: 0,
      }),
    ).toBe(false);
    expect(
      shouldFinishSobRun({
        onboarding: true,
        answered: SOB_ONBOARDING_POSITIONS,
        lives: 3,
      }),
    ).toBe(true);
    expect(
      shouldFinishSobRun({ onboarding: false, answered: 20, lives: 1 }),
    ).toBe(false);
    expect(
      shouldFinishSobRun({ onboarding: false, answered: 2, lives: 0 }),
    ).toBe(true);
  });

  it("only recommends lesson routes that are deliberately free", () => {
    expect(nextStepForCategory("pawn").href).toContain(
      "rule-of-the-square-box",
    );
    expect(nextStepForCategory("queen").href).toContain("queen-pawn-1");
  });
});
