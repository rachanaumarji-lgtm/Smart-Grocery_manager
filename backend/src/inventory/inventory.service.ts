
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import {
  Prisma,
  Unit,
  InventoryLotStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { HouseholdsService } from '../households/households.service';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { CreateLotDto } from './dto/create-lot.dto';
import { ConsumeStockDto } from './dto/consume-stock.dto';
import { convertQuantity } from '../common/units';
import { todayDate, parseDateOnly } from '../common/dates';

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly households: HouseholdsService,
  ) {}

  async requireItem(householdId: string, itemId: string) {
    const item = await this.prisma.item.findFirst({
      where: {
        id: itemId,
        householdId,
      },
    });

    if (!item) {
      throw new NotFoundException('Item not found');
    }

    return item;
  }

  async createItem(
    householdId: string,
    userId: string,
    dto: CreateItemDto,
  ) {
    await this.households.requireMembership(householdId, userId);

    const name = dto.name.trim();

    if (name.length < 2) {
      throw new BadRequestException('Invalid item name');
    }

    try {
      return await this.prisma.item.create({
        data: {
          householdId,
          name,
          description: dto.description,
          brand: dto.brand,
          barcode: dto.barcode?.trim() || null,
          preferredAisle: dto.preferredAisle?.trim() || null,
          defaultUnit: dto.defaultUnit ?? Unit.PIECE,
          lowStockThreshold: dto.lowStockThreshold ?? 0,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Barcode already exists');
      }

      throw error;
    }
  }

  async getItems(householdId: string, userId: string) {
    await this.households.requireMembership(householdId, userId);

    return this.prisma.item.findMany({
      where: { householdId },
      include: { category: true },
      orderBy: { name: 'asc' },
    });
  }

  async updateItem(
    householdId: string,
    userId: string,
    itemId: string,
    dto: UpdateItemDto,
  ) {
    await this.households.requireMembership(householdId, userId);

    const item = await this.requireItem(householdId, itemId);

    if (dto.name !== undefined && dto.name.trim().length < 2) {
      throw new BadRequestException('Invalid item name');
    }

    if (
      dto.defaultUnit &&
      dto.defaultUnit !== item.defaultUnit
    ) {
      throw new BadRequestException(
        'Changing the default unit is not supported',
      );
    }

    try {
      return await this.prisma.item.update({
        where: { id: itemId },
        data: {
          name: dto.name?.trim(),
          description: dto.description,
          brand: dto.brand,
          barcode:
            dto.barcode === undefined
              ? undefined
              : dto.barcode.trim() || null,
          preferredAisle:
            dto.preferredAisle === undefined
              ? undefined
              : dto.preferredAisle.trim() || null,
          lowStockThreshold: dto.lowStockThreshold,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Barcode already exists');
      }

      throw error;
    }
  }

  async createLot(
    householdId: string,
    userId: string,
    dto: CreateLotDto,
  ) {
    await this.households.requireMembership(householdId, userId);

    const item = await this.requireItem(
      householdId,
      dto.itemId,
    );

    convertQuantity(dto.quantity, dto.unit, item.defaultUnit);

    const purchaseDate = dto.purchaseDate
      ? parseDateOnly(dto.purchaseDate)
      : new Date();

    const expiryDate = dto.expiryDate
      ? parseDateOnly(dto.expiryDate)
      : null;

    return this.prisma.$transaction(async (tx) => {
      const lot = await tx.inventoryLot.create({
        data: {
          itemId: item.id,
          quantity: dto.quantity,
          initialQuantity: dto.quantity,
          unit: dto.unit,
          purchaseDate,
          expiryDate,
          purchasePrice: dto.purchasePrice,
          batchNumber: dto.batchNumber,
          storageLocation: dto.storageLocation,
          status: InventoryLotStatus.AVAILABLE,
        },
        include: { item: true },
      });

      if (dto.purchasePrice !== undefined) {
        await tx.priceHistory.create({
          data: {
            itemId: item.id,
            price: dto.purchasePrice,
            quantity: dto.quantity,
            unit: dto.unit,
            currency: 'INR',
            storeName: dto.storeName,
            source: 'MANUAL_LOT',
            recordedAt: purchaseDate,
          },
        });
      }

      return lot;
    });
  }

  async getLots(householdId: string, userId: string) {
    await this.households.requireMembership(householdId, userId);

    return this.prisma.inventoryLot.findMany({
      where: {
        item: { householdId },
      },
      include: { item: true },
      orderBy: [
        { expiryDate: { sort: 'asc', nulls: 'last' } },
        { purchaseDate: 'asc' },
      ],
    });
  }

  async getInventory(householdId: string, userId: string) {
    await this.households.requireMembership(householdId, userId);

    const today = todayDate();

    const items = await this.prisma.item.findMany({
      where: { householdId },
      include: {
        inventoryLots: {
          where: {
            status: InventoryLotStatus.AVAILABLE,
            quantity: { gt: 0 },
          },
          orderBy: {
            expiryDate: { sort: 'asc', nulls: 'last' },
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    return items.map((item) => {
      const usableLots = item.inventoryLots.filter(
        (lot) => !lot.expiryDate || lot.expiryDate >= today,
      );

      const availableQuantity = usableLots.reduce(
        (total, lot) =>
          total +
          convertQuantity(
            Number(lot.quantity),
            lot.unit,
            item.defaultUnit,
          ),
        0,
      );

      return {
        ...item,
        availableQuantity,
        availableUnit: item.defaultUnit,
      };
    });
  }

  async consumeStock(
    householdId: string,
    userId: string,
    itemId: string,
    dto: ConsumeStockDto,
  ) {
    await this.households.requireMembership(householdId, userId);

    const item = await this.requireItem(householdId, itemId);

    convertQuantity(dto.quantity, dto.unit, item.defaultUnit);

    const today = todayDate();

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const lots = await tx.inventoryLot.findMany({
            where: {
              itemId,
              status: InventoryLotStatus.AVAILABLE,
              quantity: { gt: 0 },
              OR: [
                { expiryDate: null },
                { expiryDate: { gte: today } },
              ],
            },
            orderBy: [
              { expiryDate: { sort: 'asc', nulls: 'last' } },
              { purchaseDate: 'asc' },
              { id: 'asc' },
            ],
          });

          let remaining = new Prisma.Decimal(dto.quantity);

          const consumedLots: {
            lotId: string;
            quantity: string;
            unit: Unit;
          }[] = [];

          for (const lot of lots) {
            if (remaining.lte(0)) break;

            const factor = new Prisma.Decimal(
              convertQuantity(1, lot.unit, dto.unit),
            );

            const neededInLotUnit = remaining.div(factor);

            const deduction = Prisma.Decimal.min(
              lot.quantity,
              neededInLotUnit,
            ).toDecimalPlaces(3, Prisma.Decimal.ROUND_DOWN);

            if (deduction.lte(0)) continue;

            const newQuantity = lot.quantity.minus(deduction);

            await tx.inventoryLot.update({
              where: { id: lot.id },
              data: {
                quantity: newQuantity,
                status: newQuantity.eq(0)
                  ? InventoryLotStatus.CONSUMED
                  : InventoryLotStatus.AVAILABLE,
              },
            });

            remaining = remaining.minus(
              deduction.mul(factor),
            );

            consumedLots.push({
              lotId: lot.id,
              quantity: deduction.toString(),
              unit: lot.unit,
            });
          }

          if (remaining.gt(0)) {
            throw new BadRequestException(
              'Insufficient usable stock or unsupported quantity precision',
            );
          }

          return {
            itemId,
            consumedQuantity: dto.quantity,
            unit: dto.unit,
            strategy: 'FEFO',
            consumedLots,
          };
        },
        {
          isolationLevel:
            Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2034'
      ) {
        throw new ConflictException(
          'Stock changed concurrently. Please retry.',
        );
      }

      throw error;
    }
  }
}
