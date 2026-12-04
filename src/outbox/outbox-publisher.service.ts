import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { DataSource } from 'typeorm';
import { OutboxEventEntity } from './entities/outbox-event.entity.js';
import { ProjectMemberAddedProducer } from '../queue/notifications/project-member-added.producer.js';
import { OutboxEvent } from './outbox-event.types.js';

@Injectable()
export class OutboxPublisher {
  private readonly logger = new Logger(OutboxPublisher.name);
  private isRunning = false;
  private isStopping = false;
  private activeTick: Promise<void> | null = null;

  constructor(
    private readonly dataSource: DataSource,
    private readonly projectMemberAddedProducer: ProjectMemberAddedProducer,
  ) {}

  @Interval(2000)
  async tick(): Promise<void> {
    if (this.isStopping || this.isRunning) {
      return;
    }

    this.isRunning = true;

    try {
      this.activeTick = this.processBatch();

      await this.activeTick;
    } catch (error) {
      this.logger.error('Outbox publishing failed', error);
    } finally {
      this.activeTick = null;
      this.isRunning = false;
    }
  }

  private async processBatch(): Promise<void> {
    for (let i = 0; i < 10; i++) {
      if (this.isStopping) {
        break;
      }

      const processed = await this.publishNext();

      if (!processed) {
        break;
      }
    }
  }

  async stop(): Promise<void> {
    this.isStopping = true;

    this.logger.log('Publisher stopping');

    if (this.activeTick) {
      try {
        await this.activeTick;
      } catch (error) {
        this.logger.error('Active batch finished with an error', error);
      }
    }

    this.logger.log('Publisher stopped');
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
        .andWhere('event.nextAttemptAt <= NOW()')
        .orderBy('event.nextAttemptAt', 'ASC')
        .addOrderBy('event.createdAt', 'ASC')
        .addOrderBy('event.id', 'ASC')
        .setLock('pessimistic_write')
        .setOnLocked('skip_locked')
        .take(1)
        .getOne();

      if (!event) {
        return false;
      }

      try {
        await this.publishEvent(event);
      } catch (error) {
        const attempts = event.attempts + 1;

        const delay = this.calculateBackoff(attempts);

        const nextAttemptAt = new Date(Date.now() + delay);

        const lastError =
          error instanceof Error ? error.message : String(error);

        await repository.update(
          { id: event.id },
          {
            attempts,
            lastError,
            nextAttemptAt,
          },
        );

        return true;
      }

      await repository.update(
        { id: event.id },
        { publishedAt: new Date(), lastError: null },
      );

      return true;
    });
  }

  private calculateBackoff(attempts: number): number {
    const baseDelay = 1000;
    const maxDelay = 60_000;

    return Math.min(maxDelay, baseDelay * 2 ** (attempts - 1));
  }
}
