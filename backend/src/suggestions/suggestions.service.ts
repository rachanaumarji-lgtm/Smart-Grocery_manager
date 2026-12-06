
import { Injectable } from '@nestjs/common';
import { InventoryLotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { HouseholdsService } from '../households/households.service';
import { convertQuantity } from '../common/units';
import { todayDate } from '../common/dates';

@Injectable()
export class SuggestionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly households: HouseholdsService,
  ) {}

  async getLowStock(householdId: string) {
    const today = todayDate();

    const items = await this.prisma.item.findMany({
      where: { householdId },
      include: {
        inventoryLots: {
          where: {
            status: InventoryLotStatus.AVAILABLE,
            quantity: { gt: 0 },
            OR: [
              { expiryDate: null },
              { expiryDate: { gte: today } },
            ],
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return items
      .map((item) => {
        const availableQuantity = item.inventoryLots.reduce(
          (total, lot) =>
            total +
            convertQuantity(
              Number(lot.quantity),
              lot.unit,
              item.defaultUnit,
            ),
          0,
        );

        const threshold = Number(item.lowStockThreshold);

        return {
          itemId: item.id,
          name: item.name,
          availableQuantity,
          threshold,
          suggestedQuantity: Math.max(
            0,
            threshold - availableQuantity,
          ),
          unit: item.defaultUnit,
          preferredAisle: item.preferredAisle,
        };
      })
      .filter(
        (item) =>
          item.availableQuantity < item.threshold,
      );
  }

  async getExpiry(householdId: string, days = 7) {
    const today = todayDate();

    const endDate = new Date(today);
    endDate.setUTCDate(endDate.getUTCDate() + days);

    const lots = await this.prisma.inventoryLot.findMany({
      where: {
        item: { householdId },
        status: InventoryLotStatus.AVAILABLE,
        quantity: { gt: 0 },
        expiryDate: {
          not: null,
          lte: endDate,
        },
      },
      include: { item: true },
      orderBy: { expiryDate: 'asc' },
    });

    return lots.map((lot) => {
      const daysRemaining = Math.round(
        (lot.expiryDate!.getTime() - today.getTime()) /
          86400000,
      );

      let severity: string;

      if (daysRemaining < 0) {
        severity = 'EXPIRED';
      } else if (daysRemaining === 0) {
        severity = 'CRITICAL';
      } else if (daysRemaining <= 3) {
        severity = 'URGENT';
      } else if (daysRemaining <= 7) {
        severity = 'EXPIRING_SOON';
      } else {
        severity = 'NORMAL';
      }

      return {
        lotId: lot.id,
        itemId: lot.itemId,
        name: lot.item.name,
        batchNumber: lot.batchNumber,
        quantity: Number(lot.quantity),
        unit: lot.unit,
        expiryDate: lot.expiryDate,
        daysRemaining,
        severity,
        storageLocation: lot.storageLocation,
      };
    });
  }

  async lowStock(householdId: string, userId: string) {
    await this.households.requireMembership(
      householdId,
      userId,
    );

    return this.getLowStock(householdId);
  }

  async expiry(
    householdId: string,
    userId: string,
    days = 7,
  ) {
    await this.households.requireMembership(
      householdId,
      userId,
    );

    return this.getExpiry(householdId, days);
  }

  async getSuggestions(
    householdId: string,
    userId: string,
  ) {
    await this.households.requireMembership(
      householdId,
      userId,
    );

    const [lowStock, expiry] = await Promise.all([
      this.getLowStock(householdId),
      this.getExpiry(householdId),
    ]);

    return {
      householdId,
      lowStockCount: lowStock.length,
      expiredCount: expiry.filter(
        (lot) => lot.severity === 'EXPIRED',
      ).length,
      expiringCount: expiry.filter(
        (lot) => lot.daysRemaining >= 0,
      ).length,
      lowStock,
      expiry,
    };
  }
}
