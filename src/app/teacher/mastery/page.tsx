import Link from "next/link";
import { getTeacherMastery } from "@/lib/mastery/teacher-mastery-service";

const labels = {
  ASSESS: "جمع أدلة إضافية",
  REMEDIAL: "دعم علاجي مقترح",
  CORE: "مسار أساسي مقترح",
  ENRICHMENT: "إثراء مقترح",
} as const;

export default async function TeacherMasteryPage() {
  const rows = await getTeacherMastery();
  return (
    <main dir="rtl" className="mx-auto max-w-5xl space-y-4 p-4 sm:p-8">
      <Link href="/teacher" className="underline">العودة إلى مساحة المعلمة</Link>
      <h1 className="text-2xl font-bold">متابعة إتقان الطالبات</h1>
      <p>تظهر نتائج المفاهيم المقيمة في الشعب المخصصة لكِ فقط. التوصيات أولية وليست علامات أو تصنيفًا دائمًا للطالبة.</p>
      {rows.length === 0 ? (
        <p>لا توجد نتائج إتقان متاحة. تحققي من تخصيص الشعب ووجود تقييمات مصححة.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {rows.map(row => (
            <li key={row.id} className="min-w-0 rounded-2xl bg-white p-4 shadow-sm">
              <h2 className="break-words font-bold">{row.student.fullName}</h2>
              <p className="break-words text-sm">{row.student.currentSection?.grade.name} — {row.student.currentSection?.name}</p>
              <p className="break-words">{row.concept.title} — {row.concept.lesson.title}</p>
              <p><bdi>{Math.round(row.masteryScore * 100)}%</bdi> · {row.correctCount} من {row.attemptsCount} إجابات صحيحة</p>
              <p className="mt-2 font-medium">{labels[row.recommendation]}</p>
              <Link href={"/teacher/interventions?mastery=" + encodeURIComponent(row.id)} className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-3">إعداد نشاط</Link>
            </li>
          ))}
        </ul>
      )}
      {rows.length === 100 && <p>تُعرض أول 100 نتيجة مرتبة حسب الأقل إتقانًا.</p>}
    </main>
  );
}
