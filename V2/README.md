# Gold English Academy V2

V2 is developed on the `v2/rebuild-foundation` branch and lives entirely under `/V2`. The legacy root application is not modified.

## Foundation scope
- Mobile-first responsive learning dashboard.
- 8 levels × 12 lesson slots (96 total).
- Lesson flow with reading, listening, vocabulary, grammar, speaking/writing reflection.
- XP, streak, daily mission, badges, and lesson completion.
- V2-only localStorage namespace and JSON export/import.
- Separate PWA manifest and service worker cache namespace.
- No fabricated pronunciation score; speech recognition is not claimed as implemented.

## Current limitations
- Curriculum content is a starter scaffold, not yet a fully authored 90-minute course for all 96 lessons.
- Cloud sync, authentication, robust cross-device conflict handling, AI Teacher, and complete Story Mode are not implemented.
- Automated and real-device acceptance tests are still required.

## Test checklist
1. Open `/V2/` on mobile and desktop widths.
2. Select all 8 levels and open lessons.
3. Complete a lesson only after the grammar question is correct; reload and verify progress.
4. Complete daily mission and verify XP/streak behavior.
5. Export JSON, clear only V2 local storage in a test profile, import JSON, verify merged progress.
6. Verify service worker scope/cache does not control or delete the legacy root app cache.
