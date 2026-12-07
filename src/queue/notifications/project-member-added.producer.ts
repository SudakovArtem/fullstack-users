import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Queue } from 'bullmq';
import {
  NOTIFICATIONS_QUEUE,
  PROJECT_MEMBER_ADDED_JOB,
} from '../queue.constants.js';
import type { ProjectMemberAddedJobData } from './project-member-added.types.js';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ProjectMemberAddedProducer implements OnModuleDestroy {
  private readonly queue: Queue<ProjectMemberAddedJobData>;
  private readonly logger = new Logger(ProjectMemberAddedProducer.name);

  constructor(config: ConfigService) {
    this.queue = new Queue<ProjectMemberAddedJobData>(NOTIFICATIONS_QUEUE, {
      connection: {
        host: config.getOrThrow<string>('REDIS_HOST'),
        port: Number(config.getOrThrow<string>('REDIS_PORT')),
        enableOfflineQueue: false,
        maxRetriesPerRequest: 1,
        connectTimeout: 3000,
        commandTimeout: 3000,
      },
    });

    this.queue.on('error', (error) => {
      this.logger.error('Error in ProjectMemberAddedProducer queue:', error);
    });
  }

  async addProjectMemberAddedJob(data: ProjectMemberAddedJobData) {
    return this.queue.add(PROJECT_MEMBER_ADDED_JOB, data, {
      jobId: data.invitationId,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
      removeOnComplete: {
        age: 24 * 60 * 60,
        count: 1000,
      },
      removeOnFail: {
        age: 7 * 24 * 60 * 60,
        count: 5000,
      },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue.close();
  }
}
