import Link from "next/link";
import { getAdminMastery } from "@/lib/mastery/mastery-service";

export default async function AdminMasteryPage() {
  const rows = await getAdminMastery();
  return <main dir="rtl" className="mx-auto max-w-5xl space-y-4 p-4 sm:p-8">
    <Link href="/admin" className="underline">العودة إلى لوحة الإدارة</Link>
    <h1 className="text-2xl font-bold">متابعة إتقان المفاهيم</h1>
    <p>مؤشرات أولية للطالبات النشطات، مرتبة حسب الأقل إتقانًا. لا تشمل المفاهيم التي لم تُقيّم.</p>
    {rows.length === 0 ? <p>لا توجد بيانات إتقان بعد.</p> :
      <ul className="grid gap-3 sm:grid-cols-2">{rows.map(row => <li key={row.id} className="min-w-0 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="break-words font-bold">{row.student.fullName}</h2>
        <p className="break-words text-sm">{row.student.currentSection?.grade.name} {row.student.currentSection?.name ?? "بدون شعبة"}</p>
        <p className="break-words">{row.concept.title} — {row.concept.lesson.title}</p>
        <p><bdi>{Math.round(row.masteryScore * 100)}%</bdi> · {row.correctCount} من {row.attemptsCount} إجابات صحيحة</p>
        {row.attemptsCount < 5 && <p className="text-sm">أدلة محدودة</p>}
      </li>)}</ul>}
    {rows.length === 100 && <p>تُعرض أول 100 نتيجة.</p>}
  </main>;
}
