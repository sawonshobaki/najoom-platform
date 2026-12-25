import "server-only";
import { requireTeacher } from "@/lib/auth/authorization";
import { prisma } from "@/lib/db/prisma";
import { recommendIntervention } from "./intervention-recommendation";

export async function getTeacherMastery() {
  const user = await requireTeacher();
  const rows = await prisma.studentConceptMastery.findMany({
    where: {
      student: {
        isActive: true,
        user: { isActive: true },
        currentSection: {
          isActive: true,
          teachers: { some: { teacher: { userId: user.id, isActive: true } } },
        },
      },
      attemptsCount: { gt: 0 },
    },
    select: {
      id: true, masteryScore: true, attemptsCount: true, correctCount: true,
      student: { select: { fullName: true, currentSection: { select: { name: true, grade: { select: { name: true } } } } } },
      concept: { select: { title: true, lesson: { select: { title: true } } } },
    },
    orderBy: [{ masteryScore: "asc" }, { id: "asc" }],
    take: 100,
  });
  return rows.map(row => ({ ...row, recommendation: recommendIntervention(row) }));
}
