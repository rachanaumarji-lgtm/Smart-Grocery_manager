import {
  ThrottlerModule,
  ThrottlerGuard,
} from '@nestjs/throttler';

import { APP_GUARD } from '@nestjs/core';import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { HouseholdsModule } from './households/households.module';
import { InventoryModule } from './inventory/inventory.module';
import { GroceryListsModule } from './grocery-lists/grocery-lists.module';
import { SuggestionsModule } from './suggestions/suggestions.module';
import { RecipesModule } from './recipes/recipes.module';
import { ScannerModule } from './scanner/scanner.module';
import { DigestsModule } from './digests/digests.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
ThrottlerModule.forRoot([
  {
    ttl: 60000,
    limit: 120,
  },
]),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get<string>(
            'REDIS_HOST',
            'localhost',
          ),
          port: Number(
            config.get('REDIS_PORT', 6379),
          ),
        },
      }),
    }),

    PrismaModule,
    AuthModule,
    HouseholdsModule,
    InventoryModule,
    GroceryListsModule,
    SuggestionsModule,
    RecipesModule,
    ScannerModule,
    DigestsModule,
  ],
  controllers: [AppController],
  providers: [
  AppService,
  {
    provide: APP_GUARD,
    useClass: ThrottlerGuard,
  },
],
})
export class AppModule {}