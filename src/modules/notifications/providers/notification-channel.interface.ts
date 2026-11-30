import type { DispatchNotificationDto } from '../dto/dispatch-notification.dto.js';

export interface NotificationChannel {
  readonly name: string;
  send(notification: DispatchNotificationDto): Promise<void>;
}
