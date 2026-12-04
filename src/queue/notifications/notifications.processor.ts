import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import {
  NOTIFICATIONS_QUEUE,
  PROJECT_MEMBER_ADDED_JOB,
} from '../queue.constants.js';
import { MailService } from '../mail.service.js';
import type { ProjectMemberAddedJobData } from './project-member-added.types.js';

@Processor(NOTIFICATIONS_QUEUE)
export class NotificationsProcessor extends WorkerHost {
  constructor(private readonly mailService: MailService) {
    super();
  }

  async process(job: Job<ProjectMemberAddedJobData>): Promise<void> {
    switch (job.name) {
      case PROJECT_MEMBER_ADDED_JOB: {
        const { invitationId, email } = job.data;
        await this.mailService.sendInvitation(invitationId, email);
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
