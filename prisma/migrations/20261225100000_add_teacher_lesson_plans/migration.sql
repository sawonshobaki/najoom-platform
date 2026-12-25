CREATE TABLE "teacher_lesson_plans" (
  "teacherId" TEXT NOT NULL,
  "lessonId" TEXT NOT NULL,
  "fields" JSONB NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "teacher_lesson_plans_pkey" PRIMARY KEY ("teacherId", "lessonId")
);
CREATE INDEX "teacher_lesson_plans_lessonId_idx" ON "teacher_lesson_plans"("lessonId");
ALTER TABLE "teacher_lesson_plans" ADD CONSTRAINT "teacher_lesson_plans_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "teachers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "teacher_lesson_plans" ADD CONSTRAINT "teacher_lesson_plans_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "lessons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
