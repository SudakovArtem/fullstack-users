import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { PublisherModule } from './publisher.module.js';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(PublisherModule);

  app.enableShutdownHooks();

  Logger.log(`Background process started, pid=${process.pid}`, 'Bootstrap');
}

await bootstrap();
