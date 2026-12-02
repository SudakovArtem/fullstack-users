import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { DEMO_QUEUE } from './queue.constants.js';
import type { DemoJobData } from './demo-job.producer.js';

@Processor(DEMO_QUEUE)
export class DemoJobProcessor extends WorkerHost {
  private readonly logger = new Logger(DemoJobProcessor.name);

  async process(job: Job<DemoJobData>): Promise<void> {
    this.logger.log(
      `Processing job: id=${job.id} name=${job.name} attempt=${job.attemptsMade} data=${JSON.stringify(job.data)}`,
    );

    // Для эксперимента с retry — раскомментировать:
    // throw new Error('Demo failure');

    // Имитация работы
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}
