import { describe, expect, it } from "vitest";
import { calculateConceptMastery } from "./mastery-calculation";

const early = new Date("2026-01-01");
const late = new Date("2026-02-01");

describe("calculateConceptMastery", () => {
  it("returns no mastery without graded concept evidence", () => {
    expect(calculateConceptMastery([])).toEqual([]);
    expect(calculateConceptMastery([
      { conceptId: null, isCorrect: true, assessedAt: early },
      { conceptId: "a", isCorrect: null, assessedAt: early },
    ])).toEqual([]);
  });
  it("groups evidence, counts zero mastery, and preserves latest date", () => {
    expect(calculateConceptMastery([
      { conceptId: "a", isCorrect: false, assessedAt: late },
      { conceptId: "b", isCorrect: false, assessedAt: early },
      { conceptId: "a", isCorrect: true, assessedAt: early },
    ])).toEqual([
      { conceptId: "a", correctCount: 1, incorrectCount: 1, attemptsCount: 2, masteryScore: 0.5, confidenceScore: 0.4, lastAssessedAt: late },
      { conceptId: "b", correctCount: 0, incorrectCount: 1, attemptsCount: 1, masteryScore: 0, confidenceScore: 0.2, lastAssessedAt: early },
    ]);
  });
  it("caps confidence at one", () => {
    const rows = Array.from({ length: 6 }, () => ({ conceptId: "a", isCorrect: true, assessedAt: early }));
    expect(calculateConceptMastery(rows)[0]).toMatchObject({ masteryScore: 1, confidenceScore: 1, attemptsCount: 6 });
  });
});
