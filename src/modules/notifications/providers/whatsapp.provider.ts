import { Injectable } from '@nestjs/common';
import type { DispatchNotificationDto } from '../dto/dispatch-notification.dto.js';
import type { NotificationChannel } from './notification-channel.interface.js';

@Injectable()
export class WhatsAppProvider implements NotificationChannel {
  readonly name = 'whatsapp';

  // TODO: call the WhatsApp Cloud API.
  async send(_notification: DispatchNotificationDto): Promise<void> {}
}
