
import { Throttle } from '@nestjs/throttler';
import {
  Controller,
  Get,
  Post,
  Param,
  Req,
  UseGuards,
  ParseUUIDPipe,
  NotFoundException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { HouseholdsService } from '../households/households.service';
import { DigestsService } from './digests.service';

@Controller('households/:householdId/digests')
@UseGuards(JwtAuthGuard)
export class DigestsController {
  constructor(
    private readonly digests: DigestsService,
    private readonly households: HouseholdsService,

    @InjectQueue('daily-digest')
    private readonly queue: Queue,
  ) {}

  @Get('latest')
  getLatest(
    @Param('householdId', ParseUUIDPipe)
    householdId: string,

    @Req() req: { user: { id: string } },
  ) {
    return this.digests.getLatest(
      householdId,
      req.user.id,
    );
  }

  @Get()
  getHistory(
    @Param('householdId', ParseUUIDPipe)
    householdId: string,

    @Req() req: { user: { id: string } },
  ) {
    return this.digests.getHistory(
      householdId,
      req.user.id,
    );
  }

  @Post('run')
  @Throttle({
  default: {
    limit: 5,
    ttl: 60000,
  },
})
  async runDigest(
    @Param('householdId', ParseUUIDPipe)
    householdId: string,

    @Req() req: { user: { id: string } },
  ) {
    await this.households.requireMembership(
      householdId,
      req.user.id,
    );

    const job = await this.queue.add(
      'generate-digest',
      { householdId },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: 100,
        removeOnFail: 100,
      },
    );

    return {
      queued: true,
      jobId: job.id,
      message: 'Digest job queued successfully',
    };
  }

  @Get('jobs/:jobId')
  async getJobStatus(
    @Param('householdId', ParseUUIDPipe)
    householdId: string,

    @Param('jobId') jobId: string,

    @Req() req: { user: { id: string } },
  ) {
    await this.households.requireMembership(
      householdId,
      req.user.id,
    );

    const job = await this.queue.getJob(jobId);

    if (
      !job ||
      job.data.householdId !== householdId
    ) {
      throw new NotFoundException('Job not found');
    }

    return {
      jobId: job.id,
      jobName: job.name,
      status: await job.getState(),
      result: job.returnvalue ?? null,
      failedReason: job.failedReason ?? null,
      attemptsMade: job.attemptsMade,
    };
  }
}
