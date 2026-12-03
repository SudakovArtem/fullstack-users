import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { OutboxEventEntity } from './entities/outbox-event.entity.js';
import { ProjectMemberAddedProducer } from '../queue/notifications/project-member-added.producer.js';
import { OutboxEvent } from './outbox-event.types.js';

@Injectable()
export class OutboxPublisher {
  private readonly logger = new Logger(OutboxPublisher.name);
  private isRunning = false;

  constructor(
    @InjectRepository(OutboxEventEntity)
    private readonly dataSource: DataSource,
    private readonly projectMemberAddedProducer: ProjectMemberAddedProducer,
  ) {}

  @Interval(2000)
  async tick(): Promise<void> {
    if (this.isRunning) {
      this.logger.log('Tick skipped');
      return;
    }

    this.isRunning = true;

    try {
      for (let i = 0; i < 10; i++) {
        const published = await this.publishNext();

        if (!published) {
          break;
        }
      }
    } catch (error) {
      this.logger.error('Outbox publishing failed', error);
    } finally {
      this.isRunning = false;
    }
  }

  private async publishEvent(event: OutboxEventEntity): Promise<void> {
    switch (event.eventType) {
      case OutboxEvent.PROJECT_MEMBER_ADDED: {
        await this.projectMemberAddedProducer.addProjectMemberAddedJob({
          ...event.payload,
          invitationId: event.id,
        });

        return;
      }

      default:
        throw new Error(`Unknown outbox event: ${event.eventType}`);
    }
  }

  private async publishNext(): Promise<boolean> {
    return this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(OutboxEventEntity);

      const event = await repository
        .createQueryBuilder('event')
        .where('event.publishedAt IS NULL')
        .orderBy('event.createdAt', 'ASC')
        .addOrderBy('event.id', 'ASC')
        .setLock('pessimistic_write')
        .setOnLocked('skip_locked')
        .take(1)
        .getOne();

      if (!event) {
        return false;
      }

      await this.publishEvent(event);
      await repository.update({ id: event.id }, { publishedAt: new Date() });

      return true;
    });
  }
}
