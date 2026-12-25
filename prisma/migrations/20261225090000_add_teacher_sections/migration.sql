CREATE TABLE "teacher_sections" (
    "teacherId" TEXT NOT NULL,
    "sectionId" TEXT NOT NULL,
    CONSTRAINT "teacher_sections_pkey" PRIMARY KEY ("teacherId", "sectionId")
);
CREATE INDEX "teacher_sections_sectionId_idx" ON "teacher_sections"("sectionId");
ALTER TABLE "teacher_sections" ADD CONSTRAINT "teacher_sections_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "teachers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "teacher_sections" ADD CONSTRAINT "teacher_sections_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "sections"("id") ON DELETE CASCADE ON UPDATE CASCADE;
