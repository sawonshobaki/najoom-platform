import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { requireAdmin, requireStudent } from "@/lib/auth/authorization";
import { prisma } from "@/lib/db/prisma";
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

const masterySelect = {
  id: true, masteryScore: true, attemptsCount: true, correctCount: true,
  concept: { select: { title: true, lesson: { select: { title: true } } } },
} satisfies Prisma.StudentConceptMasterySelect;

// Rebuild all historical evidence for a single active student on demand.
// The existing transaction lock makes this safe alongside grading.
export async function rebuildStudentMastery(studentId: string) {
  await prisma.$transaction(tx => refreshStudentMastery(tx, studentId), {
    isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
    timeout: 30000,
  });
}

export async function getStudentMastery() {
  const user = await requireStudent();
  return prisma.studentConceptMastery.findMany({
    where: { student: { userId: user.id, isActive: true }, attemptsCount: { gt: 0 } },
    select: masterySelect, orderBy: [{ masteryScore: "asc" }, { id: "asc" }], take: 100,
  });
}

export async function getAdminMastery() {
  await requireAdmin();
  return prisma.studentConceptMastery.findMany({
    where: { student: { isActive: true }, attemptsCount: { gt: 0 } },
    select: { ...masterySelect, student: { select: { fullName: true, currentSection: { select: { name: true, grade: { select: { name: true } } } } } } },
    orderBy: [{ masteryScore: "asc" }, { id: "asc" }], take: 100,
  });
}
