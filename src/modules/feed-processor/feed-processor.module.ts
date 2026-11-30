import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { LlmModule } from '../llm/llm.module.js';
import { FeedProcessor } from './feed.processor.js';
import { FeedService } from './feed.service.js';

// shortcut: forRoot lives here while 'feed' is the only queue; move it to
// AppModule once a second queue appears, so they share one connection.
@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number(process.env.REDIS_PORT ?? 6379),
      },
    }),
    BullModule.registerQueue({ name: 'feed' }),
    LlmModule,
  ],
  providers: [FeedProcessor, FeedService],
  exports: [FeedService],
})
export class FeedProcessorModule {}
