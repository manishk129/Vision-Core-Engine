import { describe, expect, it, vi } from 'vitest';
import type { Queue } from 'bullmq';
import { FeedService } from './feed.service.js';
import type { FeedEvent } from './interfaces/feed-event.interface.js';

const incomingFeed = {
  id: '1',
  sourceCameraId: 'camera-3',
  sourceLocation: 'north gate',
  sourceCompanyId: 'acme',
  frameStartTimestamp: '2026-01-01T09:00:00.000Z',
  frameEndTimestamp: '2026-01-01T09:05:00.000Z',
  framesDuration: '5m',
  frameDescription: 'body',
  metadata: { zone: 'dock' },
};

describe('FeedService', () => {
  it('enqueues the batch with a receivedAt timestamp on each feed', async () => {
    const queue = { add: vi.fn().mockResolvedValue(undefined) };
    const service = new FeedService(queue as unknown as Queue<FeedEvent[]>);

    await service.enqueue([incomingFeed]);

    expect(queue.add).toHaveBeenCalledWith('summarize', [
      { ...incomingFeed, receivedAt: expect.any(String) },
    ]);
  });
});
