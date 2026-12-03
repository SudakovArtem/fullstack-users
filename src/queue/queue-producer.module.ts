import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ProjectMemberAddedProducer } from './notifications/project-member-added.producer.js';

@Module({
  imports: [ConfigModule],
  providers: [ProjectMemberAddedProducer],
  exports: [ProjectMemberAddedProducer],
})
export class QueueProducerModule {}
