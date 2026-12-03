import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';

@Injectable()
export class OutboxPublisher {
  private readonly logger = new Logger(OutboxPublisher.name);

  private isRunning = false;

  @Interval(2000)
  async tick(): Promise<void> {
    if (this.isRunning) {
      this.logger.log('Tick skipped');
      return;
    }

    this.isRunning = true;

    try {
      this.logger.log('Started');

      await new Promise<void>((resolve) => {
        setTimeout(resolve, 5000);
      });

      this.logger.log('Finished');
    } finally {
      this.isRunning = false;
    }
  }
}
