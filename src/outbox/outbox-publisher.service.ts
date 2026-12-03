import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { OutboxEventEntity } from './entities/outbox-event.entity.js';
import { ProjectMemberAddedProducer } from '../queue/notifications/project-member-added.producer.js';
import { OutboxEvent } from './outbox-event.types.js';

@Injectable()
export class OutboxPublisher {
  private readonly logger = new Logger(OutboxPublisher.name);
  private isRunning = false;

  constructor(
    @InjectRepository(OutboxEventEntity)
    private readonly outboxRepository: Repository<OutboxEventEntity>,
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
      const events = await this.findPendingEvents();

      if (events.length === 0) {
        return;
      }

      this.logger.log(`Found ${events.length} pending events`);

      for (const event of events) {
        await this.publishEvent(event);

        await this.markAsPublished(event.id);

        this.logger.log(
          `Event published: id=${event.id} type=${event.eventType}`,
        );
      }
    } catch (error) {
      this.logger.error('Outbox polling failed', error);
    } finally {
      this.isRunning = false;
    }
  }

  private async findPendingEvents(): Promise<OutboxEventEntity[]> {
    return this.outboxRepository.find({
      where: {
        publishedAt: IsNull(),
      },
      order: {
        createdAt: 'ASC',
        id: 'ASC',
      },
      take: 10,
    });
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

  private async markAsPublished(eventId: string): Promise<void> {
    await this.outboxRepository.update(
      { id: eventId },
      { publishedAt: new Date() },
    );
  }
}
