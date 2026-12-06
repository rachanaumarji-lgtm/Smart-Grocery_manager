
import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  Request,
  UseGuards,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import { RecipesService } from './recipes.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateRecipeDto } from './dto/create-recipe.dto';
import { AddRecipeToListDto } from './dto/add-recipe-to-list.dto';

type AuthenticatedRequest = {
  user: { id: string };
};

@Controller('households/:id/recipes')
@UseGuards(JwtAuthGuard)
export class RecipesController {
  constructor(
    private readonly recipes: RecipesService,
  ) {}

  @Post()
  create(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
    @Body() dto: CreateRecipeDto,
  ) {
    return this.recipes.createRecipe(
      id,
      req.user.id,
      dto,
    );
  }

  @Get()
  findAll(
    @Param('id', ParseUUIDPipe) id: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.recipes.getRecipes(id, req.user.id);
  }

  @Get(':recipeId')
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('recipeId', ParseUUIDPipe) recipeId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    return this.recipes.getRecipe(
      id,
      req.user.id,
      recipeId,
    );
  }

  @Get(':recipeId/availability')
  availability(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('recipeId', ParseUUIDPipe) recipeId: string,
    @Request() req: AuthenticatedRequest,
    @Query('servings') servings?: string,
  ) {
    const count =
      servings === undefined
        ? undefined
        : Number(servings);

    if (
      count !== undefined &&
      (!Number.isInteger(count) ||
        count < 1 ||
        count > 100)
    ) {
      throw new BadRequestException(
        'Servings must be between 1 and 100',
      );
    }

    return this.recipes.availability(
      id,
      req.user.id,
      recipeId,
      count,
    );
  }

  @Post(':recipeId/add-to-list')
  addToList(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('recipeId', ParseUUIDPipe) recipeId: string,
    @Request() req: AuthenticatedRequest,
    @Body() dto: AddRecipeToListDto,
  ) {
    return this.recipes.addToList(
      id,
      req.user.id,
      recipeId,
      dto,
    );
  }
}
