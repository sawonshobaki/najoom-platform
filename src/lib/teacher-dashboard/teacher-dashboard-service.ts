import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth/authorization";
import { prisma } from "@/lib/db/prisma";

const externalWhere = {
  status: "PUBLISHED",
  lessonId: { not: null },
  externalUrl: { not: null },
  weekNumber: { not: null },
} satisfies Prisma.AssignmentWhereInput;

export async function getTeacherDashboardData() {
  await requireAdmin();
  const [activeStudents, studentsWithoutSection, publishedAssessments,
    closedAssessments, externalAssignments, assessmentsWithoutAttempts,
    sections, assessments, assignments] = await Promise.all([
    prisma.student.count({ where: { isActive: true } }),
    prisma.student.count({ where: { isActive: true, currentSectionId: null } }),
    prisma.assessment.count({ where: { status: "PUBLISHED" } }),
    prisma.assessment.count({ where: { status: "CLOSED" } }),
    prisma.assignment.count({ where: externalWhere }),
    prisma.assessment.count({ where: { status: "PUBLISHED", attempts: { none: {} } } }),
    prisma.section.findMany({
      where: { isActive: true },
      orderBy: [{ grade: { sortOrder: "asc" } }, { name: "asc" }, { id: "asc" }],
      select: { id: true, name: true, grade: { select: { id: true, name: true } },
        _count: { select: { students: { where: { isActive: true } } } } },
    }),
    prisma.assessment.findMany({
      orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 5,
      select: { id: true, title: true, status: true, lesson: { select: { title: true } },
        _count: { select: { attempts: true } },
        attempts: { where: { status: "GRADED", score: { not: null }, maxScore: { gt: 0 } },
          select: { score: true, maxScore: true } } },
    }),
    prisma.assignment.findMany({
      where: externalWhere,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 5,
      select: { id: true, title: true, weekNumber: true, gradeId: true, sectionId: true,
        lesson: { select: { title: true } } },
    }),
  ]);

  const recentAssignments = await Promise.all(assignments.map(async assignment => {
    if (!assignment.lesson || assignment.weekNumber === null) return null;
    // Match the student-facing grade/section visibility. Count only currently
    // eligible active students, including those who earned zero points.
    const eligible = {
      isActive: true,
      currentSection: { gradeId: assignment.gradeId,
        ...(assignment.sectionId ? { id: assignment.sectionId } : {}) },
    } satisfies Prisma.StudentWhereInput;
    const [eligibleCount, gradedCount] = await Promise.all([
      prisma.student.count({ where: eligible }),
      prisma.student.count({ where: { ...eligible, assignmentGrades: {
        some: { assignmentId: assignment.id, submissionId: null, score: { in: [0, 1] } },
      } } }),
    ]);
    return { id: assignment.id, title: assignment.title, weekNumber: assignment.weekNumber,
      lessonTitle: assignment.lesson.title, gradedCount,
      ungradedCount: Math.max(eligibleCount - gradedCount, 0) };
  }));

  return {
    summary: { activeStudents, publishedAssessments, closedAssessments, externalAssignments },
    sections: sections.map(section => ({ id: section.id, name: section.name,
      grade: section.grade, activeStudentCount: section._count.students })),
    recentAssessments: assessments.map(assessment => {
      const percentages = assessment.attempts.flatMap(attempt =>
        attempt.score !== null && attempt.maxScore !== null && attempt.maxScore > 0
          ? [100 * attempt.score / attempt.maxScore] : []);
      const averagePercentage = percentages.length
        ? Math.round(percentages.reduce((sum, value) => sum + value, 0) / percentages.length * 100) / 100
        : null;
      return { id: assessment.id, title: assessment.title, status: assessment.status,
        lessonTitle: assessment.lesson.title, attemptCount: assessment._count.attempts, averagePercentage };
    }),
    recentAssignments: recentAssignments.filter((item): item is NonNullable<typeof item> => item !== null),
    attentionItems: { studentsWithoutSection, assessmentsWithoutAttempts },
  };
}

export type TeacherDashboardData = Awaited<ReturnType<typeof getTeacherDashboardData>>;
