// Temporary producer for the feed queue. Run with: bun run enqueue-feeds.ts
// Delete once a real ingestion source calls FeedService.enqueue().

import { Queue } from 'bullmq';

const QUEUE_NAME = 'feed';
const JOB_NAME = 'summarize';

// 3 cameras x 3 windows = 9 messages. The worker keeps the newest per camera
// (3) and caps the older context at 5, so one message is intentionally dropped.
const FEED_BATCH = [
  {
    id: 'feed-1',
    sourceCameraId: 'camera-1',
    sourceLocation: 'front gate',
    sourceCompanyId: 'acme',
    frameStartTimestamp: '2026-11-29T06:00:00.000Z',
    frameEndTimestamp: '2026-11-29T06:05:00.000Z',
    framesDuration: '5m',
    frameDescription: 'A courier walks up to the front gate.',
    metadata: { zone: 'gate', personCount: 1 },
  },
  {
    id: 'feed-2',
    sourceCameraId: 'camera-1',
    sourceLocation: 'front gate',
    sourceCompanyId: 'acme',
    frameStartTimestamp: '2026-11-29T06:05:00.000Z',
    frameEndTimestamp: '2026-11-29T06:10:00.000Z',
    framesDuration: '5m',
    frameDescription: 'The courier leaves a parcel and walks away.',
    metadata: { zone: 'gate', personCount: 1 },
  },
  {
    id: 'feed-3',
    sourceCameraId: 'camera-1',
    sourceLocation: 'front gate',
    sourceCompanyId: 'acme',
    frameStartTimestamp: '2026-11-29T06:10:00.000Z',
    frameEndTimestamp: '2026-11-29T06:15:00.000Z',
    framesDuration: '5m',
    frameDescription: 'The front gate is empty.',
    metadata: { zone: 'gate', personCount: 0 },
  },
  {
    id: 'feed-4',
    sourceCameraId: 'camera-2',
    sourceLocation: 'loading dock',
    sourceCompanyId: 'acme',
    frameStartTimestamp: '2026-11-29T06:00:00.000Z',
    frameEndTimestamp: '2026-11-29T06:05:00.000Z',
    framesDuration: '5m',
    frameDescription: 'A forklift moves pallets near the loading dock.',
    metadata: { zone: 'dock', vehicleCount: 1 },
  },
  {
    id: 'feed-5',
    sourceCameraId: 'camera-2',
    sourceLocation: 'loading dock',
    sourceCompanyId: 'acme',
    frameStartTimestamp: '2026-11-29T06:05:00.000Z',
    frameEndTimestamp: '2026-11-29T06:10:00.000Z',
    framesDuration: '5m',
    frameDescription: 'Two workers unload boxes from a van.',
    metadata: { zone: 'dock', personCount: 2 },
  },
  {
    id: 'feed-6',
    sourceCameraId: 'camera-2',
    sourceLocation: 'loading dock',
    sourceCompanyId: 'acme',
    frameStartTimestamp: '2026-11-29T06:10:00.000Z',
    frameEndTimestamp: '2026-11-29T06:15:00.000Z',
    framesDuration: '5m',
    frameDescription: 'A person carries a box towards the side door.',
    metadata: { zone: 'dock', personCount: 1, confidence: 0.91 },
  },
  {
    id: 'feed-7',
    sourceCameraId: 'camera-3',
    sourceLocation: 'parking lot',
    sourceCompanyId: 'acme',
    frameStartTimestamp: '2026-11-29T06:00:00.000Z',
    frameEndTimestamp: '2026-11-29T06:05:00.000Z',
    framesDuration: '5m',
    frameDescription: 'The parking lot is empty.',
    metadata: { zone: 'parking', vehicleCount: 0 },
  },
  {
    id: 'feed-8',
    sourceCameraId: 'camera-3',
    sourceLocation: 'parking lot',
    sourceCompanyId: 'acme',
    frameStartTimestamp: '2026-11-29T06:05:00.000Z',
    frameEndTimestamp: '2026-11-29T06:10:00.000Z',
    framesDuration: '5m',
    frameDescription: 'A car parks in the visitor spot.',
    metadata: { zone: 'parking', vehicleCount: 1 },
  },
  {
    id: 'feed-9',
    sourceCameraId: 'camera-3',
    sourceLocation: 'parking lot',
    sourceCompanyId: 'acme',
    frameStartTimestamp: '2026-11-29T06:10:00.000Z',
    frameEndTimestamp: '2026-11-29T06:15:00.000Z',
    framesDuration: '5m',
    frameDescription: 'Two people walk towards the entrance.',
    metadata: { zone: 'parking', personCount: 2, confidence: 0.78 },
  },
];

const queue = new Queue(QUEUE_NAME, {
  connection: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: Number(process.env.REDIS_PORT ?? 6379),
  },
});

const receivedAt = new Date().toISOString();
const job = await queue.add(
  JOB_NAME,
  FEED_BATCH.map((feedMessage) => ({ ...feedMessage, receivedAt })),
);
console.log(`queued job ${job.id} with ${FEED_BATCH.length} feed messages`);
await queue.close();
