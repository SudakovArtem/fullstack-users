import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { DEMO_QUEUE } from './queue.constants.js';
import { randomUUID } from 'node:crypto';

export type DemoJobData = {
  userId: number;
  message: string;
  invitationId?: string;
};

@Injectable()
export class DemoJobProducer {
  constructor(
    @InjectQueue(DEMO_QUEUE)
    private readonly demoQueue: Queue<DemoJobData>,
  ) {}

  async addDemoJob(data: DemoJobData) {
    const invitationId = randomUUID();
    return this.demoQueue.add(
      'hello',
      { ...data, invitationId },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
      },
    );
  }
}
