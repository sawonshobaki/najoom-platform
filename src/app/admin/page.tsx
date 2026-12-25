import Link from "next/link";

import { getTeacherDashboardData } from "@/lib/teacher-dashboard/teacher-dashboard-service";
import { LogoutButton } from "./logout-button";

const statusLabels = { DRAFT: "مسودة", PUBLISHED: "منشور", CLOSED: "مغلق", ARCHIVED: "مؤرشف" } as const;
const panel = "min-w-0 rounded-2xl border border-black/5 bg-white p-4 shadow-sm sm:p-6";
const heading = "mb-4 text-lg font-bold text-[var(--najoom-navy)]";
const linkClass = "break-words rounded-lg text-sm font-semibold text-[var(--najoom-navy)] underline underline-offset-4 focus-visible:outline-2";
const actions = [
  ["/admin/students", "إدارة الطالبات"],
  ["/admin/teacher-sections", "تخصيص شعب المعلمة"],
  ["/admin/mastery", "متابعة الإتقان"],
  ["/admin/curriculum", "إدارة المنهج"],
  ["/admin/questions", "بنك الأسئلة"],
  ["/admin/assessments", "الاختبارات"],
  ["/admin/assessments/new", "إنشاء اختبار"],
  ["/admin/assignments", "الواجبات"],
  ["/admin/assignments/new", "إضافة واجب"],
] as const;

export default async function AdminHomePage() {
  const data = await getTeacherDashboardData();
  const cards = [
    ["الطالبات النشطات", data.summary.activeStudents],
    ["الاختبارات المنشورة", data.summary.publishedAssessments],
    ["الاختبارات المغلقة", data.summary.closedAssessments],
    ["الواجبات الخارجية المنشورة", data.summary.externalAssignments],
  ] as const;
  const recentPending = data.recentAssignments.filter(item => item.ungradedCount > 0);

  return (
    <main dir="rtl" className="min-h-screen bg-background px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className={panel}>
          <p className="text-sm font-medium text-[var(--najoom-gold)]">منصة نجوم</p>
          <h1 className="mt-2 text-2xl font-bold text-[var(--najoom-navy)] sm:text-3xl">مرحبًا بكِ في مساحة المدير</h1>
          <p className="mt-2 text-sm leading-7 text-slate-600">نظرة عامة على الطالبات والاختبارات والواجبات في المنصة.</p>
          <nav aria-label="روابط سريعة" className="mt-5 flex flex-wrap gap-2">
            {actions.map(([href, label]) => (
              <Link key={href} href={href} className="inline-flex min-h-11 items-center rounded-xl bg-[var(--najoom-navy)] px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2">{label}</Link>
            ))}
          </nav>
          <LogoutButton />
        </header>

        <section aria-labelledby="summary-heading">
          <h2 id="summary-heading" className={heading}>ملخص المنصة</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map(([label, count]) => (
              <div key={label} className={panel}>
                <p className="text-sm text-slate-600">{label}</p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-[var(--najoom-navy)]">{count}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={panel} aria-labelledby="attention-heading">
          <h2 id="attention-heading" className={heading}>تحتاج إلى متابعة</h2>
          {data.attentionItems.studentsWithoutSection === 0 &&
          data.attentionItems.assessmentsWithoutAttempts === 0 && recentPending.length === 0 ? (
            <p className="text-sm text-slate-600">لا توجد عناصر متابعة ضمن هذه النظرة العامة.</p>
          ) : (
            <ul className="space-y-3 text-sm text-slate-700">
              {data.attentionItems.studentsWithoutSection > 0 && <li><Link href="/admin/students" className={linkClass}>طالبات نشطات بدون شعبة</Link>: {data.attentionItems.studentsWithoutSection}</li>}
              {data.attentionItems.assessmentsWithoutAttempts > 0 && <li><Link href="/admin/assessments" className={linkClass}>اختبارات منشورة بدون محاولات</Link>: {data.attentionItems.assessmentsWithoutAttempts}</li>}
              {recentPending.length > 0 && <li><Link href="/admin/assignments" className={linkClass}>واجبات تحتاج إلى تقييم ضمن آخر خمسة واجبات منشورة</Link>: {recentPending.length}</li>}
            </ul>
          )}
        </section>

        <section className={panel} aria-labelledby="sections-heading">
          <h2 id="sections-heading" className={heading}>الشعب النشطة</h2>
          {data.sections.length === 0 ? <p className="text-sm text-slate-600">لا توجد شعب نشطة حاليًا.</p> : (
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.sections.map(section => (
                <li key={section.id} className="min-w-0 rounded-xl border border-slate-200 p-3">
                  <h3 className="break-words font-semibold text-slate-800">{section.grade.name} — الشعبة {section.name}</h3>
                  <p className="mt-1 text-sm text-slate-600">الطالبات النشطات: {section.activeStudentCount}</p>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4"><Link href="/admin/students" className={linkClass}>عرض إدارة الطالبات</Link></div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className={panel} aria-labelledby="assessments-heading">
            <h2 id="assessments-heading" className={heading}>أحدث الاختبارات</h2>
            {data.recentAssessments.length === 0 ? <p className="text-sm text-slate-600">لا توجد اختبارات حاليًا.</p> : (
              <ul className="divide-y divide-slate-100">
                {data.recentAssessments.map(item => (
                  <li key={item.id} className="min-w-0 space-y-2 py-3">
                    <h3 className="break-words font-semibold text-slate-800">{item.title}</h3>
                    <p className="break-words text-sm text-slate-600">{item.lessonTitle} · {statusLabels[item.status]}</p>
                    <p className="text-sm text-slate-600">المحاولات: {item.attemptCount} · المتوسط: {item.averagePercentage === null ? "لا توجد نتائج مصححة" : <bdi>{item.averagePercentage}%</bdi>}</p>
                    <Link href={"/admin/assessments/" + item.id + "/results"} className={linkClass}>عرض نتائج {item.title}</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={panel} aria-labelledby="assignments-heading">
            <h2 id="assignments-heading" className={heading}>أحدث الواجبات المنشورة</h2>
            {data.recentAssignments.length === 0 ? <p className="text-sm text-slate-600">لا توجد واجبات منشورة حاليًا.</p> : (
              <ul className="divide-y divide-slate-100">
                {data.recentAssignments.map(item => (
                  <li key={item.id} className="min-w-0 space-y-2 py-3">
                    <h3 className="break-words font-semibold text-slate-800">{item.title}</h3>
                    <p className="break-words text-sm text-slate-600">{item.lessonTitle} · الأسبوع {item.weekNumber}</p>
                    <p className="text-sm text-slate-600">تم التقييم: {item.gradedCount} · بانتظار التقييم: {item.ungradedCount}</p>
                    <Link href={"/admin/assignments/" + item.id + "/reviews"} className={linkClass}>مراجعة {item.title}</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
