import { Processor, WorkerHost } from '@nestjs/bullmq';
import type { Job } from 'bullmq';
import type { DispatchNotificationDto } from './dto/dispatch-notification.dto.js';

@Processor('notifications')
export class NotificationsProcessor extends WorkerHost {
  // TODO: resolve the channel provider, send, and let BullMQ apply retries and
  // rate limiting before moving exhausted jobs to the dead-letter queue.
  async process(_job: Job<DispatchNotificationDto>): Promise<void> {}
}
