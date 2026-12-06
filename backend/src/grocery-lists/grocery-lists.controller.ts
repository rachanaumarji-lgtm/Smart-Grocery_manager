
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { GroceryListsService } from './grocery-lists.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateGroceryListDto } from './dto/create-grocery-list.dto';
import { AddListItemDto } from './dto/add-list-item.dto';
import { CheckListItemDto } from './dto/check-list-item.dto';

type AuthenticatedRequest = {
  user: { id: string };
};

@Controller('households/:id/grocery-lists')
@UseGuards(JwtAuthGuard)
export class GroceryListsController {
  constructor(
    private readonly lists: GroceryListsService,
  ) {}

  @Post()
  create(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
    @Body() dto: CreateGroceryListDto,
  ) {
    return this.lists.createList(id, req.user.id, dto);
  }

  @Get()
  findAll(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.lists.getLists(id, req.user.id);
  }

  @Get(':listId')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('listId', ParseUUIDPipe) listId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.lists.getList(id, req.user.id, listId);
  }

  @Post(':listId/items')
  addItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('listId', ParseUUIDPipe) listId: string,
    @Request() req: AuthenticatedRequest,
    @Body() dto: AddListItemDto,
  ) {
    return this.lists.addItem(
      id,
      req.user.id,
      listId,
      dto,
    );
  }

  @Patch(':listId/items/:entryId/check')
  checkItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('listId', ParseUUIDPipe) listId: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Request() req: AuthenticatedRequest,
    @Body() dto: CheckListItemDto,
  ) {
    return this.lists.checkItem(
      id,
      req.user.id,
      listId,
      entryId,
      dto,
    );
  }

  @Delete(':listId/items/:entryId')
  removeItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('listId', ParseUUIDPipe) listId: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.lists.removeItem(
      id,
      req.user.id,
      listId,
      entryId,
    );
  }
}
