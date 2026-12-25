import "server-only";
import { requireTeacher, requireStudent } from "@/lib/auth/authorization";
import { prisma } from "@/lib/db/prisma";
import { recommendIntervention } from "./intervention-recommendation";

function studentScope(userId: string) {
  return {
    isActive: true,
    user: { isActive: true, role: "STUDENT" as const },
    currentSection: {
      isActive: true,
      teachers: { some: { teacher: { userId, isActive: true, user: { isActive: true, role: "TEACHER" as const } } } },
    },
  };
}

const kinds = ["ASSESS", "REMEDIAL", "CORE", "ENRICHMENT"] as const;
type Kind = typeof kinds[number];
const instructions: Record<Kind, string> = {
  ASSESS: "أجيبي عن سؤال قصير تختاره معلمتكِ حول المفهوم، واشرحي كيف توصلتِ إلى إجابتكِ.",
  REMEDIAL: "راجعي المفهوم باستخدام مثال محسوس، ثم اشرحيه بكلماتكِ الخاصة.",
  CORE: "طبقي المفهوم في موقف مألوف واشرحي سبب الإجابة.",
  ENRICHMENT: "طبقي المفهوم في موقف جديد، وقارني النتائج وقدمي تفسيرًا مدعومًا بالأدلة.",
};

export async function getInterventionDraftContext(masteryId: string) {
  const teacher = await requireTeacher();
  const row = await prisma.studentConceptMastery.findFirst({
    where: { id: masteryId, student: studentScope(teacher.id) },
    select: { id: true, masteryScore: true, attemptsCount: true,
      student: { select: { fullName: true, currentSection: { select: { gradeId: true } } } },
      concept: { select: { title: true, lesson: { select: { title: true, unit: { select: { semester: { select: { gradeId: true } } } } } } } },
    },
  });
  if (!row || row.student.currentSection?.gradeId !== row.concept.lesson.unit.semester.gradeId) return null;
  const recommendation = recommendIntervention(row);
  return { id: row.id, studentName: row.student.fullName, conceptTitle: row.concept.title,
    lessonTitle: row.concept.lesson.title, recommendation, suggestedActivity: instructions[recommendation] };
}

export async function createInterventionDraft(masteryId: string, kind: string, activity: string) {
  const teacher = await requireTeacher();
  const description = activity.trim();
  if (!kinds.includes(kind as Kind) || !description || description.length > 2000 || !masteryId || masteryId.length > 128) return null;
  return prisma.$transaction(async tx => {
    const row = await tx.studentConceptMastery.findFirst({
      where: { id: masteryId, student: studentScope(teacher.id) },
      select: { studentId: true, conceptId: true, masteryScore: true, attemptsCount: true,
        student: { select: { currentSectionId: true, currentSection: { select: { gradeId: true } } } },
        concept: { select: { title: true, lesson: { select: { unit: { select: { semester: { select: { gradeId: true } } } } } } } },
      },
    });
    if (!row || !row.student.currentSectionId || !row.student.currentSection ||
        row.student.currentSection.gradeId !== row.concept.lesson.unit.semester.gradeId) return null;
    if (recommendIntervention(row) === "ASSESS" && kind !== "ASSESS") return null;
    return tx.remedialPlan.create({ data: {
      title: row.concept.title, targetType: "STUDENT", targetStudentId: row.studentId,
      targetConceptId: row.conceptId, sectionId: row.student.currentSectionId,
      gradeId: row.student.currentSection.gradeId, createdById: teacher.id, status: "DRAFT",
      generatedByAi: false,
      steps: { create: { title: "نشاط تعلم", description, activityType: kind, orderIndex: 0 } },
    }, select: { id: true } });
  }, { isolationLevel: "Serializable" });
}

export async function listTeacherInterventionPlans() {
  const teacher = await requireTeacher();
  return prisma.remedialPlan.findMany({
    where: { createdById: teacher.id, targetType: "STUDENT", targetStudent: studentScope(teacher.id),
      section: { isActive: true, teachers: { some: { teacher: { userId: teacher.id, isActive: true } } } },
      status: { in: ["DRAFT", "ACTIVE"] } },
    select: { id: true, title: true, status: true, sectionId: true,
      targetStudent: { select: { fullName: true, currentSectionId: true } },
      steps: { select: { description: true, activityType: true }, orderBy: { orderIndex: "asc" } } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 100,
  }).then(rows => rows.filter(row => row.sectionId === row.targetStudent?.currentSectionId));
}

export async function activateInterventionPlan(planId: string) {
  const teacher = await requireTeacher();
  if (!planId || planId.length > 128) return false;
  return prisma.$transaction(async tx => {
    const plan = await tx.remedialPlan.findFirst({
      where: { id: planId, createdById: teacher.id, targetType: "STUDENT", status: "DRAFT",
        targetStudent: studentScope(teacher.id),
        section: { isActive: true, teachers: { some: { teacher: { userId: teacher.id, isActive: true } } } } },
      select: { sectionId: true, targetStudent: { select: { currentSectionId: true } }, _count: { select: { steps: true } } },
    });
    if (!plan || !plan.sectionId || plan.sectionId !== plan.targetStudent?.currentSectionId || !plan._count.steps) return false;
    const changed = await tx.remedialPlan.updateMany({
      where: { id: planId, createdById: teacher.id, status: "DRAFT" },
      data: { status: "ACTIVE", activatedAt: new Date() },
    });
    return changed.count === 1;
  }, { isolationLevel: "Serializable" });
}

export async function listStudentInterventionActivities() {
  const user = await requireStudent();
  const rows = await prisma.remedialPlan.findMany({
    where: { targetType: "STUDENT", status: "ACTIVE", targetStudent: {
      userId: user.id, isActive: true, user: { isActive: true }, currentSection: { isActive: true },
    }, section: { isActive: true }, createdBy: { isActive: true, role: "TEACHER", teacher: { isActive: true } } },
    select: { id: true, title: true, sectionId: true, createdById: true,
      targetStudent: { select: { currentSectionId: true, currentSection: { select: { teachers: { select: { teacher: { select: { userId: true, isActive: true } } } } } } } },
      steps: { select: { id: true, title: true, description: true }, orderBy: { orderIndex: "asc" } } },
    orderBy: [{ activatedAt: "desc" }, { id: "desc" }], take: 100,
  });
  return rows.filter(row => row.sectionId === row.targetStudent?.currentSectionId &&
    row.targetStudent?.currentSection?.teachers.some(membership => membership.teacher.userId === row.createdById && membership.teacher.isActive))
    .map(({ id, title, steps }) => ({ id, title, steps }));
}

export async function editInterventionDraft(planId: string, activity: string) {
  const teacher = await requireTeacher();
  const description = activity.trim();
  if (!planId || planId.length > 128 || !description || description.length > 2000) return false;
  return prisma.$transaction(async tx => {
    const plan = await tx.remedialPlan.findFirst({
      where: { id: planId, createdById: teacher.id, targetType: "STUDENT", status: "DRAFT",
        targetStudent: studentScope(teacher.id),
        section: { isActive: true, teachers: { some: { teacher: { userId: teacher.id, isActive: true } } } } },
      select: { sectionId: true, targetStudent: { select: { currentSectionId: true } },
        steps: { select: { id: true, activityType: true } } },
    });
    if (!plan || !plan.sectionId || plan.sectionId !== plan.targetStudent?.currentSectionId ||
        plan.steps.length !== 1 || !kinds.includes(plan.steps[0].activityType as Kind)) return false;
    const changed = await tx.remedialPlanStep.updateMany({
      where: { id: plan.steps[0].id, planId, plan: { status: "DRAFT", createdById: teacher.id } },
      data: { description },
    });
    return changed.count === 1;
  }, { isolationLevel: "Serializable" });
}
