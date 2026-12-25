import Link from "next/link";
export default function TeacherHomePage() {
  return (
    <main dir="rtl" className="min-h-screen bg-[var(--najoom-bg)] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <section className="rounded-3xl border border-black/5 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-sm font-medium text-[var(--najoom-gold)]">منصة نجوم</p>
          <h1 className="mt-2 text-2xl font-bold text-[var(--najoom-navy)] sm:text-3xl">مرحبًا بكِ في مساحة المعلمة</h1>
          <p className="mt-3 leading-7 text-slate-600">تابعي إتقان المفاهيم في الشعب المخصصة لكِ، وراجعي مقترحات الدعم والإثراء.</p>
          <Link href="/teacher/mastery" className="mt-4 inline-block rounded-xl border border-slate-300 px-4 py-3 font-medium text-[var(--najoom-navy)]">متابعة إتقان الطالبات</Link>
          <Link href="/teacher/interventions" className="mt-4 inline-block rounded-xl border border-slate-300 px-4 py-3 font-medium">أنشطة الدعم والإثراء</Link>
          <Link href="/teacher/planning" className="mt-4 inline-block rounded-xl border border-slate-300 px-4 py-3 font-medium">التحضير الدراسي</Link>
        </section>
      </div>
    </main>
  );
}
