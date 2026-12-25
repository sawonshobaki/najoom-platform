import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  auth: vi.fn(), list: vi.fn(), lesson: vi.fn(), saved: vi.fn(),
  profile: vi.fn(), upsert: vi.fn(), transaction: vi.fn(),
}));
vi.mock("@/lib/auth/authorization", () => ({ requireTeacher: m.auth }));
vi.mock("@/lib/db/prisma", () => ({ prisma: {
  lesson: { findMany: m.list, findFirst: m.lesson },
  teacherLessonPlan: { findFirst: m.saved },
  $transaction: m.transaction,
} }));
import { createLessonTemplate, planningFields } from "./lesson-planning";
import { listPlanningLessons, getPlanningLesson, saveLessonPlan } from "./lesson-planning-service";

beforeEach(() => {
  vi.resetAllMocks();
  m.auth.mockResolvedValue({ id: "user-a" });
  m.list.mockResolvedValue([]);
  m.lesson.mockResolvedValue({ id: "lesson-a" });
  m.saved.mockResolvedValue(null);
  m.profile.mockResolvedValue({ id: "teacher-a" });
  m.transaction.mockImplementation(async fn => fn({
    teacher: { findFirst: m.profile },
    lesson: { findFirst: m.lesson },
    teacherLessonPlan: { upsert: m.upsert },
  }));
});

describe("teacher lesson planning", () => {
  it("provides all editable template fields, with optional reflection", () => {
    const template = createLessonTemplate();
    expect(Object.keys(template)).toEqual(planningFields.map(([key]) => key));
    expect(template.reflection).toBe("");
    expect(template.assessment.length).toBeGreaterThan(0);
  });
  it("rejects unauthenticated access before database queries", async () => {
    m.auth.mockRejectedValue(new Error("denied"));
    await expect(listPlanningLessons()).rejects.toThrow("denied");
    await expect(getPlanningLesson("lesson-a")).rejects.toThrow("denied");
    await expect(saveLessonPlan("lesson-a", createLessonTemplate())).rejects.toThrow("denied");
    expect(m.list).not.toHaveBeenCalled();
    expect(m.lesson).not.toHaveBeenCalled();
    expect(m.transaction).not.toHaveBeenCalled();
  });
  it("scopes lesson listing to active assigned sections", async () => {
    await listPlanningLessons();
    expect(m.list.mock.calls[0][0].where.unit.semester.grade).toEqual({
      sections: { some: { isActive: true, teachers: { some: {
        teacher: { userId: "user-a", isActive: true, user: { isActive: true, role: "TEACHER" } },
      } } } },
    });
  });
  it("does not read stored plans for inaccessible lessons", async () => {
    m.lesson.mockResolvedValue(null);
    await expect(getPlanningLesson("lesson-a")).resolves.toBeNull();
    expect(m.saved).not.toHaveBeenCalled();
  });
  it("restores only recognized string fields from the teacher's own plan", async () => {
    const updatedAt = new Date("2026-12-25T00:00:00Z");
    m.saved.mockResolvedValue({ fields: { warmup: "custom", core: 7, unknown: "ignored" }, updatedAt });
    const result = await getPlanningLesson("lesson-a");
    expect(result?.template).toEqual({ ...createLessonTemplate(), warmup: "custom" });
    expect(result?.savedAt).toEqual(updatedAt);
    expect(m.saved.mock.calls[0][0].where.teacher.userId).toBe("user-a");
  });
  it("rejects oversized fields and invalid identifiers before writes", async () => {
    await expect(saveLessonPlan("", createLessonTemplate())).resolves.toBe(false);
    await expect(saveLessonPlan("lesson-a", { ...createLessonTemplate(), core: "x".repeat(4001) })).resolves.toBe(false);
    expect(m.transaction).not.toHaveBeenCalled();
  });
  it("rejects inactive or missing teacher profiles", async () => {
    m.profile.mockResolvedValue(null);
    await expect(saveLessonPlan("lesson-a", createLessonTemplate())).resolves.toBe(false);
    expect(m.upsert).not.toHaveBeenCalled();
  });
  it("rejects saving outside the assigned grade scope", async () => {
    m.lesson.mockResolvedValue(null);
    await expect(saveLessonPlan("lesson-a", createLessonTemplate())).resolves.toBe(false);
    expect(m.upsert).not.toHaveBeenCalled();
  });
  it("upserts only the current teacher's plan and trims input", async () => {
    const fields = { ...createLessonTemplate(), warmup: " custom " };
    const expected = { ...fields, warmup: "custom" };
    await expect(saveLessonPlan("lesson-a", fields)).resolves.toBe(true);
    expect(m.upsert).toHaveBeenCalledWith({
      where: { teacherId_lessonId: { teacherId: "teacher-a", lessonId: "lesson-a" } },
      create: { teacherId: "teacher-a", lessonId: "lesson-a", fields: expected },
      update: { fields: expected },
    });
    expect(m.transaction).toHaveBeenCalledWith(expect.any(Function), { isolationLevel: "Serializable" });
  });
});
