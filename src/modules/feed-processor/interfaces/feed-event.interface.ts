import type { IncomingFeedDto } from '../dto/incoming-feed.dto.js';

export interface FeedEvent extends IncomingFeedDto {
  readonly receivedAt: string;
}
