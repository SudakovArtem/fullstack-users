import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { PublisherModule } from './publisher.module.js';
import { OutboxPublisher } from './outbox/outbox-publisher.service.js';
import { registerGracefulShutdown } from './common/lifecycle/graceful-shutdown.js';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(PublisherModule);

  const publisher = app.get(OutboxPublisher);

  registerGracefulShutdown(app, () => publisher.stop());

  Logger.log(`Publisher process started, pid=${process.pid}`, 'Bootstrap');
}

await bootstrap();
