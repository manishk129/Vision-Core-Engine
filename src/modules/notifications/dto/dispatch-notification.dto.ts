export type NotificationChannelName = 'whatsapp' | 'email';

// TODO: add the channel-specific payload fields and validation rules.
export interface DispatchNotificationDto {
  readonly channel: NotificationChannelName;
  readonly recipient: string;
  readonly message: string;
}
