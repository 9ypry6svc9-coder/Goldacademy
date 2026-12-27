# Gold English Academy V2

V2 is developed on the `v2/rebuild-foundation` branch and lives entirely under `/V2`. The legacy root application is not modified.

## Implemented foundation
- Mobile-first responsive dashboard and 8 × 12 lesson navigation (96 lesson slots).
- Interactive entry points for eleven learning zones, including the adaptive Learning Path.
- Levels 1–8: all 96 lessons have authored content, each with five vocabulary items, a distinct reading passage, and a grammar check (480 vocabulary items total).
- Lesson activity flow: warm-up, vocabulary, reading, listening, grammar, speaking/writing, reflection.
- Lesson-specific Listening Lab reads the current lesson passage aloud with playback, pause/resume, stop, adjustable speed (0.75×–1.1×), and a hide/show transcript.
- Level Assessment provides eight level-specific final exams with listening, reading, grammar, vocabulary, speaking, and writing sections; 100-point scoring; self-assessment rubrics for speaking/writing; printable candidate paper and teacher listening script; local result history and pass-gated level progression.
- Adaptive six-skill learner profile combining the latest diagnostic and final-assessment scores;
- Vocabulary Intelligence: 480-card deck assembled from all eight levels; active recall with optional typed answer, learner self-rating (Again/Hard/Good/Easy), adaptive review intervals, due/new/learning/stable counts, per-level coverage, and backup/restore of scheduling state. The “stable” label is a scheduling threshold, not a verified mastery claim.
- Student Intelligence dashboard: foreground-visible study session estimates, weekly and six-month time summaries, skill profile, repeated grammar mistakes, vocabulary meaning-view history, inactivity prompts, and printable/PDF learning report. Historical time before this feature is not backfilled or guessed. a 12-question diagnostic measures listening, reading, grammar, and vocabulary, while speaking/writing are explicitly self-rated. The planner recommends two priority skills and links directly to practice modules.
- XP, daily mission, streak, badges, and lesson completion.
- Lesson notes, diagnostic history, assessment history, study sessions, grammar mistakes, and vocabulary view events persisted locally and included in JSON backup/restore.
- V2-only localStorage namespace, PWA manifest, and service worker cache namespace.
- Speaking uses browser speech-recognition feature detection when available; transcript only, no fabricated pronunciation score.
- AI Teacher Smart Tutor: on-device practice mode plus an optional secure Cloudflare Worker proxy to the OpenAI Responses API; live chat, level-aware teaching instructions, Vietnamese grammar explanations, optional browser speech input, text-to-speech, and priority-skill context from the learner profile. API keys stay server-side.

## Known limitations
- Learning-zone prototypes are interactive; several zones still need deeper activity design, adaptive question banks, and deeper activity design.
- Production-grade authentication/global abuse prevention, adaptive long-context tutoring, reliable automated writing assessment, microphone-audio assessment, cloud sync, and conflict-safe cross-device merge are not implemented. Configure and deploy `V2/worker` separately before enabling live AI.
- Browser automation and hands-on iPhone/desktop acceptance testing have not been completed.
- Deployment to a public preview URL has not been completed.

## Automated checks
Run from this directory:
```sh
npm test
```
Node smoke tests verify the 8 × 12 curriculum structure, eleven learning-zone entry points, Levels 1–8 content counts and distinct reading/grammar prompts, JavaScript syntax, V2 storage/cache isolation, PWA manifest, speech-score honesty, grammar answer validity, XP/daily mission guards, and backup validation/merge behavior. Playwright browser tests exercise mobile lesson completion and XP validation, reload persistence, lesson notes, JSON backup download, desktop navigation, and interactive learning-zone feedback. GitHub Actions installs Chromium and runs both suites.

## Manual acceptance checklist
1. Open `/V2/` on mobile and desktop widths.
2. Select all 8 levels and open lessons.
3. Complete a Level 1 lesson only after answering its grammar question correctly; reload and verify progress.
4. Save lesson notes, reload, and verify they remain.
5. Complete the daily mission once; confirm it cannot award XP again that day.
6. Export JSON, import into a clean V2 test profile, and verify lesson progress and notes.
7. Test Speaking Lab in a browser with and without speech-recognition support.
8. Verify service worker scope/cache does not control or delete the legacy root app cache.


## Live AI Teacher setup
See [Worker deployment guide](./worker/README.md). The Cloudflare Worker stores `OPENAI_API_KEY` as a secret and serves as the only browser-facing proxy to the OpenAI Responses API. Replace the placeholder origin in `worker/wrangler.toml`, deploy the Worker, then enter its URL in AI Teacher settings. Do not put API keys in browser code.

## Adaptive Learning Path
Open **Khu luyện tập → Learning Path** to complete the 12-question diagnostic. The profile combines the latest diagnostic with the latest available final-assessment result per skill, displays six skill scores, and recommends two weakest areas with direct links to the corresponding practice zones. Speaking and Writing diagnostic values are learner self-ratings and are not represented as automatic AI scores.
