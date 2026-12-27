# Gold English Academy V2

V2 is developed on the `v2/rebuild-foundation` branch and lives entirely under `/V2`. The legacy root application is not modified.

## Implemented foundation
- Mobile-first responsive dashboard and 8 × 12 lesson navigation (96 lesson slots).
- Interactive entry points for all ten learning zones.
- Levels 1–8: all 96 lessons have authored content, each with five vocabulary items, a distinct reading passage, and a grammar check (480 vocabulary items total).
- Lesson activity flow: warm-up, vocabulary, reading, listening, grammar, speaking/writing, reflection.
- XP, daily mission, streak, badges, and lesson completion.
- Lesson notes persisted locally and included in JSON backup/restore.
- V2-only localStorage namespace, PWA manifest, and service worker cache namespace.
- Speaking uses browser speech-recognition feature detection when available; transcript only, no fabricated pronunciation score.
- AI Teacher includes an interactive chat UI and a Cloudflare Worker backend template; live service requires deployment and secret configuration.

## Known limitations
- Learning-zone prototypes are interactive; several zones still need deeper activity design, adaptive assessment, and broader question banks.
- Cloud sync, authentication, and conflict-safe cross-device merge are not implemented. The AI Worker must be deployed separately and configured with secrets before live chat is available.
- Browser automation and hands-on iPhone/desktop acceptance testing have not been completed.
- GitHub Pages hosts the static app; the AI Worker is a separate Cloudflare deployment.

## AI Teacher setup\n\n1. Deploy `worker/` as a Cloudflare Worker using `wrangler deploy` from that directory (install Wrangler first).\n2. Add `OPENAI_API_KEY` as a Worker secret: `npx wrangler secret put OPENAI_API_KEY`. Never place this key in `index.html` or commit it.\n3. Set Worker variable `ALLOWED_ORIGIN` to `https://9ypry6svc9-coder.github.io` (the origin only; no `/Goldacademy/V2/` path). Optionally set `OPENAI_MODEL` to a model enabled for the project; default is `gpt-4.1-mini`.\n4. Copy the deployed `https://...workers.dev` URL into the AI Teacher screen and tap **Lưu kết nối**. The app calls `/api/chat`.\n5. Keep API billing and usage limits enabled in the OpenAI project. The Worker validates input and never exposes the API key to the browser.\n\nThe Worker code is in `worker/worker.js`; `worker/wrangler.toml` is the Wrangler project config. The browser chat history is session-scoped and stored on the device only.\n\n## Automated checks
Run from this directory:
```sh
npm test
```
Node smoke tests verify the 8 × 12 curriculum structure, ten learning-zone entry points, Levels 1–8 content counts and distinct reading/grammar prompts, JavaScript syntax, V2 storage/cache isolation, PWA manifest, speech-score honesty, grammar answer validity, XP/daily mission guards, and backup validation/merge behavior. Playwright browser tests exercise mobile lesson completion and XP validation, reload persistence, lesson notes, JSON backup download, desktop navigation, and interactive learning-zone feedback. GitHub Actions installs Chromium and runs both suites.

## Manual acceptance checklist
1. Open `/V2/` on mobile and desktop widths.
2. Select all 8 levels and open lessons.
3. Complete a Level 1 lesson only after answering its grammar question correctly; reload and verify progress.
4. Save lesson notes, reload, and verify they remain.
5. Complete the daily mission once; confirm it cannot award XP again that day.
6. Export JSON, import into a clean V2 test profile, and verify lesson progress and notes.
7. Test Speaking Lab in a browser with and without speech-recognition support.
8. Verify service worker scope/cache does not control or delete the legacy root app cache.
