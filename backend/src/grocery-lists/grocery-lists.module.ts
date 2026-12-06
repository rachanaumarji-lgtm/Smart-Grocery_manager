import { Module } from '@nestjs/common';
import { GroceryListsService } from './grocery-lists.service';
import { GroceryListsController } from './grocery-lists.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { HouseholdsModule } from '../households/households.module';
import { InventoryModule } from '../inventory/inventory.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    HouseholdsModule,
    InventoryModule,
  ],
  controllers: [GroceryListsController],
  providers: [GroceryListsService],
  exports: [GroceryListsService],
})
export class GroceryListsModule {}