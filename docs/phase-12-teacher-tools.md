# Phase 12 — Teacher tools

Status: implementation pending. Approved direction, not certification of compliance with Jordanian standards.

## Scope and sequence

1. Teacher follow-up: assigned classes only; concept mastery, evidence counts, recent assessment and assignment results. Distinguish no evidence from low mastery. Reuse existing mastery service; no change to grades.
2. Differentiation: concept-specific remedial, core and enrichment recommendations from existing evidence and curriculum resources. Teacher can override, review and approve before student visibility. No public student classifications. Insufficient evidence prompts assessment rather than remediation.
3. Lesson planning: curriculum-linked outcomes, preparation, inclusive activity, differentiated instruction, formative assessment, feedback and optional reflection. Verify terminology and mappings against official Jordanian sources before claiming alignment.
4. Najoom Square: teacher-only publishing to authorized classes; text, image with optional caption, or single-choice poll. Students may like posts and vote once per poll. No comments, student uploads, private messages, live chat or public ranking. Teacher can close polls; aggregate results; no impact on academic marks. Validate image type and size, storage access and removal; avoid student-identifying imagery without appropriate authorization. No public access.
5. QA and documentation: verify access control server-side, mobile Arabic RTL at 320/390/1280 widths, keyboard accessibility, low bandwidth, pagination, empty/error states, database integrity and concurrent vote/like uniqueness. Run existing tests, lint, TypeScript, production build and browser tests before merge.

## Constraints

- External AI integration deferred; no paid AI services, no student data sent to AI providers.
- Prefer existing dependencies, services, components and database conventions. Add only necessary schema changes with migration and rollback documentation; never run migrations or historical recalculation on production as part of development.
- No change to main until reviewed and verified. Keep feature slices small and independently testable.
- Official references to verify: Jordan Ministry of Education teacher professional standards and professional development resources, Queen Rania Teacher Academy professional diploma, National Center for Curriculum Development science outcomes, and relevant Sunbula materials. No claim of official endorsement or compliance until evidence is mapped.

## First implementation slice

Inspect the current teacher dashboard, class authorization, mastery read service and tests; add the smallest read-only teacher concept mastery view using existing access rules. Include tests for assigned/unassigned classes and no-evidence state before adding intervention workflows.
