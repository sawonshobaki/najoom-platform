import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma } from "../src/generated/prisma/client";
import { refreshStudentMastery } from "../src/lib/mastery/mastery-persistence";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required.");
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 1 || args[0] !== "--apply")) {
    throw new Error("Usage: npm run mastery:rebuild -- [--apply]");
  }
  const apply = args[0] === "--apply";
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    const where = { OR: [
      { assessmentAttempts: { some: { status: "GRADED" as const } } },
      { conceptMastery: { some: {} } },
    ] };
    const count = await prisma.student.count({ where });
    console.log(`${apply ? "Apply" : "Dry run"}: ${count} student profiles eligible for mastery rebuild.`);
    if (!apply) return;
    let cursor: string | undefined;
    let processed = 0;
    for (;;) {
      const students = await prisma.student.findMany({
        where: { ...where, ...(cursor ? { id: { gt: cursor } } : {}) },
        orderBy: { id: "asc" }, take: 100, select: { id: true },
      });
      if (!students.length) break;
      for (const student of students) {
        await prisma.$transaction(tx => refreshStudentMastery(tx, student.id), {
          isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 30000,
        });
        processed++;
      }
      cursor = students[students.length - 1].id;
    }
    console.log(`Mastery rebuild completed: ${processed} profiles.`);
  } finally {
    await prisma.$disconnect();
  }
}
main().catch(() => {
  console.error("Mastery rebuild failed. Verify database configuration and retry; completed profiles can safely be rebuilt.");
  process.exitCode = 1;
});
