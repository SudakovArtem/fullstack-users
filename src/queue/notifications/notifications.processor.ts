import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import {
  NOTIFICATIONS_QUEUE,
  PROJECT_MEMBER_ADDED_JOB,
} from '../queue.constants.js';
import { MailService } from '../mail.service.js';
import type { ProjectMemberAddedJobData } from './project-member-added.types.js';
import { Logger } from '@nestjs/common';

@Processor(NOTIFICATIONS_QUEUE, {
  concurrency: 3,
})
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(private readonly mailService: MailService) {
    super();
  }

  async process(job: Job<ProjectMemberAddedJobData>): Promise<void> {
    this.logger.log(`Job started: id=${job.id} pid=${process.pid}`);

    await new Promise<void>((resolve) => {
      setTimeout(resolve, 3000);
    });

    switch (job.name) {
      case PROJECT_MEMBER_ADDED_JOB: {
        const { invitationId, email } = job.data;
        await this.mailService.sendInvitation(invitationId, email);
        this.logger.log(`Job finished: id=${job.id} pid=${process.pid}`);
        return;
      }

      default:
        throw new Error(`Unknown notification job: ${job.name}`);
    }
  }

  async stop(): Promise<void> {
    await this.worker.close();
  }
}
