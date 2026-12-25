import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(), studentCount: vi.fn(), assessmentCount: vi.fn(),
  assignmentCount: vi.fn(), sections: vi.fn(), assessments: vi.fn(), assignments: vi.fn(),
}));
vi.mock("@/lib/auth/authorization", () => ({ requireAdmin: mocks.auth }));
vi.mock("@/lib/db/prisma", () => ({ prisma: {
  student: { count: mocks.studentCount },
  assessment: { count: mocks.assessmentCount, findMany: mocks.assessments },
  assignment: { count: mocks.assignmentCount, findMany: mocks.assignments },
  section: { findMany: mocks.sections },
} }));

import { getTeacherDashboardData } from "./teacher-dashboard-service";

const assignment = {
  id: "hw1", title: "واجب الخلية", weekNumber: 3, gradeId: "g6",
  sectionId: null, lesson: { title: "الخلية" },
};
const assessment = {
  id: "as1", title: "اختبار الخلية", status: "PUBLISHED",
  lesson: { title: "الخلية" }, _count: { attempts: 4 },
  attempts: [{ score: 1, maxScore: 2 }, { score: 9, maxScore: 10 }],
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue({ id: "admin" });
  mocks.studentCount.mockResolvedValue(0);
  mocks.assessmentCount.mockResolvedValue(0);
  mocks.assignmentCount.mockResolvedValue(0);
  mocks.sections.mockResolvedValue([]);
  mocks.assessments.mockResolvedValue([]);
  mocks.assignments.mockResolvedValue([]);
});

describe("teacher dashboard data", () => {
  it("authorizes before any database access", async () => {
    mocks.auth.mockRejectedValue(new Error("denied"));
    await expect(getTeacherDashboardData()).rejects.toThrow("denied");
    for (const query of [mocks.studentCount, mocks.assessmentCount, mocks.assignmentCount, mocks.sections, mocks.assessments, mocks.assignments]) {
      expect(query).not.toHaveBeenCalled();
    }
  });

  it("returns an empty dashboard without invented results", async () => {
    expect(await getTeacherDashboardData()).toEqual({
      summary: { activeStudents: 0, publishedAssessments: 0, closedAssessments: 0, externalAssignments: 0 },
      sections: [], recentAssessments: [], recentAssignments: [],
      attentionItems: { studentsWithoutSection: 0, assessmentsWithoutAttempts: 0 },
    });
  });

  it("counts all active students, assessment statuses and external published assignments", async () => {
    mocks.studentCount.mockResolvedValueOnce(20).mockResolvedValueOnce(3);
    mocks.assessmentCount.mockResolvedValueOnce(4).mockResolvedValueOnce(2).mockResolvedValueOnce(1);
    mocks.assignmentCount.mockResolvedValue(7);
    const result = await getTeacherDashboardData();
    expect(result.summary).toEqual({ activeStudents: 20, publishedAssessments: 4, closedAssessments: 2, externalAssignments: 7 });
    expect(result.attentionItems).toEqual({ studentsWithoutSection: 3, assessmentsWithoutAttempts: 1 });
    expect(mocks.studentCount).toHaveBeenNthCalledWith(2, { where: { isActive: true, currentSectionId: null } });
    expect(mocks.assessmentCount).toHaveBeenNthCalledWith(3, { where: { status: "PUBLISHED", attempts: { none: {} } } });
    expect(mocks.assignmentCount).toHaveBeenCalledWith({ where: { status: "PUBLISHED", lessonId: { not: null }, externalUrl: { not: null }, weekNumber: { not: null } } });
  });

  it("selects only active sections and their active student counts", async () => {
    mocks.sections.mockResolvedValue([{ id: "s1", name: "أ", grade: { id: "g6", name: "السادس" }, _count: { students: 12 } }]);
    expect((await getTeacherDashboardData()).sections).toEqual([{ id: "s1", name: "أ", grade: { id: "g6", name: "السادس" }, activeStudentCount: 12 }]);
    expect(mocks.sections).toHaveBeenCalledWith(expect.objectContaining({ where: { isActive: true }, select: expect.objectContaining({ _count: { select: { students: { where: { isActive: true } } } } }) }));
  });

  it("reads only five latest assessments and assignments with stable ordering", async () => {
    await getTeacherDashboardData();
    const ordering = { take: 5, orderBy: [{ createdAt: "desc" }, { id: "desc" }] };
    expect(mocks.assessments).toHaveBeenCalledWith(expect.objectContaining(ordering));
    expect(mocks.assignments).toHaveBeenCalledWith(expect.objectContaining(ordering));
    expect(mocks.assignments.mock.calls[0][0].where).toMatchObject({ status: "PUBLISHED", externalUrl: { not: null } });
  });

  it("averages valid graded percentages, not total raw points", async () => {
    mocks.assessments.mockResolvedValue([assessment]);
    const result = await getTeacherDashboardData();
    expect(result.recentAssessments).toEqual([{ id: "as1", title: "اختبار الخلية", status: "PUBLISHED", lessonTitle: "الخلية", attemptCount: 4, averagePercentage: 70 }]);
    expect(mocks.assessments.mock.calls[0][0].select.attempts).toEqual({
      where: { status: "GRADED", score: { not: null }, maxScore: { gt: 0 } },
      select: { score: true, maxScore: true },
    });
  });

  it("returns null for missing or zero-denominator results", async () => {
    mocks.assessments.mockResolvedValue([{ ...assessment, attempts: [{ score: 0, maxScore: 0 }, { score: null, maxScore: 5 }, { score: 1, maxScore: null }] }]);
    expect((await getTeacherDashboardData()).recentAssessments[0].averagePercentage).toBeNull();
  });

  it("preserves a genuine zero average", async () => {
    mocks.assessments.mockResolvedValue([{ ...assessment, attempts: [{ score: 0, maxScore: 5 }] }]);
    expect((await getTeacherDashboardData()).recentAssessments[0].averagePercentage).toBe(0);
  });

  it("counts graded and ungraded currently eligible students, including score zero", async () => {
    mocks.assignments.mockResolvedValue([assignment]);
    mocks.studentCount.mockResolvedValueOnce(20).mockResolvedValueOnce(0).mockResolvedValueOnce(12).mockResolvedValueOnce(5);
    const result = await getTeacherDashboardData();
    expect(result.recentAssignments).toEqual([{ id: "hw1", title: "واجب الخلية", weekNumber: 3, lessonTitle: "الخلية", gradedCount: 5, ungradedCount: 7 }]);
    expect(mocks.studentCount).toHaveBeenNthCalledWith(4, { where: {
      isActive: true, currentSection: { gradeId: "g6" },
      assignmentGrades: { some: { assignmentId: "hw1", submissionId: null, score: { in: [0, 1] } } },
    } });
  });

  it("applies the same grade and section eligibility to both counts", async () => {
    mocks.assignments.mockResolvedValue([{ ...assignment, sectionId: "s1" }]);
    await getTeacherDashboardData();
    for (const call of mocks.studentCount.mock.calls.slice(2)) {
      expect(call[0].where).toMatchObject({ isActive: true, currentSection: { gradeId: "g6", id: "s1" } });
    }
  });

  it("does not return a negative pending count during concurrent changes", async () => {
    mocks.assignments.mockResolvedValue([assignment]);
    mocks.studentCount.mockResolvedValueOnce(0).mockResolvedValueOnce(0).mockResolvedValueOnce(1).mockResolvedValueOnce(2);
    expect((await getTeacherDashboardData()).recentAssignments[0].ungradedCount).toBe(0);
  });

  it("omits incomplete external assignment rows", async () => {
    mocks.assignments.mockResolvedValue([{ ...assignment, lesson: null }, { ...assignment, weekNumber: null }]);
    expect((await getTeacherDashboardData()).recentAssignments).toEqual([]);
    expect(mocks.studentCount).toHaveBeenCalledTimes(2);
  });
});
