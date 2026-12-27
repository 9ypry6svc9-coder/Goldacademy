# Gold English Academy — AI Teacher Worker

This Cloudflare Worker proxies learner chat to the OpenAI Responses API. The OpenAI API key is stored only as a Worker secret; it must never be placed in the website's HTML, JavaScript, localStorage, or Git repository.

## 1. Configure the deployment origin

Edit `wrangler.toml` and replace `https://YOUR-USERNAME.github.io` with the exact origin serving the academy (scheme + host, no path). For a custom domain, use that domain instead.

## 2. Deploy

Install Wrangler and authenticate with Cloudflare, then run from this directory:

```sh
npx wrangler login
npx wrangler secret put OPENAI_API_KEY
npx wrangler deploy
```

Paste the OpenAI API key only into the Wrangler secret prompt. Never commit it.

The deployment prints a Worker URL such as `https://gold-english-academy-ai.<account>.workers.dev`.

## 3. Connect the website

Open GOLD ENGLISH ACADEMY V2 → Khu luyện tập → AI Teacher → “Kết nối AI trực tuyến”. Enter:

```
https://gold-english-academy-ai.<account>.workers.dev
```

Save the endpoint and start chatting. The site sends only the recent chat text and level/topic context. The endpoint returns tutor text. Speech recognition remains browser-side and is not sent as audio.

## Security and operating notes

- Set `ALLOWED_ORIGIN` to the exact website origin. The Worker rejects other browser origins.
- `OPENAI_API_KEY` is a Cloudflare secret, not a plain variable.
- Requests use the OpenAI Responses API with `store: false`; chat history is held in the browser and only the latest 12 turns are sent.
- The Worker validates level and payload size, limits output length, and includes a best-effort per-isolate limit of 20 requests per IP per minute.
- The in-memory rate limiter is not a production-grade global quota. Before opening the service publicly, add Cloudflare Rate Limiting/WAF and user authentication or another abuse-control layer; set provider spending limits and monitor usage.
- This first live version handles text chat only. It does not listen to microphone audio, grade pronunciation, or automatically grade formal exam writing.
- Never expose the Worker URL as a secret; the API key is the secret. Restrict origin and apply abuse controls because anyone who can access the endpoint may otherwise consume API quota.

## Local syntax check

```sh
node --check index.js
```
