# IndexNow — indexnow.waweup.com

Generate an IndexNow key, verify your key file and submit URLs to search
engines through the official IndexNow protocol. Part of the WaweUp tool family.

- Key generation in the browser (crypto.getRandomValues)
- Key-file verification against `https://host/{key}.txt`
- Single and batch submission (max 100 URLs, same host) to api.indexnow.org
- Full API response shown; results say **"Submission accepted"** — never
  "your URL is indexed", because that is not what the protocol promises
- Rate-limited, SSRF-protected server relay

## Environment

Optional shared Upstash Redis for rate limiting
(`KV_REST_API_URL` / `KV_REST_API_TOKEN`). Works without it.

## Development

```bash
pnpm install
pnpm dev
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

## Deployment

Deployed on Vercel as `waweup-indexnow` → https://indexnow.waweup.com
