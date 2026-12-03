import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { BackgroundModule } from './background.module.js';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(
    BackgroundModule,
  );

  app.enableShutdownHooks();

  Logger.log(
    `Background process started, pid=${process.pid}`,
    'Bootstrap',
  );
}

await bootstrap();
