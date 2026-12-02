import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import {
  NOTIFICATIONS_QUEUE,
  PROJECT_MEMBER_ADDED_JOB,
} from '../queue.constants.js';
import type { ProjectMemberAddedJobData } from './project-member-added.types.js';

@Injectable()
export class ProjectMemberAddedProducer {
  constructor(
    @InjectQueue(NOTIFICATIONS_QUEUE)
    private readonly queue: Queue<ProjectMemberAddedJobData>,
  ) {}

  async addProjectMemberAddedJob(data: ProjectMemberAddedJobData) {
    return this.queue.add(PROJECT_MEMBER_ADDED_JOB, data, {
      jobId: data.invitationId,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    });
  }
}
