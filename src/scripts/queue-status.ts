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
  const jobCounts = await queue.getJobCounts(
    'waiting',
    'active',
    'delayed',
    'completed',
    'failed',
  );
  console.table(jobCounts);

  const failedJobs = await queue.getFailed(0, 9);
  const failedJobsTable = failedJobs.map(
    ({ id, name, attemptsMade, failedReason }) => ({
      id,
      name,
      attemptsMade,
      failedReason,
    }),
  );
  console.table(failedJobsTable);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await queue.close();
}
