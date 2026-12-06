
import {
  IsUUID,
  IsNumber,
  IsEnum,
  IsBoolean,
  IsOptional,
  IsString,
  Min,
  Max,
  MaxLength,
} from 'class-validator';
import { Unit } from '@prisma/client';

export class RecipeIngredientDto {
  @IsUUID()
  itemId!: string;

  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999)
  quantity!: number;

  @IsEnum(Unit)
  unit!: Unit;

  @IsOptional()
  @IsBoolean()
  isOptional?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
