import "server-only";
import { requireTeacher } from "@/lib/auth/authorization";
import { prisma } from "@/lib/db/prisma";
import { createLessonTemplate, planningFields, type PlanningField } from "./lesson-planning";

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
  if (!lesson) return null;
  const saved = await prisma.teacherLessonPlan.findFirst({
    where: { lessonId, teacher: { userId: teacher.id, isActive: true,
      user: { isActive: true, role: "TEACHER" } },
      lesson: { unit: { semester: { grade: gradeScope(teacher.id) } } },
    },
    select: { fields: true, updatedAt: true },
  });
  const fields = createLessonTemplate();
  if (saved?.fields && typeof saved.fields === "object" && !Array.isArray(saved.fields)) {
    const stored = saved.fields;
    for (const [key] of planningFields) {
      const value = stored[key];
      if (typeof value === "string") fields[key] = value;
    }
  }
  return { lesson, template: fields, savedAt: saved?.updatedAt ?? null };
}

export async function saveLessonPlan(lessonId: string, input: Record<PlanningField, string>) {
  const teacher = await requireTeacher();
  if (!lessonId || lessonId.length > 128) return false;
  const fields = {} as Record<PlanningField, string>;
  for (const [key] of planningFields) {
    const value = input[key];
    if (typeof value !== "string" || value.length > 4000) return false;
    fields[key] = value.trim();
  }
  return prisma.$transaction(async tx => {
    const profile = await tx.teacher.findFirst({
      where: { userId: teacher.id, isActive: true, user: { isActive: true, role: "TEACHER" } },
      select: { id: true },
    });
    if (!profile) return false;
    const lesson = await tx.lesson.findFirst({
      where: { id: lessonId, unit: { semester: { grade: gradeScope(teacher.id) } } },
      select: { id: true },
    });
    if (!lesson) return false;
    await tx.teacherLessonPlan.upsert({
      where: { teacherId_lessonId: { teacherId: profile.id, lessonId } },
      create: { teacherId: profile.id, lessonId, fields },
      update: { fields },
    });
    return true;
  }, { isolationLevel: "Serializable" });
}
