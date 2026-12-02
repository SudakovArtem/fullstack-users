import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { DEMO_QUEUE, NOTIFICATIONS_QUEUE } from './queue.constants.js';
import { DemoJobProducer } from './demo-job.producer.js';
import { DemoJobProcessor } from './demo-job.processor.js';
import { DemoJobController } from './demo-job.controller.js';
import { MailService } from './mail.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailDeliveryEntity } from './entities/mail-delivery.entity.js';
import { ProjectMemberAddedProducer } from './notifications/project-member-added.producer.js';
import { NotificationsProcessor } from './notifications/notifications.processor.js';

@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.getOrThrow<string>('REDIS_HOST'),
          port: Number(config.getOrThrow<string>('REDIS_PORT')),
        },
      }),
    }),
    BullModule.registerQueue(
      { name: DEMO_QUEUE },
      { name: NOTIFICATIONS_QUEUE },
    ),
    TypeOrmModule.forFeature([MailDeliveryEntity]),
  ],
  controllers: [DemoJobController],
  providers: [
    DemoJobProducer,
    DemoJobProcessor,
    MailService,
    NotificationsProcessor,
    ProjectMemberAddedProducer,
  ],
  exports: [DemoJobProducer, ProjectMemberAddedProducer],
})
export class QueueModule {}
