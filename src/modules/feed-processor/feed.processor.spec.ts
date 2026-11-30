import { describe, expect, it, vi } from 'vitest';
import type { Job } from 'bullmq';
import type { LlmService } from '../llm/llm.service.js';
import { FeedProcessor } from './feed.processor.js';
import type { FeedEvent } from './interfaces/feed-event.interface.js';

const feedEvent = (
  id: string,
  sourceCameraId: string,
  frameEndTimestamp: string,
): FeedEvent => ({
  id,
  sourceCameraId,
  sourceLocation: 'north gate',
  sourceCompanyId: 'acme',
  frameStartTimestamp: '2026-01-01T09:00:00.000Z',
  frameEndTimestamp,
  framesDuration: '5m',
  frameDescription: `description ${id}`,
  metadata: {},
  receivedAt: '2026-01-01T09:00:00.000Z',
});

const feedBatchJob = (feedBatch: FeedEvent[]) => ({ data: feedBatch }) as Job<FeedEvent[]>;

describe('FeedProcessor', () => {
  it('keeps the latest feed per camera and the older messages as context', async () => {
    const summarizeFeed = vi.fn().mockResolvedValue({ summary: 's', shouldNotify: false });
    const processor = new FeedProcessor({ summarizeFeed } as unknown as LlmService);

    const olderCamera1 = feedEvent('a1', 'camera-1', '2026-01-01T10:00:00.000Z');
    const latestCamera1 = feedEvent('a2', 'camera-1', '2026-01-01T10:05:00.000Z');
    const olderCamera2 = feedEvent('b0', 'camera-2', '2026-01-01T09:50:00.000Z');
    const latestCamera2 = feedEvent('b1', 'camera-2', '2026-01-01T10:02:00.000Z');

    await processor.process(
      feedBatchJob([olderCamera1, latestCamera1, olderCamera2, latestCamera2]),
    );

    expect(summarizeFeed).toHaveBeenCalledWith({
      latestFeedPerCamera: [latestCamera1, latestCamera2],
      olderFeedMessages: [olderCamera2, olderCamera1],
    });
  });

  it('does not call the model for an empty batch', async () => {
    const summarizeFeed = vi.fn();
    const processor = new FeedProcessor({ summarizeFeed } as unknown as LlmService);

    await processor.process(feedBatchJob([]));

    expect(summarizeFeed).not.toHaveBeenCalled();
  });
});
