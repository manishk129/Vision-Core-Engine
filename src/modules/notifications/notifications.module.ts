import { Module } from '@nestjs/common';
import { NotificationsProcessor } from './notifications.processor.js';
import { NotificationsService } from './notifications.service.js';
import { EmailProvider } from './providers/email.provider.js';
import { WhatsAppProvider } from './providers/whatsapp.provider.js';

@Module({
  providers: [
    NotificationsService,
    NotificationsProcessor,
    WhatsAppProvider,
    EmailProvider,
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
