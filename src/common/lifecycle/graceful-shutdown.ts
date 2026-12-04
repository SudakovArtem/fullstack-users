import {
  Logger,
  type INestApplicationContext,
} from '@nestjs/common';

export function registerGracefulShutdown(
  app: INestApplicationContext,
  stop: () => Promise<void>,
): void {
  const logger = new Logger('GracefulShutdown');

  let isShuttingDown = false;

  const shutdown = async (
    signal: NodeJS.Signals,
  ): Promise<void> => {
    if (isShuttingDown) {
      return;
    }

    isShuttingDown = true;

    logger.log(`Received ${signal}`);

    try {
      await stop();

      await app.close();

      logger.log('Shutdown completed');
    } catch (error) {
      logger.error('Shutdown failed', error);
      process.exitCode = 1;
    }
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });

  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}
