# Najoom — Exploration library (مكتبة الاستكشاف)

Status: approved product direction; implementation unscheduled. This is a permanent project-wide feature, not a Phase 12 deliverable or a curriculum assessment requirement. The working branch is used for documentation only.

## Purpose
Encourage scientific curiosity about everyday life through varied short videos explaining how and why things work: home, nature, technology, human body, transport, infrastructure and other topics. No marks or mandatory tests.

## Approved initial scope
- Independent, expandable library, browsable by topic.
- Teachers can add external video links, including YouTube and Shorts, with a title, short description, category and optional curiosity question; preview, publish, edit and remove their entries.
- Teachers publish to authorized classes; administrators curate the general library. No student publishing in the initial version.
- Store links and metadata, not video files. Use official permitted embeds where supported; do not download or reupload third-party videos. No paid AI or video hosting required.

## Proposed implementation safeguards and acceptance criteria
- Server-side authorization; validate allowed HTTPS provider URLs and canonical video identifiers. Reject arbitrary HTML/iframes and unsafe URLs.
- Review scientific accuracy, age suitability, rights and embedding permissions before publication. Address third-party privacy, advertising and recommendations before enabling embeds for minors; provide a safe unavailable state for blocked or removed videos. Do not assume embeds are ad-free.
- Arabic RTL, responsive and accessible interface; lazy-load players only on interaction, avoid autoplay and unnecessary tracking. Optional question is for curiosity, not grading.
- Test class isolation, teacher/admin permissions, URL validation, edit/removal, broken links and mobile performance before release.

## Sequencing
Keep current Phase 12 teacher-tools scope unchanged. Schedule this feature separately in the overall product roadmap after prioritization; no implementation or release date is implied by this document.
