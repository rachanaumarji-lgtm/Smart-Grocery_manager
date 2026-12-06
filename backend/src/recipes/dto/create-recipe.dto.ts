
import {
  IsString,
  IsOptional,
  IsInt,
  IsArray,
  Min,
  Max,
  MinLength,
  MaxLength,
  ArrayMinSize,
  ArrayMaxSize,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { RecipeIngredientDto } from './recipe-ingredient.dto';

export class CreateRecipeDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsString()
  @MinLength(5)
  @MaxLength(10000)
  instructions!: string;

  @IsInt()
  @Min(1)
  @Max(100)
  servings!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1440)
  prepTimeMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1440)
  cookTimeMinutes?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => RecipeIngredientDto)
  ingredients!: RecipeIngredientDto[];
}
