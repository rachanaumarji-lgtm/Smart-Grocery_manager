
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
  GroceryListStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { HouseholdsService } from '../households/households.service';
import { InventoryService } from '../inventory/inventory.service';
import { CreateRecipeDto } from './dto/create-recipe.dto';
import { AddRecipeToListDto } from './dto/add-recipe-to-list.dto';
import { convertQuantity } from '../common/units';
import { todayDate } from '../common/dates';

@Injectable()
export class RecipesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly households: HouseholdsService,
    private readonly inventory: InventoryService,
  ) {}

  async createRecipe(
    householdId: string,
    userId: string,
    dto: CreateRecipeDto,
  ) {
    await this.households.requireMembership(
      householdId,
      userId,
    );

    const name = dto.name.trim();

    if (name.length < 2) {
      throw new BadRequestException('Invalid recipe name');
    }

    if (dto.instructions.trim().length < 5) {
      throw new BadRequestException('Invalid instructions');
    }

    const itemIds = dto.ingredients.map(
      (ingredient) => ingredient.itemId,
    );

    if (new Set(itemIds).size !== itemIds.length) {
      throw new BadRequestException(
        'Duplicate recipe ingredients are not allowed',
      );
    }

    for (const ingredient of dto.ingredients) {
      const item = await this.inventory.requireItem(
        householdId,
        ingredient.itemId,
      );

      convertQuantity(
        ingredient.quantity,
        ingredient.unit,
        item.defaultUnit,
      );
    }

    return this.prisma.recipe.create({
      data: {
        householdId,
        name,
        description: dto.description,
        instructions: dto.instructions.trim(),
        servings: dto.servings,
        prepTimeMinutes: dto.prepTimeMinutes,
        cookTimeMinutes: dto.cookTimeMinutes,
        ingredients: {
          create: dto.ingredients.map((ingredient) => ({
            itemId: ingredient.itemId,
            quantity: ingredient.quantity,
            unit: ingredient.unit,
            isOptional: ingredient.isOptional ?? false,
            notes: ingredient.notes,
          })),
        },
      },
      include: {
        ingredients: {
          include: { item: true },
        },
      },
    });
  }

  async getRecipes(householdId: string, userId: string) {
    await this.households.requireMembership(
      householdId,
      userId,
    );

    return this.prisma.recipe.findMany({
      where: { householdId },
      include: {
        ingredients: {
          include: { item: true },
        },
      },
      orderBy: { name: 'asc' },
    });
  }

  async requireRecipe(
    householdId: string,
    recipeId: string,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    const recipe = await db.recipe.findFirst({
      where: {
        id: recipeId,
        householdId,
      },
      include: {
        ingredients: {
          include: { item: true },
        },
      },
    });

    if (!recipe) {
      throw new NotFoundException('Recipe not found');
    }

    return recipe;
  }

  async getRecipe(
    householdId: string,
    userId: string,
    recipeId: string,
  ) {
    await this.households.requireMembership(
      householdId,
      userId,
    );

    return this.requireRecipe(householdId, recipeId);
  }

  async calculateAvailability(
    householdId: string,
    recipeId: string,
    requestedServings?: number,
    includeOptional = false,
    db: Prisma.TransactionClient = this.prisma,
  ) {
    const recipe = await this.requireRecipe(
      householdId,
      recipeId,
      db,
    );

    const servings = requestedServings ?? recipe.servings;
    const multiplier = servings / recipe.servings;
    const today = todayDate();

    const ingredients: {
  itemId: string;
  name: string;
  unit: Unit;
  requiredQuantity: number;
  availableQuantity: number;
  missingQuantity: number;
  isAvailable: boolean;
  isOptional: boolean;
  preferredAisle: string | null;
}[] = [];

    for (const ingredient of recipe.ingredients) {
      if (ingredient.isOptional && !includeOptional) {
        continue;
      }

      const lots = await db.inventoryLot.findMany({
        where: {
          itemId: ingredient.itemId,
          status: InventoryLotStatus.AVAILABLE,
          quantity: { gt: 0 },
          OR: [
            { expiryDate: null },
            { expiryDate: { gte: today } },
          ],
        },
      });

      const requiredQuantity =
        Number(ingredient.quantity) * multiplier;

      const availableQuantity = lots.reduce(
        (total, lot) =>
          total +
          convertQuantity(
            Number(lot.quantity),
            lot.unit,
            ingredient.unit,
          ),
        0,
      );

      const difference =
        requiredQuantity - availableQuantity;

      const missingQuantity =
        difference > 0.000000001 ? difference : 0;

      ingredients.push({
        itemId: ingredient.itemId,
        name: ingredient.item.name,
        unit: ingredient.unit,
        requiredQuantity,
        availableQuantity,
        missingQuantity,
        isAvailable: missingQuantity === 0,
        isOptional: ingredient.isOptional,
        preferredAisle: ingredient.item.preferredAisle,
      });
    }

    return {
      recipeId: recipe.id,
      recipeName: recipe.name,
      servings,
      canPrepare: ingredients.every(
        (ingredient) => ingredient.isAvailable,
      ),
      missingCount: ingredients.filter(
        (ingredient) => !ingredient.isAvailable,
      ).length,
      ingredients,
    };
  }

  async availability(
    householdId: string,
    userId: string,
    recipeId: string,
    servings?: number,
  ) {
    await this.households.requireMembership(
      householdId,
      userId,
    );

    return this.calculateAvailability(
      householdId,
      recipeId,
      servings,
    );
  }

  async addToList(
    householdId: string,
    userId: string,
    recipeId: string,
    dto: AddRecipeToListDto,
  ) {
    await this.households.requireMembership(
      householdId,
      userId,
    );

    const onlyMissing = dto.onlyMissing ?? true;

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const list = await tx.groceryList.findFirst({
            where: {
              id: dto.listId,
              householdId,
            },
          });

          if (!list) {
            throw new NotFoundException(
              'Grocery list not found',
            );
          }

          if (list.status !== GroceryListStatus.ACTIVE) {
            throw new BadRequestException(
              'Grocery list is not active',
            );
          }

          const availability =
            await this.calculateAvailability(
              householdId,
              recipeId,
              dto.servings,
              dto.includeOptional ?? false,
              tx,
            );

          const added: {
  name: string;
  entryId: string;
  quantity: number;
  unit: Unit;
}[] = [];

const updated: {
  name: string;
  entryId: string;
  quantity: number;
  unit: Unit;
}[] = [];

const skipped: {
  name: string;
  reason: string;
}[] = [];

          for (const ingredient of availability.ingredients) {
            const targetQuantity = onlyMissing
              ? ingredient.missingQuantity
              : ingredient.requiredQuantity;

            if (targetQuantity <= 0) {
              skipped.push({
                name: ingredient.name,
                reason: 'Already available in pantry',
              });

              continue;
            }

            const existingEntries =
              await tx.groceryListItem.findMany({
                where: {
                  listId: list.id,
                  itemId: ingredient.itemId,
                  isPurchased: false,
                },
                orderBy: { createdAt: 'asc' },
              });

            const existingQuantity = existingEntries.reduce(
              (total, entry) =>
                total +
                convertQuantity(
                  Number(entry.quantity),
                  entry.unit,
                  ingredient.unit,
                ),
              0,
            );

            const additionalQuantity = Math.max(
              0,
              targetQuantity - existingQuantity,
            );

            if (additionalQuantity < 0.000000001) {
              skipped.push({
                name: ingredient.name,
                reason: 'Already covered by grocery list',
              });

              continue;
            }

            const existing = existingEntries[0];

            if (existing) {
              const extraInExistingUnit = convertQuantity(
                additionalQuantity,
                ingredient.unit,
                existing.unit,
              );

              const newQuantity = existing.quantity
                .plus(extraInExistingUnit)
                .toDecimalPlaces(
                  3,
                  Prisma.Decimal.ROUND_UP,
                );

              if (newQuantity.gt(999999999.999)) {
                throw new BadRequestException(
                  'List quantity exceeds supported limit',
                );
              }

              const entry =
                await tx.groceryListItem.update({
                  where: { id: existing.id },
                  data: {
                    quantity: newQuantity,
                    estimatedPrice: null,
                  },
                });

              updated.push({
                name: ingredient.name,
                entryId: entry.id,
                quantity: Number(entry.quantity),
                unit: entry.unit,
              });
            } else {
              const quantity = new Prisma.Decimal(
                additionalQuantity,
              ).toDecimalPlaces(
                3,
                Prisma.Decimal.ROUND_UP,
              );

              if (quantity.gt(999999999.999)) {
                throw new BadRequestException(
                  'List quantity exceeds supported limit',
                );
              }

              const entry =
                await tx.groceryListItem.create({
                  data: {
                    listId: list.id,
                    itemId: ingredient.itemId,
                    quantity,
                    unit: ingredient.unit,
                    preferredAisle:
                      ingredient.preferredAisle,
                    isPurchased: false,
                    notes: `For recipe: ${availability.recipeName}`,
                  },
                });

              added.push({
                name: ingredient.name,
                entryId: entry.id,
                quantity: Number(entry.quantity),
                unit: entry.unit,
              });
            }
          }

          return {
            success: true,
            recipeId,
            recipeName: availability.recipeName,
            listId: list.id,
            servings: availability.servings,
            onlyMissing,
            addedCount: added.length,
            updatedCount: updated.length,
            skippedCount: skipped.length,
            added,
            updated,
            skipped,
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
          'Inventory or list changed concurrently. Please retry.',
        );
      }

      throw error;
    }
  }
}
