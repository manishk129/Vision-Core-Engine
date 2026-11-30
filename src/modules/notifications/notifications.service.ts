import { Injectable } from '@nestjs/common';
import type { DispatchNotificationDto } from './dto/dispatch-notification.dto.js';

@Injectable()
export class NotificationsService {
  // TODO: validate the request and enqueue it on the notifications queue.
  async enqueue(_notification: DispatchNotificationDto): Promise<void> {}
}
