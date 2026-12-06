
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, JobStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SuggestionsService } from '../suggestions/suggestions.service';
import { HouseholdsService } from '../households/households.service';

@Injectable()
export class DigestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly suggestions: SuggestionsService,
    private readonly households: HouseholdsService,
    private readonly config: ConfigService,
  ) {}

  private getDigestDate(): Date {
    const timezone = this.config.get<string>(
      'DIGEST_TIMEZONE',
      'Asia/Kolkata',
    );

    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());

    const year = Number(
      parts.find((p) => p.type === 'year')?.value,
    );

    const month = Number(
      parts.find((p) => p.type === 'month')?.value,
    );

    const day = Number(
      parts.find((p) => p.type === 'day')?.value,
    );

    return new Date(Date.UTC(year, month - 1, day));
  }

  private toJson(value: unknown): Prisma.InputJsonValue {
    return JSON.parse(
      JSON.stringify(value),
    ) as Prisma.InputJsonValue;
  }

  async generateForHousehold(householdId: string) {
    const digestDate = this.getDigestDate();

    const [lowStock, expiry] = await Promise.all([
      this.suggestions.getLowStock(householdId),
      this.suggestions.getExpiry(householdId, 7),
    ]);

    const expired = expiry.filter(
      (item) => item.daysRemaining < 0,
    );

    const expiring = expiry.filter(
      (item) =>
        item.daysRemaining >= 0 &&
        item.daysRemaining <= 7,
    );

    const data = {
      expiredCount: expired.length,
      expiringCount: expiring.length,
      lowStockCount: lowStock.length,
      expiredItems: this.toJson(expired),
      expiringItems: this.toJson(expiring),
      lowStockItems: this.toJson(lowStock),
    };

    return this.prisma.dailyDigest.upsert({
      where: {
        householdId_digestDate: {
          householdId,
          digestDate,
        },
      },
      create: {
        householdId,
        digestDate,
        ...data,
      },
      update: data,
    });
  }

  async generateDailyDigests(householdId?: string) {
    const jobRun = await this.prisma.jobRun.create({
      data: {
        jobName: 'daily-grocery-digest',
        status: JobStatus.RUNNING,
      },
    });

    try {
      const households =
        await this.prisma.household.findMany({
          where: householdId
            ? { id: householdId }
            : undefined,
          select: { id: true },
        });

      if (householdId && households.length === 0) {
        throw new NotFoundException(
          'Household not found',
        );
      }

      let processed = 0;

      for (const household of households) {
        await this.generateForHousehold(household.id);
        processed++;
      }

      const result = {
        householdsProcessed: processed,
        digestDate: this.getDigestDate()
          .toISOString()
          .slice(0, 10),
        ...(householdId ? { householdId } : {}),
      };

      await this.prisma.jobRun.update({
        where: { id: jobRun.id },
        data: {
          status: JobStatus.SUCCESS,
          completedAt: new Date(),
          result,
        },
      });

      return result;
    } catch (error) {
      await this.prisma.jobRun.update({
        where: { id: jobRun.id },
        data: {
          status: JobStatus.FAILED,
          completedAt: new Date(),
          errorMessage:
            error instanceof Error
              ? error.message
              : 'Unknown digest error',
        },
      });

      throw error;
    }
  }

  async getLatest(
    householdId: string,
    userId: string,
  ) {
    await this.households.requireMembership(
      householdId,
      userId,
    );

    return this.prisma.dailyDigest.findFirst({
      where: { householdId },
      orderBy: { digestDate: 'desc' },
    });
  }

  async getHistory(
    householdId: string,
    userId: string,
  ) {
    await this.households.requireMembership(
      householdId,
      userId,
    );

    return this.prisma.dailyDigest.findMany({
      where: { householdId },
      orderBy: { digestDate: 'desc' },
      take: 30,
    });
  }
}
