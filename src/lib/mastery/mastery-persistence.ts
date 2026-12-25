import { Prisma } from "@/generated/prisma/client";
import { calculateConceptMastery } from "./mastery-calculation";

export async function refreshStudentMastery(tx: Prisma.TransactionClient, studentId: string) {
  await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "students" WHERE "id" = ${studentId} FOR UPDATE`);
  const answers = await tx.assessmentAnswer.findMany({
    where: { attempt: { studentId, status: "GRADED", submittedAt: { not: null } }, isCorrect: { not: null } },
    select: { isCorrect: true, attempt: { select: { submittedAt: true } },
      assessmentQuestion: { select: { question: { select: { conceptId: true } } } } },
  });
  const rows = calculateConceptMastery(answers.flatMap(answer => answer.attempt.submittedAt ? [{
    conceptId: answer.assessmentQuestion.question.conceptId,
    isCorrect: answer.isCorrect, assessedAt: answer.attempt.submittedAt,
  }] : []));
  await tx.studentConceptMastery.deleteMany({ where: { studentId, conceptId: { notIn: rows.map(row => row.conceptId) } } });
  for (const { conceptId, ...data } of rows) {
    await tx.studentConceptMastery.upsert({
      where: { studentId_conceptId: { studentId, conceptId } },
      create: { studentId, conceptId, ...data }, update: data,
    });
  }
}
