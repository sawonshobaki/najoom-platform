import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { requireAdmin, requireStudent } from "@/lib/auth/authorization";
import { prisma } from "@/lib/db/prisma";
export { refreshStudentMastery } from "./mastery-persistence";


const masterySelect = {
  id: true, masteryScore: true, attemptsCount: true, correctCount: true,
  concept: { select: { title: true, lesson: { select: { title: true } } } },
} satisfies Prisma.StudentConceptMasterySelect;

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
