# Gold English Academy V2

V2 is developed on the `v2/rebuild-foundation` branch and lives entirely under `/V2`. The legacy root application is not modified.

## Implemented foundation
- Mobile-first responsive dashboard and 8 × 12 lesson navigation (96 lesson slots).
- Interactive entry points for all ten learning zones.
- Level 1, Level 2, and Level 3: 36 distinct lesson vocabulary sets, reading passages, and grammar checks (12 per level).
- Lesson activity flow: warm-up, vocabulary, reading, listening, grammar, speaking/writing, reflection.
- XP, daily mission, streak, badges, and lesson completion.
- Lesson notes persisted locally and included in JSON backup/restore.
- V2-only localStorage namespace, PWA manifest, and service worker cache namespace.
- Speaking uses browser speech-recognition feature detection when available; transcript only, no fabricated pronunciation score.
- AI Teacher clearly identifies that a live AI connection is not configured yet.

## Known limitations
- Levels 4–8 currently have lesson titles and navigation slots; their lesson-specific vocabulary, reading passages, and grammar checks still need authoring. Level 2 now has its own 12 lesson-specific sets of each.
- Learning-zone prototypes are interactive but still need complete curriculum depth and assessment.
- Cloud sync, authentication, conflict-safe cross-device merge, and live AI Teacher are not implemented.
- Browser automation and hands-on iPhone/desktop acceptance testing have not been completed.
- Deployment to a public preview URL has not been completed.

## Automated checks
Run from this directory:
```sh
npm test
```
The Node smoke tests verify the 8 × 12 curriculum structure, ten learning-zone entry points, Level 1 and Level 2 content counts, JavaScript syntax, V2 storage/cache isolation, PWA manifest, speech-score honesty, and backup merge behavior.

## Manual acceptance checklist
1. Open `/V2/` on mobile and desktop widths.
2. Select all 8 levels and open lessons.
3. Complete a Level 1 lesson only after answering its grammar question correctly; reload and verify progress.
4. Save lesson notes, reload, and verify they remain.
5. Complete the daily mission once; confirm it cannot award XP again that day.
6. Export JSON, import into a clean V2 test profile, and verify lesson progress and notes.
7. Test Speaking Lab in a browser with and without speech-recognition support.
8. Verify service worker scope/cache does not control or delete the legacy root app cache.
