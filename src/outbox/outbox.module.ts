import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OutboxEventEntity } from './entities/outbox-event.entity.js';
import { QueueModule } from '../queue/queue.module.js';
import { OutboxPublisher } from './outbox-publisher.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([OutboxEventEntity]), QueueModule],
  providers: [OutboxPublisher],
})
export class OutboxModule {}
