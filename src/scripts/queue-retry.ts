import { Queue } from 'bullmq';
import { NOTIFICATIONS_QUEUE } from '../queue/queue.constants.js';

const queue = new Queue(NOTIFICATIONS_QUEUE, {
  connection: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: Number(process.env.REDIS_PORT ?? 6379),
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    connectTimeout: 3000,
    commandTimeout: 3000,
    retryStrategy: () => null,
  },
});

queue.on('error', (error) => {
  console.error(error.message);
});

try {
  const jobId = process.argv[2];
  if (!jobId) {
    throw new Error('Job ID is required');
  }

  const job = await queue.getJob(jobId);
  if (!job) {
    throw new Error(`Job not found: ${jobId}`);
  }

  const state = await job.getState();
  if (state !== 'failed') {
    throw new Error(`Cannot retry job in state: ${state}`);
  }

  await job.retry('failed');
  console.log(`Job ${jobId} moved back to queue`);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await queue.close();
}
