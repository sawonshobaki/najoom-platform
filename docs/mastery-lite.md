# Mastery Lite — Phase 11

## Evidence and interpretation

The indicator is the fraction of correct, explicitly answered, graded questions linked to a concept. Unanswered questions still receive zero exam marks but are not evidence of a misconception. Questions without a concept or without a graded correctness value do not contribute. Each graded answer has equal weight regardless of exam points. No evidence means no mastery row, not zero mastery. Five answers is a simple evidence-volume threshold, not a statistically calibrated confidence level.

Grading refreshes the student's derived mastery rows in the same transaction. Per-student locking serializes refreshes. Results use the current concept relation of the question; historical questions already used in assessments are protected against editing by the question bank. A deleted concept cannot be recovered from these indicators. This version does not infer misconceptions or prescribe remediation.

Students see their own active profile only. The admin view is global, not a teacher-specific permission scope. Both pages show up to 100 measured results ordered by lowest score; the limit is explicitly shown when reached.

## Existing data

Before first deployment of this feature, confirm the database target, ensure migrations are applied and take a verified backup. Run the following in the project environment with the intended DATABASE_URL:

```sh
npm run mastery:rebuild
```

This default dry run only counts eligible profiles. After reviewing the target and count, explicitly apply:

```sh
npm run mastery:rebuild -- --apply
```

The command processes profiles in batches of 100 and each profile in its own transaction. It only replaces derived concept mastery rows, leaving assessments, answers and original marks untouched. Repeating the command is safe; if interrupted, rerun it. Do not point the command at an unintended database. No new schema or runtime dependencies are required.

## Verification

GitHub Actions checks TypeScript, unit tests, lint, production build, and authenticated browser pages against disposable PostgreSQL. Historical rebuild checks cover a non-writing dry run, repeated rebuild, exact counts and unchanged marks. Browser screenshots cover Arabic RTL at 320, 390 and 1280 pixels. No production data is used in CI.
