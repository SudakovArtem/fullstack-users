import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { WorkerModule } from './worker.module.js';
import { NotificationsProcessor } from './queue/notifications/notifications.processor.js';
import { registerGracefulShutdown } from './common/lifecycle/graceful-shutdown.js';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule);

  const worker = app.get(NotificationsProcessor);

  registerGracefulShutdown(app, () => worker.stop());

  Logger.log(`Worker process started, pid=${process.pid}`, 'Bootstrap');
}

await bootstrap();
