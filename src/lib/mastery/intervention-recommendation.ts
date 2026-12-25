export type InterventionRecommendation = "ASSESS" | "REMEDIAL" | "CORE" | "ENRICHMENT";

/** Advisory only. Never changes grades or assigns a student to a permanent track. */
export function recommendIntervention(
  evidence: { masteryScore: number; attemptsCount: number } | null,
): InterventionRecommendation {
  if (
    !evidence ||
    !Number.isInteger(evidence.attemptsCount) ||
    evidence.attemptsCount < 5 ||
    !Number.isFinite(evidence.masteryScore) ||
    evidence.masteryScore < 0 ||
    evidence.masteryScore > 1
  ) return "ASSESS";

  if (evidence.masteryScore < 0.6) return "REMEDIAL";
  if (evidence.masteryScore >= 0.85) return "ENRICHMENT";
  return "CORE";
}
