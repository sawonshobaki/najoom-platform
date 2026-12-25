import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ teacher: vi.fn(), read: vi.fn() }));
vi.mock("@/lib/auth/authorization", () => ({ requireTeacher: mocks.teacher }));
vi.mock("@/lib/db/prisma", () => ({ prisma: { studentConceptMastery: { findMany: mocks.read } } }));
import { getTeacherMastery } from "./teacher-mastery-service";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.teacher.mockResolvedValue({ id: "teacher-a" });
  mocks.read.mockResolvedValue([]);
});

describe("teacher mastery", () => {
  it("does not read records if authorization fails", async () => {
    mocks.teacher.mockRejectedValue(new Error("denied"));
    await expect(getTeacherMastery()).rejects.toThrow("denied");
    expect(mocks.read).not.toHaveBeenCalled();
  });
  it("requires an explicit active teacher membership and active student account", async () => {
    await expect(getTeacherMastery()).resolves.toEqual([]);
    expect(mocks.read).toHaveBeenCalledWith(expect.objectContaining({
      where: { student: { isActive: true, user: { isActive: true },
        currentSection: { isActive: true, teachers: { some: { teacher: { userId: "teacher-a", isActive: true } } } } },
        attemptsCount: { gt: 0 } },
      take: 100,
    }));
  });
  it("adds advisory recommendations without modifying evidence", async () => {
    const row = { id: "m1", masteryScore: 0.4, attemptsCount: 5, correctCount: 2 };
    mocks.read.mockResolvedValue([row, { ...row, id: "m2", attemptsCount: 2 }]);
    const result = await getTeacherMastery();
    expect(result.map(item => item.recommendation)).toEqual(["REMEDIAL", "ASSESS"]);
    expect(row).not.toHaveProperty("recommendation");
  });
});
