import { beforeEach, describe, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({
  admin: vi.fn(), transaction: vi.fn(), teacher: vi.fn(), section: vi.fn(),
  create: vi.fn(), remove: vi.fn(), audit: vi.fn(), teachers: vi.fn(), sections: vi.fn(),
}));
vi.mock("@/lib/auth/authorization", () => ({ requireAdmin: m.admin }));
vi.mock("@/lib/db/prisma", () => ({ prisma: {
  $transaction: m.transaction, teacher: { findMany: m.teachers }, section: { findMany: m.sections },
} }));
import { listTeacherSections, setTeacherSection } from "./teacher-section-service";

beforeEach(() => {
  vi.resetAllMocks();
  m.admin.mockResolvedValue({ id: "admin" });
  m.transaction.mockImplementation(async fn => fn({
    teacher: { findFirst: m.teacher }, section: { findFirst: m.section },
    teacherSection: { createMany: m.create, deleteMany: m.remove }, auditLog: { create: m.audit },
  }));
  m.teacher.mockResolvedValue({ id: "t" });
  m.section.mockResolvedValue({ id: "s" });
  m.create.mockResolvedValue({ count: 1 });
  m.remove.mockResolvedValue({ count: 1 });
  m.teachers.mockResolvedValue([]);
  m.sections.mockResolvedValue([]);
});

describe("teacher section administration", () => {
  it("denies all operations before accessing the database", async () => {
    m.admin.mockRejectedValue(new Error("denied"));
    await expect(listTeacherSections()).rejects.toThrow("denied");
    await expect(setTeacherSection("t", "s", true)).rejects.toThrow("denied");
    expect(m.transaction).not.toHaveBeenCalled();
    expect(m.teachers).not.toHaveBeenCalled();
    expect(m.sections).not.toHaveBeenCalled();
  });
  it("rejects empty identifiers", async () => {
    await expect(setTeacherSection("", "s", true)).resolves.toBe(false);
    expect(m.transaction).not.toHaveBeenCalled();
  });
  it("rejects missing or inactive targets", async () => {
    m.section.mockResolvedValue(null);
    await expect(setTeacherSection("t", "s", true)).resolves.toBe(false);
    expect(m.create).not.toHaveBeenCalled();
    expect(m.audit).not.toHaveBeenCalled();
  });
  it("creates a membership and records the actor", async () => {
    await expect(setTeacherSection("t", "s", true)).resolves.toBe(true);
    expect(m.create).toHaveBeenCalledWith({ data: [{ teacherId: "t", sectionId: "s" }], skipDuplicates: true });
    expect(m.audit).toHaveBeenCalledWith({ data: { actorUserId: "admin", action: "TEACHER_SECTION_ASSIGNED", entityType: "TeacherSection", entityId: "t", metadata: { sectionId: "s" } } });
  });
  it("does not duplicate the audit event for an existing membership", async () => {
    m.create.mockResolvedValue({ count: 0 });
    await expect(setTeacherSection("t", "s", true)).resolves.toBe(true);
    expect(m.audit).not.toHaveBeenCalled();
  });
  it("revokes only the requested membership", async () => {
    await expect(setTeacherSection("t", "s", false)).resolves.toBe(true);
    expect(m.remove).toHaveBeenCalledWith({ where: { teacherId: "t", sectionId: "s" } });
    expect(m.audit).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: "TEACHER_SECTION_REVOKED" }) }));
  });
});
