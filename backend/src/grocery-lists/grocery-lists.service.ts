
import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { GroceryListStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { HouseholdsService } from '../households/households.service';
import { InventoryService } from '../inventory/inventory.service';
import { CreateGroceryListDto } from './dto/create-grocery-list.dto';
import { AddListItemDto } from './dto/add-list-item.dto';
import { CheckListItemDto } from './dto/check-list-item.dto';
import { convertQuantity } from '../common/units';

@Injectable()
export class GroceryListsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly households: HouseholdsService,
    private readonly inventory: InventoryService,
  ) {}

  async requireList(
    householdId: string,
    listId: string,
    activeOnly = false,
  ) {
    const list = await this.prisma.groceryList.findFirst({
      where: {
        id: listId,
        householdId,
      },
    });

    if (!list) {
      throw new NotFoundException('Grocery list not found');
    }

    if (
      activeOnly &&
      list.status !== GroceryListStatus.ACTIVE
    ) {
      throw new BadRequestException(
        'Grocery list is not active',
      );
    }

    return list;
  }

  async requireEntry(listId: string, entryId: string) {
    const entry = await this.prisma.groceryListItem.findFirst({
      where: {
        id: entryId,
        listId,
      },
    });

    if (!entry) {
      throw new NotFoundException('List entry not found');
    }

    return entry;
  }

  async createList(
    householdId: string,
    userId: string,
    dto: CreateGroceryListDto,
  ) {
    await this.households.requireMembership(householdId, userId);

    const name = dto.name.trim();

    if (name.length < 2) {
      throw new BadRequestException('Invalid list name');
    }

    return this.prisma.groceryList.create({
      data: {
        householdId,
        name,
        status: GroceryListStatus.ACTIVE,
      },
      include: { items: true },
    });
  }

  async getLists(householdId: string, userId: string) {
    await this.households.requireMembership(householdId, userId);

    const lists = await this.prisma.groceryList.findMany({
      where: { householdId },
      include: {
        items: {
          include: {
            item: {
              include: { category: true },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return lists.map((list) => ({
      ...list,
      totalItems: list.items.length,
      purchasedItems: list.items.filter(
        (entry) => entry.isPurchased,
      ).length,
      items: list.items.map((entry) => ({
        ...entry,
        effectiveAisle:
          entry.preferredAisle ||
          entry.item.preferredAisle ||
          entry.item.category?.name ||
          'Other',
      })),
    }));
  }

  async getList(
    householdId: string,
    userId: string,
    listId: string,
  ) {
    await this.households.requireMembership(householdId, userId);
    await this.requireList(householdId, listId);

    const lists = await this.getLists(householdId, userId);

    return lists.find((list) => list.id === listId);
  }

  async addItem(
    householdId: string,
    userId: string,
    listId: string,
    dto: AddListItemDto,
  ) {
    await this.households.requireMembership(householdId, userId);
    await this.requireList(householdId, listId, true);

    const item = await this.inventory.requireItem(
      householdId,
      dto.itemId,
    );

    convertQuantity(dto.quantity, dto.unit, item.defaultUnit);

    return this.prisma.groceryListItem.create({
      data: {
        listId,
        itemId: item.id,
        quantity: dto.quantity,
        unit: dto.unit,
        estimatedPrice: dto.estimatedPrice,
        preferredAisle: dto.preferredAisle?.trim() || null,
        notes: dto.notes,
        isPurchased: false,
      },
      include: { item: true },
    });
  }

  async checkItem(
    householdId: string,
    userId: string,
    listId: string,
    entryId: string,
    dto: CheckListItemDto,
  ) {
    await this.households.requireMembership(householdId, userId);
    await this.requireList(householdId, listId, true);

    const entry = await this.requireEntry(listId, entryId);

    return this.prisma.groceryListItem.update({
      where: { id: entryId },
      data: {
        isPurchased: dto.isPurchased,
        purchasedAt: dto.isPurchased
          ? entry.purchasedAt ?? new Date()
          : null,
        actualPrice: dto.isPurchased
          ? dto.actualPrice ?? entry.actualPrice
          : null,
      },
      include: { item: true },
    });
  }

  async removeItem(
    householdId: string,
    userId: string,
    listId: string,
    entryId: string,
  ) {
    await this.households.requireMembership(householdId, userId);
    await this.requireList(householdId, listId, true);
    await this.requireEntry(listId, entryId);

    await this.prisma.groceryListItem.delete({
      where: { id: entryId },
    });

    return {
      success: true,
      message: 'List entry removed',
    };
  }
}
