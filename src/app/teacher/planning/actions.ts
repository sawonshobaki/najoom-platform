"use server";
import { redirect } from "next/navigation";
import { planningFields, type PlanningField } from "@/lib/teacher-dashboard/lesson-planning";
import { saveLessonPlan } from "@/lib/teacher-dashboard/lesson-planning-service";
export async function savePreparation(form: FormData) {
  const lessonId = form.get("lessonId");
  if (typeof lessonId !== "string" || lessonId.length > 128) redirect("/teacher/planning?result=invalid");
  const fields = {} as Record<PlanningField, string>;
  for (const [key] of planningFields) {
    const value = form.get(key);
    if (typeof value !== "string") redirect("/teacher/planning?result=invalid");
    fields[key] = value;
  }
  const ok = await saveLessonPlan(lessonId, fields);
  redirect("/teacher/planning?lesson=" + encodeURIComponent(lessonId) + "&result=" + (ok ? "saved" : "invalid"));
}
