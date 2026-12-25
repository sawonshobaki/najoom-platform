import { describe, expect, it } from "vitest";
import { recommendIntervention } from "./intervention-recommendation";

describe("recommendIntervention", () => {
  it("requests assessment when there is no or insufficient evidence", () => {
    expect(recommendIntervention(null)).toBe("ASSESS");
    expect(recommendIntervention({ masteryScore: 0, attemptsCount: 4 })).toBe("ASSESS");
    expect(recommendIntervention({ masteryScore: 1, attemptsCount: 1 })).toBe("ASSESS");
  });

  it.each([
    [0, "REMEDIAL"], [0.59, "REMEDIAL"], [0.6, "CORE"],
    [0.84, "CORE"], [0.85, "ENRICHMENT"], [1, "ENRICHMENT"],
  ] as const)("maps score %s to %s", (masteryScore, expected) => {
    expect(recommendIntervention({ masteryScore, attemptsCount: 5 })).toBe(expected);
  });

  it("rejects invalid evidence", () => {
    for (const masteryScore of [NaN, Infinity, -0.1, 1.1]) {
      expect(recommendIntervention({ masteryScore, attemptsCount: 5 })).toBe("ASSESS");
    }
    expect(recommendIntervention({ masteryScore: 0.8, attemptsCount: 5.5 })).toBe("ASSESS");
  });
});
