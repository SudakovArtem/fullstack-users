import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { OutboxEventEntity } from './entities/outbox-event.entity.js';

@Injectable()
export class OutboxPublisher {
  private readonly logger = new Logger(OutboxPublisher.name);
  private isRunning = false;

  constructor(
    @InjectRepository(OutboxEventEntity)
    private readonly outboxRepository: Repository<OutboxEventEntity>,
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
        this.logger.log(
          `Pending event: id=${event.id} type=${event.eventType}`,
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
}
