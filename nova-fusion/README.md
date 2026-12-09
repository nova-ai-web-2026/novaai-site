# NOVA Fusion 1.0 — chat application
Responsive PWA with local searchable chats, theme, four actual orchestration modes, baseline comparisons, retry, copy, text attachment, export, and stage events. Inspired by documented ChatGPT interaction patterns; not OpenAI's code or branding. No new trained weights or claimed benchmark superiority.

## Local preview
Node 22+: `npm test`, `npm start`, open http://localhost:3000. Demo is explicit and never claims to call models. Local storage is unencrypted, not synced; clear it on shared devices.

## Deploy
Use Vercel Other preset and root directory nova-fusion. API uses server-side OIDC or AI_GATEWAY_API_KEY. No provider keys in the client. Set a strong random NOVA_OWNER_PASSWORD (>=24 chars) as a secret; this is a single-owner prototype, not a production multi-user login. Set a project-level budget and appropriate rate limits, then set NOVA_GATEWAY_BUDGET_APPROVED=true and NOVA_LIVE_ENABLED=true. No live calls by default. Never commit credentials. The client logs in once with a signed HttpOnly cookie. Enforce HTTPS on deployments. Provider requests may incur charges. Stop only cancels browser wait; provider work can continue. Real generation is not token-streamed; progress events reflect completed/started model calls. Context is capped at 24 messages/36k characters, and per-model output at 8192 tokens. No web search, image generation, microphone, cloud sync, or native APK. No automatic paid call or public funded endpoint.

## Validation
`npm test` uses mocked model calls to validate routing, conversation history, events, invalid inputs, and degraded responses. `npm run benchmark` requires explicit paid opt-in; tiny arithmetic smoke suite is not evidence of frontier superiority. Vercel publishing and live inference require owner permissions and budget.