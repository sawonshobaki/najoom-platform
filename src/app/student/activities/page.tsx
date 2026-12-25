import Link from "next/link";
import { listStudentInterventionActivities } from "@/lib/mastery/intervention-plan-service";
export default async function StudentActivitiesPage() {
  const activities = await listStudentInterventionActivities();
  return <main dir="rtl" className="mx-auto max-w-4xl space-y-5 p-4 sm:p-8">
    <Link href="/student" className="underline">العودة إلى مساحتي</Link>
    <h1 className="text-2xl font-bold">أنشطتي التعليمية</h1>
    <p>أنشطة اختارتها معلمتكِ لمساعدتكِ على التعلم والاستكشاف.</p>
    {!activities.length && <p>لا توجد أنشطة جديدة حاليًا.</p>}
    <ul className="space-y-3">{activities.map(activity => <li key={activity.id} className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="break-words text-lg font-bold">{activity.title}</h2>
      {activity.steps.map(step => <section key={step.id} className="mt-3"><h3 className="font-medium">{step.title}</h3><p className="whitespace-pre-wrap break-words">{step.description}</p></section>)}
    </li>)}</ul>
  </main>;
}
