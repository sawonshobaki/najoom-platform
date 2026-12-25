"use client";
export function PrintButton() {
  return <button type="button" onClick={() => window.print()} className="min-h-11 rounded-xl border border-slate-300 px-4 py-2 print:hidden">طباعة التحضير المحفوظ</button>;
}
