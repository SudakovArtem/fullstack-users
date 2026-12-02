import { Body, Controller, Post } from '@nestjs/common';
import { DemoJobProducer } from './demo-job.producer.js';

@Controller('queue')
export class DemoJobController {
  constructor(private readonly demoJobProducer: DemoJobProducer) {}

  @Post('demo')
  async addDemoJob(@Body() body: { userId?: number; message?: string }) {
    const job = await this.demoJobProducer.addDemoJob({
      userId: body.userId ?? 7,
      message: body.message ?? 'Hello from BullMQ',
    });

    return {
      jobId: job.id,
      name: job.name,
      data: job.data,
    };
  }
}
