# Architecture

Vision Core Engine turns incoming camera/feed events into a structured decision
(summary + whether to notify) using an LLM, with a Redis queue between ingestion
and inference.

## Component map

```
src/
├── main.ts                     bootstraps Nest, listens on PORT (3000)
├── app.module.ts               root module: Observe + FeedIngestion
├── app.controller.ts           GET / (starter sample)
│
├── config/                     ⚠ scaffold, not wired (needs @nestjs/config)
│   ├── config.module.ts        global ConfigModule with env validation
│   ├── configurations.ts       kafka / llm / whatsapp / redis namespaces
│   └── env.validation.ts       Zod schema, fails fast at boot
│
├── modules/
│   ├── feed-processor/         ✅ live
│   │   ├── feed-processor.module.ts   BullModule.forRoot + queue 'feed'
│   │   ├── feed.service.ts            producer: enqueue(feed)
│   │   ├── feed.processor.ts          worker: process(job) → LlmService
│   │   ├── dto/incoming-feed.dto.ts   incoming payload (not validated yet)
│   │   └── interfaces/feed-event.interface.ts
│   │
│   ├── llm/                    ✅ live
│   │   ├── llm.module.ts
│   │   ├── llm.service.ts             OpenRouter call + Zod validation
│   │   ├── prompts/summarize-feed.prompt.ts   versioned prompt builder
│   │   └── schemas/llm-decision.schema.ts     Zod schema + JSON Schema
│   │
│   ├── notifications/          ⚠ scaffold, not wired
│   │   ├── notifications.module.ts
│   │   ├── notifications.service.ts   enqueue TODO
│   │   ├── notifications.processor.ts BullMQ worker for 'notifications'
│   │   └── providers/                 WhatsApp + Email behind one interface
│   │
│   └── health/                 ⚠ scaffold, not wired
│       └── health.controller.ts       GET /health/live, /health/ready
│
└── infrastructure/             empty placeholders (database, queue, telemetry)
```

Only `FeedProcessorModule` and `ObserveModule` are imported by `AppModule`.
Everything marked ⚠ compiles but never runs.

## Request flow

```
 producer                  Redis                     app (same process)
 ────────                  ─────                     ──────────────────
 FeedService.enqueue()  ─┐
 enqueue-feeds.ts       ─┼─►  queue 'feed'   ──►  FeedProcessor.process(job)
 external BullMQ client ─┘    (bull:feed:*)        │
                                                   ├─ latest feed per sourceCameraId
                                                   │  + older feed messages
                                                   ├─ LlmService.summarizeFeed({ latestFeedPerCamera, olderFeedMessages })
                                                   │     └─ OpenRouter chat completion
                                                   │        (system prompt + structured JSON)
                                                   ├─ log decision
                                                   └─ TODO: persist + notify
```

The producer and worker are decoupled by Redis: the HTTP/ingestion side never
waits for the LLM, and a slow or failing model call cannot block ingestion.

## Queue contract

| Item | Value |
|---|---|
| Queue name | `feed` |
| Job name | `summarize` (a label only — dispatch is per queue) |
| Redis prefix | `bull:feed:` |
| Payload | `FeedEvent[]` JSON — one job carries a batch of messages |

```json
[
  {
    "id": "feed-2",
    "sourceCameraId": "camera-3",
    "sourceLocation": "loading dock",
    "sourceCompanyId": "acme",
    "frameStartTimestamp": "2026-11-29T06:05:00.000Z",
    "frameEndTimestamp": "2026-11-29T06:10:00.000Z",
    "framesDuration": "5m",
    "frameDescription": "A person carries a box towards the side door.",
    "metadata": { "zone": "dock", "confidence": 0.91 },
    "receivedAt": "2026-11-29T06:35:48.209Z"
  }
]
```

`metadata` is free-form JSON for producer attributes that have no fixed shape yet.

The processor keeps the newest message per `sourceCameraId` (by
`frameEndTimestamp`) and the last 5 remaining messages as context, then makes one
model call for the whole batch.

Redis keys per queue: `bull:feed:<id>` (job hash), `:wait`, `:active`,
`:completed`, `:failed`, `:delayed` (state lists/sets), `:id` (counter),
`:events` (lifecycle stream), `:meta`.

Job lifecycle: `waiting → active → completed | failed`, plus `delayed`,
`prioritized`, `paused`, `waiting-children`.

Producers must use a BullMQ `Queue` client. BullMQ is not a plain Redis list, so
`LPUSH` will not be seen by the worker.

## LLM contract

- Model: `nvidia/nemotron-3.5-super-vl:free` (vision-language, 1M context, $0)
- SDK: `@openrouter/sdk` (official, ESM-only), API key from `OPENROUTER_API_KEY`
- Output: `response_format: json_schema`, `strict: true`, schema derived from Zod
  with `z.toJSONSchema()` so validation and the model constraint cannot drift
- Prompt: `SUMMARIZE_FEED_SYSTEM_PROMPT` (static role/instructions) plus
  `buildSummarizeFeedPrompt({ latestFeedPerCamera, olderFeedMessages })` in `prompts/`, tagged with
  `SUMMARIZE_FEED_PROMPT_VERSION` so changes are traceable
- Decision shape: `{ summary: string, shouldNotify: boolean }`
- The reply is parsed and re-validated with Zod before it leaves `LlmService`
- Token usage (`promptTokens`, `completionTokens`, `totalTokens`, `cost`) is logged
  per call

## Configuration

Read directly from `process.env`; `bun run` loads `.env` automatically.
The `src/config` module is the intended home for this once `@nestjs/config` is
installed and wired into `AppModule`.

| Variable | Used by | Default |
|---|---|---|
| `PORT` | `main.ts` | `3000` |
| `OPENROUTER_API_KEY` | `LlmService` (required, fails fast) | — |
| `REDIS_HOST` | `BullModule.forRoot` | `localhost` |
| `REDIS_PORT` | `BullModule.forRoot` | `6379` |
| `OBSERVE_APP_KEY` / `OBSERVE_APP_SECRET` | `ObserveModule` | placeholders (no telemetry) |
| `KAFKA_*` | scaffolded `config/` only | — |

## Patterns

- **Module per domain** — each feature owns its module, service and processor;
  cross-domain access goes through exported providers (`LlmModule` exports
  `LlmService`, `FeedProcessorModule` exports `FeedService`).
- **Producer / worker split** — ingestion only writes to Redis; the LLM call runs
  in a worker, so it can be scaled or restarted independently.
- **Structured output** — the model is constrained by JSON Schema and the result is
  validated again in-process; never trust model output.
- **Fail fast** — `LlmService` throws at construction if the API key is missing, so
  a misconfigured deployment never starts.
- **Versioned prompts** — prompt text lives in `prompts/` next to a version tag.
- **Provider strategy** (scaffold) — notifications expose one
  `NotificationChannel` interface with WhatsApp and Email implementations.
- **Observability** — NestJS Observe instruments HTTP, queues and the worker;
  lifecycle logs use Nest's `Logger` (input content at debug, results at log).

## Tests

- `bun run test` — Vitest unit tests beside the code (`*.spec.ts`), SDK and queue
  mocked; covers the LLM call shape, output validation, job dispatch and enqueue.
- `bun run test:e2e` — boots `AppModule` with Supertest; needs Redis running and
  `.env` present (`test/setup-env.ts` loads it).
- `bun run lint` — passes.
- `bun run typecheck` — fails only on the unwired `src/config` module, which imports
  the not-yet-installed `@nestjs/config`.

## Known gaps

1. Nothing calls `FeedService.enqueue()` — `enqueue-feeds.ts` at the repo root is a
   temporary producer; delete it once a real source exists.
2. Incoming feed payloads are not validated (Kafka `feed.events` contract removed).
3. No persistence: decisions are only logged.
4. Notifications module is scaffolded but not imported; the decision is never
   dispatched.
5. No job retries (`attempts: 0`) and no `removeOnComplete`, so failed feeds are
   dropped and Redis grows without bound.
6. `HealthModule`, `ConfigModule` and `infrastructure/` are placeholders.
