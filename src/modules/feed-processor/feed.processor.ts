import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { LlmService } from '../llm/llm.service.js';
import type { FeedEvent } from './interfaces/feed-event.interface.js';

const MAX_OLDER_FEED_MESSAGES = 5;

@Processor('feed')
export class FeedProcessor extends WorkerHost {
  private readonly logger = new Logger(FeedProcessor.name);

  constructor(private readonly llm: LlmService) {
    super();
  }

  // TODO: persist the decision and dispatch notifications when shouldNotify is true.
  async process(job: Job<FeedEvent[]>): Promise<void> {
    this.logger.debug({ processing: job.data });
    const latestFeedPerCamera = this.latestFeedPerCamera(job.data);
    if (latestFeedPerCamera.length === 0) {
      return;
    }
    const olderFeedMessages = this.olderFeedMessages(job.data, latestFeedPerCamera);

    this.logger.debug({
      latestFeedPerCamera: latestFeedPerCamera.map(({ id, sourceCameraId }) => ({
        id,
        sourceCameraId,
      })),
      olderFeedMessageIds: olderFeedMessages.map(({ id }) => id),
    });

    const decision = await this.llm.summarizeFeed({ latestFeedPerCamera, olderFeedMessages });
    this.logger.log({ latestFeedIds: latestFeedPerCamera.map(({ id }) => id), ...decision });
  }

  private latestFeedPerCamera(feedBatch: FeedEvent[]): FeedEvent[] {
    const latestFeedByCamera = new Map<string, FeedEvent>();
    for (const feedEvent of feedBatch) {
      const latestFeedForCamera = latestFeedByCamera.get(feedEvent.sourceCameraId);
      if (
        !latestFeedForCamera ||
        frameEndTimeMs(feedEvent) >= frameEndTimeMs(latestFeedForCamera)
      ) {
        latestFeedByCamera.set(feedEvent.sourceCameraId, feedEvent);
      }
    }
    return [...latestFeedByCamera.values()];
  }

  private olderFeedMessages(
    feedBatch: FeedEvent[],
    latestFeedPerCamera: FeedEvent[],
  ): FeedEvent[] {
    return feedBatch
      .filter((feedEvent) => !latestFeedPerCamera.includes(feedEvent))
      .sort((firstFeed, secondFeed) => frameEndTimeMs(firstFeed) - frameEndTimeMs(secondFeed))
      .slice(-MAX_OLDER_FEED_MESSAGES);
  }
}

function frameEndTimeMs(feedEvent: FeedEvent): number {
  return Date.parse(feedEvent.frameEndTimestamp);
}
