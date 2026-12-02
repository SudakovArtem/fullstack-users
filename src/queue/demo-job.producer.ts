import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { DEMO_QUEUE } from './queue.constants.js';

export type DemoJobData = {
  userId: number;
  message: string;
};

@Injectable()
export class DemoJobProducer {
  constructor(
    @InjectQueue(DEMO_QUEUE)
    private readonly demoQueue: Queue<DemoJobData>,
  ) {}

  async addDemoJob(data: DemoJobData) {
    return this.demoQueue.add('hello', data, {
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    });
  }
}
