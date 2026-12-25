import "server-only";
import { requireAdmin } from "@/lib/auth/authorization";
import { prisma } from "@/lib/db/prisma";

export async function listTeacherSections() {
  await requireAdmin();
  const [teachers, sections] = await Promise.all([
    prisma.teacher.findMany({
      where: { isActive: true, user: { isActive: true, role: "TEACHER" } },
      select: { id: true, fullName: true, sections: { select: { sectionId: true } } },
      orderBy: [{ fullName: "asc" }, { id: "asc" }],
    }),
    prisma.section.findMany({
      where: { isActive: true },
      select: { id: true, name: true, grade: { select: { name: true } } },
      orderBy: [{ grade: { sortOrder: "asc" } }, { name: "asc" }, { id: "asc" }],
    }),
  ]);
  return { teachers, sections };
}

export async function setTeacherSection(teacherId: string, sectionId: string, assigned: boolean) {
  const actor = await requireAdmin();
  if (!teacherId || !sectionId || teacherId.length > 128 || sectionId.length > 128 || typeof assigned !== "boolean") return false;
  return prisma.$transaction(async tx => {
    const teacher = await tx.teacher.findFirst({
      where: { id: teacherId, isActive: true, user: { isActive: true, role: "TEACHER" } },
      select: { id: true },
    });
    const section = await tx.section.findFirst({
      where: { id: sectionId, ...(assigned ? { isActive: true } : {}) },
      select: { id: true },
    });
    if (!teacher || !section) return false;
    const changed = assigned
      ? await tx.teacherSection.createMany({ data: [{ teacherId, sectionId }], skipDuplicates: true })
      : await tx.teacherSection.deleteMany({ where: { teacherId, sectionId } });
    if (changed.count > 0) {
      await tx.auditLog.create({ data: {
        actorUserId: actor.id, action: assigned ? "TEACHER_SECTION_ASSIGNED" : "TEACHER_SECTION_REVOKED",
        entityType: "TeacherSection", entityId: teacherId, metadata: { sectionId },
      } });
    }
    return true;
  });
}
