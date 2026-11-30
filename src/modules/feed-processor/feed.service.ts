import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import type { Queue } from 'bullmq';
import type { IncomingFeedDto } from './dto/incoming-feed.dto.js';
import type { FeedEvent } from './interfaces/feed-event.interface.js';

@Injectable()
export class FeedService {
  constructor(@InjectQueue('feed') private readonly queue: Queue<FeedEvent[]>) {}

  async enqueue(feedBatch: IncomingFeedDto[]): Promise<void> {
    const receivedAt = new Date().toISOString();
    await this.queue.add(
      'summarize',
      feedBatch.map((incomingFeed) => ({ ...incomingFeed, receivedAt })),
    );
  }
}
