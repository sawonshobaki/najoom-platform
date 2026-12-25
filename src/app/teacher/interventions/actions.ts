"use server";
import { redirect } from "next/navigation";
import { createInterventionDraft, activateInterventionPlan, editInterventionDraft } from "@/lib/mastery/intervention-plan-service";
export async function saveDraft(form: FormData) {
  const id = form.get("masteryId"), kind = form.get("kind"), activity = form.get("activity");
  if (typeof id !== "string" || typeof kind !== "string" || typeof activity !== "string") redirect("/teacher/interventions?result=invalid");
  const plan = await createInterventionDraft(id, kind, activity);
  redirect("/teacher/interventions?result=" + (plan ? "draft" : "invalid"));
}
export async function approveDraft(form: FormData) {
  const id = form.get("planId");
  if (typeof id !== "string") redirect("/teacher/interventions?result=invalid");
  const ok = await activateInterventionPlan(id);
  redirect("/teacher/interventions?result=" + (ok ? "approved" : "invalid"));
}

export async function updateDraft(form: FormData) {
  const id = form.get("planId"), activity = form.get("activity");
  if (typeof id !== "string" || typeof activity !== "string") redirect("/teacher/interventions?result=invalid");
  const ok = await editInterventionDraft(id, activity);
  redirect("/teacher/interventions?result=" + (ok ? "edited" : "invalid"));
}
