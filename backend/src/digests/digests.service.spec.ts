import {
  describe,
  it,
  expect,
  jest,
  beforeEach,
} from '@jest/globals';

import { DigestsService } from './digests.service';
import { PrismaService } from '../prisma/prisma.service';
import { SuggestionsService } from '../suggestions/suggestions.service';
import { HouseholdsService } from '../households/households.service';
import type { ConfigService } from '@nestjs/config';

jest.mock('@nestjs/config', () => ({
  ConfigService: jest.fn(),
}));

describe('DigestsService', () => {
  const upsert = jest.fn<
  (args: unknown) => Promise<{ id: string }>
>();

  const prisma = {
    dailyDigest: { upsert },
  };

  const suggestions = {
    getLowStock: jest.fn<
      () => Promise<{ name: string }[]>
    >(),

    getExpiry: jest.fn<
      () => Promise<
        {
          name: string;
          daysRemaining: number;
        }[]
      >
    >(),
  };

  const households = {
    requireMembership: jest.fn(),
  };

  const config = {
    get: jest.fn().mockReturnValue('Asia/Kolkata'),
  };

  let service: DigestsService;

  beforeEach(() => {
    jest.clearAllMocks();

    service = new DigestsService(
      prisma as unknown as PrismaService,
      suggestions as unknown as SuggestionsService,
      households as unknown as HouseholdsService,
      config as unknown as ConfigService,
    );

    upsert.mockResolvedValue({ id: 'digest-1' });
  });

  it('separates expired and upcoming lots', async () => {
    suggestions.getLowStock.mockResolvedValue([
      { name: 'Sugar' },
    ]);

    suggestions.getExpiry.mockResolvedValue([
      { name: 'Milk', daysRemaining: -1 },
      { name: 'Bread', daysRemaining: 0 },
      { name: 'Rice', daysRemaining: 5 },
    ]);

    await service.generateForHousehold('household-1');

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          householdId: 'household-1',
          expiredCount: 1,
          expiringCount: 2,
          lowStockCount: 1,
        }),
      }),
    );
  });

  it('handles an inventory with no alerts', async () => {
    suggestions.getLowStock.mockResolvedValue([]);
    suggestions.getExpiry.mockResolvedValue([]);

    await service.generateForHousehold('household-1');

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({
          expiredCount: 0,
          expiringCount: 0,
          lowStockCount: 0,
        }),
      }),
    );
  });
});