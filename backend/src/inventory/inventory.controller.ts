
import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateItemDto } from './dto/create-item.dto';
import { UpdateItemDto } from './dto/update-item.dto';
import { CreateLotDto } from './dto/create-lot.dto';
import { ConsumeStockDto } from './dto/consume-stock.dto';

type AuthenticatedRequest = {
  user: { id: string };
};

@Controller('households/:id')
@UseGuards(JwtAuthGuard)
export class InventoryController {
  constructor(
    private readonly inventory: InventoryService,
  ) {}

  @Post('items')
  createItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
    @Body() dto: CreateItemDto,
  ) {
    return this.inventory.createItem(id, req.user.id, dto);
  }

  @Get('items')
  getItems(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.inventory.getItems(id, req.user.id);
  }

  @Patch('items/:itemId')
  updateItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Request() req: AuthenticatedRequest,
    @Body() dto: UpdateItemDto,
  ) {
    return this.inventory.updateItem(
      id,
      req.user.id,
      itemId,
      dto,
    );
  }

  @Post('lots')
  createLot(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
    @Body() dto: CreateLotDto,
  ) {
    return this.inventory.createLot(id, req.user.id, dto);
  }

  @Get('lots')
  getLots(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.inventory.getLots(id, req.user.id);
  }

  @Get('inventory')
  getInventory(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.inventory.getInventory(id, req.user.id);
  }

  @Post('items/:itemId/consume')
  consume(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Request() req: AuthenticatedRequest,
    @Body() dto: ConsumeStockDto,
  ) {
    return this.inventory.consumeStock(
      id,
      req.user.id,
      itemId,
      dto,
    );
  }
}
