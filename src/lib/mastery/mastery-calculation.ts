export type ConceptEvidence = {
  conceptId: string | null;
  isCorrect: boolean | null;
  assessedAt: Date;
};

export function calculateConceptMastery(evidence: readonly ConceptEvidence[]) {
  const groups = new Map<string, { correctCount: number; incorrectCount: number; lastAssessedAt: Date }>();
  for (const row of evidence) {
    if (!row.conceptId || row.isCorrect === null) continue;
    const group = groups.get(row.conceptId) ?? { correctCount: 0, incorrectCount: 0, lastAssessedAt: row.assessedAt };
    if (row.isCorrect) group.correctCount += 1;
    else group.incorrectCount += 1;
    if (row.assessedAt > group.lastAssessedAt) group.lastAssessedAt = row.assessedAt;
    groups.set(row.conceptId, group);
  }
  return [...groups.entries()].map(([conceptId, group]) => {
    const attemptsCount = group.correctCount + group.incorrectCount;
    return {
      conceptId, ...group, attemptsCount,
      masteryScore: group.correctCount / attemptsCount,
      confidenceScore: Math.min(attemptsCount / 5, 1),
    };
  }).sort((a, b) => a.conceptId.localeCompare(b.conceptId));
}
