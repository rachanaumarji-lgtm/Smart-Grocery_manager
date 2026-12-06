
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { HouseholdsModule } from '../households/households.module';
import { SuggestionsModule } from '../suggestions/suggestions.module';

import { DigestsService } from './digests.service';
import { DigestsController } from './digests.controller';
import { DigestsProcessor } from './digests.processor';
import { DigestsScheduler } from './digests.scheduler';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    HouseholdsModule,
    SuggestionsModule,

    BullModule.registerQueue({
      name: 'daily-digest',
    }),
  ],
  controllers: [DigestsController],
  providers: [
    DigestsService,
    DigestsProcessor,
    DigestsScheduler,
  ],
  exports: [DigestsService],
})
export class DigestsModule {}
