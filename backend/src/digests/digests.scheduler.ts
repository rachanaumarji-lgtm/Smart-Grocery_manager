
import {
  Injectable,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';

@Injectable()
export class DigestsScheduler implements OnModuleInit {
  private readonly logger = new Logger(
    DigestsScheduler.name,
  );

  constructor(
    @InjectQueue('daily-digest')
    private readonly queue: Queue,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    const pattern = this.config.get<string>(
      'DIGEST_CRON',
      '0 7 * * *',
    );

    const timezone = this.config.get<string>(
      'DIGEST_TIMEZONE',
      'Asia/Kolkata',
    );

    await this.queue.upsertJobScheduler(
      'daily-grocery-digest',
      {
        pattern,
        tz: timezone,
      },
      {
        name: 'generate-digest',
        data: {},
        opts: {
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 5000,
          },
          removeOnComplete: 100,
          removeOnFail: 100,
        },
      },
    );

    this.logger.log(
      `Daily digest scheduled: ${pattern} (${timezone})`,
    );
  }
}
