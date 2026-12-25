import Link from "next/link";
import { getInterventionDraftContext, listTeacherInterventionPlans } from "@/lib/mastery/intervention-plan-service";
import { saveDraft, approveDraft, updateDraft } from "./actions";

const labels = { ASSESS: "تقييم إضافي", REMEDIAL: "دعم علاجي", CORE: "نشاط أساسي", ENRICHMENT: "إثراء" } as const;
export default async function InterventionsPage({ searchParams }: { searchParams: Promise<{ mastery?: string; result?: string }> }) {
  const { mastery, result } = await searchParams;
  const plans = await listTeacherInterventionPlans();
  const context = typeof mastery === "string" && mastery.length <= 128 ? await getInterventionDraftContext(mastery) : null;
  return <main dir="rtl" className="mx-auto max-w-4xl space-y-5 p-4 sm:p-8">
    <Link href="/teacher/mastery" className="underline">العودة إلى متابعة الإتقان</Link>
    <h1 className="text-2xl font-bold">أنشطة الدعم والإثراء</h1>
    <p>راجعي النشاط قبل اعتماده. لا يغيّر النشاط علامات الطالبة.</p>
    {result === "draft" && <p role="status">حُفظت المسودة. لم تُرسل للطالبة.</p>}
    {result === "edited" && <p role="status">تم حفظ تعديلات المسودة.</p>}
    {result === "approved" && <p role="status">تم اعتماد النشاط.</p>}
    {result === "invalid" && <p role="alert">تعذر تنفيذ الطلب. تحققي من البيانات والصلاحيات.</p>}
    {mastery && !context && <p role="alert">المفهوم المطلوب غير متاح.</p>}
    {context && <form action={saveDraft} className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="break-words font-bold">{context.studentName} — {context.conceptTitle}</h2>
      <p className="break-words">{context.lessonTitle} · {labels[context.recommendation]}</p>
      <input type="hidden" name="masteryId" value={context.id}/>
      <label className="block">نوع النشاط
        <select name="kind" defaultValue={context.recommendation} className="mt-2 block w-full rounded-lg border border-slate-300 p-2">
          {Object.entries(labels).filter(([key]) => context.recommendation !== "ASSESS" || key === "ASSESS").map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <label className="block">تعليمات النشاط للطالبة (راجعي صياغتها قبل الحفظ)
        <textarea name="activity" required maxLength={2000} rows={5} defaultValue={context.suggestedActivity} className="mt-2 block w-full rounded-lg border border-slate-300 p-3"/>
      </label>
      <button className="min-h-11 rounded-xl bg-[var(--najoom-navy)] px-4 py-2 text-white">حفظ مسودة</button>
    </form>}
    <h2 className="text-xl font-bold">الخطط الحالية</h2>
    {!plans.length && <p>لا توجد أنشطة محفوظة. اختاري مفهومًا من متابعة الإتقان.</p>}
    <ul className="space-y-3">{plans.map(plan => <li key={plan.id} className="rounded-2xl bg-white p-4 shadow-sm">
      <h3 className="break-words font-bold">{plan.targetStudent?.fullName} — {plan.title}</h3>
      <p>{plan.status === "DRAFT" ? "مسودة خاصة" : "معتمدة"}</p>
      {plan.steps.map((step, index) => <p key={index} className="whitespace-pre-wrap break-words py-2">{step.description}</p>)}
      {plan.status === "DRAFT" && plan.steps.length === 1 && <form action={updateDraft} className="my-3 space-y-2">
        <input type="hidden" name="planId" value={plan.id}/>
        <label className="block">تعديل تعليمات النشاط
          <textarea name="activity" required maxLength={2000} rows={4} defaultValue={plan.steps[0].description} className="mt-2 block w-full rounded-lg border border-slate-300 p-3"/>
        </label>
        <button className="min-h-11 rounded-xl border border-slate-300 px-4 py-2">حفظ التعديلات</button>
      </form>}
      {plan.status === "DRAFT" && <form action={approveDraft}>
        <input type="hidden" name="planId" value={plan.id}/>
        <button className="min-h-11 rounded-xl border border-slate-300 px-4 py-2">اعتماد وإرسال للطالبة</button>
      </form>}
    </li>)}</ul>
    {plans.length === 100 && <p>تُعرض أحدث 100 خطة متاحة.</p>}
  </main>;
}
