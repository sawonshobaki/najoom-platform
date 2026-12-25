import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  teacher: vi.fn(), student: vi.fn(), transaction: vi.fn(),
  evidence: vi.fn(), create: vi.fn(), plan: vi.fn(), update: vi.fn(),
  edit: vi.fn(), list: vi.fn(),
}));
vi.mock("@/lib/auth/authorization", () => ({ requireTeacher: m.teacher, requireStudent: m.student }));
vi.mock("@/lib/db/prisma", () => ({ prisma: {
  $transaction: m.transaction,
  studentConceptMastery: { findFirst: m.evidence },
  remedialPlan: { findMany: m.list },
} }));
import { createInterventionDraft, activateInterventionPlan, editInterventionDraft,
  listStudentInterventionActivities, getInterventionDraftContext } from "./intervention-plan-service";

const evidence = {
  id: "m1", studentId: "s1", conceptId: "c1", masteryScore: 0.4, attemptsCount: 5,
  student: { fullName: "طالبة", currentSectionId: "a", currentSection: { gradeId: "g" } },
  concept: { title: "المفهوم", lesson: { title: "الدرس", unit: { semester: { gradeId: "g" } } } },
};
beforeEach(() => {
  vi.resetAllMocks();
  m.teacher.mockResolvedValue({ id: "teacher" });
  m.student.mockResolvedValue({ id: "student" });
  m.transaction.mockImplementation(async fn => fn({
    studentConceptMastery: { findFirst: m.evidence },
    remedialPlan: { create: m.create, findFirst: m.plan, updateMany: m.update },
    remedialPlanStep: { updateMany: m.edit },
  }));
  m.evidence.mockResolvedValue(evidence);
  m.create.mockResolvedValue({ id: "p1" });
  m.plan.mockResolvedValue({ sectionId: "a", targetStudent: { currentSectionId: "a" },
    _count: { steps: 1 }, steps: [{ id: "step", activityType: "REMEDIAL" }] });
  m.update.mockResolvedValue({ count: 1 });
  m.edit.mockResolvedValue({ count: 1 });
  m.list.mockResolvedValue([]);
});

describe("individual learning activities", () => {
  it("rejects unauthorized teacher actions before querying data", async () => {
    m.teacher.mockRejectedValue(new Error("denied"));
    await expect(createInterventionDraft("m1", "REMEDIAL", "نشاط")).rejects.toThrow("denied");
    await expect(activateInterventionPlan("p1")).rejects.toThrow("denied");
    await expect(editInterventionDraft("p1", "نشاط")).rejects.toThrow("denied");
    expect(m.transaction).not.toHaveBeenCalled();
  });
  it("creates a private draft and scopes evidence to assigned sections", async () => {
    await expect(createInterventionDraft("m1", "REMEDIAL", " نشاط ")).resolves.toEqual({ id: "p1" });
    expect(m.evidence).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "m1", student: expect.objectContaining({
        currentSection: expect.objectContaining({ teachers: { some: { teacher: expect.objectContaining({ userId: "teacher", isActive: true }) } } }),
      }) },
    }));
    expect(m.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({
      status: "DRAFT", targetStudentId: "s1", targetConceptId: "c1", createdById: "teacher",
      generatedByAi: false, steps: { create: expect.objectContaining({ description: "نشاط" }) },
    }) }));
  });
  it("does not create a plan when evidence is outside the teacher scope", async () => {
    m.evidence.mockResolvedValue(null);
    await expect(getInterventionDraftContext("m1")).resolves.toBeNull();
    await expect(createInterventionDraft("m1", "REMEDIAL", "نشاط")).resolves.toBeNull();
    expect(m.create).not.toHaveBeenCalled();
  });
  it("requires more assessment when evidence is insufficient", async () => {
    m.evidence.mockResolvedValue({ ...evidence, attemptsCount: 2 });
    await expect(createInterventionDraft("m1", "REMEDIAL", "نشاط")).resolves.toBeNull();
    expect(m.create).not.toHaveBeenCalled();
    await expect(createInterventionDraft("m1", "ASSESS", "سؤال")).resolves.toEqual({ id: "p1" });
  });
  it("rejects a plan after the student changes section", async () => {
    m.plan.mockResolvedValue({ sectionId: "a", targetStudent: { currentSectionId: "b" }, _count: { steps: 1 }, steps: [{ id: "step", activityType: "REMEDIAL" }] });
    await expect(activateInterventionPlan("p1")).resolves.toBe(false);
    await expect(editInterventionDraft("p1", "نشاط")).resolves.toBe(false);
    expect(m.update).not.toHaveBeenCalled();
    expect(m.edit).not.toHaveBeenCalled();
  });
  it("only approves a draft owned by the current teacher", async () => {
    await expect(activateInterventionPlan("p1")).resolves.toBe(true);
    expect(m.plan).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ id: "p1", createdById: "teacher", status: "DRAFT" }) }));
    expect(m.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "p1", createdById: "teacher", status: "DRAFT" },
      data: { status: "ACTIVE", activatedAt: expect.any(Date) },
    }));
  });
  it("edits instructions only while the plan remains a draft", async () => {
    await expect(editInterventionDraft("p1", " جديد ")).resolves.toBe(true);
    expect(m.edit).toHaveBeenCalledWith({ where: { id: "step", planId: "p1", plan: { status: "DRAFT", createdById: "teacher" } }, data: { description: "جديد" } });
    m.plan.mockResolvedValue(null);
    await expect(editInterventionDraft("p1", "غير متاح")).resolves.toBe(false);
    expect(m.edit).toHaveBeenCalledTimes(1);
  });
  it("returns only approved activities for the signed-in student with valid section membership", async () => {
    const row = { id: "p1", title: "المفهوم", sectionId: "a", createdById: "teacher",
      targetStudent: { currentSectionId: "a", currentSection: { teachers: [{ teacher: { userId: "teacher", isActive: true } }] } },
      steps: [{ id: "step", title: "نشاط", description: "تعليمات" }] };
    m.list.mockResolvedValue([row, { ...row, id: "p2", sectionId: "b" }, { ...row, id: "p3", createdById: "other" }]);
    await expect(listStudentInterventionActivities()).resolves.toEqual([{ id: "p1", title: row.title, steps: row.steps }]);
    expect(m.list).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({
      status: "ACTIVE", targetStudent: expect.objectContaining({ userId: "student" }),
    }) }));
  });
  it("rejects invalid input without starting a transaction", async () => {
    await expect(createInterventionDraft("m1", "UNKNOWN", "نشاط")).resolves.toBeNull();
    await expect(editInterventionDraft("p1", " ")).resolves.toBe(false);
    expect(m.transaction).not.toHaveBeenCalled();
  });
});
