import "server-only";
import { requireTeacher } from "@/lib/auth/authorization";
import { prisma } from "@/lib/db/prisma";
import { createLessonTemplate } from "./lesson-planning";

function gradeScope(userId: string) {
  return { sections: { some: { isActive: true, teachers: { some: {
    teacher: { userId, isActive: true, user: { isActive: true, role: "TEACHER" as const } },
  } } } } };
}
export async function listPlanningLessons() {
  const teacher = await requireTeacher();
  return prisma.lesson.findMany({
    where: { unit: { semester: { grade: gradeScope(teacher.id) } } },
    select: { id: true, title: true, unit: { select: { title: true, semester: {
      select: { name: true, academicYear: true, grade: { select: { name: true } } },
    } } } },
    orderBy: [{ unit: { semester: { academicYear: "desc" } } }, { unit: { sortOrder: "asc" } }, { sortOrder: "asc" }, { id: "asc" }],
    take: 200,
  });
}
export async function getPlanningLesson(lessonId: string) {
  const teacher = await requireTeacher();
  if (!lessonId || lessonId.length > 128) return null;
  const lesson = await prisma.lesson.findFirst({
    where: { id: lessonId, unit: { semester: { grade: gradeScope(teacher.id) } } },
    select: { id: true, title: true, learningObjectives: {
      select: { id: true, title: true, description: true }, orderBy: { id: "asc" },
    }, unit: { select: { title: true, semester: { select: { name: true, academicYear: true, grade: { select: { name: true } } } } } } },
  });
  return lesson ? { lesson, template: createLessonTemplate() } : null;
}
