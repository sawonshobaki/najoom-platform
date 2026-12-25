import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";

const mocks = vi.hoisted(() => ({
  admin: vi.fn(), student: vi.fn(), read: vi.fn(),
  answers: vi.fn(), remove: vi.fn(), upsert: vi.fn(), lock: vi.fn(),
}));
vi.mock("@/lib/auth/authorization", () => ({ requireAdmin: mocks.admin, requireStudent: mocks.student }));
vi.mock("@/lib/db/prisma", () => ({ prisma: { studentConceptMastery: { findMany: mocks.read } } }));
import { refreshStudentMastery, getStudentMastery, getAdminMastery } from "./mastery-service";

const tx = {
  $queryRaw: mocks.lock,
  assessmentAnswer: { findMany: mocks.answers },
  studentConceptMastery: { deleteMany: mocks.remove, upsert: mocks.upsert },
} as unknown as Prisma.TransactionClient;
const date = new Date("2026-10-15T00:00:00Z");
const answer = (conceptId: string | null, isCorrect: boolean | null, submittedAt: Date | null = date) =>
  ({ isCorrect, attempt: { submittedAt }, assessmentQuestion: { question: { conceptId } } });

beforeEach(() => {
  vi.resetAllMocks();
  mocks.admin.mockResolvedValue({ id: "admin" });
  mocks.student.mockResolvedValue({ id: "user-a" });
  mocks.read.mockResolvedValue([]);
  mocks.answers.mockResolvedValue([]);
});

describe("mastery service", () => {
  it("rebuilds only one student's graded concept evidence without accumulation on repeated refresh", async () => {
    mocks.answers.mockResolvedValue([answer("c1", true), answer("c1", false), answer("c2", false), answer(null, true), answer("c3", null), answer("c4", true, null)]);
    await refreshStudentMastery(tx, "s1");
    await refreshStudentMastery(tx, "s1");
    expect(mocks.answers).toHaveBeenCalledWith(expect.objectContaining({ where: { attempt: { studentId: "s1", status: "GRADED", submittedAt: { not: null } }, isCorrect: { not: null } } }));
    expect(mocks.lock.mock.invocationCallOrder[0]).toBeLessThan(mocks.answers.mock.invocationCallOrder[0]);
    expect(mocks.remove).toHaveBeenCalledWith({ where: { studentId: "s1", conceptId: { notIn: ["c1", "c2"] } } });
    expect(mocks.upsert).toHaveBeenCalledTimes(4);
    expect(mocks.upsert.mock.calls[0]).toEqual(mocks.upsert.mock.calls[2]);
    expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { studentId_conceptId: { studentId: "s1", conceptId: "c2" } }, update: expect.objectContaining({ masteryScore: 0, correctCount: 0, incorrectCount: 1 }) }));
  });
  it("clears stale rows only for the requested student if evidence is empty", async () => {
    await refreshStudentMastery(tx, "s1");
    expect(mocks.remove).toHaveBeenCalledWith({ where: { studentId: "s1", conceptId: { notIn: [] } } });
    expect(mocks.upsert).not.toHaveBeenCalled();
  });
  it("scopes student access to the authenticated active profile", async () => {
    await getStudentMastery();
    expect(mocks.read).toHaveBeenCalledWith(expect.objectContaining({ where: { student: { userId: "user-a", isActive: true }, attemptsCount: { gt: 0 } }, take: 100 }));
    expect(JSON.stringify(mocks.read.mock.calls)).not.toContain("answerPayload");
  });
  it("requires admin authorization before reading other students", async () => {
    mocks.admin.mockRejectedValue(new Error("denied"));
    await expect(getAdminMastery()).rejects.toThrow("denied");
    expect(mocks.read).not.toHaveBeenCalled();
  });
  it("does not query mastery for an unauthorized student session", async () => {
    mocks.student.mockRejectedValue(new Error("denied"));
    await expect(getStudentMastery()).rejects.toThrow("denied");
    expect(mocks.read).not.toHaveBeenCalled();
  });
  it("restricts the admin view to active students and measured concepts", async () => {
    await getAdminMastery();
    expect(mocks.read).toHaveBeenCalledWith(expect.objectContaining({ where: { student: { isActive: true }, attemptsCount: { gt: 0 } }, take: 100 }));
  });
});
