"use server";
import { redirect } from "next/navigation";
import { setTeacherSection } from "@/lib/teacher-dashboard/teacher-section-service";
import { requireAdmin } from "@/lib/auth/authorization";

export async function changeTeacherSection(form: FormData) {
  await requireAdmin();
  const teacherId = form.get("teacherId");
  const sectionId = form.get("sectionId");
  const intent = form.get("intent");
  if (typeof teacherId !== "string" || typeof sectionId !== "string" || (intent !== "assign" && intent !== "revoke")) {
    redirect("/admin/teacher-sections?result=invalid");
  }
  const ok = await setTeacherSection(teacherId, sectionId, intent === "assign");
  redirect("/admin/teacher-sections?result=" + (ok ? "saved" : "invalid"));
}
