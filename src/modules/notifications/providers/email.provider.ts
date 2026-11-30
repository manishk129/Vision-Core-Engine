import { Injectable } from '@nestjs/common';
import type { DispatchNotificationDto } from '../dto/dispatch-notification.dto.js';
import type { NotificationChannel } from './notification-channel.interface.js';

@Injectable()
export class EmailProvider implements NotificationChannel {
  readonly name = 'email';

  // TODO: send the email through the configured transport.
  async send(_notification: DispatchNotificationDto): Promise<void> {}
}
