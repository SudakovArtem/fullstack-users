import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OutboxEventEntity } from './entities/outbox-event.entity.js';
import { OutboxPublisher } from './outbox-publisher.service.js';
import { QueueProducerModule } from '../queue/queue-producer.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([OutboxEventEntity]), QueueProducerModule],
  providers: [OutboxPublisher],
})
export class OutboxModule {}
