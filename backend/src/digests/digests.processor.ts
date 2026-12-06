
import {
  Processor,
  WorkerHost,
  OnWorkerEvent,
} from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { DigestsService } from './digests.service';

interface DigestJobData {
  householdId?: string;
}

@Processor('daily-digest', {
  concurrency: 1,
})
export class DigestsProcessor extends WorkerHost {
  private readonly logger = new Logger(
    DigestsProcessor.name,
  );

  constructor(
    private readonly digests: DigestsService,
  ) {
    super();
  }

  async process(job: Job<DigestJobData>) {
    this.logger.log(
      `Processing digest job ${job.id}`,
    );

    if (job.name !== 'generate-digest') {
      throw new Error(
        `Unsupported job: ${job.name}`,
      );
    }

    return this.digests.generateDailyDigests(
      job.data.householdId,
    );
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job) {
    this.logger.log(
      `Digest job ${job.id} completed successfully`,
    );
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job | undefined, error: Error) {
    this.logger.error(
      `Digest job ${job?.id} failed: ${error.message}`,
    );
  }
}
