import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const mocks = vi.hoisted(() => ({ dashboard: vi.fn() }));
vi.mock("@/lib/teacher-dashboard/teacher-dashboard-service", () => ({ getTeacherDashboardData: mocks.dashboard }));
vi.mock("./logout-button", () => ({ LogoutButton: () => <button type="button">تسجيل الخروج</button> }));

import AdminHomePage from "./page";

const data = {
  summary: { activeStudents: 20, publishedAssessments: 4, closedAssessments: 2, externalAssignments: 7 },
  sections: [{ id: "s1", name: "أ", grade: { id: "g6", name: "الصف السادس" }, activeStudentCount: 12 }],
  recentAssessments: [{ id: "as1", title: "اختبار الخلية", status: "PUBLISHED", lessonTitle: "الخلية", attemptCount: 4, averagePercentage: 70 }],
  recentAssignments: [{ id: "hw1", title: "واجب الخلية", weekNumber: 3, lessonTitle: "الخلية", gradedCount: 5, ungradedCount: 7 }],
  attentionItems: { studentsWithoutSection: 3, assessmentsWithoutAttempts: 1 },
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.dashboard.mockResolvedValue(data);
});

describe("admin home dashboard", () => {
  it("renders an Arabic RTL dashboard with the existing navigation and logout", async () => {
    const html = renderToStaticMarkup(await AdminHomePage());
    expect(html).toContain('dir="rtl"');
    expect(html).toContain("منصة نجوم");
    expect(html).toContain('aria-label="روابط سريعة"');
    for (const href of ["/admin/students", "/admin/curriculum", "/admin/questions", "/admin/assessments", "/admin/assignments", "/admin/assessments/new", "/admin/assignments/new"]) {
      expect(html).toContain('href="' + href + '"');
    }
    expect(html).toContain("تسجيل الخروج");
  });

  it("renders summary and active sections", async () => {
    const html = renderToStaticMarkup(await AdminHomePage());
    for (const label of ["الطالبات النشطات", "الاختبارات المنشورة", "الاختبارات المغلقة", "الواجبات الخارجية المنشورة", "الصف السادس", "الشعبة", "20", "12"]) {
      expect(html).toContain(label);
    }
  });

  it("renders recent assessments and links to their existing results", async () => {
    const html = renderToStaticMarkup(await AdminHomePage());
    expect(html).toContain("اختبار الخلية");
    expect(html).toContain("منشور");
    expect(html).toContain("70%");
    expect(html).toContain('href="/admin/assessments/as1/results"');
  });

  it("renders assignment week, grade counts and review link", async () => {
    const html = renderToStaticMarkup(await AdminHomePage());
    expect(html).toContain("واجب الخلية");
    expect(html).toContain("الأسبوع");
    expect(html).toContain("تم التقييم:");
    expect(html).toContain("بانتظار التقييم:");
    expect(html).toContain('href="/admin/assignments/hw1/reviews"');
  });

  it("shows attention items with the bounded recent assignment scope", async () => {
    const html = renderToStaticMarkup(await AdminHomePage());
    expect(html).toContain("طالبات نشطات بدون شعبة");
    expect(html).toContain("اختبارات منشورة بدون محاولات");
    expect(html).toContain("واجبات تحتاج إلى تقييم ضمن آخر خمسة واجبات منشورة");
  });

  it("renders calm empty states", async () => {
    mocks.dashboard.mockResolvedValue({
      summary: { activeStudents: 0, publishedAssessments: 0, closedAssessments: 0, externalAssignments: 0 },
      sections: [], recentAssessments: [], recentAssignments: [],
      attentionItems: { studentsWithoutSection: 0, assessmentsWithoutAttempts: 0 },
    });
    const html = renderToStaticMarkup(await AdminHomePage());
    for (const label of ["لا توجد شعب نشطة حاليًا.", "لا توجد اختبارات حاليًا.", "لا توجد واجبات منشورة حاليًا.", "لا توجد عناصر متابعة ضمن هذه النظرة العامة."]) {
      expect(html).toContain(label);
    }
  });

  it("distinguishes absent results from zero percent", async () => {
    mocks.dashboard.mockResolvedValue({ ...data, recentAssessments: [
      { ...data.recentAssessments[0], averagePercentage: null },
      { ...data.recentAssessments[0], id: "as2", averagePercentage: 0 },
    ] });
    const html = renderToStaticMarkup(await AdminHomePage());
    expect(html).toContain("لا توجد نتائج مصححة");
    expect(html).toContain("<bdi>0%</bdi>");
  });

  it("does not display an assignment follow-up when grading is complete", async () => {
    mocks.dashboard.mockResolvedValue({ ...data, recentAssignments: [{ ...data.recentAssignments[0], ungradedCount: 0 }], attentionItems: { studentsWithoutSection: 0, assessmentsWithoutAttempts: 0 } });
    const html = renderToStaticMarkup(await AdminHomePage());
    expect(html).not.toContain("واجبات تحتاج إلى تقييم ضمن آخر خمسة واجبات منشورة");
    expect(html).toContain("لا توجد عناصر متابعة ضمن هذه النظرة العامة.");
  });
});
