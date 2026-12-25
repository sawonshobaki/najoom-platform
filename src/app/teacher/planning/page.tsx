import Link from "next/link";
import { planningFields } from "@/lib/teacher-dashboard/lesson-planning";
import { listPlanningLessons, getPlanningLesson } from "@/lib/teacher-dashboard/lesson-planning-service";
import { savePreparation } from "./actions";
import { PrintButton } from "./print-button";

export default async function PlanningPage({ searchParams }: { searchParams: Promise<{ lesson?: string; result?: string }> }) {
  const { lesson, result } = await searchParams;
  const lessons = await listPlanningLessons();
  const selected = typeof lesson === "string" ? await getPlanningLesson(lesson) : null;
  return <main dir="rtl" className="mx-auto max-w-4xl space-y-5 p-4 sm:p-8 print:max-w-none print:p-0">
    <div className="space-y-4 print:hidden">
      <Link href="/teacher" className="underline">العودة إلى مساحة المعلمة</Link>
      <h1 className="text-2xl font-bold">التحضير الدراسي</h1>
      <p>اختاري الدرس، وكيّفي المقترحات وفق احتياجات طالباتكِ.</p>
      {!lessons.length ? <p>لا توجد دروس متاحة ضمن صفوفكِ المخصصة.</p> :
        <form action="/teacher/planning" method="get" className="space-y-2">
          <label className="block">الدرس
            <select name="lesson" required defaultValue={selected?.lesson.id ?? ""} className="mt-2 block w-full rounded-lg border border-slate-300 bg-white p-2">
              <option value="" disabled>اختاري درسًا</option>
              {lessons.map(item => <option key={item.id} value={item.id}>{item.unit.semester.grade.name} · {item.unit.semester.academicYear} · {item.unit.semester.name} · {item.unit.title} · {item.title}</option>)}
            </select>
          </label>
          <button className="min-h-11 rounded-xl border border-slate-300 px-4 py-2">فتح التحضير</button>
        </form>}
      {lessons.length === 200 && <p>تُعرض أول 200 نتيجة.</p>}
      {result === "saved" && <p role="status">تم حفظ التحضير.</p>}
      {result === "invalid" && <p role="alert">تعذر الحفظ. تحققي من البيانات والصلاحيات.</p>}
      {lesson && !selected && <p role="alert">الدرس غير متاح.</p>}
    </div>
    {selected && <>
      <header className="rounded-2xl bg-white p-4 print:p-0">
        <h2 className="break-words text-xl font-bold">{selected.lesson.title}</h2>
        <p>{selected.lesson.unit.semester.grade.name} · {selected.lesson.unit.semester.name} · {selected.lesson.unit.semester.academicYear}</p>
        <h3 className="mt-3 font-bold">نتاجات التعلم المسجلة في المنهاج</h3>
        {selected.lesson.learningObjectives.length ? <ul className="list-inside list-disc space-y-1">{selected.lesson.learningObjectives.map(objective => <li key={objective.id} className="break-words">{objective.title}{objective.description && <span> — {objective.description}</span>}</li>)}</ul> : <p>لم تُسجل نتاجات لهذا الدرس بعد. راجعي دليل المعلم قبل التحضير.</p>}
      </header>
      <form key={selected.lesson.id} action={savePreparation} className="space-y-4 print:hidden">
        <input type="hidden" name="lessonId" value={selected.lesson.id}/>
        {planningFields.map(([key, label]) => <label key={key} className="block rounded-2xl bg-white p-4 font-medium">{label}
          <textarea name={key} defaultValue={selected.template[key]} rows={3} maxLength={4000} className="mt-2 block w-full rounded-lg border border-slate-300 p-3 font-normal"/>
        </label>)}
        <button className="min-h-11 rounded-xl bg-[var(--najoom-navy)] px-4 py-2 text-white">حفظ التحضير</button>
      </form>
      {selected.savedAt && <div className="print:hidden space-y-2"><p>احفظي أي تعديلات قبل الطباعة؛ تُطبع النسخة المحفوظة فقط.</p><PrintButton/></div>}
      <section className="hidden space-y-4 print:block">
        {selected.savedAt ? planningFields.map(([key, label]) => <article key={key} className="break-inside-avoid"><h3 className="font-bold">{label}</h3><p className="whitespace-pre-wrap break-words">{selected.template[key] || "—"}</p></article>) : <p>احفظي التحضير قبل الطباعة.</p>}
      </section>
    </>}
  </main>;
}
