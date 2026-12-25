// Runs only on an isolated GitHub Actions database. No production routes or auth bypasses.
import { createHash, randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client.ts";

const expectedUrl = "postgresql://ci:ci@127.0.0.1:5432/najoom_ci";
if (process.env.GITHUB_ACTIONS !== "true" || process.env.DATABASE_URL !== expectedUrl) {
  throw new Error("Dashboard browser checks require the isolated CI database.");
}

const requireBrowser = createRequire(process.env.PLAYWRIGHT_PACKAGE);
const { chromium } = requireBrowser("playwright");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: expectedUrl }) });
const base = "http://127.0.0.1:3000";
const widths = [320, 390, 1280];
const folder = "artifacts/dashboard";

async function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function seedSession(role, username) {
  const user = await prisma.user.create({
    data: { username, role, passwordHash: "disabled-ci-fixture" },
  });
  const token = randomBytes(32).toString("base64url");
  await prisma.session.create({ data: {
    userId: user.id, tokenHash: createHash("sha256").update(token).digest("hex"),
    expiresAt: new Date(Date.now() + 3600000),
  } });
  return { user, token };
}

async function checkDashboard(browser, token, state, labels, route = "/admin", absent = []) {
  for (const width of widths) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, locale: "ar-JO" });
    try {
      await context.addCookies([{ name: "najoom_session", value: token, url: base, httpOnly: true }]);
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      const response = await page.goto(base + route, { waitUntil: "networkidle" });
      await assert(response?.status() === 200 && new URL(page.url()).pathname === route, "Dashboard failed to load: " + route);
      const main = page.locator("main");
      await main.waitFor();
      await assert(await main.getAttribute("dir") === "rtl", "Missing RTL direction");
      const bodyText = await main.innerText();
      for (const label of labels) await assert(bodyText.includes(label), "Missing: " + label);
      for (const label of absent) await assert(!bodyText.includes(label), "Unexpected: " + label);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      await assert(!overflow, "Horizontal overflow: " + state + " at " + width);
      await assert(errors.length === 0, errors.join("; "));
      await page.screenshot({ path: folder + "/" + state + "-" + width + ".png", fullPage: true });
      console.log("PASS " + state + " " + width + "px");
    } finally {
      await context.close();
    }
  }
}

let browser;
try {
  await mkdir(folder, { recursive: true });
  const admin = await seedSession("ADMIN", "ci_admin");
  const student = await seedSession("STUDENT", "ci_student");
  browser = await chromium.launch({ headless: true });
  const guest = await browser.newContext();
  try {
    const page = await guest.newPage();
    await page.goto(base + "/admin");
    await page.waitForURL("**/login");
    await guest.addCookies([{ name: "najoom_session", value: student.token, url: base }]);
    await page.goto(base + "/admin");
    await page.waitForURL(url => url.pathname !== "/admin" && url.pathname !== "/dashboard");
    await assert(new URL(page.url()).pathname !== "/admin", "Student must not access admin dashboard");
    console.log("PASS guest and student authorization");
  } finally { await guest.close(); }
  await checkDashboard(browser, admin.token, "empty", ["لا توجد شعب نشطة حاليًا.", "لا توجد اختبارات حاليًا.", "لا توجد واجبات منشورة حاليًا."]);

  const grade = await prisma.grade.create({ data: { name: "الصف السادس", sortOrder: 6 } });
  const section = await prisma.section.create({ data: { name: "أ", gradeId: grade.id } });
  const semester = await prisma.semester.create({ data: { gradeId: grade.id, name: "الفصل الأول", academicYear: "2026-2027", sortOrder: 1 } });
  const unit = await prisma.unit.create({ data: { semesterId: semester.id, title: "وحدة الخلية", sortOrder: 1 } });
  const lesson = await prisma.lesson.create({ data: { unitId: unit.id, title: "تركيب الخلية", sortOrder: 1 } });
  const profile = await prisma.student.create({ data: { userId: student.user.id, studentCode: "ci_s1", fullName: "طالبة تجريبية", currentSectionId: section.id } });
  const another = await seedSession("STUDENT", "ci_student_two");
  await prisma.student.create({ data: { userId: another.user.id, studentCode: "ci_s2", fullName: "طالبة تجريبية ثانية", currentSectionId: section.id } });
  const assessment = await prisma.assessment.create({ data: { title: "اختبار تركيب الخلية", type: "QUIZ", status: "PUBLISHED", gradeId: grade.id, lessonId: lesson.id, durationSeconds: 0, createdById: admin.user.id } });
  await prisma.assessmentAttempt.create({ data: { assessmentId: assessment.id, studentId: profile.id, status: "GRADED", score: 4, maxScore: 5, submittedAt: new Date() } });
  const concept = await prisma.concept.create({ data: { lessonId: lesson.id, title: "مفهوم تجريبي" } });
  await checkDashboard(browser, student.token, "mastery-student-empty", ["لا توجد نتائج كافية بعد"], "/student/mastery");
  await checkDashboard(browser, admin.token, "mastery-admin-empty", ["لا توجد بيانات إتقان بعد"], "/admin/mastery");
  const historical = await prisma.assessmentAttempt.findUniqueOrThrow({ where: { assessmentId_studentId: { assessmentId: assessment.id, studentId: profile.id } } });
  for (let i = 0; i < 5; i++) {
    const question = await prisma.question.create({ data: { text: "سؤال تجريبي " + i, type: "TRUE_FALSE", difficulty: "EASY", lessonId: lesson.id, conceptId: concept.id, createdById: admin.user.id, status: "APPROVED" } });
    const item = await prisma.assessmentQuestion.create({ data: { assessmentId: assessment.id, questionId: question.id, sortOrder: i + 1 } });
    await prisma.assessmentAnswer.create({ data: { attemptId: historical.id, assessmentQuestionId: item.id, answerPayload: { optionId: "fixture" }, isCorrect: i < 4, awardedPoints: i < 4 ? 1 : 0 } });
  }
  execFileSync("npm", ["run", "mastery:rebuild"], { stdio: "inherit" });
  await assert(await prisma.studentConceptMastery.count() === 0, "Dry run must not write mastery");
  for (let i = 0; i < 2; i++) {
    execFileSync("npm", ["run", "mastery:rebuild", "--", "--apply"], { stdio: "inherit" });
    const result = await prisma.studentConceptMastery.findUniqueOrThrow({ where: { studentId_conceptId: { studentId: profile.id, conceptId: concept.id } } });
    await assert(result.attemptsCount === 5 && result.correctCount === 4 && result.masteryScore === 0.8, "Historical rebuild must be accurate and repeatable");
  }
  const unchanged = await prisma.assessmentAttempt.findUniqueOrThrow({ where: { id: historical.id } });
  await assert(unchanged.score === 4 && unchanged.maxScore === 5, "Historical marks must remain unchanged");
  await checkDashboard(browser, student.token, "mastery-student", ["مفهوم تجريبي", "80%"], "/student/mastery");
  await checkDashboard(browser, another.token, "mastery-other-student", ["لا توجد نتائج كافية بعد"], "/student/mastery", ["مفهوم تجريبي"]);
  await checkDashboard(browser, admin.token, "mastery-admin", ["مفهوم تجريبي", "80%", "طالبة تجريبية"], "/admin/mastery");
  const restricted = await browser.newContext();
  try {
    await restricted.addCookies([{ name: "najoom_session", value: student.token, url: base }]);
    const page = await restricted.newPage();
    await page.goto(base + "/admin/mastery");
    await page.waitForURL(url => url.pathname !== "/admin/mastery" && url.pathname !== "/dashboard");
    await assert(new URL(page.url()).pathname !== "/admin/mastery", "Student must not access admin mastery");
  } finally { await restricted.close(); }
  const assignment = await prisma.assignment.create({ data: { title: "واجب تركيب الخلية", gradeId: grade.id, lessonId: lesson.id, externalUrl: "https://example.org/ci", weekNumber: 2, status: "PUBLISHED", createdById: admin.user.id } });
  await prisma.assignmentGrade.create({ data: { assignmentId: assignment.id, studentId: profile.id, score: 0, gradedById: admin.user.id } });
  await checkDashboard(browser, admin.token, "populated", ["اختبار تركيب الخلية", "واجب تركيب الخلية", "الصف السادس", "80%", "تم التقييم: 1", "بانتظار التقييم: 1"]);
} finally {
  await browser?.close();
  await prisma.$disconnect();
}
