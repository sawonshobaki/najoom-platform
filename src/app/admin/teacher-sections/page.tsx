import Link from "next/link";
import { listTeacherSections } from "@/lib/teacher-dashboard/teacher-section-service";
import { changeTeacherSection } from "./actions";

export default async function TeacherSectionsPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const { teachers, sections } = await listTeacherSections();
  const { result } = await searchParams;
  return <main dir="rtl" className="mx-auto max-w-4xl space-y-5 p-4 sm:p-8">
    <Link href="/admin" className="underline">العودة إلى الإدارة</Link>
    <h1 className="text-2xl font-bold text-[var(--najoom-navy)]">تخصيص شعب المعلمة</h1>
    <p>يمكن للمعلمة متابعة بيانات الطالبات في الشعب المخصصة لها فقط.</p>
    {result === "saved" && <p role="status">تم حفظ التخصيص.</p>}
    {result === "invalid" && <p role="alert">تعذر حفظ التخصيص. تحققي من البيانات وحاولي مجددًا.</p>}
    {!teachers.length && <p>لا يوجد حساب معلمة نشط مرتبط بملف معلمة.</p>}
    {!sections.length && <p>لا توجد شعب نشطة.</p>}
    {teachers.map(teacher => <section key={teacher.id} className="rounded-2xl border border-slate-200 bg-white p-4">
      <h2 className="break-words text-lg font-bold">{teacher.fullName}</h2>
      <ul className="mt-3 divide-y divide-slate-100">
        {sections.map(section => {
          const assigned = teacher.sections.some(item => item.sectionId === section.id);
          return <li key={section.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 break-words"><p>{section.grade.name} — {section.name}</p><p className="text-sm text-slate-600">{assigned ? "مخصصة" : "غير مخصصة"}</p></div>
            <form action={changeTeacherSection}>
              <input type="hidden" name="teacherId" value={teacher.id}/>
              <input type="hidden" name="sectionId" value={section.id}/>
              <button name="intent" value={assigned ? "revoke" : "assign"} aria-label={(assigned ? "إلغاء تخصيص " : "تخصيص ") + section.grade.name + " " + section.name + " — " + teacher.fullName} className="min-h-11 rounded-xl border border-slate-300 px-4 py-2 font-medium focus-visible:outline-2">{assigned ? "إلغاء التخصيص" : "تخصيص"}</button>
            </form>
          </li>;
        })}
      </ul>
    </section>)}
  </main>;
}
