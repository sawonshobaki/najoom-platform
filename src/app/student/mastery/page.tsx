import Link from "next/link";
import { getStudentMastery } from "@/lib/mastery/mastery-service";

export default async function StudentMasteryPage() {
  const rows = await getStudentMastery();
  return <main dir="rtl" className="mx-auto max-w-4xl space-y-4 p-4 sm:p-8">
    <Link href="/student" className="underline">العودة إلى لوحة الطالبة</Link>
    <h1 className="text-2xl font-bold">إتقان المفاهيم العلمية</h1>
    <p>هذه مؤشرات أولية تعتمد على إجاباتكِ المصححة، وليست حكمًا نهائيًا على فهمكِ.</p>
    {rows.length === 0 ? <p>لا توجد نتائج كافية بعد. ابدئي بحل الاختبارات.</p> :
      <ul className="grid gap-3 sm:grid-cols-2">{rows.map(row => <li key={row.id} className="min-w-0 rounded-2xl bg-white p-4 shadow-sm">
        <h2 className="break-words font-bold">{row.concept.title}</h2>
        <p className="break-words text-sm">{row.concept.lesson.title}</p>
        <p><bdi>{Math.round(row.masteryScore * 100)}%</bdi> · {row.correctCount} من {row.attemptsCount} إجابات صحيحة</p>
        <progress className="w-full" aria-label={row.concept.title} value={row.masteryScore} max={1} />
        {row.attemptsCount < 5 && <p className="text-sm">مؤشر أولي — نحتاج إلى مزيد من الإجابات.</p>}
      </li>)}</ul>}
    {rows.length === 100 && <p>تُعرض أول 100 نتيجة مرتبة حسب الأقل إتقانًا.</p>}
  </main>;
}
