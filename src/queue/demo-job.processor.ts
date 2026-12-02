import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { DEMO_QUEUE } from './queue.constants.js';
import type { DemoJobData } from './demo-job.producer.js';
import { MailService } from './mail.service.js';

@Processor(DEMO_QUEUE)
export class DemoJobProcessor extends WorkerHost {
  private readonly logger = new Logger(DemoJobProcessor.name);

  constructor(private readonly mailService: MailService) {
    super();
  }

  async process(job: Job<DemoJobData>): Promise<void> {
    this.logger.log(
      `Processing job: id=${job.id} name=${job.name} attempt=${job.attemptsMade} data=${JSON.stringify(job.data)}`,
    );

    const { invitationId, message } = job.data;

    if (invitationId) {
      await this.mailService.sendInvitation(invitationId, message);
      if (job.attemptsMade === 0) {
        throw new Error('Demo failure after email was sent');
      }
    }

    this.logger.log(
      `Processing done: id=${job.id} attempt=${job.attemptsMade}`,
    );
  }
}
