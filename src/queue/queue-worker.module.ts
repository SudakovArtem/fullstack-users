import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { NOTIFICATIONS_QUEUE } from './queue.constants.js';
import { MailService } from './mail.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailDeliveryEntity } from './entities/mail-delivery.entity.js';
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
    BullModule.registerQueue({ name: NOTIFICATIONS_QUEUE }),
    TypeOrmModule.forFeature([MailDeliveryEntity]),
  ],
  providers: [MailService, NotificationsProcessor],
})
export class QueueWorkerModule {}
