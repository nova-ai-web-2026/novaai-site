# Nova Fusion 1 (research preview)

A multi-model inference ensemble, NOT a newly trained language model. No performance superiority claimed.

- Fast: GLM-5.4.
- Deep: GLM-5.4 + GPT-6.2 Sol independently; GPT-6.2 Astra synthesizes.
- Max: adds Claude Fable 5.2 as a third independent candidate; Astra synthesizes.
- Baselines: GLM, Sol and Astra separately.
- All candidate calls run concurrently. An incomplete candidate is not accepted. Degraded cases are visibly labelled, and the system fails if no complete answer exists.
- Fixed maximum of four model calls, 6,000 input characters and 4,096 output tokens per call; each call has a 27-second client timeout. Timeouts do not guarantee providers cease billing.

## Run
Node.js 22+; no npm dependencies. `npm test` runs nine offline mocked orchestration tests, not model benchmarks.
Deploy this directory as a standalone Vercel Other project. The browser UI offers a free synthetic self-test and health status.
Live calls are off by default. Before enabling, configure a project-level AI Gateway spend limit and restrict access. Set server-only NOVA_ACCESS_TOKEN (strong random secret, >=24 chars) and NOVA_LIVE_ENABLED=true in Vercel, use Vercel OIDC or configure AI_GATEWAY_API_KEY privately. Never commit any secret. Do not expose a funded public endpoint; application token is an MVP access control, not a production account system. No user prompts are intentionally logged or saved in this app; external providers receive requests. Model inference is not verified in this preview.

## Benchmark
`npm run benchmark` is disabled unless NOVA_RUN_PAID_BENCHMARK=yes. This uses real billed calls. The included six-question exact-match arithmetic smoke suite compares the same questions across baselines/modes; not a meaningful frontier-model benchmark. Add held-out code tests, mathematics proofs, and blind human grading with cost/latency controls before making any comparative claim.
